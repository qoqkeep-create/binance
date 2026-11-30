from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient


class WebSettingsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.first = get_user_model().objects.create_user(email="web-one@example.com", password="StrongPassword8!")
        self.second = get_user_model().objects.create_user(email="web-two@example.com", password="StrongPassword8!")
        self.client.force_authenticate(self.first)

    def test_settings_are_created_and_patched_with_optimistic_version(self):
        initial = self.client.get("/api/web/settings")
        self.assertEqual(initial.status_code, 200)
        self.assertEqual(initial.data["data"]["version"], 0)
        saved = self.client.patch("/api/web/settings", {"patch": {"theme": "light", "chart": {"interval": "15"}}, "baseVersion": 0}, format="json")
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.data["data"]["version"], 1)
        self.assertEqual(saved.data["data"]["settings"], {"theme": "light", "chart": {"interval": "15"}})
        conflict = self.client.patch("/api/web/settings", {"patch": {"theme": "dark"}, "baseVersion": 0}, format="json")
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(conflict.data["data"]["version"], 1)

    def test_settings_are_isolated_and_validation_rejects_unknown_fields(self):
        self.client.patch("/api/web/settings", {"patch": {"selectedSymbol": "BTCUSDT"}, "baseVersion": 0}, format="json")
        self.client.force_authenticate(self.second)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"], {})
        invalid = self.client.patch("/api/web/settings", {"patch": {"role": "admin"}, "baseVersion": 0}, format="json")
        self.assertEqual(invalid.status_code, 400)

    def test_watchlist_market_group_is_persisted_by_settings_api(self):
        response = self.client.patch(
            "/api/web/settings",
            {"patch": {"marketGroup": "watchlist"}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["data"]["version"], 1)
        stored = self.client.get("/api/web/settings").data["data"]
        self.assertEqual(stored["settings"]["marketGroup"], "watchlist")
        self.assertEqual(stored["version"], 1)
        self.assertEqual(self.first.web_settings.settings["marketGroup"], "watchlist")

    def test_unicode_signal_contract_keeps_symbol_and_interval_in_saved_settings(self):
        patch = {"selectedSymbol": "哈基米USDT", "chart": {"interval": "15m"}}
        response = self.client.patch("/api/web/settings", {"patch": patch, "baseVersion": 0}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"], patch)

    def test_legacy_alts_market_group_can_be_retained_then_switched_to_watchlist(self):
        legacy = self.client.patch(
            "/api/web/settings",
            {"patch": {"marketGroup": "alts"}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(legacy.status_code, 200)
        unrelated = self.client.patch(
            "/api/web/settings",
            {"patch": {"theme": "light"}, "baseVersion": 1},
            format="json",
        )
        self.assertEqual(unrelated.status_code, 200)
        self.assertEqual(unrelated.data["data"]["settings"]["marketGroup"], "alts")
        changed = self.client.patch(
            "/api/web/settings",
            {"patch": {"marketGroup": "watchlist"}, "baseVersion": 2},
            format="json",
        )
        self.assertEqual(changed.status_code, 200)
        stored = self.client.get("/api/web/settings").data["data"]
        self.assertEqual(stored["settings"], {"marketGroup": "watchlist", "theme": "light"})
        self.assertEqual(stored["version"], 3)

    def test_chart_rejects_empty_indicator_input_names(self):
        response = self.client.patch(
            "/api/web/settings",
            {"patch": {"chart": {"studies": [{"id": "STD;MA", "inputs": {"": 12}}]}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_chart_indicator_enabled_state_is_persisted(self):
        response = self.client.patch(
            "/api/web/settings",
            {"patch": {"chart": {"interval": "15m", "indicators": {
                "ema": {"enabled": False, "periods": [21, 55, 144], "colors": ["#2DBD85", "#3860F6", "#71269C"]},
                "macd": {"enabled": False, "fast": 12, "slow": 26, "signal": 9, "difColor": "#2DBD85", "deaColor": "#71269C", "upColor": "#28A473", "downColor": "#F63C55"},
            }}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        stored = self.client.get("/api/web/settings")
        self.assertFalse(stored.data["data"]["settings"]["chart"]["indicators"]["ema"]["enabled"])
        self.assertFalse(stored.data["data"]["settings"]["chart"]["indicators"]["macd"]["enabled"])

    def test_chart_accepts_web_lowercase_intervals(self):
        response = self.client.patch(
            "/api/web/settings",
            {"patch": {"chart": {"interval": "15m"}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(response.status_code, 200)

    def test_chart_patch_ignores_legacy_unknown_settings(self):
        self.client.get("/api/web/settings")
        row = self.first.web_settings
        row.settings = {"positionTools": {"legacy": True}, "chart": {"interval": "15m"}}
        row.save(update_fields=["settings"])
        response = self.client.patch(
            "/api/web/settings",
            {"patch": {"chart": {"indicators": {"boll": {"enabled": False}}}}, "baseVersion": row.version},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        settings = self.client.get("/api/web/settings").data["data"]["settings"]
        self.assertNotIn("positionTools", settings)
        self.assertFalse(settings["chart"]["indicators"]["boll"]["enabled"])
