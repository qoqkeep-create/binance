import gzip
import json
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from django.db import connection
from django.test import TestCase, override_settings

from market_stream.models import MarketCandle
from signal_engine import ema, history_jobs, patterns
from signal_engine.constants import NOTIFICATION_WINDOW_MS
from signal_engine.first_touch import RULE_VERSION, SIGNAL_TYPE
from signal_engine.models import (PatternHistoryRun, PatternHistorySeries, PatternHistorySignal,
                                  PatternMonitoringStart, PatternScanState, PatternSignal)
from signal_engine.test_st_ema_wick import DURATION, real_rows


@override_settings(SIGNAL_MODULE_ONLY=True, ROOT_URLCONF="riskon.urls_signal")
class HistoricalReplayTests(TestCase):
    def setUp(self):
        self.rows = real_rows()
        self.boundary = self.rows[-1].close_time + 1
        self.symbols = patch.object(ema, "_scope_symbols", return_value=["BTCUSDT", "空USDT"]).start()
        self.addCleanup(patch.stopall)
        self.clock = patch.object(history_jobs.time, "time", return_value=self.boundary / 1000 + 300).start()

    def store(self):
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval="15m", open_time=c.open_time, close_time=c.close_time,
                         open_price=Decimal(str(c.open)), high_price=Decimal(str(c.high)),
                         low_price=Decimal(str(c.low)), close_price=Decimal(str(c.close)), volume=1, quote_volume=1)
            for c in self.rows])

    def activate(self, boundary=None):
        return PatternMonitoringStart.objects.create(signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
                                                    started_at_ms=self.boundary if boundary is None else boundary)

    def finish(self):
        for _ in range(100):
            self.clock.return_value += 2
            if not history_jobs.run_history_step():
                return
        self.fail("historical replay did not finish")

    def api(self, **params):
        response = self.client.get("/v1/signal/archive", params)
        self.assertEqual(response.status_code, 200)
        return response.json()["data"]

    def test_recent_list_opt_in_merges_current_archive_without_replaying_notifications(self):
        monitor = self.activate()
        now = int(self.clock.return_value * 1000)
        cutoff = now - ema.RECENT_SIGNAL_WINDOW_MS
        run = PatternHistoryRun.objects.create(monitor=monitor, window_from_ms=0,
                                               window_to_ms=self.boundary, total_series=8)

        def archive(stamp, *, symbol="BTCUSDT", interval="15m"):
            PatternHistorySignal.objects.create(run=run, symbol=symbol, interval=interval,
                                                direction="short", trigger_time=stamp,
                                                payload={"trigger_time": stamp})

        archive(cutoff - 1)
        archive(cutoff)
        archive(self.boundary - 1)
        archive(self.boundary)
        archive(self.boundary - 2, symbol="OFFLISTUSDT")
        archive(self.boundary - 3, interval="1h")
        PatternSignal.objects.create(symbol="BTCUSDT", interval="15m", signal_type=SIGNAL_TYPE,
                                     rule_version=RULE_VERSION, flip_open_time=self.boundary - DURATION,
                                     trigger_open_time=self.boundary, trigger_time=now, live_since=self.boundary,
                                     payload={"trigger_time": now})

        def recent(**params):
            response = self.client.get("/v1/signal/list", {"interval": "15m", **params})
            self.assertEqual(response.status_code, 200)
            return [row["trigger_time"] for row in response.json()["data"]["items"]]

        self.assertEqual(recent(), [now])
        with patch.object(patterns, "history_scan", side_effect=AssertionError("display must not rescan candles")):
            self.assertEqual(recent(include_history="1"), [now, self.boundary - 1, cutoff])

    def test_notification_feed_only_returns_current_live_candidates_in_ten_minutes(self):
        now = int(self.clock.return_value * 1000)
        cutoff = now - NOTIFICATION_WINDOW_MS
        monitor = self.activate(cutoff - 20)
        run = PatternHistoryRun.objects.create(monitor=monitor, window_from_ms=0,
                                               window_to_ms=monitor.started_at_ms, total_series=1)
        PatternHistorySignal.objects.create(run=run, symbol="BTCUSDT", interval="4h", direction="short",
                                            trigger_time=now - 1, payload={"trigger_time": now - 1})
        for stamp in (cutoff - 1, cutoff, now, now + 1):
            PatternSignal.objects.create(symbol="BTCUSDT", interval="4h", signal_type=SIGNAL_TYPE,
                                         rule_version=RULE_VERSION, flip_open_time=0, trigger_open_time=stamp,
                                         trigger_time=stamp, live_since=monitor.started_at_ms,
                                         payload={"trigger_time": stamp})
        response = self.client.get("/v1/signal/notifications", {"include_history": "1"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Cache-Control"], "no-store")
        self.assertEqual(response.json()["data"]["items"], [{"trigger_time": now}, {"trigger_time": cutoff}])

    @patch.object(patterns, "RULE_VERSION", "11")
    def test_v11_recent_list_bridges_only_unreplayed_candles_and_filters_15m_st3(self):
        self.boundary += 1_800_000_000_000
        self.clock.return_value = self.boundary / 1000 + 300
        now = int(self.clock.return_value * 1000)
        cutoff = now - ema.RECENT_SIGNAL_WINDOW_MS
        previous = PatternMonitoringStart.objects.create(signal_type=SIGNAL_TYPE, rule_version="10",
                                                         started_at_ms=cutoff + DURATION)
        prior_run = PatternHistoryRun.objects.create(monitor=previous, window_from_ms=0,
                                                      window_to_ms=previous.started_at_ms, total_series=8)
        version = "11"
        current = PatternMonitoringStart.objects.create(signal_type=SIGNAL_TYPE, rule_version=version,
                                                        started_at_ms=self.boundary)
        current_run = PatternHistoryRun.objects.create(monitor=current, window_from_ms=0,
                                                         window_to_ms=self.boundary, total_series=8)
        for interval in ("15m", "1h"):
            duration = ema.INTERVAL_MS[interval]
            old_signal_time = self.boundary - 3 * duration - 1
            repeated_signal_time = self.boundary - 2 * duration - 1
            new_match_time = self.boundary - duration - 1
            not_yet_replayed = self.boundary - 1
            st3_only_time = self.boundary - duration // 2

            def legacy(stamp, factors):
                matches = [{"multiplier": factor, "flip_open_time": stamp - 3 * duration + 1,
                            "bars_since_flip": 2, "touch_levels": [55 if factor == 6 else 144]}
                           for factor in factors]
                return {"trigger_time": stamp, "rule_version": "10", "name": "翻多首触 EMA55、EMA144",
                        "supertrend_matches": matches}

            for stamp, symbol, factors in ((old_signal_time, "BTCUSDT", (6,)),
                                           (repeated_signal_time, "BTCUSDT", (6,)),
                                           (repeated_signal_time, "空USDT", (6,)),
                                           (repeated_signal_time, "OFFLISTUSDT", (6,)),
                                           (not_yet_replayed, "BTCUSDT", (6, 3)),
                                           (st3_only_time, "BTCUSDT", (3,))):
                PatternSignal.objects.create(symbol=symbol, interval=interval, signal_type=SIGNAL_TYPE,
                                             rule_version="10", live_since=previous.started_at_ms,
                                             flip_open_time=stamp - 3 * duration + 1, trigger_open_time=stamp - duration + 1,
                                             trigger_time=stamp, payload=legacy(stamp, factors))
            PatternHistorySignal.objects.create(run=prior_run, symbol="BTCUSDT", interval=interval,
                                                direction="long", trigger_time=cutoff,
                                                payload=legacy(cutoff, (6,)))

            def visible_rows(include_history="1"):
                response = self.client.get("/v1/signal/list", {"interval": interval, "include_history": include_history})
                self.assertEqual(response.status_code, 200)
                return response.json()["data"]["items"]

            def visible(include_history="1"):
                return [(row["trigger_time"], row["rule_version"]) for row in visible_rows(include_history)]

            st3_only = [] if interval == "15m" else [(st3_only_time, "10")]
            self.assertEqual(visible("0"), [])
            self.assertEqual(visible(), [(not_yet_replayed, "10"), *st3_only, (repeated_signal_time, "10"),
                                         (repeated_signal_time, "10"), (old_signal_time, "10"), (cutoff, "10")])
            if interval == "15m":
                projected = visible_rows()[0]
                self.assertEqual(projected["name"], "翻多首触 EMA55")
                self.assertEqual(projected["touch_levels"], [55])
                self.assertEqual([match["multiplier"] for match in projected["supertrend_matches"]], [6])
            series = PatternHistorySeries.objects.create(run=current_run, symbol="BTCUSDT", interval=interval,
                                                          last_open_ms=old_signal_time - duration + 1)
            PatternHistorySeries.objects.create(run=current_run, symbol="空USDT", interval=interval, done=True)
            PatternHistorySignal.objects.create(run=current_run, symbol="BTCUSDT", interval=interval,
                                                direction="long", trigger_time=repeated_signal_time,
                                                payload={"trigger_time": repeated_signal_time, "rule_version": version})
            PatternHistorySignal.objects.create(run=current_run, symbol="BTCUSDT", interval=interval,
                                                direction="short", trigger_time=new_match_time,
                                                payload={"trigger_time": new_match_time, "rule_version": version})
            # A replay commit can land after reading coverage and before reading current hits.
            self.assertEqual(visible(), [(not_yet_replayed, "10"), *st3_only, (new_match_time, version),
                                         (repeated_signal_time, version)])
            series.done = True
            series.save(update_fields=["done"])
            self.assertEqual(visible(), [(new_match_time, version), (repeated_signal_time, version)])

    def test_ranked_archive_resumes_across_pages_and_matches_manual_replay(self):
        from dataclasses import replace
        from market_stream.test_fixtures import publish_fixture_universe
        publish_fixture_universe("BTCUSDT")
        source = self.rows
        self.rows = [replace(source[i % len(source)], open_time=i * DURATION, close_time=(i + 1) * DURATION - 1)
                     for i in range(810)]
        self.boundary = 810 * DURATION
        self.clock.return_value = self.boundary / 1000 + 1
        self.store()
        self.activate()
        with patch.object(history_jobs, "PAGE_BARS", 125):
            self.finish()
        hits = self.api(interval="15m")["items"]
        self.assertEqual(hits, patterns.history_scan("BTCUSDT", "15m"))
        self.assertEqual([h["bars_since_flip"] for h in hits if h["bars_since_flip"] > 30], [85, 85])
        self.assertFalse(PatternSignal.objects.exists())

    def test_5m_archive_and_list_use_only_st6_and_bridge_existing_periods(self):
        width = ema.INTERVAL_MS["5m"]
        self.boundary = 1_800_000_000_000 + len(self.rows) * width
        self.clock.return_value = self.boundary / 1000 + 1
        start = self.boundary - len(self.rows) * width
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval="5m", open_time=start + i * width, close_time=start + (i + 1) * width - 1,
                         open_price=str(row.open), high_price=str(row.high), low_price=str(row.low), close_price=str(row.close),
                         volume=1, quote_volume=1) for i, row in enumerate(self.rows)
        ])
        previous = PatternMonitoringStart.objects.create(signal_type=SIGNAL_TYPE, rule_version="12",
                                                         started_at_ms=self.boundary - 4 * width)
        stamp = self.boundary - 1
        PatternSignal.objects.create(symbol="BTCUSDT", interval="15m", signal_type=SIGNAL_TYPE, rule_version="12",
                                     live_since=previous.started_at_ms, flip_open_time=stamp - 12 * width,
                                     trigger_open_time=stamp - 3 * width + 1, trigger_time=stamp,
                                     payload={"rule_version": "12", "trigger_time": stamp})
        self.activate()

        def listed(interval):
            response = self.client.get("/v1/signal/list", {"interval": interval, "include_history": "1"})
            self.assertEqual(response.status_code, 200)
            return response.json()["data"]["items"]

        self.assertEqual(listed("15m"), [{"rule_version": "12", "trigger_time": stamp}])
        self.assertEqual(listed("5m"), [])
        manual = self.client.get("/v1/signal/history", {"symbol": "BTCUSDT", "interval": "5m"}).json()["data"]
        self.assertEqual(manual["window_days"], 14)
        self.assertEqual(len(manual["items"]), 1)
        self.assertEqual([match["multiplier"] for match in manual["items"][0]["supertrend_matches"]], [6])
        self.finish()
        self.assertEqual(listed("5m"), manual["items"])
        self.assertEqual(self.api(interval="5m")["items"], manual["items"])
        self.assertFalse(PatternSignal.objects.filter(interval="5m").exists())

    def test_only_scheduler_starts_fixed_one_time_universe_and_restart_resumes_bounded_pages(self):
        self.store()
        self.assertEqual(self.api()["progress"]["status"], "pending")
        self.assertFalse(history_jobs.run_history_step())
        self.assertFalse(PatternMonitoringStart.objects.exists())
        self.activate()
        with patch.object(history_jobs, "PAGE_BARS", 75), patch.object(ema, "HISTORY_DAYS", 1):
            self.assertTrue(history_jobs.run_history_step())
            self.assertTrue(history_jobs.run_history_step())
            self.assertFalse(history_jobs.run_history_step())  # shared minimum interval, even across workers
            self.clock.return_value += 2
            self.assertTrue(history_jobs.run_history_step())
            series = PatternHistorySeries.objects.get(symbol="BTCUSDT", interval="15m")
            self.assertIsNotNone(series.last_open_ms)
            self.assertTrue(series.state)
            self.finish()
        with patch.object(patterns.time, "time", return_value=self.boundary / 1000):
            expected = patterns.history_scan("BTCUSDT", "15m", days=1)
        data = self.api()
        self.assertEqual(data["items"], expected)
        self.assertEqual(len(expected), 1)
        progress = data["progress"]
        total = 2 * len(ema.INTERVALS)
        self.assertEqual((progress["total_series"], progress["completed_series"], progress["data_series"]), (total, total, 1))
        self.assertEqual(progress["processed_bars"], 96)
        self.assertEqual(progress["matched_signals"], 1)
        self.assertEqual(progress["window_to_ms"], self.boundary)
        self.assertEqual(progress["covered_to_ms"], self.rows[-1].close_time)
        self.assertEqual(progress["status"], "completed")
        self.assertFalse(history_jobs.run_history_step())
        self.assertFalse(PatternSignal.objects.exists())
        self.assertFalse(PatternScanState.objects.exists())
        self.assertFalse(PatternHistorySeries.objects.exclude(state={}).exists())

    def test_existing_archive_skips_retired_symbols_and_keeps_their_cursor(self):
        self.activate()
        self.assertTrue(history_jobs.run_history_step())
        self.symbols.return_value = ["空USDT"]
        with patch.object(history_jobs, "_replay_page", wraps=history_jobs._replay_page) as replay:
            self.finish()
        self.assertEqual(replay.call_count, len(ema.INTERVALS))
        self.assertTrue(all(call.args[1].symbol == "空USDT" for call in replay.call_args_list))
        self.assertFalse(PatternHistorySeries.objects.filter(symbol="BTCUSDT", pages__gt=0).exists())

    def test_close_on_activation_boundary_is_only_a_live_observation(self):
        self.store()
        trigger = self.rows[246]
        boundary = trigger.close_time
        self.activate(boundary)
        self.finish()
        self.assertEqual(self.api()["items"], [])
        self.assertEqual(patterns.scan_symbol("BTCUSDT", "15m", live_since=boundary, now_ms=self.boundary), 1)
        self.assertEqual(PatternSignal.objects.get().trigger_time, boundary)

    def test_a_failed_page_rolls_back_hits_and_checkpoint_and_other_series_run(self):
        self.store()
        self.activate()
        self.assertTrue(history_jobs.run_history_step())
        self.assertTrue(history_jobs.run_history_step())  # The empty 5m series is first.
        self.clock.return_value += 2
        with patch.object(PatternHistorySeries, "save", side_effect=RuntimeError("interrupted")):
            self.assertFalse(history_jobs.run_history_step())
        failed = PatternHistorySeries.objects.get(symbol="BTCUSDT", interval="15m")
        self.assertEqual(failed.failures, 1)
        self.assertIsNone(failed.last_open_ms)
        self.assertFalse(PatternHistorySignal.objects.exists())
        self.assertEqual(PatternHistoryRun.objects.get().processed_bars, 0)
        self.assertTrue(history_jobs.run_history_step())
        self.assertEqual(PatternHistoryRun.objects.get().completed_series, 2)
        self.finish()
        self.assertEqual(PatternHistoryRun.objects.get().matched_signals, 1)
        self.assertEqual(PatternHistorySeries.objects.get(pk=failed.pk).failures, 0)

    def test_cold_catalog_waits_and_completed_runs_never_reseed(self):
        self.activate()
        self.symbols.return_value = []
        self.assertFalse(history_jobs.run_history_step())
        self.assertFalse(PatternHistoryRun.objects.exists())
        self.symbols.return_value = ["新USDT"]
        self.finish()
        self.assertEqual(self.api()["progress"]["total_series"], 5)
        self.assertEqual(self.api()["progress"]["data_series"], 0)
        with override_settings(SIGNAL_MODULE_ONLY=False):
            self.assertFalse(history_jobs.run_history_step())

    def test_future_rule_has_its_own_window_and_does_not_reopen_previous_archive(self):
        self.activate()
        self.finish()
        previous = PatternHistoryRun.objects.get()
        next_boundary = self.boundary + DURATION
        PatternMonitoringStart.objects.create(signal_type=SIGNAL_TYPE, rule_version="next", started_at_ms=next_boundary)
        with patch("signal_engine.patterns.RULE_VERSION", "next"):
            self.assertEqual(self.api()["progress"]["status"], "pending")
            self.finish()
            self.assertEqual(self.api()["progress"]["window_to_ms"], next_boundary)
        self.assertEqual(PatternHistoryRun.objects.count(), 2)
        self.assertEqual(self.api()["progress"]["window_to_ms"], previous.window_to_ms)

    def test_sparse_source_reports_actual_coverage_and_never_revisits_completed_series(self):
        self.store()
        MarketCandle.objects.exclude(open_time__in=[self.rows[5].open_time, self.rows[208].open_time]).delete()
        self.activate()
        self.finish()
        progress = self.api()["progress"]
        self.assertEqual((progress["processed_bars"], progress["covered_from_ms"], progress["covered_to_ms"]),
                         (2, self.rows[5].open_time, self.rows[208].close_time))
        MarketCandle.objects.filter(open_time=self.rows[5].open_time).update(open_time=self.rows[4].open_time)
        self.assertFalse(history_jobs.run_history_step())
        self.assertEqual(self.api()["progress"], progress)

    def test_resumed_pages_match_orm_across_holes_and_both_window_edges(self):
        self.store()
        symbol = "币USDT"
        MarketCandle.objects.update(symbol=symbol)
        MarketCandle.objects.filter(open_time=self.rows[29].open_time).delete()
        run = SimpleNamespace(window_from_ms=self.rows[13].open_time + 600, window_to_ms=self.rows[240].close_time)
        MarketCandle.objects.filter(open_time=self.rows[28].open_time).update(close_time=run.window_to_ms)
        series = SimpleNamespace(symbol=symbol, interval="15m", last_open_ms=None)
        lower = self.rows[13].open_time
        closed = patterns._closed_candles(symbol, series.interval, run.window_to_ms)
        expected = list(closed.filter(open_time__gte=lower, close_time__gte=run.window_from_ms)
                        .order_by("open_time").values_list(*patterns.ROW_FIELDS))
        actual = []
        while page := history_jobs._ascending_page(closed, series, run, lower, 41):
            self.assertLessEqual(len(page), 41)
            if series.last_open_ms is not None:
                self.assertGreater(page[0][0], series.last_open_ms)
            actual.extend(page)
            series.last_open_ms = page[-1][0]
        self.assertEqual(actual, expected)
        self.assertEqual([actual[0][0], actual[-1][0]], [lower, self.rows[239].open_time])

    def test_mysql_reads_one_page_from_the_ascending_key_without_sorting_the_series(self):
        if connection.vendor != "mysql":
            self.skipTest("checks MySQL handler and sort counters")
        symbol = "XUSDT"
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol=symbol, interval="15m", open_time=i * DURATION, close_time=(i + 1) * DURATION - 1,
                         open_price=1, high_price=1, low_price=1, close_price=1, volume=1, quote_volume=1)
            for i in range(3500)
        ], batch_size=250)
        def counters():
            with connection.cursor() as cursor:
                cursor.execute("SHOW SESSION STATUS WHERE Variable_name IN ('Handler_read_next','Handler_read_prev','Sort_rows')")
                return {key: int(value) for key, value in cursor.fetchall()}
        queries = []
        def capture(execute, sql, params, many, context):
            queries.append((sql, params))
            return execute(sql, params, many, context)
        series = SimpleNamespace(symbol=symbol, interval="15m", last_open_ms=None)
        run = SimpleNamespace(window_from_ms=0, window_to_ms=3500 * DURATION)
        closed = patterns._closed_candles(symbol, series.interval, run.window_to_ms)
        for number in range(2):
            before = counters()
            with connection.execute_wrapper(capture):
                page = history_jobs._ascending_page(closed, series, run, 0, 1000)
            after = counters()
            self.assertEqual(len(page), 1000)
            self.assertEqual(page[0][0], number * 1000 * DURATION)
            self.assertLessEqual(after["Handler_read_next"] - before["Handler_read_next"], 1000)
            self.assertEqual(after["Handler_read_prev"], before["Handler_read_prev"])
            self.assertEqual(after["Sort_rows"], before["Sort_rows"])
            series.last_open_ms = page[-1][0]
        self.assertTrue(all("FORCE INDEX (market_candle_identity)" in sql and symbol in params
                            for sql, params in queries))

    def test_real_btc_hourly_archive_matches_every_field_of_the_manual_long_and_short_hits(self):
        path = Path(__file__).with_name("fixtures") / "japan-btcusdt-1h-20261019.json.gz"
        rows = json.loads(gzip.decompress(path.read_bytes()))["rows"]
        self.boundary = rows[-1][5] + 1
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval="1h", open_time=r[0], open_price=r[1], high_price=r[2],
                         low_price=r[3], close_price=r[4], close_time=r[5], volume=1, quote_volume=1) for r in rows
        ], batch_size=200)
        self.activate()
        self.clock.return_value = self.boundary / 1000
        expected = patterns.history_scan("BTCUSDT", "1h")
        self.assertEqual(len(expected), 32)
        self.assertEqual({r["direction"] for r in expected}, {"long", "short"})
        with patch.object(history_jobs, "PAGE_BARS", 97):
            self.finish()
        archived = self.api(symbol="BTCUSDT", interval="1h")
        self.assertEqual(archived["progress"]["processed_bars"], len(rows))
        self.assertEqual(archived["items"], expected)
        self.assertFalse(PatternSignal.objects.exists())

    def test_filtered_cursor_reads_a_stable_snapshot_and_rejects_changed_filters(self):
        monitor = self.activate()
        run = PatternHistoryRun.objects.create(monitor=monitor, window_from_ms=0, window_to_ms=999, total_series=8)
        def hit(stamp, interval="15m", direction="long", symbol="币USDT"):
            return PatternHistorySignal.objects.create(run=run, symbol=symbol, interval=interval, direction=direction,
                trigger_time=stamp, payload={"symbol": symbol, "interval": interval, "trigger_time": stamp, "direction": direction})
        hit(200)
        hit(200, symbol="BTCUSDT")
        hit(190)
        hit(160, direction="short")
        hit(170, interval="1h")
        first = self.api(interval="15m", direction="long", limit=1)
        self.assertEqual(first["items"][0]["symbol"], "BTCUSDT")
        hit(185)
        second = self.api(interval="15m", direction="long", limit=2, cursor=first["next_cursor"])
        self.assertEqual([r["trigger_time"] for r in second["items"]], [200, 190])
        self.assertIsNone(second["next_cursor"])
        self.assertEqual(len(self.api(symbol="币usdt", direction="short")["items"]), 1)
        for params in ({"cursor": first["next_cursor"]}, {"cursor": "bad"}, {"symbol": "x?"},
                       {"direction": "both"}, {"interval": "7d"}, {"limit": "101"}):
            self.assertEqual(self.client.get("/v1/signal/archive", params).status_code, 400)
        self.assertEqual(self.client.post("/v1/signal/archive").status_code, 405)

    def test_archive_excludes_symbols_before_paging_and_keeps_its_scope(self):
        monitor = self.activate()
        run = PatternHistoryRun.objects.create(monitor=monitor, window_from_ms=0, window_to_ms=999, total_series=3)
        for stamp, symbol in ((300, "BTCUSDT"), (200, "ETHUSDT"), (190, "BTCUSDT"), (180, "币USDT")):
            PatternHistorySignal.objects.create(run=run, symbol=symbol, interval="1h", direction="long",
                trigger_time=stamp, payload={"symbol": symbol, "trigger_time": stamp})

        first = self.api(exclude="BTCUSDT,SOLUSDT", limit=1)
        self.assertEqual(first["items"], [{"symbol": "ETHUSDT", "trigger_time": 200}])
        second = self.api(exclude="SOLUSDT,BTCUSDT", limit=1, cursor=first["next_cursor"])
        self.assertEqual(second["items"], [{"symbol": "币USDT", "trigger_time": 180}])
        self.assertIsNone(second["next_cursor"])
        self.assertEqual(self.api(symbol="BTCUSDT", exclude="BTCUSDT")["items"], [])
        self.assertEqual(self.api()["items"][0]["symbol"], "BTCUSDT")
        for params in ({"cursor": first["next_cursor"]}, {"exclude": "BTCUSDT,??"},
                       {"exclude": ",".join(["BTCUSDT"] * 101)}):
            self.assertEqual(self.client.get("/v1/signal/archive", params).status_code, 400)
