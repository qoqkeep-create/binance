"""信号检测入口（信号模块）。

从本地行情库读取已完成 K 线，按当前规则计算方向并写入 market_analysis 的
MarketAnalysisSignal 表。规则在此模块内演进；首尔只接收结果，不参与计算。
"""

import logging
from datetime import timedelta, timezone as dt_timezone

from django.db import close_old_connections
from django.utils import timezone

logger = logging.getLogger(__name__)

# 检测只关心最近完成的 K 线，避免把正在形成的当前根纳入判断。
SCAN_WINDOW_BARS = 60


def _momentum_direction(candles):
    """最小可行规则：收盘价相对前 20 根均线的动量方向。

    规则演进时替换此函数即可，外部链路（调度、落表、上报）不感知。
    """
    if len(candles) < 21:
        return "neutral", 0
    close_prices = [float(row.close_price) for row in candles]
    baseline = sum(close_prices[-21:-1]) / 20
    latest = close_prices[-1]
    deviation = (latest - baseline) / baseline if baseline else 0.0
    if deviation >= 0.002:
        return "long", min(100, int(deviation * 10000))
    if deviation <= -0.002:
        return "short", min(100, int(-deviation * 10000))
    return "neutral", 0


def run_signal_scan() -> dict:
    """扫描主要币种最近收盘 1m K 线，写入信号表。"""
    from market_analysis.models import MarketAnalysisSignal
    from market_stream.models import MarketCandle
    from signal_engine.constants import SIGNAL_PINNED_SYMBOLS

    close_old_connections()
    scanned = 0
    created = 0
    for symbol in SIGNAL_PINNED_SYMBOLS:
        candles = list(
            MarketCandle.objects.filter(symbol=symbol, interval="1m")
            .order_by("-open_time")[:SCAN_WINDOW_BARS]
        )
        if not candles:
            continue
        candles.reverse()
        direction, score = _momentum_direction(candles)
        scanned += 1
        if direction == "neutral":
            continue
        candle_close_time = timezone.datetime.fromtimestamp(
            candles[-1].close_time / 1000, tz=dt_timezone.utc
        )
        defaults = {
            "direction": direction,
            "opportunity_type": "momentum",
            "score": score,
            "final_action": "observe",
            "analysis": {"close": float(candles[-1].close_price)},
        }
        obj, was_created = MarketAnalysisSignal.objects.update_or_create(
            symbol=symbol,
            interval="1m",
            candle_close_time=candle_close_time,
            defaults=defaults,
        )
        created += int(was_created)
        logger.info("信号: %s %s score=%s", symbol, direction, score)
    return {"scanned": scanned, "created": created, "at": timezone.now().isoformat()}
