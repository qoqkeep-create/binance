"""Closed-candle body crossings of EMA55 and EMA144, filtered by EMA21 vs EMA144."""

from signal_engine.constants import EMA_CROSS_TYPE as SIGNAL_TYPE
from signal_engine.ema import FAST, INTERVAL_MS, MID, SLOW
from signal_engine.indicators import Candle, EMAState, finite

RULE_VERSION = "1"


def cross_direction(open_price, close_price, fast, mid, slow):
    # Compare both endpoints to the same bar's final EMAs. Wicks and equality do not cross.
    if fast < slow and open_price > max(mid, slow) and close_price < min(mid, slow):
        return "short"
    if fast > slow and open_price < min(mid, slow) and close_price > max(mid, slow):
        return "long"
    return None


class EmaDetector:
    """Shared closed-bar validation, EMA warmup and restart state for EMA-based rules."""

    def __init__(self, symbol, interval):
        self.symbol = symbol
        self.interval = interval
        self.duration = INTERVAL_MS[interval]
        self.last_open_time = None
        self.reset()

    def reset(self):
        self.emas = [EMAState(period) for period in (FAST, MID, SLOW)]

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

        fast, mid, slow = (calculator.feed(candle.close) for calculator in self.emas)
        if any(value is not None and not finite(value) for value in (fast, mid, slow)):
            self.reset()
            return None
        return self.evaluate(candle, fast, mid, slow)

    def evaluate(self, candle, fast, mid, slow):
        raise NotImplementedError

    def result(self, candle, direction, name, level, fast, mid, slow):
        return {
            "symbol": self.symbol, "interval": self.interval, "direction": direction,
            "signal_type": self.signal_type, "name": name,
            "rule_version": self.rule_version, "level": level, "score": 100, "price": candle.close,
            "trigger_time": candle.close_time, "trigger_open_time": candle.open_time,
            "ohlc": {"open": candle.open, "high": candle.high, "low": candle.low, "close": candle.close},
            "ema21": fast, "ema55": mid, "ema144": slow,
            "parameters": {"emaFast": FAST, "emaMid": MID, "emaSlow": SLOW},
        }

    def to_state(self):
        return {
            "rule_version": self.rule_version, "symbol": self.symbol, "interval": self.interval,
            "last_open_time": self.last_open_time, "emas": [item.to_state() for item in self.emas],
        }

    @classmethod
    def from_state(cls, state):
        if state["rule_version"] != cls.rule_version:
            raise ValueError("信号规则版本不匹配，须从原始行情重放")
        detector = cls(state["symbol"], state["interval"])
        detector.last_open_time = state["last_open_time"]
        detector.emas = [EMAState.from_state(item) for item in state["emas"]]
        return detector


class EmaCrossDetector(EmaDetector):
    signal_type = SIGNAL_TYPE
    rule_version = RULE_VERSION

    def evaluate(self, candle, fast, mid, slow):
        if slow is None:
            return None
        direction = cross_direction(candle.open, candle.close, fast, mid, slow)
        if direction is None:
            return None
        name = "阳线上穿双均线" if direction == "long" else "阴线下穿双均线"
        return self.result(candle, direction, name, SLOW, fast, mid, slow)
