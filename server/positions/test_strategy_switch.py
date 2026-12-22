from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.test import TestCase
from rest_framework.test import APIClient

from api_bindings.models import ApiBinding
from common.binance import BinanceApiError
from positions.models import Order, OrderStrategyLog, OrderStrategySnapshot
from trading.models import Strategy, StrategyLevel
from users.models import User


class StrategySwitchTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="switch@example.com", password="Strong-Password-2026!")
        self.binding = ApiBinding.objects.create(
            user=self.user,
            api_key="enc-key",
            secret_key="enc-secret",
            api_key_fingerprint="fp-switch-test",
            status=1,
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

        self.strategy_a = Strategy.objects.create(user=self.user, name="策略A")
        StrategyLevel.objects.create(strategy=self.strategy_a, profit_rr=Decimal("2"), reduce_position=Decimal("100"), sort_order=0)
        self.strategy_b = Strategy.objects.create(user=self.user, name="策略B")
        StrategyLevel.objects.create(strategy=self.strategy_b, profit_rr=Decimal("1.5"), reduce_position=Decimal("50"), sort_order=0)
        StrategyLevel.objects.create(strategy=self.strategy_b, profit_rr=Decimal("3"), reduce_position=Decimal("50"), sort_order=1)

        self.order = Order.objects.create(
            user=self.user,
            api_key_fingerprint="fp-switch-test",
            binance_order_id="ord-1",
            binance_stop_order_id="stop-keep-1",
            binance_stop_market_order_id="stop-keep-1",
            symbol="BTCUSDT",
            side=0,
            open_price=Decimal("50000"),
            initial_stop_price=Decimal("49000"),
            stop_loss_price=Decimal("49000"),
            current_stop_price=Decimal("49000"),
            stop_loss_amount=Decimal("100"),
            size=Decimal("0.1"),
            exchange_size=Decimal("0.1"),
            leverage=10,
            status=0,
            strategy_status=Order.STRATEGY_STATUS_RUNNING,
            strategy_tp_algo_ids=["old-tp-1", "stop-keep-1"],
        )
        self.snapshot_a = OrderStrategySnapshot.objects.create(
            order=self.order,
            user=self.user,
            strategy_id=str(self.strategy_a.id),
            strategy_name=self.strategy_a.name,
            strategy_config=[{"profitRR": 2.0, "reducePosition": 100.0, "stopLossType": "none", "stopLossRR": None, "stopLossAbsoluteRR": None}],
        )
        self.order.strategy_snapshot_id = self.snapshot_a.id
        self.order.save(update_fields=["strategy_snapshot_id"])

    def _mock_client(self, pos_size="0.1"):
        client = MagicMock()
        client.get_positions.return_value = {
            "data": [{"instId": "BTC-USDT-SWAP", "posSide": "net", "pos": pos_size, "avgPx": "50000"}]
        }
        client.get_account_config.return_value = {"data": [{"posMode": "net_mode"}]}
        return client

    @patch("positions.views.setup_strategy_take_profit_orders", return_value=["new-tp-1", "new-tp-2"])
    @patch("positions.views.BinanceAlgoClient")
    @patch("positions.views.BinanceFuturesClient")
    @patch("positions.views.get_user_binance_credentials", return_value=MagicMock())
    def test_switch_strategy_in_initial_state_cancels_old_tp_keeps_stop(
        self, _mock_creds, mock_client_cls, mock_algo_cls, mock_setup
    ):
        mock_client_cls.return_value = self._mock_client("0.1")
        algo = MagicMock()
        mock_algo_cls.return_value = algo

        resp = self.client.post(
            "/v1/strategy/rebind",
            {"position_id": self.order.id, "strategy_id": str(self.strategy_b.id)},
            format="json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["code"], 200)
        self.assertIn("策略B", resp.json()["message"])

        # Only old TP was cancelled; protective stop ID was skipped
        algo.cancel_algo_confirmed.assert_called_once_with(
            "old-tp-1", "BTC-USDT-SWAP", action="strategy_switch_cancel_old"
        )
        mock_setup.assert_called_once()

        self.order.refresh_from_db()
        self.assertEqual(self.order.strategy_status, Order.STRATEGY_STATUS_RUNNING)
        self.assertEqual(self.order.strategy_tp_algo_ids, ["new-tp-1", "new-tp-2"])
        self.assertEqual(self.order.binance_stop_order_id, "stop-keep-1")
        self.assertEqual(self.order.stop_loss_price, Decimal("49000"))
        self.assertNotEqual(self.order.strategy_snapshot_id, self.snapshot_a.id)

    @patch("positions.views.setup_strategy_take_profit_orders")
    @patch("positions.views.BinanceFuturesClient")
    @patch("positions.views.get_user_binance_credentials", return_value=MagicMock())
    def test_switch_blocked_after_partial_reduction(self, _mock_creds, mock_client_cls, mock_setup):
        mock_client_cls.return_value = self._mock_client("0.05")
        resp = self.client.post(
            "/v1/strategy/rebind",
            {"position_id": self.order.id, "strategy_id": str(self.strategy_b.id)},
            format="json",
        )
        self.assertEqual(resp.json()["code"], 400)
        mock_setup.assert_not_called()

    @patch("positions.views.setup_strategy_take_profit_orders")
    @patch("positions.views.BinanceFuturesClient")
    @patch("positions.views.get_user_binance_credentials", return_value=MagicMock())
    def test_switch_blocked_after_strategy_step_executed(self, _mock_creds, mock_client_cls, mock_setup):
        OrderStrategyLog.objects.create(
            order=self.order,
            snapshot=self.snapshot_a,
            behavior_desc="达到 1R 触发移动止损",
            trigger_r=Decimal("1.00"),
            result=OrderStrategyLog.RESULT_SUCCESS,
        )
        mock_client_cls.return_value = self._mock_client("0.1")
        resp = self.client.post(
            "/v1/strategy/rebind",
            {"position_id": self.order.id, "strategy_id": str(self.strategy_b.id)},
            format="json",
        )
        self.assertEqual(resp.json()["code"], 400)
        mock_setup.assert_not_called()

    @patch("positions.views.setup_strategy_take_profit_orders")
    @patch("positions.views.BinanceAlgoClient")
    @patch("positions.views.BinanceFuturesClient")
    @patch("positions.views.get_user_binance_credentials", return_value=MagicMock())
    def test_switch_aborts_if_old_tp_cancel_fails(self, _mock_creds, mock_client_cls, mock_algo_cls, mock_setup):
        mock_client_cls.return_value = self._mock_client("0.1")
        algo = MagicMock()
        algo.cancel_algo_confirmed.side_effect = BinanceApiError("cancel timeout", outcome_unknown=True)
        mock_algo_cls.return_value = algo

        resp = self.client.post(
            "/v1/strategy/rebind",
            {"position_id": self.order.id, "strategy_id": str(self.strategy_b.id)},
            format="json",
        )
        self.assertEqual(resp.json()["code"], 400)
        mock_setup.assert_not_called()
        self.order.refresh_from_db()
        self.assertEqual(self.order.strategy_snapshot_id, self.snapshot_a.id)
        self.assertEqual(self.order.strategy_tp_algo_ids, ["old-tp-1"])
