from django.test import TestCase

from signal_engine.align_momentum import AlignMomentumDetector, align_momentum_direction
from signal_engine.constants import ACTIVE_SIGNAL_TYPES, ALIGN_MOMENTUM_TYPE, RULE_INTERVALS
from signal_engine.patterns import rule_for_interval


class AlignMomentumRuleTests(TestCase):
    def test_only_new_1h_rule_is_active(self):
        self.assertEqual(ACTIVE_SIGNAL_TYPES, (ALIGN_MOMENTUM_TYPE,))
        self.assertEqual(RULE_INTERVALS, {ALIGN_MOMENTUM_TYPE: ("1h",)})
        signal_type, version, detector_cls = rule_for_interval("1h", ALIGN_MOMENTUM_TYPE)
        self.assertEqual(signal_type, ALIGN_MOMENTUM_TYPE)
        self.assertEqual(version, "1")
        self.assertIs(detector_cls, AlignMomentumDetector)
        with self.assertRaises(ValueError):
            rule_for_interval("15m", ALIGN_MOMENTUM_TYPE)
        with self.assertRaises(ValueError):
            rule_for_interval("4h", ALIGN_MOMENTUM_TYPE)

    def test_long_and_short_predicates(self):
        # Long: EMA21 > EMA55 > EMA144, StochRSI < 10, 0 < DIF < DEA
        self.assertEqual(align_momentum_direction(110, 105, 100, 9.9, 1.0, 2.0), "long")
        self.assertIsNone(align_momentum_direction(110, 105, 100, 10.0, 1.0, 2.0))
        self.assertIsNone(align_momentum_direction(105, 110, 100, 5.0, 1.0, 2.0))
        self.assertIsNone(align_momentum_direction(110, 105, 100, 5.0, -0.1, 2.0))
        self.assertIsNone(align_momentum_direction(110, 105, 100, 5.0, 2.5, 2.0))

        # Short: EMA21 < EMA55 < EMA144, StochRSI > 90, DEA < DIF < 0
        self.assertEqual(align_momentum_direction(90, 95, 100, 90.1, -1.0, -2.0), "short")
        self.assertIsNone(align_momentum_direction(90, 95, 100, 90.0, -1.0, -2.0))
        self.assertIsNone(align_momentum_direction(95, 90, 100, 95.0, -1.0, -2.0))
        self.assertIsNone(align_momentum_direction(90, 95, 100, 95.0, 0.1, -2.0))
        self.assertIsNone(align_momentum_direction(90, 95, 100, 95.0, -2.5, -2.0))

    def test_detector_state_round_trip(self):
        detector = AlignMomentumDetector("BTCUSDT", "1h")
        state = detector.to_state()
        restored = AlignMomentumDetector.from_state(state)
        self.assertEqual(restored.signal_type, ALIGN_MOMENTUM_TYPE)
        self.assertEqual(restored.rule_version, "1")
