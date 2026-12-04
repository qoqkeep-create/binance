"""Focused tests for the Japan-only MACD reversal signal."""

import time
from unittest.mock import patch

from django.test import TestCase, override_settings

from signal_engine.macd_reversal import BODY_RATIO, FOLLOW_BODY_RATIO, SIGNAL_TYPE, RULE_VERSION, detect_hits, history_scan, recent_records
from signal_engine.models import PatternSignal


def make_rows(count=350):
    rows = []
    for index in range(count):
        close = 100.0 + index * 0.2
        rows.append((index * 900_000, close - 0.1, close + 0.1, close - 0.1, close, (index + 1) * 900_000 - 1))
    previous = rows[-2][0]
    rows[-2] = (previous, 155.0, 170.0, 150.0, 170.0, previous + 899_999)
    current = rows[-1][0]
    rows[-1] = (current, 170.0, 171.0, 149.0, 154.0, current + 899_999)
    return rows


class MacdReversalTests(TestCase):
    def _hit(self, rows=None, directions=None, macd=None, ema_bullish=True, ema155_value=160.0):
        rows = rows or make_rows()
        directions = directions or ([None] * 347 + ["down", "up", "up"])
        if macd is None:
            dif = [1.0] * len(rows)
            dea = [0.8] * len(rows)
            dif[-2], dea[-2] = 1.2, 1.0
            dif[-1], dea[-1] = 1.1, 1.15
            macd = (dif, dea)
        aligned = {
            21: [None] * 144 + [(180.0 if ema_bullish else 130.0)] * (len(rows) - 144),
            55: [None] * 144 + [160.0] * (len(rows) - 144),
            144: [None] * 144 + [140.0] * (len(rows) - 144),
            155: [None] * 155 + [ema155_value] * (len(rows) - 155),
        }
        with patch("signal_engine.macd_reversal.supertrend", return_value=([1.0] * len(rows), directions)), patch(
            "signal_engine.macd_reversal._macd", return_value=macd
        ), patch("signal_engine.macd_reversal._aligned_ema", side_effect=lambda _values, period: aligned[period]):
            return detect_hits("BTCUSDT", "15m", rows)

    def test_above_zero_death_cross_and_opposite_large_bodies_hit(self):
        hits = self._hit()
        self.assertEqual(len(hits), 1)
        hit = hits[0]
        self.assertEqual(hit["signal_type"], SIGNAL_TYPE)
        self.assertEqual(hit["grade_labels"], ["优"])
        self.assertEqual((hit["grade"], hit["grade_label"], hit["level"]), ("excellent", "优", 155))
        self.assertGreater(hit["ohlc"]["close"], 0)
        self.assertGreater(hit["macd_dif"], 0)
        self.assertGreater(hit["macd_dea"], 0)

    def test_macd_cross_below_zero_is_rejected(self):
        dif = [1.0] * 350
        dea = [0.8] * 350
        dif[-2], dea[-2] = 0.2, 0.1
        dif[-1], dea[-1] = -0.1, 0.05
        self.assertEqual(self._hit(macd=(dif, dea)), [])

    def test_flip_on_the_trigger_candle_is_rejected(self):
        rows = make_rows()
        directions = [None] * 348 + ["down", "up"]
        self.assertEqual(self._hit(rows=rows, directions=directions), [])

    def test_same_direction_and_small_body_are_rejected(self):
        rows = make_rows()
        row = rows[-1]
        rows[-1] = (row[0], 160.0, 161.0, 149.0, 170.0, row[5])
        self.assertEqual(self._hit(rows=rows), [])

    def test_flip_without_ema_bullish_order_is_rejected(self):
        rows = make_rows()
        closes = [row[4] for row in rows]
        self.assertEqual(self._hit(ema_bullish=False), [])

    def test_no_grade_when_neither_ema_is_touched(self):
        rows = make_rows()
        rows[-2] = (rows[-2][0], 170.0, 171.0, 169.0, 170.0, rows[-2][5])
        rows[-1] = (rows[-1][0], 170.0, 171.0, 169.0, 154.0, rows[-1][5])
        self.assertEqual(self._hit(rows=rows), [])

    def test_grade_is_only_good_when_ema55_is_touched(self):
        rows = make_rows()
        rows[-2] = (rows[-2][0], 155.0, 170.0, 150.0, 170.0, rows[-2][5])
        rows[-1] = (rows[-1][0], 170.0, 171.0, 159.0, 154.0, rows[-1][5])
        self.assertEqual(self._hit(rows=rows, ema155_value=180.0)[0]["grade_labels"], ["良"])

    @override_settings(SIGNAL_MODULE_ONLY=True)
    def test_existing_double_grade_is_exclusive_in_recent_and_history(self):
        now = int(time.time() * 1000)
        hit = self._hit()[0]
        hit.update(trigger_time=now - 1, grade_labels=["良", "优"])
        PatternSignal.objects.create(symbol="BTCUSDT", interval="15m", signal_type=SIGNAL_TYPE,
                                     rule_version=RULE_VERSION, flip_open_time=hit["supertrend_flip_time"],
                                     trigger_open_time=hit["trigger_open_time"], trigger_time=hit["trigger_time"], payload=hit)
        with patch("signal_engine.ema._scope_symbols", return_value=None):
            for rows in (recent_records("15m", now_ms=now), history_scan("BTCUSDT", "15m")):
                self.assertEqual(rows, [{**hit, "grade_labels": ["优"]}])
        self.assertEqual(PatternSignal.objects.count(), 1)

    def test_parameters_are_strictly_above_thresholds(self):
        self.assertEqual(BODY_RATIO, 0.70)
        self.assertEqual(FOLLOW_BODY_RATIO, 0.70)

    @override_settings(SIGNAL_MODULE_ONLY=False)
    def test_detector_is_japan_only_at_scan_boundary(self):
        from signal_engine.macd_reversal import scan_interval
        with self.assertRaisesRegex(RuntimeError, "日本"):
            scan_interval("15m")
