"""1H EMA21/55/144 alignment with extreme StochRSI and MACD cross state."""

from signal_engine.constants import ALIGN_MOMENTUM_TYPE as SIGNAL_TYPE
from signal_engine.ema import SLOW
from signal_engine.ema55_touch import (
    K_PERIOD,
    MACD_FAST,
    MACD_SIGNAL,
    MACD_SLOW,
    RSI_PERIOD,
    STOCH_PERIOD,
    StochK,
)
from signal_engine.ema_cross import EmaDetector
from signal_engine.indicators import EMAState, finite

RULE_VERSION = "3"
STOCH_LOW = 10
STOCH_HIGH = 90
EMA144_NEAR_RATIO = 0.005
EMA_MAX_SPREAD_RATIO = 0.05


def touches_or_near_ema144(low, high, ema144, direction):
    if low <= ema144 <= high:
        return True
    extreme = low if direction == "long" else high
    return abs(extreme - ema144) <= ema144 * EMA144_NEAR_RATIO


def ema_spread_ok(ema21, ema144):
    return ema144 > 0 and abs(ema21 - ema144) <= ema144 * EMA_MAX_SPREAD_RATIO


def align_momentum_direction(low, high, ema21, ema55, ema144, k, dif, dea):
    if not ema_spread_ok(ema21, ema144):
        return None
    if ema21 > ema55 > ema144 and k < STOCH_LOW and 0 < dif < dea:
        return "long" if touches_or_near_ema144(low, high, ema144, "long") else None
    if ema21 < ema55 < ema144 and k > STOCH_HIGH and dea < dif < 0:
        return "short" if touches_or_near_ema144(low, high, ema144, "short") else None
    return None


class AlignMomentumDetector(EmaDetector):
    signal_type = SIGNAL_TYPE
    rule_version = RULE_VERSION

    def reset(self):
        super().reset()
        self.stoch = StochK()
        self.macd_fast = EMAState(MACD_FAST)
        self.macd_slow = EMAState(MACD_SLOW)
        self.signal = EMAState(MACD_SIGNAL)
        self.dif = None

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
        direction = align_momentum_direction(candle.low, candle.high, fast, mid, slow, k, self.dif, dea)
        if direction is None:
            return None
        name = "EMA 排列回调做多" if direction == "long" else "EMA 排列反弹做空"
        hit = self.result(candle, direction, name, SLOW, fast, mid, slow)
        hit.update(
            stoch_k=k,
            macd_dif=self.dif,
            macd_dea=dea,
            previous_dif=prev_dif,
            previous_dea=prev_dea,
        )
        hit["parameters"].update(
            rsi=RSI_PERIOD,
            stoch=STOCH_PERIOD,
            k=K_PERIOD,
            macdFast=MACD_FAST,
            macdSlow=MACD_SLOW,
            macdSignal=MACD_SIGNAL,
        )
        return hit

    def to_state(self):
        return {
            **super().to_state(),
            "stoch": self.stoch.to_state(),
            "dif": self.dif,
            "macd_fast": self.macd_fast.to_state(),
            "macd_slow": self.macd_slow.to_state(),
            "signal": self.signal.to_state(),
        }

    @classmethod
    def from_state(cls, state):
        detector = super().from_state(state)
        detector.stoch = StochK.from_state(state["stoch"])
        detector.dif = state["dif"]
        detector.macd_fast = EMAState.from_state(state["macd_fast"])
        detector.macd_slow = EMAState.from_state(state["macd_slow"])
        detector.signal = EMAState.from_state(state["signal"])
        return detector
