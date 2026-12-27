"""Unit tests for the isolated Bitget TradFi Gold (XAUUSD) module."""
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from bitget_cfd import client as cfd_client
from bitget_cfd.models import BitgetCfdActionLog, BitgetCfdBinding


class GoldSizingCalculatorTests(TestCase):
    def test_risk_based_lot_sizing_uses_decimal_and_floors_to_step(self):
        # Entry 3636.84, SL 3626.84 -> $10 distance * 100 oz/lot = $1000/lot risk
        # $55 risk -> 0.055 -> floors to 0.05 lot -> actual risk $50.00
        preview = cfd_client.calculate_gold_order_preview(
            side="buy",
            entry_price=Decimal("3636.84"),
            stop_loss=Decimal("3626.84"),
            take_profit=Decimal("3656.84"),
            risk_amount_usd=Decimal("55"),
            manual_qty=None,
            contract_size=Decimal("100"),
            min_qty=Decimal("0.01"),
            qty_step=Decimal("0.01"),
        )
        self.assertEqual(preview["qty"], "0.05")
        self.assertEqual(preview["ounces"], "5.00")
        self.assertEqual(preview["actualRiskUsd"], "50.00")
        self.assertEqual(preview["expectedProfitUsd"], "100.00")
        self.assertEqual(preview["rrRatio"], "2.00")

    def test_invalid_stop_side_rejected(self):
        with self.assertRaises(cfd_client.BitgetCfdError):
            cfd_client.calculate_gold_order_preview(
                side="buy",
                entry_price=Decimal("3636.00"),
                stop_loss=Decimal("3640.00"),
                take_profit=None,
                risk_amount_usd=Decimal("50"),
                manual_qty=None,
            )

    def test_candle_aggregation_5m_from_1m(self):
        base = 1_798_137_600_000  # divisible by 300_000
        bars = [
            {"openTime": base + 0, "open": 3630.0, "high": 3632.0, "low": 3629.5, "close": 3631.0},
            {"openTime": base + 60_000, "open": 3631.0, "high": 3635.0, "low": 3630.0, "close": 3634.0},
            {"openTime": base + 300_000, "open": 3634.0, "high": 3636.0, "low": 3633.0, "close": 3635.5},
        ]
        agg = cfd_client.aggregate_candles(bars, "5m")
        self.assertEqual(len(agg), 2)
        self.assertEqual(agg[0]["open"], 3630.0)
        self.assertEqual(agg[0]["high"], 3635.0)
        self.assertEqual(agg[0]["low"], 3629.5)
        self.assertEqual(agg[0]["close"], 3634.0)


class BitgetCfdApiTests(TestCase):
    def setUp(self):
        cache.clear()
        User = get_user_model()
        self.user = User.objects.create_user(email="gold_trader@example.com", password="secret")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    @patch("bitget_cfd.client._public_get")
    def test_public_ticker_and_klines_work_without_binding(self, mock_get):
        mock_get.return_value = [
            {
                "symbol": "XAUUSD",
                "bid1": "3636.67",
                "ask1": "3636.84",
                "highPrice": "3662.55",
                "lowPrice": "3606.68",
                "bidOpenPriceChange": "0.00306",
                "quoteTime": "1798137899972",
            }
        ]
        resp = self.client.get("/v1/bitget-cfd/market/ticker")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.data["data"]["symbol"], "XAUUSD")
        self.assertEqual(resp.data["data"]["spread"], 0.17)

    @patch("bitget_cfd.client.BitgetCfdClient.get_fund_detail")
    @patch("bitget_cfd.client.BitgetCfdClient.get_instruments")
    def test_binding_auto_detects_zero_fee_suffix_and_encrypts_secret(self, mock_instruments, mock_fund):
        mock_instruments.return_value = [
            {"symbol": "XAUUSD.s", "contractSize": "100", "minOrderQty": "0.01", "qtyStep": "0.01", "pricePlace": "2"}
        ]
        mock_fund.return_value = {"balance": "2500.00", "equity": "2500.00", "available": "2500.00", "currency": "USDT", "raw": {}}

        resp = self.client.post(
            "/v1/bitget-cfd/binding",
            {"apiKey": "bg_test_key_123456", "secretKey": "bg_secret_xyz", "passphrase": "bg_pass", "alias": "黄金主号"},
            format="json",
        )
        self.assertEqual(resp.status_code, 200)
        binding_data = resp.data["data"]["binding"]
        self.assertTrue(binding_data["bound"])
        self.assertEqual(binding_data["symbol"], "XAUUSD.s")
        self.assertEqual(binding_data["accountMode"], "zero_fee")

        row = BitgetCfdBinding.objects.get(user=self.user)
        self.assertNotIn("bg_secret_xyz", row.secret_key_encrypted)
        self.assertEqual(row.symbol, "XAUUSD.s")

    @patch("bitget_cfd.client.BitgetCfdClient.place_order", return_value={"orderId": "cfd-9001"})
    @patch("bitget_cfd.client.fetch_gold_ticker", return_value={"symbol": "XAUUSD.s", "bid": 3636.60, "ask": 3636.92})
    @patch("bitget_cfd.client.BitgetCfdClient.get_fund_detail", return_value={"balance": "2000", "equity": "2000", "available": "2000", "raw": {}})
    @patch("bitget_cfd.client.BitgetCfdClient.get_instruments", return_value=[{"symbol": "XAUUSD.s", "contractSize": "100", "minOrderQty": "0.01", "qtyStep": "0.01", "pricePlace": "2"}])
    def test_open_order_uses_detected_symbol_and_records_audit_log(self, _inst, _fund, _ticker, mock_place):
        self.client.post(
            "/v1/bitget-cfd/binding",
            {"apiKey": "bg_key_999999", "secretKey": "bg_sec_999", "passphrase": "pass"},
            format="json",
        )
        resp = self.client.post(
            "/v1/bitget-cfd/trade/open",
            {"side": "buy", "orderType": "market", "stopLoss": "3626.92", "takeProfit": "3656.92", "riskAmountUsd": "50"},
            format="json",
        )
        self.assertEqual(resp.status_code, 200)
        mock_place.assert_called_once_with(
            symbol="XAUUSD.s",
            order_type="market",
            side="buy",
            qty="0.05",
            price=None,
            stop_loss="3626.92",
            take_profit="3656.92",
        )
        log = BitgetCfdActionLog.objects.get(user=self.user, action="open")
        self.assertTrue(log.ok)
        self.assertEqual(log.qty, "0.05")

    @patch("bitget_cfd.client.BitgetCfdClient.modify_order", return_value={"positionId": "pos-1"})
    @patch("bitget_cfd.client.BitgetCfdClient.get_positions")
    @patch("bitget_cfd.client.BitgetCfdClient.get_fund_detail", return_value={"balance": "2000", "equity": "2000", "available": "2000", "raw": {}})
    @patch("bitget_cfd.client.BitgetCfdClient.get_instruments", return_value=[{"symbol": "XAUUSD", "contractSize": "100", "minOrderQty": "0.01", "qtyStep": "0.01", "pricePlace": "2"}])
    def test_move_stop_to_breakeven_preserves_existing_tp(self, _inst, _fund, mock_pos, mock_modify):
        self.client.post(
            "/v1/bitget-cfd/binding",
            {"apiKey": "bg_key_888888", "secretKey": "bg_sec_888", "passphrase": "pass"},
            format="json",
        )
        mock_pos.return_value = [
            {
                "positionId": "pos-1",
                "symbol": "XAUUSD",
                "side": "buy",
                "qty": "0.05",
                "openPrice": "3635.20",
                "takeProfit": "3660.00",
                "stopLoss": "3625.20",
            }
        ]
        resp = self.client.post(
            "/v1/bitget-cfd/trade/break-even",
            {"positionId": "pos-1", "offsetUsd": "0.30"},
            format="json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.data["data"]["stopLoss"], "3635.50")
        mock_modify.assert_called_once_with(
            position_id="pos-1",
            stop_loss="3635.50",
            take_profit="3660.00",
        )
