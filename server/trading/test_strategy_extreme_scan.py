from datetime import datetime, timedelta, timezone as dt_timezone
from decimal import Decimal
from unittest.mock import MagicMock

from django.test import TestCase

from positions.models import Order
from trading.services import _scan_order_extreme
from users.models import User


class StrategyExtremeScanTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="extreme@example.com", password="password")
        self.base_dt = datetime(2026, 12, 25, 12, 0, 40, tzinfo=dt_timezone.utc)
        self.m0 = int(datetime(2026, 12, 25, 12, 0, 0, tzinfo=dt_timezone.utc).timestamp() * 1000)
        self.m1 = self.m0 + 60_000
        self.m2 = self.m0 + 120_000
        self.m3 = self.m0 + 180_000

    def _make_order(self, side=0, **overrides):
        defaults = {
            "user": self.user,
            "symbol": "BTCUSDT",
            "side": side,
            "size": Decimal("1"),
            "leverage": 10,
            "open_price": Decimal("100"),
            "stop_loss_amount": Decimal("50"),
            "stop_loss_price": Decimal("90") if side == 0 else Decimal("110"),
            "initial_stop_price": Decimal("90") if side == 0 else Decimal("110"),
            "current_stop_price": Decimal("90") if side == 0 else Decimal("110"),
            "binance_order_id": f"ord-{side}-{Order.objects.count() + 1}",
            "api_key_fingerprint": "fp-test",
            "status": 0,
        }
        defaults.update(overrides)
        order = Order.objects.create(**defaults)
        Order.objects.filter(pk=order.pk).update(created_at=self.base_dt)
        order.refresh_from_db()
        return order

    def test_opening_minute_skips_pre_entry_wick_and_tracks_live_close(self):
        order = self._make_order(side=0)
        client = MagicMock()
        # Opening minute has a huge pre-entry wick (high=150), live close=101
        client.get_candles.return_value = {
            "data": [[str(self.m0), "100", "150", "95", "101", "10"]],
        }
        extreme, current = _scan_order_extreme(client, order, now_ms=self.m0 + 45_000)
        self.assertEqual(extreme, Decimal("101"))
        self.assertEqual(current, Decimal("101"))
        order.refresh_from_db()
        self.assertEqual(order.last_extreme_price, Decimal("101"))
        self.assertEqual(order.last_extreme_price_at, self.m0)
        # Unclosed opening minute must NOT advance cursor
        self.assertIsNone(order.last_extreme_checked_open_time)
        client.get_candles.assert_called_once_with(
            "BTC-USDT-SWAP",
            "1m",
            1000,
            start_time=self.m0,
            end_time=self.m0 + 45_000,
        )

    def test_unclosed_next_minute_wick_triggers_immediately_without_advancing_cursor(self):
        order = self._make_order(side=0)
        client = MagicMock()
        client.get_candles.return_value = {
            "data": [
                # Opening minute already closed: pre-entry high=150 MUST be skipped
                [str(self.m0), "100", "150", "95", "102", "10"],
                # Next minute STILL FORMING (now = m1 + 20s): high=122 MUST count immediately!
                [str(self.m1), "102", "122", "101", "104", "15"],
            ],
        }
        extreme, current = _scan_order_extreme(client, order, now_ms=self.m1 + 20_000)
        self.assertEqual(extreme, Decimal("122"))
        self.assertEqual(current, Decimal("104"))
        order.refresh_from_db()
        self.assertEqual(order.last_extreme_price, Decimal("122"))
        self.assertEqual(order.last_extreme_price_at, self.m1)
        # Only closed m0 advances the cursor; unclosed m1 stays unscanned for next tick
        self.assertEqual(order.last_extreme_checked_open_time, self.m0)

    def test_incremental_cursor_recovers_missed_minutes_without_refetching_old_history(self):
        order = self._make_order(
            side=0,
            last_extreme_price=Decimal("108"),
            last_extreme_price_at=self.m1,
            last_extreme_checked_open_time=self.m2,
        )
        client = MagicMock()
        # Scheduler only asks from m2 onward (NOT from m0 or m1!)
        client.get_candles.return_value = {
            "data": [
                [str(self.m2), "105", "130", "104", "106", "20"],  # missed wick high=130
                [str(self.m3), "106", "110", "105", "107", "5"],   # forming bar
            ],
        }
        extreme, current = _scan_order_extreme(client, order, now_ms=self.m3 + 15_000)
        self.assertEqual(extreme, Decimal("130"))
        self.assertEqual(current, Decimal("107"))
        order.refresh_from_db()
        self.assertEqual(order.last_extreme_price, Decimal("130"))
        self.assertEqual(order.last_extreme_price_at, self.m2)
        self.assertEqual(order.last_extreme_checked_open_time, self.m2)
        self.assertEqual(client.get_candles.call_args.kwargs["start_time"], self.m2)

    def test_short_side_tracks_lowest_wick_monotonically(self):
        order = self._make_order(
            side=1,
            last_extreme_price=Decimal("95"),
            last_extreme_price_at=self.m1,
            last_extreme_checked_open_time=self.m1,
        )
        client = MagicMock()
        client.get_candles.return_value = {
            "data": [
                [str(self.m1), "98", "100", "96", "99", "10"],
                [str(self.m2), "99", "101", "84", "97", "12"],  # closed new low=84
                [str(self.m3), "97", "98", "88", "96", "8"],    # forming bar, worse low=88
            ],
        }
        extreme, current = _scan_order_extreme(client, order, now_ms=self.m3 + 10_000)
        self.assertEqual(extreme, Decimal("84"))
        self.assertEqual(current, Decimal("96"))
        order.refresh_from_db()
        self.assertEqual(order.last_extreme_price, Decimal("84"))
        self.assertEqual(order.last_extreme_price_at, self.m2)
        self.assertEqual(order.last_extreme_checked_open_time, self.m2)
