import json
import math

from django.db import connection
from django.test import TestCase

from signal_engine.models import PatternScanState
from signal_engine.numeric_json import SignalJSONDecoder, SignalJSONEncoder


class DetectorNumericStorageTests(TestCase):
    def test_checkpoint_round_trip_preserves_the_decision_at_a_one_ulp_boundary(self):
        # MySQL 8.4.11 changes each of these by one ULP through ordinary binary JSON.
        threshold = 63156.095862972004
        spread = 1582.9158287948667
        before = {"supertrend": {"lower": threshold}, "seeds": [spread, -0.0, 1, None], "stamp": 1796404499999}
        state = PatternScanState.objects.create(symbol="BTCUSDT", interval="1h", signal_type="test",
                                               rule_version="1", state=before, replay_state={"before": {"state": before}})
        state.refresh_from_db()
        for restored in (state.state, state.replay_state["before"]["state"]):
            self.assertEqual(restored, before)
            self.assertEqual(restored["seeds"][0].hex(), spread.hex())
            self.assertEqual(math.copysign(1, restored["seeds"][1]), -1)
            self.assertGreaterEqual(restored["supertrend"]["lower"], threshold)
            self.assertLess(restored["supertrend"]["lower"], math.nextafter(threshold, math.inf))
        with connection.cursor() as cursor:
            cursor.execute("SELECT state FROM signal_engine_patternscanstate WHERE id=%s", [state.pk])
            stored = json.loads(cursor.fetchone()[0])
        self.assertIsInstance(stored["supertrend"]["lower"], float)
        self.assertIsInstance(stored["stamp"], int)
        self.assertEqual(set(state.state), set(before))

    def test_existing_plain_json_reads_without_a_backfill_and_new_writes_are_lossless(self):
        old = {"symbol": "BTCUSDT", "seed": [123.5, 42, "12.34", False]}
        stored = PatternScanState.objects.create(symbol="BTCUSDT", interval="15m", signal_type="test", rule_version="1")
        with connection.cursor() as cursor:
            cursor.execute("UPDATE signal_engine_patternscanstate SET state=%s WHERE id=%s", [json.dumps(old), stored.pk])
        stored.refresh_from_db()
        self.assertEqual(stored.state, old)
        old["seed"][0] = 1582.9158287948667
        stored.state = old
        stored.save(update_fields=["state"])
        stored.refresh_from_db()
        self.assertEqual(stored.state, old)
        for value in (None, {}, [3, "plain"], {"stamp": 1796404499999}):
            self.assertEqual(json.dumps(value, cls=SignalJSONEncoder), json.dumps(value))
            self.assertEqual(json.loads(json.dumps(value), cls=SignalJSONDecoder), value)
