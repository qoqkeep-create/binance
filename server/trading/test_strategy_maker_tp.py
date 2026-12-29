from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import TestCase

from common.binance import (
    BinanceAlgoClient,
    BinanceApiError,
    BinanceCredentials,
    BinanceFuturesClient,
    format_strategy_limit_tp_id,
    is_strategy_limit_tp_id,
    parse_strategy_limit_tp_order_id,
)
from positions.cleanup import cleanup_closed_order_exchange_artifacts
from positions.models import Order, OrderStrategySnapshot, TradeNotificationEvent
from positions.notifications import infer_exchange_close_notification
from trading.services import setup_strategy_take_profit_orders


User = get_user_model()


class StrategyMakerTakeProfitTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="maker_tp@example.com",
            password="Password123!",
        )
        self.order = Order.objects.create(
            user=self.user,
            symbol="ETHUSDT",
            side=0,
            open_price=Decimal("3000"),
            initial_stop_price=Decimal("2900"),
            stop_loss_price=Decimal("2900"),
            current_stop_price=Decimal("2900"),
            stop_loss_amount=Decimal("50"),
            size=Decimal("1"),
            exchange_size=Decimal("1"),
            leverage=10,
            status=0,
        )
        self.snapshot = OrderStrategySnapshot.objects.create(
            order=self.order,
            user=self.user,
            strategy_id="1",
            strategy_name="测试分批止盈",
            strategy_config=[
                {"profitRR": "1.5", "reducePosition": "50"},
                {"profitRR": "3", "reducePosition": "50"},
            ],
        )

    def test_place_strategy_maker_take_profit_sends_limit_gtx(self):
        client = BinanceFuturesClient(BinanceCredentials(api_key="k", secret_key="s"))
        captured = []

        def fake_request(method, path, params=None, signed=False, **kwargs):
            captured.append((method, path, dict(params or {})))
            return {"orderId": 998877, "timeInForce": "GTX", "status": "NEW"}

        with patch.object(client, "_normalize_order_quantity", return_value="0.500"), \
             patch.object(client, "_normalize_order_price", return_value="3150.00"), \
             patch.object(client, "_request", side_effect=fake_request):
            tp_oneway = client.place_strategy_maker_take_profit(
                "ETH-USDT-SWAP", side="sell", size="0.5", price="3150", pos_side=None, client_order_id="tt1tp1"
            )
            tp_hedge = client.place_strategy_maker_take_profit(
                "ETH-USDT-SWAP", side="sell", size="0.5", price="3150", pos_side="long", client_order_id="tt1tp2"
            )

        self.assertEqual(tp_oneway, "limit:998877")
        self.assertTrue(is_strategy_limit_tp_id(tp_oneway))
        self.assertEqual(parse_strategy_limit_tp_order_id(tp_oneway), "998877")
        self.assertEqual(captured[0][0], "POST")
        self.assertEqual(captured[0][1], "/fapi/v1/order")
        self.assertEqual(captured[0][2]["type"], "LIMIT")
        self.assertEqual(captured[0][2]["timeInForce"], "GTX")
        self.assertEqual(captured[0][2]["reduceOnly"], "true")
        self.assertNotIn("positionSide", captured[0][2])

        self.assertEqual(captured[1][2]["type"], "LIMIT")
        self.assertEqual(captured[1][2]["timeInForce"], "GTX")
        self.assertEqual(captured[1][2]["positionSide"], "LONG")
        self.assertNotIn("reduceOnly", captured[1][2])

    @patch("trading.services._get_instrument_trade_rules", return_value={
        "tickSz": Decimal("0.01"), "lotSz": Decimal("0.001"), "minSz": Decimal("0.001"),
        "marketLotSz": Decimal("0.001"), "marketMinSz": Decimal("0.001"),
    })
    def test_setup_prefers_maker_and_falls_back_on_post_only_reject(self, _rules):
        client = MagicMock()
        client.place_strategy_maker_take_profit.side_effect = [
            "limit:1001",
            BinanceApiError("Due to the order could not be executed as maker, the Post Only order will be rejected", code="-5022"),
        ]
        with patch.object(BinanceAlgoClient, "create_take_profit", return_value="algo-2002") as fallback_tp:
            ids = setup_strategy_take_profit_orders(self.order, self.snapshot, client, None)

        self.assertEqual(ids, ["limit:1001", "algo-2002"])
        self.assertEqual(client.place_strategy_maker_take_profit.call_count, 2)
        fallback_tp.assert_called_once()

    def test_cancel_strategy_tp_confirmed_routes_limit_and_algo(self):
        client = MagicMock()
        algo_client = BinanceAlgoClient(client)
        algo_client.cancel_strategy_tp_confirmed("limit:7788", "ETH-USDT-SWAP", action="test_cancel")
        client.cancel_order.assert_called_once_with("ETH-USDT-SWAP", "7788")

        with patch.object(algo_client, "cancel_algo_confirmed") as cancel_algo:
            algo_client.cancel_strategy_tp_confirmed("5566", "ETH-USDT-SWAP", action="test_cancel_legacy")
        cancel_algo.assert_called_once_with(algo_id="5566", inst_id="ETH-USDT-SWAP", action="test_cancel_legacy")

    def test_cleanup_cancels_limit_tp_ids_alongside_algos(self):
        self.order.status = 1
        self.order.strategy_tp_algo_ids = [format_strategy_limit_tp_id("8899")]
        self.order.save(update_fields=["status", "strategy_tp_algo_ids"])

        client = MagicMock()
        client.get_pending_algo_orders.return_value = {"code": "0", "data": []}
        client.get_pending_orders.return_value = {
            "code": "0",
            "data": [{
                "ordId": "8899",
                "instId": "ETH-USDT-SWAP",
                "clientOrderId": f"tt{self.order.id}tp1abcd",
                "state": "live",
            }],
        }
        client.cancel_order.return_value = {"code": "0", "data": [{"ordId": "8899", "state": "canceled"}]}

        result = cleanup_closed_order_exchange_artifacts(self.order, client)
        client.cancel_order.assert_called_once_with("ETH-USDT-SWAP", "8899")
        self.assertEqual(result.take_profit_algo_ids, [])
        self.assertIn("limit:8899", result.cancelled_algo_ids)

    def test_close_notification_recognizes_limit_tp_fill(self):
        self.order.strategy_tp_algo_ids = ["limit:554433"]
        self.order.save(update_fields=["strategy_tp_algo_ids"])
        client = MagicMock()
        info = infer_exchange_close_notification(
            order=self.order,
            client=client,
            close_price=Decimal("3150"),
            close_order_id="554433",
        )
        self.assertEqual(info["event_type"], TradeNotificationEvent.TYPE_STRATEGY_TAKE_PROFIT)
