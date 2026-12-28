from types import SimpleNamespace

from django.test import SimpleTestCase

from signal_engine.constants import ST_FLIP_DUAL_TYPE
from signal_engine.st_flip_dual import (
    StFlipDualDetector,
    st_flip_dual_ema_ok,
    touches_both_ema55_ema144,
)

FIVE_MIN_MS = 300_000


def bar(index, open_, high, low, close):
    open_time = 1_700_000_100_000 + index * FIVE_MIN_MS
    return (open_time, float(open_), float(high), float(low), float(close), open_time + FIVE_MIN_MS - 1)


def feed(det, candle):
    return det.feed(candle, now_ms=candle[5] + 1)


class StFlipDualTests(SimpleTestCase):
    def test_predicates(self):
        self.assertTrue(st_flip_dual_ema_ok("short", 98, 99, 100))
        self.assertTrue(st_flip_dual_ema_ok("short", 98, 101, 100))
        self.assertFalse(st_flip_dual_ema_ok("short", 101, 99, 100))
        self.assertTrue(st_flip_dual_ema_ok("long", 102, 101, 100))
        self.assertTrue(st_flip_dual_ema_ok("long", 102, 99, 100))
        self.assertFalse(st_flip_dual_ema_ok("long", 99, 101, 100))

        self.assertTrue(touches_both_ema55_ema144(99, 102, 100, 101))
        # Touches EMA55 and within 0.3% of EMA144 (100 * 0.003 = 0.3) -> allowed
        self.assertTrue(touches_both_ema55_ema144(98.5, 99.75, 99, 100))
        self.assertTrue(touches_both_ema55_ema144(100.25, 101.5, 101, 100))
        # Touches EMA55 but > 0.3% away from EMA144 -> rejected
        self.assertFalse(touches_both_ema55_ema144(98.5, 99.6, 99, 100))
        # Touches EMA144 but does NOT touch EMA55 -> rejected
        self.assertFalse(touches_both_ema55_ema144(100.5, 102, 100, 101))

    def test_short_first_dual_touch_after_flip_fires_once(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        # Warm up 150 bars in uptrend around 100
        for i in range(150):
            feed(det, bar(i, 100, 100.5, 99.5, 100))
        self.assertEqual(det.trend.direction, "up")
        # Gradual drop to flip ST6 from up -> down and pull EMA21 below EMA144
        flip_hit = None
        for i in range(150, 175):
            p = 100 - (i - 149) * 1.0
            hit = feed(det, bar(i, p + 0.3, p + 0.5, p - 0.5, p))
            if hit:
                flip_hit = hit
        self.assertIsNone(flip_hit)
        self.assertEqual(det.trend.direction, "down")
        self.assertIsNotNone(det.pending_flip)
        self.assertLess(det.emas[0].value, det.emas[2].value)

        # Single EMA55 touch only -> must NOT fire
        mid = det.emas[1].value
        slow = det.emas[2].value
        single = feed(det, bar(175, 74, mid + 0.1, 73.5, 74))
        self.assertIsNone(single)
        self.assertIsNotNone(det.pending_flip)

        # Touches EMA55 and approaches within 0.3% of EMA144 without crossing it -> fires once!
        high_near = slow * (1 - 0.002)
        self.assertGreaterEqual(high_near, mid)
        hit = feed(det, bar(176, 74, high_near, 73.5, 74))
        self.assertIsNotNone(hit)
        self.assertEqual(hit["signal_type"], ST_FLIP_DUAL_TYPE)
        self.assertEqual(hit["direction"], "short")
        self.assertEqual(hit["level"], 144)
        self.assertEqual(hit["touch_levels"], [55, 144])
        self.assertEqual(hit["supertrend_direction"], "down")
        self.assertIsNone(det.pending_flip)

        # Second dual touch in the same down leg -> must NOT fire again
        second = feed(det, bar(177, 74, max(mid, slow) + 0.5, 73.5, 74))
        self.assertIsNone(second)

    def test_symmetric_long_and_state_roundtrip(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        for i in range(150):
            feed(det, bar(i, 100, 100.5, 99.5, 100))
        for i in range(150, 175):
            p = 100 - (i - 149) * 1.0
            feed(det, bar(i, p + 0.3, p + 0.5, p - 0.5, p))
        self.assertEqual(det.trend.direction, "down")
        # Gradual rally to flip back up -> EMA21 > EMA144
        for i in range(175, 225):
            p = 75 + (i - 174) * 1.0
            feed(det, bar(i, p - 0.3, p + 0.5, p - 0.5, p))
        self.assertEqual(det.trend.direction, "up")
        self.assertIsNotNone(det.pending_flip)
        self.assertGreater(det.emas[0].value, det.emas[2].value)

        restored = StFlipDualDetector.from_state(det.to_state())
        low_touch = min(restored.emas[1].value, restored.emas[2].value) - 0.5
        hit = feed(restored, bar(225, 125, 125.5, low_touch, 125))
        self.assertIsNotNone(hit)
        self.assertEqual(hit["direction"], "long")
        self.assertEqual(hit["supertrend_direction"], "up")

    def test_non_5m_interval_ignored(self):
        det = StFlipDualDetector("BTCUSDT", "15m")
        for i in range(170):
            self.assertIsNone(feed(det, bar(i, 100, 105, 95, 100)))
