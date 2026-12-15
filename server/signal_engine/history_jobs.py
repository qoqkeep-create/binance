"""Bounded, restartable replay of recent candles preceding live activation."""

import logging
import time

from django.conf import settings
from django.db import connections, transaction
from django.db.models import F

from signal_engine import ema
from signal_engine.constants import ENTRY_SIGNAL_RETENTION_DAYS, ENTRY_SIGNAL_RETENTION_MS, REVERSAL_INTERVAL, REVERSAL_TYPE, RULE_INTERVALS
from signal_engine.models import PatternHistoryRun, PatternHistorySeries, PatternHistorySignal, PatternMonitoringStart
from signal_engine.patterns import ROW_FIELDS, _closed_candles, _warmup, prepare_detector, rule_for_interval

PAGE_BARS = 1000
PAGE_SPACING_MS = 25  # The scheduler also limits each idle burst by elapsed time and page count.
logger = logging.getLogger(__name__)


def _start_run(monitor):
    symbols = sorted(set(ema._scope_symbols("all") or ()))
    if not symbols:
        return False  # The catalog can be cold on startup. Try again when it is available.
    intervals = (REVERSAL_INTERVAL,) if monitor.signal_type == REVERSAL_TYPE else RULE_INTERVALS[monitor.signal_type]
    from market_stream.service import RETENTION_DAYS
    available_days = min(ema.HISTORY_DAYS, *(RETENTION_DAYS[period] for period in intervals))
    archive_days = min(available_days, ENTRY_SIGNAL_RETENTION_DAYS)
    with transaction.atomic():
        run, created = PatternHistoryRun.objects.get_or_create(monitor=monitor, defaults={
            "window_from_ms": monitor.started_at_ms - archive_days * 86_400_000,
            "window_to_ms": monitor.started_at_ms,
            "total_series": len(symbols) * len(intervals),
        })
        if created:
            PatternHistorySeries.objects.bulk_create([
                PatternHistorySeries(run=run, symbol=symbol, interval=interval)
                for symbol in symbols for interval in intervals
            ], batch_size=200)
    return created


def run_history_step(interval=None, *, signal_type=None):
    """Initialize once or commit at most one page. Live computation owns the activation boundary."""
    if not settings.SIGNAL_MODULE_ONLY:
        return False
    signal_type, version, _ = rule_for_interval(interval, signal_type)
    run = PatternHistoryRun.objects.filter(monitor__signal_type=signal_type, monitor__rule_version=version).values(
        "pk", "completed_series", "total_series").first()
    if run is None:
        monitor = PatternMonitoringStart.objects.only("pk", "started_at_ms", "signal_type").filter(
            signal_type=signal_type, rule_version=version).first()
        return _start_run(monitor) if monitor else False
    if run["completed_series"] == run["total_series"]:
        return False
    symbols = ema._scope_symbols("all")
    if not symbols:
        return False
    now_ms = int(time.time() * 1000)
    with transaction.atomic():
        # Lock only the archive; live checkpoints and candle writers are independent.
        run = PatternHistoryRun.objects.select_for_update().filter(
            pk=run["pk"], completed_series__lt=F("total_series"), next_step_ms__lte=now_ms,
            window_to_ms__gt=now_ms - ENTRY_SIGNAL_RETENTION_MS,
        ).first()
        if run is None:
            return False
        pending = PatternHistorySeries.objects.filter(
            run=run, symbol__in=symbols,
            interval__in=((REVERSAL_INTERVAL,) if signal_type == REVERSAL_TYPE else RULE_INTERVALS[signal_type]),
            done=False, retry_after_ms__lte=now_ms,
        )
        if settings.MARKET_PROVIDER == "bitget":
            # Replaying a cold series once would permanently skip older bars still in flight.
            from django.db.models import Exists, OuterRef
            from market_stream.models import MarketHistoryTask
            pending = pending.filter(Exists(MarketHistoryTask.objects.filter(
                kind="maintenance", symbol=OuterRef("symbol"), interval=OuterRef("interval"), exhausted=True)))
        series = pending.order_by("pages", "id").first()
        if series is None:
            return False
        previous_failures = series.failures
        try:
            with transaction.atomic():
                _replay_page(run, series, signal_type=signal_type)
        except Exception as exc:
            # Roll back hits and cursor together. A failing series must not block the rest of the pool.
            failures = min(previous_failures + 1, 9)
            PatternHistorySeries.objects.filter(pk=series.pk).update(
                failures=failures, retry_after_ms=now_ms + min(300, 2 ** failures) * 1000)
            logger.warning("Archived signal page deferred symbol=%s interval=%s (%s)",
                           series.symbol, series.interval, type(exc).__name__)
            return False
        run.next_step_ms = now_ms + PAGE_SPACING_MS
        run.save(update_fields=["completed_series", "processed_bars", "matched_signals", "data_series",
                                "covered_from_ms", "covered_to_ms", "next_step_ms"])
    return True


def _ascending_page(closed, series, run, lower, limit):
    """Seek the next archive page in the contract's ascending candle index."""
    db = connections[closed.db]
    if db.vendor == "mysql":
        # The descending index can make MySQL filesort an entire year for each
        # 1,000-bar page. All SQL identifiers here are fixed schema identifiers.
        start = lower if series.last_open_ms is None else max(lower, series.last_open_ms + 1)
        latest = run.window_to_ms - ema.INTERVAL_MS[series.interval]
        with db.cursor() as cursor:
            cursor.execute("""
                SELECT open_time, open_price, high_price, low_price, close_price, close_time
                FROM market_stream_marketcandle FORCE INDEX (market_candle_identity)
                WHERE symbol = %s AND `interval` = %s AND open_time >= %s AND open_time <= %s
                  AND close_time >= %s AND close_time < %s
                ORDER BY open_time ASC LIMIT %s
            """, [series.symbol, series.interval, start, latest, run.window_from_ms, run.window_to_ms, limit])
            return cursor.fetchall()
    query = closed.filter(open_time__gte=lower, close_time__gte=run.window_from_ms)
    if series.last_open_ms is not None:
        query = query.filter(open_time__gt=series.last_open_ms)
    return list(query.order_by("open_time").values_list(*ROW_FIELDS)[:limit])


def _replay_page(run, series, *, signal_type=None):
    width = ema.INTERVAL_MS[series.interval]
    lower = run.window_from_ms // width * width
    # Include only bars whose close falls inside [window_from, live_since).
    closed = _closed_candles(series.symbol, series.interval, run.window_to_ms)
    detector_class = rule_for_interval(series.interval, signal_type)[2]
    detector = (detector_class.from_state(series.state) if series.state
                else detector_class(series.symbol, series.interval))
    limit = PAGE_BARS
    if series.last_open_ms is None:
        # Use the same available pre-window context as an explicit backtest.
        # Warmup consumes this page's budget and never publishes historical hits.
        limit = max(1, PAGE_BARS - _warmup(closed, lower, detector, run.window_to_ms))
    rows = _ascending_page(closed, series, run, lower, limit)
    if rows:
        prepare_detector(detector, rows)
        cutoff = int(time.time() * 1000) - ENTRY_SIGNAL_RETENTION_MS
        hits = []
        for row in rows:
            hit = detector.feed(row, now_ms=run.window_to_ms)
            if hit is not None and hit["trigger_time"] >= cutoff:
                hits.append(PatternHistorySignal(run=run, symbol=series.symbol, interval=series.interval,
                                                direction=hit["direction"], trigger_time=hit["trigger_time"], payload=hit))
        # Unique hits and their cursor commit together. A failed transaction retries the same page.
        PatternHistorySignal.objects.bulk_create(hits, batch_size=100)
        if series.first_open_ms is None:
            run.data_series += 1
            series.first_open_ms = rows[0][0]
        series.last_open_ms = rows[-1][0]
        series.processed_bars += len(rows)
        run.processed_bars += len(rows)
        run.matched_signals += len(hits)
        start = max(run.window_from_ms, rows[0][0])
        run.covered_from_ms = start if run.covered_from_ms is None else min(start, run.covered_from_ms)
        end = rows[-1][-1]
        run.covered_to_ms = end if run.covered_to_ms is None else max(end, run.covered_to_ms)
        series.state = detector.to_state()
    if len(rows) < limit:
        series.done = True
        series.state = {}  # Finished history will never need to restore this detector.
        run.completed_series += 1
    series.pages += 1
    series.failures = series.retry_after_ms = 0
    series.save(update_fields=["first_open_ms", "last_open_ms", "pages", "done", "processed_bars", "state",
                               "failures", "retry_after_ms"])
