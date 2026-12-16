"""EMA55 or EMA144 contact while MACD remains in the required state."""

from signal_engine.constants import EMA55_TOUCH_TYPE as SIGNAL_TYPE
from signal_engine.ema import MID, SLOW
from signal_engine.ema_cross import EmaDetector
from signal_engine.indicators import EMAState, finite

RULE_VERSION = "3"
TOUCH_GAP_BARS = 10
RSI_PERIOD = 14
STOCH_PERIOD = 14
K_PERIOD = 3
MACD_FAST, MACD_SLOW, MACD_SIGNAL = 12, 26, 9


def touch_direction(low, high, ema21, ema55, ema144, k, dif, dea):
    if not (low <= ema55 <= high or low <= ema144 <= high):
        return None
    if ema21 < ema144 and k > 80 and dea < dif < 0:
        return "short"
    if ema21 > ema144 and k < 20 and 0 < dif < dea:
        return "long"
    return None


class StochK:
    """The Web chart's RSI seed, 14-point stochastic range and 3-point %K smoothing."""

    def __init__(self):
        self.previous = None
        self.gain = self.loss = 0.0
        self.count = 0
        self.rsi = []
        self.raw = []

    def feed(self, close):
        previous, self.previous = self.previous, close
        if previous is None:
            return None
        change = close - previous
        up, down = max(0.0, change), max(0.0, -change)
        if self.count < RSI_PERIOD:
            # chartIndicators.ts seeds with sums and starts smoothing on the next bar.
            self.gain += up
            self.loss += down
            self.count += 1
            if self.count < RSI_PERIOD:
                return None
        else:
            self.gain = (self.gain * (RSI_PERIOD - 1) + up) / RSI_PERIOD
            self.loss = (self.loss * (RSI_PERIOD - 1) + down) / RSI_PERIOD
        if self.loss == 0:
            value = 100.0 if self.gain else 50.0
        else:
            value = 100 - 100 / (1 + self.gain / self.loss)
        self.rsi = [*self.rsi, value][-STOCH_PERIOD:]
        if len(self.rsi) < STOCH_PERIOD:
            return None
        low, high = min(self.rsi), max(self.rsi)
        raw = 50.0 if low == high else (value - low) / (high - low) * 100
        self.raw = [*self.raw, raw][-K_PERIOD:]
        return sum(self.raw) / K_PERIOD if len(self.raw) == K_PERIOD else None

    def to_state(self):
        return {"previous": self.previous, "gain": self.gain, "loss": self.loss, "count": self.count,
                "rsi": list(self.rsi), "raw": list(self.raw)}

    @classmethod
    def from_state(cls, state):
        result = cls()
        for key in result.to_state():
            setattr(result, key, state[key])
        return result


class Ema55TouchDetector(EmaDetector):
    signal_type = SIGNAL_TYPE
    rule_version = RULE_VERSION

    def reset(self):
        super().reset()
        self.stoch = StochK()
        self.macd_fast = EMAState(MACD_FAST)
        self.macd_slow = EMAState(MACD_SLOW)
        self.signal = EMAState(MACD_SIGNAL)
        self.dif = None
        self.last_touches = {}

    def fresh_touches(self, candle, direction, mid, slow):
        levels = []
        for period, price in ((MID, mid), (SLOW, slow)):
            if not candle.low <= price <= candle.high:
                continue
            key = f"{direction}:{period}"
            last = self.last_touches.get(key)
            if last is not None and candle.open_time - last < TOUCH_GAP_BARS * self.duration:
                continue
            self.last_touches[key] = candle.open_time
            levels.append(period)
        return levels

    def evaluate(self, candle, fast, mid, slow):
        k = self.stoch.feed(candle.close)
        prev_dif, prev_dea = self.dif, self.signal.value
        a, b = self.macd_fast.feed(candle.close), self.macd_slow.feed(candle.close)
        if b is None:
            return None
        self.dif = a - b
        dea = self.signal.feed(self.dif)
        if any(x is not None and not finite(x) for x in (k, self.dif, dea)):
            self.reset()
            return None
        if slow is None or k is None or dea is None:
            return None
        direction = touch_direction(candle.low, candle.high, fast, mid, slow, k, self.dif, dea)
        if direction is None:
            return None
        levels = self.fresh_touches(candle, direction, mid, slow)
        if not levels:
            return None
        lines = "EMA" + "/".join(map(str, levels))
        name = f"{lines} 水上死叉做多" if direction == "long" else f"{lines} 水下金叉做空"
        hit = self.result(candle, direction, name, levels[0], fast, mid, slow)
        hit["touch_levels"] = levels
        hit.update(stoch_k=k, macd_dif=self.dif, macd_dea=dea, previous_dif=prev_dif, previous_dea=prev_dea)
        hit["parameters"].update(rsi=RSI_PERIOD, stoch=STOCH_PERIOD, k=K_PERIOD,
                                 macdFast=MACD_FAST, macdSlow=MACD_SLOW, macdSignal=MACD_SIGNAL)
        return hit

    def to_state(self):
        return {**super().to_state(), "last_touches": dict(self.last_touches), "stoch": self.stoch.to_state(), "dif": self.dif,
                "macd_fast": self.macd_fast.to_state(), "macd_slow": self.macd_slow.to_state(),
                "signal": self.signal.to_state()}

    @classmethod
    def from_state(cls, state):
        detector = super().from_state(state)
        detector.last_touches = dict(state["last_touches"])
        detector.stoch = StochK.from_state(state["stoch"])
        detector.dif = state["dif"]
        detector.macd_fast = EMAState.from_state(state["macd_fast"])
        detector.macd_slow = EMAState.from_state(state["macd_slow"])
        detector.signal = EMAState.from_state(state["signal"])
        return detector
