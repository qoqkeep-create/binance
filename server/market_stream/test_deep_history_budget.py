"""Deep history pacing and priority with an isolated DB, cache and exchange."""
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings

from market_stream import deep_budget, repair
from market_stream.models import MarketCandle, MarketHistoryTask
from signal_engine.constants import WARMUP_BARS


@override_settings(SIGNAL_MODULE_ONLY=True)
class DeepHistoryBudgetTests(TestCase):
    now = 2_000 * 900 + 240
    width = 60_000

    def setUp(self):
        cache.clear()
        self.current = self.now * 1000
        self.recent = WARMUP_BARS + 1
        timer = patch("market_stream.repair.time.time", return_value=self.now)
        self.mock_time = timer.start()
        self.addCleanup(timer.stop)
        cooldown = patch("common.binance.rate_limit_cooldown_remaining", return_value=0)
        cooldown.start()
        self.addCleanup(cooldown.stop)

    @override_settings(SIGNAL_MODULE_ONLY=False, SHARED_SIGNAL_ENGINE=True)
    def test_shared_collector_reopens_expanded_windows_and_paces_only_old_pages(self):
        from market_stream import service
        periods = ("15m", "1h", "4h")
        with patch.dict(service.RETENTION_DAYS, {"15m": 30, "1h": 90, "4h": 180}):
            repair.seed(["BTCUSDT"], intervals=periods)
            MarketHistoryTask.objects.update(exhausted=True)
        with patch.dict(service.RETENTION_DAYS, dict.fromkeys(periods, 365)):
            repair.seed(["BTCUSDT"], intervals=periods)
            MarketHistoryTask.objects.update(exhausted=True)
        with patch.dict(service.RETENTION_DAYS, dict.fromkeys(periods, 730)):
            repair.seed(["BTCUSDT"], intervals=periods)
            repair.seed(["BTCUSDT"], intervals=periods)
            self.assertEqual(MarketHistoryTask.objects.count(), 3)
            self.assertFalse(MarketHistoryTask.objects.filter(exhausted=True).exists())
            task = MarketHistoryTask.objects.get(interval="15m")
            current = self.current // 900000 * 900000
            MarketCandle.objects.bulk_create([
                MarketCandle(symbol=task.symbol, interval=task.interval, open_time=current - age * 900000,
                             close_time=current - (age - 1) * 900000 - 1, open_price=1, high_price=1,
                             low_price=1, close_price=1, volume=1, quote_volume=1)
                for age in range(1, self.recent + 1)
            ])
            with patch.object(deep_budget, "reserve", side_effect=deep_budget.Deferred(8)), patch.object(repair, "_fetch") as fetch:
                with self.assertRaises(deep_budget.Deferred):
                    repair.repair_history(task)
                fetch.assert_not_called()
            self.assertFalse(repair._paced_history("30m"))

    def candles(self, symbol, ages):
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol=symbol, interval="1m", open_time=self.current - age * self.width,
                         close_time=self.current - (age - 1) * self.width - 1, open_price=1, high_price=1,
                         low_price=1, close_price=1, volume=1, quote_volume=1)
            for age in ages
        ])

    def task(self, symbol, *, oldest=None, missing=None, **kwargs):
        ages = [n for n in range(1, self.recent + 1) if n != missing]
        if oldest is not None:
            ages.append(oldest)
        self.candles(symbol, ages)
        return MarketHistoryTask.objects.create(key=symbol, symbol=symbol, interval="1m", kind="maintenance", **kwargs)

    @patch.object(repair, "_fetch", return_value=[{"openTime": 0}])
    def test_wide_old_gap_uses_one_bounded_page_and_returns_lease_on_deferral(self, fetch):
        first = self.task("AAAUSDT", oldest=4000)
        second = self.task("BBBUSDT", attempts=2, completed_at=123)
        with patch.object(deep_budget, "reserve") as reserve:
            repair.run_next()
            self.assertEqual(reserve.call_count, 2)
            self.assertEqual(fetch.call_args.args[0].pk, first.pk)
            self.assertEqual(fetch.call_args.kwargs, {"end": self.current - self.recent * self.width - 1,
                                                      "after": self.current - 3999 * self.width - 1,
                                                      "source_limit": 1500})
            reserve.side_effect = deep_budget.Deferred(8)
            with patch.object(repair, "_first_gap", wraps=repair._first_gap) as scan:
                repair.run_next()
                self.assertEqual(scan.call_count, 1)
                self.assertTrue(scan.call_args.args[-1].endswith(":warm"))
            second.refresh_from_db()
            self.assertEqual(fetch.call_count, 1)
            self.assertEqual(second.completed_at, 123)
            self.assertEqual(second.attempts, 2)
            self.assertEqual(second.lease_until, 0)
            self.assertEqual(second.due_at, self.now + 8)

    @patch.object(repair, "_fetch", return_value=[{"openTime": 0}])
    def test_new_gaps_explicit_history_and_trading_mode_bypass_a_busy_deep_queue(self, fetch):
        task = self.task("AAAUSDT", oldest=4000, missing=5)
        with patch.object(deep_budget, "reserve", side_effect=AssertionError("deep budget used for recent or explicit work")):
            repair.repair_history(task)
            self.assertEqual(fetch.call_args.kwargs, {"start": self.current - 5 * self.width,
                                                      "end": self.current - 4 * self.width - 1})
            task.kind = "history"
            task.before = self.current - 3000 * self.width
            repair.repair_history(task)
            self.assertEqual(fetch.call_args.kwargs, {"end": task.before - 1})
            with override_settings(SIGNAL_MODULE_ONLY=False):
                task.kind = "maintenance"
                repair.repair_history(task)
                self.assertEqual(fetch.call_args.kwargs["start"], self.current - 3999 * self.width)

    @patch.object(repair, "repair_history", return_value=(False, 9))
    def test_due_foreground_jobs_precede_a_woken_fifo_head_and_stale_heads_are_removed(self, handle):
        cold = MarketHistoryTask.objects.create(key="cold", symbol="COLDUSDT", interval="1m", kind="maintenance")
        head = MarketHistoryTask.objects.create(key="head", symbol="HEADUSDT", interval="1m",
                                                kind="maintenance", due_at=self.now + 30)
        foreground = MarketHistoryTask.objects.create(key="clicked", symbol="VIEWUSDT", interval="1m",
                                                      kind="history", priority=1)
        with patch.object(deep_budget, "preferred_task_id", return_value=head.pk) as preferred, \
             patch.object(repair, "notify_ready"):
            repair.run_next()
            self.assertEqual(handle.call_args.args[0].pk, foreground.pk)
            preferred.assert_not_called()
            repair.run_next()
            self.assertEqual(handle.call_args.args[0].pk, head.pk)
            head.refresh_from_db()
            self.assertEqual(head.completed_at, self.now)
            self.assertEqual(head.lease_until, 0)
        with patch.object(deep_budget, "preferred_task_id", return_value=head.pk), \
             patch.object(deep_budget, "cancel_id") as cancel_id:
            MarketHistoryTask.objects.filter(pk=head.pk).update(attempts=1, due_at=self.now + 240)
            repair.run_next()
            self.assertEqual(handle.call_args.args[0].pk, cold.pk)
            cancel_id.assert_called_once_with(head.pk)
            head.refresh_from_db()
            self.assertEqual(head.due_at, self.now + 240)
            self.assertEqual(head.attempts, 1)
            stale_pk = head.pk
            head.delete()
            self.assertFalse(repair.run_next())
            self.assertEqual(cancel_id.call_args.args, (stale_pk,))
            self.assertEqual(cancel_id.call_count, 2)

    @patch.object(deep_budget, "reserve")
    @patch.object(repair, "_fetch", side_effect=TimeoutError)
    def test_exchange_failure_uses_normal_retry_and_recovers(self, fetch, reserve):
        task = self.task("AAAUSDT")
        repair.run_next()
        task.refresh_from_db()
        self.assertEqual(task.attempts, 1)
        self.assertEqual(task.lease_until, 0)
        self.assertGreater(task.due_at, self.now)
        self.assertTrue(reserve.call_args.kwargs["claim"])
        self.mock_time.return_value = self.now + 10
        fetch.side_effect = None
        fetch.return_value = [{"openTime": self.current - 900 * self.width}]
        repair.run_next()
        task.refresh_from_db()
        self.assertEqual(task.attempts, 0)
        self.assertEqual(task.completed_at, self.now + 10)

    @patch.object(deep_budget, "reserve")
    def test_a_long_suspension_in_warm_history_still_allows_older_bars(self, reserve):
        self.candles("AAAUSDT", range(1, 201))
        task = MarketHistoryTask(symbol="AAAUSDT", interval="1m", kind="maintenance")
        with patch.object(repair, "_fetch", return_value=[]) as warm:
            exhausted, _ = repair.repair_history(task)
            self.assertFalse(exhausted)
            self.assertEqual(warm.call_args.kwargs, {"start": self.current - self.recent * self.width,
                                                     "end": self.current - 200 * self.width - 1})
            reserve.assert_not_called()
        with patch.object(repair, "_fetch", return_value=[{"openTime": self.current - 900 * self.width}]) as older:
            exhausted, _ = repair.repair_history(task)
            self.assertFalse(exhausted)
            self.assertEqual(older.call_args.kwargs["end"], self.current - self.recent * self.width - 1)
            self.assertEqual(older.call_args.kwargs["source_limit"], 1500)
            self.assertTrue(reserve.call_args.kwargs["claim"])

    @patch.object(repair, "_fetch", return_value=[])
    def test_two_source_16h_deep_repair_starts_only_one_exchange_page(self, fetch):
        task = MarketHistoryTask(symbol="AAAUSDT", interval="16h")
        width = 16 * 3_600_000
        repair._past_page(task, 0, 3000 * width - 1, width)
        self.assertEqual(fetch.call_args.kwargs, {"end": 3000 * width - 1, "after": -1, "source_limit": 1498})
