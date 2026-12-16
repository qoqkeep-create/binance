from unittest.mock import patch

from django.test import SimpleTestCase, override_settings

from market_stream import bitget, catalog, service
from market_stream.core import rest_candle
from signal_engine import monitor_targets
from signal_engine.constants import REVERSAL_TYPE
from signal_engine.views import _canonical


@override_settings(MARKET_PROVIDER="bitget")
class BitgetTests(SimpleTestCase):
    def test_ticker_maps_daily_range_and_turnover(self):
        row = bitget.ticker({"instId": "BTCUSDT", "lastPr": "100", "high24h": "109", "low24h": "95",
                             "quoteVolume": "12345", "change24h": "0.02", "ts": "40000"})
        tick = service.ticker_payload(row)
        self.assertEqual((tick["lowPrice"], tick["highPrice"], tick["quoteVolume24h"]), (95, 109, 12345))

    def test_rank_reserves_separate_gold_slot(self):
        coins = {f"C{i}": {"market_cap": 100-i} for i in range(55)}
        coins.update({name: {"market_cap": 999} for name in ("USDC", "USDE", "EUR", "XAU")})
        available = [name + "USDT" for name in coins]
        expected = [f"C{i}USDT" for i in range(30)] + [bitget.GOLD]
        self.assertEqual(catalog.rank_universe(available, coins), expected)
        self.assertEqual(catalog._published_symbols(expected), expected)
        self.assertFalse(catalog._published_symbols(expected[:-1]))
        self.assertFalse(catalog.rank_universe(available[:-1], coins))
        self.assertEqual(monitor_targets.read_selection(), "all")
        self.assertEqual(monitor_targets.read_selection(REVERSAL_TYPE), "all")
        self.assertEqual(_canonical("XAUUSD"), bitget.GOLD)

    @patch("market_stream.bitget._get")
    def test_contract_filter(self, get):
        def contract(base, rwa="NO", status="normal"):
            return dict(baseCoin=base, symbol=base+"USDT", isRwa=rwa, symbolStatus=status,
                        symbolType="perpetual", quoteCoin="USDT")
        get.return_value = [contract(f"C{i}") for i in range(50)] + [
            contract("XAU", "YES"), contract("AAPL", "YES"), contract("USDC"),
            contract("PAXG"), contract("TEST", status="off")]
        self.assertEqual([row["symbol"] for row in bitget.directory()["symbols"]],
                         [f"C{i}USDT" for i in range(50)] + [bitget.GOLD])

    @patch("market_stream.bitget.time.time", return_value=185)
    @patch("market_stream.bitget._get")
    def test_history_bounds_and_volumes(self, get, clock):
        get.return_value = [[str(at), "1", "3", "1", "2", "4", "8"] for at in (180000, 120000, 60000)]
        rows = service.candle_page(dict(pair="BTCUSDT", interval="1m", startTime=120000, endTime=179999, limit=2))
        get.assert_called_once_with("candles", symbol="BTCUSDT", granularity="1m", endTime=180000, limit=3)
        self.assertEqual(len(rows), 1)
        row = rest_candle("BTCUSDT", "1m", rows[0], 181000)
        self.assertEqual((row["openTime"], row["closeTime"], row["volume"], row["quoteVolume"], row["closed"]),
                         (120000, 179999, "4", "8", True))

    @patch("market_stream.bitget._get")
    def test_daily_utc_and_no_fallback(self, get):
        get.return_value = []
        bitget.candles("XAUUSDT", "1d", end=86400000, limit=721)
        self.assertEqual(get.call_args.args, ("history-candles",))
        self.assertEqual(get.call_args.kwargs["limit"], 200)
        self.assertEqual(get.call_args.kwargs["granularity"], "1Dutc")
        with self.assertRaises(ValueError):
            service.public_request("/fapi/v1/unsupported")

    @patch("market_stream.bitget.time.time", return_value=185)
    @patch("market_stream.bitget._get", return_value=[["120000", "1", "2", "1", "2", "1", "2"]])
    def test_rejects_stale_current_page(self, get, clock):
        with self.assertRaisesRegex(ValueError, "rolled over"):
            bitget.candles("BTCUSDT", "1m", end=179999, limit=2)

    def test_push_checks_instrument_and_timestamp(self):
        msg = dict(arg=dict(instType=bitget.PRODUCT, channel="candle1m", instId=bitget.GOLD),
                   ts=120001, data=[["120000"]])
        self.assertEqual(bitget.minute(msg, [bitget.GOLD]), (bitget.GOLD, 120000))
        self.assertIsNone(bitget.minute(msg, ["BTCUSDT"]))
        self.assertIsNone(bitget.minute(dict(msg, ts=119999), [bitget.GOLD]))
        with override_settings(MARKET_PROVIDER="binance"):
            self.assertEqual(_canonical("XAUUSD"), "XAUUSD")
