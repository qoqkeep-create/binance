import gzip
import json
from pathlib import Path
from unittest import TestCase
from unittest.mock import Mock

from signal_engine.first_touch import FirstTouchDetector
from signal_engine.indicators import Candle
from signal_engine.st_ema_wick import build_indicators


class FirstTouchTests(TestCase):
    duration = 900_000

    def stream(self, bars):
        detector = FirstTouchDetector("BTCUSDT", "15m")
        detector.supertrend = Mock(atr=1)
        detector.emas = [Mock(), Mock(), Mock()]
        hits = []
        for i, (direction, fast, low, high) in enumerate(bars):
            detector.supertrend.feed.return_value = (90, direction)
            for calculator, value in zip(detector.emas, (fast, 120, 100)):
                calculator.feed.return_value = value
            # Bearish body strictly above the moving average when only the wick touches.
            close = high - .1
            candle = Candle(i*self.duration, high, high, low, close, (i+1)*self.duration-1)
            hit = detector.feed(candle, now_ms=candle.close_time+1)
            if hit:
                hits.append(hit)
        return hits

    def test_closed_window_and_first_simultaneous_hit(self):
        down = ("down", 110, 95, 111)
        flip = ("up", 110, 95, 111)
        miss = ("up", 110, 101, 111)
        equal_ema = ("up", 100, 95, 111)
        touch = ("up", 101, 100, 111)
        for n in (1, 8, 30, 31):
            with self.subTest(n=n):
                hits = self.stream([down, flip] + [equal_ema]*(n-1) + [touch, touch])
                self.assertEqual([h["bars_since_flip"] for h in hits], [n] if n <= 30 else [])
        hits = self.stream([down, flip, ("up", 99, 94, 111), miss, ("up", 101, 94, 99), ("up", 101, 95, 111)])
        self.assertEqual([h["bars_since_flip"] for h in hits], [4])
        # High == EMA144 from below also counts; no close-above condition.
        self.assertEqual(len(self.stream([down, flip, ("up", 101, 98, 100)])), 1)
        self.assertEqual(self.stream([flip, touch, down, down]), [])
        self.assertEqual([h["bars_since_flip"] for h in self.stream([down, flip, miss, down, flip, touch])], [1])

    def test_bearish_flip_first_joint_touch_of_ema55(self):
        up = ("up", 110, 95, 111)
        down = ("down", 99, 110, 120)
        filtered = ("down", 100, 110, 121)
        miss = ("down", 99, 95, 101)  # Contains EMA144 only.
        for n in (1, 8, 30, 31):
            with self.subTest(n=n):
                hits = self.stream([up, down] + [filtered] * (n - 1) + [down, down])
                self.assertEqual([h["bars_since_flip"] for h in hits], [n] if n <= 30 else [])
        hits = self.stream([up, down, miss, filtered, ("down", 99, 120, 122), down, up, up])
        self.assertEqual([(h["direction"], h["level"], h["bars_since_flip"]) for h in hits],
                         [("short", 55, 3), ("long", 144, 1)])
        self.assertEqual(self.stream([up, down, miss, up, down]), [])

    def test_stored_japan_candles_match_independent_batch_reference_across_restart(self):
        path = Path(__file__).with_name("fixtures") / "japan-btcusdt-1h-20261019.json.gz"
        fixture = json.loads(gzip.decompress(path.read_bytes()))
        candles = [Candle.from_row(row) for row in fixture["rows"]]
        series = build_indicators(candles)
        expected = []
        flip = None
        for i in range(1, len(candles)):
            direction = series.direction[i]
            if {direction, series.direction[i-1]} == {"up", "down"}:
                flip = i
                continue
            if flip is None or i - flip > 30 or series.ema144[i] is None:
                continue
            bullish = direction == "up"
            aligned = series.ema21[i] > series.ema144[i] if bullish else series.ema21[i] < series.ema144[i]
            target = series.ema144[i] if bullish else series.ema55[i]
            if aligned and candles[i].low <= target <= candles[i].high:
                expected.append(("long" if bullish else "short", candles[flip].open_time, candles[i].open_time))
                flip = None
        self.assertEqual({direction for direction, _, _ in expected}, {"long", "short"})
        detector = FirstTouchDetector(fixture["symbol"], fixture["interval"])
        actual = []
        for i, c in enumerate(candles):
            self.assertIsNone(detector.feed(c, now_ms=c.close_time))
            hit = detector.feed(c, now_ms=c.close_time+1)
            if hit:
                actual.append((hit["direction"], hit["supertrend_flip_time"], hit["trigger_open_time"]))
            if i % 17 == 0:
                detector = FirstTouchDetector.from_state(json.loads(json.dumps(detector.to_state())))
        self.assertEqual(actual, expected)
