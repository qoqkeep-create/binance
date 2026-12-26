from datetime import timedelta
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

User = get_user_model()

from api_bindings.models import ApiBinding
from common.binance import BinanceApiError
from positions.models import Order, OrderStrategyLog
from trading.balance_cap import ExchangeActivitySnapshot
from trading.models import TradeOpenRequest
from trading.services import adopt_entry_execution, reconcile_open_orders_protection
from trading.views import (
    MAKER_OPEN_AUTO_CANCEL_SECONDS,
    _exchange_has_symbol_opening_order,
    check_duplicate_order,
    reconcile_open_requests,
)


class DuplicateOpenGuardTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="guard@example.com", password="secret")
        self.client_mock = MagicMock()
        self.client_mock.get_positions.return_value = {"data": []}
        self.client_mock.get_pending_orders.return_value = {"data": []}
        self.client_mock.get_pending_algo_orders.return_value = {"data": []}

    def _make_open_request(self, *, symbol="ETHUSDT", status=TradeOpenRequest.STATUS_SUBMITTED, binance_order_id="ex-102"):
        return TradeOpenRequest.objects.create(
            user=self.user,
            symbol=symbol,
            client_request_id=f"req-{TradeOpenRequest.objects.count() + 1}",
            client_order_id=f"rtmo-{TradeOpenRequest.objects.count() + 1}",
            binance_order_id=binance_order_id,
            status=status,
            request_payload={
                "symbol": symbol,
                "execution_mode": "maker",
                "_execution_intent": {
                    "execution_mode": "maker",
                    "side_code": 1,
                    "open_side": "sell",
                    "size": "5.417",
                    "stop_loss_price": "1572.17",
                    "stop_loss_amount": "50.00",
                    "leverage": 150,
                },
            },
        )

    def test_live_maker_open_request_blocks_second_open_on_same_symbol_but_allows_other(self):
        req1 = self._make_open_request(symbol="ETHUSDT", binance_order_id="8389766351121929868")
        self.client_mock.get_pending_orders.return_value = {
            "data": [{
                "ordId": "8389766351121929868",
                "instId": "ETH-USDT-SWAP",
                "state": "live",
                "side": "sell",
                "positionSide": "BOTH",
                "reduceOnly": False,
            }]
        }
        err_same = check_duplicate_order(self.user, "ETHUSDT", client=self.client_mock)
        self.assertIsNotNone(err_same)
        self.assertIn("ETHUSDT", err_same)

        # Excluding req1 itself only leaves exchange regular_orders check; on another symbol both pass.
        err_other = check_duplicate_order(self.user, "BTCUSDT", client=self.client_mock)
        self.assertIsNone(err_other)
        req1.refresh_from_db()
        self.assertEqual(req1.status, TradeOpenRequest.STATUS_SUBMITTED)

    def test_cancelled_stale_open_request_auto_converges_and_does_not_block(self):
        req1 = self._make_open_request(symbol="ETHUSDT", binance_order_id="ex-canceled")
        self.client_mock.get_order.return_value = {
            "data": [{"ordId": "ex-canceled", "state": "canceled", "accFillSz": "0"}]
        }
        err = check_duplicate_order(self.user, "ETHUSDT", client=self.client_mock)
        self.assertIsNone(err)
        req1.refresh_from_db()
        self.assertEqual(req1.status, TradeOpenRequest.STATUS_FAILED)

    def test_exchange_opening_order_blocks_while_reduce_only_and_hedge_close_do_not(self):
        self.assertTrue(_exchange_has_symbol_opening_order([
            {"instId": "ETH-USDT-SWAP", "state": "live", "side": "sell", "positionSide": "BOTH", "reduceOnly": False},
        ], "ETH-USDT-SWAP"))
        self.assertFalse(_exchange_has_symbol_opening_order([
            {"instId": "ETH-USDT-SWAP", "state": "live", "side": "buy", "positionSide": "BOTH", "reduceOnly": True},
            {"instId": "ETH-USDT-SWAP", "state": "live", "side": "sell", "positionSide": "LONG", "reduceOnly": False},
            {"instId": "ETH-USDT-SWAP", "state": "live", "side": "buy", "positionSide": "SHORT", "reduceOnly": False},
        ], "ETH-USDT-SWAP"))

        activity = ExchangeActivitySnapshot(
            positions=(),
            regular_orders=({"ordId": "orphan-1", "instId": "ETH-USDT-SWAP", "state": "live", "side": "sell", "positionSide": "BOTH", "reduceOnly": False},),
            algo_orders=(),
        )
        err = check_duplicate_order(self.user, "ETHUSDT", client=self.client_mock, exchange_activity=activity)
        self.assertIsNotNone(err)
        self.assertIn("未成交开仓委托", err)


class SingleActiveOrderOwnerTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="owner@example.com", password="secret")

    @patch("trading.services._converge_stop_loss_order")
    def test_adopt_entry_execution_merges_into_existing_active_order_instead_of_duplicating(self, mock_converge):
        first = Order.objects.create(
            user=self.user,
            binance_order_id="ex-first",
            symbol="ETHUSDT",
            side=1,
            open_price=Decimal("1560"),
            initial_stop_price=Decimal("1572"),
            stop_loss_price=Decimal("1572"),
            current_stop_price=Decimal("1572"),
            stop_loss_amount=Decimal("50"),
            size=Decimal("3"),
            exchange_size=Decimal("3"),
            leverage=150,
            status=0,
        )
        client = MagicMock()
        client.get_positions.return_value = {"data": []}
        client.get_pending_algo_orders.return_value = {"data": []}

        adoption = adopt_entry_execution(
            user=self.user,
            client=client,
            binance_order_id="ex-second",
            symbol="ETHUSDT",
            side=1,
            fill_size=Decimal("5"),
            average_price=Decimal("1564"),
            stop_loss_price=Decimal("1570"),
            stop_loss_amount=Decimal("50"),
            leverage=150,
            source_label="Maker开仓",
            pos_mode="net_mode",
        )
        self.assertEqual(adoption.order.id, first.id)
        mock_converge.assert_called_once()
        self.assertEqual(mock_converge.call_args.kwargs["stop_price"], Decimal("1570"))
        self.assertEqual(Order.objects.filter(user=self.user, symbol="ETHUSDT", status=0).count(), 1)
        first.refresh_from_db()
        self.assertEqual(first.size, Decimal("8"))
        # Weighted avg: (1560*3 + 1564*5)/8 = 1562.5
        self.assertEqual(first.open_price, Decimal("1562.50000000"))
        # Short tighter stop: min(1572, 1570) = 1570
        self.assertEqual(first.current_stop_price, Decimal("1570"))
        self.assertTrue(first.has_manual_addition)

    @patch("trading.services._reconcile_single_order_protection", return_value=0)
    @patch("trading.services._load_protection_account_snapshot")
    @patch("trading.services._group_protection_orders")
    def test_reconcile_open_orders_protection_deduplicates_legacy_sibling_orders(
        self, mock_group, mock_snapshot, mock_reconcile_single
    ):
        o1 = Order.objects.create(
            user=self.user, binance_order_id="ex-1", symbol="ETHUSDT", side=1,
            open_price=Decimal("1561"), stop_loss_price=Decimal("1572"), stop_loss_amount=Decimal("50"),
            size=Decimal("3.5"), leverage=150, status=0, binance_stop_market_order_id="algo-1",
        )
        o2 = Order.objects.create(
            user=self.user, binance_order_id="ex-2", symbol="ETHUSDT", side=1,
            open_price=Decimal("1561"), stop_loss_price=Decimal("1572"), stop_loss_amount=Decimal("50"),
            size=Decimal("5.4"), leverage=150, status=0,
        )
        account_key = (self.user.id, "")
        mock_group.return_value = ([(o1, account_key), (o2, account_key)], {account_key: {"ETHUSDT"}}, {})
        mock_snapshot.return_value = MagicMock()

        with patch("positions.protection_alerts.send_protection_alert") as mock_alert:
            reconcile_open_orders_protection(user_id=self.user.id)

        self.assertEqual(mock_reconcile_single.call_count, 1)
        self.assertEqual(mock_reconcile_single.call_args[0][0].id, o1.id)
        mock_alert.assert_called_once()


class MakerAutoCancelReconcileTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="ttl@example.com", password="secret")
        self.binding = ApiBinding.objects.create(
            user=self.user,
            trading_mode="ordinary",
            api_key="unused-test-placeholder",
            secret_key="unused-test-placeholder",
            passphrase="",
            alias="test",
            status=1,
            api_key_fingerprint="fp-1",
        )

    def _account(self, client):
        account = MagicMock()
        account.user = self.user
        account.user_id = self.user.id
        account.trading_mode = "ordinary"
        account.api_key_fingerprint = "fp-1"
        account.binding_created_at = self.binding.created_at
        account.generation = ("fp-1", self.binding.created_at)
        account.identity = f"{self.user.id}:ordinary:fp-1"
        account.create_futures_client.return_value = client
        return account

    def test_expired_zero_fill_maker_order_is_auto_cancelled(self):
        req = TradeOpenRequest.objects.create(
            user=self.user,
            api_key_fingerprint="fp-1",
            symbol="ETHUSDT",
            client_request_id="req-ttl-1",
            client_order_id="rtmo-ttl-1",
            binance_order_id="ex-ttl-1",
            status=TradeOpenRequest.STATUS_SUBMITTED,
            request_payload={
                "symbol": "ETHUSDT",
                "execution_mode": "maker",
                "_execution_intent": {"execution_mode": "maker", "side_code": 1, "size": "2"},
            },
        )
        TradeOpenRequest.objects.filter(pk=req.pk).update(
            created_at=timezone.now() - timedelta(seconds=MAKER_OPEN_AUTO_CANCEL_SECONDS + 30)
        )
        client = MagicMock()
        client.get_order.side_effect = [
            {"data": [{"ordId": "ex-ttl-1", "state": "live", "accFillSz": "0"}]},
            {"data": [{"ordId": "ex-ttl-1", "state": "canceled", "accFillSz": "0"}]},
        ]
        account = self._account(client)
        with (
            patch("trading.views.get_user_trading_account", return_value=account),
            patch("trading.views.get_user_binding_generation", return_value=account.generation),
            patch("trading.views._alert_stuck_unknown_commands"),
        ):
            reconcile_open_requests()

        client.cancel_order.assert_called_once_with(inst_id="ETH-USDT-SWAP", order_id="ex-ttl-1")
        req.refresh_from_db()
        self.assertEqual(req.status, TradeOpenRequest.STATUS_FAILED)
        self.assertIn("maker_timeout_auto_cancelled", req.error)

    def test_maker_order_auto_cancelled_when_active_position_already_exists(self):
        Order.objects.create(
            user=self.user,
            api_key_fingerprint="fp-1",
            binance_order_id="ex-existing",
            symbol="ETHUSDT",
            side=1,
            open_price=Decimal("1560"),
            stop_loss_price=Decimal("1572"),
            stop_loss_amount=Decimal("50"),
            size=Decimal("3"),
            leverage=150,
            status=0,
        )
        req = TradeOpenRequest.objects.create(
            user=self.user,
            api_key_fingerprint="fp-1",
            symbol="ETHUSDT",
            client_request_id="req-conflict-1",
            client_order_id="rtmo-conflict-1",
            binance_order_id="ex-conflict-1",
            status=TradeOpenRequest.STATUS_SUBMITTED,
            request_payload={
                "symbol": "ETHUSDT",
                "execution_mode": "maker",
                "_execution_intent": {"execution_mode": "maker", "side_code": 1, "size": "5"},
            },
        )
        client = MagicMock()
        client.get_order.side_effect = [
            {"data": [{"ordId": "ex-conflict-1", "state": "live", "accFillSz": "0"}]},
            {"data": [{"ordId": "ex-conflict-1", "state": "canceled", "accFillSz": "0"}]},
        ]
        account = self._account(client)
        with (
            patch("trading.views.get_user_trading_account", return_value=account),
            patch("trading.views.get_user_binding_generation", return_value=account.generation),
            patch("trading.views._alert_stuck_unknown_commands"),
        ):
            reconcile_open_requests()

        client.cancel_order.assert_called_once_with(inst_id="ETH-USDT-SWAP", order_id="ex-conflict-1")
        req.refresh_from_db()
        self.assertEqual(req.status, TradeOpenRequest.STATUS_FAILED)
        self.assertIn("maker_cancelled_existing_position", req.error)
