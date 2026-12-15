"""One closed daily candle reaches both of its closing EMA levels."""

from signal_engine.constants import DAILY_TOUCH_TYPE
from signal_engine.ema import SLOW
from signal_engine.ema_cross import EmaDetector


class DailyTouchDetector(EmaDetector):
    signal_type = DAILY_TOUCH_TYPE
    rule_version = "1"

    def evaluate(self, candle, fast, mid, slow):
        if self.interval != "1d" or slow is None or fast == slow:
            return None
        if not (candle.low <= mid <= candle.high and candle.low <= slow <= candle.high):
            return None
        direction = "long" if fast > slow else "short"
        name = "日线双触做多" if direction == "long" else "日线双触做空"
        return self.result(candle, direction, name, SLOW, fast, mid, slow)
