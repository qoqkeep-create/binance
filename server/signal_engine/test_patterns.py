"""Live monitoring boundaries, immutable observations and explicit historical validation."""

import gzip
import json
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings

from market_stream.models import MarketCandle, MarketSymbol
from market_stream.service import from_model, persist
from signal_engine.models import PatternMonitoringStart, PatternScanState, PatternSignal
from signal_engine.patterns import history_scan, scan_symbol
from signal_engine.first_touch import FirstTouchDetector, RULE_VERSION, SIGNAL_TYPE
from signal_engine.indicators import Candle
from signal_engine.test_st_ema_wick import DURATION, real_rows


@override_settings(SIGNAL_MODULE_ONLY=True, ROOT_URLCONF="riskon.urls_signal")
class PersistentPatternTests(TestCase):
    def setUp(self):
        from market_stream.test_fixtures import publish_fixture_universe
        self.rows = real_rows()
        self.now = len(self.rows) * DURATION + 1
        cache.clear()
        PatternMonitoringStart.objects.create(signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION, started_at_ms=0)
        publish_fixture_universe("BTCUSDT")

    def store(self, rows, interval="15m"):
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval=interval, open_time=row.open_time,
                         close_time=row.close_time, open_price=Decimal(str(row.open)),
                         high_price=Decimal(str(row.high)), low_price=Decimal(str(row.low)),
                         close_price=Decimal(str(row.close)), volume=1, quote_volume=1)
            for row in rows
        ])

    def database_hits(self):
        # Compare the identical Decimal values returned by the database; SQLite
        # normalizes Decimal storage precision differently from in-memory floats.
        rows = MarketCandle.objects.filter(symbol="BTCUSDT", interval="15m").order_by("open_time").values_list(
            "open_time", "open_price", "high_price", "low_price", "close_price", "close_time")
        detector = FirstTouchDetector("BTCUSDT", "15m")
        detector.set_universe(["BTCUSDT"])
        return [hit for row in rows if (hit := detector.feed(row, now_ms=self.now))]

    def repair(self, row):
        with self.captureOnCommitCallbacks(execute=True):
            persist([{"symbol": "BTCUSDT", "interval": "15m", "openTime": row.open_time,
                      "closeTime": row.close_time, "closed": True, "openPrice": str(row.open),
                      "highPrice": str(row.high), "lowPrice": str(row.low), "closePrice": str(row.close),
                      "volume": "1", "quoteVolume": "1"}])

    def test_first_touch_uses_published_rank_on_restart_and_in_history(self):
        from market_stream.test_fixtures import publish_fixture_universe
        from signal_engine.patterns import prepare_detector
        others = [f"ALT{i}USDT" for i in range(10)]
        publish_fixture_universe(*others[:9], "BTCUSDT", others[9])
        detector = FirstTouchDetector("BTCUSDT", "1h")
        prepare_detector(detector, self.rows)
        self.assertEqual((detector.lookback, detector.alternate.lookback), (100, 100))
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.assertEqual(PatternSignal.objects.get().payload["parameters"]["supertrendLookback"], 100)
        publish_fixture_universe(*others, "BTCUSDT")
        restored = FirstTouchDetector.from_state(detector.to_state())
        prepare_detector(restored, self.rows)
        self.assertEqual((restored.lookback, restored.alternate.lookback), (30, 30))
        with patch("signal_engine.patterns.time.time", return_value=self.now / 1000):
            self.assertEqual(history_scan("BTCUSDT", "15m")[0]["parameters"]["supertrendLookback"], 30)

    def test_explicit_history_is_read_only_even_before_monitor_start(self):
        PatternMonitoringStart.objects.all().delete()
        self.store(self.rows)
        with patch("signal_engine.patterns.time.time", return_value=self.now / 1000):
            history = self.client.get("/v1/signal/history?symbol=BTCUSDT&interval=15m").json()["data"]["items"]
            recent = self.client.get("/v1/signal/list?interval=15m").json()["data"]["items"]
        self.assertEqual([hit["trigger_open_time"] for hit in history], [self.rows[246].open_time])
        self.assertEqual(recent, [])
        self.assertFalse(PatternSignal.objects.exists())
        self.assertFalse(PatternScanState.objects.exists())
        self.assertFalse(PatternMonitoringStart.objects.exists())

    def test_live_activation_excludes_preexisting_hits_and_survives_restart(self):
        from signal_engine.patterns import start_monitoring
        PatternMonitoringStart.objects.all().delete()
        self.store(self.rows)
        now = self.rows[246].close_time + 1
        self.assertEqual(start_monitoring(now), start_monitoring(now + DURATION))
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        self.assertFalse(PatternSignal.objects.exists())

    def test_old_same_version_rows_are_hidden_and_pre_activation_flip_can_still_trigger(self):
        from signal_engine.patterns import scan_interval
        trigger = self.rows[246]
        start = trigger.close_time - 30_000
        PatternMonitoringStart.objects.update(started_at_ms=start)
        identity = dict(symbol="BTCUSDT", interval="15m", signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION)
        PatternScanState.objects.create(**identity, anchor_open_time=0, last_open_time=self.rows[-1].open_time,
                                        dirty_from=0, state={"obsolete": True})
        PatternSignal.objects.create(**identity, flip_open_time=1, trigger_open_time=2,
                                     trigger_time=start + 500, payload={"legacy": True})
        self.store(self.rows)
        with patch("signal_engine.patterns.time.time", return_value=(start + 1000) / 1000):
            self.assertEqual(self.client.get("/v1/signal/list?interval=15m").json()["data"]["items"], [])
        self.assertEqual(scan_interval("15m", live_since=start, now_ms=trigger.close_time), 0)
        self.assertEqual(scan_interval("15m", live_since=start, now_ms=trigger.close_time + 1), 1)
        with patch("signal_engine.patterns.time.time", return_value=self.now / 1000):
            hits = self.client.get("/v1/signal/list?interval=15m").json()["data"]["items"]
        self.assertEqual([hit["trigger_open_time"] for hit in hits], [trigger.open_time])
        self.assertLess(hits[0]["supertrend_flip_time"], start)
        self.assertEqual(PatternScanState.objects.get().live_since, start)

    def test_expanding_scope_does_not_detect_signals_from_before_a_contract_joined(self):
        from signal_engine import ema
        from signal_engine.scan import run_pattern_scan
        MarketSymbol.objects.filter(symbol="BTCUSDT").update(symbol="NEWUSDT")
        self.store(self.rows)
        MarketCandle.objects.update(symbol="NEWUSDT")
        ema.save_config("pinned")
        with patch("signal_engine.patterns.time.time", return_value=1):
            run_pattern_scan()
        ema.save_config("all")
        with patch("signal_engine.patterns.time.time", return_value=self.now / 1000):
            run_pattern_scan()
        self.assertFalse(PatternSignal.objects.filter(symbol="NEWUSDT").exists())

    def test_repeated_scan_and_restart_keep_first_candidate_and_complete_payload(self):
        self.store(self.rows[:246])
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        self.store(self.rows[246:])
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 1)
        payload = PatternSignal.objects.get().payload
        self.assertEqual(payload, self.database_hits()[0])
        self.assertEqual(payload["trigger_open_time"], self.rows[246].open_time)
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        self.assertEqual(PatternSignal.objects.count(), 1)
        self.assertEqual(PatternSignal.objects.get().payload, payload)
        checkpoint = PatternScanState.objects.get()
        self.assertLessEqual(checkpoint.anchor_open_time, self.rows[246].open_time)
        self.assertEqual(checkpoint.last_open_time, self.rows[-1].open_time)

    def test_restart_catches_up_unswept_bars_in_bounded_batches(self):
        from dataclasses import replace
        from signal_engine.patterns import CATCHUP_BARS, start_monitoring
        sequence = []
        for index in range(810):
            source = self.rows[index % len(self.rows)]
            sequence.append(replace(source, open_time=index * DURATION, close_time=(index + 1) * DURATION - 1))
        self.store(sequence)
        scan_symbol("BTCUSDT", "15m", now_ms=248 * DURATION)
        self.assertEqual(start_monitoring(810 * DURATION), 0)
        cursor = PatternScanState.objects.get().last_open_time
        for _ in range(3):
            scan_symbol("BTCUSDT", "15m", now_ms=810 * DURATION)
            advanced = PatternScanState.objects.get().last_open_time
            self.assertGreater(advanced, cursor)
            self.assertLessEqual(advanced - cursor, CATCHUP_BARS * DURATION)
            cursor = advanced
        self.assertEqual(cursor, sequence[-1].open_time)
        with patch("signal_engine.patterns.time.time", return_value=810 * DURATION / 1000):
            expected = history_scan("BTCUSDT", "15m")
        live = list(PatternSignal.objects.order_by("-trigger_time").values_list("payload", flat=True))
        self.assertEqual(len(live), 7)
        self.assertEqual([hit["bars_since_flip"] for hit in live if hit["bars_since_flip"] > 30], [85, 85])
        self.assertEqual(live, expected)
        with patch("signal_engine.patterns.published_universe", return_value=[]), \
                patch("signal_engine.patterns.time.time", return_value=810 * DURATION / 1000):
            ordinary = history_scan("BTCUSDT", "15m")
        self.assertEqual([hit["trigger_time"] for hit in ordinary],
                         [hit["trigger_time"] for hit in live if hit["bars_since_flip"] <= 30])

    def test_each_bar_persisted_replay_matches_batch(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        batch = PatternSignal.objects.get().payload
        state = PatternScanState.objects.get().state
        PatternScanState.objects.all().delete()
        PatternSignal.objects.all().delete()
        MarketCandle.objects.all().delete()
        for row in self.rows:
            self.store([row])
            scan_symbol("BTCUSDT", "15m", now_ms=row.close_time + 1)
        self.assertEqual(PatternSignal.objects.get().payload, batch)
        self.assertEqual(PatternScanState.objects.get().state, state)

    def test_hourly_bearish_flip_persists_both_levels_across_restart_and_replay(self):
        fixture = Path(__file__).with_name("fixtures") / "japan-btcusdt-1h-20261019.json.gz"
        rows = [Candle.from_row(row) for row in json.loads(gzip.decompress(fixture.read_bytes()))["rows"]]
        flip = 1791828000000
        hour = 3600000
        PatternMonitoringStart.objects.update(started_at_ms=flip)
        first_time = flip + 8 * hour
        second_time = flip + 9 * hour
        self.store([r for r in rows if r.open_time <= second_time], interval="1h")
        identity = dict(symbol="BTCUSDT", interval="1h", signal_type=SIGNAL_TYPE, flip_open_time=flip)
        PatternSignal.objects.create(**identity, rule_version="5", trigger_open_time=first_time,
                                     trigger_time=first_time + hour - 1, payload={"rule_version": "5"})
        event = PatternSignal.objects.filter(**identity, rule_version=RULE_VERSION).order_by("trigger_open_time")

        scan_symbol("BTCUSDT", "1h", now_ms=first_time + hour)
        self.assertEqual([row["touch_levels"] for row in event.values_list("payload", flat=True)], [[55]])
        now = second_time + hour
        with patch("signal_engine.patterns.time.time", return_value=now / 1000):
            payload = self.client.get("/v1/signal/history?symbol=BTCUSDT&interval=1h").json()["data"]["items"]
        expected = [(first_time, [55]), (second_time, [144])]
        self.assertEqual([(hit["trigger_open_time"], hit["touch_levels"]) for hit in reversed(payload)
                          if hit["supertrend_flip_time"] == flip], expected)
        self.assertEqual(scan_symbol("BTCUSDT", "1h", now_ms=now), 1)
        PatternScanState.objects.filter(rule_version=RULE_VERSION).update(dirty_from=first_time)
        scan_symbol("BTCUSDT", "1h", now_ms=now)
        self.assertEqual([(row["trigger_open_time"], row["touch_levels"])
                          for row in event.values_list("payload", flat=True)], expected)
        self.assertTrue(PatternSignal.objects.filter(**identity, rule_version="5").exists())

    def test_unfinished_stored_candle_cannot_confirm_signal(self):
        self.store(self.rows)
        trigger = self.rows[246]
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=trigger.close_time), 0)
        self.assertFalse(PatternSignal.objects.exists())
        self.assertEqual(PatternScanState.objects.get().last_open_time, self.rows[245].open_time)
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=trigger.close_time + 1), 1)

    def test_history_uses_same_anchor_and_api_preserves_complete_evidence(self):
        self.store(self.rows)
        with patch("signal_engine.patterns.time.time", return_value=self.now / 1000):
            expected = history_scan("BTCUSDT", "15m")
            response = self.client.get("/v1/signal/history?symbol=BTCUSDT&interval=15m")
        self.assertEqual(response.status_code, 200)
        rows = [row for row in response.json()["data"]["items"] if row["signal_type"] == SIGNAL_TYPE]
        self.assertEqual(rows, expected)
        self.assertEqual(expected, self.database_hits())

    def test_record_failure_rolls_back_checkpoint_and_retry_is_safe(self):
        self.store(self.rows)
        with patch.object(PatternSignal.objects, "update_or_create", side_effect=RuntimeError("injected write failure")):
            with self.assertRaises(RuntimeError):
                scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.assertFalse(PatternScanState.objects.exists())
        self.assertFalse(PatternSignal.objects.exists())
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 1)

    def test_late_gap_repair_updates_indicators_without_emitting_an_old_event(self):
        self.store(self.rows[:246] + self.rows[247:])
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        self.repair(self.rows[246])
        self.assertEqual(PatternScanState.objects.get().dirty_from, self.rows[246].open_time)
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        self.assertFalse(PatternSignal.objects.exists())
        actual = PatternScanState.objects.get()
        self.assertIsNone(actual.dirty_from)
        detector = FirstTouchDetector("BTCUSDT", "15m")
        detector.set_universe(["BTCUSDT"])
        from signal_engine.patterns import ROW_FIELDS
        for row in MarketCandle.objects.order_by("open_time").values_list(*ROW_FIELDS):
            detector.feed(row, now_ms=self.now)
        self.assertEqual(actual.state, detector.to_state())

    def test_history_changes_after_correction_but_live_evidence_remains(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        original = PatternSignal.objects.get().payload
        row = self.rows[246]
        from dataclasses import replace
        self.repair(replace(row, low=row.close - .02))
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.assertEqual(PatternSignal.objects.get().payload, original)
        with patch("signal_engine.patterns.time.time", return_value=self.now / 1000):
            self.assertEqual(history_scan("BTCUSDT", "15m")[0]["trigger_open_time"], self.rows[247].open_time)

    def test_correction_before_snapshot_within_warmup_rebuilds_only_this_series(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        checkpoint = PatternScanState.objects.get()
        self.assertGreater(checkpoint.anchor_open_time, 0)
        from dataclasses import replace
        self.repair(replace(self.rows[0], close=self.rows[0].close - .015))
        checkpoint.refresh_from_db()
        self.assertEqual(checkpoint.dirty_from, 0)
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        checkpoint.refresh_from_db()
        self.assertEqual(checkpoint.state, self.expected_detector().to_state())
        self.assertEqual(PatternSignal.objects.count(), 1)

    def expected_detector(self):
        from signal_engine.patterns import ROW_FIELDS
        detector = FirstTouchDetector("BTCUSDT", "15m")
        detector.set_universe(["BTCUSDT"])
        for row in MarketCandle.objects.filter(symbol="BTCUSDT", interval="15m").order_by("open_time").values_list(*ROW_FIELDS):
            detector.feed(row, now_ms=self.now)
        return detector

    def test_already_filled_gap_before_old_anchor_is_recovered_on_next_live_bar(self):
        self.store(self.rows[:80] + self.rows[135:-1])
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        checkpoint = PatternScanState.objects.get()
        self.assertEqual(checkpoint.anchor_open_time, self.rows[135].open_time)
        self.assertEqual(checkpoint.replay_state["before"]["last_open_time"], self.rows[79].open_time)
        self.assertIsNone(checkpoint.state["emas"][-1]["value"])
        # Simulate the old collector ignoring these inserts just before the anchor.
        self.store(self.rows[80:135])
        self.store(self.rows[-1:])
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        checkpoint.refresh_from_db()
        self.assertEqual(checkpoint.state, self.expected_detector().to_state())
        self.assertFalse(PatternSignal.objects.exists())

    def test_unfilled_old_snapshot_gap_still_processes_only_the_new_bar(self):
        self.store(self.rows[:80] + self.rows[135:-1])
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.store(self.rows[-1:])
        feed = FirstTouchDetector.feed
        with patch.object(FirstTouchDetector, "feed", autospec=True, side_effect=feed) as calls:
            scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.assertEqual(calls.call_count, 1)

    def test_backfill_before_rolled_anchor_recognizes_only_newly_closing_trigger(self):
        with patch("signal_engine.patterns.REPAIR_BLOCK_BARS", 40):
            self.store(self.rows[:80] + self.rows[135:246])
            scan_symbol("BTCUSDT", "15m", now_ms=self.now)
            self.assertGreater(PatternScanState.objects.get().anchor_open_time, self.rows[135].open_time)
            self.store(self.rows[80:134])
            self.repair(self.rows[134])
            self.store(self.rows[246:])
            self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 1)
        self.assertEqual(PatternSignal.objects.get().payload, self.database_hits()[0])
        self.assertEqual(PatternScanState.objects.get().state, self.expected_detector().to_state())

    def test_repair_older_than_live_warmup_stays_in_history(self):
        from dataclasses import replace
        from signal_engine.constants import WARMUP_BARS
        sequence = [replace(self.rows[i % len(self.rows)], open_time=i * DURATION,
                            close_time=(i + 1) * DURATION - 1) for i in range(WARMUP_BARS + 20)]
        self.store(sequence)
        scan_symbol("BTCUSDT", "15m", now_ms=sequence[-1].close_time + 1)
        checkpoint = PatternScanState.objects.get()
        self.repair(replace(sequence[0], low=sequence[0].low - .01))
        checkpoint.refresh_from_db()
        self.assertIsNone(checkpoint.dirty_from)

    def test_empty_market_ticks_do_no_writes_and_have_constant_query_count(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        from signal_engine.patterns import scan_interval
        self.store(self.rows)
        scan_interval("15m", live_since=0, now_ms=self.now)
        for n in range(100):
            MarketSymbol.objects.create(symbol=f"COIN{n}USDT", quote_asset="USDT")
        with CaptureQueriesContext(connection) as captured:
            scan_interval("15m", live_since=0, now_ms=self.now + 120_000)
        self.assertLessEqual(len(captured), 10)
        self.assertTrue(all(query["sql"].startswith("SELECT") for query in captured))

    def test_scan_restricts_existing_monitor_to_universe_without_resetting_entry_times(self):
        from market_stream.catalog import BUSINESS_UNIVERSE_LIMIT
        from market_stream.test_fixtures import publish_fixture_universe
        from signal_engine.scan import run_pattern_scan

        symbols = [f"COIN{n}USDT" for n in range(100)]
        publish_fixture_universe(*symbols)
        PatternMonitoringStart.objects.update(symbol_starts={s: n for n, s in enumerate(symbols)})
        with patch("signal_engine.patterns.scan_interval", return_value=0) as scan:
            run_pattern_scan()
        expected = {s: n for n, s in enumerate(symbols[:BUSINESS_UNIVERSE_LIMIT])}
        self.assertEqual(PatternMonitoringStart.objects.get().symbol_starts, expected)
        self.assertTrue(scan.called)
        for call in scan.call_args_list:
            self.assertEqual(call.kwargs["symbol_starts"], expected)

    def test_four_current_intervals_skip_market_history_and_event_payloads(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        from market_stream.catalog import BUSINESS_UNIVERSE_LIMIT
        from market_stream.test_fixtures import publish_fixture_universe
        from signal_engine import ema
        from signal_engine.scan import run_pattern_scan
        now = self.now
        symbols = ["BTCUSDT", *(f"COIN{n}USDT" for n in range(BUSINESS_UNIVERSE_LIMIT - 1))]
        publish_fixture_universe(*symbols)
        PatternMonitoringStart.objects.update(symbol_starts={s: 0 for s in symbols})
        PatternScanState.objects.bulk_create([
            PatternScanState(symbol=s, interval=i, signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
                             live_since=0, observing_since=0, last_open_time=(now // d - 1) * d)
            for i, d in ema.INTERVAL_MS.items() if i in ema.INTERVALS for s in symbols])
        with patch("signal_engine.patterns.time.time", return_value=now / 1000), CaptureQueriesContext(connection) as captured:
            run_pattern_scan()
        self.assertLessEqual(len(captured), 10)
        for query in captured:
            self.assertTrue(query["sql"].startswith("SELECT"))
            self.assertNotIn("market_stream_marketcandle", query["sql"])
            self.assertNotIn("signal_engine_patternsignal", query["sql"])

    def test_identical_close_upsert_does_not_force_historical_replay(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        raw = from_model(MarketCandle.objects.get(open_time=self.rows[246].open_time))
        with self.captureOnCommitCallbacks(execute=True):
            persist([raw])
        self.assertIsNone(PatternScanState.objects.get().dirty_from)

    def test_unknown_symbol_does_not_create_empty_checkpoints(self):
        self.assertEqual(scan_symbol("UNKNOWNUSDT", "15m", now_ms=self.now), 0)
        self.assertFalse(PatternScanState.objects.exists())

    def test_database_uniqueness_guards_duplicate_flip(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        record = PatternSignal.objects.get()
        record.pk = None
        with self.assertRaises(IntegrityError), transaction.atomic():
            record.save(force_insert=True)
        self.assertEqual(PatternSignal.objects.count(), 1)

    def test_list_cache_miss_reads_records_without_bootstrapping_market(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        # Shift the server clock to the triggering close so the 4h list includes it.
        clock = self.rows[246].close_time / 1000 + .001
        with patch("signal_engine.patterns.time.time", return_value=clock), patch(
            "signal_engine.patterns.scan_interval", side_effect=AssertionError("HTTP must not scan all symbols")
        ):
            response = self.client.get("/v1/signal/list?interval=15m")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(any(row["signal_type"] == SIGNAL_TYPE for row in response.json()["data"]["items"]))

    @override_settings(SIGNAL_MODULE_ONLY=False)
    def test_seoul_mode_cannot_run_pattern_detection(self):
        with self.assertRaisesRegex(RuntimeError, "独立信号进程"):
            scan_symbol("BTCUSDT", "15m", now_ms=self.now)


class RetiredRuleCleanupTests(TestCase):
    def test_cleanup_is_scoped_and_idempotent(self):
        from importlib import import_module
        from types import SimpleNamespace
        from django.apps import apps
        from django.db import connection

        rules = [("ema-pullback", "1"), ("st-ema-wick-pullback", "2"), ("st-macd-reversal", "1"),
                 (SIGNAL_TYPE, "1"), (SIGNAL_TYPE, "2"), (SIGNAL_TYPE, "3"), (SIGNAL_TYPE, RULE_VERSION)]
        for kind, version in rules:
            identity = dict(symbol="BTCUSDT", interval="1h", signal_type=kind, rule_version=version)
            PatternScanState.objects.create(**identity)
            PatternSignal.objects.create(**identity, flip_open_time=1, trigger_open_time=2, trigger_time=3, payload={})
        retire = import_module("signal_engine.migrations.0003_retire_four_signal_rules").delete_retired_rules
        for _ in range(2):
            retire(apps, SimpleNamespace(connection=connection))
            for model in (PatternScanState, PatternSignal):
                self.assertEqual(list(model.objects.values_list("signal_type", "rule_version")), [(SIGNAL_TYPE, RULE_VERSION)])
