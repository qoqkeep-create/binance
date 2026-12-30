from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from unittest.mock import patch

from market_stream.models import MarketWatchlist
from market_stream.test_fixtures import publish_fixture_universe
from signal_engine.constants import DAILY_TOUCH_TYPE, EMA55_TOUCH_TYPE, EMA_CROSS_TYPE, FIRST_TOUCH_TYPE, SIGNAL_INTERVALS, ST_FLIP_TYPE
from web.models import WebSettings


class WebSettingsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.first = get_user_model().objects.create_user(email="web-one@example.com", password="StrongPassword8!")
        self.second = get_user_model().objects.create_user(email="web-two@example.com", password="StrongPassword8!")
        self.client.force_authenticate(self.first)

    def test_chart_note_private_roundtrip_merge_conflict_and_clear(self):
        path = "/api/web/settings"
        note = {"text": "先看计划，再看价格。🌙", "color": "#0C9E88", "weight": 600}
        saved = self.client.patch(path, {"patch": {"chartNote": note}, "baseVersion": 0}, format="json")
        self.assertEqual(saved.status_code, 200)
        self.assertIn("no-store", saved["Cache-Control"])
        changed = self.client.patch(path, {"patch": {"chart": {"interval": "4h"}}, "baseVersion": 1}, format="json")
        self.assertEqual(changed.data["data"]["settings"]["chartNote"], note)
        self.client.force_authenticate(self.second)
        other = self.client.get(path)
        self.assertIn("private", other["Cache-Control"])
        self.assertNotIn("chartNote", other.data["data"]["settings"])
        conflict = self.client.patch(path, {"patch": {"theme": "dark"}, "baseVersion": 2}, format="json")
        self.assertEqual(conflict.status_code, 409)
        self.assertNotIn("chartNote", conflict.data["data"]["settings"])
        self.assertIn("no-store", conflict["Cache-Control"])
        self.client.force_authenticate(self.first)
        self.assertEqual(self.client.get(path).data["data"]["settings"]["chartNote"], note)
        empty = {"text": "", "color": None, "weight": 400}
        cleared = self.client.patch(path, {"patch": {"chartNote": empty}, "baseVersion": 2}, format="json")
        self.assertEqual(cleared.data["data"]["settings"]["chartNote"], empty)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(path).status_code, 401)
        self.assertEqual(self.client.patch(path, {"patch": {"chartNote": note}, "baseVersion": 0}, format="json").status_code, 401)

    def test_chart_note_rotation_is_private_and_replaces_the_whole_list(self):
        path = "/api/web/settings"
        single = {"text": "第一条", "color": "#00A88F", "weight": 500}
        multiple = {**single, "additional": ["第二条", "第三条 🌙", "字" * 256]}
        for version, note in enumerate([single, multiple, single, {**single, "text": ""}]):
            response = self.client.patch(path, {"patch": {"chartNote": note}, "baseVersion": version}, format="json")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(self.client.get(path).data["data"]["settings"]["chartNote"], note)
            self.client.force_authenticate(self.second)
            self.assertNotIn("chartNote", self.client.get(path).data["data"]["settings"])
            self.client.force_authenticate(self.first)

    def test_settings_reject_stale_tab_after_session_switch(self):
        path = "/api/web/settings"
        headers = {"HTTP_X_WEB_SETTINGS_OWNER": str(self.first.pk)}
        self.assertEqual(self.client.get(path, **headers).status_code, 200)
        self.client.force_authenticate(self.second)
        self.assertEqual(self.client.get(path, **headers).status_code, 403)
        note = {"text": "旧窗口草稿", "color": None, "weight": 400}
        response = self.client.patch(path, {"patch": {"chartNote": note}, "baseVersion": 0}, format="json", **headers)
        self.assertEqual(response.status_code, 403)
        self.assertNotIn("chartNote", self.client.get(path).data["data"]["settings"])

    def test_chart_note_rejects_invalid_text_color_weight_and_extra_fields(self):
        note = {"text": "文字", "color": None, "weight": 400}
        for invalid in ({"text": "多行\n内容"}, {"text": "A\u2028B"}, {"text": "字" * 257}, {"text": 1},
                        {"color": "url(https://example.com)"}, {"color": "#12345"}, {"weight": True},
                        {"weight": 800}, {"userId": self.second.pk}, {"additional": "第二条"},
                        {"additional": None}, {"additional": [2]}, {"additional": [" ", "第三条"]},
                        {"additional": ["第二条", "字" * 257]}, {"additional": ["多行\n内容"]},
                        {"text": "", "additional": ["第二条"]}):
            with self.subTest(field=next(iter(invalid))):
                response = self.client.patch("/api/web/settings", {
                    "patch": {"chartNote": {**note, **invalid}}, "baseVersion": 0,
                }, format="json")
                self.assertEqual(response.status_code, 400)
        self.assertNotIn("chartNote", self.client.get("/api/web/settings").data["data"]["settings"])

    def test_skip_close_confirmation_is_a_boolean_account_preference(self):
        path = "/api/web/settings"
        self.assertNotIn("skipCloseConfirmation", self.client.get(path).data["data"]["settings"])
        for version, enabled in enumerate((True, False)):
            response = self.client.patch(path, {
                "patch": {"skipCloseConfirmation": enabled}, "baseVersion": version,
            }, format="json")
            self.assertEqual(response.status_code, 200)
            self.assertIs(self.client.get(path).data["data"]["settings"]["skipCloseConfirmation"], enabled)
        response = self.client.patch(path, {
            "patch": {"skipCloseConfirmation": "true"}, "baseVersion": 2,
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.client.force_authenticate(self.second)
        self.assertNotIn("skipCloseConfirmation", self.client.get(path).data["data"]["settings"])

    def test_second_signal_config_is_saved_and_merged_independently(self):
        first = {"intervals": ["1h"], "targetGroups": ["watchlist"]}
        second = {"intervals": ["4h", "15m"], "targetGroups": ["top20"]}
        response = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {"ema-pullback": first, "st-ema-wick-pullback": second}},
            "baseVersion": 0,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        saved = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {"st-ema-wick-pullback": {"targetGroups": []}}},
            "baseVersion": 1,
        }, format="json")
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": first,
            "st-ema-wick-pullback": {"intervals": ["15m", "4h"], "targetGroups": []},
        })
        self.client.force_authenticate(self.second)
        self.assertNotIn("signalConfigs", self.client.get("/api/web/settings").data["data"]["settings"])

    def test_macd_reversal_signal_config_is_supported(self):
        response = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {"st-macd-reversal": {"intervals": ["1h"], "targetGroups": ["watchlist"]}}},
            "baseVersion": 0,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["data"]["settings"]["signalConfigs"], {
            "st-macd-reversal": {"intervals": ["1h"], "targetGroups": ["watchlist"]},
        })

    def test_trade_review_upload_has_been_removed(self):
        self.assertEqual(self.client.post("/api/web/trade-review", {}).status_code, 404)

    def test_cross_inherits_previous_groups_and_locks_all_intervals(self):
        WebSettings.objects.create(user=self.first, settings={
            "signalConfigs": {FIRST_TOUCH_TYPE: {"intervals": ["15m"], "targetGroups": ["watchlist"]}},
        })
        legacy = self.client.get("/api/web/settings").data["data"]["settings"]["signalConfigs"][EMA_CROSS_TYPE]
        self.assertEqual(legacy, {"intervals": ["15m"], "targetGroups": ["watchlist"]})
        response = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {EMA_CROSS_TYPE: {"intervals": ["15m"], "targetGroups": []}}},
            "baseVersion": 0,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["data"]["settings"]["signalConfigs"], {
            EMA_CROSS_TYPE: {"intervals": ["15m"], "targetGroups": []},
        })
        multi = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {"st-macd-reversal": {"intervals": ["15m"], "targetGroups": ["watchlist"]}}},
            "baseVersion": 1,
        }, format="json")
        self.assertEqual(multi.status_code, 200)
        self.assertEqual(multi.data["data"]["settings"]["signalConfigs"]["st-macd-reversal"]["intervals"], ["15m"])
        rejected_5m = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {"st-macd-reversal": {"intervals": ["5m"], "targetGroups": ["watchlist"]}}},
            "baseVersion": 2,
        }, format="json")
        self.assertEqual(rejected_5m.status_code, 400)

    @override_settings(SIGNAL_MONITOR_KEY="test-monitor-key")
    def test_ema55_inherits_then_saves_independent_targets(self):
        publish_fixture_universe("BTCUSDT", "ETHUSDT")
        MarketWatchlist.objects.create(user=self.first, quote_asset="USDT", symbols=["ETHUSDT"])
        WebSettings.objects.create(user=self.first, settings={
            "signalConfigs": {EMA_CROSS_TYPE: {"intervals": ["15m"], "targetGroups": ["watchlist"]}},
        })
        def targets():
            return self.client.get("/api/web/signal-monitor/targets", HTTP_X_SIGNAL_MONITOR_KEY="test-monitor-key").json()["data"]
        self.assertEqual(targets()["ema55_symbols"], ["ETHUSDT"])
        self.assertEqual(targets()["daily_symbols"], ["ETHUSDT"])
        response = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {EMA55_TOUCH_TYPE: {"intervals": ["1h"], "targetGroups": []}}},
            "baseVersion": 0,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["data"]["settings"]["signalConfigs"][EMA55_TOUCH_TYPE],
                         {"intervals": ["1h"], "targetGroups": []})
        self.assertEqual(targets()["ema55_symbols"], [])
        self.assertEqual(targets()["daily_symbols"], ["ETHUSDT"])
        response = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {DAILY_TOUCH_TYPE: {"intervals": ["4h"], "targetGroups": []}}},
            "baseVersion": 1,
        }, format="json")
        self.assertEqual(response.data["data"]["settings"]["signalConfigs"][DAILY_TOUCH_TYPE],
                         {"intervals": ["4h"], "targetGroups": []})
        self.assertEqual(targets()["daily_symbols"], [])
        self.assertEqual(targets()["flip_symbols"], ["ETHUSDT"])
        response = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {ST_FLIP_TYPE: {"intervals": ["5m"], "targetGroups": []}}},
            "baseVersion": 2,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        stored = self.client.get("/api/web/settings").data["data"]["settings"]["signalConfigs"][ST_FLIP_TYPE]
        self.assertEqual(stored, {"intervals": ["5m"], "targetGroups": []})
        self.assertEqual(targets()["flip_symbols"], [])
        self.assertEqual(targets()["symbols"], ["ETHUSDT"])

    @override_settings(SIGNAL_MONITOR_KEY="test-monitor-key")
    def test_multiframe_config_locks_three_minutes_and_uses_independent_targets(self):
        signal_type = "st-15m-3m-reversal"
        publish_fixture_universe("BTCUSDT", "ETHUSDT")
        MarketWatchlist.objects.create(user=self.first, quote_asset="USDT", symbols=["ETHUSDT"])
        patch = {"intervals": ["15m"], "targetGroups": ["watchlist"]}
        response = self.client.patch("/api/web/settings", {
            "patch": {"signalConfigs": {signal_type: patch}},
            "baseVersion": 0,
        }, format="json")
        self.assertEqual(response.status_code, 200)
        targets = self.client.get("/api/web/signal-monitor/targets", HTTP_X_SIGNAL_MONITOR_KEY="test-monitor-key")
        self.assertEqual(targets.json()["data"], {"symbols": [], "align_symbols": [], "ema55_symbols": [], "daily_symbols": [], "flip_symbols": [], "flip_dual_symbols": [], "reversal_symbols": []})

    @override_settings(SIGNAL_MONITOR_KEY="test-monitor-key")
    def test_monitor_feed_uses_only_explicit_active_account_targets(self):
        path = "/api/web/signal-monitor/targets"
        self.assertEqual(self.client.get(path).status_code, 403)
        machine = {"HTTP_X_SIGNAL_MONITOR_KEY": "test-monitor-key"}
        publish_fixture_universe("BTCUSDT", "SOLUSDT", "ETHUSDT", "XRPUSDT")

        def select(user, groups, version):
            self.client.force_authenticate(user)
            response = self.client.patch("/api/web/settings", {
                "patch": {"signalConfigs": {EMA_CROSS_TYPE: {"targetGroups": groups}}},
                "baseVersion": version,
            }, format="json")
            self.assertEqual(response.status_code, 200)

        select(self.first, ["watchlist"], 0)
        MarketWatchlist.objects.create(user=self.first, quote_asset="USDT", symbols=["SOLUSDT", "XRPUSDT"])
        select(self.second, ["gainers"], 0)
        with patch("web.signal_monitor.service.tickers", return_value=[
            {"symbol": "BTCUSDT", "priceChangePercent24h": 2},
            {"symbol": "SOLUSDT", "priceChangePercent24h": 1},
            {"symbol": "ETHUSDT", "priceChangePercent24h": 0},
            {"symbol": "XRPUSDT", "priceChangePercent24h": -2},
        ]):
            self.assertEqual(self.client.get(path, **machine).json()["data"]["symbols"], ["BTCUSDT", "SOLUSDT", "XRPUSDT"])
            select(self.first, [], 1)
            self.assertEqual(self.client.get(path, **machine).json()["data"]["symbols"], ["BTCUSDT", "SOLUSDT"])
        self.second.is_active = False
        self.second.save(update_fields=["is_active"])
        self.assertEqual(self.client.get(path, **machine).json()["data"]["symbols"], [])

    def test_signal_watchlist_is_persisted_and_validated(self):
        saved = self.client.patch("/api/web/settings", {
            "patch": {"signalWatchlist": ["BTCUSDT|1h|ema-pullback|long|A|1700000000000", "ETHUSDT|15m|st-macd-reversal|short|B|1700000001000"]},
            "baseVersion": 0,
        }, format="json")
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.data["data"]["settings"]["signalWatchlist"], [
            "BTCUSDT|1h|ema-pullback|long|A|1700000000000",
            "ETHUSDT|15m|st-macd-reversal|short|B|1700000001000",
        ])
        replaced = self.client.patch("/api/web/settings", {
            "patch": {"signalWatchlist": ["BTCUSDT|1h|ema-pullback|long|A|1700000000000"]},
            "baseVersion": 1,
        }, format="json")
        self.assertEqual(replaced.status_code, 200)
        self.assertEqual(replaced.data["data"]["settings"]["signalWatchlist"], ["BTCUSDT|1h|ema-pullback|long|A|1700000000000"])
        invalid = self.client.patch("/api/web/settings", {"patch": {"signalWatchlist": "BTCUSDT"}, "baseVersion": 2}, format="json")
        self.assertEqual(invalid.status_code, 400)
        blank = self.client.patch("/api/web/settings", {"patch": {"signalWatchlist": ["  "]}, "baseVersion": 2}, format="json")
        self.assertEqual(blank.status_code, 400)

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

    def test_retired_engine_returns_to_market_without_blocking_settings(self):
        from web.validation import merge_settings

        self.assertEqual(merge_settings({"activeNav": "引擎"}, {"theme": "dark"}),
                         {"activeNav": "行情", "theme": "dark"})
        self.assertEqual(merge_settings({}, {"activeNav": "引擎"}), {"activeNav": "行情"})

    def test_all_web_navigation_pages_persist_and_allow_later_settings_updates(self):
        version = 0
        for page in ("行情", "美股", "信号", "历史", "账户", "记事"):
            with self.subTest(page=page):
                saved = self.client.patch("/api/web/settings", {
                    "patch": {"activeNav": page}, "baseVersion": version,
                }, format="json")
                self.assertEqual(saved.status_code, 200)
                version += 1
                self.assertEqual(saved.data["data"]["version"], version)
                self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"]["activeNav"], page)
                followup = self.client.patch("/api/web/settings", {
                    "patch": {"theme": "light"}, "baseVersion": version,
                }, format="json")
                self.assertEqual(followup.status_code, 200)
                version += 1
                self.assertEqual(followup.data["data"]["settings"]["activeNav"], page)
        for invalid_page in ("admin", "", None, 1):
            with self.subTest(invalid_page=invalid_page):
                rejected = self.client.patch("/api/web/settings", {
                    "patch": {"activeNav": invalid_page}, "baseVersion": version,
                }, format="json")
                self.assertEqual(rejected.status_code, 400)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["version"], version)

    def test_kdj_settings_and_other_indicator_changes_persist_together(self):
        indicators = {
            "ema": {"enabled": True, "periods": [21, 55, 144], "colors": ["#00A88F", "#3860F6", "#71269C"]},
            "supertrend": {"enabled": True, "period": 10, "multiplier": 6, "upColor": "#00A88F", "downColor": "#F63C55", "fillUpColor": "#00A88F", "fillDownColor": "#F63C55", "fillOpacity": 0.16},
            "boll": {"enabled": False, "period": 20, "multiplier": 2, "upColor": "#F0B90B", "midColor": "#00A88F", "lowColor": "#F63C55"},
            "macd": {"enabled": True, "fast": 12, "slow": 26, "signal": 9, "difColor": "#00A88F", "deaColor": "#71269C", "upColor": "#00A88F", "downColor": "#F63C55"},
            "stoch": {"enabled": True, "rsi": 14, "stoch": 14, "k": 3, "d": 3, "kColor": "#00A88F", "dColor": "#71269C"},
            "kdj": {"enabled": False, "period": 9, "k": 3, "d": 3, "kColor": "#00A88F", "dColor": "#3860F6", "jColor": "#71269C"},
        }
        saved = self.client.patch("/api/web/settings", {
            "patch": {"chart": {"interval": "15m", "indicators": indicators}}, "baseVersion": 0,
        }, format="json")
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"]["chart"]["indicators"], indicators)
        indicators["kdj"].update({"enabled": True, "period": 14, "jColor": "#123456"})
        changed = self.client.patch("/api/web/settings", {
            "patch": {"chart": {"indicators": indicators}}, "baseVersion": 1,
        }, format="json")
        self.assertEqual(changed.status_code, 200)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"]["chart"]["indicators"], indicators)

    def test_supertrend_profiles_are_saved_independently(self):
        chart = {"interval": "15m", "indicators": {
            "supertrend": {"enabled": False, "period": 21, "multiplier": 6.5, "upColor": "#00A88F"},
            "supertrend3": {"enabled": True, "period": 12, "multiplier": 3.25, "upColor": "#2266AA"},
        }}
        saved = self.client.patch("/api/web/settings", {"patch": {"chart": chart}, "baseVersion": 0}, format="json")
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"]["chart"], chart)
        rejected = self.client.patch("/api/web/settings", {
            "patch": {"chart": {"indicators": {"supertrend3": {"period": 3.5}}}}, "baseVersion": 1,
        }, format="json")
        self.assertEqual(rejected.status_code, 400)

    def test_kdj_rejects_invalid_period_color_and_unknown_fields(self):
        for fields in ({"period": 0}, {"jColor": "red"}, {"enabled": "false"}, {"unknown": True}):
            with self.subTest(fields=fields):
                rejected = self.client.patch("/api/web/settings", {
                    "patch": {"chart": {"indicators": {"kdj": fields}}}, "baseVersion": 0,
                }, format="json")
                self.assertEqual(rejected.status_code, 400)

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

    def test_daily_extreme_groups_are_persisted_by_settings_api(self):
        for version, group in enumerate(("nearHigh", "nearLow")):
            response = self.client.patch("/api/web/settings", {
                "patch": {"marketGroup": group}, "baseVersion": version,
            }, format="json")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"]["marketGroup"], group)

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

    def test_excluded_markets_are_validated_saved_and_isolated(self):
        path = "/api/web/settings"
        for value in (None, "BTCUSDT", ["btcusdt"], ["USDT"], ["ETHBTC"], [["BTCUSDT"]], ["BTCUSDT"] * 101):
            with self.subTest(value=value):
                self.assertEqual(self.client.patch(path, {
                    "patch": {"excludedSymbols": value}, "baseVersion": 0,
                }, format="json").status_code, 400)
        result = self.client.patch(path, {"patch": {
            "excludedSymbols": ["BTCUSDT", "币USDT", "BTCUSDT"],
        }, "baseVersion": 0}, format="json")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.client.get(path).data["data"]["settings"]["excludedSymbols"], ["BTCUSDT", "币USDT"])
        self.client.force_authenticate(self.second)
        self.assertNotIn("excludedSymbols", self.client.get(path).data["data"]["settings"])
        self.client.force_authenticate(self.first)
        cleared = self.client.patch(path, {"patch": {"excludedSymbols": []}, "baseVersion": 1}, format="json")
        self.assertEqual(cleared.data["data"]["settings"]["excludedSymbols"], [])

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
                "intervals": ["1d", "15m", "1h", "15m"],
                "targetGroups": ["losers", "watchlist", "top20", "losers"],
            }}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        expected = {"ema-pullback": {"intervals": ["15m", "1h", "1d"], "targetGroups": ["losers", "watchlist", "top20"]}}
        stored = self.client.get("/api/web/settings").data["data"]
        self.assertEqual(stored["settings"]["signalConfigs"], expected)
        self.assertEqual(stored["version"], 1)
        self.first.web_settings.refresh_from_db()
        self.assertEqual(self.first.web_settings.settings["signalConfigs"], expected)

    def test_signal_configuration_is_isolated_between_accounts(self):
        first_config = {"ema-pullback": {"intervals": ["4h"], "targetGroups": ["gainers", "watchlist"]}}
        saved = self.client.patch(
            "/api/web/settings", {"patch": {"signalConfigs": first_config}, "baseVersion": 0}, format="json",
        )
        self.assertEqual(saved.status_code, 200)
        self.client.force_authenticate(self.second)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"], {})
        second_config = {"ema-pullback": {"intervals": ["1d"], "targetGroups": ["losers"]}}
        second_saved = self.client.patch(
            "/api/web/settings", {"patch": {"signalConfigs": second_config}, "baseVersion": 0}, format="json",
        )
        self.assertEqual(second_saved.status_code, 200)
        self.client.force_authenticate(self.first)
        self.assertEqual(self.client.get("/api/web/settings").data["data"]["settings"]["signalConfigs"], first_config)

    def test_new_signal_configuration_defaults_only_missing_fields(self):
        first = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m"], "targetGroups": ["default"]},
        })
        self.client.force_authenticate(self.second)
        second = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["4h"]}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["4h"], "targetGroups": ["default"]},
        })

    def test_signal_configuration_rejects_invalid_types_ranges_and_fields(self):
        invalid_configs = [
            None, [], {"unknown-signal": {}}, {"ema-pullback": None},
            {"ema-pullback": {"unexpected": True}},
            *({"ema-pullback": {"intervals": intervals}} for intervals in (
                [], "15m", ["3m"], ["1H"], [True], [["15m"]],
                ["5m", "15m", "1h", "4h", "1d", "15m"],
            )),
            *({"ema-pullback": {"targetGroup": group}} for group in ("alts", "all", None, [])),
            *({"ema-pullback": {"targetGroups": groups}} for groups in (
                None, "watchlist", ["alts"], ["all"], [True], [["watchlist"]],
                ["watchlist", "top20", "gainers", "losers", *(f"custom:g{i}" for i in range(25))],
            )),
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
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["1h"], "targetGroups": ["top20", "gainers"]}}}, "baseVersion": 0},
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
            "ema-pullback": {"intervals": ["15m", "4h"], "targetGroups": ["top20", "gainers"]},
        })
        target_saved = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroups": []}}}, "baseVersion": 2},
            format="json",
        )
        self.assertEqual(target_saved.status_code, 200)
        self.assertEqual(target_saved.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m", "4h"], "targetGroups": []},
        })
        unrelated = self.client.patch(
            "/api/web/settings", {"patch": {"theme": "light"}, "baseVersion": 3}, format="json",
        )
        self.assertEqual(unrelated.status_code, 200)
        self.assertEqual(unrelated.data["data"]["settings"]["signalConfigs"], target_saved.data["data"]["settings"]["signalConfigs"])

    def test_signal_configuration_conflict_returns_current_fields_for_sparse_retry(self):
        initial = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["1h"], "targetGroups": ["watchlist"]}}}, "baseVersion": 0},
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
        target_patch = {"signalConfigs": {"ema-pullback": {"targetGroups": ["losers", "watchlist"]}}}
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
            "ema-pullback": {"intervals": ["4h", "1d"], "targetGroups": ["losers", "watchlist"]},
        })
        self.assertEqual(retried.data["data"]["version"], 3)

    def test_legacy_single_group_requests_remain_readable_without_selecting_new_groups(self):
        initial = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroup": "top20"}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(initial.status_code, 200)
        self.assertEqual(initial.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m"], "targetGroups": [], "targetGroup": "top20"},
        })
        updated = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroup": "gainers"}}}, "baseVersion": 1},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        stored = self.client.get("/api/web/settings").data["data"]["settings"]["signalConfigs"]["ema-pullback"]
        self.assertEqual(stored, {"intervals": ["15m"], "targetGroups": [], "targetGroup": "gainers"})

    def test_saved_legacy_single_group_is_preserved_without_becoming_a_new_selection(self):
        self.client.get("/api/web/settings")
        row = self.first.web_settings
        row.settings = {"signalConfigs": {"ema-pullback": {"intervals": ["4h"], "targetGroup": "top20"}}}
        row.save(update_fields=["settings"])
        legacy = self.client.get("/api/web/settings").data["data"]["settings"]["signalConfigs"]["ema-pullback"]
        self.assertEqual(legacy["targetGroup"], "top20")
        self.assertEqual(legacy.get("targetGroups", []), [])
        updated = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"intervals": ["1h"]}}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["1h"], "targetGroups": [], "targetGroup": "top20"},
        })
        selected = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroups": ["watchlist"]}}}, "baseVersion": 1},
            format="json",
        )
        self.assertEqual(selected.status_code, 200)
        self.assertEqual(selected.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["1h"], "targetGroups": ["watchlist"]},
        })

    def test_new_group_array_takes_priority_and_can_clear_legacy_selection(self):
        initial = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {
                "targetGroup": "retired-legacy-group", "targetGroups": ["losers"],
            }}}, "baseVersion": 0},
            format="json",
        )
        self.assertEqual(initial.status_code, 200)
        self.assertEqual(initial.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m"], "targetGroups": ["losers"]},
        })
        old_client = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroup": "watchlist"}}}, "baseVersion": 1},
            format="json",
        )
        self.assertEqual(old_client.status_code, 200)
        self.assertEqual(old_client.data["data"]["settings"]["signalConfigs"]["ema-pullback"]["targetGroups"], ["losers"])
        cleared = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroups": []}}}, "baseVersion": 2},
            format="json",
        )
        self.assertEqual(cleared.status_code, 200)
        self.assertEqual(cleared.data["data"]["settings"]["signalConfigs"], {
            "ema-pullback": {"intervals": ["15m"], "targetGroups": []},
        })

    def test_signal_symbol_groups_default_and_custom_lifecycle(self):
        saved_groups = self.client.patch(
            "/api/web/settings",
            {
                "patch": {
                    "signalSymbolGroups": [
                        {"id": "default", "name": "任何自定义名称都会归一", "symbols": ["BTCUSDT", "ETHUSDT", "BTCUSDT"]},
                        {"id": "custom:majors", "name": " 主流币 ", "symbols": ["SOLUSDT"]},
                    ]
                },
                "baseVersion": 0,
            },
            format="json",
        )
        self.assertEqual(saved_groups.status_code, 200, saved_groups.data)
        self.assertEqual(
            saved_groups.data["data"]["settings"]["signalSymbolGroups"],
            [
                {"id": "default", "name": "默认分组", "symbols": ["BTCUSDT", "ETHUSDT"]},
                {"id": "custom:majors", "name": "主流币", "symbols": ["SOLUSDT"]},
            ],
        )

        # Select default + custom group + market group; unchecking default later stays empty
        selected = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroups": ["default", "custom:majors", "top20"]}}}, "baseVersion": 1},
            format="json",
        )
        self.assertEqual(selected.status_code, 200, selected.data)

        # Unknown custom group is rejected
        unknown_group = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroups": ["custom:missing"]}}}, "baseVersion": 2},
            format="json",
        )
        self.assertEqual(unknown_group.status_code, 400)

        # Deleting custom group automatically cleans dangling selection in signalConfigs
        deleted = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalSymbolGroups": [{"id": "default", "name": "默认分组", "symbols": ["BTCUSDT"]}]}, "baseVersion": 2},
            format="json",
        )
        self.assertEqual(deleted.status_code, 200, deleted.data)
        self.assertEqual(
            deleted.data["data"]["settings"]["signalConfigs"]["ema-pullback"]["targetGroups"],
            ["default", "top20"],
        )

        # Explicitly unchecking default leaves empty targetGroups
        unchecked = self.client.patch(
            "/api/web/settings",
            {"patch": {"signalConfigs": {"ema-pullback": {"targetGroups": []}}}, "baseVersion": 3},
            format="json",
        )
        self.assertEqual(unchecked.status_code, 200)
        self.assertEqual(unchecked.data["data"]["settings"]["signalConfigs"]["ema-pullback"]["targetGroups"], [])

    @patch("positions.profit_alerts.send_echobell")
    def test_echobell_test_notification_and_rate_limit(self, send_echo):
        from django.core.cache import cache

        cache.clear()
        url = "https://hook.echobell.one/t/test_channel_01"
        bad = self.client.post(
            "/api/web/signal-notifications/echobell-test",
            {"channel": "message", "url": "https://evil.example/t/abc"},
            format="json",
        )
        self.assertEqual(bad.status_code, 400)
        send_echo.assert_not_called()

        first = self.client.post(
            "/api/web/signal-notifications/echobell-test",
            {"channel": "message", "url": url},
            format="json",
        )
        self.assertEqual(first.status_code, 200, first.data)
        send_echo.assert_called_once()
        self.assertEqual(send_echo.call_args.kwargs["channel_url"], url)
        self.assertTrue(send_echo.call_args.args[0]["test"])

        # Immediate repeat on same channel is rate-limited for 10 seconds
        repeat = self.client.post(
            "/api/web/signal-notifications/echobell-test",
            {"channel": "message", "url": url},
            format="json",
        )
        self.assertEqual(repeat.status_code, 429)

        # Separate channel ("call") is independent
        call_resp = self.client.post(
            "/api/web/signal-notifications/echobell-test",
            {"channel": "call", "url": url},
            format="json",
        )
        self.assertEqual(call_resp.status_code, 200)
        self.assertEqual(send_echo.call_count, 2)

    def test_ws_ticket_issue_and_single_use_auth(self):
        from django.core.cache import cache
        from market_stream.websocket import authenticate

        cache.clear()
        # Query-string ticket flow (immune to Sec-WebSocket-Protocol stripping)
        resp = self.client.post("/api/web/ws-ticket", {}, format="json")
        self.assertEqual(resp.status_code, 200)
        ticket = resp.data["data"]["ticket"]
        self.assertGreaterEqual(len(ticket), 16)
        self.assertGreater(resp.data["data"]["expiresIn"], 0)

        user_id, expires = authenticate({}, query_string=f"ticket={ticket}".encode("ascii"))
        self.assertEqual(user_id, str(self.first.pk))
        self.assertGreater(expires, 0)
        # Single-use: replaying the same ticket must fail
        with self.assertRaises(ValueError):
            authenticate({}, query_string=f"ticket={ticket}".encode("ascii"))

        # Subprotocol ticket.<id> flow also works and is single-use
        resp2 = self.client.post("/api/web/ws-ticket", {}, format="json")
        self.assertEqual(resp2.status_code, 200)
        ticket2 = resp2.data["data"]["ticket"]
        user_id2, _ = authenticate({b"sec-websocket-protocol": f"ticket.{ticket2}".encode("ascii")})
        self.assertEqual(user_id2, str(self.first.pk))
        with self.assertRaises(ValueError):
            authenticate({b"sec-websocket-protocol": f"ticket.{ticket2}".encode("ascii")})


class ExternalSignalWebhookTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    @override_settings(
        EXTERNAL_SIGNAL_WEBHOOK_TOKEN="secret_ext_tok_01",
        EXTERNAL_SIGNAL_ECHOBELL_URL="https://hook.echobell.one/t/test_ext_channel",
        EXTERNAL_SIGNAL_SYNC_DISPATCH=True,
    )
    @patch("web.external_signals.send_echobell")
    def test_persists_then_dispatches_structured_echobell_and_deduplicates(self, mock_send):
        from web.models import ExternalSignalEvent

        # Invalid token rejected
        denied = self.client.post("/api/web/external-signals/wrong_token", {"symbol": "BTCUSDT"}, format="json")
        self.assertEqual(denied.status_code, 403)
        self.assertEqual(ExternalSignalEvent.objects.count(), 0)
        mock_send.assert_not_called()

        # GET readiness check with valid path token
        ping = self.client.get("/api/web/external-signals/secret_ext_tok_01")
        self.assertEqual(ping.status_code, 200)
        self.assertTrue(ping.data["data"]["ready"])

        # Structured JSON signal -> stored to DB first -> structured breakdown sent to Echobell
        payload = {
            "event_id": "ext-evt-1001",
            "source": "quant-bot",
            "symbol": "btcusdt",
            "direction": "long",
            "interval": "15m",
            "price": 98500.5,
            "stop_loss": 97800,
            "take_profit": 100200,
            "message": "突破回踩确认",
            "score": 92,
        }
        with self.captureOnCommitCallbacks(execute=True):
            resp = self.client.post(
                "/api/web/external-signals/secret_ext_tok_01",
                payload,
                format="json",
            )
        self.assertEqual(resp.status_code, 200, resp.data)
        self.assertFalse(resp.data["data"]["duplicate"])
        event_id = resp.data["data"]["id"]

        row = ExternalSignalEvent.objects.get(pk=event_id)
        self.assertEqual(row.symbol, "BTCUSDT")
        self.assertEqual(row.direction, "做多")
        self.assertEqual(row.interval, "15m")
        self.assertEqual(row.price, "98500.5")
        self.assertEqual(row.delivery_status, "sent")
        self.assertIsNotNone(row.delivered_at)

        mock_send.assert_called_once()
        sent_payload = mock_send.call_args.args[0]
        self.assertEqual(mock_send.call_args.kwargs["channel_url"], "https://hook.echobell.one/t/test_ext_channel")
        self.assertIn("BTCUSDT 做多 (15m)", sent_payload["title"])
        self.assertIn("来源：quant-bot", sent_payload["body"])
        self.assertIn("止损：97800", sent_payload["body"])
        self.assertIn("score：92", sent_payload["body"])
        self.assertIn(f"记录ID：#{event_id}", sent_payload["body"])

        # Duplicate event_id must NOT re-send Echobell
        with self.captureOnCommitCallbacks(execute=True):
            dup = self.client.post(
                "/api/web/external-signals/secret_ext_tok_01",
                payload,
                format="json",
            )
        self.assertEqual(dup.status_code, 200)
        self.assertTrue(dup.data["data"]["duplicate"])
        self.assertEqual(dup.data["data"]["id"], event_id)
        self.assertEqual(mock_send.call_count, 1)

    @override_settings(
        EXTERNAL_SIGNAL_WEBHOOK_TOKEN="secret_ext_tok_01",
        EXTERNAL_SIGNAL_ECHOBELL_URL="https://hook.echobell.one/t/test_ext_channel",
        EXTERNAL_SIGNAL_SYNC_DISPATCH=True,
    )
    @patch("web.external_signals.send_echobell", side_effect=RuntimeError("network down"))
    def test_plain_text_and_delivery_failure_still_persists_db_record(self, _mock_send):
        from web.models import ExternalSignalEvent

        with self.captureOnCommitCallbacks(execute=True):
            resp = self.client.post(
                "/api/web/external-signals/ingest",
                data="ETHUSDT 1h 金叉告警",
                content_type="text/plain; charset=utf-8",
                HTTP_X_WEBHOOK_TOKEN="secret_ext_tok_01",
            )
        self.assertEqual(resp.status_code, 200)
        row = ExternalSignalEvent.objects.get(pk=resp.data["data"]["id"])
        self.assertEqual(row.raw_body, "ETHUSDT 1h 金叉告警")
        self.assertEqual(row.delivery_status, "failed")
        self.assertEqual(row.delivery_error, "RuntimeError")

        # Unauthenticated request is rejected
        self.client.force_authenticate(None)
        unauth = self.client.post("/api/web/ws-ticket", {}, format="json")
        self.assertEqual(unauth.status_code, 401)
