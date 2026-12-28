import uuid
from datetime import timedelta
from unittest.mock import patch

from django.test import TestCase, override_settings
from django.utils import timezone

from market_stream.models import MarketWatchlist
from market_stream.test_fixtures import publish_fixture_universe
from mobile.models import NotificationDelivery, PushDevice
from mobile.push import MARKET_SIGNAL_ECHO_TARGET, dispatch_notifications, send_apns
from mobile.signal_notifications import sync_signal_notifications
from signal_engine.constants import ALIGN_MOMENTUM_TYPE, DAILY_TOUCH_TYPE, EMA55_TOUCH_TYPE, EMA_CROSS_TYPE, FIRST_TOUCH_TYPE, NOTIFICATION_WINDOW_MS, REVERSAL_TYPE, ST_FLIP_TYPE
from users.models import User
from web.models import WebSettings
from web.signal_monitor import selected_symbols_by_user

ECHO_URL = "https://hook.echobell.one/t/test-only"


@override_settings(APNS_ENABLED=True, SIGNAL_NOTIFICATION_SOURCE_URL="https://signals.example.invalid/v1/signal/notifications",
                   SIGNAL_NOTIFICATION_ECHOBELL_URL=ECHO_URL)
class MarketSignalNotificationTests(TestCase):
    def setUp(self):
        self.now = timezone.now().replace(microsecond=0)
        self.stamp = int(self.now.timestamp() * 1000)
        self.owner = User.objects.create(email="owner@example.invalid")
        self.other = User.objects.create(email="other@example.invalid")
        for user, token, symbol in ((self.owner, "b", "BTCUSDT"), (self.other, "c", "ETHUSDT")):
            PushDevice.objects.create(user=user, installation_id=uuid.uuid4(), token=token * 64,
                environment="production", bundle_id="com.waibao2025.trade.integrated")
            MarketWatchlist.objects.create(user=user, quote_asset="USDT", symbols=[symbol])
            WebSettings.objects.create(user=user, settings={"signalConfigs": {
                kind: {"targetGroups": ["watchlist"]} for kind in (FIRST_TOUCH_TYPE, REVERSAL_TYPE)
            }})
        publish_fixture_universe("BTCUSDT", "ETHUSDT")
        source = patch("web.signal_monitor.service.symbols", return_value=["BTCUSDT", "ETHUSDT"])
        source.start()
        self.addCleanup(source.stop)

    def signal(self, interval="1h", *, delta=0, **overrides):
        return {"symbol": "BTCUSDT", "interval": interval,
                "signal_type": ALIGN_MOMENTUM_TYPE,
                "direction": "long", "trigger_time": self.stamp + delta, "price": 100.0,
                "rule_version": "1", **overrides}

    def sync(self, rows):
        with patch("mobile.signal_notifications.requests.get") as get, patch(
            "mobile.signal_notifications.timezone.now", return_value=self.now
        ):
            get.return_value.status_code = 200
            get.return_value.json.return_value = {"code": 200, "data": {"items": rows}}
            sync_signal_notifications()
            self.assertFalse(get.call_args.kwargs["allow_redirects"])

    def test_retired_rules_and_non_hourly_periods_are_ignored(self):
        rows = [
            self.signal("15m"),
            self.signal("4h"),
            self.signal("1d"),
            self.signal("1h", signal_type=EMA_CROSS_TYPE),
            self.signal("1h", signal_type=EMA55_TOUCH_TYPE, rule_version="3"),
            self.signal("1d", signal_type=DAILY_TOUCH_TYPE),
            self.signal("3m", signal_type=ST_FLIP_TYPE),
        ]
        self.sync(rows)
        self.assertFalse(NotificationDelivery.objects.exists())

    @patch("positions.profit_alerts.send_echobell")
    @patch("mobile.push.send_apns")
    def test_live_scope_freshness_and_version_independent_deduplication(self, apns, echo):
        rows = [self.signal("3m"), self.signal("5m"), self.signal("15m"), self.signal("4h"), self.signal("1d"),
                self.signal("1h", delta=-NOTIFICATION_WINDOW_MS),
                self.signal("1h", delta=-NOTIFICATION_WINDOW_MS - 1), self.signal("1h", delta=1),
                self.signal("1h", signal_type=FIRST_TOUCH_TYPE), self.signal("1h", symbol="foreign contract")]
        self.sync(rows)
        self.sync([{**row, "rule_version": "2"} for row in rows])
        self.assertEqual(NotificationDelivery.objects.count(), 1)
        self.assertEqual(set(NotificationDelivery.objects.exclude(target=MARKET_SIGNAL_ECHO_TARGET)
                             .values_list("device__user_id", flat=True)), {self.owner.pk})
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 1)
            self.assertEqual(dispatch_notifications(), 0)
        self.assertEqual({call.args[1]["interval"] for call in apns.call_args_list}, {"1h"})
        self.assertEqual({call.args[1]["strategyName"] for call in apns.call_args_list}, {"EMA 排列回调"})
        echo.assert_not_called()

    @patch("positions.profit_alerts.send_echobell")
    @patch("mobile.push.send_apns")
    def test_delivery_expires_by_trigger_time_even_if_outbox_is_new(self, apns, echo):
        self.sync([self.signal("1h", delta=-NOTIFICATION_WINDOW_MS + 1)])
        with patch("mobile.push.timezone.now", return_value=self.now + timedelta(milliseconds=2)):
            self.assertEqual(dispatch_notifications(), 0)
        apns.assert_not_called()
        echo.assert_not_called()
        self.assertEqual(NotificationDelivery.objects.filter(status="cancelled", attempts=0).count(), 1)

    @patch("mobile.push.send_apns")
    def test_excluded_symbol_is_removed_from_scope_and_pending_apns_for_that_account(self, apns):
        MarketWatchlist.objects.filter(user=self.other).update(symbols=["BTCUSDT", "ETHUSDT"])
        self.sync([self.signal("1h")])
        config = WebSettings.objects.get(user=self.owner)
        config.settings["excludedSymbols"] = ["BTCUSDT"]
        config.save(update_fields=["settings"])
        self.assertEqual(selected_symbols_by_user(ALIGN_MOMENTUM_TYPE)[1], {
            self.owner.pk: set(), self.other.pk: {"BTCUSDT", "ETHUSDT"},
        })
        self.sync([self.signal("1h", delta=-1000)])
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 2)
        self.assertEqual({call.args[0].user_id for call in apns.call_args_list}, {self.other.pk})
        deliveries = NotificationDelivery.objects.filter(user_id_snapshot=self.owner.pk)
        self.assertEqual(list(deliveries.values_list("status", "attempts")), [("cancelled", 0)])

    @patch("mobile.push.Path")
    @patch("mobile.push._provider_token", return_value="provider-fixture")
    @patch("httpx.Client")
    def test_apns_provider_expires_at_the_signal_deadline(self, client, token, path):
        self.sync([self.signal("1h", delta=-5000)])
        item = NotificationDelivery.objects.get()
        http = client.return_value.__enter__.return_value
        http.post.return_value.status_code = 200
        send_apns(item.device, item.event.payload, item.event.event_key)
        headers = http.post.call_args.kwargs["headers"]
        self.assertEqual(headers["apns-expiration"], str((self.stamp - 5000 + NOTIFICATION_WINDOW_MS) // 1000))
        self.assertEqual(headers["apns-collapse-id"], item.event.payload["id"])

    @patch("positions.profit_alerts.send_echobell")
    @patch("mobile.push.send_apns")
    def test_per_user_notification_channels_and_echobell_switches(self, apns, echo):
        msg_url = "https://hook.echobell.one/t/user-msg-channel"
        call_url = "https://hook.echobell.one/t/user-call-channel"
        owner_settings = WebSettings.objects.get(user=self.owner)
        owner_settings.settings["signalConfigs"][ALIGN_MOMENTUM_TYPE] = {
            "targetGroups": ["watchlist"],
            "notifications": {
                "app": False,
                "web": True,
                "echobellMessageEnabled": True,
                "echobellMessageUrl": msg_url,
                "echobellCallEnabled": False,
                "echobellCallUrl": call_url,
            },
        }
        owner_settings.save(update_fields=["settings"])
        self.sync([self.signal("1h")])
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 1)
        apns.assert_not_called()
        echo.assert_called_once()
        self.assertEqual(echo.call_args.kwargs["channel_url"], msg_url)
        self.assertEqual(echo.call_args.args[0]["channel"], "message")

        # Enable call switch as well -> new signal triggers both message and call
        owner_settings.settings["signalConfigs"][ALIGN_MOMENTUM_TYPE]["notifications"]["echobellCallEnabled"] = True
        owner_settings.save(update_fields=["settings"])
        echo.reset_mock()
        self.sync([self.signal("1h", delta=-1000)])
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 2)
        urls = {call.kwargs["channel_url"] for call in echo.call_args_list}
        self.assertEqual(urls, {msg_url, call_url})

    @patch("positions.profit_alerts.send_echobell")
    @patch("mobile.push.send_apns")
    def test_unconfigured_echobell_never_falls_back_to_global_and_signal_types_are_isolated(self, apns, echo):
        st6_url = "https://hook.echobell.one/t/st6-only-channel"
        owner_settings = WebSettings.objects.get(user=self.owner)
        owner_settings.settings["signalConfigs"] = {
            ALIGN_MOMENTUM_TYPE: {
                "targetGroups": ["watchlist"],
                "notifications": {
                    "app": True,
                    "web": True,
                    "echobellMessageEnabled": False,
                    "echobellMessageUrl": "",
                    "echobellCallEnabled": False,
                    "echobellCallUrl": "",
                },
            },
            "st6-flip-ema55-144": {
                "targetGroups": ["watchlist"],
                "notifications": {
                    "app": False,
                    "web": False,
                    "echobellMessageEnabled": True,
                    "echobellMessageUrl": st6_url,
                    "echobellCallEnabled": False,
                    "echobellCallUrl": "",
                },
            },
        }
        owner_settings.save(update_fields=["settings"])
        # Even for 4h/1d intervals with global SIGNAL_NOTIFICATION_ECHOBELL_URL set,
        # no global fallback EchoBell is sent; only the per-signal configured channel fires.
        self.sync([
            self.signal("1h", signal_type=ALIGN_MOMENTUM_TYPE),
            self.signal("4h", signal_type="st6-flip-ema55-144"),
            self.signal("1d", signal_type="st6-flip-ema55-144"),
        ])
        self.assertFalse(NotificationDelivery.objects.filter(target=MARKET_SIGNAL_ECHO_TARGET).exists())
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 3)
        # 1H align-momentum: APNs only (app=True, no EchoBell)
        self.assertEqual(apns.call_count, 1)
        self.assertEqual(apns.call_args.args[1]["strategyName"], "EMA 排列回调")
        # ST6 4h & 1d: EchoBell only via st6_url (app=False, message=True)
        self.assertEqual(echo.call_count, 2)
        self.assertEqual({c.kwargs["channel_url"] for c in echo.call_args_list}, {st6_url})
        self.assertEqual({c.args[0]["strategy"] for c in echo.call_args_list}, {"ST6 翻转双触"})
