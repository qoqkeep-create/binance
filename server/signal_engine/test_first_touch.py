import gzip
import json
from dataclasses import replace
from pathlib import Path
from unittest import TestCase
from unittest.mock import Mock

from signal_engine.first_touch import FirstTouchDetector
from signal_engine.ema import INTERVAL_MS
from signal_engine.indicators import Candle, supertrend
from signal_engine.st_ema_wick import build_indicators


class FirstTouchTests(TestCase):
    duration = 900_000

    def stream(self, bars, *, mid=120, rank=11):
        detector = FirstTouchDetector("BTCUSDT", "15m")
        detector.set_universe([f"ALT{i}USDT" for i in range(rank - 1)] + ["BTCUSDT"])
        detector.supertrend = Mock(atr=1)
        detector.emas = [Mock(), Mock(), Mock()]
        hits = []
        for i, (direction, fast, low, high) in enumerate(bars):
            detector.supertrend.feed.return_value = (90, direction)
            for calculator, value in zip(detector.emas, (fast, mid, 100)):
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
        def stream(bars):
            return self.stream(bars, mid=90)

        for n in (1, 8, 30, 31):
            with self.subTest(n=n):
                hits = stream([down, flip] + [equal_ema]*(n-1) + [touch, touch])
                self.assertEqual([h["bars_since_flip"] for h in hits], [n] if n <= 30 else [])
        hits = stream([down, flip, ("up", 99, 94, 111), miss, ("up", 101, 94, 99), ("up", 101, 95, 111)])
        self.assertEqual([h["bars_since_flip"] for h in hits], [4])
        # High == EMA144 from below also counts; no close-above condition.
        self.assertEqual(len(stream([down, flip, ("up", 101, 98, 100)])), 1)
        self.assertEqual(stream([flip, touch, down, ("down", 90, 95, 121)]), [])
        self.assertEqual([h["bars_since_flip"] for h in stream([down, flip, miss, down, flip, touch])], [1])

    def test_top_ten_boundary_in_both_directions(self):
        for rank, limit in ((1, 100), (10, 100), (11, 30)):
            for direction, prior, fast in (("up", "down", 130), ("down", "up", 90)):
                flip = (direction, fast, 90, 135)
                miss = (direction, fast, 101, 119)
                for n in (30, 31, 100, 101):
                    with self.subTest(rank=rank, direction=direction, n=n):
                        hits = self.stream([(prior, fast, 90, 135), flip] + [miss] * (n - 1) + [flip, flip],
                                           rank=rank)
                        self.assertEqual([(hit["bars_since_flip"], hit["touch_levels"],
                                           hit["parameters"]["supertrendLookback"]) for hit in hits],
                                         [(n, [55, 144], limit)] if n <= limit else [])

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
        long_touch = ("up", 121, 95, 119)
        hits = self.stream([up, both, touch55, long_touch, long_touch, both, both])
        self.assertEqual([(h["direction"], h["touch_levels"]) for h in hits],
                         [("short", [55]), ("long", [144]), ("short", [55, 144])])

    def test_stored_japan_candles_match_independent_batch_reference_across_restart(self):
        path = Path(__file__).with_name("fixtures") / "japan-btcusdt-1h-20261019.json.gz"
        fixture = json.loads(gzip.decompress(path.read_bytes()))
        candles = [Candle.from_row(row) for row in fixture["rows"]]
        series = build_indicators(candles)
        expected = {}
        for multiplier in (6, 3):
            _, directions = supertrend(candles, multiplier=multiplier)
            flips = [i for i in range(1, len(candles)) if {directions[i], directions[i-1]} == {"up", "down"}]
            for flip, next_flip in zip(flips, flips[1:] + [len(candles)]):
                bullish = directions[flip] == "up"
                for level, values in [(55, series.ema55), (144, series.ema144)]:
                    for i in range(flip + 1, min(flip + 31, next_flip)):
                        if series.ema144[i] is None:
                            continue
                        fast = series.ema21[i]
                        aligned = fast > series.ema55[i] and fast > values[i] if bullish else fast < series.ema55[i] and fast < values[i]
                        if aligned and candles[i].low <= values[i] <= candles[i].high:
                            key = ("long" if bullish else "short", candles[i].open_time)
                            match = expected.setdefault(key, {}).setdefault(multiplier, (candles[flip].open_time, i - flip, []))
                            match[2].append(level)
                            break
        detector = FirstTouchDetector(fixture["symbol"], fixture["interval"])
        actual = {}
        for i, c in enumerate(candles):
            self.assertIsNone(detector.feed(c, now_ms=c.close_time))
            hit = detector.feed(c, now_ms=c.close_time+1)
            if hit:
                key = (hit["direction"], hit["trigger_open_time"])
                self.assertNotIn(key, actual)
                actual[key] = {match["multiplier"]: (match["flip_open_time"], match["bars_since_flip"], match["touch_levels"])
                               for match in hit["supertrend_matches"]}
                self.assertEqual(hit["touch_levels"], sorted({level for _, _, levels in actual[key].values() for level in levels}))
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
        self.assertFalse(any(144 in h["touch_levels"] for h in hits if h["supertrend_flip_time"] == hit["supertrend_flip_time"]))
        self.assertLess(hit["ema21"], hit["ema55"])
        self.assertGreater(hit["ema21"], hit["ema144"])

    def test_both_directions_wait_for_ema144_alignment_without_consuming_the_touch(self):
        for direction, prior, mid, first_fast, aligned_fast in [
            ("up", "down", 90, 95, 101),
            ("down", "up", 110, 105, 99),
        ]:
            with self.subTest(direction=direction):
                flip = (direction, first_fast, 89, 111)
                hits = self.stream([
                    (prior, first_fast, 89, 111), flip, flip,
                    (direction, 100, 89, 111),
                    (direction, aligned_fast, 89, 111),
                    (direction, aligned_fast, 89, 111),
                ], mid=mid)
                self.assertEqual([(h["bars_since_flip"], h["touch_levels"]) for h in hits],
                                 [(1, [55]), (3, [144])])

    def test_alternate_supertrend_is_excluded_on_short_periods_and_survives_checkpoint_elsewhere(self):
        path = Path(__file__).with_name("fixtures") / "japan-ethusdt-1d-20261104.json.gz"
        fixture = json.loads(gzip.decompress(path.read_bytes()))
        for interval, duration in INTERVAL_MS.items():
            if interval == "3m":
                continue
            with self.subTest(interval=interval):
                self.assert_alternate_matches_standalone_detectors(fixture, interval, duration)

    def assert_alternate_matches_standalone_detectors(self, fixture, interval, duration):
        combined = FirstTouchDetector("ETHUSDT", interval)
        primary = FirstTouchDetector("ETHUSDT", interval)
        alternate = FirstTouchDetector("ETHUSDT", interval, multiplier=3)
        found = set()
        for index, row in enumerate(fixture["rows"]):
            candle = Candle.from_row(row)
            stamp = (index + 1) * duration
            candle = replace(candle, open_time=stamp, close_time=stamp + duration - 1)
            now = candle.close_time + 1
            standalone = {factor: hit for factor, hit in (
                (6, primary._feed(candle, now_ms=now)), (3, alternate.feed(candle, now_ms=now))
            ) if hit}
            if standalone:
                found.add(tuple(standalone))
            matches = {factor: hit for factor, hit in standalone.items() if interval not in ("5m", "15m") or factor == 6}
            result = combined.feed(candle, now_ms=now)
            if matches:
                self.assertEqual(result["touch_levels"],
                                 sorted({level for h in matches.values() for level in h["touch_levels"]}))
                self.assertEqual({m["multiplier"]: m["flip_open_time"] for m in result["supertrend_matches"]},
                                 {factor: hit["supertrend_flip_time"] for factor, hit in matches.items()})
            else:
                self.assertIsNone(result)
            if index % 17 == 0:
                self.assertEqual("alternate" in combined.to_state(), interval in ("1h", "4h", "1d"))
                combined = FirstTouchDetector.from_state(json.loads(json.dumps(combined.to_state())))
        self.assertIn((3,), found)
        self.assertIn((6, 3), found)
