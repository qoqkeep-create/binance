from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIRequestFactory, force_authenticate

from market_stream import service
from market_stream.models import MarketSymbol
from market_stream.test_fixtures import publish_fixture_universe
from market_stream.views import SymbolsView, TickersView, WatchlistView


@override_settings(MARKET_QUOTE_ASSET="USDT")
class SymbolCatalogTests(TestCase):
    def setUp(self):
        from users.models import User
        cache.clear()
        self.user = User.objects.create(email="catalog-fixture@example.invalid")

    def request(self, view, path, **kwargs):
        request = APIRequestFactory().get(path)
        force_authenticate(request, user=self.user)
        return view.as_view()(request, **kwargs)

    @patch("market_stream.service.tickers")
    def test_search_returns_the_pagination_contract_decoded_by_ios(self, tickers):
        publish_fixture_universe("BTCUSDT", "ETHUSDT")
        tickers.return_value = [{"symbol": "BTCUSDT"}, {"symbol": "ETHUSDT"}]
        response = self.request(TickersView, "/api/market/tickers/search?query=USDT&size=1&page=0", kind="search")
        data = response.data["data"]
        self.assertEqual({key: data.get(key) for key in ("query", "page", "size", "totalElements", "totalPages")},
                         {"query": "USDT", "page": 0, "size": 1, "totalElements": 2, "totalPages": 2})
        self.assertTrue(data["hasNext"])
        self.assertEqual(data["items"], [{"symbol": "BTCUSDT"}])

    @patch("market_stream.service.public_request")
    def test_catalog_and_defaults_use_durable_directory_after_cache_loss(self, upstream):
        MarketSymbol.objects.create(symbol="ETHUSDT", quote_asset="USDT")
        MarketSymbol.objects.create(symbol="BTCUSDT", quote_asset="USDT")
        MarketSymbol.objects.create(symbol="OLDUSDT", quote_asset="USDT", active=False)
        MarketSymbol.objects.create(symbol="BTCUSDC", quote_asset="USDC")
        publish_fixture_universe("BTCUSDT", "ETHUSDT")
        for view in (SymbolsView, WatchlistView):
            response = self.request(view, "/api/market/symbols")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(set(response.data["data"]["symbols"]), {"BTCUSDT", "ETHUSDT"})
        upstream.assert_not_called()

    @patch("market_stream.service.public_request")
    def test_empty_catalog_fails_promptly_without_requesting_binance(self, upstream):
        response = self.request(SymbolsView, "/api/market/symbols")
        self.assertEqual(response.status_code, 503)
        upstream.assert_not_called()

    @patch("market_stream.service.public_request")
    def test_collector_refresh_persists_active_contracts_and_retains_last_snapshot_on_failure(self, upstream):
        def contract(symbol, **values):
            return {"symbol": symbol, "quoteAsset": "USDT", "status": "TRADING", "contractType": "PERPETUAL", **values}
        upstream.return_value = {"symbols": [contract("BTCUSDT"), contract("ETHUSDT"),
            contract("OLDUSDT", status="SETTLING"), contract("BTCUSDC", quoteAsset="USDC"),
            contract("BTCUSDT_261225", contractType="CURRENT_QUARTER")]}
        self.assertEqual(service.symbols(refresh=True), ["BTCUSDT", "ETHUSDT"])
        cache.clear()
        self.assertEqual(service.symbols(cached_only=True), ["BTCUSDT", "ETHUSDT"])
        upstream.return_value = {"symbols": [contract("BTCUSDT")]}
        service.symbols(refresh=True)
        self.assertFalse(MarketSymbol.objects.get(symbol="ETHUSDT").active)
        upstream.return_value = {"symbols": []}
        with self.assertRaises(ValueError):
            service.symbols(refresh=True)
        cache.clear()
        self.assertEqual(service.symbols(cached_only=True), ["BTCUSDT"])


@override_settings(MARKET_QUOTE_ASSET="USDT")
class SavedCatalogTests(TestCase):
    def setUp(self):
        from users.models import User
        from market_stream.models import MarketCapitalization
        from django.utils import timezone
        cache.clear()
        self.user = User.objects.create_user(email="catalog@example.invalid", password="test-only-password")
        self.other = User.objects.create_user(email="other-catalog@example.invalid", password="test-only-password")
        for symbol in ["BTCUSDT", "ETHUSDT", "ADAUSDT", "1000SHIBUSDT", "NEWUSDT"]:
            MarketSymbol.objects.create(symbol=symbol, quote_asset="USDT")
        MarketCapitalization.objects.create(coins={"BTC": {"market_cap": "1000000"},
            "ETH": {"market_cap": "500000"}, "ADA": {"market_cap": "10000"},
            "SHIB": {"market_cap": "20000"}}, refreshed_at=timezone.now(),
            universe=["BTCUSDT", "ETHUSDT", "1000SHIBUSDT", "ADAUSDT"])

    def call(self, method="get", data=None, user=None):
        request = getattr(APIRequestFactory(), method)("/api/market/watchlist", data or {}, format="json")
        force_authenticate(request, user=user or self.user)
        return WatchlistView.as_view()(request)

    @patch("market_stream.catalog._fetch_coins")
    def test_saved_order_empty_list_and_user_isolation_survive_cache_loss(self, upstream):
        self.assertEqual(self.call("post", {"symbols": ["ADAUSDT", "BTCUSDT", "ADAUSDT"]}).data["code"], 200)
        cache.clear()
        saved = self.call().data["data"]
        self.assertTrue(saved["isCustomized"])
        self.assertEqual(saved["symbols"], ["ADAUSDT", "BTCUSDT"])
        self.assertFalse(self.call(user=self.other).data["data"]["isCustomized"])
        self.call("post", {"symbols": []})
        self.assertEqual(self.call().data["data"]["symbols"], [])
        self.assertTrue(self.call().data["data"]["isCustomized"])
        upstream.assert_not_called()

    def test_invalid_or_delisted_symbols_do_not_replace_saved_watchlist(self):
        self.call("post", {"symbols": ["ETHUSDT"]})
        for data in [{"symbols": ["WRONGUSDT"]}, {"symbols": "BTCUSDT"}, {"symbols": [None]}]:
            self.assertNotEqual(self.call("post", data).data["code"], 200)
            self.assertEqual(self.call().data["data"]["symbols"], ["ETHUSDT"])

    def test_catalog_pool_uses_market_cap_and_underlying_bundle_and_excludes_missing_cap(self):
        result = self.call().data["data"]
        self.assertEqual(result["availableSymbols"], ["BTCUSDT", "ETHUSDT", "1000SHIBUSDT", "ADAUSDT"])
        self.assertEqual(result["marketCaps"]["1000SHIBUSDT"], "20000")
        self.assertNotIn("NEWUSDT", result["marketCaps"])
        self.assertIsNotNone(result["marketCapsUpdatedAt"])

    def test_business_pool_freezes_the_cap_top_100(self):
        from django.utils import timezone
        from market_stream.catalog import business_universe, refresh_market_caps
        from market_stream.models import MarketCapitalization
        symbols = [f"COIN{i:03d}USDT" for i in range(450)]
        MarketSymbol.objects.bulk_create([MarketSymbol(symbol=s, quote_asset="USDT") for s in symbols])
        coins = {f"COIN{i:03d}": {"market_cap": str(1000000 - i)} for i in range(450)}
        MarketCapitalization.objects.update(coins=coins, refreshed_at=timezone.now(), universe=[])
        self.assertTrue(refresh_market_caps())
        pool = business_universe([s for s in symbols])
        self.assertEqual(len(pool), 100)
        self.assertEqual(pool[0], "COIN000USDT")
        self.assertEqual(pool[-1], "COIN099USDT")
        self.assertNotIn("COIN100USDT", pool)
        self.assertNotIn("COIN100USDT", business_universe(symbols[1:]))

    def test_business_pool_stays_empty_without_cap_snapshot(self):
        from market_stream.catalog import business_universe
        from market_stream.models import MarketCapitalization
        MarketCapitalization.objects.all().delete()
        pool = business_universe(["BTCUSDT", "ETHUSDT", "ADAUSDT", "1000SHIBUSDT", "NEWUSDT"])
        self.assertEqual(pool, [])

    @patch("market_stream.service.tickers")
    def test_tickers_search_is_confined_to_business_pool(self, tickers):
        from django.utils import timezone
        from market_stream.models import MarketCapitalization
        MarketSymbol.objects.create(symbol="OUTUSDT", quote_asset="USDT")
        MarketCapitalization.objects.update(coins={"BTC": {"market_cap": "1000000"},
                                                   "ETH": {"market_cap": "500000"}},
                                            refreshed_at=timezone.now(), universe=["BTCUSDT", "ETHUSDT"])
        tickers.return_value = [{"symbol": "BTCUSDT"}, {"symbol": "ETHUSDT"}, {"symbol": "OUTUSDT"}]
        request = APIRequestFactory().get("/api/market/tickers?query=USDT")
        force_authenticate(request, user=self.user)
        data = TickersView.as_view()(request).data["data"]
        self.assertEqual([row["symbol"] for row in data["items"]], ["BTCUSDT", "ETHUSDT"])
        self.assertEqual(data["totalElements"], 2)

    @patch("market_stream.catalog.BUSINESS_UNIVERSE_LIMIT", 2)
    @patch("market_stream.catalog._fetch_coins")
    def test_weekly_refresh_does_not_refetch_fresh_snapshot(self, upstream):
        from market_stream.catalog import refresh_market_caps
        self.assertFalse(refresh_market_caps())
        upstream.assert_not_called()

    @patch("market_stream.catalog.BUSINESS_UNIVERSE_LIMIT", 1)
    @patch("market_stream.catalog._fetch_coins")
    def test_due_refresh_persists_decimal_amounts_and_skips_next_week(self, upstream):
        from datetime import timedelta
        from django.utils import timezone
        from market_stream.models import MarketCapitalization
        from market_stream.catalog import refresh_market_caps
        MarketCapitalization.objects.update(refreshed_at=timezone.now() - timedelta(days=8))
        upstream.return_value = [{"symbol": "eth", "id": "ethereum", "market_cap": "123456789012345.125"},
                                 {"symbol": "eth", "id": "smaller-token", "market_cap": "12"}]
        self.assertTrue(refresh_market_caps())
        self.assertEqual(MarketCapitalization.objects.get().coins["ETH"]["market_cap"], "123456789012345.125")
        self.assertFalse(refresh_market_caps())
        upstream.assert_called_once()

    @patch("market_stream.catalog._fetch_coins", side_effect=TimeoutError)
    def test_failed_refresh_keeps_snapshot_and_backs_off(self, upstream):
        from datetime import timedelta
        from django.utils import timezone
        from market_stream.models import MarketCapitalization
        from market_stream.catalog import refresh_market_caps
        MarketCapitalization.objects.update(refreshed_at=timezone.now() - timedelta(days=8))
        original = MarketCapitalization.objects.get().coins
        with self.assertRaises(TimeoutError):
            refresh_market_caps()
        self.assertEqual(MarketCapitalization.objects.get().coins, original)
        self.assertFalse(refresh_market_caps())
        upstream.assert_called_once()

    @patch("market_stream.catalog.time.sleep")
    @patch("market_stream.catalog._fetch_coins")
    def test_later_batch_failure_does_not_publish_partial_ranking(self, upstream, sleep):
        from datetime import timedelta
        from django.utils import timezone
        from market_stream.models import MarketCapitalization
        from market_stream.catalog import refresh_market_caps
        MarketCapitalization.objects.update(refreshed_at=timezone.now() - timedelta(days=8))
        MarketSymbol.objects.bulk_create([MarketSymbol(symbol=f"TEST{i}USDT", quote_asset="USDT") for i in range(60)])
        original = MarketCapitalization.objects.get().coins
        upstream.side_effect = [[{"symbol": "btc", "market_cap": "99"}], TimeoutError()]
        with self.assertRaises(TimeoutError):
            refresh_market_caps()
        self.assertEqual(MarketCapitalization.objects.get().coins, original)


class MarketCapitalizationProviderTests(TestCase):
    @patch("market_stream.catalog.time.sleep")
    @patch("market_stream.catalog.urlopen")
    def test_rate_limit_waits_for_provider_before_retrying(self, upstream, sleep):
        import io
        from urllib.error import HTTPError
        from market_stream.catalog import _fetch_coins
        response = io.BytesIO(b'[{"symbol":"btc","market_cap":123}]')
        upstream.side_effect = [HTTPError("https://example.invalid", 429, "Rate limited",
                                         {"Retry-After": "60"}, None), response]
        self.assertEqual(_fetch_coins(["BTC"])[0]["market_cap"], 123)
        sleep.assert_called_once_with(60)
        self.assertEqual(upstream.call_count, 2)

    @patch("market_stream.catalog.time.sleep")
    @patch("market_stream.catalog.urlopen")
    def test_permanent_provider_errors_are_not_retried(self, upstream, sleep):
        from urllib.error import HTTPError
        from market_stream.catalog import _fetch_coins
        upstream.side_effect = HTTPError("https://example.invalid", 400, "Invalid request", {}, None)
        with self.assertRaises(HTTPError):
            _fetch_coins(["BTC"])
        upstream.assert_called_once()
        sleep.assert_not_called()

    @patch("market_stream.catalog.time.sleep")
    @patch("market_stream.catalog.urlopen")
    def test_provider_failure_has_a_bounded_retry_budget(self, upstream, sleep):
        from urllib.error import HTTPError
        from market_stream.catalog import _fetch_coins
        upstream.side_effect = HTTPError("https://example.invalid", 429, "Rate limited", {}, None)
        with self.assertRaises(HTTPError):
            _fetch_coins(["BTC"])
        self.assertEqual(upstream.call_count, 3)
        self.assertEqual(sleep.call_count, 2)


@override_settings(MARKET_QUOTE_ASSET="USDT")
class MeasureExclusionTests(TestCase):
    def setUp(self):
        from users.models import User
        cache.clear()
        self.user = User.objects.create(email="measure-fixture@example.invalid")

    @patch("market_stream.service.public_request")
    def test_directory_excludes_measure_stablecoins(self, upstream):
        def contract(symbol):
            return {"symbol": symbol, "quoteAsset": "USDT", "status": "TRADING", "contractType": "PERPETUAL"}
        upstream.return_value = {"symbols": [contract("BTCUSDT"), contract("USDCUSDT"),
                                             contract("FRAXUSDT"), contract("USTCUSDT")]}
        self.assertEqual(service.symbols(refresh=True), ["BTCUSDT"])
        self.assertFalse(MarketSymbol.objects.filter(symbol="USDCUSDT").exists())

    def test_business_pool_excludes_measure_even_with_larger_cap(self):
        from django.utils import timezone
        from market_stream.catalog import rank_universe
        MarketSymbol.objects.create(symbol="BTCUSDT", quote_asset="USDT")
        MarketSymbol.objects.create(symbol="USDCUSDT", quote_asset="USDT")
        coins = {"USDC": {"market_cap": "9000000"}, "BTC": {"market_cap": "1000000"}}
        self.assertEqual(rank_universe(["BTCUSDT", "USDCUSDT"], coins), ["BTCUSDT"])

    def test_purge_measure_symbols_removes_existing_market_rows(self):
        from market_stream.models import MarketCandle, MarketWatchlist
        from market_stream.retention import purge_measure_symbols
        MarketSymbol.objects.create(symbol="BTCUSDT", quote_asset="USDT")
        MarketSymbol.objects.create(symbol="USDCUSDT", quote_asset="USDT")
        for symbol in ("BTCUSDT", "USDCUSDT"):
            MarketCandle.objects.create(symbol=symbol, interval="1m", open_time=1, close_time=2,
                                        open_price=1, high_price=1, low_price=1, close_price=1,
                                        volume=0, quote_volume=0)
        MarketWatchlist.objects.create(user=self.user, quote_asset="USDT", symbols=["USDCUSDT", "BTCUSDT"])
        self.assertEqual(purge_measure_symbols(), 1)
        self.assertFalse(MarketSymbol.objects.filter(symbol="USDCUSDT").exists())
        self.assertFalse(MarketCandle.objects.filter(symbol="USDCUSDT").exists())
        self.assertTrue(MarketCandle.objects.filter(symbol="BTCUSDT").exists())
        self.assertEqual(MarketWatchlist.objects.get(user=self.user).symbols, ["BTCUSDT"])
        self.assertEqual(purge_measure_symbols(), 0)
