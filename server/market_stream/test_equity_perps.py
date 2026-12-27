"""Only exchange fixtures and isolated Redis. No trade or brokerage clients."""
import asyncio
import json
import os
import time
from types import SimpleNamespace
from decimal import Decimal
from unittest import skipUnless
from unittest.mock import AsyncMock, patch

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIClient

from market_stream import bus, equity_live, equity_perps as equity, equity_ranking as ranking, fanout, service
from market_stream.test_fast_path import IsolatedMarketRedisMixin
from market_stream.websocket import matches, validate_subscription
from web.validation import merge_settings


def contract(symbol="TSLAUSDT", **overrides):
    return {"symbol": symbol, "pair": symbol, "quoteAsset": "USDT", "marginAsset": "USDT",
            "underlyingType": "EQUITY", "contractType": "TRADIFI_PERPETUAL", "status": "TRADING", **overrides}


def event():
    return {"ct": equity.CONTRACT, "ps": "TSLAUSDT", "E": 120003, "k": {
        "t": 60000, "T": 119999, "i": "1m", "x": True,
        "o": "210", "h": "214", "l": "208", "c": "212", "v": "10", "q": "2120"}}


@override_settings(MARKET_PROVIDER="binance")
class EquityPerpsTests(SimpleTestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        equity.cache_directory({"symbols": [contract()]})
        cache.set(ranking.RANKING, {"asOf": int(time.time()), "symbols": ["TSLAUSDT"]})
        self.client = APIClient()
        self.client.force_authenticate(SimpleNamespace(is_authenticated=True, pk=101, id=101))

    @patch.object(service, "public_request")
    def test_directory_is_not_a_tradable_crypto_universe(self, public):
        public.return_value = {"symbols": [
            contract(), contract("BTCUSDT", contractType="PERPETUAL", underlyingType="COIN"),
            contract("XAUUSDT", underlyingType="COMMODITY"), contract("AMZNUSDT", status="PENDING_TRADING"),
            contract("OTHERUSDT", underlyingType="HK_EQUITY"), contract("SPYUSD1", quoteAsset="USD1"),
            contract("NVDAUSDT", marginAsset="USDC"), contract("INVALIDUSDT", pair="ETHUSDT")]}
        self.assertEqual(service.symbols(), ["BTCUSDT"])
        self.assertEqual(equity.directory(), ["TSLAUSDT"])
        self.assertEqual(public.call_count, 1)

    @patch.object(service, "public_request")
    def test_auth_and_bounded_parameters_before_any_history_request(self, public):
        params = {"symbol": "TSLAUSDT", "interval": "5m"}
        for path in ("quotes", "klines"):
            url = "/api/equity-perps/" + path
            self.assertIn(APIClient().get(url, params).status_code, (401, 403))
            self.assertEqual(self.client.post(url, params).status_code, 405)
        for bad in ({"symbol": "BTCUSDT"}, {"interval": "1s"}, {"beforeOpenTime": 0}, {"limit": 1501}):
            self.assertEqual(self.client.get(url, {**params, **bad}).status_code, 400)
        public.assert_not_called()

    @patch.object(service, "public_request")
    def test_native_history_exclusive_boundary_and_cache(self, public):
        public.return_value = [[300000, "1", "3", "0.5", "2", "42", 599999, "84"]]
        params = {"symbol": "TSLAUSDT", "interval": "5m", "beforeOpenTime": 600000, "limit": 10}
        for _ in range(2):
            response = self.client.get("/api/equity-perps/klines", params)
            self.assertEqual(response.status_code, 200)
            row, = response.json()["data"]["items"]
            self.assertEqual((row["openTime"], row["closePrice"], row["contractType"]), (300000, 2, equity.CONTRACT))
        public.assert_called_once()
        self.assertEqual(public.call_args.args, ("/fapi/v1/continuousKlines", {
            "pair": "TSLAUSDT", "interval": "5m", "limit": 10, "contractType": "TRADIFI_PERPETUAL", "endTime": 599999}))
        public.return_value = [[600000, "2", "1", "2", "3", "42", 899999, "84"]]
        self.assertEqual(self.client.get("/api/equity-perps/klines", {**params, "limit": 8}).status_code, 503)

    @patch.object(bus, "publish_batch")
    @patch.object(service, "public_request")
    def test_only_eligible_quotes_newest_tick_wins(self, public, publish):
        public.return_value = [{"symbol": s, "lastPrice": 100, "closeTime": 60000}
                               for s in ("BTCUSDT", "TSLAUSDT")]
        tick = {"s": "TSLAUSDT", "c": "111", "h": "116", "l": "90", "q": "242", "P": "11", "E": 61000}
        equity.update_tickers([tick, {**tick, "s": "BTCUSDT"}, {**tick, "c": "99", "E": 59999}])
        row, = self.client.get("/api/equity-perps/quotes").json()["data"]["items"]
        self.assertEqual((row["symbol"], row["lastPrice"], row["lowPrice"], row["quoteVolume24h"]),
                         ("TSLAUSDT", 111, 90, 242))
        self.assertEqual(row.pop("rank"), 1)
        self.assertEqual(row.pop("profile")["name"], "特斯拉")
        publish.assert_called_once_with("equity.ticker.batch", [("all", {"items": [row], "eventTime": 61000})])
        self.assertIsNone(cache.get("market:tickers"))

    @patch.object(service, "public_request")
    def test_featured_equities_and_etfs_follow_ranked_companies_without_duplicate_ranks(self, public):
        extra = ["STXXUSDT", "DAMDUSDT", "WDCUSDT", "IBITUSDT", "TSLAUSDT"]
        equity.cache_directory({"symbols": [contract(s) for s in extra] + [
            contract("STXUSDT", contractType="PERPETUAL", underlyingType="COIN"),
            contract("SOXLUSDT", status="PENDING_TRADING")]})
        public.return_value = [{"symbol": s, "lastPrice": 20} for s in extra]
        items = self.client.get("/api/equity-perps/quotes").json()["data"]["items"]
        self.assertEqual([row["symbol"] for row in items], ["TSLAUSDT", "WDCUSDT", "STXXUSDT", "DAMDUSDT"])
        self.assertEqual([row["rank"] for row in items], [1, None, None, None])
        self.assertEqual(items[2]["profile"]["name"], "希捷科技")
        self.assertEqual(items[3]["profile"]["category"], "2 倍反向 ETF")
        self.assertNotIn("STXUSDT", ranking.FEATURED)
        with patch.object(bus, "publish_batch") as publish:
            equity.update_tickers([{"s": s, "c": 20} for s in extra])
            ticks = publish.call_args.args[1][0][1]["items"]
            self.assertEqual({t["symbol"] for t in ticks}, set(equity.directory()))
            self.assertTrue(all("profile" not in t for t in ticks))
        cache.delete(ranking.RANKING)
        self.assertEqual(equity.directory(cached_only=True), [])

    def test_featured_list_and_large_user_watchlist(self):
        self.assertEqual(len(ranking.FEATURED), 45)
        self.assertEqual(sum(p["kind"] == "etf" for p in ranking.FEATURED.values()), 12)
        self.assertTrue(all(p["description"] and p["name"] for p in ranking.FEATURED.values()))
        all_featured = list(ranking.FEATURED)
        self.assertEqual(merge_settings({}, {"equityWatchlist": all_featured})["equityWatchlist"], all_featured)
        listing = {"Nasdaq Traded": "Y", "Test Issue": "N"}
        listings = [{**listing, "Symbol": "STX", "ETF": "N"}, {**listing, "Symbol": "STXX", "ETF": "Y"}]
        self.assertEqual(ranking.rank_companies(["STXXUSDT"], listings, [{"symbol": "STX", "marketCap": 1}]),
                         ["STXXUSDT"])

    def test_previous_larger_ranking_and_ticker_cache_are_trimmed(self):
        pairs = [f"T{i}USDT" for i in range(100)]
        cache.set(ranking.RANKING, {"symbols": pairs, "asOf": int(time.time())})
        equity.cache_directory({"symbols": [contract(s) for s in pairs]})
        cache.set(equity.LIVE_QUOTES, {pairs[30]: {"eventTime": 0}})
        ranking.refresh(pairs)
        self.assertEqual(cache.get(ranking.RANKING)["symbols"], pairs[:30])
        with patch.object(bus, "publish_batch"):
            equity.update_tickers([{"s": s, "c": 10, "E": 5} for s in pairs])
        self.assertEqual(set(cache.get(equity.LIVE_QUOTES)), set(pairs[:30]))

    def test_listing_flags_aliases_and_company_order(self):
        def listing(ticker, etf="N"):
            return {"Symbol": ticker, "ETF": etf, "Test Issue": "N", "Nasdaq Traded": "Y"}
        listings = [listing("BRK.B"), listing("TSLA"), listing("IBIT", "Y"), listing("MSTR"),
                    listing("STRC"), listing("NVDA")]
        stocks = [{"symbol": s, "marketCap": x} for s, x in [
            ("BRK/B", "1100"), ("IBIT", "4300"), ("TSLA", "1200"), ("MSTR", 0),
            ("NVDA", "NaN"), ("SPY", 50000)]]
        stocks.append({"symbol": "STRC", "marketCap": 5000, "name": "Preferred Stock"})
        pairs = [s + "USDT" for s in ("BRKB", "TSLA", "IBIT", "NVDA", "MSTR", "STRC", "SPY")]
        self.assertEqual(ranking.rank_companies(pairs, listings, stocks), ["TSLAUSDT", "BRKBUSDT"])

    @patch.object(ranking.requests, "get")
    def test_ranking_refresh_is_bounded_and_keeps_last_complete_pool(self, get):
        pairs = [f"T{i}USDT" for i in range(33)]
        directory = SimpleNamespace(raise_for_status=lambda: None, content=(
            "Nasdaq Traded|Symbol|Test Issue|ETF\n" + "".join(f"Y|T{i}|N|N\n" for i in range(33))).encode())
        rows = [{"symbol": f"T{i}", "marketCap": str(Decimal(i) + 1)} for i in range(33)]
        screener = SimpleNamespace(raise_for_status=lambda: None, json=lambda: {"data": {"rows": rows}})
        get.side_effect = [directory, screener, directory, screener]
        cache.delete(ranking.RANKING)
        ranking.refresh(pairs)
        expected = pairs[::-1][:30]
        self.assertEqual(cache.get(ranking.RANKING)["symbols"], expected)
        self.assertEqual(list(ranking.pool(pairs)), expected)
        self.assertEqual(list(ranking.pool(pairs[:-1])), expected[1:])
        ranking.refresh(pairs)
        self.assertEqual(get.call_count, 2)
        rows.clear()
        cache.delete(ranking.RANKING + ":attempt")
        with patch.object(ranking, "REFRESH_SECONDS", 0), self.assertRaises(ValueError):
            ranking.refresh(pairs)
        self.assertEqual(list(ranking.pool(pairs)), expected)

    @patch.object(service, "public_request")
    @patch.object(ranking.requests, "get", side_effect=ranking.requests.ReadTimeout("timeout"))
    def test_nasdaq_timeout_seeds_fallback_pool_and_serves_quotes(self, _get, public):
        pairs = ["NVDAUSDT", "AAPLUSDT", "TSLAUSDT", "QQQUSDT"]
        equity.cache_directory({"symbols": [contract(s) for s in pairs]})
        cache.delete(ranking.RANKING)
        cache.delete(ranking.RANKING + ":attempt")
        public.return_value = [{"symbol": s, "lastPrice": 100, "closeTime": 60000} for s in pairs]
        response = self.client.get("/api/equity-perps/quotes")
        self.assertEqual(response.status_code, 200)
        items = response.json()["data"]["items"]
        self.assertEqual([row["symbol"] for row in items], ["NVDAUSDT", "AAPLUSDT", "TSLAUSDT", "QQQUSDT"])
        self.assertEqual([row["rank"] for row in items], [1, 2, 3, None])

    @patch.object(ranking.requests, "get", side_effect=ranking.requests.ReadTimeout("timeout"))
    def test_nasdaq_timeout_preserves_existing_live_ranking(self, _get):
        pairs = ["NVDAUSDT", "TSLAUSDT", "AAPLUSDT"]
        cache.set(ranking.RANKING, {"asOf": 0, "symbols": ["TSLAUSDT", "AAPLUSDT"]})
        cache.delete(ranking.RANKING + ":attempt")
        ranking.refresh(pairs)
        self.assertEqual(cache.get(ranking.RANKING)["symbols"], ["TSLAUSDT", "AAPLUSDT"])

    @patch.object(service, "public_request")
    def test_out_of_pool_perpetual_cannot_receive_history_or_streams(self, public):
        equity.cache_directory({"symbols": [contract(), contract("IBITUSDT")]})
        with patch.object(bus, "publish_batch") as publish:
            equity.update_tickers([{"s": "IBITUSDT", "c": 100, "E": 100}])
            publish.assert_not_called()
        self.assertEqual(self.client.get("/api/equity-perps/klines", {
            "symbol": "IBITUSDT", "interval": "1h"}).status_code, 400)
        public.assert_not_called()

    def test_equity_preferences_keep_an_explicitly_empty_list(self):
        from web.validation import SettingsValidationError
        previous = {"signalWatchlist": ["crypto"], "equityWatchlist": ["TSLAUSDT"]}
        patch = {"equitySignalWatchlist": ["stock"], "equityWatchlist": []}
        self.assertEqual(merge_settings(previous, patch), {**previous, **patch})
        for invalid in (["TSLA"], [None], ["TSLAUSDT"] * (ranking.MAX_POOL_SIZE + 1)):
            with self.assertRaises(SettingsValidationError):
                merge_settings(previous, {"equityWatchlist": invalid})

    def test_topic_scope_and_preferences(self):
        channel, filters = validate_subscription({"channel": "equity.kline",
            "filters": {"symbols": ["TSLAUSDT"], "intervals": ["1m"]}})
        with self.assertRaises(ValueError):
            validate_subscription({"channel": channel})
        self.assertEqual(bus.subscription_topics({channel: filters}), {"integrated:market:v2:equity.kline:TSLAUSDT:1m"})
        self.assertFalse(matches({"channel": channel}, {"market.kline": filters}, 1, "ordinary"))
        self.assertIsNone(equity.live_candle({**event(), "ct": "PERPETUAL"}, {"TSLAUSDT"}))
        self.assertIsNone(equity.live_candle(event(), {"NVDAUSDT"}))
        previous = {"selectedSymbol": "BTCUSDT", "chart": {"interval": "3m"}, "equityChart": {"studies": []}}
        current = merge_settings(previous, {"activeNav": "美股", "equitySymbol": "TSLAUSDT", "equityChart": {"interval": "1d"}})
        self.assertEqual(current["equityChart"], {"interval": "1d", "studies": []})
        self.assertEqual(current["chart"], previous["chart"])
        self.assertEqual(current["selectedSymbol"], "BTCUSDT")


@skipUnless(os.getenv("MARKET_TEST_REDIS_BINARY"), "requires isolated Redis")
class EquityStreamTests(IsolatedMarketRedisMixin, SimpleTestCase):
    async def test_viewer_lease_subscription_change_and_closed_sequence(self):
        await asyncio.to_thread(equity.cache_directory, {"symbols": [contract()]})
        await asyncio.to_thread(cache.set, ranking.RANKING, {"asOf": int(time.time()), "symbols": ["TSLAUSDT"]})
        queue = asyncio.Queue()
        member = await fanout.get_fanout().attach(queue, lambda _: True)
        try:
            await member.update({"integrated:market:v2:equity.kline:TSLAUSDT:1m",
                                 "integrated:market:v2:equity.ticker.batch:all:-"})
            await member.renew_equity()
            self.assertEqual(await asyncio.to_thread(equity_live.viewed), {"TSLAUSDT"})
            self.assertFalse(await asyncio.to_thread(bus.connection().zcard, bus.ACTIVE_SYMBOLS_KEY))
            socket = AsyncMock()
            socket.recv.side_effect = [json.dumps({"data": event()}), ConnectionError()]
            with self.assertRaises(ConnectionError):
                await equity_live.receive(socket, "NVDAUSDT")
            self.assertEqual([json.loads(call.args[0])["method"] for call in socket.send.call_args_list],
                             ["SUBSCRIBE", "UNSUBSCRIBE"])
            packet = json.loads(await asyncio.wait_for(queue.get(), 2))
            self.assertEqual((packet["channel"], packet["closedSequence"], packet["data"]["closePrice"]),
                             ("equity.kline", 1, 212))
            await asyncio.to_thread(equity.update_tickers, [{"s": "TSLAUSDT", "c": 214, "E": 121000}])
            packet = json.loads(await asyncio.wait_for(queue.get(), 2))
            self.assertEqual(packet["channel"], "equity.ticker.batch")
            await asyncio.to_thread(bus.connection().zadd, bus.EQUITY_VIEWERS, {"TSLAUSDT": 1, "BTCUSDT": 9999999999})
            self.assertEqual(await asyncio.to_thread(equity_live.viewed), set())
        finally:
            await member.close()
