"""Boundary tests for the 15-minute EMA144 touch signal."""

from unittest.mock import patch

from django.test import SimpleTestCase

from signal_engine.ema144_touch import SIGNAL_TYPE, detect_hits


def make_rows(count=350):
    rows = []
    for index in range(count):
        close = 100.0 + index * 0.1
        open_time = index * 900_000
        rows.append((open_time, close - 0.1, close + 0.2, close - 0.2, close, open_time + 899_999))
    return rows


class Ema144TouchTests(SimpleTestCase):
    def _detect(self, rows, directions, bullish=True, interval="15m"):
        values = {
            21: [None] * 144 + [180.0 if bullish else 120.0] * (len(rows) - 144),
            55: [None] * 144 + [160.0 if bullish else 140.0] * (len(rows) - 144),
            144: [None] * 144 + [150.0] * (len(rows) - 144),
        }
        with patch("signal_engine.ema144_touch.supertrend", return_value=([1.0] * len(rows), directions)), patch(
            "signal_engine.ema144_touch._aligned_ema", side_effect=lambda _values, period: values[period]
        ):
            return detect_hits("BTCUSDT", interval, rows)

    def test_bullish_flip_selects_first_bullish_touch(self):
        rows = make_rows()
        rows[-1] = (rows[-1][0], 155.0, 161.0, 149.0, 160.0, rows[-1][5])
        directions = [None] * 347 + ["down", "up", "up"]
        hits = self._detect(rows, directions)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["signal_type"], SIGNAL_TYPE)
        self.assertEqual(hits[0]["direction"], "long")
        self.assertEqual(hits[0]["supertrend_flip_time"], rows[-2][0])
        self.assertEqual(hits[0]["trigger_open_time"], rows[-1][0])

    def test_bearish_flip_selects_first_bearish_touch(self):
        rows = make_rows()
        rows[-1] = (rows[-1][0], 151.0, 151.0, 139.0, 140.0, rows[-1][5])
        directions = [None] * 347 + ["up", "down", "down"]
        hits = self._detect(rows, directions, bullish=False)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["direction"], "short")
        self.assertEqual(hits[0]["ema144"], 150.0)

    def test_flip_candle_is_excluded_and_only_first_candidate_is_kept(self):
        rows = make_rows(354)
        rows[-2] = (rows[-2][0], 155.0, 161.0, 149.0, 160.0, rows[-2][5])
        rows[-1] = (rows[-1][0], 155.0, 161.0, 149.0, 160.0, rows[-1][5])
        directions = [None] * 350 + ["down", "up", "up", "up"]
        hits = self._detect(rows, directions)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["trigger_open_time"], rows[-2][0])

    def test_missing_touch_is_rejected(self):
        # 阴阳不限后，仍要求触发 K 线触及 EMA144；两段的最低价都在 EMA144 上方。
        rows = make_rows()
        rows[-1] = (rows[-1][0], 155.0, 159.0, 151.0, 154.0, rows[-1][5])
        directions = [None] * 347 + ["down", "up", "up"]
        self.assertEqual(self._detect(rows, directions), [])
        rows[-1] = (rows[-1][0], 155.0, 161.0, 151.0, 160.0, rows[-1][5])
        self.assertEqual(self._detect(rows, directions), [])

    def test_bullish_flip_with_bearish_candle_still_hits(self):
        # 去掉「阳线」要求：翻多翻转后，阴线但触及 EMA144 仍触发。
        rows = make_rows()
        rows[-1] = (rows[-1][0], 160.0, 161.0, 149.0, 155.0, rows[-1][5])
        directions = [None] * 347 + ["down", "up", "up"]
        hits = self._detect(rows, directions)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["direction"], "long")

    def test_bearish_flip_with_bullish_candle_still_hits(self):
        # 去掉「阴线」要求：翻空翻转后，阳线但触及 EMA144 仍触发。
        rows = make_rows()
        rows[-1] = (rows[-1][0], 140.0, 151.0, 139.0, 145.0, rows[-1][5])
        directions = [None] * 347 + ["up", "down", "down"]
        hits = self._detect(rows, directions, bullish=False)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["direction"], "short")

    def test_multi_interval_bullish_flip_hits(self):
        rows = make_rows()
        rows[-1] = (rows[-1][0], 155.0, 161.0, 149.0, 160.0, rows[-1][5])
        directions = [None] * 347 + ["down", "up", "up"]
        hits = self._detect(rows, directions, interval="1h")
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["interval"], "1h")
        self.assertEqual(hits[0]["signal_type"], SIGNAL_TYPE)
        self.assertEqual(hits[0]["direction"], "long")

    def test_bullish_flip_with_ema55_below_ema144_still_hits(self):
        # 真实翻多初期：EMA55 尚未上穿 EMA144（慢线滞后），但 EMA21 已在 EMA144 上方。
        rows = make_rows()
        rows[-1] = (rows[-1][0], 155.0, 161.0, 149.0, 160.0, rows[-1][5])
        directions = [None] * 347 + ["down", "up", "up"]
        values = {
            21: [None] * 144 + [180.0] * (len(rows) - 144),
            55: [None] * 144 + [140.0] * (len(rows) - 144),
            144: [None] * 144 + [150.0] * (len(rows) - 144),
        }
        with patch("signal_engine.ema144_touch.supertrend", return_value=([1.0] * len(rows), directions)), patch(
            "signal_engine.ema144_touch._aligned_ema", side_effect=lambda _values, period: values[period]
        ):
            hits = detect_hits("BTCUSDT", "15m", rows)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["direction"], "long")
        self.assertEqual(hits[0]["ema55"], 140.0)
        self.assertLess(hits[0]["ema55"], hits[0]["ema144"])

    def test_bearish_flip_with_ema55_above_ema144_still_hits(self):
        # 真实翻空初期：EMA55 尚未下穿 EMA144（慢线滞后），但 EMA21 已在 EMA144 下方。
        rows = make_rows()
        rows[-1] = (rows[-1][0], 151.0, 151.0, 139.0, 140.0, rows[-1][5])
        directions = [None] * 347 + ["up", "down", "down"]
        values = {
            21: [None] * 144 + [120.0] * (len(rows) - 144),
            55: [None] * 144 + [160.0] * (len(rows) - 144),
            144: [None] * 144 + [150.0] * (len(rows) - 144),
        }
        with patch("signal_engine.ema144_touch.supertrend", return_value=([1.0] * len(rows), directions)), patch(
            "signal_engine.ema144_touch._aligned_ema", side_effect=lambda _values, period: values[period]
        ):
            hits = detect_hits("BTCUSDT", "15m", rows)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["direction"], "short")
        self.assertGreater(hits[0]["ema55"], hits[0]["ema144"])
