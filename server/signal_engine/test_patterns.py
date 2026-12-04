"""Database integration: closed input, atomic checkpoints, replay and API parity."""

import gzip
import json
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.test import TestCase, override_settings

from market_stream.models import MarketCandle
from market_stream.service import from_model, persist
from signal_engine.models import PatternScanState, PatternSignal
from signal_engine.patterns import history_scan, scan_symbol
from signal_engine.first_touch import FirstTouchDetector, RULE_VERSION, SIGNAL_TYPE
from signal_engine.indicators import Candle
from signal_engine.test_st_ema_wick import DURATION, real_rows


@override_settings(SIGNAL_MODULE_ONLY=True, ROOT_URLCONF="riskon.urls_signal")
class PersistentPatternTests(TestCase):
    def setUp(self):
        self.rows = real_rows()
        self.now = len(self.rows) * DURATION + 1
        cache.clear()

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
        return [hit for row in rows if (hit := detector.feed(row, now_ms=self.now))]

    def repair(self, row):
        with self.captureOnCommitCallbacks(execute=True):
            persist([{"symbol": "BTCUSDT", "interval": "15m", "openTime": row.open_time,
                      "closeTime": row.close_time, "closed": True, "openPrice": str(row.open),
                      "highPrice": str(row.high), "lowPrice": str(row.low), "closePrice": str(row.close),
                      "volume": "1", "quoteVolume": "1"}])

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
        self.assertEqual(checkpoint.anchor_open_time, 0)
        self.assertEqual(checkpoint.last_open_time, self.rows[-1].open_time)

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
        self.assertEqual(scan_symbol("BTCUSDT", "1h", now_ms=now), 0)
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
        with patch.object(PatternSignal.objects, "get_or_create", side_effect=RuntimeError("injected write failure")):
            with self.assertRaises(RuntimeError):
                scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.assertEqual(PatternScanState.objects.get().state, {})
        self.assertIsNone(PatternScanState.objects.get().last_open_time)
        self.assertFalse(PatternSignal.objects.exists())
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 1)

    def test_late_gap_repair_replays_same_fixed_origin(self):
        self.store(self.rows[:246] + self.rows[247:])
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 0)
        self.repair(self.rows[246])
        self.assertEqual(PatternScanState.objects.get().dirty_from, self.rows[246].open_time)
        self.assertEqual(scan_symbol("BTCUSDT", "15m", now_ms=self.now), 1)
        self.assertEqual([PatternSignal.objects.get().payload], self.database_hits())
        self.assertIsNone(PatternScanState.objects.get().dirty_from)

    def test_corrected_old_candle_replaces_candidate_atomically(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        row = self.rows[246]
        from dataclasses import replace
        self.repair(replace(row, low=row.close - .02))
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.assertEqual(PatternSignal.objects.count(), 1)
        self.assertEqual([PatternSignal.objects.get().payload], self.database_hits())
        self.assertEqual(PatternSignal.objects.get().trigger_open_time, self.rows[247].open_time)

    def test_missing_original_seed_cannot_silently_reseed_replay(self):
        self.store(self.rows)
        scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        original = PatternSignal.objects.get().payload
        from dataclasses import replace
        self.repair(replace(self.rows[246], low=self.rows[246].low - .01))
        MarketCandle.objects.filter(open_time=0).delete()
        with self.assertRaisesRegex(ValueError, "固定指标起点"):
            scan_symbol("BTCUSDT", "15m", now_ms=self.now)
        self.assertEqual(PatternSignal.objects.get().payload, original)

    def test_missing_original_seed_does_not_block_other_contracts(self):
        from signal_engine.patterns import scan_interval

        self.store(self.rows)
        MarketCandle.objects.create(symbol="AAAUSDT", interval="15m", open_time=DURATION,
                                    close_time=2 * DURATION - 1, open_price=1, high_price=1,
                                    low_price=1, close_price=1, volume=0, quote_volume=0)
        checkpoint = PatternScanState.objects.create(symbol="AAAUSDT", interval="15m", signal_type=SIGNAL_TYPE,
                                                     rule_version=RULE_VERSION, anchor_open_time=0,
                                                     last_open_time=DURATION, dirty_from=DURATION)
        with patch("signal_engine.patterns.time.time", return_value=self.rows[246].close_time / 1000 + .001):
            self.assertEqual([hit["symbol"] for hit in scan_interval("15m")], ["BTCUSDT"])
        checkpoint.refresh_from_db()
        self.assertEqual(checkpoint.dirty_from, DURATION)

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
        with self.assertRaisesRegex(RuntimeError, "日本"):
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
