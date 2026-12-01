"""第二个信号的规则边界、指标对等及逐根持久化回放。"""

import json
import math
from pathlib import Path
import shutil
import subprocess
import tempfile
from unittest import TestCase

from signal_engine.ema import ema
from signal_engine.st_ema_wick import (
    Candle, DEFAULT_PARAMETERS, IndicatorSeries, RuleParameters, WickDetector,
    build_indicators, candidate_at, supertrend, wick_hits,
)

DURATION = 900_000
NOW = 10**12


def candle(index, open=104, high=105, low=98, close=104.5, **extra):
    return Candle(index * DURATION, open, high, low, close, (index + 1) * DURATION - 1, **extra)


def injected(cross=180, flip=190, count=200):
    rows = [candle(index) for index in range(count)]
    fast = [99.9 if index < cross else 100.4 + 0.1 * (index - cross + 1) for index in range(count)]
    mid = [100 if index < cross else 100 + 0.04 * (index - cross + 1) for index in range(count)]
    # Deliberately falling EMA144, with EMA55 still below it at the trigger.
    slow = [101 + 0.001 * (count - 1 - index) for index in range(count)]
    directions = ["down" if index < flip else "up" for index in range(count)]
    return rows, IndicatorSeries(fast, mid, slow, [99.0] * count, directions)


def real_rows():
    closes = [100.0] * 200 + [100 - .02 * (index + 1) for index in range(30)]
    closes += [99.4 + .05 * (index + 1) for index in range(40)]
    rows = [candle(index, open=close - .01, high=close + .02, low=close - .02, close=close)
            for index, close in enumerate(closes)]
    original = build_indicators(rows)
    for index in (246, 247, 248):
        row = rows[index]
        rows[index] = Candle(row.open_time, row.open, row.high, original.ema144[index] - 1,
                             row.close, row.close_time)
    return rows


class CandidateTests(TestCase):
    def hit(self, rows, series, index=199, **kwargs):
        return candidate_at("BTCUSDT", "15m", rows, index, series, now_ms=NOW, **kwargs)

    def test_complete_payload_and_cross_may_precede_flip(self):
        rows, series = injected()
        hit = self.hit(rows, series)
        self.assertIsNotNone(hit)
        self.assertEqual(hit["supertrend_flip_time"], rows[190].open_time)
        self.assertEqual(hit["trigger_open_time"], rows[199].open_time)
        self.assertEqual(hit["trigger_time"], rows[199].close_time)
        self.assertEqual(hit["parameters"]["emaCrossLookback"], 30)
        self.assertEqual(hit["supertrend_parameters"], {"period": 10, "multiplier": 6})
        self.assertEqual(hit["ohlc"], {"open": 104, "high": 105, "low": 98, "close": 104.5})
        self.assertEqual(hit["rule_version"], "2")
        self.assertAlmostEqual(hit["ema_spread"], max(series.ema21[-1], series.ema55[-1], series.ema144[-1])
                               - min(series.ema21[-1], series.ema55[-1], series.ema144[-1]))
        self.assertAlmostEqual(hit["lower_wick_range_ratio"], 6 / 7)

    def test_touch_equal_and_pierce_ema144(self):
        for low in (101.0, 100.99, 98.0):
            with self.subTest(low=low):
                rows, series = injected()
                rows[-1] = candle(199, low=low)
                self.assertIsNotNone(self.hit(rows, series))

    def test_bearish_candle_is_accepted(self):
        rows, series = injected()
        rows[-1] = candle(199, open=104.5, close=104)
        self.assertIsNotNone(self.hit(rows, series))

    def test_ema55_below_ema144_and_falling_ema144_are_accepted(self):
        rows, series = injected()
        self.assertLess(series.ema55[-1], series.ema144[-1])
        self.assertLess(series.ema144[-1], series.ema144[-4])
        self.assertIsNotNone(self.hit(rows, series))

    def test_close_does_not_have_to_recover_ema144(self):
        rows, series = injected()
        rows[-1] = candle(199, open=103, close=100.9, low=97, high=104)
        self.assertLess(rows[-1].close, series.ema144[-1])
        self.assertIsNotNone(self.hit(rows, series))

    def test_entire_candle_above_or_below_ema144_does_not_touch(self):
        for row in (candle(199, low=101.01), candle(199, open=100.7, close=100.8, high=100.9, low=96)):
            with self.subTest(row=row):
                rows, series = injected()
                rows[-1] = row
                self.assertIsNone(self.hit(rows, series))

    def test_no_ema144_touch_and_wide_emas_fail(self):
        rows, series = injected()
        # low=101.8 stays above EMA144≈101, so the candle never touches it.
        rows[-1] = candle(199, open=102, close=103, low=101.8)
        self.assertIsNone(self.hit(rows, series))
        rows, series = injected()
        series.ema21[-1] = 110
        self.assertIsNone(self.hit(rows, series))

    def test_doji_uses_multiplication_and_zero_range_is_rejected(self):
        rows, series = injected()
        rows[-1] = candle(199, open=104, close=104)
        self.assertIsNotNone(self.hit(rows, series))
        rows[-1] = candle(199, open=101, high=101, low=101, close=101)
        self.assertIsNone(self.hit(rows, series))

    def test_body_touch_without_long_wick_is_accepted(self):
        rows, series = injected()
        # wick=3, body=3, range=6: no long lower shadow, but the body reaches
        # EMA144, so the pullback now qualifies.
        rows[-1] = candle(199, open=104, close=101, low=98, high=104)
        self.assertIsNotNone(self.hit(rows, series))

    def test_flip_age_inclusive_and_current_flip_not_eligible(self):
        for flip, expected in ((198, True), (179, True), (178, False), (199, False)):
            with self.subTest(flip=flip):
                rows, series = injected(flip=flip)
                self.assertEqual(self.hit(rows, series) is not None, expected)

    def test_cross_window_includes_current_and_first_bar(self):
        for cross, expected in ((199, True), (170, True), (169, False)):
            with self.subTest(cross=cross):
                rows, series = injected(cross=cross)
                if cross == 199:
                    # Crossing on t must independently satisfy the current
                    # EMA144 structure, which the generic early-cross fixture
                    # only reaches after several rising bars.
                    series.ema21[-1] = 102
                self.assertEqual(self.hit(rows, series) is not None, expected)

    def test_no_signal_from_downtrend_nonrising_emas_or_numeric_direction(self):
        for change in ("down", "numeric", "slope21", "slope55", "order", "fast_below_144"):
            with self.subTest(change=change):
                rows, series = injected()
                if change == "down":
                    series.direction[-1] = "down"
                elif change == "numeric":
                    series.direction[-1] = 1
                elif change == "slope21":
                    series.ema21[-4] = series.ema21[-1]
                elif change == "slope55":
                    series.ema55[-4] = series.ema55[-1]
                elif change == "order":
                    series.ema21[-1] = series.ema55[-1]
                else:
                    series.ema144[-1] = series.ema21[-1] + .01
                self.assertIsNone(self.hit(rows, series))

    def test_unclosed_insufficient_history_invalid_indicators_and_gap(self):
        rows, series = injected()
        rows[-1] = candle(199, closed=False)
        self.assertIsNone(self.hit(rows, series))
        rows, series = injected()
        self.assertIsNone(candidate_at("BTCUSDT", "15m", rows, 199, series, now_ms=rows[-1].close_time))
        self.assertIsNotNone(candidate_at("BTCUSDT", "15m", rows, 199, series, now_ms=rows[-1].close_time + 1))
        self.assertIsNone(self.hit(rows[:100], series, index=99))
        for invalid in (None, math.nan, math.inf):
            with self.subTest(invalid=invalid):
                rows, series = injected()
                series.ema144[-1] = invalid
                self.assertIsNone(self.hit(rows, series))
        rows, series = injected()
        rows[195] = candle(194)
        self.assertIsNone(self.hit(rows, series))


class ReplayTests(TestCase):
    def test_true_indicators_first_candidate_only_and_ordinary_touch_not_consumed(self):
        rows = real_rows()
        # Earlier body touch at 245 still fails EMA21>=EMA144, so it must not
        # consume the flip; the first qualifying candidate is 246.
        base = build_indicators(rows)
        row = rows[245]
        rows[245] = Candle(row.open_time, base.ema144[245], row.high,
                          base.ema144[245], row.close, row.close_time)
        hits = wick_hits("BTCUSDT", "15m", rows, now_ms=NOW)
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["trigger_open_time"], 246 * DURATION)
        self.assertEqual(hits[0]["supertrend_flip_time"], 234 * DURATION)
        self.assertEqual(hits, wick_hits("BTCUSDT", "15m", rows, now_ms=NOW))

    def test_incremental_batch_prefix_and_json_resume_are_identical(self):
        rows = real_rows()
        expected = wick_hits("BTCUSDT", "15m", rows, now_ms=NOW)
        self.assertEqual(len(expected), 1)
        detector = WickDetector("BTCUSDT", "15m")
        actual = []
        for index, row in enumerate(rows):
            hit = detector.feed(row, now_ms=row.close_time + 1)
            if hit is not None:
                actual.append(hit)
            if index in (0, 9, 20, 54, 100, 143, 234, 245, 246):
                detector = WickDetector.from_state(json.loads(json.dumps(detector.to_state(), allow_nan=False)))
            self.assertEqual(actual, wick_hits("BTCUSDT", "15m", rows[:index + 1], now_ms=row.close_time + 1))
        self.assertEqual(actual, expected)
        self.assertIsNone(detector.feed(rows[246], now_ms=NOW))

    def test_future_candles_cannot_confirm_or_suppress_an_earlier_hit(self):
        rows = real_rows()
        expected = wick_hits("BTCUSDT", "15m", rows[:247], now_ms=NOW)
        for index in range(247, len(rows)):
            rows[index] = candle(index, open=50, high=55, low=45, close=49)
        actual = wick_hits("BTCUSDT", "15m", rows, now_ms=NOW)
        self.assertEqual([hit for hit in actual if hit["trigger_open_time"] <= rows[246].open_time], expected)

    def test_gap_and_invalid_bar_restart_indicator_warmup(self):
        for missing in (True, False):
            with self.subTest(missing=missing):
                rows = real_rows()
                if missing:
                    del rows[240]
                else:
                    rows[240] = candle(240, high=90, low=110)
                self.assertEqual(wick_hits("BTCUSDT", "15m", rows, now_ms=NOW), [])

    def test_unfinished_real_candidate_waits_for_close(self):
        rows = real_rows()[:247]
        self.assertEqual(wick_hits("BTCUSDT", "15m", rows, now_ms=rows[-1].close_time), [])
        self.assertEqual(len(wick_hits("BTCUSDT", "15m", rows, now_ms=rows[-1].close_time + 1)), 1)

    def test_incremental_ema_points_equal_existing_batch_calculator(self):
        rows = real_rows()
        detector = WickDetector("BTCUSDT", "15m")
        for index, row in enumerate(rows):
            detector.feed(row, now_ms=NOW)
            for period, series in ((21, detector.indicators.ema21), (55, detector.indicators.ema55), (144, detector.indicators.ema144)):
                expected = ema([item.close for item in rows[:index + 1]], period)
                self.assertEqual(series[-1], None if expected is None else expected[-1])

    def test_parameters_are_frozen_serializable_and_validated(self):
        with self.assertRaises((AttributeError, TypeError)):
            DEFAULT_PARAMETERS.emaCrossLookback = 1
        for parameters in ({"emaCrossLookback": 0}, {"emaSlopeLookback": True}, {"maxEmaSpreadRangeRatio": math.nan}):
            with self.subTest(parameters=parameters), self.assertRaises(ValueError):
                WickDetector("BTCUSDT", "15m", parameters=parameters)
        detector = WickDetector("BTCUSDT", "15m", parameters={"emaCrossLookback": 7})
        self.assertEqual(detector.to_state()["parameters"]["emaCrossLookback"], 7)

    def test_indicator_overflow_never_creates_signal_or_non_json_state(self):
        detector = WickDetector("BTCUSDT", "15m")
        for row in real_rows()[:240]:
            detector.feed(row, now_ms=NOW)
        self.assertIsNone(detector.feed(candle(240, open=1e308, high=1e308, low=1e308, close=1e308), now_ms=NOW))
        json.dumps(detector.to_state(), allow_nan=False)
        self.assertIsNone(detector.feed(candle(241), now_ms=NOW))

    def test_incompatible_saved_state_requires_replay(self):
        state = WickDetector("BTCUSDT", "15m").to_state()
        state["rule_version"] = "unknown"
        with self.assertRaises(ValueError):
            WickDetector.from_state(state)


class WebIndicatorParityTests(TestCase):
    def test_supertrend_matches_current_web_chart_at_every_point(self):
        root = Path(__file__).resolve().parents[2]
        typescript = root / "frontend/trade-web/node_modules/typescript"
        node = shutil.which("node")
        if not node or not typescript.is_dir():
            self.skipTest("跨语言对等验收需要 Web 依赖和 Node")
        rows = real_rows()
        # Oscillation and a second large reversal exercise both band branches.
        for index in range(len(rows), 600):
            close = 100 + math.sin(index / 13) * 12 + math.cos(index / 37) * 3
            rows.append(candle(index, open=close - .2, high=close + .7, low=close - .6, close=close))
        script = r"""
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const indicators = await import(pathToFileURL(process.argv[1]).href);
const candles = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(indicators.buildChartIndicators(candles).supertrend));
"""
        candles = [{"time": row.open_time // 1000, "open": row.open, "high": row.high,
                    "low": row.low, "close": row.close, "volume": 1} for row in rows]
        with tempfile.TemporaryDirectory(prefix="st-web-parity-") as output:
            compilation = subprocess.run([
                node, str(typescript / "bin/tsc"), "--ignoreConfig", "--target", "ES2020",
                "--module", "ESNext", "--moduleResolution", "Bundler", "--lib", "ES2020,DOM",
                "--skipLibCheck", "--outDir", output, "src/lib/chartIndicators.ts",
            ], cwd=root / "frontend/trade-web", text=True, capture_output=True, timeout=30)
            self.assertEqual(compilation.returncode, 0, compilation.stdout + compilation.stderr)
            Path(output, "package.json").write_text('{"type":"module"}')
            process = subprocess.run([node, "--input-type=module", "-e", script, str(Path(output, "chartIndicators.js"))],
                                     input=json.dumps(candles), text=True, capture_output=True, timeout=30)
            self.assertEqual(process.returncode, 0, process.stderr)
        web = json.loads(process.stdout)
        values, directions = supertrend(rows)
        self.assertEqual(len(web), len(rows))
        for index, point in enumerate(web):
            with self.subTest(index=index):
                self.assertEqual(point["value"], values[index])
                self.assertEqual({1: "up", -1: "down", None: None}[point["direction"]], directions[index])
