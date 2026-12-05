import hashlib
from unittest.mock import patch

from django.core.cache import cache
from django.db import transaction
from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from market_stream import daily_ranges, repair, service
from market_stream.core import INTERVAL_MS, rest_candle
from market_stream.daily_ranges import AUDIT_SECONDS, CACHE_KEY, DailyRanges
from market_stream.models import MarketCandle, MarketHistoryTask
from market_stream.retention import purge_old_candles
from market_stream.views import DailyRangesView


DAY = INTERVAL_MS["1d"]
TODAY = 20_000 * DAY


class MarketDailyRangeTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    def candle(self, symbol, start, *, high="110", low="90", interval="1d"):
        return rest_candle(symbol, interval, [start, "100", high, low, "100", "1", start + INTERVAL_MS[interval] - 1, "100"], TODAY + DAY)

    def test_bounds_include_the_retention_edge_and_wait_for_history_or_listing(self):
        cutoff = TODAY - 730 * DAY
        cache.set("market:onboard", {"NEWUSDT": TODAY - 3 * DAY + 10})
        service.persist([
            self.candle("BTCUSDT", cutoff - DAY, high="990", low="1"),
            self.candle("BTCUSDT", cutoff, high="120"),
            self.candle("BTCUSDT", TODAY - DAY, low="80"),
            self.candle("BTCUSDT", TODAY, high="995", low="1"),
            self.candle("BTCUSDT", TODAY - 60_000, high="995", low="1", interval="1m"),
            self.candle("NEWUSDT", TODAY - 2 * DAY),
            self.candle("NEWUSDT", TODAY - DAY),
            self.candle("ETHUSDT", TODAY - 365 * DAY),
            self.candle("ETHUSDT", TODAY - DAY),
            self.candle("OLDUSDT", cutoff),
            self.candle("OLDUSDT", TODAY - DAY),
        ])
        snapshot = DailyRanges().refresh(["BTCUSDT", "NEWUSDT", "ETHUSDT"], now=TODAY + 5000)
        self.assertEqual(set(snapshot["ranges"]), {"BTCUSDT", "NEWUSDT"})
        self.assertEqual(float(snapshot["ranges"]["BTCUSDT"]["high"]), 120)
        self.assertEqual(float(snapshot["ranges"]["BTCUSDT"]["low"]), 80)
        self.assertEqual(snapshot["asOf"], TODAY)

        request = APIRequestFactory().get("/api/market/daily-ranges")
        force_authenticate(request, user=type("User", (), {"is_authenticated": True})())
        from market_stream.test_fixtures import publish_fixture_universe
        publish_fixture_universe("BTCUSDT", "NEWUSDT")
        with self.assertNumQueries(2):
            self.assertEqual(DailyRangesView.as_view()(request).data["data"], snapshot)

        purge_old_candles(now=TODAY + DAY // 2)
        self.assertFalse(MarketCandle.objects.filter(interval="1d", open_time=cutoff - DAY).exists())
        self.assertTrue(MarketCandle.objects.filter(interval="1d", open_time=cutoff).exists())

    def test_bounds_batch_only_requested_symbols_and_publish_one_snapshot(self):
        symbols = [f"COIN{i:02d}USDT" for i in range(17)]
        rows = [self.candle(symbol, TODAY - days * DAY) for symbol in symbols for days in (730, 1)]
        service.persist(rows)
        with self.assertNumQueries(2):
            snapshot = DailyRanges().refresh([*symbols, symbols[0]], now=TODAY)
        self.assertEqual(set(snapshot["ranges"]), set(symbols))

    def test_idle_polls_are_sql_free_and_daily_commits_only_refresh_the_changed_symbol(self):
        refresher = DailyRanges()
        symbols = ["BTCUSDT", "ETHUSDT"]
        service.persist([self.candle(symbol, TODAY - days * DAY) for symbol in symbols for days in (730, 1)])
        initial = refresher.refresh(symbols, now=TODAY)
        with self.captureOnCommitCallbacks(execute=True):
            service.persist([self.candle("BTCUSDT", TODAY - 60_000, interval="1m")])
        with self.assertNumQueries(0):
            self.assertEqual(refresher.refresh(symbols, now=TODAY + 15000), initial)

        with self.captureOnCommitCallbacks(execute=True):
            service.persist([self.candle("BTCUSDT", TODAY - DAY, high="130")])
        with patch.object(daily_ranges, "_load_bounds", wraps=daily_ranges._load_bounds) as load:
            revised = refresher.refresh(symbols, now=TODAY + 30000)
        load.assert_called_once_with(["BTCUSDT"], TODAY, {})
        self.assertEqual(float(revised["ranges"]["BTCUSDT"]["high"]), 130)
        self.assertEqual(revised["ranges"]["ETHUSDT"], initial["ranges"]["ETHUSDT"])

        service.persist([self.candle("SOLUSDT", TODAY - days * DAY) for days in (730, 1)])
        with patch.object(daily_ranges, "_load_bounds", wraps=daily_ranges._load_bounds) as load:
            rotated = refresher.refresh(["BTCUSDT", "SOLUSDT"], now=TODAY + 45000)
        load.assert_called_once_with(["SOLUSDT"], TODAY, {})
        self.assertEqual(set(rotated["ranges"]), {"BTCUSDT", "SOLUSDT"})

    def test_rollover_expires_old_extreme_and_audits_recover_missing_revision_or_cache(self):
        refresher = DailyRanges()
        symbols = ["BTCUSDT"]
        service.persist([
            self.candle("BTCUSDT", TODAY - 730 * DAY, high="200"),
            self.candle("BTCUSDT", TODAY - 729 * DAY),
            self.candle("BTCUSDT", TODAY - DAY),
            self.candle("BTCUSDT", TODAY),
        ])
        initial = refresher.refresh(symbols, now=TODAY)
        self.assertEqual(float(initial["ranges"]["BTCUSDT"]["high"]), 200)
        rotated = refresher.refresh(symbols, now=TODAY + DAY)
        self.assertEqual(rotated["asOf"], TODAY + DAY)
        self.assertEqual(float(rotated["ranges"]["BTCUSDT"]["high"]), 110)

        MarketCandle.objects.filter(symbol="BTCUSDT", open_time=TODAY).update(high_price=150)
        audited = refresher.refresh(symbols, now=TODAY + DAY + AUDIT_SECONDS * 1000)
        self.assertEqual(float(audited["ranges"]["BTCUSDT"]["high"]), 150)
        cache.delete(CACHE_KEY)
        with self.assertNumQueries(1):
            self.assertEqual(refresher.refresh(symbols, now=TODAY + DAY + AUDIT_SECONDS * 1000 + 15000), audited)

    def test_a_rolled_back_daily_revision_does_not_trigger_recalculation(self):
        refresher = DailyRanges()
        symbols = ["BTCUSDT"]
        service.persist([self.candle("BTCUSDT", TODAY - days * DAY) for days in (730, 1)])
        initial = refresher.refresh(symbols, now=TODAY)
        with self.captureOnCommitCallbacks(execute=True):
            with self.assertRaises(RuntimeError), transaction.atomic():
                service.persist([self.candle("BTCUSDT", TODAY - DAY, high="180")])
                raise RuntimeError("rollback test candle")
        with self.assertNumQueries(0):
            self.assertEqual(refresher.refresh(symbols, now=TODAY + 15000), initial)

    def test_seed_reopens_existing_exhausted_daily_task_and_fetches_extra_year(self):
        old_key = hashlib.sha256(b"BTCUSDT:1d:0:maintenance").hexdigest()
        MarketHistoryTask.objects.create(key=old_key, symbol="BTCUSDT", interval="1d", kind="maintenance", exhausted=True)
        repair.seed(["BTCUSDT"])
        task = MarketHistoryTask.objects.get(symbol="BTCUSDT", interval="1d", kind="maintenance")
        self.assertNotEqual(task.key, old_key)
        self.assertFalse(task.exhausted)

        service.persist([self.candle("BTCUSDT", TODAY - days * DAY) for days in range(1, 366)])
        with patch("market_stream.repair.time.time", return_value=TODAY / 1000), patch.object(service, "public_request", return_value=[]) as request:
            repair.repair_history(task)
        self.assertEqual(request.call_args.args[1], {
            "pair": "BTCUSDT", "contractType": "PERPETUAL", "interval": "1d", "limit": 365,
            "startTime": TODAY - 730 * DAY, "endTime": TODAY - 365 * DAY - 1,
        })
