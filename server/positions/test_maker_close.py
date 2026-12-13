from decimal import Decimal
from unittest.mock import Mock, patch

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from api_bindings.models import ApiBinding
from common.binance import BinanceApiError, BinanceCredentials, BinanceFuturesClient
from mobile.commands import invoke, submit
from positions.cleanup import cleanup_closed_order_exchange_artifacts
from positions.maker_close import maintain_maker_close
from positions.models import Order
from users.models import User


@override_settings(MARKET_PROVIDER="binance")
class MakerCloseTests(APITestCase):
    """Use the real Binance parameter builders and a local matching-engine substitute."""

    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(email="maker-close@example.test", password=None)
        self.client.force_authenticate(self.user)
        self.order = Order.objects.create(
            user=self.user, symbol="BTCUSDT", side=0, size=5, leverage=10, binance_order_id="entry",
            open_price=100, stop_loss_amount=50, stop_loss_price=90, binance_stop_market_order_id="stop",
            manual_take_profit_algo_id="tp", strategy_status=1, strategy_tp_algo_ids=["strategy"],
        )
        self.exchange = BinanceFuturesClient(BinanceCredentials("test", "test"))
        self.exchange._get_public_instrument = Mock(return_value={"tickSz": "0.1", "lotSz": "0.01"})
        self.exchange.get_book_ticker = Mock(return_value={"data": [
            {"instId": "BTC-USDT-SWAP", "bidPx": "99.1", "askPx": "99.2"},
        ]})
        self.exchange._request = Mock(side_effect=self.request)
        self.exchange.get_pending_algo_orders = Mock(return_value={"data": []})
        self.exchange.get_pending_orders = Mock(return_value={"data": []})
        self.exchange.cancel_algo_order = Mock()
        for target, value in (
            ("get_user_binance_credentials", self.exchange.credentials),
            ("BinanceFuturesClient", self.exchange),
            ("_reconcile_order_settlement", None),
            ("best_effort_cleanup_closed_order_exchange_artifacts", None),
            ("persist_closed_order_cleanup_result", True),
        ):
            self.enterContext(patch(f"positions.views.{target}", return_value=value))
        self.mode = self.enterContext(patch("positions.views._load_pos_mode", return_value="net_mode"))
        self.quantity = Decimal("2.5")
        self.posts = []
        self.cancels = []
        self.events = []
        self.receipt = {}
        self.post_error = None
        self.read_error = None
        self.cancel_outcome = "CANCELED"

    def request(self, method, url, params, **kwargs):
        self.events.append((method, url))
        if url == "/fapi/v3/positionRisk":
            if not self.quantity:
                return []
            return [{"symbol": "BTCUSDT", "positionSide": "BOTH" if self.mode.return_value == "net_mode"
                     else "LONG" if self.quantity > 0 else "SHORT", "positionAmt": str(self.quantity),
                     "entryPrice": "100", "markPrice": "99.1", "unRealizedProfit": "-0.1"}]
        self.assertEqual(url, "/fapi/v1/order")
        if method == "POST":
            self.posts.append(params.copy())
            row = dict(
                params, orderId="123", positionSide=params.get("positionSide", "BOTH"),
                clientOrderId=params.get("newClientOrderId", ""), origQty=params["quantity"],
                status="NEW", executedQty="0",
            )
            if params["type"] == "MARKET":
                self.quantity = Decimal(0)
                return dict(row, status="FILLED", orderId="456", executedQty=params["quantity"], avgPrice="99.1")
            self.receipt = row
            if self.post_error:
                raise self.post_error
            return row
        if method == "DELETE":
            self.cancels.append(params)
            self.receipt["status"] = self.cancel_outcome
            if self.cancel_outcome == "FILLED":
                self.quantity = Decimal(0)
                raise BinanceApiError("Unknown order", code="-2011")
            if self.cancel_outcome == "NEW":
                raise TimeoutError
            return self.receipt
        if self.read_error:
            raise self.read_error
        return self.receipt

    def post(self, maker=True):
        response = self.client.post("/v1/position/" + ("close-maker" if maker else "close"),
                                    {"position_id": self.order.pk}, format="json")
        self.order.refresh_from_db()
        return response

    def test_long_posts_at_ask_using_live_size_and_keeps_existing_protection(self):
        response = self.post()
        self.assertEqual(response.status_code, 200, response.data)
        journal = self.order.maker_close_request
        self.assertEqual(self.posts, [dict(symbol="BTCUSDT", side="SELL", type="LIMIT", timeInForce="GTX",
                                         price="99.2", quantity="2.50", reduceOnly="true",
                                         newClientOrderId=journal["client_id"])])
        self.assertEqual(journal["order_id"], "123")
        self.assertEqual(self.order.status, 0)
        self.assertEqual((self.order.binance_stop_market_order_id, self.order.manual_take_profit_algo_id,
                          self.order.strategy_tp_algo_ids, self.order.strategy_status), ("stop", "tp", ["strategy"], 1))
        self.assertEqual(self.post().status_code, 200)
        self.assertEqual(len(self.posts), 1)
        self.assertFalse(self.cancels)

    def test_hedge_short_buy_at_bid_then_market(self):
        self.order.side = 1
        self.order.save(update_fields=["side"])
        self.quantity = Decimal("-2.5")
        self.mode.return_value = "long_short_mode"
        self.assertEqual(self.post().status_code, 200)
        self.assertEqual(self.posts[0]["price"], "99.1")
        self.assertEqual(self.post(False).status_code, 200)
        self.assertEqual([p["type"] for p in self.posts], ["LIMIT", "MARKET"])
        for params in self.posts:
            self.assertEqual(params["positionSide"], "SHORT")
            self.assertEqual(params["side"], "BUY")
            self.assertNotIn("reduceOnly", params)

    def test_partial_fill_cancel_then_re_read_remaining_market_quantity(self):
        self.post()
        self.receipt.update(status="PARTIALLY_FILLED", executedQty="1.4")
        self.quantity = Decimal("1.1")
        self.events.clear()
        self.assertEqual(self.post(False).status_code, 200)
        self.assertEqual(self.cancels, [{"symbol": "BTCUSDT", "orderId": "123"}])
        self.assertLess(self.events.index(("DELETE", "/fapi/v1/order")), self.events.index(("GET", "/fapi/v3/positionRisk")))
        self.assertEqual(len(self.posts), 2)
        self.assertEqual(self.posts[-1]["type"], "MARKET")
        self.assertEqual(Decimal(self.posts[-1]["quantity"]), Decimal("1.1"))
        self.assertEqual(self.posts[-1]["reduceOnly"], "true")
        self.assertEqual(self.order.status, 1)
        self.assertIsNone(self.order.maker_close_request)

    def test_fill_during_cancel_does_not_send_market(self):
        self.post()
        self.cancel_outcome = "FILLED"
        result = self.post(False)
        self.assertEqual(result.status_code, 200)
        self.assertIn("已成交", result.data["message"])
        self.assertIsNone(self.order.maker_close_request)
        self.assertEqual(len(self.posts), 1)

    def test_cancel_unconfirmed_preserves_identity_and_prevents_double_exit(self):
        self.post()
        self.cancel_outcome = "NEW"
        self.assertEqual(self.post(False).status_code, 400)
        self.assertEqual(self.order.maker_close_request["order_id"], "123")
        self.assertEqual(len(self.posts), 1)
        self.cancel_outcome = "CANCELED"
        self.assertEqual(self.post(False).status_code, 200)
        self.assertEqual(len(self.posts), 2)

    def test_mismatched_receipt_never_cancels_or_closes(self):
        self.post()
        for key, wrong in (("clientOrderId", "other"), ("symbol", "ETHUSDT"), ("side", "BUY"),
                           ("orderId", "999"), ("reduceOnly", False), ("positionSide", "SHORT")):
            with self.subTest(key=key), patch.dict(self.receipt, {key: wrong}):
                self.assertEqual(self.post(False).status_code, 400)
        self.assertFalse(self.cancels)
        self.assertEqual(len(self.posts), 1)

    def test_post_only_rejection_never_triggers_a_market_order(self):
        self.post_error = BinanceApiError("GTX", code="-5022")
        self.assertEqual(self.post().status_code, 400)
        self.assertIsNone(self.order.maker_close_request)
        self.assertEqual([p["type"] for p in self.posts], ["LIMIT"])
        self.assertEqual(self.post(False).status_code, 200)
        self.assertEqual([p["type"] for p in self.posts], ["LIMIT", "MARKET"])

    def test_unknown_write_recovers_by_client_id_without_resubmission(self):
        self.post_error = BinanceApiError("timeout", outcome_unknown=True)
        self.read_error = BinanceApiError("missing", code="-2013")
        self.assertEqual(self.post().status_code, 400)
        self.assertEqual(self.post().status_code, 400)
        self.assertEqual(self.order.maker_close_request["client_id"], self.posts[0]["newClientOrderId"])
        self.read_error = None
        self.assertEqual(self.post().status_code, 200)
        self.assertEqual(self.exchange._request.call_args.args[2]["origClientOrderId"], self.posts[0]["newClientOrderId"])
        self.assertEqual(len(self.posts), 1)
        self.assertEqual(self.order.maker_close_request["order_id"], "123")

    def test_invalid_position_or_book_rejected_before_post(self):
        for qty in (Decimal("-2.5"), Decimal(0)):
            self.quantity = qty
            self.assertEqual(self.post().status_code, 400)
        self.quantity = Decimal(1)
        self.exchange.get_book_ticker.return_value["data"][0]["askPx"] = "99.1"
        self.assertEqual(self.post().status_code, 400)
        self.assertFalse(self.posts)

    def test_unconfirmed_maker_is_resolved_before_switching_to_market(self):
        self.post_error = TimeoutError("lost ACK")
        self.read_error = TimeoutError("unknown")
        self.assertEqual(self.post().status_code, 400)
        self.assertEqual(self.post(False).status_code, 400)
        self.assertFalse(self.cancels)
        self.assertEqual(len(self.posts), 1)
        self.read_error = None
        self.assertEqual(self.post(False).status_code, 200)
        self.assertEqual(len(self.cancels), 1)
        self.assertEqual([p["type"] for p in self.posts], ["LIMIT", "MARKET"])

    def test_lost_cancel_ack_recovers_exact_terminal_order(self):
        self.post()
        cancel = self.exchange.cancel_order

        def lost(*args):
            cancel(*args)
            raise TimeoutError("cancel ACK lost")

        with patch.object(self.exchange, "cancel_order", side_effect=lost):
            self.assertEqual(self.post(False).status_code, 200)
        self.assertEqual(len(self.cancels), 1)
        self.assertEqual([p["type"] for p in self.posts], ["LIMIT", "MARKET"])

    def test_one_missing_order_read_cannot_authorize_market(self):
        self.post()
        self.read_error = BinanceApiError("missing", code="-2013")
        self.assertEqual(self.post(False).status_code, 400)
        self.assertEqual(len(self.posts), 1)
        self.order.maker_close_request["missing_since"] -= 31
        self.order.save(update_fields=["maker_close_request"])
        self.exchange.get_pending_orders.return_value["data"] = [{"ordId": "123", "clientOrderId": self.receipt["clientOrderId"]}]
        self.assertEqual(self.post(False).status_code, 400)
        self.exchange.get_pending_orders.return_value["data"] = []
        self.assertEqual(self.post(False).status_code, 200)
        self.assertFalse(self.cancels)
        self.assertEqual([p["type"] for p in self.posts], ["LIMIT", "MARKET"])

    def test_hedge_mismatch_and_other_trading_mode_rejected(self):
        self.mode.return_value = "long_short_mode"
        self.exchange.get_positions = Mock(return_value={"data": [
            {"instId": "BTC-USDT-SWAP", "posSide": "long", "pos": "1", "rawPositionSide": "BOTH"},
        ]})
        self.assertEqual(self.post().status_code, 400)
        self.order.trading_mode = "lead"
        self.order.save(update_fields=["trading_mode"])
        self.assertEqual(self.post().status_code, 400)
        self.exchange.get_positions.assert_called_once()
        self.assertFalse(self.posts)

    def test_closed_or_another_users_order_never_reaches_exchange(self):
        self.client.force_authenticate(User.objects.create_user(email="other@example.test", password=None))
        self.assertEqual(self.post().status_code, 400)
        self.client.force_authenticate(self.user)
        self.order.status = 1
        self.order.save(update_fields=["status"])
        self.assertEqual(self.post().status_code, 400)
        self.assertFalse(self.events)

    def test_external_position_uses_original_market_lifecycle(self):
        self.order.position_origin = Order.ORIGIN_EXTERNAL
        self.order.save(update_fields=["position_origin"])
        self.assertEqual(self.post().status_code, 200)
        self.quantity = Decimal("0.8")
        with patch("trading.external_positions._cleanup_closed"):
            result = self.post(False)
        self.assertEqual(result.status_code, 200, result.data)
        self.assertEqual(self.order.external_close_request["status"], "confirmed")
        self.assertEqual(Decimal(self.posts[-1]["quantity"]), Decimal("0.8"))
        self.assertEqual(self.order.status, 1)
        self.assertEqual(len(self.cancels), 1)

    def test_exchange_cancel_releases_pending_status_without_writing(self):
        self.post()
        self.receipt.update(status="CANCELED")
        maintain_maker_close(self.order, self.exchange)
        self.order.refresh_from_db()
        self.assertIsNone(self.order.maker_close_request)
        self.assertFalse(self.cancels)
        self.assertEqual(len(self.posts), 1)

    def test_closed_cleanup_targets_only_this_regular_maker_order(self):
        self.post()
        self.order.status = 1
        self.order.binance_stop_market_order_id = self.order.manual_take_profit_algo_id = ""
        self.order.strategy_tp_algo_ids = []
        self.order.save()
        cleanup_closed_order_exchange_artifacts(self.order, self.exchange)
        self.order.refresh_from_db()
        self.assertIsNone(self.order.maker_close_request)
        self.assertEqual(self.cancels, [{"symbol": "BTCUSDT", "orderId": "123"}])

    def test_durable_command_deduplicates_and_checks_binding_generation(self):
        binding = ApiBinding.objects.create(user=self.user, api_key="test", secret_key="test",
                                            api_key_fingerprint="a" * 64, alias="test")
        self.order.api_key_fingerprint = "a" * 64
        self.order.save(update_fields=["api_key_fingerprint"])
        args = self.user, "ordinary", "position-close-maker", {"position_id": self.order.id}, "unique-id"
        command = submit(*args)
        self.assertEqual(command.pk, submit(*args).pk)
        response = invoke(command)
        self.assertEqual(response.status_code, 200, response.data)
        binding.api_key_fingerprint = "b" * 64
        binding.save(update_fields=["api_key_fingerprint"])
        self.assertEqual(invoke(command).status_code, 409)
        self.assertEqual(len(self.posts), 1)
