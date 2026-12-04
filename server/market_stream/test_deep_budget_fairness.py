"""Exercise the real collector queue and Redis admission across multiple fairness rounds."""
import os
from concurrent.futures import ThreadPoolExecutor
from unittest import skipUnless
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from redis.exceptions import ConnectionError

from market_stream import deep_budget, repair
from market_stream.models import MarketHistoryTask
from market_stream.test_fast_path import IsolatedMarketRedisMixin


@skipUnless(os.getenv("MARKET_TEST_REDIS_BINARY"), "requires a disposable local Redis server")
@override_settings(SIGNAL_MODULE_ONLY=True)
class DeepBudgetFairnessTests(IsolatedMarketRedisMixin, TestCase):
    def setUp(self):
        cache.clear()
        self.now = 2_000 * 900 + 200
        self.tasks = [MarketHistoryTask(key=f"task{n}", symbol=f"COIN{n}USDT",
                                       interval="15m", kind="maintenance") for n in range(20)]
        MarketHistoryTask.objects.bulk_create(self.tasks)

    def test_twenty_backlogged_contracts_each_get_a_page_before_next_round(self):
        observed = []
        def fill_one_page(task):
            deep_budget.reserve(task)
            deep_budget.reserve(task, claim=True)
            observed.append((task.pk, timer.return_value))
            return False, deep_budget.PAGE_INTERVAL + 1

        with patch("market_stream.deep_budget.time.time", return_value=self.now) as timer, patch.object(
            repair, "repair_history", side_effect=fill_one_page
        ), patch("common.binance.rate_limit_cooldown_remaining", return_value=0):
            for step in range(2400):
                timer.return_value = self.now + step / 5
                repair.run_next()
                if len(observed) == 40:
                    break
        self.assertEqual(len(observed), 40)
        expected = {task.pk for task in self.tasks}
        for start in (0, 20):
            self.assertEqual({pk for pk, _ in observed[start:start + 20]}, expected)
        self.assertTrue(all(later[1] >= earlier[1] + deep_budget.PAGE_INTERVAL
                            for earlier, later in zip(observed, observed[1:])))

    def test_gone_or_cancelled_waiter_cannot_keep_a_slot(self):
        first, stale, live = self.tasks[:3]
        with patch("market_stream.deep_budget.time.time", return_value=self.now) as timer:
            deep_budget.reserve(first, claim=True)
            for task in (stale, live):
                with self.assertRaises(deep_budget.Deferred):
                    deep_budget.reserve(task, claim=True)
            timer.return_value += deep_budget.PAGE_INTERVAL
            self.assertEqual(deep_budget.preferred_task_id(), stale.pk)
            deep_budget.cancel_id(stale.pk)
            timer.return_value += 1
            self.assertEqual(deep_budget.preferred_task_id(), live.pk)
            deep_budget.reserve(live, claim=True)
            self.assertIsNone(deep_budget.preferred_task_id())
            # Simulate an abandoned queue head without a SQL wakeup (worker died).
            with self.assertRaises(deep_budget.Deferred):
                deep_budget.reserve(stale)
            with self.assertRaises(deep_budget.Deferred):
                deep_budget.reserve(first)
            timer.return_value += deep_budget.PAGE_INTERVAL
            self.assertEqual(deep_budget.preferred_task_id(), stale.pk)
            timer.return_value += 31
            self.assertEqual(deep_budget.preferred_task_id(), first.pk)
            deep_budget.reserve(first, claim=True)

    def test_quiet_boundaries_release_exactly_on_schedule(self):
        quarter = self.now // 900 * 900
        task = self.tasks[0]
        for phase in (-11, -10, -1, 0, 89, 90):
            with self.subTest(phase=phase), patch("market_stream.deep_budget.time.time", return_value=quarter + phase):
                cache.clear()
                if -10 <= phase < 90:
                    with self.assertRaises(deep_budget.Deferred) as caught:
                        deep_budget.reserve(task, claim=True)
                    self.assertLessEqual(caught.exception.delay, deep_budget.PAGE_INTERVAL)
                else:
                    deep_budget.reserve(task, claim=True)

    def test_redis_failure_defers_and_recovers_without_consuming_future_slot(self):
        with patch("market_stream.deep_budget.time.time", return_value=self.now):
            with patch.object(cache.client, "get_client", side_effect=ConnectionError("unavailable")):
                with self.assertRaises(deep_budget.Deferred):
                    deep_budget.reserve(self.tasks[0], claim=True)
                self.assertIsNone(deep_budget.preferred_task_id())
                deep_budget.cancel(self.tasks[0])
            deep_budget.reserve(self.tasks[0], claim=True)

    def test_only_one_concurrent_worker_can_claim_a_free_slot(self):
        def claim(task):
            try:
                deep_budget.reserve(task, claim=True)
            except deep_budget.Deferred:
                return False
            return True
        with patch("market_stream.deep_budget.time.time", return_value=self.now), ThreadPoolExecutor(max_workers=8) as pool:
            self.assertEqual(sum(pool.map(claim, self.tasks[:8])), 1)
