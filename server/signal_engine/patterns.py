"""Persistent detection against Japan's own candle database only.

The initial local candle is a fixed seed anchor. Subsequent runs restore exact
indicator state; neither live scans nor history requests seed a rolling window.
"""

import logging
import time
from collections import defaultdict
from decimal import Decimal

from django.conf import settings
from django.db import transaction

from market_stream.models import MarketCandle
from signal_engine import ema
from signal_engine.models import PatternScanState, PatternSignal
from signal_engine.first_touch import FirstTouchDetector, RULE_VERSION, SIGNAL_TYPE

ROW_FIELDS = ("open_time", "open_price", "high_price", "low_price", "close_price", "close_time")
CHUNK_SIZE = 1000
logger = logging.getLogger(__name__)


class MissingReplayAnchor(ValueError):
    """The stored indicator seed predates the locally retained candle history."""


def _japan_only():
    if not settings.SIGNAL_MODULE_ONLY:
        raise RuntimeError("形态扫描只允许运行在日本独立信号模块，不读取首尔行情")


def scan_symbol(symbol, interval, *, now_ms=None):
    """Atomically persist new closed bars and the first full candidate per flip.

    A row lock serializes scheduler/history callers; the unique event constraint
    also makes retries safe. Signal records and checkpoint commit together.
    """
    _japan_only()
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    identity = {"symbol": symbol, "interval": interval, "signal_type": SIGNAL_TYPE, "rule_version": RULE_VERSION}
    if not MarketCandle.objects.filter(symbol=symbol, interval=interval).exists():
        return 0
    # Publish the row before holding the processing lock, so an overlapping
    # on-commit candle repair can wait for it and mark the completed checkpoint.
    checkpoint, _ = PatternScanState.objects.get_or_create(**identity)
    with transaction.atomic():
        checkpoint = PatternScanState.objects.select_for_update().get(pk=checkpoint.pk)
        replay = checkpoint.dirty_from is not None
        detector = FirstTouchDetector.from_state(checkpoint.state) if checkpoint.state and not replay else FirstTouchDetector(symbol, interval)
        if detector.symbol != symbol or detector.interval != interval:
            raise ValueError("形态检查点的币种或周期与扫描请求不一致")
        query = MarketCandle.objects.filter(symbol=symbol, interval=interval, close_time__lt=now_ms,
                                           open_time__lte=now_ms - ema.INTERVAL_MS[interval])
        cursor = checkpoint.last_open_time
        if replay:
            if checkpoint.anchor_open_time is not None and not query.filter(open_time=checkpoint.anchor_open_time).exists():
                raise MissingReplayAnchor("固定指标起点行情缺失；须先恢复原始行情后重放")
            query = query.filter(open_time__gte=checkpoint.anchor_open_time)
            cursor = None
            PatternSignal.objects.filter(**identity).delete()
        created = 0
        while True:
            page = query.filter(open_time__gt=cursor) if cursor is not None else query
            rows = list(page.order_by("open_time").values_list(*ROW_FIELDS)[:CHUNK_SIZE])
            if not rows:
                break
            if checkpoint.anchor_open_time is None:
                checkpoint.anchor_open_time = rows[0][0]
            for row in rows:
                hit = detector.feed(row, now_ms=now_ms)
                if hit is not None:
                    _, was_created = PatternSignal.objects.get_or_create(
                        **identity, flip_open_time=hit["supertrend_flip_time"], defaults={
                            "trigger_open_time": hit["trigger_open_time"],
                            "trigger_time": hit["trigger_time"], "payload": hit,
                        },
                    )
                    created += int(was_created)
            cursor = rows[-1][0]
        checkpoint.last_open_time = detector.last_open_time
        checkpoint.state = detector.to_state()
        checkpoint.dirty_from = None
        checkpoint.save(update_fields=["anchor_open_time", "last_open_time", "dirty_from", "state", "updated_at"])
    return created


def candles_changed(rows):
    """After Japan candle upserts commit, invalidate overlapping recognition.

    Lock even during an initial scan; the writer must inspect its committed
    cursor, rather than miss a repair inserted while that scan was in flight.
    """
    _japan_only()
    groups = defaultdict(list)
    for row in rows:
        if row["interval"] in ema.INTERVALS:
            groups[(row["symbol"], row["interval"])].append(row["openTime"])
    for (symbol, interval), times in groups.items():
        with transaction.atomic():
            states = PatternScanState.objects.select_for_update().filter(
                symbol=symbol, interval=interval, signal_type=SIGNAL_TYPE, rule_version=RULE_VERSION,
            )
            for checkpoint in states:
                if checkpoint.anchor_open_time is None or checkpoint.last_open_time is None:
                    continue
                affected = [stamp for stamp in times if checkpoint.anchor_open_time <= stamp <= checkpoint.last_open_time]
                if affected:
                    earliest = min(affected)
                    checkpoint.dirty_from = min(checkpoint.dirty_from, earliest) if checkpoint.dirty_from is not None else earliest
                    checkpoint.save(update_fields=["dirty_from"])


def changed_candles(rows):
    """Ignore identical REST/close upserts so they do not replay a whole year."""
    groups = defaultdict(list)
    for row in rows:
        if row["interval"] in ema.INTERVALS:
            groups[(row["symbol"], row["interval"])].append(row)
    changed = []
    for (symbol, interval), candidates in groups.items():
        existing = {item[0]: item[1:] for item in MarketCandle.objects.filter(
            symbol=symbol, interval=interval, open_time__in=[row["openTime"] for row in candidates]
        ).values_list(*ROW_FIELDS)}
        for row in candidates:
            values = tuple(Decimal(str(row[key])) for key in ("openPrice", "highPrice", "lowPrice", "closePrice")) + (row["closeTime"],)
            if existing.get(row["openTime"]) != values:
                changed.append(row)
    return changed


def _records(interval, *, symbol=None, since=None, now_ms=None):
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    query = PatternSignal.objects.filter(interval=interval, signal_type=SIGNAL_TYPE,
                                         rule_version=RULE_VERSION, trigger_time__lte=now_ms)
    if symbol is not None:
        query = query.filter(symbol=symbol)
    if since is not None:
        query = query.filter(trigger_time__gte=since)
    return query.order_by("-trigger_time", "symbol").values_list("payload", flat=True)


def scan_interval(interval, scope="all"):
    _japan_only()
    now_ms = int(time.time() * 1000)
    symbols = MarketCandle.objects.filter(interval=interval).order_by().values_list("symbol", flat=True).distinct()
    allowed = ema._scope_symbols(scope)
    if allowed is not None:
        symbols = symbols.filter(symbol__in=allowed)
    # Evaluate only the small symbol directory; candle history stays paged.
    symbols = list(symbols.order_by("symbol"))
    missing_anchors = []
    for symbol in symbols:
        try:
            scan_symbol(symbol, interval, now_ms=now_ms)
        except MissingReplayAnchor:
            missing_anchors.append(symbol)
    if missing_anchors:
        logger.warning("形态扫描等待恢复固定起点 interval=%s count=%s sample=%s",
                       interval, len(missing_anchors), ",".join(missing_anchors[:5]))
    return recent_records(interval, scope=scope, now_ms=now_ms)


def recent_records(interval, scope="all", *, now_ms=None):
    _japan_only()
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    query = _records(interval, since=now_ms - ema.RECENT_SIGNAL_WINDOW_MS, now_ms=now_ms)
    allowed = ema._scope_symbols(scope)
    if allowed is not None:
        query = query.filter(symbol__in=allowed)
    return list(query)


def history_scan(symbol, interval, days=ema.HISTORY_DAYS):
    _japan_only()
    now_ms = int(time.time() * 1000)
    # Same feed/anchor/checkpoint as live monitoring, including when the user
    # requests history before the scheduler has processed this symbol.
    scan_symbol(symbol, interval, now_ms=now_ms)
    return list(_records(interval, symbol=symbol, since=now_ms - days * 86_400_000, now_ms=now_ms))
