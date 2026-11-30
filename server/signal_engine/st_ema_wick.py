"""翻多长影回踩：只识别已收盘形态，不执行或发送交易。

EMA 复用本应用的 SMA 种子 EMA。Supertrend 是 Web 图表
``chartIndicators.ts`` 中现有算法的 Python 对等实现：Wilder ATR 的 SMA
种子、前一根最终轨翻转、当前默认 10 × 6，语义方向为 up/down。
公共规则不读取某个用户的图表偏好。

调用方必须从同一固定历史起点提供前缀（或持久化等价指标状态），不能用
移动的短窗口重新播种 EMA/ATR。历史与实时都通过 candidate_at 判断。
"""

import math
import time
from dataclasses import asdict, dataclass
from typing import Mapping, Optional, Sequence

from signal_engine.ema import FAST, INTERVAL_MS, MID, SLOW, ema, ema_next

SIGNAL_TYPE = "st-ema-wick-pullback"
SIGNAL_NAME = "翻多长影回踩"
RULE_VERSION = "1"
SUPERTREND_PERIOD = 10
SUPERTREND_MULTIPLIER = 6


@dataclass(frozen=True)
class RuleParameters:
    supertrendLookback: int = 20
    emaCrossLookback: int = 30
    emaSlopeLookback: int = 3
    maxEmaSpreadRangeRatio: float = 0.50
    minLowerWickRangeRatio: float = 0.40
    minLowerWickBodyRatio: float = 1.50


DEFAULT_PARAMETERS = RuleParameters()


def _parameters(value):
    result = RuleParameters(**value) if isinstance(value, Mapping) else value
    if not isinstance(result, RuleParameters):
        raise ValueError("信号参数必须为 RuleParameters 或参数字典")
    for name in ("supertrendLookback", "emaCrossLookback", "emaSlopeLookback"):
        number = getattr(result, name)
        if isinstance(number, bool) or not isinstance(number, int) or number < 1:
            raise ValueError(f"{name} 必须为正整数")
    for name in ("maxEmaSpreadRangeRatio", "minLowerWickRangeRatio", "minLowerWickBodyRatio"):
        number = getattr(result, name)
        if not _finite(number) or number < 0:
            raise ValueError(f"{name} 必须为非负有限数")
    return result


def _finite(value):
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
            _finite(self.open_time) and isinstance(self.open_time, int)
            and self.open_time % interval_ms == 0
            and self.close_time == self.open_time + interval_ms - 1
            and all(_finite(value) for value in (self.open, self.high, self.low, self.close))
            and 0 < self.low <= min(self.open, self.close)
            and max(self.open, self.close) <= self.high
        )

    def completed(self, now_ms):
        return self.closed and self.close_time < now_ms


@dataclass(frozen=True)
class IndicatorSeries:
    ema21: Sequence[Optional[float]]
    ema55: Sequence[Optional[float]]
    ema144: Sequence[Optional[float]]
    supertrend: Sequence[Optional[float]]
    direction: Sequence[Optional[str]]


class _SupertrendState:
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
        if not all(_finite(number) for number in (self.atr, self.upper, self.lower, value)):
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
    calculator = _SupertrendState(period, multiplier)
    values, directions = [], []
    for candle in candles:
        value, direction = calculator.feed(candle)
        values.append(value)
        directions.append(direction)
    return values, directions


def build_indicators(candles):
    """输入为一个有效、连续、已收盘的 Candle 段；每个数组与蜡烛精确对齐。"""
    candles = [Candle.from_row(row) for row in candles]
    closes = [candle.close for candle in candles]

    def aligned(period):
        calculated = ema(closes, period)
        return [None] * len(closes) if calculated is None else [None] * (period - 1) + calculated

    values, directions = supertrend(candles)
    return IndicatorSeries(aligned(FAST), aligned(MID), aligned(SLOW), values, directions)


def candidate_at(symbol, interval, candles, index, indicators, *, now_ms=None, parameters=DEFAULT_PARAMETERS, _validated=False):
    """判断单根候选；只访问 <= index 的值，不消费翻多事件。

    indicators 可注入以独立验收规则边界。生产由 build_indicators 生成。
    最早候选去重由 wick_hits 完成，普通 EMA144 触碰不改变任何状态。
    """
    params = _parameters(parameters)
    duration = INTERVAL_MS[interval]
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    earliest = max(SLOW - 1, MID - 1 + params.emaCrossLookback, MID - 1 + params.emaSlopeLookback)
    if index < earliest or index >= len(candles):
        return None
    candle = Candle.from_row(candles[index])
    if not candle.valid(duration) or not candle.completed(now_ms):
        return None
    # A missing or unfinished candle in the required observation prefix cannot
    # create an apparent crossover/flip or silently bridge an unavailable bar.
    start = max(0, index - max(params.supertrendLookback + 1, params.emaCrossLookback, params.emaSlopeLookback))
    if not _validated:
        for position in range(start, index + 1):
            row = Candle.from_row(candles[position])
            if not row.valid(duration) or not row.completed(now_ms):
                return None
            if position > start and row.open_time != Candle.from_row(candles[position - 1]).open_time + duration:
                return None
    arrays = (indicators.ema21, indicators.ema55, indicators.ema144, indicators.supertrend, indicators.direction)
    if any(len(array) <= index for array in arrays):
        return None
    if (indicators.direction[index] != "up" or indicators.direction[index - 1] == "down"
            or not _finite(indicators.supertrend[index])):
        return None
    flip = None
    for position in range(index - 1, max(0, index - params.supertrendLookback) - 1, -1):
        if position < 1:
            break
        if indicators.direction[position] == "up" and indicators.direction[position - 1] == "down":
            if _finite(indicators.supertrend[position]) and _finite(indicators.supertrend[position - 1]):
                flip = position
            break
    if flip is None:
        return None
    # Full crossover window including its immediately preceding EMA values.
    cross_start = index - params.emaCrossLookback + 1
    if any(not _finite(series[position]) for series in (indicators.ema21, indicators.ema55)
           for position in range(cross_start - 1, index + 1)):
        return None
    crossed = any(
        indicators.ema21[position - 1] <= indicators.ema55[position - 1]
        and indicators.ema21[position] > indicators.ema55[position]
        for position in range(cross_start, index + 1)
    )
    if not crossed:
        return None
    e21, e55, e144 = (series[index] for series in (indicators.ema21, indicators.ema55, indicators.ema144))
    slope21, slope55 = (series[index - params.emaSlopeLookback] for series in (indicators.ema21, indicators.ema55))
    if not all(_finite(value) for value in (e21, e55, e144, slope21, slope55)):
        return None
    if not (e21 > slope21 and e55 > slope55 and e21 > e55 and e21 >= e144):
        return None
    amplitude = candle.high - candle.low
    body = abs(candle.close - candle.open)
    lower_wick = min(candle.open, candle.close) - candle.low
    spread = max(e21, e55, e144) - min(e21, e55, e144)
    if not all(_finite(value) for value in (amplitude, body, lower_wick, spread)) or amplitude <= 0:
        return None
    if spread > amplitude * params.maxEmaSpreadRangeRatio:
        return None
    if lower_wick < amplitude * params.minLowerWickRangeRatio or lower_wick < body * params.minLowerWickBodyRatio:
        return None
    if not candle.low <= e144 <= candle.high:
        return None
    flip_candle = Candle.from_row(candles[flip])
    return {
        "symbol": symbol, "interval": interval, "direction": "long",
        "signal_type": SIGNAL_TYPE, "name": SIGNAL_NAME, "rule_version": RULE_VERSION,
        "level": SLOW, "price": candle.close, "trigger_time": candle.close_time,
        "trigger_open_time": candle.open_time,
        "supertrend_flip_time": flip_candle.open_time,
        "supertrend_flip_close_time": flip_candle.close_time,
        "ohlc": {"open": candle.open, "high": candle.high, "low": candle.low, "close": candle.close},
        "ema21": e21, "ema55": e55, "ema144": e144,
        "ema_spread": spread, "lower_wick_range_ratio": lower_wick / amplitude,
        "parameters": asdict(params),
        "supertrend_parameters": {"period": SUPERTREND_PERIOD, "multiplier": SUPERTREND_MULTIPLIER},
        "score": 100,
    }


class _EMAState:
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


class WickDetector:
    """可持久化的同币同周期增量检测器；feed 与批量扫描没有分叉计算逻辑。"""

    STATE_VERSION = 1

    def __init__(self, symbol, interval, *, parameters=DEFAULT_PARAMETERS):
        self.symbol, self.interval = symbol, interval
        self.parameters = _parameters(parameters)
        self.duration = INTERVAL_MS[interval]
        self.last_open_time = None
        self._restart()

    def _restart(self):
        self._emas = [_EMAState(period) for period in (FAST, MID, SLOW)]
        self._st = _SupertrendState()
        self.candles = []
        self.indicators = IndicatorSeries([], [], [], [], [])
        self._sample_count = 0
        self._last_flip_index = None
        self._consumed_flip_time = None
        self._previous_direction = None

    def feed(self, row, *, now_ms=None):
        candle = Candle.from_row(row)
        now_ms = int(time.time() * 1000) if now_ms is None else now_ms
        if not candle.completed(now_ms):
            return None
        if self.last_open_time is not None and candle.open_time <= self.last_open_time:
            return None
        if not candle.valid(self.duration):
            self._restart()
            if _finite(candle.open_time):
                self.last_open_time = candle.open_time
            return None
        if self.last_open_time is not None and candle.open_time != self.last_open_time + self.duration:
            self._restart()
        self.last_open_time = candle.open_time
        self._sample_count += 1
        ema_values = [calculator.feed(candle.close) for calculator in self._emas]
        st_value, direction = self._st.feed(candle)
        if (any(value is not None and not _finite(value) for value in ema_values)
                or (self._st.atr is not None and st_value is None)):
            # Finite OHLC can still overflow an intermediate indicator value.
            # Do not persist NaN/Infinity or carry that seed into later bars.
            self._restart()
            return None
        if direction == "up" and self._previous_direction == "down":
            self._last_flip_index = self._sample_count - 1
        self._previous_direction = direction
        self.candles.append(candle)
        for series, value in zip(
            (self.indicators.ema21, self.indicators.ema55, self.indicators.ema144,
             self.indicators.supertrend, self.indicators.direction),
            (*ema_values, st_value, direction),
        ):
            series.append(value)
        capacity = max(SLOW, MID + self.parameters.emaCrossLookback,
                       MID + self.parameters.emaSlopeLookback,
                       self.parameters.supertrendLookback + 2)
        if len(self.candles) > capacity:
            self.candles.pop(0)
            for series in (self.indicators.ema21, self.indicators.ema55, self.indicators.ema144,
                           self.indicators.supertrend, self.indicators.direction):
                series.pop(0)
        if direction != "up" or self._last_flip_index is None:
            return None
        distance = self._sample_count - 1 - self._last_flip_index
        if not 1 <= distance <= self.parameters.supertrendLookback:
            return None
        flip_time = candle.open_time - distance * self.duration
        if flip_time == self._consumed_flip_time:
            return None
        hit = candidate_at(self.symbol, self.interval, self.candles, len(self.candles) - 1,
                           self.indicators, now_ms=now_ms, parameters=self.parameters, _validated=True)
        if hit is not None:
            self._consumed_flip_time = hit["supertrend_flip_time"]
        return hit

    def to_state(self):
        """仅返回 JSON 类型；保存精确浮点状态，恢复时不从移动窗口重新播种。"""
        return {
            "state_version": self.STATE_VERSION, "rule_version": RULE_VERSION,
            "symbol": self.symbol, "interval": self.interval,
            "parameters": asdict(self.parameters),
            "last_open_time": self.last_open_time, "sample_count": self._sample_count,
            "last_flip_index": self._last_flip_index, "consumed_flip_time": self._consumed_flip_time,
            "previous_direction": self._previous_direction,
            "emas": [calculator.to_state() for calculator in self._emas],
            "supertrend": self._st.to_state(),
            "candles": [asdict(candle) for candle in self.candles],
            "indicators": asdict(self.indicators),
        }

    @classmethod
    def from_state(cls, state):
        if state.get("state_version") != cls.STATE_VERSION or state.get("rule_version") != RULE_VERSION:
            raise ValueError("不兼容的形态检测状态，须从原历史起点重放")
        result = cls(state["symbol"], state["interval"], parameters=state["parameters"])
        result.last_open_time = state["last_open_time"]
        result._sample_count = state["sample_count"]
        result._last_flip_index = state["last_flip_index"]
        result._consumed_flip_time = state["consumed_flip_time"]
        result._previous_direction = state["previous_direction"]
        result._emas = [_EMAState.from_state(item) for item in state["emas"]]
        result._st = _SupertrendState.from_state(state["supertrend"])
        result.candles = [Candle(**item) for item in state["candles"]]
        result.indicators = IndicatorSeries(**{name: list(values) for name, values in state["indicators"].items()})
        return result


def wick_hits(symbol, interval, rows, *, now_ms=None, parameters=DEFAULT_PARAMETERS):
    """返回每次翻多事件的第一根候选（时间升序），重复扫描得到相同结果。

    rows: (open_time_ms, open, high, low, close, close_time_ms)，亦支持 Candle。
    无效线/缺口使 EMA 和 Supertrend 重新预热；未收盘线不产生正式信号。
    """
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    ordered = sorted((Candle.from_row(row) for row in rows), key=lambda candle: candle.open_time)
    detector = WickDetector(symbol, interval, parameters=parameters)
    hits = []
    for candle in ordered:
        hit = detector.feed(candle, now_ms=now_ms)
        if hit is not None:
            hits.append(hit)
    return hits
