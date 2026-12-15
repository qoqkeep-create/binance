from unittest.mock import patch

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

    def assert_lifetime(self, response, seconds):
        from market_stream.websocket import authenticate

        self.assertEqual(response.status_code, 200)
        raw = response.data["data"]["accessToken"]
        access = AccessToken(raw)
        self.assertEqual(access["exp"] - access["iat"], seconds)
        bearer = f"Bearer {raw}"
        owner = response.data["data"]["user"]["id"]
        self.assertEqual(self.client.get("/api/auth/me", HTTP_AUTHORIZATION=bearer).data["data"]["id"], owner)
        with patch("market_stream.websocket.close_old_connections"):
            self.assertEqual(authenticate({b"authorization": bearer.encode()}), (owner, access["exp"]))
        cookie, = response.cookies.values()
        refresh = RefreshToken(cookie.value)
        self.assertEqual(refresh["exp"] - refresh["iat"], 14 * 86400)

    def test_ios_login_and_rotations_have_two_hour_access_only(self):
        self.client.credentials(HTTP_X_PLATFORM="ios")
        login = self.login(self.a)
        self.assert_lifetime(login, 7200)
        original, = login.cookies.values()
        self.assert_lifetime(self.post("refresh", self.a), 7200)
        with self.assertRaises(TokenError):
            RefreshToken(original.value)
        self.assert_lifetime(self.post("refresh", self.a), 7200)
        self.client.credentials()
        self.assert_lifetime(self.post("refresh", self.a), 900)

    def test_ios_registration_and_revocation(self):
        self.client.credentials(HTTP_X_PLATFORM="ios")
        SystemSetting.set_open_registration(True)
        registered = self.client.post("/api/web/auth/register", {
            "account": "ios@example.invalid", "password": "fixture-only-strong-134",
            "confirm_password": "fixture-only-strong-134", "agreed": True,
        }, format="json")
        self.assert_lifetime(registered, 7200)
        user = User.objects.get(email="ios@example.invalid")
        self.assert_lifetime(self.post("refresh", user), 7200)
        self.assertEqual(self.post("logout", user).status_code, 200)
        self.assertEqual(self.post("refresh", user).status_code, 401)

    def test_web_and_harmony_keep_default_lifetime(self):
        self.assert_lifetime(self.login(self.a), 900)
        self.client.credentials(HTTP_X_PLATFORM="ios")
        self.assert_lifetime(self.post("refresh", self.a), 900)
        self.client.credentials(HTTP_X_PLATFORM="harmony")
        self.assert_lifetime(self.login(self.a, "/api/auth/login"), 900)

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
