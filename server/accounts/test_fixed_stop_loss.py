from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import LeadTradingSettings
from users.models import User


class DynamicStopLossRuleTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="fixed-risk@example.com", password="password")
        self.client.force_authenticate(user=self.user)

    @patch("accounts.services.get_user_trade_balance", side_effect=AssertionError("spot/funding must not be read"))
    def test_unbound_user_cannot_update_and_get_reports_status(self, _trade_balance):
        response = self.client.get("/v1/account/stop-loss")
        self.assertEqual(response.status_code, 200)
        data = response.data["data"]
        self.assertEqual(Decimal(data["current_amount"]), Decimal("120"))
        self.assertEqual(Decimal(data["minimum_amount"]), Decimal("30"))
        self.assertFalse(data["can_update"])
        self.assertIsNone(data["maximum_amount"])
        self.assertIn("绑定", data["status_message"])

        post_resp = self.client.post("/v1/account/stop-loss", {"amount": "50"}, format="json")
        self.assertEqual(post_resp.status_code, 400)
        self.assertIn("绑定", post_resp.data["message"])

    @patch("accounts.services.get_user_futures_equity", return_value=Decimal("200.00"))
    def test_equity_below_250_always_allows_30_to_50(self, _equity):
        get_resp = self.client.get("/v1/account/stop-loss")
        self.assertEqual(get_resp.status_code, 200)
        data = get_resp.data["data"]
        self.assertTrue(data["can_update"])
        self.assertEqual(Decimal(data["minimum_amount"]), Decimal("30"))
        self.assertEqual(Decimal(data["maximum_amount"]), Decimal("50"))
        self.assertEqual(Decimal(data["equity_max_amount"]), Decimal("40.00"))
        self.assertIn("30～50", data["status_message"])

        too_high = self.client.post("/v1/account/stop-loss", {"amount": "51"}, format="json")
        self.assertEqual(too_high.status_code, 400)
        self.assertIn("50", too_high.data["message"])

        post_resp = self.client.post("/v1/account/stop-loss", {"amount": "50"}, format="json")
        self.assertEqual(post_resp.status_code, 200, post_resp.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.stop_loss_amount, Decimal("50.00"))
        self.assertTrue(self.user.stop_loss_initialized)

    @patch("accounts.services.get_user_futures_equity", return_value=Decimal("2000.00"))
    def test_initial_setup_allows_up_to_20_percent_without_2x_or_cooldown(self, _equity):
        # Default 120 -> 400 (<= 20%), and 50 -> 400 on first setup has no 2x limit and starts no cooldown
        self.user.stop_loss_amount = Decimal("50.00")
        self.user.save(update_fields=["stop_loss_amount"])

        resp = self.client.post("/v1/account/stop-loss", {"amount": "400"}, format="json")
        self.assertEqual(resp.status_code, 200, resp.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.stop_loss_amount, Decimal("400.00"))
        self.assertTrue(self.user.stop_loss_initialized)
        self.assertIsNone(self.user.stop_loss_raise_cooldown_until)
        self.assertFalse(resp.data["data"]["cooldown_active"])

    @patch("accounts.services.get_user_futures_equity", return_value=Decimal("2000.00"))
    def test_outside_30_to_20_percent_and_percentage_inputs_are_rejected(self, _equity):
        for payload in ({"amount": "29.99"}, {"amount": "400.01"}, {"amount": "NaN"}, {"percentage": 20}):
            with self.subTest(payload=payload):
                response = self.client.post("/v1/account/stop-loss", payload, format="json")
                self.assertEqual(response.status_code, 400)
                self.user.refresh_from_db()
                self.assertEqual(self.user.stop_loss_amount, Decimal("120"))

    @patch("accounts.services.get_user_futures_equity", return_value=Decimal("5000.00"))
    def test_subsequent_raise_enforces_2x_limit_and_7_day_cooldown_while_lowering_is_immediate(self, mock_equity):
        # First initialize at 40
        resp = self.client.post("/v1/account/stop-loss", {"amount": "40"}, format="json")
        self.assertEqual(resp.status_code, 200, resp.data)

        # Raise > 2x (40 -> 80.01) is rejected even though 10% is 500
        too_high = self.client.post("/v1/account/stop-loss", {"amount": "80.01"}, format="json")
        self.assertEqual(too_high.status_code, 400)
        self.assertIn("2 倍", too_high.data["message"])

        # Raise within 2x (40 -> 80) succeeds immediately and locks raises for 7 days
        raised = self.client.post("/v1/account/stop-loss", {"amount": "80"}, format="json")
        self.assertEqual(raised.status_code, 200, raised.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.stop_loss_amount, Decimal("80.00"))
        self.assertIsNotNone(self.user.stop_loss_raise_cooldown_until)
        cooldown_deadline = self.user.stop_loss_raise_cooldown_until
        self.assertTrue(raised.data["data"]["cooldown_active"])
        self.assertEqual(Decimal(raised.data["data"]["maximum_amount"]), Decimal("80.00"))

        # Another raise during cooldown (80 -> 90) is rejected
        blocked = self.client.post("/v1/account/stop-loss", {"amount": "90"}, format="json")
        self.assertEqual(blocked.status_code, 400)
        self.assertIn("冷却中", blocked.data["message"])

        # Lowering during cooldown (80 -> 30) succeeds immediately and preserves cooldown deadline
        lowered = self.client.post("/v1/account/stop-loss", {"amount": "30"}, format="json")
        self.assertEqual(lowered.status_code, 200, lowered.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.stop_loss_amount, Decimal("30.00"))
        self.assertEqual(self.user.stop_loss_raise_cooldown_until, cooldown_deadline)
        self.assertTrue(lowered.data["data"]["cooldown_active"])

        # Raising back (30 -> 50) while still inside 24-hour cooldown remains blocked
        still_blocked = self.client.post("/v1/account/stop-loss", {"amount": "50"}, format="json")
        self.assertEqual(still_blocked.status_code, 400)
        self.assertIn("冷却中", still_blocked.data["message"])

        # Once 24 hours pass, raising from 30 is allowed up to 2x (60)
        self.user.stop_loss_raise_cooldown_until = timezone.now() - timedelta(seconds=1)
        self.user.save(update_fields=["stop_loss_raise_cooldown_until"])
        above_2x = self.client.post("/v1/account/stop-loss", {"amount": "61"}, format="json")
        self.assertEqual(above_2x.status_code, 400)
        ok_again = self.client.post("/v1/account/stop-loss", {"amount": "60"}, format="json")
        self.assertEqual(ok_again.status_code, 200, ok_again.data)
        self.assertEqual(Decimal(ok_again.data["data"]["current_amount"]), Decimal("60.00"))

        # Configured amount stays fixed even if futures equity later drops
        self.user.refresh_from_db()
        mock_equity.return_value = Decimal("400.00")
        info_resp = self.client.get("/v1/account/info")
        self.assertEqual(info_resp.status_code, 200)
        self.assertEqual(Decimal(info_resp.data["data"]["stop_loss_amount"]), Decimal("60.00"))

    @patch("accounts.services.get_user_futures_equity", return_value=Decimal("2000.00"))
    @patch("accounts.mode_settings.lead_futures_equity", return_value=Decimal("1500.00"))
    def test_lead_stop_loss_uses_lead_futures_equity_and_stays_separate(self, _lead_equity, _ord_equity):
        # First setup in lead mode (from 0 -> 300, <= 20% of 1500)
        response = self.client.post("/v1/account/stop-loss", {"amount": "300"}, format="json", HTTP_X_TRADING_MODE="lead")
        self.assertEqual(response.status_code, 200, response.data)
        lead_row = LeadTradingSettings.objects.get(user=self.user)
        self.assertEqual(lead_row.stop_loss_amount, Decimal("300.00"))
        self.assertTrue(lead_row.stop_loss_initialized)
        self.assertIsNone(lead_row.stop_loss_raise_cooldown_until)

        # Ordinary user setting was not modified
        self.user.refresh_from_db()
        self.assertEqual(self.user.stop_loss_amount, Decimal("120.00"))
        self.assertFalse(self.user.stop_loss_initialized)

        # Lead raise > 20% (1500 * 20% = 300) is rejected
        over_lead = self.client.post("/v1/account/stop-loss", {"amount": "301"}, format="json", HTTP_X_TRADING_MODE="lead")
        self.assertEqual(over_lead.status_code, 400)
        self.assertIn("20%", over_lead.data["message"])

        # Lowering lead (300 -> 50) works immediately, then subsequent raise (50 -> 100) triggers 24-hour cooldown
        self.assertEqual(
            self.client.post("/v1/account/stop-loss", {"amount": "50"}, format="json", HTTP_X_TRADING_MODE="lead").status_code,
            200,
        )
        raise_lead = self.client.post("/v1/account/stop-loss", {"amount": "100"}, format="json", HTTP_X_TRADING_MODE="lead")
        self.assertEqual(raise_lead.status_code, 200, raise_lead.data)
        self.assertTrue(raise_lead.data["data"]["cooldown_active"])
        blocked_lead = self.client.post("/v1/account/stop-loss", {"amount": "120"}, format="json", HTTP_X_TRADING_MODE="lead")
        self.assertEqual(blocked_lead.status_code, 400)
        self.assertIn("冷却中", blocked_lead.data["message"])
