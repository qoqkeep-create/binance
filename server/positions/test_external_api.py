from datetime import timedelta
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from positions.models import Order
from positions.views import (
    _auto_close_missing_exchange_order_safely,
    _reconcile_order_settlement,
    _sync_entry_fee_for_order,
    audit_suspicious_closed_orders,
    reconcile_closed_order_exchange_artifacts,
    reconcile_pending_order_settlements,
    reconcile_stale_open_orders,
    sync_pending_entry_fees,
)
from users.models import User


class ExternalPositionApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(email="manual-position@example.com", password="test-password")
        self.client.force_authenticate(self.user)
        self.order = Order.objects.create(
            user=self.user,
            binance_order_id=None,
            position_origin="exchange_external",
            symbol="BTCUSDT",
            side=0,
            open_price=Decimal("100"),
            stop_loss_price=Decimal("90"),
            stop_loss_amount=Decimal("10"),
            size=Decimal("1"),
            leverage=10,
        )
        self.exchange = MagicMock()
        self.exchange.get_account_config.return_value = {"data": [{"posMode": "long_short_mode"}]}
        self.exchange.get_positions.return_value = {"data": [self.position_row("long", "1", "100", "5")]}
        self.exchange.get_open_algo_orders.return_value = {"data": []}
        self.build_history = MagicMock(return_value={"data": []})
        for target, value in (
            ("positions.views.get_user_binance_credentials", object()),
            ("positions.views.BinanceFuturesClient", self.exchange),
            ("positions.views._load_public_last_price_map", {"BTC-USDT-SWAP": Decimal("105")}),
            ("positions.views.load_shared_open_algo_rows", []),
        ):
            patcher = patch(target, return_value=value)
            patcher.start()
            self.addCleanup(patcher.stop)
        patcher = patch("positions.views.build_closed_position_history", self.build_history)
        patcher.start()
        self.addCleanup(patcher.stop)

    @staticmethod
    def position_row(side, size, price, pnl, update_time=None):
        row = {
            "instId": "BTC-USDT-SWAP", "posSide": side, "pos": size,
            "avgPx": price, "markPx": "105", "upl": pnl, "ctVal": "1", "lever": "10",
        }
        if update_time is not None:
            row["updateTime"] = update_time
        return row

    def test_manual_position_is_labelled_and_cannot_bind_strategy(self):
        response = self.client.get("/v1/position/list")
        self.assertEqual(response.status_code, 200)
        row = response.data["data"][0]
        self.assertEqual(row["position_origin"], "exchange_external")
        self.assertFalse(row["can_bind_strategy"])

    def test_open_position_exposes_margin_from_exchange_or_leverage_projection(self):
        response = self.client.get("/v1/position/list")
        self.assertEqual(response.status_code, 200)
        row = response.data["data"][0]
        # 1 contract × 105 mark price / 10x leverage when the exchange row
        # does not provide a positive margin field.
        self.assertEqual(row["position_amount"], "105")
        self.assertEqual(row["margin"], "10.5")

        self.exchange.get_positions.return_value = {
            "data": [self.position_row("long", "1", "100", "5") | {"margin": "12.3456"}]
        }
        cache.clear()
        response = self.client.get("/v1/position/list")
        self.assertEqual(response.data["data"][0]["margin"], "12.3456")

    @patch("positions.views.user_trading_activity_lock")
    @patch("positions.views.get_user_trading_account")
    def test_manual_position_without_local_order_is_discovered_during_list_read(self, account, lock):
        self.order.delete()
        self.exchange.get_positions.return_value = {
            "data": [self.position_row("long", "1", "100", "5", update_time="1762164030123")]
        }
        account.return_value = SimpleNamespace(
            identity="user:manual-position",
            api_key_fingerprint="",
            binding_created_at=None,
            generation=("", None),
            trading_mode="ordinary",
        )
        lock.return_value.__enter__.return_value = True

        response = self.client.get("/v1/position/list")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["data"]), 1)
        self.assertEqual(response.data["data"][0]["position_origin"], "exchange_external")
        self.assertEqual(response.data["data"][0]["opened_at"], "2025-11-03T10:00:30.123000+00:00")
        self.assertEqual(Order.objects.filter(position_origin=Order.ORIGIN_EXTERNAL).count(), 1)

    def test_opposite_positions_are_matched_by_symbol_and_direction(self):
        short = Order.objects.create(
            user=self.user, binance_order_id="web-short", symbol="BTCUSDT", side=1,
            open_price=Decimal("120"), stop_loss_price=Decimal("125"),
            stop_loss_amount=Decimal("10"), size=Decimal("2"), leverage=10,
        )
        self.exchange.get_positions.return_value = {"data": [
            self.position_row("long", "1", "100", "5"),
            self.position_row("short", "2", "120", "30"),
        ]}
        response = self.client.get("/v1/position/list")
        rows = {row["id"]: row for row in response.data["data"]}
        self.assertEqual(rows[self.order.id]["exchange_size"], "1")
        self.assertEqual(rows[self.order.id]["open_price"], "100")
        self.assertEqual(rows[short.id]["exchange_size"], "2")
        self.assertEqual(rows[short.id]["open_price"], "120")
        self.assertEqual(rows[short.id]["position_origin"], "web")

    def test_signed_net_position_matches_short_and_ignores_zero_rows(self):
        self.order.side = 1
        self.order.save(update_fields=["side"])
        self.exchange.get_positions.return_value = {"data": [
            self.position_row("", "-1", "100", "-5"),
            self.position_row("long", "0", "0", "0"),
        ]}
        response = self.client.get("/v1/position/list")
        self.assertEqual(len(response.data["data"]), 1)
        self.assertEqual(response.data["data"][0]["open_price"], "100")

    @patch("positions.views._auto_close_missing_exchange_order_safely")
    def test_list_leaves_missing_manual_position_to_external_reconciler(self, auto_close):
        self.exchange.get_positions.return_value = {"data": []}
        response = self.client.get("/v1/position/list")
        self.assertEqual(response.data["data"], [])
        auto_close.assert_not_called()
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, 0)

    @patch("trading.external_positions.close_external_position")
    @patch("positions.views.best_effort_cleanup_closed_order_exchange_artifacts")
    def test_manual_close_uses_external_lifecycle_and_tolerates_unknown_pnl(self, cleanup, close):
        def confirmed(order, client, *, pos_mode, reason):
            self.assertEqual(client, self.exchange)
            self.assertEqual(pos_mode, "long_short_mode")
            self.assertEqual(reason, "manual")
            order.status = 1
            order.pnl = None
            order.pnl_ratio = None
            order.save(update_fields=["status", "pnl", "pnl_ratio"])
            return True

        close.side_effect = confirmed
        response = self.client.post("/v1/position/close", {"position_id": self.order.id}, format="json")
        self.assertEqual(response.status_code, 200)
        close.assert_called_once()
        cleanup.assert_not_called()
        self.exchange.close_position.assert_not_called()

    @patch("trading.external_positions.close_external_position", return_value=False)
    @patch("positions.views.best_effort_cleanup_closed_order_exchange_artifacts")
    def test_unconfirmed_manual_close_keeps_position_and_protection(self, cleanup, close):
        self.order.binance_stop_market_order_id = "manual-protection"
        self.order.save(update_fields=["binance_stop_market_order_id"])
        response = self.client.post("/v1/position/close", {"position_id": self.order.id}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("尚未确认", response.data["message"])
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, 0)
        self.assertEqual(self.order.binance_stop_market_order_id, "manual-protection")
        cleanup.assert_not_called()
        self.exchange.close_position.assert_not_called()

    @patch("trading.external_positions.close_external_position")
    def test_manual_close_rejects_other_users_order_before_exchange_calls(self, close):
        other = User.objects.create_user(email="other-manual-position@example.com", password="test-password")
        self.client.force_authenticate(other)
        response = self.client.post("/v1/position/close", {"position_id": self.order.id}, format="json")
        self.assertEqual(response.status_code, 400)
        close.assert_not_called()
        self.exchange.get_account_config.assert_not_called()

    @patch("trading.external_positions.close_external_position")
    def test_manual_close_rejects_other_trading_mode(self, close):
        self.order.trading_mode = "lead"
        self.order.save(update_fields=["trading_mode"])
        response = self.client.post("/v1/position/close", {"position_id": self.order.id}, format="json")
        self.assertEqual(response.status_code, 400)
        close.assert_not_called()

    def test_manual_strategy_rebind_and_cancel_do_not_disable_protection(self):
        self.order.binance_stop_market_order_id = "manual-protection"
        self.order.save(update_fields=["binance_stop_market_order_id"])
        for path, data, expected in (
            ("/v1/strategy/rebind", {"position_id": self.order.id, "strategy_id": "any"}, "手动仓"),
            ("/v1/strategy/cancel", {"position_id": self.order.id}, "不可手动取消"),
        ):
            with self.subTest(path=path):
                response = self.client.post(path, data, format="json")
                self.assertEqual(response.status_code, 400)
                self.assertIn(expected, response.data["message"])
        self.order.refresh_from_db()
        self.assertEqual(self.order.binance_stop_market_order_id, "manual-protection")
        self.exchange.cancel_algo_order.assert_not_called()

    @patch("trading.external_positions.move_external_stop_loss", return_value=True)
    def test_manual_break_even_profit_uses_external_stop_journal(self, mock_move_external):
        response = self.client.post(
            "/v1/position/break-even-stop",
            {"position_id": self.order.id, "mode": "without_fee"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["data"]["type"], "stop")
        mock_move_external.assert_called_once()

    @patch("positions.views.BinanceAlgoClient.create_take_profit", return_value="bet-ext-1")
    def test_manual_break_even_loss_places_tp_without_touching_external_stop(self, mock_create_tp):
        self.order.binance_stop_market_order_id = "manual-protection"
        self.order.save(update_fields=["binance_stop_market_order_id"])
        self.exchange.get_positions.return_value = {
            "data": [{
                "instId": "BTC-USDT-SWAP",
                "posSide": "long",
                "pos": "1",
                "avgPx": "100",
                "markPx": "96",
                "last": "96",
                "upl": "-4",
                "ctVal": "1",
                "lever": "10",
            }]
        }
        response = self.client.post(
            "/v1/position/break-even-stop",
            {"position_id": self.order.id, "mode": "without_fee"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["data"]["type"], "take_profit")
        mock_create_tp.assert_called_once()
        self.order.refresh_from_db()
        self.assertEqual(self.order.binance_stop_market_order_id, "manual-protection")
        self.assertEqual(self.order.manual_take_profit_algo_id, "bet-ext-1")

    @patch("trading.services._get_instrument_trade_rules", return_value={"tickSz": Decimal("0.01"), "lotSz": Decimal("0.001"), "minSz": Decimal("0.001")})
    @patch("trading.services._rebuild_take_profit_for_remaining_position", return_value=False)
    @patch("trading.services._reconcile_stop_loss_protection", return_value=(1, False))
    def test_web_order_addition_tightens_stop_and_reduction_keeps_stop(
        self, mock_reconcile_stop, mock_rebuild_tp, mock_rules
    ):
        from trading.services import ProtectionAccountSnapshot, _reconcile_single_order_protection

        web_order = Order.objects.create(
            user=self.user,
            trading_mode="ordinary",
            api_key_fingerprint=self.order.api_key_fingerprint,
            position_origin=Order.ORIGIN_WEB,
            binance_order_id="web-add-1",
            symbol="BTCUSDT",
            side=0,
            open_price=Decimal("100"),
            size=Decimal("10"),
            exchange_size=Decimal("10"),
            position_amount=Decimal("1000"),
            leverage=10,
            stop_loss_price=Decimal("80"),
            current_stop_price=Decimal("80"),
            stop_loss_amount=Decimal("200"),
            status=0,
        )
        snapshot = ProtectionAccountSnapshot(
            client=self.exchange,
            pos_mode="long_short_mode",
            positions=[{
                "instId": "BTC-USDT-SWAP",
                "posSide": "long",
                "pos": "20",
                "avgPx": "95",
                "last": "96",
                "markPx": "96",
                "upl": "20",
                "ctVal": "1",
            }],
            algo_map={},
            close_trade_rows={},
        )
        _reconcile_single_order_protection(web_order, snapshot)
        web_order.refresh_from_db()
        # 加仓到 20、均价 95、止损额度 200 -> 95 - 200/20 = 85，严格收紧于 80
        self.assertEqual(web_order.open_price, Decimal("95"))
        self.assertEqual(web_order.current_stop_price, Decimal("85.00"))
        self.assertEqual(mock_reconcile_stop.call_args.kwargs["stop_price"], Decimal("85.00"))

        # 减仓到 10、均价仍 95 -> 不重算放宽止损价，保持 85.00
        snapshot_reduced = ProtectionAccountSnapshot(
            client=self.exchange,
            pos_mode="long_short_mode",
            positions=[{
                "instId": "BTC-USDT-SWAP",
                "posSide": "long",
                "pos": "10",
                "avgPx": "95",
                "last": "96",
                "markPx": "96",
                "upl": "10",
                "ctVal": "1",
            }],
            algo_map={},
            close_trade_rows={},
        )
        _reconcile_single_order_protection(web_order, snapshot_reduced)
        web_order.refresh_from_db()
        self.assertEqual(web_order.current_stop_price, Decimal("85.00"))

    def test_legacy_open_reconcilers_and_fee_helpers_ignore_manual_position(self):
        self.assertEqual(reconcile_stale_open_orders(), 0)
        self.assertEqual(sync_pending_entry_fees(), 0)
        self.assertFalse(_sync_entry_fee_for_order(self.order, self.exchange))
        self.assertFalse(_auto_close_missing_exchange_order_safely(
            self.order, self.exchange, account_identity="manual-account", pos_mode="long_short_mode", source="test",
        ))
        self.assertFalse(_reconcile_order_settlement(order=self.order, client=self.exchange, close_price=Decimal("105")))
        self.exchange.get_positions.assert_not_called()
        self.exchange.get_user_trades.assert_not_called()

    def test_legacy_closed_reconcilers_ignore_manual_position(self):
        self.order.status = 1
        self.order.closed_at = timezone.now() - timedelta(minutes=5)
        self.order.binance_stop_market_order_id = "external-residual"
        self.order.save(update_fields=["status", "closed_at", "binance_stop_market_order_id"])
        self.assertEqual(reconcile_pending_order_settlements(), 0)
        self.assertEqual(reconcile_closed_order_exchange_artifacts(), 0)
        self.assertEqual(audit_suspicious_closed_orders(), 0)
        self.exchange.get_user_trades.assert_not_called()
        self.exchange.cancel_algo_order.assert_not_called()

    def test_manual_history_stays_estimated_and_does_not_infer_opening_fills(self):
        self.order.status = 1
        self.order.closed_at = timezone.now()
        self.order.pnl = Decimal("5")
        self.order.save(update_fields=["status", "closed_at", "pnl"])
        response = self.client.get("/v1/position/history")
        self.assertEqual(response.status_code, 200)
        row = response.data["data"]["items"][0]
        self.assertEqual(row["position_origin"], "exchange_external")
        self.assertEqual(row["settlement_status"], "estimated")
        self.assertIn("不完整", row["settlement_note"])
        self.assertEqual(row["data_source_flags"]["pnl"], "local_estimated_order")
        self.exchange.get_user_trades.assert_not_called()
        self.exchange.get_bills.assert_not_called()

    def test_manual_history_preserves_unknown_profit_price_and_fees_as_null(self):
        self.order.status = 1
        self.order.closed_at = timezone.now()
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.save(update_fields=["status", "closed_at", "pnl", "pnl_ratio", "close_price"])
        response = self.client.get("/v1/position/history")
        row = response.data["data"]["items"][0]
        for field in ("pnl", "pnl_ratio", "realized_pnl", "close_price", "fee", "funding_fee"):
            with self.subTest(field=field):
                self.assertIsNone(row[field])
        self.assertEqual(row["settlement_status"], "estimated")

    def test_manual_history_reconciles_missing_financials_from_exchange_history(self):
        self.order.status = 1
        self.order.closed_at = timezone.now()
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        self.order.save(update_fields=[
            "status", "closed_at", "pnl", "pnl_ratio", "close_price",
            "realized_pnl", "realized_fee", "realized_funding_fee",
        ])
        close_time = str(int(self.order.closed_at.timestamp() * 1000))
        self.exchange.get_positions_history.return_value = {"data": [{
            "instId": "BTC-USDT-SWAP",
            "direction": "long",
            "openAvgPx": "100",
            "closeAvgPx": "110",
            "closeTotalPos": "1",
            "realizedPnl": "10",
            "fee": "0.2",
            "fundingFee": "-0.1",
            "uTime": close_time,
        }]}

        response = self.client.get("/v1/position/history")

        self.assertEqual(response.status_code, 200)
        row = response.data["data"]["items"][0]
        self.assertEqual(row["close_price"], "110")
        self.assertEqual(row["pnl"], "9.70000000")
        self.assertEqual(row["realized_pnl"], "10.00000000")
        self.assertEqual(row["fee"], "-0.20000000")
        self.assertEqual(row["funding_fee"], "-0.10000000")
        self.assertEqual(row["pnl_ratio"], "9.7000")
        self.order.refresh_from_db()
        self.assertEqual(self.order.pnl, Decimal("9.7"))
        self.assertEqual(self.order.realized_fee, Decimal("-0.2"))
        self.exchange.get_positions_history.assert_called_once_with(limit=40)

    def test_manual_history_reconciles_gradually_filled_position_using_full_quantity(self):
        # Adopted while only partially filled (size frozen at 0.4), later fully
        # filled to 1 and closed. Close zeroes exchange_size, but the full
        # notional survives in position_amount, so reconciliation must use the
        # full quantity rather than the partial adoption size.
        self.order.status = 1
        self.order.closed_at = timezone.now()
        self.order.size = Decimal("0.4")
        self.order.exchange_size = Decimal("0")
        self.order.open_price = Decimal("100")
        self.order.position_amount = Decimal("100")
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        self.order.save(update_fields=[
            "status", "closed_at", "size", "exchange_size", "open_price",
            "position_amount", "pnl", "pnl_ratio", "close_price",
            "realized_pnl", "realized_fee", "realized_funding_fee",
        ])
        close_time = str(int(self.order.closed_at.timestamp() * 1000))
        self.exchange.get_positions_history.return_value = {"data": [{
            "instId": "BTC-USDT-SWAP",
            "direction": "long",
            "openAvgPx": "100",
            "closeAvgPx": "110",
            "closeTotalPos": "1",
            "realizedPnl": "10",
            "fee": "0.2",
            "fundingFee": "-0.1",
            "uTime": close_time,
        }]}

        response = self.client.get("/v1/position/history")

        self.assertEqual(response.status_code, 200)
        row = response.data["data"]["items"][0]
        self.assertEqual(row["close_price"], "110")
        self.assertEqual(row["pnl"], "9.70000000")
        self.order.refresh_from_db()
        self.assertEqual(self.order.pnl, Decimal("9.7"))

    def test_manual_history_aligns_closed_at_to_exchange_close_time(self):
        # The local closed_at is the detection moment, which can lag the real
        # exchange close. A match within the widened window must still succeed
        # and rewrite closed_at to the exchange's real close time.
        detection_time = timezone.now()
        real_close = detection_time - timedelta(hours=1)
        self.order.status = 1
        self.order.closed_at = detection_time
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        self.order.save(update_fields=[
            "status", "closed_at", "pnl", "pnl_ratio", "close_price",
            "realized_pnl", "realized_fee", "realized_funding_fee",
        ])
        close_time = str(int(real_close.timestamp() * 1000))
        self.exchange.get_positions_history.return_value = {"data": [{
            "instId": "BTC-USDT-SWAP",
            "direction": "long",
            "openAvgPx": "100",
            "closeAvgPx": "110",
            "closeTotalPos": "1",
            "realizedPnl": "10",
            "fee": "0.2",
            "fundingFee": "-0.1",
            "uTime": close_time,
        }]}

        response = self.client.get("/v1/position/history")

        self.assertEqual(response.status_code, 200)
        self.order.refresh_from_db()
        self.assertEqual(self.order.pnl, Decimal("9.7"))
        self.assertEqual(int(self.order.closed_at.timestamp()), int(real_close.timestamp()))

    def test_manual_history_snapshot_requests_exchange_follow_up_for_missing_financials(self):
        self.order.status = 1
        self.order.closed_at = timezone.now()
        self.order.pnl = None
        self.order.close_price = None
        self.order.save(update_fields=["status", "closed_at", "pnl", "close_price"])

        response = self.client.get("/v1/position/history", {"snapshot": "local"})

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["data"]["exchange_refresh_required"])
        self.exchange.get_positions_history.assert_not_called()

    def test_manual_history_keeps_unknown_when_exchange_match_is_ambiguous(self):
        self.order.status = 1
        self.order.closed_at = timezone.now()
        self.order.pnl = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        close_time = str(int(self.order.closed_at.timestamp() * 1000))
        segment = {
            "instId": "BTC-USDT-SWAP",
            "direction": "long",
            "openAvgPx": "100",
            "closeAvgPx": "110",
            "closeTotalPos": "1",
            "realizedPnl": "10",
            "fee": "0.2",
            "fundingFee": "-0.1",
            "uTime": close_time,
        }
        self.exchange.get_positions_history.return_value = {
            "data": [segment, dict(segment)]
        }
        self.order.save(update_fields=[
            "status", "closed_at", "pnl", "close_price", "realized_pnl",
            "realized_fee", "realized_funding_fee",
        ])

        response = self.client.get("/v1/position/history")

        self.assertEqual(response.status_code, 200)
        row = response.data["data"]["items"][0]
        for field in ("pnl", "realized_pnl", "close_price", "fee", "funding_fee"):
            with self.subTest(field=field):
                self.assertIsNone(row[field])
        self.order.refresh_from_db()
        self.assertIsNone(self.order.pnl)

    def test_manual_history_accepts_quantity_drift_when_close_time_and_open_price_match(self):
        # A manual add after adoption can leave the local snapshot smaller than
        # the exchange lifecycle. When close time and open price still identify
        # the segment, the exchange's full quantity and PnL become authoritative.
        self.order.open_price = Decimal("0.2536")
        self.order.size = Decimal("3290")
        self.order.exchange_size = Decimal("0")
        self.order.position_amount = Decimal("834.34")
        self.order.status = 1
        self.order.closed_at = timezone.now()
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        self.order.save(update_fields=[
            "open_price", "size", "exchange_size", "position_amount", "status",
            "closed_at", "pnl", "pnl_ratio", "close_price", "realized_pnl",
            "realized_fee", "realized_funding_fee",
        ])
        close_time = str(int(self.order.closed_at.timestamp() * 1000))
        self.exchange.get_positions_history.return_value = {"data": [{
            "instId": "BTC-USDT-SWAP",
            "direction": "long",
            "openAvgPx": "0.2536",
            "closeAvgPx": "0.2391530774433547514372675008",
            "closeTotalPos": "5914",
            "realizedPnl": "-85.4391",
            "fee": "0.81852060",
            "fundingFee": "-0.99640827",
            "uTime": close_time,
        }]}

        response = self.client.get("/v1/position/history")

        self.assertEqual(response.status_code, 200)
        row = response.data["data"]["items"][0]
        self.assertEqual(row["realized_pnl"], "-85.43910000")
        self.assertEqual(row["fee"], "-0.81852060")
        self.assertEqual(row["funding_fee"], "-0.99640827")
        self.assertIn("不完整", row["settlement_note"])
        self.order.refresh_from_db()
        self.assertEqual(self.order.realized_pnl, Decimal("-85.4391"))
        self.assertEqual(self.order.pnl, Decimal("-87.25402887"))
        self.assertEqual(self.order.position_amount, Decimal("1414.35"))

    def test_manual_history_queries_the_close_time_window_for_old_rows(self):
        close = timezone.now() - timedelta(days=30)
        self.order.status = 1
        self.order.closed_at = close
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        self.order.save(update_fields=[
            "status", "closed_at", "pnl", "pnl_ratio", "close_price",
            "realized_pnl", "realized_fee", "realized_funding_fee",
        ])
        close_time = str(int(close.timestamp() * 1000))
        segment = {
            "instId": "BTC-USDT-SWAP",
            "direction": "long",
            "openAvgPx": "100",
            "closeAvgPx": "110",
            "closeTotalPos": "1",
            "realizedPnl": "10",
            "fee": "0.2",
            "fundingFee": "-0.1",
            "uTime": close_time,
        }
        self.exchange.get_positions_history.return_value = {"data": []}

        def build(client, limit=100, after=None, before=None, inst_id=None):
            if after is not None and int(before) - int(after) >= 72 * 3600 * 1000:
                return {"data": [segment]}
            return {"data": []}

        self.build_history.side_effect = build

        response = self.client.get("/v1/position/history")

        self.assertEqual(response.status_code, 200)
        self.order.refresh_from_db()
        self.assertEqual(self.order.pnl, Decimal("9.7"))
        self.assertTrue(any(
            call.kwargs.get("inst_id") == "BTC-USDT-SWAP"
            for call in self.build_history.call_args_list
        ))
        self.assertTrue(any(
            call.kwargs.get("after") is not None
            and int(call.kwargs["after"]) <= int(close_time) - 24 * 3600 * 1000
            for call in self.build_history.call_args_list
        ))

    def test_manual_history_marks_unrecoverable_rows_terminal(self):
        self.order.status = 1
        self.order.closed_at = timezone.now() - timedelta(days=100)
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        self.order.save(update_fields=[
            "status", "closed_at", "pnl", "pnl_ratio", "close_price",
            "realized_pnl", "realized_fee", "realized_funding_fee",
        ])
        self.exchange.get_positions_history.return_value = {"data": []}

        response = self.client.get("/v1/position/history")

        self.assertEqual(response.status_code, 200)
        row = response.data["data"]["items"][0]
        self.assertEqual(row["settlement_status"], "failed")
        self.assertIn("无法核对", row["settlement_note"])
        self.order.refresh_from_db()
        self.assertEqual(self.order.settlement_status, Order.SETTLEMENT_STATUS_FAILED)

        cache.clear()
        self.exchange.get_positions_history.reset_mock()
        response = self.client.get("/v1/position/history")
        self.assertEqual(response.status_code, 200)
        self.exchange.get_positions_history.assert_not_called()

    def test_manual_history_retry_backoff_limits_exchange_probes(self):
        self.order.status = 1
        self.order.closed_at = timezone.now() - timedelta(hours=1)
        self.order.pnl = None
        self.order.pnl_ratio = None
        self.order.close_price = None
        self.order.realized_pnl = None
        self.order.realized_fee = None
        self.order.realized_funding_fee = None
        self.order.save(update_fields=[
            "status", "closed_at", "pnl", "pnl_ratio", "close_price",
            "realized_pnl", "realized_fee", "realized_funding_fee",
        ])
        self.exchange.get_positions_history.return_value = {"data": []}

        self.client.get("/v1/position/history")

        self.order.refresh_from_db()
        self.assertEqual(self.order.settlement_retry_count, 1)
        self.assertIsNotNone(self.order.settlement_next_retry_at)
        self.assertGreater(self.order.settlement_next_retry_at, timezone.now())
        cache.clear()
        self.exchange.get_positions_history.reset_mock()
        self.client.get("/v1/position/history")
        self.exchange.get_positions_history.assert_not_called()
