import io
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from unittest.mock import patch

from django.core.cache import cache
from django.db import OperationalError, connections, transaction
from django.test import TestCase, TransactionTestCase, override_settings, skipUnlessDBFeature
from django.utils import timezone

from market_stream import catalog, repair, service
from market_stream.core import INTERVAL_MS, rest_candle
from market_stream.models import MarketCandle, MarketCapitalization, MarketHistoryTask, MarketSymbol
from market_stream.retention import purge_outside_universe
from market_stream.test_fixtures import publish_fixture_universe


@override_settings(MARKET_QUOTE_ASSET="USDT", MARKET_UNIVERSE_SOURCE_URL="")
class TopHundredUniverseTests(TestCase):
    def test_existing_weekly_snapshot_is_limited_before_local_availability(self):
        symbols = [f"COIN{i:03d}USDT" for i in range(101)]
        publish_fixture_universe(*symbols)
        expected = symbols[:100]
        stamp = MarketCapitalization.objects.get(pk="coingecko").refreshed_at
        with patch("market_stream.catalog._fetch_coins") as fetch:
            self.assertFalse(catalog.refresh_market_caps())
            fetch.assert_not_called()
        self.assertEqual(catalog.published_universe(), expected)
        self.assertEqual(catalog.published_universe_for_write(), expected)
        self.assertEqual(catalog.business_universe(symbols[1:]), expected[1:])
        self.assertEqual(catalog.catalog_response(symbols)["availableSymbols"], expected)
        payload = catalog.universe_payload()
        self.assertEqual(payload["updatedAt"], stamp.isoformat())
        self.assertEqual(payload["symbols"], expected)
        self.assertEqual(list(payload["marketCaps"]), expected)
        self.assertEqual(purge_outside_universe(symbols), 0)

    def test_shared_close_invalidates_chart_and_wakes_signals_only_after_commit(self):
        from django.conf import settings
        if not settings.SHARED_SIGNAL_ENGINE:
            self.skipTest("requires integrated signal tables")
        publish_fixture_universe("BTCUSDT")
        now = int(timezone.now().timestamp() * 1000)
        stamp = (now // 900000 - 1) * 900000
        row = rest_candle("BTCUSDT", "15m", [stamp, "1", "2", "1", "1.5", "3", stamp + 899999, "4.5"], now)
        with patch("market_stream.history_cache.invalidate") as invalidate, patch("signal_engine.live_queue.enqueue") as enqueue:
            with self.captureOnCommitCallbacks(execute=True):
                service.persist([row])
                invalidate.assert_not_called()
                enqueue.assert_not_called()
            invalidate.assert_called_once_with("BTCUSDT", "15m")
            enqueue.assert_called_once_with([("BTCUSDT", "15m")])
        self.assertEqual(MarketCandle.objects.count(), 1)
        self.assertEqual([service.RETENTION_DAYS[p] for p in ("15m", "1h", "4h", "1d")], [730, 730, 730, 730])

    def test_reference_assets_do_not_take_up_any_of_the_hundred_slots(self):
        excluded = ["USDTUSDT", "USDCUSDT", "FDUSDUSDT", "USD1USDT", "EURUSDT", "EURCUSDT"]
        eligible = [f"COIN{i:03d}USDT" for i in range(101)]
        publish_fixture_universe(*excluded, *eligible)
        snapshot = MarketCapitalization.objects.get(pk="coingecko")
        self.assertEqual(catalog.rank_universe(snapshot.universe, snapshot.coins), eligible[:100])
        self.assertEqual(catalog.published_universe(), eligible[:100])
        self.assertEqual(catalog.universe_payload()["symbols"], eligible[:100])

    def test_existing_thirty_symbol_snapshot_expands_from_saved_capitalizations(self):
        symbols = [f"COIN{i:03d}USDT" for i in range(101)]
        publish_fixture_universe(*symbols)
        MarketCapitalization.objects.update(universe=symbols[:30])
        with patch("market_stream.catalog._fetch_coins") as provider:
            self.assertTrue(catalog.refresh_market_caps())
            provider.assert_not_called()
        self.assertEqual(catalog.universe_payload()["symbols"], symbols[:100])


@override_settings(MARKET_QUOTE_ASSET="USDT", MARKET_UNIVERSE_SOURCE_URL="")
@patch("market_stream.catalog.BUSINESS_UNIVERSE_LIMIT", 2)
class WeeklyUniverseTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        publish_fixture_universe("BTCUSDT", "ETHUSDT")
        MarketSymbol.objects.create(symbol="SOLUSDT", quote_asset="USDT")

    def test_fiat_and_stablecoins_are_excluded_before_the_rank_cutoff(self):
        caps = {base: {"market_cap": str(cap)} for base, cap in (
            ("USDT", 900), ("USDC", 800), ("EUR", 700), ("EURC", 600),
            ("BTC", 300), ("STABLE", 200), ("SOL", 100),
        )}
        self.assertEqual(catalog.rank_universe([base + "USDT" for base in caps], caps),
                         ["BTCUSDT", "STABLEUSDT"])

    @patch("market_stream.catalog._fetch_coins")
    def test_weekly_rotation_keeps_previous_list_until_complete(self, provider):
        self.assertFalse(catalog.refresh_market_caps())
        provider.assert_not_called()
        MarketCapitalization.objects.update(refreshed_at=timezone.now() - timedelta(days=7))
        provider.return_value = [{"symbol": "SOL", "market_cap": "50"}]
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            catalog.refresh_market_caps()
        self.assertEqual(catalog.published_universe(), ["BTCUSDT", "ETHUSDT"])
        MarketCapitalization.objects.update(attempted_at=timezone.now() - timedelta(hours=6))
        provider.return_value += [{"symbol": "BTC", "market_cap": "100"}, {"symbol": "ETH", "market_cap": "25"}]
        self.assertTrue(catalog.refresh_market_caps())
        self.assertEqual(catalog.published_universe(), ["BTCUSDT", "SOLUSDT"])
        self.assertFalse(catalog.refresh_market_caps())

    @override_settings(MARKET_UNIVERSE_SOURCE_URL="https://example.invalid/api/market/universe")
    @patch("market_stream.catalog.urlopen")
    def test_replica_adopts_only_newer_complete_publication(self, upstream):
        updated_at = timezone.now()
        MarketCapitalization.objects.update(refreshed_at=updated_at - timedelta(days=7))
        data = {"symbols": ["SOLUSDT", "BTCUSDT"], "marketCaps": {"SOLUSDT": "200", "BTCUSDT": "100"},
                "quoteAsset": "USDT", "updatedAt": updated_at.isoformat()}

        def snapshot():
            return io.BytesIO(json.dumps({"data": data}).encode())

        upstream.side_effect = lambda *args, **kwargs: snapshot()
        self.assertTrue(catalog.refresh_market_caps())
        self.assertEqual(catalog.published_universe(), ["SOLUSDT", "BTCUSDT"])
        data["updatedAt"] = (updated_at - timedelta(days=1)).isoformat()
        data["symbols"], data["marketCaps"] = ["ETHUSDT", "BTCUSDT"], {"ETHUSDT": "200", "BTCUSDT": "100"}
        self.assertFalse(catalog.refresh_market_caps())
        data["symbols"] = ["ETHUSDT"]
        with self.assertRaises(ValueError):
            catalog.refresh_market_caps()
        self.assertEqual(catalog.published_universe(), ["SOLUSDT", "BTCUSDT"])

    @patch("market_stream.service.public_request")
    def test_rotation_purges_old_candles_and_queues_new_symbol_in_every_period(self, request):
        def candle(symbol):
            return rest_candle(symbol, "1m", [0, "1", "2", "1", "1.5", "3", 59999, "4.5"], 60000)

        service.persist([candle("BTCUSDT"), candle("ETHUSDT")])
        repair.seed(["BTCUSDT", "ETHUSDT"], intervals=INTERVAL_MS)
        cache.set("market:live:ETHUSDT:1m", candle("ETHUSDT"))

        publish_fixture_universe("BTCUSDT", "SOLUSDT")
        self.assertEqual(purge_outside_universe(["BTCUSDT", "ETHUSDT"]), 0)
        self.assertEqual(purge_outside_universe(["BTCUSDT", "SOLUSDT"]), 1)
        self.assertFalse(MarketHistoryTask.objects.filter(symbol="ETHUSDT").exists())
        self.assertIsNone(cache.get("market:live:ETHUSDT:1m"))
        self.assertTrue(MarketSymbol.objects.filter(symbol="ETHUSDT", active=True).exists())
        self.assertTrue(MarketCandle.objects.filter(symbol="BTCUSDT").exists())
        service.persist([candle("ETHUSDT")])
        self.assertFalse(MarketCandle.objects.filter(symbol="ETHUSDT").exists())
        self.assertEqual(repair.fetch_page("ETHUSDT", "1m"), [])
        request.assert_not_called()

        repair.seed(catalog.published_universe(), intervals=INTERVAL_MS)
        self.assertEqual(set(MarketHistoryTask.objects.filter(symbol="SOLUSDT").values_list("interval", flat=True)),
                         set(INTERVAL_MS))


@skipUnlessDBFeature("has_select_for_update_nowait")
class UniverseWriteLockTests(TransactionTestCase):
    def test_candle_writers_share_the_ranking_lock_but_publication_needs_exclusive_access(self):
        publish_fixture_universe("BTCUSDT", "ETHUSDT")

        def candle(symbol, opened=0):
            return rest_candle(symbol, "1m", [opened, "1", "2", "1", "1.5", "3", opened + 59999, "4.5"], 120000)

        def write_eth():
            try:
                service.persist([candle("ETHUSDT")])
            finally:
                connections.close_all()

        def lock_publication():
            try:
                with transaction.atomic():
                    MarketCapitalization.objects.select_for_update(nowait=True).get(pk="coingecko")
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=1) as pool:
            with transaction.atomic():
                service.persist([candle("BTCUSDT")])
                pool.submit(write_eth).result(timeout=8)
                with self.assertRaises(OperationalError) as blocked:
                    pool.submit(lock_publication).result(timeout=8)
                self.assertEqual(blocked.exception.args[0], 3572)
            pool.submit(lock_publication).result(timeout=8)

        publish_fixture_universe("BTCUSDT", "SOLUSDT")
        service.persist([candle("ETHUSDT", 60000)])
        self.assertEqual(MarketCandle.objects.filter(symbol="ETHUSDT").count(), 1)
