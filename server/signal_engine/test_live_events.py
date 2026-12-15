"""Committed close hints, ordered observation, loss recovery and background scheduling."""
import os
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from unittest import skipUnless
from unittest.mock import patch

from django.core.cache import cache
from django.db import connection, transaction
from django.test import TestCase, TransactionTestCase, override_settings, skipUnlessDBFeature
from django.test.utils import CaptureQueriesContext
from redis.exceptions import ConnectionError

from market_stream import service
from market_stream.models import MarketCandle, MarketSymbol
from market_stream.test_fast_path import IsolatedMarketRedisMixin
from market_stream.test_fixtures import publish_fixture_universe
from signal_engine import ema, live_queue, monitor_targets, patterns
from signal_engine.ema_cross import RULE_VERSION, SIGNAL_TYPE
from signal_engine.models import PatternMonitoringStart, PatternScanState, PatternSignal
from signal_engine.scan import LiveScanner
from signal_engine.scheduler import SignalJobs
from signal_engine.test_ema_cross import DURATION, cross_rows


@override_settings(SIGNAL_MODULE_ONLY=True)
class LiveCloseTests(TestCase):
    def setUp(self):
        cache.clear()
        live_queue._offline_until = 0
        self.rows = cross_rows()
        self.key = ("BTCUSDT", "15m")
        publish_fixture_universe(self.key[0])
        PatternMonitoringStart.objects.create(signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
                                             started_at_ms=0, symbol_starts={self.key[0]: 0})

    def wire(self, row):
        return dict(symbol=self.key[0], interval=self.key[1], closed=True, openTime=row.open_time,
                    closeTime=row.close_time, openPrice=str(row.open), highPrice=str(row.high),
                    lowPrice=str(row.low), closePrice=str(row.close), volume="1", quoteVolume="1")

    def store(self, rows):
        with self.captureOnCommitCallbacks(execute=True):
            service.persist([self.wire(row) for row in rows])

    def seed(self, last):
        self.store(self.rows[:last+1])
        patterns.scan_symbol(*self.key, now_ms=self.rows[last].close_time+1)
        live_queue.take(100)

    def observe(self, when):
        return patterns.advance_symbol(*self.key, live_since=0, observing_since=0, now_ms=when)

    def test_5m_close_does_not_wake_ema_cross_scanner(self):
        self.key = (self.key[0], "5m")
        width = ema.INTERVAL_MS["5m"]
        self.rows = [replace(row, open_time=i * width, close_time=(i + 1) * width - 1)
                     for i, row in enumerate(self.rows)]
        self.seed(245)
        trigger = self.rows[246]
        self.store([trigger])
        with patch("signal_engine.scan.time.time", return_value=(trigger.close_time + 1) / 1000):
            scanner = LiveScanner()
            self.assertFalse(scanner.step())
        self.assertFalse(PatternSignal.objects.filter(interval="5m").exists())

    def test_uncommitted_rollback_and_duplicate_closes_do_not_wake(self):
        self.seed(244)
        with self.captureOnCommitCallbacks(execute=True):
            with self.assertRaises(RuntimeError), transaction.atomic():
                service.persist([self.wire(self.rows[245])])
                self.assertEqual(live_queue.take(20), [])
                raise RuntimeError()
        self.assertFalse(MarketCandle.objects.filter(open_time=self.rows[245].open_time).exists())
        with self.captureOnCommitCallbacks(execute=True):
            service.persist([self.wire(self.rows[245])])
            self.assertEqual(live_queue.take(20), [])
        self.assertEqual(live_queue.take(20), [self.key])
        self.store([self.rows[245], self.rows[245]])
        with self.captureOnCommitCallbacks(execute=True):
            service.persist([{**self.wire(self.rows[246]), "closed": False}])
            service.persist([{**self.wire(self.rows[246]), "interval": "1m"}])
        self.assertEqual(live_queue.take(20), [])

    def test_crash_after_sql_commit_recovers_new_close_and_durable_correction(self):
        self.seed(245)
        with self.captureOnCommitCallbacks(execute=False):
            service.persist([self.wire(self.rows[246])])
        self.assertEqual(live_queue.take(10), [])
        when = self.rows[246].close_time + 1
        with patch("signal_engine.scan.time.time", return_value=when/1000):
            self.assertTrue(LiveScanner().step())
        self.assertEqual(PatternSignal.objects.count(), 1)
        raw = self.wire(replace(self.rows[246], low=self.rows[246].low - 1))
        with self.captureOnCommitCallbacks(execute=False):
            service.persist([raw])
        self.assertEqual(PatternScanState.objects.get().dirty_from, self.rows[246].open_time)
        with patch("signal_engine.scan.time.time", return_value=when/1000), patch.object(live_queue, "take", return_value=None):
            self.assertTrue(LiveScanner().step())
        self.assertIsNone(PatternScanState.objects.get().dirty_from)
        self.assertEqual(PatternSignal.objects.count(), 1)

    def test_out_of_order_closes_wait_and_then_feed_from_sql_in_order(self):
        self.seed(244)
        a, b = self.rows[245:247]
        self.store([b])
        at = b.close_time + 1000
        hits, retry = self.observe(at)
        self.assertEqual((hits, retry), (0, 29))
        self.assertEqual(PatternScanState.objects.get().last_open_time, self.rows[244].open_time)
        self.store([a])
        self.assertEqual(live_queue.take(20), [self.key])
        self.assertEqual(self.observe(at + 1000), (1, None))
        self.assertEqual(PatternSignal.objects.get().trigger_open_time, b.open_time)

    def test_after_grace_missing_a_can_restore_a_hit_on_a_or_later_b(self):
        for missing, later in ((246, 247), (245, 246)):
            with self.subTest(missing=missing):
                PatternSignal.objects.all().delete()
                PatternScanState.objects.all().delete()
                MarketCandle.objects.all().delete()
                self.seed(missing - 1)
                self.store([self.rows[later]])
                at = self.rows[later].close_time + patterns.REORDER_GRACE_MS + 1
                self.assertEqual(self.observe(at), (0, None))
                state = PatternScanState.objects.get()
                self.assertEqual(state.last_open_time, self.rows[later].open_time)
                self.assertEqual(state.replay_state["missing_live"], [self.rows[missing].open_time])
                self.store([self.rows[missing]])
                self.assertEqual(self.observe(at + 1), (1, None))
                hit = PatternSignal.objects.get()
                self.assertEqual(hit.trigger_open_time, self.rows[246].open_time)
                self.store([replace(self.rows[missing], high=self.rows[missing].high + .0001)])
                self.assertEqual(self.observe(at + 2), (0, None))
                hit.refresh_from_db()
                self.assertEqual(PatternSignal.objects.count(), 1)
                self.assertNotIn("missing_live", PatternScanState.objects.get().replay_state)

    def test_existing_observation_is_never_replaced_by_late_replay(self):
        self.seed(244)
        a, b = self.rows[245:247]
        self.store([b])
        at = b.close_time + patterns.REORDER_GRACE_MS + 1
        self.observe(at)
        old = PatternSignal.objects.create(symbol=self.key[0], interval=self.key[1], signal_type=SIGNAL_TYPE,
                                           rule_version=RULE_VERSION, live_since=0, trigger_time=b.close_time,
                                           trigger_open_time=b.open_time, flip_open_time=1, payload={"observed": True})
        self.store([a])
        self.assertEqual(self.observe(at+1), (0, None))
        self.assertEqual(PatternSignal.objects.get().pk, old.pk)
        self.assertEqual(PatternSignal.objects.get().payload, {"observed": True})

    def test_idle_worker_has_no_sql_and_restarted_worker_recovers_once(self):
        self.seed(245)
        worker = LiveScanner()
        when = self.rows[245].close_time+1
        with patch("signal_engine.scan.time.time", return_value=when/1000):
            worker.step()
            with CaptureQueriesContext(connection) as queries:
                for _ in range(12):
                    self.assertFalse(worker.step())
        self.assertEqual(len(queries), 0)
        self.store([self.rows[246]])
        with patch("signal_engine.scan.time.time", return_value=self.rows[246].close_time/1000+.001):
            self.assertTrue(worker.step())
            self.assertFalse(LiveScanner().step())
        self.assertEqual(PatternSignal.objects.count(), 1)

    def test_scheduler_arms_grace_without_waiting_for_full_reconciliation(self):
        self.seed(244)
        self.store([self.rows[246]])
        worker = LiveScanner()
        when = self.rows[246].close_time / 1000
        with patch("signal_engine.scan.time.time", return_value=when + 1), patch("signal_engine.scan.time.monotonic", return_value=10):
            self.assertTrue(worker.step())
        self.assertEqual(worker.delayed[self.key], 39)
        with patch("signal_engine.scan.time.time", return_value=when + 30), patch("signal_engine.scan.time.monotonic", return_value=39), patch.object(worker, "refresh", side_effect=AssertionError):
            self.assertTrue(worker.step())
        self.assertEqual(PatternScanState.objects.get().last_open_time, self.rows[246].open_time)

    def test_scope_changes_wake_without_full_cursor_reconciliation(self):
        add = "OTHERUSDT"
        publish_fixture_universe(self.key[0], add)
        worker = LiveScanner()
        worker.step()
        self.assertIn(add, worker.starts)
        ema.save_config("pinned")
        with patch.object(patterns, "pending_series", side_effect=AssertionError("no new members")):
            worker.step()
        self.assertNotIn(add, worker.starts)

    @override_settings(SIGNAL_MONITOR_SOURCE_URL="https://signals.example.org/targets",
                       SIGNAL_MONITOR_KEY="test-monitor-key")
    def test_account_target_sync_limits_live_detection_and_can_clear_every_target(self):
        other = "OTHERUSDT"
        publish_fixture_universe(self.key[0], other)
        worker = LiveScanner()
        worker.step()
        self.assertEqual(worker.starts, {})
        with patch.object(monitor_targets.requests, "get") as fetch:
            fetch.return_value.status_code = 200
            fetch.return_value.json.return_value = {"data": {"symbols": [self.key[0]]}}
            self.assertTrue(monitor_targets.sync_targets())
            live_queue.enqueue([(other, "15m"), (self.key[0], "15m")])
            with patch.object(patterns, "advance_symbol", return_value=(0, None)) as advance:
                worker.step()
                self.assertEqual([call.args for call in advance.call_args_list], [(self.key[0], "15m")])
            fetch.return_value.json.return_value = {"data": {"symbols": []}}
            self.assertTrue(monitor_targets.sync_targets())
            live_queue.enqueue([self.key])
            with patch.object(patterns, "advance_symbol") as advance:
                worker.step()
                advance.assert_not_called()
            self.assertEqual(PatternMonitoringStart.objects.get().symbol_starts, {})

    def test_retired_symbol_is_dropped_even_with_a_stale_scope_and_retry(self):
        retired = ("OTHERUSDT", "15m")
        worker = LiveScanner()
        worker.starts = {self.key[0]: 0, retired[0]: 0}
        worker.live_since = 0
        worker.failures[retired] = (100, 1)
        worker.next_check, worker.last_check, worker.config_check = 10_000, 100, 10_000
        live_queue.enqueue([retired, self.key])
        with patch.object(patterns, "advance_symbol", return_value=(0, None)) as advance, \
                patch("signal_engine.scan.time.monotonic", return_value=102):
            self.assertTrue(worker.step())

        self.assertEqual([call.args for call in advance.call_args_list], [self.key])
        self.assertNotIn(retired, worker.failures)

    @patch("market_stream.catalog.BUSINESS_UNIVERSE_LIMIT", 40)
    def test_burst_is_bounded_and_one_failed_series_does_not_block_others(self):
        worker = LiveScanner()
        symbols = [f"COIN{n}USDT" for n in range(40)]
        publish_fixture_universe(*symbols)
        worker.starts = dict.fromkeys(symbols, 0)
        worker.scope = "all"
        worker.live_since = 0
        worker.next_check, worker.last_check, worker.config_check = 10_000, 100, 10_000
        live_queue.enqueue([(s, "15m") for s in symbols])
        sequence = [RuntimeError("test")] + [(0, None)] * 40
        with patch.object(patterns, "advance_symbol", side_effect=sequence) as run, patch("signal_engine.scan.time.monotonic", return_value=102):
            self.assertTrue(worker.step())
            self.assertEqual(run.call_count, worker.BATCH)
            self.assertEqual(len(worker.failures), 1)
            self.assertTrue(worker.step())
            self.assertEqual(run.call_count, 2*worker.BATCH)



class SignalJobSchedulingTests(TransactionTestCase):
    # Scheduler entry points recycle their thread's DB connection. Exercise
    # that ownership in autocommit, outside Django TestCase's shared transaction.
    def test_history_yields_to_live_and_backs_off_after_completion(self):
        self.assertFalse(connection.in_atomic_block)
        jobs = SignalJobs()
        with patch.object(jobs.live, "step", return_value=True), patch("signal_engine.history_jobs.run_history_step") as history:
            jobs.step()
            history.assert_not_called()
        with patch.object(jobs.live, "step", return_value=False), patch("signal_engine.history_jobs.run_history_step", return_value=False) as history, patch("signal_engine.scheduler.time.monotonic", return_value=100), patch("signal_engine.scheduler.time.time", return_value=900):
            jobs.step()
            history.assert_not_called()
        with patch.object(jobs.live, "step", return_value=False), patch("signal_engine.history_jobs.run_history_step", return_value=False) as history, patch("signal_engine.scheduler.time.monotonic", return_value=100), patch("signal_engine.scheduler.time.time", return_value=1100):
            jobs.step()
            jobs.step()
            self.assertEqual([call.kwargs["signal_type"] for call in history.call_args_list],
                             ["ema-dual-cross", "ema55-stoch-macd", "ema-daily-dual-touch", "st-flip-ema55"])


@skipUnless(os.environ.get("MARKET_TEST_REDIS_BINARY"), "requires an isolated Redis")
class LiveQueueRedisTests(IsolatedMarketRedisMixin, TestCase):
    def setUp(self):
        cache.clear()
        live_queue._offline_until = 0

    def test_concurrent_duplicate_notifications_take_one_per_series_and_scope_first(self):
        keys = [("币USDT", "15m"), ("XYZUSDT", "1h")]
        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(live_queue.enqueue, [keys]*20))
        live_queue.enqueue([live_queue.SCOPE_CHANGED])
        self.assertEqual(live_queue.take(1), [live_queue.SCOPE_CHANGED])
        self.assertEqual(set(live_queue.take(10)), set(keys))
        self.assertEqual(live_queue.take(10), [])
        config = ema.save_config("pinned")
        self.assertEqual(ema.load_config(read=live_queue.read_cache), config)
        client = live_queue._client(cache.client)
        self.assertIs(client, live_queue._client(cache.client))
        options = client.connection_pool.connection_kwargs
        self.assertLessEqual(options["socket_timeout"], .2)
        self.assertLessEqual(options["socket_connect_timeout"], .2)
        self.assertEqual(options["retry"]._retries, 0)

    def test_connection_failure_opens_short_circuit_and_retries(self):
        with patch.object(live_queue, "_client", side_effect=ConnectionError()) as client, patch("signal_engine.live_queue.time.monotonic", return_value=10):
            live_queue.enqueue([("BTCUSDT", "15m")])
            self.assertIsNone(live_queue.take(2))
            self.assertEqual(client.call_count, 1)
        with patch("signal_engine.live_queue.time.monotonic", return_value=13):
            self.assertEqual(live_queue.take(2), [])


class BlackholedRedisTest(TestCase):
    def test_connected_unresponsive_socket_releases_collector_and_scheduler(self):
        import socketserver
        import threading
        import time
        stopped = threading.Event()

        class Silent(socketserver.BaseRequestHandler):
            def handle(self):
                stopped.wait(4)

        class Server(socketserver.ThreadingTCPServer):
            daemon_threads = True

        with Server(("127.0.0.1", 0), Silent) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            url = f"redis://127.0.0.1:{server.server_address[1]}/0"
            try:
                with override_settings(CACHES={"default": {"BACKEND": "django_redis.cache.RedisCache", "LOCATION": url}}):
                    for operation in (lambda: live_queue.enqueue([("BTCUSDT", "15m")]), lambda: live_queue.take(1)):
                        live_queue._offline_until = 0
                        started = time.monotonic()
                        operation()
                        self.assertLess(time.monotonic() - started, 1)
                        self.assertGreater(live_queue._offline_until, time.monotonic())
            finally:
                stopped.set()
                server.shutdown()
                thread.join()
                live_queue._offline_until = 0


@override_settings(SIGNAL_MODULE_ONLY=True)
@skipUnlessDBFeature("has_select_for_update")
class NewCheckpointLockTests(TransactionTestCase):
    def test_initial_scan_and_inflight_correction_serialize_on_the_catalog(self):
        """Requires a row-locking DB. No exchange access or production schema is involved."""
        import threading
        from django.db import connections
        from signal_engine.ema_cross import EmaCrossDetector

        MarketSymbol.objects.create(symbol="BTCUSDT", quote_asset="USDT")
        rows = cross_rows()[:230]
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval="15m", open_time=r.open_time, close_time=r.close_time,
                         open_price=str(r.open), high_price=str(r.high), low_price=str(r.low),
                         close_price=str(r.close), volume=1, quote_volume=1) for r in rows])
        entered = threading.Event()
        writer_waiting = threading.Event()
        now = rows[-1].close_time + 1
        scan = lambda: patterns.advance_symbol("BTCUSDT", "15m", now_ms=now, live_since=0, observing_since=0)
        original = EmaCrossDetector.feed

        def pause_initial(detector, row, **kwargs):
            if row[0] == rows[-1].open_time:
                entered.set()
                self.assertTrue(writer_waiting.wait(5))
            return original(detector, row, **kwargs)

        def writer():
            try:
                self.assertTrue(entered.wait(5))
                def before_sql(execute, sql, params, many, context):
                    if "FOR UPDATE" in sql.upper() and "market_stream_marketsymbol" in sql.lower():
                        writer_waiting.set()
                    return execute(sql, params, many, context)
                row = rows[-1]
                with connections["default"].execute_wrapper(before_sql):
                    service.persist([dict(symbol="BTCUSDT", interval="15m", closed=True, openTime=row.open_time,
                                          closeTime=row.close_time, openPrice=str(row.open), highPrice=str(row.high),
                                          lowPrice=str(row.low-1), closePrice=str(row.close), volume="1", quoteVolume="1")])
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=1) as pool, patch.object(EmaCrossDetector, "feed", new=pause_initial):
            future = pool.submit(writer)
            scan()
            future.result(timeout=10)
        self.assertEqual(PatternScanState.objects.get().dirty_from, rows[-1].open_time)
        scan()
        self.assertIsNone(PatternScanState.objects.get().dirty_from)
