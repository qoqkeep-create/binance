"""Supertrend flip + bullish EMA + above-zero MACD reversal signal."""

import time
from django.conf import settings
from django.db import transaction

from market_stream.models import MarketCandle
from signal_engine import ema
from signal_engine.models import PatternSignal
from signal_engine.st_ema_wick import Candle, SUPERTREND_MULTIPLIER, SUPERTREND_PERIOD, supertrend

SIGNAL_TYPE = "st-macd-reversal"
SIGNAL_NAME = "翻多 MACD 反转"
RULE_VERSION = "1"
FAST_EMA = 21
MID_EMA = 55
SLOW_EMA = 144
GRADE_EMA = 155
MACD_FAST = 12
MACD_SLOW = 26
MACD_SIGNAL = 9
BODY_RATIO = 0.70
FOLLOW_BODY_RATIO = 0.70
RANGE_AVERAGE_LENGTH = 30
RANGE_RATIO = 0.50
DETECTION_BARS = 320
INTERVALS = ema.INTERVALS
ROW_FIELDS = ("open_time", "open_price", "high_price", "low_price", "close_price", "close_time")


def _finite(value):
    return isinstance(value, (int, float)) and value == value and abs(value) != float("inf")


def _aligned_ema(values, period):
    series = ema.ema(values, period)
    return [None] * len(values) if series is None else [None] * (period - 1) + series


def _macd(closes):
    fast = _aligned_ema(closes, MACD_FAST)
    slow = _aligned_ema(closes, MACD_SLOW)
    dif = [a - b if a is not None and b is not None else None for a, b in zip(fast, slow)]
    compact = [value for value in dif if value is not None]
    compact_dea = ema.ema(compact, MACD_SIGNAL)
    dea = [None] * len(dif)
    if compact_dea is not None:
        first = next(index for index, value in enumerate(dif) if value is not None)
        dea[first + MACD_SIGNAL - 1:] = compact_dea
    return dif, dea


def _rows_to_candles(rows):
    return [Candle(int(row[0]), float(row[1]), float(row[2]), float(row[3]),
                   float(row[4]), int(row[5]), True) for row in rows]


def _touches(candle, level):
    return candle.low <= level <= candle.high


def _grade(candles, index, ema55, ema155):
    pair = candles[index - 1:index + 1]
    touches55 = any(_touches(candle, ema55[position]) for position, candle in zip((index - 1, index), pair))
    touches155 = any(_touches(candle, ema155[position]) for position, candle in zip((index - 1, index), pair))
    grades = []
    if touches55:
        grades.append(("good", "良", MID_EMA))
    if touches155:
        grades.append(("excellent", "优", GRADE_EMA))
    return grades


def detect_hits(symbol, interval, rows):
    """Return the first complete candidate after each current bullish flip."""
    if len(rows) < max(GRADE_EMA, RANGE_AVERAGE_LENGTH + 2):
        return []
    candles = _rows_to_candles(rows)
    closes = [candle.close for candle in candles]
    ema21 = _aligned_ema(closes, FAST_EMA)
    ema55 = _aligned_ema(closes, MID_EMA)
    ema144 = _aligned_ema(closes, SLOW_EMA)
    ema155 = _aligned_ema(closes, GRADE_EMA)
    dif, dea = _macd(closes)
    _, directions = supertrend(candles, SUPERTREND_PERIOD, SUPERTREND_MULTIPLIER)
    hits = []
    latest_flip = None
    consumed_flips = set()
    for index in range(1, len(candles)):
        if directions[index] == "down":
            latest_flip = None
        elif directions[index] == "up" and directions[index - 1] == "down":
            latest_flip = index
        if (latest_flip is None or index <= latest_flip or directions[index] != "up"
                or latest_flip in consumed_flips):
            continue
        previous = candles[index - 1]
        current = candles[index]
        values = (ema21[index], ema55[index], ema144[index], ema155[index],
                  ema55[index - 1], ema155[index - 1],
                  dif[index - 1], dea[index - 1], dif[index], dea[index])
        if any(value is None or not _finite(value) for value in values):
            continue
        if not (ema21[index] > ema55[index] > ema144[index]):
            continue
        if not (dif[index - 1] >= dea[index - 1] and dif[index] < dea[index]
                and dif[index - 1] > 0 and dea[index - 1] > 0
                and dif[index] > 0 and dea[index] > 0):
            continue
        previous_range = previous.high - previous.low
        current_range = current.high - current.low
        previous_body = abs(previous.close - previous.open)
        current_body = abs(current.close - current.open)
        if previous_range <= 0 or current_range <= 0:
            continue
        if previous_body <= previous_range * BODY_RATIO or current_body <= current_range * BODY_RATIO:
            continue
        if (previous.close >= previous.open) == (current.close >= current.open):
            continue
        if current_body <= previous_body * FOLLOW_BODY_RATIO:
            continue
        history = candles[max(0, index - RANGE_AVERAGE_LENGTH - 1):index - 1]
        if len(history) < RANGE_AVERAGE_LENGTH:
            continue
        average_range = sum(candle.high - candle.low for candle in history) / len(history)
        if previous_range <= average_range * RANGE_RATIO or current_range <= average_range * RANGE_RATIO:
            continue
        grades = _grade(candles, index, ema55, ema155)
        if not grades:
            continue
        grade_id, grade_label, grade_level = grades[-1]
        hits.append({
            "symbol": symbol, "interval": interval, "direction": "long",
            "signal_type": SIGNAL_TYPE, "name": SIGNAL_NAME, "rule_version": RULE_VERSION,
            "level": grade_level, "price": current.close, "trigger_time": current.close_time,
            "trigger_open_time": current.open_time, "supertrend_flip_time": candles[latest_flip].open_time,
            "grade": grade_id, "grade_label": grade_label,
            "grade_labels": [label for _, label, _ in grades],
            "ema21": ema21[index], "ema55": ema55[index], "ema144": ema144[index],
            "ema155": ema155[index], "macd_dif": dif[index], "macd_dea": dea[index],
            "macd_histogram": dif[index] - dea[index],
            "ohlc": {"open": current.open, "high": current.high, "low": current.low, "close": current.close},
            "previous_ohlc": {"open": previous.open, "high": previous.high, "low": previous.low, "close": previous.close},
            "range_average_30": average_range,
            "parameters": {"bodyRatio": BODY_RATIO, "followBodyRatio": FOLLOW_BODY_RATIO,
                            "rangeAverageLength": RANGE_AVERAGE_LENGTH, "rangeRatio": RANGE_RATIO,
                            "macdFast": MACD_FAST, "macdSlow": MACD_SLOW, "macdSignal": MACD_SIGNAL,
                            "emaPeriods": [FAST_EMA, MID_EMA, SLOW_EMA, GRADE_EMA],
                            "supertrendPeriod": SUPERTREND_PERIOD, "supertrendMultiplier": SUPERTREND_MULTIPLIER},
            "score": 100,
        })
        consumed_flips.add(latest_flip)
    return hits


def _japan_only():
    if not settings.SIGNAL_MODULE_ONLY:
        raise RuntimeError("形态扫描只允许运行在日本独立信号模块")


def scan_symbol(symbol, interval, *, now_ms=None):
    _japan_only()
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    query = MarketCandle.objects.filter(symbol=symbol, interval=interval, close_time__lt=now_ms)
    rows = list(query.order_by("-open_time").values_list(*ROW_FIELDS)[:DETECTION_BARS])
    rows.sort(key=lambda row: row[0])
    created = 0
    with transaction.atomic():
        for hit in detect_hits(symbol, interval, rows):
            _, was_created = PatternSignal.objects.get_or_create(
                symbol=symbol, interval=interval, signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
                flip_open_time=hit["supertrend_flip_time"], defaults={
                    "trigger_open_time": hit["trigger_open_time"], "trigger_time": hit["trigger_time"], "payload": hit,
                },
            )
            created += int(was_created)
    return created


def scan_interval(interval, scope="all"):
    _japan_only()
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
    query = _records(interval, since=(now_ms or int(time.time() * 1000)) - ema.RECENT_SIGNAL_WINDOW_MS, now_ms=now_ms)
    allowed = ema._scope_symbols(scope)
    if allowed is not None:
        query = query.filter(symbol__in=allowed)
    return list(query)


def history_scan(symbol, interval, days=ema.HISTORY_DAYS):
    _japan_only()
    now_ms = int(time.time() * 1000)
    since = now_ms - (days * 86_400_000 + DETECTION_BARS * ema.INTERVAL_MS[interval])
    rows = list(MarketCandle.objects.filter(symbol=symbol, interval=interval, open_time__gte=since,
                                            close_time__lt=now_ms).values_list(*ROW_FIELDS))
    rows.sort(key=lambda row: row[0])
    for hit in detect_hits(symbol, interval, rows):
        PatternSignal.objects.get_or_create(
            symbol=symbol, interval=interval, signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
            flip_open_time=hit["supertrend_flip_time"], defaults={
                "trigger_open_time": hit["trigger_open_time"], "trigger_time": hit["trigger_time"], "payload": hit,
            },
        )
    return list(_records(interval, symbol=symbol, since=now_ms - days * 86_400_000, now_ms=now_ms))
