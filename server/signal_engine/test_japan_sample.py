"""Actual public OHLC from Japan; this is not the unidentified reference image."""

import gzip
import json
from pathlib import Path
from unittest import TestCase

from signal_engine.st_ema_wick import WickDetector, wick_hits


class JapanOHLCPositiveTests(TestCase):
    def test_actual_btc_hourly_wick_hits_without_ema55_above_ema144(self):
        path = Path(__file__).with_name("fixtures") / "japan-btcusdt-1h-20261019.json.gz"
        fixture = json.loads(gzip.decompress(path.read_bytes()))
        rows = fixture["rows"]
        now = rows[-1][5] + 1
        hits = wick_hits(fixture["symbol"], fixture["interval"], rows, now_ms=now)
        hit = next(row for row in hits if row["trigger_open_time"] == fixture["expected_trigger_open_time"])
        self.assertEqual(hit["supertrend_flip_time"], fixture["expected_flip_open_time"])
        self.assertEqual(hit["ohlc"], {"open": 82729.3, "high": 82856.5, "low": 82058.0, "close": 82379.4})
        self.assertLess(hit["ema55"], hit["ema144"])
        self.assertGreater(hit["ema21"], hit["ema144"])
        self.assertAlmostEqual(hit["lower_wick_range_ratio"], .4025046963055657)
        prefix = [row for row in rows if row[0] <= hit["trigger_open_time"]]
        self.assertEqual(wick_hits(fixture["symbol"], fixture["interval"], prefix, now_ms=prefix[-1][5]+1), hits)
        detector = WickDetector(fixture["symbol"], fixture["interval"])
        replay = []
        for index, row in enumerate(rows):
            candidate = detector.feed(row, now_ms=row[5] + 1)
            if candidate:
                replay.append(candidate)
            if index % 97 == 0:
                detector = WickDetector.from_state(json.loads(json.dumps(detector.to_state())))
        self.assertEqual(replay, hits)
