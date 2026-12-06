# Five EMA144 spans of actual closes seed live indicators before new observations.
WARMUP_BARS = 720
FIRST_TOUCH_TYPE = "st-ema144-touch"
SIGNAL_INTERVALS = ("5m", "15m", "1h", "4h", "1d")

# 信号模块关注的币种：历史热窗预热与信号检测的默认范围。
SIGNAL_PINNED_SYMBOLS = [
    "DOGEUSDT",
    "BTCUSDT",
    "ETHUSDT",
    "XAUUSDT",
    "SOLUSDT",
    "XRPUSDT",
    "ADAUSDT",
    "BCHUSDT",
    "SUIUSDT",
    "XLMUSDT",
    "HBARUSDT",
    "ALGOUSDT",
    "TAOUSDT",
    "ZECUSDT",
]
