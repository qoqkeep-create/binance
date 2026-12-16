"""Signal parity, touch boundaries and independent live/history checkpoints."""
import gzip
import json
from dataclasses import replace
from pathlib import Path
from unittest.mock import patch

from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings

from market_stream.models import MarketCandle
from market_stream.test_fixtures import publish_fixture_universe
from signal_engine import history_jobs, patterns
from signal_engine.constants import ACTIVE_SIGNAL_TYPES, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE
from signal_engine.ema55_touch import Ema55TouchDetector, touch_direction
from signal_engine.indicators import Candle
from signal_engine.models import PatternMonitoringStart, PatternScanState, PatternSignal
from signal_engine.scan import LiveRuleGroup

WIDTH = 900_000


def candles(sign=1):
    # Falling trend, followed by two higher closes. The second bar's upper
    # wick reaches EMA55. Reflect about 200 for the bullish case.
    closes = [200.0] * 170 + [200 - sign * i * .5 for i in range(1, 36)]
    closes += [200 - sign * 17.5 + sign * i for i in range(1, 4)]
    return [Candle(i * WIDTH, c - sign * .1, c + 10, c - 10, c, (i + 1) * WIDTH - 1)
            for i, c in enumerate(closes)]


class Ema55TouchTests(SimpleTestCase):
    def test_stoch_thresholds_zero_equality_and_alignment(self):
        for short in (True, False):
            params = dict(low=99, high=101, ema21=96 if short else 104, ema55=100, ema144=102,
                          k=80.01 if short else 19.99, dif=-1 if short else 1, dea=-2 if short else 2)
            self.assertEqual(touch_direction(**params), "short" if short else "long")
            for overrides in (dict(ema21=102), dict(ema21=104 if short else 96), dict(k=80 if short else 20),
                              dict(dif=-3 if short else 3), dict(dif=0), dict(dea=0),
                              dict(dif=params["dea"]), dict(dif=1 if short else -1),
                              dict(ema55=101.001), dict(ema55=98.999)):
                with self.subTest(short=short, overrides=overrides):
                    self.assertIsNone(touch_direction(**{**params, **overrides}))

    def test_only_ema144_wick_tip_counts_in_both_directions(self):
        for short in (True, False):
            params = dict(low=99, high=100, ema21=95 if short else 105, ema55=103,
                          ema144=100 if short else 99, k=85 if short else 15,
                          dif=-1 if short else 1, dea=-1.4 if short else 1.4)
            self.assertEqual(touch_direction(**params), "short" if short else "long")
            params["ema144"] += .0001 if short else -.0001
            self.assertIsNone(touch_direction(**params))

    def test_wick_only_inclusive_exact_price_and_restart(self):
        for sign, direction in ((1, "short"), (-1, "long")):
            rows = candles(sign)
            detector = Ema55TouchDetector("BTCUSDT", "15m")
            now = len(rows) * WIDTH
            for row in rows[:206]:
                self.assertIsNone(detector.feed(row, now_ms=now))
            trigger = rows[206]
            before = json.loads(json.dumps(detector.to_state()))
            self.assertIsNone(detector.feed(replace(trigger, closed=False), now_ms=now))
            self.assertIsNone(detector.feed(trigger, now_ms=trigger.close_time))
            self.assertEqual(detector.to_state(), before)
            hit = detector.feed(trigger, now_ms=now)
            self.assertEqual((hit["direction"], hit["signal_type"]), (direction, EMA55_TOUCH_TYPE))
            self.assertEqual(detector.from_state(before).feed(trigger, now_ms=now), hit)
            self.assertIsNone(detector.feed(trigger, now_ms=now))
            self.assertEqual((hit["rule_version"], hit["touch_levels"]), ("3", [55]))
            restarted = detector.from_state(json.loads(json.dumps(detector.to_state())))
            self.assertIsNone(restarted.feed(rows[207], now_ms=now))
            self.assertIsNone(detector.feed(rows[207], now_ms=now))
            # A first contact can still be on a later bar in the same MACD state.
            missed = detector.from_state(before)
            self.assertIsNone(missed.feed(replace(trigger, low=trigger.close - .1, high=trigger.close + .1), now_ms=now))
            later = missed.feed(rows[207], now_ms=now)
            self.assertEqual(later["direction"], direction)
            self.assertGreater(sign * (later["previous_dif"] - later["previous_dea"]), 0)
            self.assertIsNone(detector.feed(rows[207], now_ms=now))
            level = hit["ema55"]
            self.assertGreater((level - trigger.close) * sign, 0)
            for distance, expected in ((0, True), (.0001, False)):
                key = "high" if sign == 1 else "low"
                wick = replace(trigger, **{key: level - sign * distance})
                self.assertEqual(bool(detector.from_state(before).feed(wick, now_ms=now)), expected)
            fresh = detector.from_state(before)
            self.assertIsNone(fresh.feed(rows[207], now_ms=now))
            self.assertIsNone(fresh.signal.value)
            self.assertIsNone(fresh.emas[-1].value)

    def test_ten_bars_per_line_and_direction(self):
        for period in ("3m", "5m", "15m", "1h", "4h", "1d"):
            detector = Ema55TouchDetector("BTCUSDT", period)

            def contact(i, mid=100, slow=102, direction="short"):
                candle = Candle(i * detector.duration, 99, 100, 98, 99, (i + 1) * detector.duration - 1)
                return detector.fresh_touches(candle, direction, mid, slow)

            self.assertEqual(contact(0), [55])
            self.assertEqual(contact(1), [])
            self.assertEqual(contact(2, slow=98), [144])
            self.assertEqual(contact(3, direction="long", slow=98), [55, 144])
            self.assertEqual(contact(9, slow=98), [])
            self.assertEqual(contact(10, slow=98), [55])
            self.assertEqual(contact(11, slow=98), [])
            self.assertEqual(contact(12, mid=104, slow=98), [144])
            self.assertEqual(contact(22, slow=98), [55, 144])
            self.assertEqual(contact(23, slow=98), [])
            detector.reset()
            self.assertEqual(contact(24, slow=98), [55, 144])

    def test_hourly_fixture(self):
        fixture = Path(__file__).with_name("fixtures") / "japan-btcusdt-1h-20261019.json.gz"
        rows = json.loads(gzip.decompress(fixture.read_bytes()))["rows"]
        detector = Ema55TouchDetector("BTCUSDT", "1h")
        hits = [hit for row in rows if (hit := detector.feed(row, now_ms=rows[-1][5] + 1))]
        self.assertEqual(len(hits), 35)
        self.assertEqual(len({hit["trigger_open_time"] for hit in hits}), len(hits))
        by_stamp = {hit["trigger_open_time"]: hit for hit in hits}
        self.assertNotIn(1788134400000, by_stamp)
        for stamp, direction in ((1788012000000, "short"), (1788130800000, "long")):
            hit = by_stamp[stamp]
            self.assertEqual((hit["direction"], hit["level"]), (direction, 144))
            self.assertIn("EMA144", hit["name"])
        both = [h for h in hits if h["ohlc"]["low"] <= h["ema55"] <= h["ohlc"]["high"]
                and h["ohlc"]["low"] <= h["ema144"] <= h["ohlc"]["high"]]
        self.assertEqual({tuple(h["touch_levels"]) for h in both}, {(55,), (144,), (55, 144)})
        self.assertTrue(all(h["level"] == h["touch_levels"][0] for h in hits))
        self.assertEqual(by_stamp[1788130800000]["touch_levels"], [144])


@override_settings(SIGNAL_MODULE_ONLY=True, ROOT_URLCONF="riskon.urls_signal", SIGNAL_MONITOR_SOURCE_URL="")
class BothRulesTests(TestCase):
    def setUp(self):
        cache.clear()
        publish_fixture_universe("BTCUSDT")
        self.rows = candles()
        self.now = self.rows[-1].close_time + 1
        self.start = self.rows[205].open_time
        MarketCandle.objects.bulk_create([
            MarketCandle(symbol="BTCUSDT", interval="15m", open_time=c.open_time, close_time=c.close_time,
                         open_price=c.open, high_price=c.high, low_price=c.low, close_price=c.close,
                         volume=1, quote_volume=1)
            for c in self.rows])
        for kind in ACTIVE_SIGNAL_TYPES:
            patterns.start_monitoring(self.start, signal_type=kind)

    def test_one_close_updates_both_rules_and_both_corrections(self):
        worker = LiveRuleGroup()
        with patch("signal_engine.scan.time.time", return_value=self.now / 1000):
            self.assertTrue(worker.step())
            self.assertEqual(set(PatternScanState.objects.values_list("signal_type", flat=True)), {EMA_CROSS_TYPE, EMA55_TOUCH_TYPE})
            self.assertEqual(list(PatternSignal.objects.values_list("signal_type", flat=True)), [EMA55_TOUCH_TYPE])
            stamp = self.rows[206].open_time
            updated = {"symbol": "BTCUSDT", "interval": "15m", "openTime": stamp}
            with patch.object(patterns, "changed_candles", return_value=[updated]), self.captureOnCommitCallbacks(execute=True):
                patterns.persist_with_wakeups([updated], lambda: None)
            self.assertEqual(PatternScanState.objects.filter(dirty_from=stamp).count(), 2)
            self.assertTrue(worker.step())
            self.assertFalse(PatternScanState.objects.exclude(dirty_from=None).exists())
            self.assertEqual(PatternSignal.objects.count(), 1)
            for kind, count in ((EMA55_TOUCH_TYPE, 1), (EMA_CROSS_TYPE, 0), ("", 1)):
                r = self.client.get("/v1/signal/list", {"interval": "15m", "signal_type": kind})
                self.assertEqual(len(r.json()["data"]["items"]), count)
            self.assertEqual(self.client.get("/v1/signal/list", {"signal_type": "other"}).status_code, 400)
            with patch("signal_engine.views.NOTIFICATION_WINDOW_MS", 3 * WIDTH):
                alerts = self.client.get("/v1/signal/notifications").json()["data"]["items"]
            self.assertEqual([(r["trigger_open_time"], r["touch_levels"]) for r in alerts], [(stamp, [55])])

    def test_new_archive_and_single_contract_scan_are_read_only_and_separate(self):
        PatternMonitoringStart.objects.filter(signal_type=EMA55_TOUCH_TYPE).update(started_at_ms=self.now)
        with patch("signal_engine.history_jobs.time.time", return_value=self.now / 1000), \
                patch.object(history_jobs, "PAGE_BARS", 60), patch.object(history_jobs, "PAGE_SPACING_MS", 0):
            for _ in range(20):
                if not history_jobs.run_history_step(signal_type=EMA55_TOUCH_TYPE):
                    break
            args = dict(interval="15m", symbol="BTCUSDT", signal_type=EMA55_TOUCH_TYPE)
            archive = self.client.get("/v1/signal/archive", args).json()["data"]
            self.assertEqual(archive["progress"]["status"], "completed")
            self.assertEqual(len(archive["items"]), 1)
            self.assertEqual(archive["items"], self.client.get("/v1/signal/history", args).json()["data"]["items"])
            self.assertEqual(self.client.get("/v1/signal/archive").json()["data"]["items"], [])
            self.assertEqual(self.client.get("/v1/signal/notifications").json()["data"]["items"], [])
            self.assertFalse(PatternSignal.objects.exists())
