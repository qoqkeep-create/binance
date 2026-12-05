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
        self.assertEqual(self.stream([flip, touch, down, ("down", 120, 95, 121)]), [])
        self.assertEqual([h["bars_since_flip"] for h in self.stream([down, flip, miss, down, flip, touch])], [1])

    def test_bearish_window_for_each_target(self):
        up = ("up", 110, 95, 111)
        down = ("down", 99, 110, 120)
        filtered = ("down", 120, 95, 121)
        for n in (1, 8, 30, 31):
            for level, touch in [(55, down), (144, ("down", 99, 100, 110))]:
                with self.subTest(n=n, level=level):
                    hits = self.stream([up, down] + [filtered] * (n - 1) + [touch, touch])
                    self.assertEqual([(h["bars_since_flip"], h["touch_levels"]) for h in hits],
                                     [(n, [level])] if n <= 30 else [])

    def test_bearish_first_touches_are_independent_and_same_bar_is_one_signal(self):
        up = ("up", 110, 95, 121)
        both = ("down", 99, 100, 120)
        touch55 = ("down", 99, 119, 120)
        touch144 = ("down", 99, 99, 100)
        cases = [
            ([touch55, touch55, both, touch144], [(1, 55, [55]), (3, 144, [144])]),
            ([touch144, both, touch55], [(1, 144, [144]), (2, 55, [55])]),
            ([both, both, touch144, touch55], [(1, 144, [55, 144])]),
        ]
        for sequence, expected in cases:
            with self.subTest(sequence=sequence):
                hits = self.stream([up, both, *sequence])
                self.assertEqual([(h["bars_since_flip"], h["level"], h["touch_levels"]) for h in hits], expected)
                for hit in hits:
                    self.assertEqual(hit["direction"], "short")
                    self.assertEqual(hit["name"], "翻空首触 " + "、".join(f"EMA{level}" for level in hit["touch_levels"]))
        hits = self.stream([up, both, touch55, up, up, both, both])
        self.assertEqual([(h["direction"], h["touch_levels"]) for h in hits],
                         [("short", [55]), ("long", [144]), ("short", [55, 144])])

    def test_stored_japan_candles_match_independent_batch_reference_across_restart(self):
        path = Path(__file__).with_name("fixtures") / "japan-btcusdt-1h-20261019.json.gz"
        fixture = json.loads(gzip.decompress(path.read_bytes()))
        candles = [Candle.from_row(row) for row in fixture["rows"]]
        series = build_indicators(candles)
        expected = []
        flips = [i for i in range(1, len(candles)) if {series.direction[i], series.direction[i-1]} == {"up", "down"}]
        for flip, next_flip in zip(flips, flips[1:] + [len(candles)]):
            bullish = series.direction[flip] == "up"
            levels_at = {}
            targets = [(144, series.ema144)] if bullish else [(55, series.ema55), (144, series.ema144)]
            for level, values in targets:
                for i in range(flip + 1, min(flip + 31, next_flip)):
                    if series.ema144[i] is None:
                        continue
                    aligned = series.ema21[i] > series.ema144[i] if bullish else series.ema21[i] < series.ema55[i]
                    if aligned and candles[i].low <= values[i] <= candles[i].high:
                        levels_at.setdefault(i, []).append(level)
                        break
            for i, levels in sorted(levels_at.items()):
                expected.append(("long" if bullish else "short", candles[flip].open_time, candles[i].open_time, levels))
        self.assertEqual({tuple(levels) for _, _, _, levels in expected}, {(55,), (144,), (55, 144)})
        detector = FirstTouchDetector(fixture["symbol"], fixture["interval"])
        actual = []
        for i, c in enumerate(candles):
            self.assertIsNone(detector.feed(c, now_ms=c.close_time))
            hit = detector.feed(c, now_ms=c.close_time+1)
            if hit:
                actual.append((hit["direction"], hit["supertrend_flip_time"], hit["trigger_open_time"], hit["touch_levels"]))
            if i % 17 == 0:
                detector = FirstTouchDetector.from_state(json.loads(json.dumps(detector.to_state())))
        self.assertEqual(actual, expected)

    def test_eth_daily_first_ema55_touch_accepts_fast_above_ema144(self):
        path = Path(__file__).with_name("fixtures") / "japan-ethusdt-1d-20261104.json.gz"
        fixture = json.loads(gzip.decompress(path.read_bytes()))
        detector = FirstTouchDetector(fixture["symbol"], fixture["interval"])
        hits = []
        for row in fixture["rows"]:
            candle = Candle.from_row(row)
            hit = detector.feed(candle, now_ms=candle.close_time + 1)
            if hit:
                hits.append(hit)
        hit = next(h for h in hits if h["trigger_open_time"] == 1793750400000)
        self.assertEqual((hit["direction"], hit["bars_since_flip"]), ("short", 5))
        self.assertEqual(hit["touch_levels"], [55])
        self.assertLess(hit["ema21"], hit["ema55"])
        self.assertGreater(hit["ema21"], hit["ema144"])
