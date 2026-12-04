"""后台形态识别使用日本本地行情。"""

import logging
import time

logger = logging.getLogger(__name__)


def run_pattern_scan():
    from signal_engine import ema, patterns

    scope = ema.load_config()["scope"]
    now_ms = int(time.time() * 1000)
    live_since, symbol_starts = patterns.monitored_symbols(ema._scope_symbols(scope) or (), now_ms)
    counts = {interval: patterns.scan_interval(interval, live_since=live_since, now_ms=now_ms, symbol_starts=symbol_starts)
              for interval in ema.INTERVALS}
    logger.info("形态扫描完成 scope=%s new_signals=%s", scope, counts)
