from django.conf import settings
from rest_framework.test import APITestCase
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from users.models import SystemSetting, User


class WebSessionTests(APITestCase):
    def setUp(self):
        self.a, self.b = [
            User.objects.create_user(email=f"{name}@example.invalid", password="test-password-only")
            for name in ("first", "second")
        ]

    def login(self, user, path="/api/web/auth/login"):
        response = self.client.post(path, {
            "account": user.email, "password": "test-password-only", "agreed": True,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["data"]["user"]["id"], str(user.pk))
        return response

    def post(self, action, user, **extra):
        return self.client.post(f"/api/web/auth/{user.pk}/{action}", extra, format="json")

    def assert_owner(self, response, user):
        self.assertEqual(response.status_code, 200)
        data = response.data["data"]
        self.assertEqual(data["user"]["id"], str(user.pk))
        self.assertEqual(str(AccessToken(data["accessToken"])["user_id"]), str(user.pk))
        self.assertNotIn("refresh", str(data).lower())
        self.assertIn("no-store", response["Cache-Control"])

    def test_two_sessions_rotate_and_logout_independently(self):
        first = self.login(self.a)
        second = self.login(self.b)
        self.assert_owner(first, self.a)
        self.assert_owner(second, self.b)
        cookie_a, = first.cookies.values()
        cookie_b, = second.cookies.values()
        self.assertNotEqual(cookie_a.key, cookie_b.key)
        self.assertTrue(cookie_a["httponly"])
        self.assertTrue(cookie_a["path"].endswith(f"/api/web/auth/{self.a.pk}/"))
        self.assertNotEqual(cookie_a["path"], cookie_b["path"])
        self.assertEqual(bool(cookie_a["secure"]), settings.AUTH_REFRESH_COOKIE_SECURE)
        self.assertEqual(cookie_a["samesite"], settings.AUTH_REFRESH_COOKIE_SAMESITE)
        rotated = self.post("refresh", self.a)
        self.assert_owner(rotated, self.a)
        self.assertNotEqual(rotated.cookies[cookie_a.key].value, cookie_a.value)
        with self.assertRaises(TokenError):
            RefreshToken(cookie_a.value)
        self.assertEqual(self.client.cookies[cookie_b.key].value, cookie_b.value)
        self.assertEqual(self.post("logout", self.b).status_code, 200)
        with self.assertRaises(TokenError):
            RefreshToken(cookie_b.value)
        self.assertEqual(self.post("refresh", self.b).status_code, 401)
        self.assertEqual(self.post("logout", self.b).status_code, 200)
        self.assert_owner(self.post("refresh", self.a), self.a)

    def test_cookie_for_different_owner_cannot_be_used_or_revoked(self):
        a, = self.login(self.a).cookies.values()
        b, = self.login(self.b).cookies.values()
        self.client.cookies[a.key] = b.value
        self.assertEqual(self.post("refresh", self.a).status_code, 401)
        self.post("logout", self.a)
        self.assert_owner(self.post("refresh", self.b), self.b)

    def test_legacy_cookie_migrates_only_for_original_owner(self):
        legacy = self.login(self.a, "/api/auth/login").cookies[settings.AUTH_REFRESH_COOKIE_NAME]
        self.assertEqual(self.post("refresh", self.a).status_code, 401)
        self.assertEqual(self.post("refresh", self.b, migrate=True).status_code, 401)
        self.assertEqual(self.client.cookies[legacy.key].value, legacy.value)
        self.assert_owner(self.post("refresh", self.a, migrate=True), self.a)
        self.assertEqual(self.client.cookies[legacy.key].value, "")
        self.assert_owner(self.post("refresh", self.a), self.a)
        self.assertEqual(self.client.post("/api/auth/refresh", {}, format="json").status_code, 401)

    def test_missing_and_malformed_owner_cannot_select_a_cookie(self):
        self.login(self.a)
        for user_id in ("-1", "null", "0", "01", "1" * 80):
            response = self.client.post(f"/api/web/auth/{user_id}/refresh", {}, format="json")
            self.assertEqual(response.status_code, 400)
        self.assert_owner(self.post("refresh", self.a), self.a)

    def test_registration_obeys_existing_policy_and_scopes_cookie(self):
        payload = {
            "account": "third@example.invalid", "password": "fixture-only-strong-134",
            "confirm_password": "fixture-only-strong-134", "agreed": True,
        }
        path = "/api/web/auth/register"
        self.assertEqual(self.client.post(path, payload, format="json").status_code, 400)
        SystemSetting.set_open_registration(True)
        response = self.client.post(path, payload, format="json")
        user = User.objects.get(email=payload["account"])
        self.assert_owner(response, user)
        self.assertNotIn(settings.AUTH_REFRESH_COOKIE_NAME, response.cookies)
        self.assert_owner(self.post("refresh", user), user)

    def test_password_change_rejects_saved_session(self):
        self.login(self.a)
        self.a.set_password("replacement-test-password")
        self.a.save(update_fields=["password"])
        self.assertEqual(self.post("refresh", self.a).status_code, 401)

    def test_rejected_login_does_not_replace_existing_cookie(self):
        self.login(self.a)
        response = self.client.post("/api/web/auth/login", {
            "account": self.b.email, "password": "test-password-only",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.cookies)
        self.assert_owner(self.post("refresh", self.a), self.a)
