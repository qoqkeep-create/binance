"""信号检测入口（信号模块）。

从本地行情库读取已完成 K 线，按规则计算信号并写入缓存供 API 读取。
规则在 signal_engine.ema 内演进；首尔只接收结果，不参与计算。
"""

import logging

from django.utils import timezone

logger = logging.getLogger(__name__)


def run_signal_scan() -> dict:
    """扫描当前配置范围的全部周期，EMA 回踩结果写缓存。"""
    from signal_engine.ema import scan_all

    counts = scan_all()
    return {"counts": counts, "at": timezone.now().isoformat()}
