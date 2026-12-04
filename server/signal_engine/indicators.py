"""Shared candle validation and incremental indicators for Japan signal scans."""

import math
from dataclasses import dataclass

from signal_engine.ema import ema, ema_next

SUPERTREND_PERIOD = 10
SUPERTREND_MULTIPLIER = 6


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


@dataclass(frozen=True)
class Candle:
    open_time: int
    open: float
    high: float
    low: float
    close: float
    close_time: int
    closed: bool = True

    @classmethod
    def from_row(cls, row):
        if isinstance(row, cls):
            return row
        return cls(row[0], *(float(value) for value in row[1:5]), row[5], *(row[6:7]))

    def valid(self, interval_ms):
        return (
            finite(self.open_time) and isinstance(self.open_time, int)
            and self.open_time % interval_ms == 0
            and self.close_time == self.open_time + interval_ms - 1
            and all(finite(value) for value in (self.open, self.high, self.low, self.close))
            and 0 < self.low <= min(self.open, self.close)
            and max(self.open, self.close) <= self.high
        )

    def completed(self, now_ms):
        return self.closed and self.close_time < now_ms


class SupertrendState:
    """Web 图表 Supertrend 的单根推进；批量与实时共用此状态机。"""

    def __init__(self, period=SUPERTREND_PERIOD, multiplier=SUPERTREND_MULTIPLIER):
        self.period, self.multiplier = period, multiplier
        self.trs = []
        self.atr = self.upper = self.lower = self.previous_close = None
        self.direction = "up"

    def feed(self, candle):
        previous_close = self.previous_close if self.previous_close is not None else candle.close
        self.previous_close = candle.close
        tr = max(candle.high - candle.low, abs(candle.high - previous_close), abs(candle.low - previous_close))
        if self.atr is None:
            self.trs.append(tr)
            if len(self.trs) < self.period:
                return None, None
            self.atr = sum(self.trs) / self.period
            self.trs = []
        else:
            self.atr = (self.atr * (self.period - 1) + tr) / self.period
        mid = (candle.high + candle.low) / 2
        basic_upper = mid + self.multiplier * self.atr
        basic_lower = mid - self.multiplier * self.atr
        previous_upper, previous_lower = self.upper, self.lower
        self.upper = basic_upper if self.upper is None or basic_upper < self.upper or previous_close > self.upper else self.upper
        self.lower = basic_lower if self.lower is None or basic_lower > self.lower or previous_close < self.lower else self.lower
        if previous_upper is not None and candle.close > previous_upper:
            self.direction = "up"
        elif previous_lower is not None and candle.close < previous_lower:
            self.direction = "down"
        value = self.lower if self.direction == "up" else self.upper
        if not all(finite(number) for number in (self.atr, self.upper, self.lower, value)):
            return None, None
        return value, self.direction

    def to_state(self):
        return {**self.__dict__, "trs": list(self.trs)}

    @classmethod
    def from_state(cls, state):
        result = cls()
        result.__dict__.update(state)
        return result


def supertrend(candles, period=SUPERTREND_PERIOD, multiplier=SUPERTREND_MULTIPLIER):
    """逐点复用 Web 图表现行 Supertrend 算法，输出显式多空语义。"""
    calculator = SupertrendState(period, multiplier)
    values, directions = [], []
    for candle in candles:
        value, direction = calculator.feed(candle)
        values.append(value)
        directions.append(direction)
    return values, directions


class EMAState:
    def __init__(self, period):
        self.period = period
        self.seed = []
        self.value = None

    def feed(self, close):
        if self.value is None:
            self.seed.append(close)
            if len(self.seed) == self.period:
                # The original implementation owns both the SMA seed and the
                # recurrence used below, rather than a second EMA formula.
                self.value = ema(self.seed, self.period)[0]
                self.seed = []
        else:
            self.value = ema_next(self.value, close, self.period)
        return self.value

    def to_state(self):
        return {"period": self.period, "seed": list(self.seed), "value": self.value}

    @classmethod
    def from_state(cls, state):
        result = cls(state["period"])
        result.seed, result.value = list(state["seed"]), state["value"]
        return result
