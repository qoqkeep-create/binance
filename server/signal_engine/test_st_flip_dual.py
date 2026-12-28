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
        # Direct EMA144 touch alone (without touching EMA55) -> allowed!
        self.assertTrue(touches_both_ema55_ema144(100.5, 102, 100, 101))
        # Neither touching EMA144 nor touching EMA55 -> rejected
        self.assertFalse(touches_both_ema55_ema144(100.5, 100.8, 100, 101))

    def test_short_first_dual_touch_after_flip_fires_once(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        # Warm up 150 bars in uptrend so EMA21 > EMA144
        for i in range(150):
            p = 100 + i * 0.1
            feed(det, bar(i, p - 0.1, p + 0.4, p - 0.4, p))
        self.assertEqual(det.trend.direction, "up")
        self.assertGreater(det.emas[0].value, det.emas[2].value)
        # Sharp drop breaks ST6 while EMA21 is STILL > EMA144, then continues down so EMA21 < EMA144 forms AFTER flip
        flip_hit = None
        for i in range(150, 175):
            p = 115 - (i - 149) * 1.4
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
        single = feed(det, bar(175, 80, mid + 0.1, 79.5, 80))
        self.assertIsNone(single)
        self.assertIsNotNone(det.pending_flip)

        # Touches EMA55 and approaches within 0.3% of EMA144 without crossing it -> fires once!
        high_near = slow * (1 - 0.002)
        self.assertGreaterEqual(high_near, mid)
        hit = feed(det, bar(176, 80, high_near, 79.5, 80))
        self.assertIsNotNone(hit)
        self.assertEqual(hit["signal_type"], ST_FLIP_DUAL_TYPE)
        self.assertEqual(hit["direction"], "short")
        self.assertEqual(hit["level"], 144)
        self.assertEqual(hit["touch_levels"], [55, 144])
        self.assertEqual(hit["supertrend_direction"], "down")
        self.assertIsNone(det.pending_flip)

        # Second dual touch in the same down leg -> must NOT fire again
        second = feed(det, bar(177, 80, max(mid, slow) + 0.5, 79.5, 80))
        self.assertIsNone(second)

    def test_ema_already_crossed_before_flip_is_rejected(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        # High-volatility uptrend gives wide ST6 band so EMA21 can drift below EMA144 BEFORE ST6 flips down
        for i in range(150):
            p = 100 + i * 0.1
            feed(det, bar(i, p, p + 6.0, p - 6.0, p))
        self.assertEqual(det.trend.direction, "up")
        # Gentle drift down: EMA21 crosses below EMA144 while ST6 is still up
        for i in range(150, 185):
            p = 115 - (i - 149) * 0.35
            feed(det, bar(i, p, p + 4.0, p - 4.0, p))
        self.assertEqual(det.trend.direction, "up")
        self.assertLess(det.emas[0].value, det.emas[2].value)
        # Now drop hard enough to flip ST6 down (EMA21 < EMA144 was ALREADY true before flip!)
        for i in range(185, 200):
            p = 102 - (i - 184) * 5.0
            feed(det, bar(i, p, p + 1.0, p - 1.0, p))
        self.assertEqual(det.trend.direction, "down")
        self.assertIsNone(det.pending_flip)
        # Dual touch must NOT fire because EMA21 < EMA144 formed before ST6 switched
        hit = feed(det, bar(200, 27, max(det.emas[1].value, det.emas[2].value) + 1.0, 26.5, 27))
        self.assertIsNone(hit)

    def test_symmetric_long_and_state_roundtrip(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        for i in range(150):
            p = 100 + i * 0.1
            feed(det, bar(i, p - 0.1, p + 0.4, p - 0.4, p))
        for i in range(150, 175):
            p = 115 - (i - 149) * 1.4
            feed(det, bar(i, p + 0.3, p + 0.5, p - 0.5, p))
        self.assertEqual(det.trend.direction, "down")
        self.assertLess(det.emas[0].value, det.emas[2].value)
        # Sharp rally flips ST6 up while EMA21 is STILL < EMA144, then EMA21 crosses above EMA144 AFTER flip
        for i in range(175, 225):
            p = 80 + (i - 174) * 1.4
            feed(det, bar(i, p - 0.3, p + 0.5, p - 0.5, p))
        self.assertEqual(det.trend.direction, "up")
        self.assertIsNotNone(det.pending_flip)
        self.assertGreater(det.emas[0].value, det.emas[2].value)

        restored = StFlipDualDetector.from_state(det.to_state())
        low_touch = min(restored.emas[1].value, restored.emas[2].value) - 0.5
        hit = feed(restored, bar(225, 150, 150.5, low_touch, 150))
        self.assertIsNotNone(hit)
        self.assertEqual(hit["direction"], "long")
        self.assertEqual(hit["supertrend_direction"], "up")

    def test_supported_intervals_cover_3m_through_1d(self):
        for interval, step_ms in (("3m", 180_000), ("5m", 300_000), ("15m", 900_000), ("1h", 3_600_000), ("4h", 14_400_000), ("1d", 86_400_000)):
            det = StFlipDualDetector("BTCUSDT", interval)
            self.assertEqual(det.duration, step_ms)
            base = 1_700_000_000_000 - (1_700_000_000_000 % step_ms)
            for i in range(150):
                p = 100 + i * 0.1
                ot = base + i * step_ms
                feed(det, (ot, float(p - 0.1), float(p + 0.4), float(p - 0.4), float(p), ot + step_ms - 1))
            for i in range(150, 175):
                p = 115 - (i - 149) * 1.4
                ot = base + i * step_ms
                feed(det, (ot, float(p + 0.3), float(p + 0.5), float(p - 0.5), float(p), ot + step_ms - 1))
            ot = base + 175 * step_ms
            high_touch = max(det.emas[1].value, det.emas[2].value) + 0.5
            hit = feed(det, (ot, 80.0, float(high_touch), 79.5, 80.0, ot + step_ms - 1))
            self.assertIsNotNone(hit, f"expected hit on {interval}")
            self.assertEqual(hit["interval"], interval)

    def test_pre_flip_cross_within_10_bars_fires_causally_at_or_after_flip(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        # High-volatility uptrend gives wide ST6 band
        for i in range(150):
            p = 100 + i * 0.1
            feed(det, bar(i, p, p + 6.0, p - 6.0, p))
        self.assertEqual(det.trend.direction, "up")
        # Gently drift down until EMA21 crosses below EMA144 (still ST6 up)
        cross_idx = None
        for i in range(150, 210):
            p = 115 - (i - 149) * 0.35
            feed(det, bar(i, p, p + 4.0, p - 4.0, p))
            if det.emas[0].value < det.emas[2].value:
                cross_idx = i
                break
        self.assertIsNotNone(cross_idx)
        self.assertEqual(det.trend.direction, "up")
        # Flip ST6 down within 10 bars of EMA cross (no retroactive pre-flip trigger!)
        slow = det.emas[2].value
        flip_idx = None
        for j in range(1, 6):
            idx = cross_idx + j
            p = slow - 5.0 - j * 15.0
            hit = feed(det, bar(idx, p, p + 1.0, p - 1.0, p))
            self.assertIsNone(hit)
            if det.trend.direction == "down":
                flip_idx = idx
                break
        self.assertIsNotNone(flip_idx)
        self.assertIsNotNone(det.pending_flip)
        # First touch AFTER flip fires on that exact causal bar (trigger_open_time >= supertrend_flip_time)
        touch_idx = flip_idx + 1
        hit = feed(det, bar(touch_idx, 30, max(det.emas[1].value, det.emas[2].value) + 1.0, 29.5, 30))
        self.assertIsNotNone(hit)
        self.assertEqual(hit["direction"], "short")
        self.assertGreaterEqual(hit["trigger_open_time"], hit["supertrend_flip_time"])
        self.assertEqual(hit["ema_cross_time"], bar(cross_idx, 100, 101, 99, 100)[0])
        self.assertIsNone(det.pending_flip)

    def test_touch_after_30_bars_from_ema_cross_is_ignored(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        for i in range(150):
            p = 100 + i * 0.1
            feed(det, bar(i, p - 0.1, p + 0.4, p - 0.4, p))
        for i in range(150, 225):
            p = 115 - (i - 149) * 0.8
            hit = feed(det, bar(i, p + 0.2, p + 0.4, p - 0.4, p))
            self.assertIsNone(hit)
        self.assertEqual(det.trend.direction, "down")
        self.assertIsNone(det.pending_flip)
        # Touching EMA144 after > 30 bars since EMA cross must NOT fire
        hit = feed(det, bar(225, 50, max(det.emas[1].value, det.emas[2].value) + 1.0, 49.5, 50))
        self.assertIsNone(hit)

    def test_ema144_only_touch_followed_by_dual_55_144_touch_both_fire(self):
        det = StFlipDualDetector("BTCUSDT", "5m")
        for i in range(150):
            p = 100 + i * 0.1
            feed(det, bar(i, p - 0.1, p + 0.4, p - 0.4, p))
        for i in range(150, 175):
            p = 115 - (i - 149) * 1.4
            feed(det, bar(i, p + 0.3, p + 0.5, p - 0.5, p))
        self.assertEqual(det.trend.direction, "down")
        self.assertIsNotNone(det.pending_flip)
        mid = det.emas[1].value
        slow = det.emas[2].value
        self.assertLess(mid, slow)
        # Flip with moderate volatility so ST6 upper band sits above EMA144 while mid < slow
        det = StFlipDualDetector("BTCUSDT", "5m")
        for i in range(150):
            p = 100 + i * 0.1
            feed(det, bar(i, p, p + 1.5, p - 1.5, p))
        for i in range(150, 175):
            p = 115 - (i - 149) * 1.4
            feed(det, bar(i, p + 0.3, p + 3.0, p - 3.0, p))
        self.assertEqual(det.trend.direction, "down")
        self.assertIsNotNone(det.pending_flip)
        mid, slow = det.emas[1].value, det.emas[2].value
        self.assertLess(mid, slow)
        close_safe = min(slow - 0.1, det.trend.upper - 1.0)
        self.assertGreater(close_safe, mid + 0.2)
        first = feed(det, bar(175, close_safe, slow + 0.4, mid + 0.2, close_safe))
        self.assertIsNotNone(first)
        self.assertEqual(first["touch_levels"], [144])
        self.assertIsNotNone(det.pending_flip)
        self.assertTrue(det.fired_144)
        # Another EMA144-only bar must NOT fire a second [144]
        dup144 = feed(det, bar(176, close_safe, det.emas[2].value + 0.4, det.emas[1].value + 0.2, close_safe))
        self.assertIsNone(dup144)
        # Next bar touches BOTH EMA55 and EMA144 -> fires [55, 144] and finishes this flip!
        second = feed(det, bar(177, 80, max(det.emas[1].value, det.emas[2].value) + 0.5, 79.5, 80))
        self.assertIsNotNone(second)
        self.assertEqual(second["touch_levels"], [55, 144])
        self.assertIsNone(det.pending_flip)
        # Subsequent dual touch must NOT fire again
        third = feed(det, bar(178, 80, max(det.emas[1].value, det.emas[2].value) + 0.5, 79.5, 80))
        self.assertIsNone(third)
