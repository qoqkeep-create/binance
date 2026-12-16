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
from signal_engine.constants import DAILY_TOUCH_TYPE, EMA55_TOUCH_TYPE, EMA_CROSS_TYPE, FIRST_TOUCH_TYPE, NOTIFICATION_WINDOW_MS, REVERSAL_TYPE, ST_FLIP_TYPE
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

    def signal(self, interval, *, delta=0, **overrides):
        return {"symbol": "BTCUSDT", "interval": interval,
                "signal_type": REVERSAL_TYPE if interval == "3m" else EMA_CROSS_TYPE,
                "direction": "long", "trigger_time": self.stamp + delta, "price": 100.0,
                "rule_version": "2" if interval == "3m" else "1", **overrides}

    def sync(self, rows):
        with patch("mobile.signal_notifications.requests.get") as get, patch(
            "mobile.signal_notifications.timezone.now", return_value=self.now
        ):
            get.return_value.status_code = 200
            get.return_value.json.return_value = {"code": 200, "data": {"items": rows}}
            sync_signal_notifications()
            self.assertFalse(get.call_args.kwargs["allow_redirects"])

    def test_daily_touch_ignores_intraday_and_deduplicates_apns_and_echo(self):
        self.sync([self.signal("4h", signal_type=DAILY_TOUCH_TYPE)])
        self.assertFalse(NotificationDelivery.objects.exists())
        for _ in range(2):
            self.sync([self.signal("1d", signal_type=DAILY_TOUCH_TYPE)])
        self.assertEqual(NotificationDelivery.objects.count(), 2)

    def test_purple_signal_reports_only_eligible_line_on_both_channels(self):
        hit = self.signal("4h", signal_type=EMA55_TOUCH_TYPE, rule_version="3", touch_levels=[144], level=144)
        self.sync([hit])
        self.sync([hit])
        deliveries = NotificationDelivery.objects.select_related("event")
        self.assertEqual(deliveries.count(), 2)
        for delivery in deliveries:
            payload = delivery.event.payload
            alert = payload["webhook"] if delivery.target == MARKET_SIGNAL_ECHO_TARGET else payload["aps"]["alert"]
            self.assertIn("EMA144 触线", alert["body"])
            self.assertNotIn("EMA55", alert["body"])

    def test_st6_only_queues_short_periods_once_for_subscribers(self):
        rows = [self.signal(interval, signal_type=ST_FLIP_TYPE, rule_version="1") for interval in ("3m", "5m", "15m")]
        self.sync(rows)
        self.sync(rows)
        self.assertCountEqual(NotificationDelivery.objects.values_list("device__user_id", flat=True),
                              [self.owner.pk, self.owner.pk])
        self.assertFalse(NotificationDelivery.objects.filter(target=MARKET_SIGNAL_ECHO_TARGET).exists())

    def test_same_candle_different_rules_keep_independent_receipts(self):
        signals = [self.signal("15m", signal_type=kind, rule_version="1")
                   for kind in (EMA_CROSS_TYPE, EMA55_TOUCH_TYPE)]
        self.sync(signals)
        self.sync(signals)
        self.assertEqual(NotificationDelivery.objects.count(), 2)

    @patch("positions.profit_alerts.send_echobell")
    @patch("mobile.push.send_apns")
    def test_live_scope_freshness_and_version_independent_deduplication(self, apns, echo):
        rows = [self.signal("3m"), self.signal("5m"), self.signal("15m"), self.signal("4h"),
                self.signal("1d", delta=-NOTIFICATION_WINDOW_MS),
                self.signal("15m", delta=-NOTIFICATION_WINDOW_MS - 1), self.signal("15m", delta=1),
                self.signal("1h", signal_type=FIRST_TOUCH_TYPE), self.signal("1h", symbol="foreign contract")]
        self.sync(rows)
        self.sync([{**row, "rule_version": "3"} for row in rows])
        self.assertEqual(NotificationDelivery.objects.count(), 5)
        self.assertEqual(set(NotificationDelivery.objects.exclude(target=MARKET_SIGNAL_ECHO_TARGET)
                             .values_list("device__user_id", flat=True)), {self.owner.pk})
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 5)
            self.assertEqual(dispatch_notifications(), 0)
        self.assertEqual({call.args[1]["interval"] for call in apns.call_args_list}, {"15m", "4h", "1d"})
        self.assertEqual({call.args[1]["strategyName"] for call in apns.call_args_list}, {"EMA 双线穿越"})
        self.assertEqual({call.args[0]["interval"] for call in echo.call_args_list}, {"4h", "1d"})
        self.assertTrue(all(call.kwargs["channel_url"] == ECHO_URL for call in echo.call_args_list))

    @patch("positions.profit_alerts.send_echobell")
    @patch("mobile.push.send_apns")
    def test_delivery_expires_by_trigger_time_even_if_outbox_is_new(self, apns, echo):
        self.sync([self.signal("4h", delta=-NOTIFICATION_WINDOW_MS + 1)])
        with patch("mobile.push.timezone.now", return_value=self.now + timedelta(milliseconds=2)):
            self.assertEqual(dispatch_notifications(), 0)
        apns.assert_not_called()
        echo.assert_not_called()
        self.assertEqual(NotificationDelivery.objects.filter(status="cancelled", attempts=0).count(), 2)

    @patch("mobile.push.send_apns")
    def test_excluded_symbol_is_removed_from_scope_and_pending_apns_for_that_account(self, apns):
        MarketWatchlist.objects.filter(user=self.other).update(symbols=["BTCUSDT", "ETHUSDT"])
        self.sync([self.signal("1h")])
        config = WebSettings.objects.get(user=self.owner)
        config.settings["excludedSymbols"] = ["BTCUSDT"]
        config.save(update_fields=["settings"])
        self.assertEqual(selected_symbols_by_user(EMA_CROSS_TYPE)[1], {
            self.owner.pk: set(), self.other.pk: {"BTCUSDT", "ETHUSDT"},
        })
        self.sync([self.signal("15m")])
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 2)
        self.assertEqual({call.args[0].user_id for call in apns.call_args_list}, {self.other.pk})
        deliveries = NotificationDelivery.objects.filter(user_id_snapshot=self.owner.pk)
        self.assertEqual(list(deliveries.values_list("status", "attempts")), [("cancelled", 0)])

    @patch("mobile.push.Path")
    @patch("mobile.push._provider_token", return_value="provider-fixture")
    @patch("httpx.Client")
    def test_apns_provider_expires_at_the_signal_deadline(self, client, token, path):
        self.sync([self.signal("15m", delta=-5000)])
        item = NotificationDelivery.objects.get()
        http = client.return_value.__enter__.return_value
        http.post.return_value.status_code = 200
        send_apns(item.device, item.event.payload, item.event.event_key)
        headers = http.post.call_args.kwargs["headers"]
        self.assertEqual(headers["apns-expiration"], str((self.stamp - 5000 + NOTIFICATION_WINDOW_MS) // 1000))
        self.assertEqual(headers["apns-collapse-id"], item.event.payload["id"])

    @patch("positions.profit_alerts.send_echobell", side_effect=TimeoutError("masked"))
    @patch("mobile.push.send_apns")
    def test_ambiguous_echo_receipt_is_not_retried(self, apns, echo):
        self.sync([self.signal("4h")])
        with patch("mobile.push.timezone.now", return_value=self.now):
            self.assertEqual(dispatch_notifications(), 1)
            self.assertEqual(dispatch_notifications(), 0)
        echo.assert_called_once()
        self.assertEqual(NotificationDelivery.objects.get(target=MARKET_SIGNAL_ECHO_TARGET).status, "unknown")
