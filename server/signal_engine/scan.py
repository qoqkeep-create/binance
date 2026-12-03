"""后台形态识别使用日本本地行情。"""

import logging

logger = logging.getLogger(__name__)


def run_pattern_scan():
    from signal_engine import ema
    from signal_engine import ema144_touch
    from signal_engine import macd_reversal
    from signal_engine import patterns

    scope = ema.load_config()["scope"]
    counts = {
        interval: {
            "st_ema_wick": len(patterns.scan_interval(interval, scope)),
            "macd_reversal": len(macd_reversal.scan_interval(interval, scope)),
            "ema144_touch": len(ema144_touch.scan_interval(interval, scope)),
        }
        for interval in ema.INTERVALS
    }
    logger.info("形态扫描完成 scope=%s counts=%s", scope, counts)
