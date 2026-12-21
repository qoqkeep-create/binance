from datetime import timedelta
from io import StringIO

from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from users.models import PasswordResetCode, User
from users.views import REGISTRATION_OPERATOR_EMAIL, _LOCAL_AUTH_CACHE


class PasswordResetWithCodeTests(TestCase):
    def setUp(self):
        _LOCAL_AUTH_CACHE.clear()
        self.client = APIClient()
        self.user = User.objects.create_user(email="alice@example.com", password="Old-Password-2026!")
        self.other = User.objects.create_user(email="bob@example.com", password="Bob-Password-2026!")
        self.admin = User.objects.create_user(
            email=REGISTRATION_OPERATOR_EMAIL,
            password="Admin-Password-2026!",
            is_admin=True,
        )

    def test_universal_code_resets_password_once_and_invalidates_old_sessions(self):
        old_refresh = RefreshToken.for_user(self.user)
        record = PasswordResetCode.issue()
        self.assertEqual(len(record.code), 8)
        self.assertTrue(record.code.isalnum())
        self.assertIsNone(record.target_user)

        resp = self.client.post(
            "/api/web/auth/password-reset/code",
            {
                "account": "  ALICE@example.com ",
                "code": f" {record.code.lower()} ",
                "new_password": "New-Strong-Pass-2026!",
                "confirm_password": "New-Strong-Pass-2026!",
            },
            format="json",
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["code"], 200)

        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("New-Strong-Pass-2026!"))
        self.assertFalse(self.user.check_password("Old-Password-2026!"))

        record.refresh_from_db()
        self.assertIsNotNone(record.used_at)
        self.assertEqual(record.used_by_id, self.user.id)

        # Replay must be rejected
        replay = self.client.post(
            "/api/web/auth/password-reset/code",
            {
                "account": "bob@example.com",
                "code": record.code,
                "new_password": "Another-Strong-Pass-2026!",
                "confirm_password": "Another-Strong-Pass-2026!",
            },
            format="json",
        )
        self.assertEqual(replay.json()["code"], 400)

        # Old refresh token must be blacklisted
        refresh_resp = self.client.post(
            "/v1/auth/refresh",
            {"refresh_token": str(old_refresh)},
            format="json",
        )
        self.assertEqual(refresh_resp.status_code, 401)

    def test_expired_code_is_rejected(self):
        record = PasswordResetCode.issue()
        PasswordResetCode.objects.filter(pk=record.pk).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )
        resp = self.client.post(
            "/v1/auth/password-reset/code",
            {
                "email": "alice@example.com",
                "code": record.code,
                "new_password": "New-Strong-Pass-2026!",
                "confirm_password": "New-Strong-Pass-2026!",
            },
            format="json",
        )
        self.assertEqual(resp.json()["code"], 400)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("Old-Password-2026!"))

    def test_targeted_code_rejects_other_account_without_consuming_code(self):
        record = PasswordResetCode.issue(target_user=self.user)
        wrong = self.client.post(
            "/v1/auth/password-reset/code",
            {
                "account": "bob@example.com",
                "code": record.code,
                "new_password": "New-Strong-Pass-2026!",
                "confirm_password": "New-Strong-Pass-2026!",
            },
            format="json",
        )
        self.assertEqual(wrong.json()["code"], 400)
        record.refresh_from_db()
        self.assertIsNone(record.used_at)

        right = self.client.post(
            "/v1/auth/password-reset/code",
            {
                "account": "alice@example.com",
                "code": record.code,
                "new_password": "New-Strong-Pass-2026!",
                "confirm_password": "New-Strong-Pass-2026!",
            },
            format="json",
        )
        self.assertEqual(right.json()["code"], 200)

    def test_password_mismatch_does_not_consume_code(self):
        record = PasswordResetCode.issue()
        resp = self.client.post(
            "/api/web/auth/password-reset/code",
            {
                "account": "alice@example.com",
                "code": record.code,
                "new_password": "New-Strong-Pass-2026!",
                "confirm_password": "Different-Pass-2026!",
            },
            format="json",
        )
        self.assertEqual(resp.json()["code"], 400)
        record.refresh_from_db()
        self.assertIsNone(record.used_at)

    def test_issue_endpoint_requires_admin_and_cli_creates_code(self):
        # Regular user forbidden
        self.client.force_authenticate(user=self.user)
        denied = self.client.post("/v1/auth/password-reset/issue", {}, format="json")
        self.assertEqual(denied.status_code, 403)

        # Admin succeeds
        self.client.force_authenticate(user=self.admin)
        issued = self.client.post("/v1/auth/password-reset/issue", {"minutes": 60}, format="json")
        self.assertEqual(issued.status_code, 200)
        code = issued.json()["data"]["code"]
        self.assertEqual(len(code), 8)
        self.assertTrue(PasswordResetCode.objects.filter(code=code).exists())

        # CLI command succeeds
        out = StringIO()
        call_command("issue_password_reset_code", stdout=out)
        self.assertIn("确认码:", out.getvalue())
