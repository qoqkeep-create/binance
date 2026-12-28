"""ST6 (10, 6) flip first EMA144 touch or EMA55 touch + near-EMA144 (<= 0.3%) signal across 3m/5m/15m/1h/4h/1d."""

from signal_engine.constants import ST_FLIP_DUAL_INTERVALS, ST_FLIP_DUAL_TYPE
from signal_engine.ema import SLOW
from signal_engine.ema_cross import EmaDetector
from signal_engine.indicators import SupertrendState

RULE_VERSION = "9"
SUPERTREND_PERIOD = 10
SUPERTREND_MULTIPLIER = 6
EMA144_NEAR_RATIO = 0.003
PRE_FLIP_CROSS_MAX_BARS = 10
EMA_CROSS_MAX_BARS = 30


def st_flip_dual_ema_ok(direction, ema21, ema55, ema144):
    if direction == "short":
        return ema21 < ema144 or (ema21 < ema55 and ema55 < ema144)
    if direction == "long":
        return ema21 > ema144 or (ema21 > ema55 and ema55 > ema144)
    return False


def touches_ema55_and_ema144(low, high, ema55, ema144):
    if not (low <= ema55 <= high):
        return False
    if low <= ema144 <= high:
        return True
    return ema144 > 0 and min(abs(low - ema144), abs(high - ema144)) <= ema144 * EMA144_NEAR_RATIO


def touches_both_ema55_ema144(low, high, ema55, ema144):
    return (low <= ema144 <= high) or touches_ema55_and_ema144(low, high, ema55, ema144)


class StFlipDualDetector(EmaDetector):
    signal_type = ST_FLIP_DUAL_TYPE
    rule_version = RULE_VERSION

    def reset(self):
        super().reset()
        self.trend = SupertrendState(period=SUPERTREND_PERIOD, multiplier=SUPERTREND_MULTIPLIER)
        self.pending_flip = None
        self.pending_ema_cross = None
        self.fired_144 = False
        self.prev_fast = None
        self.prev_slow = None
        self.last_cross_up = None
        self.last_cross_down = None

    def _emit(self, candle, side, direction, fast, mid, slow, flip_time, cross_time, touch_levels):
        bars_since_cross = max(0, (candle.open_time - cross_time) // self.duration)
        name = "ST6 翻转双触做多" if side == "long" else "ST6 翻转双触做空"
        hit = self.result(candle, side, name, SLOW, fast, mid, slow)
        hit["touch_levels"] = touch_levels
        hit["supertrend_flip_time"] = flip_time
        hit["supertrend_direction"] = direction
        hit["ema_cross_time"] = cross_time
        hit["bars_since_ema_cross"] = bars_since_cross
        hit["parameters"].update(
            supertrendPeriod=self.trend.period,
            supertrendMultiplier=self.trend.multiplier,
        )
        return hit

    def evaluate(self, candle, fast, mid, slow):
        if self.interval not in ST_FLIP_DUAL_INTERVALS:
            return None
        if fast is not None and slow is not None:
            if self.prev_fast is not None and self.prev_slow is not None:
                if self.prev_fast <= self.prev_slow and fast > slow:
                    self.last_cross_up = candle.open_time
                elif self.prev_fast >= self.prev_slow and fast < slow:
                    self.last_cross_down = candle.open_time
            self.prev_fast = fast
            self.prev_slow = slow

        previous = self.trend.direction if self.trend.atr is not None else None
        _, direction = self.trend.feed(candle)
        if previous is None or direction is None:
            return None
        if previous != direction:
            side = "long" if direction == "up" else "short"
            self.pending_flip = None
            self.pending_ema_cross = None
            self.fired_144 = False
            if fast is not None and slow is not None:
                if (side == "long" and fast <= slow) or (side == "short" and fast >= slow):
                    self.pending_flip = candle.open_time
                    return None
                cross_time = self.last_cross_up if side == "long" else self.last_cross_down
                if cross_time is not None and 0 <= candle.open_time - cross_time <= PRE_FLIP_CROSS_MAX_BARS * self.duration:
                    self.pending_flip = candle.open_time
                    self.pending_ema_cross = cross_time
                else:
                    return None
            else:
                return None
        if self.pending_flip is None or fast is None or mid is None or slow is None:
            return None

        side = "long" if direction == "up" else "short"
        if not st_flip_dual_ema_ok(side, fast, mid, slow):
            return None
        if self.pending_ema_cross is None:
            self.pending_ema_cross = candle.open_time
        bars_since_cross = max(0, (candle.open_time - self.pending_ema_cross) // self.duration)
        if bars_since_cross > EMA_CROSS_MAX_BARS:
            self.pending_flip = None
            self.pending_ema_cross = None
            self.fired_144 = False
            return None

        dual_hit = touches_ema55_and_ema144(candle.low, candle.high, mid, slow)
        if dual_hit:
            hit = self._emit(candle, side, direction, fast, mid, slow, self.pending_flip, self.pending_ema_cross, [55, 144])
            self.pending_flip = None
            self.pending_ema_cross = None
            self.fired_144 = False
            return hit

        if not self.fired_144 and (candle.low <= slow <= candle.high):
            self.fired_144 = True
            return self._emit(candle, side, direction, fast, mid, slow, self.pending_flip, self.pending_ema_cross, [144])

        return None

    def to_state(self):
        return {
            **super().to_state(),
            "trend": self.trend.to_state(),
            "pending_flip": self.pending_flip,
            "pending_ema_cross": self.pending_ema_cross,
            "fired_144": self.fired_144,
            "prev_fast": self.prev_fast,
            "prev_slow": self.prev_slow,
            "last_cross_up": self.last_cross_up,
            "last_cross_down": self.last_cross_down,
        }

    @classmethod
    def from_state(cls, state):
        detector = super().from_state(state)
        detector.trend = SupertrendState.from_state(state["trend"])
        detector.pending_flip = state["pending_flip"]
        detector.pending_ema_cross = state.get("pending_ema_cross")
        detector.fired_144 = bool(state.get("fired_144", False))
        detector.prev_fast = state.get("prev_fast")
        detector.prev_slow = state.get("prev_slow")
        detector.last_cross_up = state.get("last_cross_up")
        detector.last_cross_down = state.get("last_cross_down")
        return detector
