"""信号检测入口（信号模块）。

从本地行情库读取已完成 K 线，按规则计算信号并写入缓存供 API 读取。
两种规则均只读取日本本地行情；首尔只接收结果，不参与计算。
"""

import logging

from django.utils import timezone

logger = logging.getLogger(__name__)


def run_signal_scan() -> dict:
    """日本独立调度：扫描两类形态，合并最近信号供首尔代理读取。"""
    from django.core.cache import cache
    from django.db import close_old_connections
    from signal_engine import ema
    from signal_engine.patterns import combined_scan_interval

    close_old_connections()
    scope = ema.load_config()["scope"]
    counts = {}
    for interval in ema.INTERVALS:
        signals = combined_scan_interval(interval, scope)
        cache.set(f"{ema.LIST_CACHE_KEY}:{interval}", signals, timeout=ema.LIST_CACHE_TTL)
        counts[interval] = len(signals)
    logger.info("形态扫描完成 scope=%s counts=%s", scope, counts)
    return {"counts": counts, "at": timezone.now().isoformat()}
