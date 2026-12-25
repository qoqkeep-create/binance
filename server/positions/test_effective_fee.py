from decimal import Decimal

from django.test import TestCase

from positions.models import Order
from positions.views import _effective_estimated_total_fee
from users.models import User


class EffectiveEstimatedTotalFeeTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="fee@example.com", password="password")

    def _make_order(self, **overrides):
        defaults = {
            "user": self.user,
            "symbol": "BTCUSDT",
            "side": 0,
            "size": Decimal("10"),
            "exchange_size": Decimal("10"),
            "open_price": Decimal("100"),
            "stop_loss_amount": Decimal("50"),
            "stop_loss_price": Decimal("95"),
            "leverage": 10,
            "status": 0,
            "estimated_total_fee": Decimal("1.00"),  # 1000 * 0.10% (0.05% + 0.05%)
            "binance_order_id": f"ord-fee-{Order.objects.count() + 1}",
            "api_key_fingerprint": "fp-fee",
        }
        defaults.update(overrides)
        return Order.objects.create(**defaults)

    def test_confirmed_maker_entry_fee_replaces_entry_estimate(self):
        # Notional 1000 -> maker entry fee 0.20 (0.02%), estimated exit at mark 100 -> 0.50 (0.05%)
        order = self._make_order(
            entry_fee_status=Order.ENTRY_FEE_STATUS_CONFIRMED,
            entry_realized_fee=Decimal("-0.20"),
            entry_fee_asset="USDT",
        )
        fee = _effective_estimated_total_fee(order, current_price=Decimal("100"), contract_value=Decimal("1"))
        self.assertEqual(fee, Decimal("0.70"))

    def test_confirmed_maker_entry_fee_tracks_live_exit_price_and_partial_close(self):
        # Original 10 @ 100, remaining 4 @ 120:
        # actual entry 0.20 + closed exit 6 * 100 * 0.0005 (0.30) + remaining exit 4 * 120 * 0.0005 (0.24) = 0.74
        order = self._make_order(
            exchange_size=Decimal("4"),
            entry_fee_status=Order.ENTRY_FEE_STATUS_CONFIRMED,
            entry_realized_fee=Decimal("-0.20"),
            entry_fee_asset="USDT",
        )
        fee = _effective_estimated_total_fee(
            order,
            current_price=Decimal("120"),
            contract_value=Decimal("1"),
            fallback_size=Decimal("4"),
        )
        self.assertEqual(fee, Decimal("0.74"))

    def test_pending_or_non_usdt_entry_fee_falls_back_to_stored_estimate(self):
        pending = self._make_order(
            entry_fee_status=Order.ENTRY_FEE_STATUS_PENDING,
            entry_realized_fee=Decimal("-0.20"),
            entry_fee_asset="USDT",
        )
        self.assertEqual(
            _effective_estimated_total_fee(pending, current_price=Decimal("100"), contract_value=Decimal("1")),
            Decimal("1.00"),
        )

        bnb_fee = self._make_order(
            entry_fee_status=Order.ENTRY_FEE_STATUS_CONFIRMED,
            entry_realized_fee=Decimal("-0.001"),
            entry_fee_asset="BNB",
        )
        self.assertEqual(
            _effective_estimated_total_fee(bnb_fee, current_price=Decimal("100"), contract_value=Decimal("1")),
            Decimal("1.00"),
        )

    def test_zero_confirmed_entry_fee_is_respected(self):
        zero_fee = self._make_order(
            entry_fee_status=Order.ENTRY_FEE_STATUS_CONFIRMED,
            entry_realized_fee=Decimal("0"),
            entry_fee_asset="",
        )
        self.assertEqual(
            _effective_estimated_total_fee(zero_fee, current_price=Decimal("100"), contract_value=Decimal("1")),
            Decimal("0.50"),
        )
