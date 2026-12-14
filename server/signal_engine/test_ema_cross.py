"""Boundary cases for the rule shared by live scans and historical replay."""
import json
from dataclasses import replace
from unittest import TestCase

from signal_engine.ema import INTERVAL_MS
from signal_engine.ema_cross import EmaCrossDetector, cross_direction
from signal_engine.indicators import Candle

DURATION = INTERVAL_MS["15m"]


def cross_rows():
    """One bullish cross at bar 246, with enough surrounding bars for replay repairs."""
    rows = [Candle(i * DURATION, 100, 101, 99, 100, (i + 1) * DURATION - 1) for i in range(270)]
    rows[246] = replace(rows[246], open=96, high=105, low=95, close=104)
    return rows


class EmaCrossTests(TestCase):
    def test_direction_uses_ema144_even_when_ema55_would_give_the_opposite_answer(self):
        self.assertEqual(cross_direction(110, 90, 100, 95, 105), "short")
        self.assertEqual(cross_direction(90, 110, 100, 105, 95), "long")
        self.assertIsNone(cross_direction(90, 110, 100, 95, 105))
        self.assertIsNone(cross_direction(110, 90, 100, 105, 95))
        for price in (95, 105):
            self.assertIsNone(cross_direction(110, 90, price, 100, price))
            self.assertIsNone(cross_direction(90, 110, price, 100, price))
        self.assertEqual(cross_direction(110, 90, 95, 95, 100), "short")
        self.assertEqual(cross_direction(90, 110, 105, 105, 100), "long")

    def test_body_must_strictly_clear_both_lines_in_the_right_direction(self):
        for mid, slow in [(95, 105), (105, 95)]:
            self.assertEqual(cross_direction(110, 90, 94, mid, slow), "short")
            self.assertEqual(cross_direction(90, 110, 106, mid, slow), "long")
            for start, end in [(110, 95), (105, 90), (110, 99), (99, 90), (90, 110), (90, 90)]:
                with self.subTest(mid=mid, slow=slow, start=start, end=end):
                    self.assertIsNone(cross_direction(start, end, 94, mid, slow))
                    self.assertIsNone(cross_direction(end, start, 106, mid, slow))

    def test_closed_only_warmup_restart_duplicate_and_repeated_cross(self):
        for interval in ("15m", "1h", "4h", "1d"):
            width = INTERVAL_MS[interval]
            detector = EmaCrossDetector("BTCUSDT", interval)
            now = 200 * width
            for i in range(143):
                row = Candle(i * width, 99, 102, 98, 100, (i + 1) * width - 1)
                self.assertIsNone(detector.feed(row, now_ms=now))
            row = Candle(143 * width, 99, 102, 98, 101, 144 * width - 1)
            before = detector.to_state()
            self.assertIsNone(detector.feed(replace(row, closed=False), now_ms=now))
            self.assertIsNone(detector.feed(row, now_ms=row.close_time))
            self.assertEqual(before, detector.to_state())
            for i in range(143, 146):
                row = replace(row, open_time=i * width, close_time=(i + 1) * width - 1)
                restored = EmaCrossDetector.from_state(json.loads(json.dumps(detector.to_state())))
                hit = detector.feed(row, now_ms=now)
                self.assertEqual(hit, restored.feed(row, now_ms=now))
                self.assertEqual(hit["direction"], "long")
                self.assertEqual((hit["price"], hit["trigger_open_time"], hit["trigger_time"]),
                                 (101, row.open_time, row.close_time))
                self.assertGreater(hit["ema21"], hit["ema144"])
                self.assertIsNone(detector.feed(row, now_ms=now))

    def test_wick_only_doji_invalid_and_gap(self):
        rows = cross_rows()
        now = len(rows) * DURATION
        for replacement in (replace(rows[246], open=102), replace(rows[246], open=104),
                            replace(rows[246], high=101), rows[245]):
            detector = EmaCrossDetector("BTCUSDT", "15m")
            for row in rows[:246]:
                self.assertIsNone(detector.feed(row, now_ms=now))
            self.assertIsNone(detector.feed(replacement, now_ms=now))
            if replacement.high < replacement.close or replacement == rows[245]:
                self.assertIsNone(detector.feed(replace(rows[247], open=104, close=96, low=95, high=105), now_ms=now))
                self.assertIsNone(detector.emas[-1].value)
