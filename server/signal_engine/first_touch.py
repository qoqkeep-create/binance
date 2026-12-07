"""First qualifying touch of each target EMA on closed bars within the ranked window after a Supertrend flip."""

from signal_engine.constants import FIRST_TOUCH_TYPE as SIGNAL_TYPE
from signal_engine.ema import FAST, INTERVAL_MS, MID, SLOW
from signal_engine.indicators import Candle, EMAState, SupertrendState, SUPERTREND_MULTIPLIER, SUPERTREND_PERIOD, finite

RULE_VERSION = "13"
LOOKBACK = 30
TOP_TEN_LOOKBACK = 100
ALTERNATE_MULTIPLIER = 3
ALTERNATE_INTERVALS = ("1h", "4h", "1d")


class FirstTouchDetector:
    def __init__(self, symbol, interval, *, multiplier=SUPERTREND_MULTIPLIER):
        self.symbol = symbol
        self.interval = interval
        self.duration = INTERVAL_MS[interval]
        self.multiplier = multiplier
        self.lookback = LOOKBACK
        self.last_open_time = None
        self.reset()
        self.alternate = (
            FirstTouchDetector(symbol, interval, multiplier=ALTERNATE_MULTIPLIER)
            if interval in ALTERNATE_INTERVALS and multiplier == SUPERTREND_MULTIPLIER else None
        )

    def set_universe(self, ranked_symbols):
        self.lookback = TOP_TEN_LOOKBACK if self.symbol in ranked_symbols[:10] else LOOKBACK
        if self.alternate is not None:
            self.alternate.lookback = self.lookback

    def reset(self):
        self.emas = [EMAState(period) for period in (FAST, MID, SLOW)]
        self.supertrend = SupertrendState(multiplier=self.multiplier)
        self.previous_direction = None
        self.flip_time = None
        self.triggered_levels = []

    def feed(self, row, *, now_ms):
        candle = Candle.from_row(row)
        primary = self._feed(candle, now_ms=now_ms)
        secondary = self.alternate._feed(candle, now_ms=now_ms) if self.alternate is not None else None
        matches = [hit for hit in (primary, secondary) if hit is not None]
        if not matches:
            return None
        # Both branches on the same candle use the same EMA direction filter.
        # Retain each flip and its targets even though the candle has one marker.
        hit = dict(matches[0])
        hit["supertrend_matches"] = [
            {"multiplier": match["parameters"]["supertrendMultiplier"],
             "flip_open_time": match["supertrend_flip_time"],
             "bars_since_flip": match["bars_since_flip"], "touch_levels": match["touch_levels"]}
            for match in matches
        ]
        levels = sorted({level for match in matches for level in match["touch_levels"]})
        hit["level"] = levels[-1]
        hit["touch_levels"] = levels
        hit["name"] = hit["name"].split(" ", 1)[0] + " " + "、".join(f"EMA{level}" for level in levels)
        return hit

    def _feed(self, candle, *, now_ms):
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
            self.triggered_levels = []
        elif direction not in ("up", "down"):
            self.flip_time = None
        self.previous_direction = direction
        if self.flip_time is None:
            return None
        bars = (candle.open_time - self.flip_time) // self.duration
        # Retain first touches through bar 100 even outside the top ten. A weekly
        # promotion must not revive an already touched EMA or lose a pending flip.
        if bars > TOP_TEN_LOOKBACK:
            self.flip_time = None
            return None
        if bars == 0 or fast is None or mid is None or slow is None:
            return None
        bullish = direction == "up"
        aligned = fast > mid if bullish else fast < mid
        if not aligned:
            return None
        targets = [(MID, mid)]
        if (fast > slow if bullish else fast < slow):
            targets.append((SLOW, slow))
        touch_levels = [level for level, value in targets
                        if level not in self.triggered_levels and candle.low <= value <= candle.high]
        if not touch_levels:
            return None
        self.triggered_levels.extend(touch_levels)
        if bars > self.lookback:
            return None
        target_name = "、".join(f"EMA{level}" for level in touch_levels)
        return {
            "symbol": self.symbol, "interval": self.interval, "direction": "long" if bullish else "short",
            "signal_type": SIGNAL_TYPE, "name": ("翻多首触 " if bullish else "翻空首触 ") + target_name,
            "rule_version": RULE_VERSION, "level": max(touch_levels), "touch_levels": touch_levels,
            "score": 100, "price": candle.close,
            "trigger_time": candle.close_time, "trigger_open_time": candle.open_time,
            "supertrend_flip_time": self.flip_time, "supertrend_flip_close_time": self.flip_time + self.duration - 1,
            "bars_since_flip": bars,
            "ohlc": {"open": candle.open, "high": candle.high, "low": candle.low, "close": candle.close},
            "ema21": fast, "ema55": mid, "ema144": slow, "ema_spread": max(fast, mid, slow) - min(fast, mid, slow),
            "parameters": {"emaFast": FAST, "emaMid": MID, "emaSlow": SLOW, "supertrendLookback": self.lookback,
                           "supertrendPeriod": SUPERTREND_PERIOD, "supertrendMultiplier": self.multiplier},
        }

    def to_state(self):
        state = {
            "rule_version": RULE_VERSION, "symbol": self.symbol, "interval": self.interval,
            "last_open_time": self.last_open_time, "previous_direction": self.previous_direction,
            "flip_time": self.flip_time, "emas": [item.to_state() for item in self.emas],
            "triggered_levels": list(self.triggered_levels),
            "supertrend": self.supertrend.to_state(),
        }
        if self.alternate is not None:
            state["alternate"] = self.alternate.to_state()
        return state

    @classmethod
    def from_state(cls, state, *, multiplier=SUPERTREND_MULTIPLIER):
        if state["rule_version"] != RULE_VERSION:
            raise ValueError("首触规则版本不匹配，须从原始行情重放")
        detector = cls(state["symbol"], state["interval"], multiplier=multiplier)
        detector.last_open_time = state["last_open_time"]
        detector.previous_direction = state["previous_direction"]
        detector.flip_time = state["flip_time"]
        detector.triggered_levels = list(state["triggered_levels"])
        detector.emas = [EMAState.from_state(item) for item in state["emas"]]
        detector.supertrend = SupertrendState.from_state(state["supertrend"])
        if detector.alternate is not None:
            detector.alternate = cls.from_state(state["alternate"], multiplier=ALTERNATE_MULTIPLIER)
        return detector
