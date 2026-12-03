"""Supertrend flip + EMA alignment + first EMA144 touch signal.

This rule is intentionally restricted to completed 15-minute candles.  The
batch history path and the live Japan scheduler both call :func:`detect_hits`
so the first qualifying candle after each Supertrend flip is selected in the
same way.
"""

import time

from django.conf import settings
from django.db import transaction

from market_stream.models import MarketCandle
from signal_engine import ema
from signal_engine.models import PatternSignal
from signal_engine.st_ema_wick import Candle, SUPERTREND_MULTIPLIER, SUPERTREND_PERIOD, supertrend

SIGNAL_TYPE = "st-ema144-touch"
SIGNAL_NAME = "翻转后 EMA144 接触"
RULE_VERSION = "2"
INTERVAL = "15m"
FAST_EMA = 21
MID_EMA = 55
SLOW_EMA = 144
DETECTION_BARS = 320
ROW_FIELDS = ("open_time", "open_price", "high_price", "low_price", "close_price", "close_time")


def _finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and value == value and abs(value) != float("inf")


def _aligned_ema(values, period):
    series = ema.ema(values, period)
    return [None] * len(values) if series is None else [None] * (period - 1) + series


def _rows_to_candles(rows):
    return [Candle(int(row[0]), float(row[1]), float(row[2]), float(row[3]), float(row[4]), int(row[5]), True)
            for row in rows]


def _touches(candle, level):
    return candle.low <= level <= candle.high


def detect_hits(symbol, interval, rows):
    """Return the first qualifying completed candle after each latest flip.

    ``rows`` must be ascending, complete OHLC rows already filtered to closed
    candles.  A flip candle itself is excluded.  A later opposite Supertrend
    flip starts a new event and therefore abandons the previous event's
    pending first candidate.
    """
    if interval != INTERVAL or len(rows) < SLOW_EMA:
        return []

    candles = _rows_to_candles(rows)
    closes = [candle.close for candle in candles]
    ema21 = _aligned_ema(closes, FAST_EMA)
    ema55 = _aligned_ema(closes, MID_EMA)
    ema144 = _aligned_ema(closes, SLOW_EMA)
    _, directions = supertrend(candles, SUPERTREND_PERIOD, SUPERTREND_MULTIPLIER)
    hits = []
    latest_flip = None
    consumed_flips = set()

    for index in range(1, len(candles)):
        previous_direction, direction = directions[index - 1], directions[index]
        if direction in {"up", "down"} and previous_direction in {"up", "down"} and direction != previous_direction:
            latest_flip = (index, direction)

        if latest_flip is None:
            continue
        flip_index, flip_direction = latest_flip
        if index <= flip_index or flip_index in consumed_flips or direction != flip_direction:
            continue

        values = (ema21[index], ema55[index], ema144[index])
        if any(value is None or not _finite(value) for value in values):
            continue
        candle = candles[index]
        if not _touches(candle, ema144[index]):
            continue

        bullish = flip_direction == "up"
        # 同向只要求 EMA21 带动 EMA55、且 EMA21 已越过 EMA144（回踩未破位）；
        # 不要求 EMA55 > EMA144——翻多初期慢线 144 落后，55 常在 144 下方，
        # 若强行要求完整三线排列会把“翻转后第一根接触 EMA144”的简单信号全部漏掉。
        if bullish and not (ema21[index] > ema55[index] and ema21[index] > ema144[index] and candle.close > candle.open):
            continue
        if not bullish and not (ema21[index] < ema55[index] and ema21[index] < ema144[index] and candle.close < candle.open):
            continue

        spread = max(values) - min(values)
        hit = {
            "symbol": symbol,
            "interval": interval,
            "direction": "long" if bullish else "short",
            "signal_type": SIGNAL_TYPE,
            "name": SIGNAL_NAME,
            "rule_version": RULE_VERSION,
            "level": SLOW_EMA,
            "price": candle.close,
            "trigger_time": candle.close_time,
            "trigger_open_time": candle.open_time,
            "supertrend_flip_time": candles[flip_index].open_time,
            "supertrend_flip_close_time": candles[flip_index].close_time,
            "ohlc": {"open": candle.open, "high": candle.high, "low": candle.low, "close": candle.close},
            "ema21": ema21[index],
            "ema55": ema55[index],
            "ema144": ema144[index],
            "ema_spread": spread,
            "parameters": {
                "emaFast": FAST_EMA,
                "emaMid": MID_EMA,
                "emaSlow": SLOW_EMA,
                "supertrendPeriod": SUPERTREND_PERIOD,
                "supertrendMultiplier": SUPERTREND_MULTIPLIER,
            },
            "score": 100,
        }
        hits.append(hit)
        consumed_flips.add(flip_index)

    return hits


def _japan_only():
    if not settings.SIGNAL_MODULE_ONLY:
        raise RuntimeError("形态扫描只允许运行在日本独立信号模块")


def scan_symbol(symbol, interval, *, now_ms=None):
    _japan_only()
    if interval != INTERVAL:
        return 0
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    rows = list(
        MarketCandle.objects.filter(symbol=symbol, interval=interval, close_time__lt=now_ms)
        .order_by("-open_time").values_list(*ROW_FIELDS)[:DETECTION_BARS]
    )
    rows.sort(key=lambda row: row[0])
    created = 0
    with transaction.atomic():
        for hit in detect_hits(symbol, interval, rows):
            _, was_created = PatternSignal.objects.get_or_create(
                symbol=symbol, interval=interval, signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
                flip_open_time=hit["supertrend_flip_time"], defaults={
                    "trigger_open_time": hit["trigger_open_time"],
                    "trigger_time": hit["trigger_time"],
                    "payload": hit,
                },
            )
            created += int(was_created)
    return created


def scan_interval(interval, scope="all"):
    _japan_only()
    if interval != INTERVAL:
        return []
    symbols = MarketCandle.objects.filter(interval=interval).order_by().values_list("symbol", flat=True).distinct()
    allowed = ema._scope_symbols(scope)
    if allowed is not None:
        symbols = symbols.filter(symbol__in=allowed)
    for symbol in symbols.iterator(chunk_size=200):
        scan_symbol(symbol, interval)
    return recent_records(interval, scope)


def _records(interval, symbol=None, since=None, now_ms=None):
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    query = PatternSignal.objects.filter(interval=interval, signal_type=SIGNAL_TYPE,
                                         rule_version=RULE_VERSION, trigger_time__lte=now_ms)
    if symbol:
        query = query.filter(symbol=symbol)
    if since is not None:
        query = query.filter(trigger_time__gte=since)
    return query.order_by("-trigger_time", "symbol").values_list("payload", flat=True)


def recent_records(interval, scope="all", now_ms=None):
    if interval != INTERVAL:
        return []
    query = _records(interval, since=(now_ms or int(time.time() * 1000)) - ema.RECENT_SIGNAL_WINDOW_MS, now_ms=now_ms)
    allowed = ema._scope_symbols(scope)
    if allowed is not None:
        query = query.filter(symbol__in=allowed)
    return list(query)


def history_scan(symbol, interval, days=ema.HISTORY_DAYS):
    _japan_only()
    if interval != INTERVAL:
        return []
    now_ms = int(time.time() * 1000)
    since = now_ms - (days * 86_400_000 + DETECTION_BARS * ema.INTERVAL_MS[interval])
    rows = list(MarketCandle.objects.filter(symbol=symbol, interval=interval, open_time__gte=since,
                                            close_time__lt=now_ms).values_list(*ROW_FIELDS))
    rows.sort(key=lambda row: row[0])
    for hit in detect_hits(symbol, interval, rows):
        PatternSignal.objects.get_or_create(
            symbol=symbol, interval=interval, signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
            flip_open_time=hit["supertrend_flip_time"], defaults={
                "trigger_open_time": hit["trigger_open_time"],
                "trigger_time": hit["trigger_time"],
                "payload": hit,
            },
        )
    return list(_records(interval, symbol=symbol, since=now_ms - days * 86_400_000, now_ms=now_ms))
