"""First qualifying EMA touch on closed bars 1 through 30 after a Supertrend flip."""

from signal_engine.ema import FAST, INTERVAL_MS, MID, SLOW
from signal_engine.indicators import Candle, EMAState, SupertrendState, SUPERTREND_MULTIPLIER, SUPERTREND_PERIOD, finite

SIGNAL_TYPE = "st-ema144-touch"
RULE_VERSION = "5"
LOOKBACK = 30


class FirstTouchDetector:
    def __init__(self, symbol, interval):
        self.symbol = symbol
        self.interval = interval
        self.duration = INTERVAL_MS[interval]
        self.last_open_time = None
        self.reset()

    def reset(self):
        self.emas = [EMAState(period) for period in (FAST, MID, SLOW)]
        self.supertrend = SupertrendState()
        self.previous_direction = None
        self.flip_time = None

    def feed(self, row, *, now_ms):
        candle = Candle.from_row(row)
        if not candle.completed(now_ms) or (self.last_open_time is not None and candle.open_time <= self.last_open_time):
            return None
        if self.last_open_time is not None and candle.open_time != self.last_open_time + self.duration:
            self.reset()
        self.last_open_time = candle.open_time
        if not candle.valid(self.duration):
            self.reset()
            return None

        trend, direction = self.supertrend.feed(candle)
        fast, mid, slow = (calculator.feed(candle.close) for calculator in self.emas)
        if (self.supertrend.atr is not None and trend is None) or any(
            value is not None and not finite(value) for value in (fast, mid, slow)
        ):
            self.reset()
            return None
        if (self.previous_direction, direction) in (("up", "down"), ("down", "up")):
            self.flip_time = candle.open_time
        elif direction not in ("up", "down"):
            self.flip_time = None
        self.previous_direction = direction
        if self.flip_time is None:
            return None
        bars = (candle.open_time - self.flip_time) // self.duration
        if bars > LOOKBACK:
            self.flip_time = None
            return None
        if bars == 0 or fast is None or mid is None or slow is None:
            return None
        bullish = direction == "up"
        aligned = fast > slow if bullish else fast < slow
        target = slow if bullish else mid
        if not aligned or not candle.low <= target <= candle.high:
            return None

        flip = self.flip_time
        self.flip_time = None
        return {
            "symbol": self.symbol, "interval": self.interval, "direction": "long" if bullish else "short",
            "signal_type": SIGNAL_TYPE, "name": "翻多首触 EMA144" if bullish else "翻空首触 EMA55", "rule_version": RULE_VERSION,
            "level": SLOW if bullish else MID, "score": 100, "price": candle.close,
            "trigger_time": candle.close_time, "trigger_open_time": candle.open_time,
            "supertrend_flip_time": flip, "supertrend_flip_close_time": flip + self.duration - 1,
            "bars_since_flip": bars,
            "ohlc": {"open": candle.open, "high": candle.high, "low": candle.low, "close": candle.close},
            "ema21": fast, "ema55": mid, "ema144": slow, "ema_spread": max(fast, mid, slow) - min(fast, mid, slow),
            "parameters": {"emaFast": FAST, "emaMid": MID, "emaSlow": SLOW, "supertrendLookback": LOOKBACK,
                           "supertrendPeriod": SUPERTREND_PERIOD, "supertrendMultiplier": SUPERTREND_MULTIPLIER},
        }

    def to_state(self):
        return {
            "rule_version": RULE_VERSION, "symbol": self.symbol, "interval": self.interval,
            "last_open_time": self.last_open_time, "previous_direction": self.previous_direction,
            "flip_time": self.flip_time, "emas": [item.to_state() for item in self.emas],
            "supertrend": self.supertrend.to_state(),
        }

    @classmethod
    def from_state(cls, state):
        if state["rule_version"] != RULE_VERSION:
            raise ValueError("首触规则版本不匹配，须从原始行情重放")
        detector = cls(state["symbol"], state["interval"])
        detector.last_open_time = state["last_open_time"]
        detector.previous_direction = state["previous_direction"]
        detector.flip_time = state["flip_time"]
        detector.emas = [EMAState.from_state(item) for item in state["emas"]]
        detector.supertrend = SupertrendState.from_state(state["supertrend"])
        return detector
