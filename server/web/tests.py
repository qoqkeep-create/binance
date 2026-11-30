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

    def test_signal_configuration_is_saved_with_sorted_unique_intervals(self):
        response = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {
                "intervals": ["1d", "15m", "1h", "15m"], "targetGroup": "top20",
            }}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        expected = {"ema-pullback": {"intervals": ["15m", "1h", "1d"], "targetGroup": "top20"}}
        stored = self.client.get("/api/web/settings").data["data"]
        self.assertEqual(stored["settings"]["signalConfigs"], expected)
        self.assertEqual(stored["version"], 1)
        self.first.web_settings.refresh_from_db()
        self.assertEqual(self.first.web_settings.settings["signalConfigs"], expected)

    def test_signal_configuration_is_isolated_between_accounts(self):
        first_config = {"ema-pullback": {"intervals": ["4h"], "targetGroup": "gainers"}}
        saved = self.client.patch(
            "/api/web/settings", {"patch": {"signalConfigs": first_config}, "baseVersion": 0}, format="json",
        )
        self.assertEqual(saved.status_code, 200)
        self.client.force_authenticate(self.second)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"], {})
        second_config = {"ema-pullback": {"intervals": ["1d"], "targetGroup": "losers"}}
        second_saved = self.client.patch(
            "/api/web/settings", {"patch": {"signalConfigs": second_config}, "baseVersion": 0}, format="json",
        )
        self.assertEqual(second_saved.status_code, 200)
        self.client.force_authenticate(self.first)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"]["signalConfigs"], first_config)

    def test_new_signal_configuration_defaults_only_missing_fields(self):
        first = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["4h"]}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["4h"], "targetGroup": "watchlist"},
        })
        self.client.force_authenticate(self.second)
        second = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroup": "top20"}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m"], "targetGroup": "top20"},
        })

    def test_signal_configuration_rejects_invalid_types_ranges_and_fields(self):
        invalid_configs = [
            None, [], {"unknown-signal": {}}, {"ema-pullback": None},
            {"ema-pullback": {"unexpected": True}},
            *({"ema-pullback": {"intervals": intervals}} for intervals in (
                [], "15m", ["5m"], ["1H"], [True], [["15m"]],
                ["15m", "1h", "4h", "1d", "15m"],
            )),
            *({"ema-pullback": {"targetGroup": group}} for group in ("alts", "all", None, [])),
        ]
        for config in invalid_configs:
            with self.subTest(config=config):
                response = self.client.patch(
                    "/api/web/settings", {"patch": {"signalConfigs": config}, "baseVersion": 0}, format="json",
                )
                self.assertEqual(response.status_code, 400)
        stored = self.client.get("/api/web/settings").data["data"]
        self.assertEqual(stored["settings"], {})
        self.assertEqual(stored["version"], 0)

    def test_sparse_signal_configuration_updates_preserve_other_fields(self):
        initial = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["1h"], "targetGroup": "top20"}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(initial.status_code, 200)
        intervals_saved = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["4h", "15m"]}}}, "baseVersion": 1},
            format="json",
        )
        self.assertEqual(intervals_saved.status_code, 200)
        self.assertEqual(intervals_saved.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m", "4h"], "targetGroup": "top20"},
        })
        target_saved = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroup": "watchlist"}}}, "baseVersion": 2},
            format="json",
        )
        self.assertEqual(target_saved.status_code, 200)
        self.assertEqual(target_saved.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m", "4h"], "targetGroup": "watchlist"},
        })
        unrelated = self.client.patch(
            "/api/web/settings", {"patch": {"theme": "light"}, "baseVersion": 3}, format="json",
        )
        self.assertEqual(unrelated.status_code, 200)
        self.assertEqual(unrelated.data["data"]["settings"]["signalConfigs"], target_saved.data["data"]["settings"]["signalConfigs"])

    def test_signal_configuration_conflict_returns_current_fields_for_sparse_retry(self):
        initial = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["1h"], "targetGroup": "watchlist"}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(initial.status_code, 200)
        other_device = APIClient()
        other_device.force_authenticate(self.first)
        updated = other_device.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["1d", "4h"]}}}, "baseVersion": 1},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        target_patch = {"signalConfigs": {"ema-pullback": {"targetGroup": "losers"}}}
        conflict = self.client.patch(
            "/api/web/settings", {"patch": target_patch, "baseVersion": 1}, format="json",
        )
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(conflict.data["data"], updated.data["data"])
        retried = self.client.patch(
            "/api/web/settings", {"patch": target_patch, "baseVersion": conflict.data["data"]["version"]}, format="json",
        )
        self.assertEqual(retried.status_code, 200)
        self.assertEqual(retried.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["4h", "1d"], "targetGroup": "losers"},
        })
        self.assertEqual(retried.data["data"]["version"], 3)
