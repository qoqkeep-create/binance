"""Only exchange fixtures and isolated Redis. No trade or brokerage clients."""
import asyncio
import json
import os
from types import SimpleNamespace
from unittest import skipUnless
from unittest.mock import AsyncMock, patch

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIClient

from market_stream import bus, equity_live, equity_perps as equity, fanout, service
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
        publish.assert_called_once_with("equity.ticker.batch", [("all", {"items": [row], "eventTime": 61000})])
        self.assertIsNone(cache.get("market:tickers"))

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
