"""5m ST6 (10, 6) flip first EMA144 touch or EMA55 touch + near-EMA144 (<= 0.3%) signal."""

from signal_engine.constants import ST_FLIP_DUAL_INTERVALS, ST_FLIP_DUAL_TYPE
from signal_engine.ema import SLOW
from signal_engine.ema_cross import EmaDetector
from signal_engine.indicators import SupertrendState

RULE_VERSION = "4"
SUPERTREND_PERIOD = 10
SUPERTREND_MULTIPLIER = 6
EMA144_NEAR_RATIO = 0.003
EMA_CROSS_FAST_BARS = 20
FIVE_MIN_MS = 300_000


def st_flip_dual_ema_ok(direction, ema21, ema55, ema144):
    if direction == "short":
        return ema21 < ema144 or (ema21 < ema55 and ema55 < ema144)
    if direction == "long":
        return ema21 > ema144 or (ema21 > ema55 and ema55 > ema144)
    return False


def touches_both_ema55_ema144(low, high, ema55, ema144):
    if low <= ema144 <= high:
        return True
    if not (low <= ema55 <= high):
        return False
    return ema144 > 0 and min(abs(low - ema144), abs(high - ema144)) <= ema144 * EMA144_NEAR_RATIO


class StFlipDualDetector(EmaDetector):
    signal_type = ST_FLIP_DUAL_TYPE
    rule_version = RULE_VERSION

    def reset(self):
        super().reset()
        self.trend = SupertrendState(period=SUPERTREND_PERIOD, multiplier=SUPERTREND_MULTIPLIER)
        self.pending_flip = None
        self.pending_ema_cross = None

    def evaluate(self, candle, fast, mid, slow):
        if self.interval not in ST_FLIP_DUAL_INTERVALS:
            return None
        previous = self.trend.direction if self.trend.atr is not None else None
        _, direction = self.trend.feed(candle)
        if previous is None or direction is None:
            return None
        if previous != direction:
            side = "long" if direction == "up" else "short"
            self.pending_ema_cross = None
            if fast is not None and slow is not None and (fast <= slow if side == "long" else fast >= slow):
                self.pending_flip = candle.open_time
            else:
                self.pending_flip = None
            return None
        if self.pending_flip is None or fast is None or mid is None or slow is None:
            return None

        side = "long" if direction == "up" else "short"
        if not st_flip_dual_ema_ok(side, fast, mid, slow):
            return None
        if self.pending_ema_cross is None:
            self.pending_ema_cross = candle.open_time
        if not touches_both_ema55_ema144(candle.low, candle.high, mid, slow):
            return None

        bars_since_cross = max(0, (candle.open_time - self.pending_ema_cross) // FIVE_MIN_MS)
        name = "5M ST6 翻转双触做多" if side == "long" else "5M ST6 翻转双触做空"
        hit = self.result(candle, side, name, SLOW, fast, mid, slow)
        hit["touch_levels"] = [55, 144]
        hit["supertrend_flip_time"] = self.pending_flip
        hit["supertrend_direction"] = direction
        hit["ema_cross_time"] = self.pending_ema_cross
        hit["bars_since_ema_cross"] = bars_since_cross
        hit["parameters"].update(
            supertrendPeriod=self.trend.period,
            supertrendMultiplier=self.trend.multiplier,
        )
        self.pending_flip = None
        self.pending_ema_cross = None
        return hit

    def to_state(self):
        return {
            **super().to_state(),
            "trend": self.trend.to_state(),
            "pending_flip": self.pending_flip,
            "pending_ema_cross": self.pending_ema_cross,
        }

    @classmethod
    def from_state(cls, state):
        detector = super().from_state(state)
        detector.trend = SupertrendState.from_state(state["trend"])
        detector.pending_flip = state["pending_flip"]
        detector.pending_ema_cross = state.get("pending_ema_cross")
        return detector
