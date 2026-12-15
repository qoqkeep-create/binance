import json
from unittest.mock import patch

from django.test import SimpleTestCase, TestCase, override_settings

from market_stream.models import MarketCandle
from market_stream.test_fixtures import publish_fixture_universe
from signal_engine import patterns
from signal_engine.constants import REVERSAL_TYPE
from signal_engine.models import PatternScanState, PatternSignal
from signal_engine.multiframe_reversal import (
    BACKGROUND_DURATION, DURATION, MultiframeReversalDetector, background_open_time,
)

START = 1_800_000_000_000
SYMBOL = "BTCUSDT"


def bar(index, low=99, high=101):
    stamp = START + index * DURATION
    close = min(high, max(low, 100))
    return stamp, close, high, low, close, stamp + DURATION - 1


class DetectorTests(SimpleTestCase):
    def trigger(self, background, desired, old_emas, mixed, new_emas):
        detector = MultiframeReversalDetector(SYMBOL, "3m")
        rows = [bar(0), bar(1), bar(2, low=101, high=102), bar(3), bar(4)]
        for row in rows:
            detector.background[background_open_time(row[-1])] = background
        now = rows[-1][-1] + 1
        with (
            patch.object(detector.supertrend, "feed", side_effect=[(99, background), *[(99, desired)] * 4]),
            patch.object(detector.emas[0], "feed", side_effect=[old_emas[0], mixed[0], *[new_emas[0]] * 3]),
            patch.object(detector.emas[1], "feed", return_value=100),
            patch.object(detector.emas[2], "feed", side_effect=[old_emas[2], mixed[2], *[new_emas[2]] * 3]),
        ):
            self.assertIsNone(detector.feed(rows[0], now_ms=now))
            self.assertIsNone(detector.feed(rows[1], now_ms=now))
            self.assertIsNone(detector.feed(rows[2], now_ms=rows[2][-1]))
            self.assertIsNone(detector.feed(rows[2], now_ms=now))
            hit = detector.feed(rows[3], now_ms=now)
            self.assertEqual(hit["reasons"], ["ema_alignment", "ema55_retest"])
            self.assertEqual(hit["supertrend_flip_time"], rows[1][0])
            self.assertEqual(hit["ema_alignment_time"], rows[2][0])
            self.assertEqual((hit["level"], hit["touch_levels"]), (55, [55]))
            self.assertIsNone(detector.feed(rows[3], now_ms=now))
            self.assertIsNone(detector.feed(rows[4], now_ms=now))
            self.assertEqual(hit["background_open_time"], START - BACKGROUND_DURATION)
            return hit

    def test_mirror_merges_two_triggers_and_consumes_first_valid_conditions(self):
        self.assertEqual(self.trigger("down", "up", (99, 100, 101), (100, 100, 99), (101, 100, 99))["direction"], "long")
        self.assertEqual(self.trigger("up", "down", (101, 100, 99), (100, 100, 101), (99, 100, 101))["direction"], "short")

    def test_each_setup_can_trigger_on_the_next_ema55_touch(self):
        for reason, fast, directions in (
            ("ema_alignment", [101, 99, 99, 99], ["up"] * 4),
            ("ema55_retest", [101] * 4, ["up", "down", "down", "down"]),
        ):
            with self.subTest(setup=reason):
                detector = MultiframeReversalDetector(SYMBOL, "3m")
                rows = [bar(0), bar(1), bar(2, low=97, high=99), bar(3, low=97, high=100)]
                detector.background[START - BACKGROUND_DURATION] = "up"
                now = rows[-1][-1] + 1
                with (
                    patch.object(detector.supertrend, "feed", side_effect=[(100, trend) for trend in directions]),
                    patch.object(detector.emas[0], "feed", side_effect=fast),
                    patch.object(detector.emas[1], "feed", return_value=100),
                    patch.object(detector.emas[2], "feed", return_value=101),
                ):
                    for row in rows[:3]:
                        self.assertIsNone(detector.feed(row, now_ms=now))
                    hit = detector.feed(rows[3], now_ms=now)
                    self.assertEqual(hit["reasons"], [reason])
                    self.assertEqual(hit["direction"], "short")
                    self.assertEqual(hit["trigger_open_time"], rows[3][0])
                    self.assertEqual(hit["ema55"], hit["ohlc"]["high"])

    def test_background_boundary_includes_only_a_closed_fifteen_minute_bar(self):
        self.assertEqual(background_open_time(bar(3)[-1]), START - BACKGROUND_DURATION)
        self.assertEqual(background_open_time(bar(4)[-1]), START)


@override_settings(SIGNAL_MODULE_ONLY=True)
class ReplayTests(TestCase):
    def test_live_waits_for_the_matching_fifteen_minute_close(self):
        publish_fixture_universe(SYMBOL)
        candle = bar(4)
        MarketCandle.objects.create(symbol=SYMBOL, interval="3m", open_time=candle[0], close_time=candle[-1],
                                    open_price=100, high_price=101, low_price=99, close_price=100,
                                    volume=1, quote_volume=1)
        activated = candle[0]
        args = dict(signal_type=REVERSAL_TYPE, now_ms=candle[-1] + 1, live_since=activated, observing_since=activated)
        count, retry = patterns.advance_symbol(SYMBOL, "3m", **args)
        self.assertEqual(count, 0)
        self.assertGreater(retry, 0)
        self.assertIsNone(PatternScanState.objects.get(signal_type=REVERSAL_TYPE).last_open_time)
        MarketCandle.objects.create(symbol=SYMBOL, interval="15m", open_time=START, close_time=candle[-1],
                                    open_price=100, high_price=101, low_price=99, close_price=100,
                                    volume=1, quote_volume=1)
        self.assertEqual(patterns.advance_symbol(SYMBOL, "3m", **args), (0, None))
        self.assertEqual(PatternScanState.objects.get(signal_type=REVERSAL_TYPE).last_open_time, candle[0])

    def test_live_batch_and_restarted_replay_use_the_same_raw_candles(self):
        publish_fixture_universe(SYMBOL)
        start = START - 500 * DURATION
        rows = []
        higher = []
        for index in range(700):
            # Multiple alternating runs create real Supertrend flips and EMA crossings.
            phase = index % 180
            price = 210 + (phase if phase < 65 else 130 - phase if phase < 155 else -25 + (phase - 155))
            stamp = start + index * DURATION
            rows.append((stamp, price, price + 6, price - 6, price, stamp + DURATION - 1))
            if index % 5 == 4:
                bucket = rows[-5:]
                higher.append((bucket[0][0], bucket[0][1], max(r[2] for r in bucket),
                               min(r[3] for r in bucket), bucket[-1][4], bucket[-1][-1]))
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol=SYMBOL, interval=interval, open_time=stamp, close_time=end,
                         open_price=op, high_price=high, low_price=low, close_price=close,
                         volume=1, quote_volume=1)
            for interval, candles in (("3m", rows), ("15m", higher))
            for stamp, op, high, low, close, end in candles
        ])
        detector = MultiframeReversalDetector(SYMBOL, "3m")
        now = rows[-1][-1] + 1
        detector.prepare(rows)
        baseline = [hit for row in rows if (hit := detector.feed(row, now_ms=now))]
        self.assertTrue(baseline)
        detector = MultiframeReversalDetector(SYMBOL, "3m")
        replayed = []
        for i in range(0, len(rows), 17):
            page = rows[i:i + 17]
            detector.prepare(page)
            replayed.extend(hit for row in page if (hit := detector.feed(row, now_ms=now)))
            detector = MultiframeReversalDetector.from_state(json.loads(json.dumps(detector.to_state())))
        self.assertEqual(replayed, baseline)
        for i in range(0, len(rows), 51):
            through = rows[min(i + 50, len(rows) - 1)][-1] + 1
            patterns.advance_symbol(SYMBOL, "3m", signal_type=REVERSAL_TYPE, now_ms=through, live_since=start, observing_since=start)
        hits = list(PatternSignal.objects.filter(signal_type=REVERSAL_TYPE).order_by("trigger_time").values_list("payload", flat=True))
        self.assertEqual(hits, baseline)
