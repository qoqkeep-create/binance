"""EMA 21/55/144 多头排列回踩信号（信号模块，日本部署）。

规则（用户拍板）：EMA21 > EMA55 > EMA144 多头排列成立满 30 根 K 线后，
出现下影线回踩（最低价触及/穿过 EMA55 或 EMA144、收盘价仍在其上方）。

扫描结果写缓存供 API 读取；本模块只读本地行情库，不依赖首尔任何服务。
"""

import logging
import time
from collections import defaultdict

from django.core.cache import cache
from django.db import close_old_connections
from django.utils import timezone

logger = logging.getLogger(__name__)

FAST, MID, SLOW = 21, 55, 144
ALIGNMENT_BARS = 30
INTERVALS = ("15m", "1h", "4h", "1d")
INTERVAL_MS = {"15m": 900_000, "1h": 3_600_000, "4h": 14_400_000, "1d": 86_400_000}
# 需覆盖 EMA144 完整热身 + 排列窗口 + 回踩判断；260 根足够且留出余量。
LOOKBACK_BARS = 260

LIST_CACHE_KEY = "signal:list"
LIST_CACHE_TTL = 90
CONFIG_KEY = "signal:scan:config"
CONFIG_CACHE_TTL = 300
SCOPES = ("all", "pinned")


def ema(values, period):
    """标准 EMA 递推；种子用前 period 根的 SMA。

    返回序列长度 len(values) - period + 1，其中第 i 项对应 values[i + period - 1]。
    """
    if len(values) < period:
        return None
    multiplier = 2.0 / (period + 1)
    seed = sum(values[:period]) / period
    out = [seed]
    for value in values[period:]:
        out.append((value - out[-1]) * multiplier + out[-1])
    return out


def _at(series, period, index):
    return series[index - period + 1]


def pullback_scan(symbol, interval, rows):
    """rows: [(open_time_ms, low, close)] 升序。返回单个信号 dict 或 None。"""
    lows = [float(row[1]) for row in rows]
    closes = [float(row[2]) for row in rows]
    n = len(closes)
    if n < SLOW + ALIGNMENT_BARS:
        return None
    e21 = ema(closes, FAST)
    e55 = ema(closes, MID)
    e144 = ema(closes, SLOW)
    if e21 is None or e55 is None or e144 is None:
        return None

    last_break = None
    for index in range(SLOW - 1, n):
        if _at(e21, FAST, index) <= _at(e55, MID, index) or _at(e55, MID, index) <= _at(e144, SLOW, index):
            last_break = index
    alignment_start = SLOW - 1 if last_break is None else last_break + 1
    if n - alignment_start < ALIGNMENT_BARS:
        return None

    last = n - 1
    hit_level = None
    e55_value = _at(e55, MID, last)
    if lows[last] <= e55_value < closes[last]:
        hit_level = 55
    else:
        e144_value = _at(e144, SLOW, last)
        if lows[last] <= e144_value < closes[last]:
            hit_level = 144
    if hit_level is None:
        return None

    price = closes[last]
    if hit_level == 55:
        level_value = e55_value
        mid_value = _at(e21, FAST, last)
    else:
        level_value = e144_value
        mid_value = e55_value
    strength = (mid_value - level_value) / level_value if level_value else 0.0
    depth = (price - level_value) / level_value if level_value else 0.0
    score = min(100, max(1, int((strength * 500 + depth * 300 + 20))))

    return {
        "symbol": symbol,
        "interval": interval,
        "direction": "long",
        "signal_type": "ema-pullback",
        "name": "EMA 多头回踩",
        "level": hit_level,
        "price": round(price, 8),
        "trigger_time": rows[last][0] + INTERVAL_MS[interval] - 1,
        "score": score,
    }


def _scope_symbols(scope):
    if scope == "pinned":
        from signal_engine.constants import SIGNAL_PINNED_SYMBOLS

        return SIGNAL_PINNED_SYMBOLS
    return None


def scan_interval(interval, scope="all"):
    from market_stream.models import MarketCandle

    since = int(time.time() * 1000) - LOOKBACK_BARS * INTERVAL_MS[interval]
    rows_by_symbol = defaultdict(list)
    query = MarketCandle.objects.filter(interval=interval, open_time__gte=since)
    if scope == "pinned":
        query = query.filter(symbol__in=_scope_symbols(scope))
    for symbol, open_time, low_price, close_price in query.values_list("symbol", "open_time", "low_price", "close_price"):
        rows_by_symbol[symbol].append((open_time, float(low_price), float(close_price)))

    signals = []
    for symbol, rows in rows_by_symbol.items():
        if len(rows) < LOOKBACK_BARS:
            continue
        rows.sort(key=lambda row: row[0])
        hit = pullback_scan(symbol, interval, rows)
        if hit is not None:
            signals.append(hit)
    signals.sort(key=lambda hit: hit["trigger_time"], reverse=True)
    return signals


def scan_all():
    """扫描当前配置范围的全部周期，结果写缓存。返回各周期命中数。"""
    close_old_connections()
    config = load_config()
    scope = config["scope"]
    counts = {}
    for interval in INTERVALS:
        signals = scan_interval(interval, scope=scope)
        cache.set(f"{LIST_CACHE_KEY}:{interval}", signals, timeout=LIST_CACHE_TTL)
        counts[interval] = len(signals)
    logger.info("EMA 回踩扫描完成 scope=%s counts=%s", scope, counts)
    return counts


def load_config():
    config = cache.get(CONFIG_KEY)
    if not isinstance(config, dict) or config.get("scope") not in SCOPES:
        config = {"scope": "all", "updated_at": None}
    return config


def save_config(scope):
    if scope not in SCOPES:
        raise ValueError(f"扫描范围必须是 {SCOPES} 之一")
    config = {"scope": scope, "updated_at": timezone.now().isoformat()}
    cache.set(CONFIG_KEY, config, timeout=CONFIG_CACHE_TTL)
    return config
