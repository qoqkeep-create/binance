"""3m EMA55 retests against the closed 15m trend."""

from datetime import timedelta

from market_stream.core import INTERVAL_MS
from market_stream.models import MarketCandle
from signal_engine.constants import REVERSAL_BACKGROUND, REVERSAL_INTERVAL, REVERSAL_TYPE, WARMUP_BARS
from signal_engine.ema import FAST, MID, SLOW
from signal_engine.indicators import Candle, EMAState, SupertrendState, SUPERTREND_MULTIPLIER, SUPERTREND_PERIOD

RULE_VERSION = "2"
DURATION = INTERVAL_MS[REVERSAL_INTERVAL]
BACKGROUND_DURATION = INTERVAL_MS[REVERSAL_BACKGROUND]
DAY_MS = timedelta(days=1) // timedelta(milliseconds=1)


def background_open_time(close_time):
    return (close_time + 1) // BACKGROUND_DURATION * BACKGROUND_DURATION - BACKGROUND_DURATION


class MultiframeReversalDetector:
    def __init__(self, symbol, interval):
        self.symbol, self.interval = symbol, interval
        self.last_open_time = None
        self.background = {}
        self.reset()

    def reset(self):
        self.emas = [EMAState(period) for period in (FAST, MID, SLOW)]
        self.supertrend = SupertrendState()
        self.previous_alignment = None
        self.previous_direction = None
        self.background_direction = None
        self.alignment_signaled = False
        self.alignment_time = None
        self.flip_time = None

    def prepare(self, rows):
        self.background = {}
        if not rows:
            return
        start = background_open_time(rows[0][-1])
        end = background_open_time(rows[-1][-1])
        first_day = start // DAY_MS * DAY_MS
        warmup = WARMUP_BARS * BACKGROUND_DURATION
        candles = [Candle.from_row(row) for row in MarketCandle.objects.filter(
            symbol=self.symbol, interval=REVERSAL_BACKGROUND,
            open_time__gte=first_day - warmup, open_time__lte=end,
        ).order_by("open_time").values_list("open_time", "open_price", "high_price", "low_price", "close_price", "close_time")]
        # Anchor each day's context to the same available history, independent
        # of page size, activation time and whether this is a live read.
        for day in range(first_day, end + 1, DAY_MS):
            trend = SupertrendState()
            previous = None
            lower = day - warmup
            upper = min(end, day + DAY_MS - 1)
            for candle in candles:
                if candle.open_time < lower:
                    continue
                if candle.open_time > upper:
                    break
                if previous is not None and candle.open_time != previous + BACKGROUND_DURATION:
                    trend = SupertrendState()
                previous = candle.open_time
                if not candle.valid(BACKGROUND_DURATION):
                    trend = SupertrendState()
                    continue
                _, direction = trend.feed(candle)
                if candle.open_time >= max(day, start):
                    self.background[candle.open_time] = direction

    def background_available(self, row):
        return background_open_time(row[-1]) in self.background

    def feed(self, row, *, now_ms):
        candle = Candle.from_row(row)
        if not candle.completed(now_ms) or (self.last_open_time is not None and candle.open_time <= self.last_open_time):
            return None
        if self.last_open_time is not None and candle.open_time != self.last_open_time + DURATION:
            self.reset()
        self.last_open_time = candle.open_time
        if not candle.valid(DURATION):
            self.reset()
            return None

        fast, mid, slow = (indicator.feed(candle.close) for indicator in self.emas)
        _, direction = self.supertrend.feed(candle)
        background_time = background_open_time(candle.close_time)
        background = self.background.get(background_time)
        if background != self.background_direction:
            self.alignment_signaled = False
            self.alignment_time = None
            self.flip_time = None
        self.background_direction = background
        desired = {"up": "down", "down": "up"}.get(background)
        alignment = None
        if slow is not None:
            alignment = "up" if fast > mid > slow else "down" if fast < mid < slow else "mixed"
        previous_alignment, self.previous_alignment = self.previous_alignment, alignment
        previous_direction, self.previous_direction = self.previous_direction, direction
        if desired is None:
            return None

        if direction != desired:
            self.flip_time = None
        elif previous_direction == background:
            self.flip_time = candle.open_time

        if alignment != desired:
            self.alignment_time = None
        elif not self.alignment_signaled and previous_alignment not in (None, desired):
            self.alignment_time = candle.open_time

        if mid is None or not candle.low <= mid <= candle.high:
            return None

        reasons = []
        alignment_time = self.alignment_time
        if alignment_time is not None and candle.open_time > alignment_time:
            reasons.append("ema_alignment")
            self.alignment_signaled = True
            self.alignment_time = None
        flip = self.flip_time
        if flip is not None and candle.open_time > flip:
            reasons.append("ema55_retest")
            self.flip_time = None
        if not reasons:
            return None

        is_long = desired == "up"
        return {
            "symbol": self.symbol, "interval": self.interval, "direction": "long" if is_long else "short",
            "signal_type": REVERSAL_TYPE, "rule_version": RULE_VERSION,
            "name": ("多头" if is_long else "空头") + " · EMA55 首次回踩",
            "level": MID, "touch_levels": [MID], "score": 100, "price": candle.close,
            "trigger_open_time": candle.open_time, "trigger_time": candle.close_time,
            "background_interval": REVERSAL_BACKGROUND, "background_direction": background,
            "background_open_time": background_time, "background_close_time": background_time + BACKGROUND_DURATION - 1,
            "reasons": reasons, "ema21": fast, "ema55": mid, "ema144": slow,
            **({"supertrend_flip_time": flip} if "ema55_retest" in reasons else {}),
            **({"ema_alignment_time": alignment_time} if "ema_alignment" in reasons else {}),
            "ohlc": {"open": candle.open, "high": candle.high, "low": candle.low, "close": candle.close},
            "parameters": {"emaFast": FAST, "emaMid": MID, "emaSlow": SLOW,
                           "supertrendPeriod": SUPERTREND_PERIOD, "supertrendMultiplier": SUPERTREND_MULTIPLIER},
        }

    def to_state(self):
        keys = ("symbol", "interval", "last_open_time", "previous_alignment", "previous_direction",
                "background_direction", "alignment_signaled", "alignment_time", "flip_time")
        return {**{key: getattr(self, key) for key in keys}, "rule_version": RULE_VERSION,
                "emas": [ema.to_state() for ema in self.emas], "supertrend": self.supertrend.to_state()}

    @classmethod
    def from_state(cls, state):
        if state["rule_version"] != RULE_VERSION:
            raise ValueError("双周期信号版本不匹配")
        detector = cls(state["symbol"], state["interval"])
        for key in ("last_open_time", "previous_alignment", "previous_direction", "background_direction",
                    "alignment_signaled", "alignment_time", "flip_time"):
            setattr(detector, key, state[key])
        detector.emas = [EMAState.from_state(ema) for ema in state["emas"]]
        detector.supertrend = SupertrendState.from_state(state["supertrend"])
        return detector
