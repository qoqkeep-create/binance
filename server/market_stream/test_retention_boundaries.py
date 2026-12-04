from datetime import datetime, timezone
from unittest.mock import patch

from django.test import TestCase

from market_stream import repair, retention, service
from market_stream.core import INTERVAL_MS
from market_stream.models import MarketCandle, MarketHistoryTask


class CandleRetentionBoundaryTests(TestCase):
    # Wednesday, halfway through a minute. Weekly candles start on Monday UTC.
    now = datetime(2026, 12, 2, 12, 7, 30, tzinfo=timezone.utc)

    def seed_boundaries(self, policy):
        now_ms = int(self.now.timestamp() * 1000)
        expected = set()
        for interval, days in policy.items():
            width = INTERVAL_MS[interval]
            raw = now_ms - days * 86_400_000
            if interval == "1w":
                day_start = raw - raw % 86_400_000
                cutoff = day_start - datetime.fromtimestamp(raw / 1000, timezone.utc).weekday() * 86_400_000
            else:
                cutoff = raw - raw % width
            self.assertLess(cutoff, raw)
            for opened in (cutoff - width, cutoff, cutoff + width):
                MarketCandle.objects.create(symbol="EDGEUSDT", interval=interval, open_time=opened,
                                            close_time=opened + width - 1, open_price=1, high_price=1,
                                            low_price=1, close_price=1, volume=1, quote_volume=1)
            expected.update(((interval, cutoff), (interval, cutoff + width)))
        return expected

    def test_collector_keeps_the_intersecting_bar_for_all_configured_intervals(self):
        expected = self.seed_boundaries(service.RETENTION_DAYS)
        service.prune_history(now=int(self.now.timestamp() * 1000), batch_size=1)
        self.assertSetEqual(set(MarketCandle.objects.values_list("interval", "open_time")), expected)

    def test_daily_purge_uses_its_own_retention_days_and_keeps_the_intersecting_bar(self):
        expected = self.seed_boundaries(retention.CANDLE_RETENTION_DAYS)
        with patch.object(retention.timezone, "now", return_value=self.now):
            self.assertEqual(retention.purge_old_candles(), len(retention.CANDLE_RETENTION_DAYS))
        self.assertSetEqual(set(MarketCandle.objects.values_list("interval", "open_time")), expected)

    def test_repair_accepts_the_same_oldest_minute_retained_by_both_cleanup_jobs(self):
        interval = "1m"
        now_ms = int(self.now.timestamp() * 1000)
        oldest = now_ms - 7 * 86_400_000 - 30_000
        task = MarketHistoryTask(symbol="EDGEUSDT", interval=interval, kind="history", before=oldest)
        with patch.object(repair.time, "time", return_value=self.now.timestamp()), \
             patch.object(repair, "_fetch", return_value=[]) as fetch:
            self.assertEqual(repair.repair_history(task), (True, 3600))
            fetch.assert_not_called()
            task.before = oldest + 1
            repair.repair_history(task)
            fetch.assert_called_once_with(task, end=oldest)
