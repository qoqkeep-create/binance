from unittest.mock import patch

from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings

from market_stream.models import MarketCandle
from market_stream.test_fixtures import publish_fixture_universe
from signal_engine import history_jobs, patterns
from signal_engine.constants import DAILY_TOUCH_TYPE
from signal_engine.daily_touch import DailyTouchDetector
from signal_engine.indicators import Candle
from signal_engine.models import PatternHistorySeries, PatternScanState, PatternSignal
from signal_engine.scan import LiveScanner

DAY = 86_400_000


def daily(index, sign=1):
    price = 300 + index * sign
    return Candle(index * DAY, price + sign, price + 1, price - 1, price, (index + 1) * DAY - 1)


class DailyTouchTests(SimpleTestCase):
    def test_both_lines_required_including_exact_wick_contacts(self):
        bar = Candle(0, 106, 110, 90, 105, DAY - 1)
        detector = DailyTouchDetector("BTCUSDT", "1d")
        for mid, slow in [(90, 110), (110, 90), (100, 100)]:
            for delta, side in [(-1, "short"), (1, "long")]:
                self.assertEqual(detector.evaluate(bar, slow + delta, mid, slow)["direction"], side)
            self.assertIsNone(detector.evaluate(bar, slow, mid, slow))
        for mid, slow in [(89, 110), (110, 89), (111, 90), (90, 111)]:
            self.assertIsNone(detector.evaluate(bar, 95, mid, slow))
        self.assertIsNone(DailyTouchDetector("BTCUSDT", "4h").evaluate(bar, 95, 90, 110))

    def test_closed_bar_only_restart_and_deduplication(self):
        for sign, side in [(1, "long"), (-1, "short")]:
            detector = DailyTouchDetector("BTCUSDT", "1d")
            for i in range(143):
                self.assertIsNone(detector.feed(daily(i, sign), now_ms=144 * DAY))
            detector = DailyTouchDetector.from_state(detector.to_state())
            bar = Candle(143 * DAY, 301, 500, 100, 300, 144 * DAY - 1)
            self.assertIsNone(detector.feed(bar, now_ms=bar.close_time))
            hit = detector.feed(bar, now_ms=144 * DAY)
            self.assertEqual((hit["direction"], hit["signal_type"], hit["interval"]), (side, DAILY_TOUCH_TYPE, "1d"))
            self.assertIsNone(detector.feed(bar, now_ms=144 * DAY))


@override_settings(SIGNAL_MODULE_ONLY=True, ROOT_URLCONF="riskon.urls_signal", SIGNAL_MONITOR_SOURCE_URL="")
class DailyTouchPipelineTests(TestCase):
    def setUp(self):
        cache.clear()
        publish_fixture_universe("BTCUSDT")
        rows = [daily(i) for i in range(150)] + [Candle(150 * DAY, 450, 451, 350, 449, 151 * DAY - 1)]
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval="1d", open_time=c.open_time, close_time=c.close_time,
                         open_price=c.open, high_price=c.high, low_price=c.low, close_price=c.close,
                         volume=1, quote_volume=1) for c in rows])

    def test_live_and_notification_candidates_ignore_intraday_hints(self):
        patterns.start_monitoring(150 * DAY, signal_type=DAILY_TOUCH_TYPE)
        worker = LiveScanner(DAILY_TOUCH_TYPE)
        with patch("signal_engine.scan.time.time", return_value=151 * DAY / 1000):
            worker.process([("BTCUSDT", "15m"), ("BTCUSDT", "1d")])
            self.assertEqual(list(PatternScanState.objects.values_list("interval", flat=True)), ["1d"])
            self.assertEqual(PatternSignal.objects.count(), 1)
            self.assertEqual(self.client.get("/v1/signal/list", {"interval": "1d"}).json()["data"]["items"],
                             self.client.get("/v1/signal/notifications").json()["data"]["items"])
            self.assertEqual(self.client.get("/v1/signal/notifications").json()["data"]["items"][0]["direction"], "long")

    def test_archive_and_verification_are_daily_only(self):
        patterns.start_monitoring(151 * DAY, signal_type=DAILY_TOUCH_TYPE)
        with patch("signal_engine.history_jobs.time.time", return_value=151 * DAY / 1000), \
                patch.object(history_jobs, "PAGE_SPACING_MS", 0):
            for _ in range(5):
                if not history_jobs.run_history_step(signal_type=DAILY_TOUCH_TYPE):
                    break
            self.assertEqual(list(PatternHistorySeries.objects.values_list("interval", flat=True)), ["1d"])
            args = dict(symbol="BTCUSDT", interval="1d", signal_type=DAILY_TOUCH_TYPE)
            archive = self.client.get("/v1/signal/archive", args).json()["data"]
            self.assertEqual(len(archive["items"]), 1)
            self.assertEqual(archive["items"], self.client.get("/v1/signal/history", args).json()["data"]["items"])
            self.assertFalse(self.client.get("/v1/signal/notifications").json()["data"]["items"])
            for route in ("history", "archive", "list"):
                self.assertEqual(self.client.get(f"/v1/signal/{route}", {**args, "interval": "4h"}).status_code, 400)
