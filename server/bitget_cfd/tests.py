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
    def test_risk_based_lot_sizing_uses_decimal_margin_and_commission(self):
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
            leverage=Decimal("100"),
            commission_type="0",
            commission_rate=Decimal("6"),
            available_margin_usd=Decimal("500"),
        )
        self.assertEqual(preview["qty"], "0.05")
        self.assertEqual(preview["ounces"], "5.00")
        self.assertEqual(preview["actualRiskUsd"], "50.00")
        self.assertEqual(preview["expectedProfitUsd"], "100.00")
        self.assertEqual(preview["rrRatio"], "2.00")
        self.assertEqual(preview["estimatedMarginUsd"], "181.84")
        self.assertTrue(preview["marginSufficient"])
        self.assertEqual(preview["estimatedCommissionUsd"], "0.30")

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
        base = 1_798_137_600_000
        bars = [
            {"openTime": base + 0, "open": 3630.0, "high": 3632.0, "low": 3629.5, "close": 3631.0},
            {"openTime": base + 60_000, "open": 3631.0, "high": 3635.0, "low": 3630.0, "close": 3634.0},
            {"openTime": base + 300_000, "open": 3634.0, "high": 3636.0, "low": 3633.0, "close": 3635.5},
        ]
        agg = cfd_client.aggregate_candles(bars, "5m")
        self.assertEqual(len(agg), 2)
        self.assertEqual(agg[0]["high"], 3635.0)
        self.assertEqual(agg[0]["close"], 3634.0)


class BitgetCfdApiTests(TestCase):
    def setUp(self):
        cache.clear()
        User = get_user_model()
        self.user = User.objects.create_user(email="gold_trader@example.com", password="secret")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    @patch("bitget_cfd.client._public_get")
    def test_public_ticker_works_without_binding(self, mock_get):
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

    @patch("bitget_cfd.client.BitgetCfdClient.call")
    def test_real_bitget_v3_instrument_and_fund_fields_parsed_accurately(self, mock_call):
        def side_effect(path, params=None, *, write=False):
            if path == "/api/v3/cfd/account/instruments":
                return [
                    {
                        "symbol": "XAUUSD.s",
                        "symbolCategory": "XAUUSD",
                        "minVolume": "0.01",
                        "maxVolume": "50",
                        "stepVolume": "0.01",
                        "tickSize": "0.01",
                        "tickValue": "1",
                        "leverage": "200",
                        "commissionType": "0",
                        "commissionRate": "0",
                        "tradeTime": "01:05-23:55",
                        "currentTimezone": "+2",
                        "priceCurrency": "USD",
                    }
                ]
            if path == "/api/v3/cfd/account/fund-detail":
                return {
                    "balance": "2500.00",
                    "equity": "2540.50",
                    "marginFree": "2358.66",
                    "marginUsed": "181.84",
                    "marginLevel": "1397.11",
                    "marginCall": "100",
                    "marginStopOut": "50",
                    "pnl": "40.50",
                    "leverage": "200",
                    "swap": "-1.20",
                    "credit": "0",
                    "frozen": "0",
                    "status": "normal",
                    "currency": "USD",
                }
            raise AssertionError(f"unexpected path {path}")

        mock_call.side_effect = side_effect
        resp = self.client.post(
            "/v1/bitget-cfd/binding",
            {"apiKey": "bg_test_key_123456", "secretKey": "bg_secret_xyz", "passphrase": "bg_pass", "alias": "黄金主号"},
            format="json",
        )
        self.assertEqual(resp.status_code, 200)
        b = resp.data["data"]["binding"]
        f = resp.data["data"]["fund"]
        self.assertEqual(b["symbol"], "XAUUSD.s")
        self.assertEqual(b["accountMode"], "zero_fee")
        self.assertEqual(b["instrument"]["contractSize"], "100.00")
        self.assertEqual(b["instrument"]["leverage"], "200")
        self.assertEqual(b["instrument"]["tradeTime"], "01:05-23:55")
        self.assertEqual(f["available"], "2358.66")
        self.assertEqual(f["unrealizedPnl"], "40.50")
        self.assertEqual(f["marginStopOut"], "50")

        row = BitgetCfdBinding.objects.get(user=self.user)
        self.assertNotIn("bg_secret_xyz", row.secret_key_encrypted)

    @patch("bitget_cfd.client.BitgetCfdClient.place_order", return_value={"orderId": "cfd-9001"})
    @patch("bitget_cfd.client.fetch_gold_ticker", return_value={"symbol": "XAUUSD.s", "bid": 3636.60, "ask": 3636.92})
    @patch("bitget_cfd.client.BitgetCfdClient.get_fund_detail", return_value={"balance": "2000", "equity": "2000", "available": "2000", "leverage": "100", "raw": {}})
    @patch("bitget_cfd.client.BitgetCfdClient.get_instruments", return_value=[{"symbol": "XAUUSD.s", "minVolume": "0.01", "stepVolume": "0.01", "tickSize": "0.01", "tickValue": "1", "leverage": "100"}])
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

    @patch("bitget_cfd.client.BitgetCfdClient.modify_order", return_value={"orderId": "pos-1"})
    @patch("bitget_cfd.client.fetch_gold_ticker", return_value={"symbol": "XAUUSD", "bid": 3640.00, "ask": 3640.20})
    @patch("bitget_cfd.client.BitgetCfdClient.get_positions")
    @patch("bitget_cfd.client.BitgetCfdClient.get_fund_detail", return_value={"balance": "2000", "equity": "2000", "available": "2000", "raw": {}})
    @patch("bitget_cfd.client.BitgetCfdClient.get_instruments", return_value=[{"symbol": "XAUUSD", "minVolume": "0.01", "stepVolume": "0.01", "tickSize": "0.01", "tickValue": "1"}])
    def test_breakeven_checks_live_profit_and_sends_order_id(self, _inst, _fund, mock_pos, _ticker, mock_modify):
        self.client.post(
            "/v1/bitget-cfd/binding",
            {"apiKey": "bg_key_888888", "secretKey": "bg_sec_888", "passphrase": "pass"},
            format="json",
        )
        mock_pos.return_value = [
            {
                "positionId": "pos-1",
                "orderId": "ord-1",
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
            order_id="ord-1",
            stop_loss="3635.50",
            take_profit="3660.00",
        )

    @patch("bitget_cfd.client.BitgetCfdClient.close_position", return_value={"positionId": "pos-2"})
    @patch("bitget_cfd.client.BitgetCfdClient.get_positions")
    @patch("bitget_cfd.client.BitgetCfdClient.get_fund_detail", return_value={"balance": "2000", "equity": "2000", "available": "2000", "raw": {}})
    @patch("bitget_cfd.client.BitgetCfdClient.get_instruments", return_value=[{"symbol": "XAUUSD", "minVolume": "0.01", "stepVolume": "0.01", "tickSize": "0.01", "tickValue": "1"}])
    def test_close_position_resolves_required_qty_and_supports_partial_close(self, _inst, _fund, mock_pos, mock_close):
        self.client.post(
            "/v1/bitget-cfd/binding",
            {"apiKey": "bg_key_777777", "secretKey": "bg_sec_777", "passphrase": "pass"},
            format="json",
        )
        mock_pos.return_value = [
            {"positionId": "pos-2", "orderId": "pos-2", "symbol": "XAUUSD", "side": "sell", "qty": "0.10", "openPrice": "3640.00"}
        ]
        # Full close auto-fills required qty
        resp1 = self.client.post("/v1/bitget-cfd/trade/close", {"positionId": "pos-2"}, format="json")
        self.assertEqual(resp1.status_code, 200)
        mock_close.assert_called_with(position_id="pos-2", qty="0.10")

        # Partial close sends quantized qty
        resp2 = self.client.post("/v1/bitget-cfd/trade/close", {"positionId": "pos-2", "qty": "0.05"}, format="json")
        self.assertEqual(resp2.status_code, 200)
        mock_close.assert_called_with(position_id="pos-2", qty="0.05")

    @patch("bitget_cfd.candles._public_get")
    def test_persistent_candle_cache_serves_from_db_and_supports_before_pagination(self, mock_get):
        from bitget_cfd.models import BitgetGoldCandle

        base = 1_798_000_000_000
        # Seed newest 60 bars directly, then paginate older 60 bars via `before`
        page1 = [[str(base + (60 + i) * 900_000), "3600", "3605", "3595", "3602"] for i in range(60)]
        page2 = [[str(base + i * 900_000), "3590", "3595", "3585", "3592"] for i in range(60)]
        mock_get.side_effect = [page1, [], page2, []]

        resp = self.client.get("/v1/bitget-cfd/market/klines?interval=15m&limit=60")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(len(resp.data["data"]["items"]), 60)
        self.assertEqual(BitgetGoldCandle.objects.filter(symbol="XAUUSD", interval="15m").count(), 60)

        oldest = resp.data["data"]["oldestOpenTime"]
        resp_old = self.client.get(f"/v1/bitget-cfd/market/klines?interval=15m&limit=60&before={oldest}")
        self.assertEqual(resp_old.status_code, 200)
        self.assertEqual(len(resp_old.data["data"]["items"]), 60)
        self.assertLess(resp_old.data["data"]["newestOpenTime"], oldest)
        self.assertEqual(BitgetGoldCandle.objects.filter(symbol="XAUUSD", interval="15m").count(), 120)

    def test_dual_lot_sizing_infers_side_and_computes_conservative_vs_aggressive(self):
        # Entry 3636.84, SL 3624.84 -> dist = $12 -> $1200/lot; preset risk = $50 -> raw = 0.04166 lots
        # Conservative = 0.04 ($48.00 <= $50), Aggressive = 0.05 ($60.00 > $50)
        dual = cfd_client.calculate_gold_dual_sizing(
            entry_price=Decimal("3636.84"),
            stop_loss=Decimal("3624.84"),
            take_profit=None,
            risk_amount_usd=Decimal("50"),
            leverage=Decimal("200"),
        )
        self.assertEqual(dual["side"], "buy")
        self.assertEqual(dual["conservative"]["qty"], "0.04")
        self.assertEqual(dual["conservative"]["actualRiskUsd"], "48.00")
        self.assertEqual(dual["aggressive"]["qty"], "0.05")
        self.assertEqual(dual["aggressive"]["actualRiskUsd"], "60.00")

        # Short inferred automatically when SL > entry
        short_dual = cfd_client.calculate_gold_dual_sizing(
            entry_price=Decimal("3636.00"),
            stop_loss=Decimal("3648.00"),
            take_profit=None,
            risk_amount_usd=Decimal("50"),
        )
        self.assertEqual(short_dual["side"], "sell")

    @patch("bitget_cfd.client.BitgetCfdClient.close_position", return_value={"ok": True})
    @patch("bitget_cfd.client.BitgetCfdClient.modify_order", return_value={"ok": True})
    @patch("bitget_cfd.strategy_engine.fetch_gold_ticker", return_value={"symbol": "XAUUSD", "bid": 3655.00, "ask": 3655.20, "marketClosed": False})
    @patch("bitget_cfd.client.BitgetCfdClient.get_unfilled_orders", return_value=[])
    @patch("bitget_cfd.client.BitgetCfdClient.get_positions")
    @patch("bitget_cfd.client.BitgetCfdClient.get_fund_detail", return_value={"balance": "2000", "equity": "2000", "available": "2000", "raw": {}})
    @patch("bitget_cfd.client.BitgetCfdClient.get_instruments", return_value=[{"symbol": "XAUUSD", "minVolume": "0.01", "stepVolume": "0.01", "tickSize": "0.01", "tickValue": "1"}])
    def test_strategy_daemon_moves_sl_to_breakeven_and_executes_partial_tp(
        self, _inst, _fund, mock_pos, _unfilled, _ticker, mock_modify, mock_close
    ):
        from bitget_cfd.models import BitgetCfdPositionPlan
        from bitget_cfd.strategy_engine import run_gold_strategy_engine

        self.client.post(
            "/v1/bitget-cfd/binding",
            {"apiKey": "bg_key_strat1", "secretKey": "bg_sec_strat1", "passphrase": "pass"},
            format="json",
        )
        # Long entry 3635, SL 3625 (baseR = $10). Live bid = 3655 (+2.0R).
        # Level 1 at 1.5R: reduce 50% and move SL to 0R (breakeven 3635.00).
        plan = BitgetCfdPositionPlan.objects.create(
            user=self.user,
            position_id="pos-strat-1",
            order_id="ord-strat-1",
            symbol="XAUUSD",
            side="buy",
            open_price=Decimal("3635.00"),
            initial_stop_price=Decimal("3625.00"),
            current_stop_price=Decimal("3625.00"),
            initial_qty=Decimal("0.10"),
            remaining_qty=Decimal("0.10"),
            last_extreme_price=Decimal("3635.00"),
            strategy_name="黄金阶梯止盈",
            strategy_config=[
                {"profitRR": 1.5, "reducePosition": 50, "stopLossType": "absoluteRR", "stopLossAbsoluteRR": 0, "stopLossRR": None},
                {"profitRR": 3.0, "reducePosition": 50, "stopLossType": "none", "stopLossAbsoluteRR": None, "stopLossRR": None},
            ],
            strategy_status=1,
            triggered_levels=[],
            is_open=True,
        )
        mock_pos.return_value = [
            {"positionId": "pos-strat-1", "orderId": "ord-strat-1", "symbol": "XAUUSD", "side": "buy", "qty": "0.10", "openPrice": "3635.00", "stopLoss": "3625.00", "takeProfit": ""}
        ]
        run_gold_strategy_engine()

        mock_modify.assert_called_once_with(order_id="ord-strat-1", stop_loss="3635.00", take_profit=None)
        mock_close.assert_called_once_with(position_id="pos-strat-1", qty="0.05")
        plan.refresh_from_db()
        self.assertEqual(plan.current_stop_price, Decimal("3635.00"))
        self.assertEqual(plan.remaining_qty, Decimal("0.05"))
        self.assertEqual(plan.triggered_levels, [0])

    @patch("bitget_cfd.client._public_get")
    def test_silver_symbol_normalization_and_three_decimal_ticker(self, mock_get):
        self.assertEqual(cfd_client.normalize_gold_symbol("XAGUSD"), "XAGUSD")
        self.assertEqual(cfd_client.normalize_gold_symbol("xagusd.s"), "XAGUSD.s")
        self.assertEqual(cfd_client.normalize_gold_symbol("XAGUSD.PRO"), "XAGUSD.pro")
        self.assertEqual(cfd_client.symbol_for_mode("XAGUSD", "zero_fee"), "XAGUSD.s")
        self.assertEqual(cfd_client.symbol_for_mode("XAGUSD", "pro"), "XAGUSD.pro")

        mock_get.return_value = [
            {
                "symbol": "XAGUSD",
                "bid1": "40.852",
                "ask1": "40.876",
                "highPrice": "41.703",
                "lowPrice": "40.58",
                "bidOpenPriceChange": "-0.00849",
                "quoteTime": "1798500000000",
            }
        ]
        ticker = cfd_client.fetch_gold_ticker("XAGUSD")
        self.assertEqual(ticker["symbol"], "XAGUSD")
        self.assertAlmostEqual(ticker["mid"], 40.864, places=3)
        self.assertAlmostEqual(ticker["spread"], 0.024, places=3)
