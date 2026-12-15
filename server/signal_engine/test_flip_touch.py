from unittest.mock import patch

from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings

from market_stream.models import MarketCandle
from market_stream.test_fixtures import publish_fixture_universe
from signal_engine import history_jobs, patterns
from signal_engine.constants import RULES_BY_INTERVAL, ST_FLIP_INTERVALS, ST_FLIP_TYPE
from signal_engine.ema import INTERVAL_MS
from signal_engine.flip_touch import FlipTouchDetector
from signal_engine.indicators import Candle
from signal_engine.models import PatternHistorySeries, PatternScanState, PatternSignal
from signal_engine.scan import LiveScanner


def candles(interval):
    width = INTERVAL_MS[interval]
    prices = [(100, 101, 99, 100)] * 160 + [
        (100, 101, 69, 70), (70, 71, 69, 70), (70, 100, 69, 70), (70, 100, 69, 70),
        (70, 131, 69, 130), (130, 131, 90, 130), (130, 131, 90, 130),
    ]
    return [Candle(i * width, *bar, (i + 1) * width - 1) for i, bar in enumerate(prices)]


class FlipTouchTests(SimpleTestCase):
    def test_first_closed_wick_per_flip_across_restart(self):
        for interval in ST_FLIP_INTERVALS:
            detector = FlipTouchDetector("BTCUSDT", interval)
            rows = candles(interval)
            hits = []
            for row in rows:
                self.assertIsNone(detector.feed(row, now_ms=row.close_time))
                hit = detector.feed(row, now_ms=row.close_time + 1)
                if hit:
                    hits.append((hit["direction"], hit["supertrend_flip_time"], hit["trigger_open_time"]))
                self.assertIsNone(detector.feed(row, now_ms=row.close_time + 1))
                detector = FlipTouchDetector.from_state(detector.to_state())
            self.assertEqual(hits, [("short", rows[160].open_time, rows[162].open_time),
                                    ("long", rows[164].open_time, rows[165].open_time)])

    def test_reversal_supersedes_pending_contact_and_gap_clears_it(self):
        rows = candles("3m")
        for gap in (False, True):
            detector = FlipTouchDetector("BTCUSDT", "3m")
            for row in rows[:161]:
                self.assertIsNone(detector.feed(row, now_ms=row.close_time + 1))
            if gap:
                self.assertIsNone(detector.feed(rows[162], now_ms=rows[162].close_time + 1))
                self.assertIsNone(detector.pending_flip)
            else:
                width = detector.duration
                self.assertIsNone(detector.feed(Candle(161 * width, 70, 131, 69, 130, 162 * width - 1), now_ms=162 * width))
                hit = detector.feed(Candle(162 * width, 130, 131, 90, 130, 163 * width - 1), now_ms=163 * width)
                self.assertEqual((hit["direction"], hit["supertrend_flip_time"]), ("long", 161 * width))

    def test_ema55_equality_before_ema144_and_no_st3_substitution(self):
        detector = FlipTouchDetector("BTCUSDT", "5m")
        for row in candles("5m")[:55]:
            self.assertIsNone(detector.feed(row, now_ms=row.close_time + 1))
        width = detector.duration
        detector.feed(Candle(55 * width, 100, 101, 90, 91, 56 * width - 1), now_ms=56 * width)
        self.assertIsNone(detector.pending_flip)  # 91 broke ST3 but not ST6
        detector.feed(Candle(56 * width, 91, 92, 69, 70, 57 * width - 1), now_ms=57 * width)
        hit = detector.evaluate(Candle(57 * width, 70, 99, 69, 70, 58 * width - 1), 90, 99, None)
        self.assertEqual(hit["direction"], "short")
        self.assertEqual(hit["level"], 55)


@override_settings(SIGNAL_MODULE_ONLY=True, ROOT_URLCONF="riskon.urls_signal", SIGNAL_MONITOR_SOURCE_URL="")
class FlipTouchPipelineTests(TestCase):
    def setUp(self):
        cache.clear()
        publish_fixture_universe("BTCUSDT")
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval=interval, open_time=c.open_time, close_time=c.close_time,
                         open_price=c.open, high_price=c.high, low_price=c.low, close_price=c.close,
                         volume=1, quote_volume=1)
            for interval in ST_FLIP_INTERVALS for c in candles(interval)])

    def test_live_independent_periods_with_no_background_and_no_warmup_repeat(self):
        for interval in ST_FLIP_INTERVALS:
            self.assertEqual(RULES_BY_INTERVAL[interval], (ST_FLIP_TYPE,))
        patterns.start_monitoring(163 * INTERVAL_MS["3m"], signal_type=ST_FLIP_TYPE)
        worker = LiveScanner(ST_FLIP_TYPE)
        with patch("signal_engine.scan.time.time", return_value=167 * INTERVAL_MS["5m"] / 1000):
            worker.process([("BTCUSDT", interval) for interval in ("3m", "5m", "15m")])
            self.assertCountEqual(PatternScanState.objects.values_list("interval", flat=True), ST_FLIP_INTERVALS)
            self.assertEqual(PatternSignal.objects.count(), 3)
            for interval, count in [("3m", 1), ("5m", 2)]:
                items = self.client.get("/v1/signal/list", {"interval": interval}).json()["data"]["items"]
                self.assertEqual(len(items), count)
                self.assertTrue(all(row["signal_type"] == ST_FLIP_TYPE for row in items))
            self.assertEqual(len(self.client.get("/v1/signal/notifications").json()["data"]["items"]), 1)

    def test_archive_and_verification_and_unsupported_intervals(self):
        boundary = 167 * INTERVAL_MS["5m"]
        patterns.start_monitoring(boundary, signal_type=ST_FLIP_TYPE)
        with patch("signal_engine.history_jobs.time.time", return_value=boundary / 1000), \
                patch.object(history_jobs, "PAGE_SPACING_MS", 0):
            for _ in range(8):
                if not history_jobs.run_history_step(signal_type=ST_FLIP_TYPE):
                    break
            self.assertCountEqual(PatternHistorySeries.objects.values_list("interval", flat=True), ST_FLIP_INTERVALS)
            for interval in ST_FLIP_INTERVALS:
                args = dict(symbol="BTCUSDT", interval=interval, signal_type=ST_FLIP_TYPE)
                archive = self.client.get("/v1/signal/archive", args).json()["data"]
                self.assertEqual(len(archive["items"]), 2)
                self.assertEqual(archive["items"], self.client.get("/v1/signal/history", args).json()["data"]["items"])
            self.assertFalse(self.client.get("/v1/signal/notifications").json()["data"]["items"])
            for route in ("history", "archive", "list"):
                self.assertEqual(self.client.get(f"/v1/signal/{route}", {**args, "interval": "15m"}).status_code, 400)
