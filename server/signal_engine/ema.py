"""EMA 21/55/144 多头排列回踩信号（信号模块，日本部署）。

规则（用户拍板）：最近一次 Supertrend 从空头翻为多头后的 60 根 K 线内，
EMA21 > EMA55 > EMA144 多头排列成立满 30 根 K 线后，出现下影线回踩
（最低价触及/穿过 EMA55 或 EMA144、收盘价仍在其上方）。

扫描结果写缓存供 API 读取；本模块只读本地行情库，不依赖首尔任何服务。
"""

import logging
import time
from collections import defaultdict

from django.conf import settings
from django.core.cache import cache
from django.db import close_old_connections
from django.utils import timezone

from signal_engine.constants import SIGNAL_INTERVALS as INTERVALS

logger = logging.getLogger(__name__)

FAST, MID, SLOW = 21, 55, 144
ALIGNMENT_BARS = 30
SUPERTREND_LOOKBACK = 60
INTERVAL_MS = {"3m": 180_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000, "4h": 14_400_000, "1d": 86_400_000}
# 覆盖 EMA144 完整热身 + 排列窗口 + 回踩判断；220 根足够且留出余量。
LOOKBACK_BARS = 220
# 历史溯源的最小信号间隔：同一排列段内连续回踩至少隔 3 根才算新信号，
# 避免一次下影回踩被拆成多个密集触发点。
MIN_GAP_BARS = 3
HISTORY_DAYS = 365
# 信号列表保留窗口：条目自触发起保留 3 天，超窗才从列表淡出（历史溯源仍按 HISTORY_DAYS）。
RECENT_SIGNAL_WINDOW_MS = 3 * 24 * 60 * 60 * 1000

LIST_CACHE_KEY = "signal:list:v3"
LIST_CACHE_TTL = RECENT_SIGNAL_WINDOW_MS // 1000
SCAN_SYMBOL_BATCH_SIZE = 32
CONFIG_KEY = "signal:scan:config"
CONFIG_CACHE_TTL = 300
SCOPES = ("all", "pinned")


def ema_next(previous, value, period):
    """EMA 的共同递推核心；批量与持久化增量检测使用相同浮点运算顺序。"""
    return (value - previous) * (2.0 / (period + 1)) + previous


def ema(values, period):
    """标准 EMA 递推；种子用前 period 根的 SMA。

    返回序列长度 len(values) - period + 1，其中第 i 项对应 values[i + period - 1]。
    """
    if len(values) < period:
        return None
    seed = sum(values[:period]) / period
    out = [seed]
    for value in values[period:]:
        out.append(ema_next(out[-1], value, period))
    return out


def _at(series, period, index):
    return series[index - period + 1]


def _hit(symbol, interval, rows, index, e21, e55, e144, *, supertrend_flip_index=None):
    """构建 index 处回踩信号 dict；不满足返回 None。"""
    e55_value = _at(e55, MID, index)
    e144_value = _at(e144, SLOW, index)
    low = lows_at(rows, index)
    close = closes_at(rows, index)
    if low <= e55_value < close:
        level_value = e55_value
        mid_value = _at(e21, FAST, index)
        hit_level = 55
    elif low <= e144_value < close:
        level_value = e144_value
        mid_value = e55_value
        hit_level = 144
    else:
        return None
    strength = (mid_value - level_value) / level_value if level_value else 0.0
    depth = (close - level_value) / level_value if level_value else 0.0
    score = min(100, max(1, int((strength * 500 + depth * 300 + 20))))
    hit = {
        "symbol": symbol,
        "interval": interval,
        "direction": "long",
        "signal_type": "ema-pullback",
        "name": "EMA 多头回踩",
        "level": hit_level,
        "price": round(close, 8),
        "trigger_time": rows[index][0] + INTERVAL_MS[interval] - 1,
        "score": score,
        "supertrend_lookback": SUPERTREND_LOOKBACK,
    }
    if supertrend_flip_index is not None:
        hit["supertrend_flip_time"] = rows[supertrend_flip_index][0]
    return hit


def _candle_rows(rows, interval):
    """Convert production OHLC rows for the shared project Supertrend code."""
    from signal_engine.st_ema_wick import Candle

    duration = INTERVAL_MS[interval]
    candles = []
    for index, row in enumerate(rows):
        if len(row) >= 6:
            open_time, open_price, high, low, close, close_time = row[:6]
            candles.append(Candle(
                int(open_time), float(open_price), float(high), float(low),
                float(close), int(close_time), True,
            ))
            continue
        # Legacy pure-EMA rows contain (open_time, low, close). This keeps the
        # helper deterministic for callers while production always supplies
        # complete OHLC from MarketCandle.
        open_time, low, close = row[:3]
        close = float(close)
        low = float(low)
        open_price = float(rows[index - 1][2]) if index else close
        high = max(open_price, close, low)
        candles.append(Candle(
            int(open_time), open_price, high, low, close,
            int(open_time) + duration - 1, True,
        ))
    return candles


def _supertrend_directions(rows, interval):
    """Return semantic up/down values from the current Web ST implementation."""
    from signal_engine.st_ema_wick import supertrend

    _, directions = supertrend(_candle_rows(rows, interval))
    return directions


def pullback_hits(symbol, interval, rows):
    """rows: [(open_time_ms, low, close)] 升序。返回全部匹配信号（按时间升序）。

    遍历每根 K 线：EMA 排列自 last_break 之后连续成立满 ALIGNMENT_BARS 根，
    且当前根出现下影回踩（low 触及/穿过 EMA55 或 EMA144、收盘仍在其上方）。
    同一排列段内触发点至少间隔 MIN_GAP_BARS 根，避免一次回踩重复计数。
    """
    lows = [float(row[1]) for row in rows]
    closes = [float(row[2]) for row in rows]
    n = len(closes)
    if n < SLOW + ALIGNMENT_BARS:
        return []
    e21 = ema(closes, FAST)
    e55 = ema(closes, MID)
    e144 = ema(closes, SLOW)
    if e21 is None or e55 is None or e144 is None:
        return []
    directions = _supertrend_directions(rows, interval)

    hits = []
    last_break = -1
    last_hit_index = -SLOW
    last_flip = None
    for index in range(SLOW - 1, n):
        direction = directions[index]
        # The requested addition is a time window after the latest down→up
        # event. It does not add a separate "still bullish at t" requirement;
        # an intervening down leg therefore does not erase the event window.
        if direction == "up" and index > 0 and directions[index - 1] == "down":
            last_flip = index
        if last_flip is None or not 1 <= index - last_flip <= SUPERTREND_LOOKBACK:
            continue
        if _at(e21, FAST, index) <= _at(e55, MID, index) or _at(e55, MID, index) <= _at(e144, SLOW, index):
            last_break = index
            continue
        if index - last_break - 1 < ALIGNMENT_BARS:
            continue
        if index - last_hit_index < MIN_GAP_BARS:
            continue
        hit = _hit(symbol, interval, rows, index, e21, e55, e144, supertrend_flip_index=last_flip)
        if hit is not None:
            hits.append(hit)
            last_hit_index = index
    return hits


def lows_at(rows, index):
    row = rows[index]
    return float(row[3] if len(row) >= 6 else row[1])


def closes_at(rows, index):
    row = rows[index]
    return float(row[4] if len(row) >= 6 else row[2])


def pullback_scan(symbol, interval, rows):
    """rows: complete OHLC tuples (or legacy low/close tuples), ascending."""
    hits = pullback_hits(symbol, interval, rows)
    return hits[-1] if hits else None


def _scope_symbols(scope):
    from market_stream.catalog import business_universe
    from market_stream.models import MarketSymbol

    available = MarketSymbol.objects.filter(active=True, quote_asset=settings.MARKET_QUOTE_ASSET)
    symbols = business_universe(available.values_list("symbol", flat=True))
    if scope == "pinned":
        from signal_engine.constants import SIGNAL_PINNED_SYMBOLS

        return [symbol for symbol in symbols if symbol in SIGNAL_PINNED_SYMBOLS]
    return symbols


def scan_interval(interval, scope="all"):
    from market_stream.models import MarketCandle

    # The collector stores completed candles, so the newest row can be one or
    # more periods behind the wall clock. Leave two periods of headroom or the
    # exact 220-bar query window can return only 218–219 rows and skip every
    # symbol before EMA calculation.
    since = int(time.time() * 1000) - (LOOKBACK_BARS + 2) * INTERVAL_MS[interval]
    now_ms = int(time.time() * 1000)
    query = MarketCandle.objects.filter(interval=interval, open_time__gte=since, close_time__lt=now_ms)
    allowed = _scope_symbols(scope)
    if allowed is not None:
        query = query.filter(symbol__in=allowed)
    symbols = list(query.order_by().values_list("symbol", flat=True).distinct())
    signals = []
    for start in range(0, len(symbols), SCAN_SYMBOL_BATCH_SIZE):
        batch = symbols[start:start + SCAN_SYMBOL_BATCH_SIZE]
        rows_by_symbol = defaultdict(list)
        batch_rows = query.filter(symbol__in=batch).order_by("symbol", "open_time").values_list(
            "symbol", "open_time", "open_price", "high_price", "low_price", "close_price", "close_time",
        )
        for symbol, open_time, open_price, high_price, low_price, close_price, close_time in batch_rows.iterator(chunk_size=1000):
            rows_by_symbol[symbol].append((open_time, float(open_price), float(high_price), float(low_price), float(close_price), close_time))
        for symbol, rows in rows_by_symbol.items():
            if len(rows) >= LOOKBACK_BARS:
                hit = pullback_scan(symbol, interval, rows)
                if hit is not None:
                    signals.append(hit)
    signals.sort(key=lambda hit: hit["trigger_time"], reverse=True)
    return recent_signals(signals)


def recent_signals(signals):
    now = int(time.time() * 1000)
    cutoff = now - RECENT_SIGNAL_WINDOW_MS
    return [hit for hit in signals if cutoff <= hit["trigger_time"] <= now]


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


def history_scan(symbol, interval, days=HISTORY_DAYS):
    """单币种单周期历史溯源：返回过去 days 天内全部匹配信号（时间倒序）。

    查询窗口为 days + LOOKBACK_BARS 根回看，保证窗口起点的排列与回踩判断准确。
    """
    from market_stream.models import MarketCandle

    since = int(time.time() * 1000) - (days * 86_400_000 + LOOKBACK_BARS * INTERVAL_MS[interval])
    now_ms = int(time.time() * 1000)
    rows = list(
        MarketCandle.objects.filter(symbol=symbol, interval=interval, open_time__gte=since, close_time__lt=now_ms)
        .values_list("open_time", "open_price", "high_price", "low_price", "close_price", "close_time")
    )
    rows.sort(key=lambda row: row[0])
    hits = pullback_hits(symbol, interval, rows)
    cutoff = int(time.time() * 1000) - days * 86_400_000
    hits = [hit for hit in hits if hit["trigger_time"] >= cutoff]
    hits.sort(key=lambda hit: hit["trigger_time"], reverse=True)
    return hits


def load_config(*, read=None):
    config = (read or cache.get)(CONFIG_KEY)
    if not isinstance(config, dict) or config.get("scope") not in SCOPES:
        config = {"scope": "all", "updated_at": None}
    return config


def save_config(scope):
    if scope not in SCOPES:
        raise ValueError(f"扫描范围必须是 {SCOPES} 之一")
    config = {"scope": scope, "updated_at": timezone.now().isoformat()}
    cache.set(CONFIG_KEY, config, timeout=CONFIG_CACHE_TTL)
    from django.conf import settings
    if settings.SIGNAL_MODULE_ONLY:
        from signal_engine import live_queue
        live_queue.enqueue([live_queue.SCOPE_CHANGED])
    return config
