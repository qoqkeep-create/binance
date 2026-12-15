"""One EMA55 contact per confirmed ST6 reversal, independently on 3m and 5m."""

from signal_engine.constants import ST_FLIP_TYPE, ST_FLIP_INTERVALS
from signal_engine.ema import MID
from signal_engine.ema_cross import EmaDetector
from signal_engine.indicators import SupertrendState


class FlipTouchDetector(EmaDetector):
    signal_type = ST_FLIP_TYPE
    rule_version = "1"

    def reset(self):
        super().reset()
        self.trend = SupertrendState(period=10, multiplier=6)
        self.pending_flip = None

    def evaluate(self, candle, fast, mid, slow):
        if self.interval not in ST_FLIP_INTERVALS:
            return None
        # The initial ATR seed has a default direction. It is not a reversal.
        previous = self.trend.direction if self.trend.atr is not None else None
        _, direction = self.trend.feed(candle)
        if previous is None or direction is None:
            return None
        if previous != direction:
            self.pending_flip = candle.open_time
            return None
        if self.pending_flip is None or mid is None or not candle.low <= mid <= candle.high:
            return None

        side = "long" if direction == "up" else "short"
        hit = self.result(candle, side, "ST6 翻转首触 EMA55", MID, fast, mid, slow)
        hit["supertrend_flip_time"] = self.pending_flip
        hit["supertrend_direction"] = direction
        hit["parameters"].update(supertrendPeriod=self.trend.period, supertrendMultiplier=self.trend.multiplier)
        self.pending_flip = None
        return hit

    def to_state(self):
        return {**super().to_state(), "trend": self.trend.to_state(), "pending_flip": self.pending_flip}

    @classmethod
    def from_state(cls, state):
        detector = super().from_state(state)
        detector.trend = SupertrendState.from_state(state["trend"])
        detector.pending_flip = state["pending_flip"]
        return detector
