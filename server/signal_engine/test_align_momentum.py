from django.test import TestCase

from signal_engine.align_momentum import AlignMomentumDetector, align_momentum_direction
from signal_engine.constants import ACTIVE_SIGNAL_TYPES, ALIGN_MOMENTUM_TYPE, RULE_INTERVALS, ST_FLIP_DUAL_TYPE
from signal_engine.patterns import rule_for_interval


class AlignMomentumRuleTests(TestCase):
    def test_only_new_1h_rule_is_active(self):
        self.assertEqual(ACTIVE_SIGNAL_TYPES, (ALIGN_MOMENTUM_TYPE, ST_FLIP_DUAL_TYPE))
        self.assertEqual(RULE_INTERVALS, {ALIGN_MOMENTUM_TYPE: ("1h",), ST_FLIP_DUAL_TYPE: ("3m", "5m", "15m", "1h", "4h", "1d")})
        signal_type, version, detector_cls = rule_for_interval("1h", ALIGN_MOMENTUM_TYPE)
        self.assertEqual(signal_type, ALIGN_MOMENTUM_TYPE)
        self.assertEqual(version, "3")
        self.assertIs(detector_cls, AlignMomentumDetector)
        with self.assertRaises(ValueError):
            rule_for_interval("15m", ALIGN_MOMENTUM_TYPE)
        with self.assertRaises(ValueError):
            rule_for_interval("4h", ALIGN_MOMENTUM_TYPE)

    def test_long_and_short_predicates(self):
        # Long: EMA21 > EMA55 > EMA144, spread <= 5%, StochRSI < 10, 0 < DIF < DEA, touches EMA144 or low near EMA144 (<=0.5%)
        self.assertEqual(align_momentum_direction(100.4, 108, 104.5, 102, 100, 9.9, 1.0, 2.0), "long")  # near EMA144
        self.assertEqual(align_momentum_direction(99.5, 101, 104.5, 102, 100, 9.9, 1.0, 2.0), "long")  # touches EMA144
        self.assertIsNone(align_momentum_direction(101.5, 103, 104.5, 102, 100, 9.9, 1.0, 2.0))  # EMA55-only touch excluded
        self.assertIsNone(align_momentum_direction(100.6, 103, 104.5, 102, 100, 9.9, 1.0, 2.0))  # too far from EMA144
        self.assertIsNone(align_momentum_direction(99.5, 101, 105.5, 102, 100, 9.9, 1.0, 2.0))  # spread > 5% excluded
        self.assertIsNone(align_momentum_direction(100.4, 108, 104.5, 102, 100, 10.0, 1.0, 2.0))
        self.assertIsNone(align_momentum_direction(100.4, 108, 102, 104.5, 100, 5.0, 1.0, 2.0))
        self.assertIsNone(align_momentum_direction(100.4, 108, 104.5, 102, 100, 5.0, -0.1, 2.0))
        self.assertIsNone(align_momentum_direction(100.4, 108, 104.5, 102, 100, 5.0, 2.5, 2.0))

        # Short: EMA21 < EMA55 < EMA144, spread <= 5%, StochRSI > 90, DEA < DIF < 0, touches EMA144 or high near EMA144 (<=0.5%)
        self.assertEqual(align_momentum_direction(92, 99.6, 95.5, 98, 100, 90.1, -1.0, -2.0), "short")  # near EMA144
        self.assertEqual(align_momentum_direction(99, 100.5, 95.5, 98, 100, 90.1, -1.0, -2.0), "short")  # touches EMA144
        self.assertIsNone(align_momentum_direction(97, 98.5, 95.5, 98, 100, 90.1, -1.0, -2.0))  # EMA55-only touch excluded
        self.assertIsNone(align_momentum_direction(97, 99.4, 95.5, 98, 100, 90.1, -1.0, -2.0))  # too far from EMA144
        self.assertIsNone(align_momentum_direction(99, 100.5, 94.5, 98, 100, 90.1, -1.0, -2.0))  # spread > 5% excluded
        self.assertIsNone(align_momentum_direction(92, 99.6, 95.5, 98, 100, 90.0, -1.0, -2.0))
        self.assertIsNone(align_momentum_direction(92, 99.6, 98, 95.5, 100, 95.0, -1.0, -2.0))
        self.assertIsNone(align_momentum_direction(92, 99.6, 95.5, 98, 100, 95.0, 0.1, -2.0))
        self.assertIsNone(align_momentum_direction(92, 99.6, 95.5, 98, 100, 95.0, -2.5, -2.0))

    def test_detector_state_round_trip(self):
        detector = AlignMomentumDetector("BTCUSDT", "1h")
        state = detector.to_state()
        restored = AlignMomentumDetector.from_state(state)
        self.assertEqual(restored.signal_type, ALIGN_MOMENTUM_TYPE)
        self.assertEqual(restored.rule_version, "3")
