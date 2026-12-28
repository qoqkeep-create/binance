"""ST6 (10, 6) flip first EMA144 touch or EMA55 touch + near-EMA144 (<= 0.3%) signal across 3m/5m/15m/1h/4h/1d."""

from signal_engine.constants import ST_FLIP_DUAL_INTERVALS, ST_FLIP_DUAL_TYPE
from signal_engine.ema import SLOW
from signal_engine.ema_cross import EmaDetector
from signal_engine.indicators import Candle, SupertrendState

RULE_VERSION = "6"
SUPERTREND_PERIOD = 10
SUPERTREND_MULTIPLIER = 6
EMA144_NEAR_RATIO = 0.003
PRE_FLIP_CROSS_MAX_BARS = 10
EMA_CROSS_FAST_BARS = 30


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
        self.prev_fast = None
        self.prev_slow = None
        self.last_cross_up = None
        self.last_cross_down = None
        self.first_pre_touch_long = None
        self.first_pre_touch_short = None

    def _emit(self, candle, side, direction, fast, mid, slow, flip_time, cross_time):
        bars_since_cross = max(0, (candle.open_time - cross_time) // self.duration)
        name = "ST6 翻转双触做多" if side == "long" else "ST6 翻转双触做空"
        hit = self.result(candle, side, name, SLOW, fast, mid, slow)
        hit["touch_levels"] = [55, 144]
        hit["supertrend_flip_time"] = flip_time
        hit["supertrend_direction"] = direction
        hit["ema_cross_time"] = cross_time
        hit["bars_since_ema_cross"] = bars_since_cross
        hit["parameters"].update(
            supertrendPeriod=self.trend.period,
            supertrendMultiplier=self.trend.multiplier,
        )
        return hit

    @staticmethod
    def _touch_snapshot(candle, fast, mid, slow, cross_time):
        return {
            "open_time": candle.open_time,
            "open": candle.open,
            "high": candle.high,
            "low": candle.low,
            "close": candle.close,
            "close_time": candle.close_time,
            "fast": fast,
            "mid": mid,
            "slow": slow,
            "cross_time": cross_time,
        }

    def evaluate(self, candle, fast, mid, slow):
        if self.interval not in ST_FLIP_DUAL_INTERVALS:
            return None
        if fast is not None and slow is not None:
            if self.prev_fast is not None and self.prev_slow is not None:
                if self.prev_fast <= self.prev_slow and fast > slow:
                    self.last_cross_up = candle.open_time
                    self.first_pre_touch_long = None
                elif self.prev_fast >= self.prev_slow and fast < slow:
                    self.last_cross_down = candle.open_time
                    self.first_pre_touch_short = None
            self.prev_fast = fast
            self.prev_slow = slow
            if mid is not None and touches_both_ema55_ema144(candle.low, candle.high, mid, slow):
                if fast > slow and self.last_cross_up is not None and self.first_pre_touch_long is None:
                    self.first_pre_touch_long = self._touch_snapshot(candle, fast, mid, slow, self.last_cross_up)
                elif fast < slow and self.last_cross_down is not None and self.first_pre_touch_short is None:
                    self.first_pre_touch_short = self._touch_snapshot(candle, fast, mid, slow, self.last_cross_down)

        previous = self.trend.direction if self.trend.atr is not None else None
        _, direction = self.trend.feed(candle)
        if previous is None or direction is None:
            return None
        if previous != direction:
            side = "long" if direction == "up" else "short"
            self.pending_flip = None
            self.pending_ema_cross = None
            if fast is not None and slow is not None:
                if (side == "long" and fast <= slow) or (side == "short" and fast >= slow):
                    self.pending_flip = candle.open_time
                else:
                    cross_time = self.last_cross_up if side == "long" else self.last_cross_down
                    if cross_time is not None and 0 <= candle.open_time - cross_time <= PRE_FLIP_CROSS_MAX_BARS * self.duration:
                        pre = self.first_pre_touch_long if side == "long" else self.first_pre_touch_short
                        if pre is not None and pre["cross_time"] == cross_time:
                            pre_candle = Candle(
                                pre["open_time"], pre["open"], pre["high"], pre["low"], pre["close"], pre["close_time"]
                            )
                            return self._emit(
                                pre_candle, side, direction, pre["fast"], pre["mid"], pre["slow"],
                                candle.open_time, cross_time,
                            )
                        self.pending_flip = candle.open_time
                        self.pending_ema_cross = cross_time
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

        hit = self._emit(candle, side, direction, fast, mid, slow, self.pending_flip, self.pending_ema_cross)
        self.pending_flip = None
        self.pending_ema_cross = None
        return hit

    def to_state(self):
        return {
            **super().to_state(),
            "trend": self.trend.to_state(),
            "pending_flip": self.pending_flip,
            "pending_ema_cross": self.pending_ema_cross,
            "prev_fast": self.prev_fast,
            "prev_slow": self.prev_slow,
            "last_cross_up": self.last_cross_up,
            "last_cross_down": self.last_cross_down,
            "first_pre_touch_long": self.first_pre_touch_long,
            "first_pre_touch_short": self.first_pre_touch_short,
        }

    @classmethod
    def from_state(cls, state):
        detector = super().from_state(state)
        detector.trend = SupertrendState.from_state(state["trend"])
        detector.pending_flip = state["pending_flip"]
        detector.pending_ema_cross = state.get("pending_ema_cross")
        detector.prev_fast = state.get("prev_fast")
        detector.prev_slow = state.get("prev_slow")
        detector.last_cross_up = state.get("last_cross_up")
        detector.last_cross_down = state.get("last_cross_down")
        detector.first_pre_touch_long = state.get("first_pre_touch_long")
        detector.first_pre_touch_short = state.get("first_pre_touch_short")
        return detector
