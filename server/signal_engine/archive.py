"""Read-only, stable pagination over already committed historical hits."""

import time
from hashlib import sha256

from django.core import signing
from django.db.models import Q

from signal_engine.constants import ENTRY_SIGNAL_RETENTION_MS, REVERSAL_INTERVAL, REVERSAL_TYPE, RULE_INTERVALS
from signal_engine.models import PatternHistoryRun, PatternHistorySignal
from signal_engine.patterns import rule_for_interval

CURSOR_SALT = "signal_engine.archive.v1"


def archive_page(*, symbol, interval, direction, cursor, limit, signal_type=None, excluded_symbols=()):
    requested = REVERSAL_INTERVAL if signal_type == REVERSAL_TYPE else interval
    rule_type, version, _ = rule_for_interval(requested, signal_type)
    run = PatternHistoryRun.objects.filter(monitor__signal_type=rule_type, monitor__rule_version=version).first()
    progress = {
        "status": "pending", "rule_version": version,
        "total_series": 0, "completed_series": 0, "data_series": 0,
        "processed_bars": 0, "matched_signals": 0, "covered_from_ms": None, "covered_to_ms": None,
        "window_from_ms": None, "window_to_ms": None,
    }
    if run is None:
        if cursor:
            raise ValueError("历史任务已切换，请重新加载")
        return {"items": [], "next_cursor": None, "progress": progress}
    for field in ("total_series", "completed_series", "data_series", "processed_bars",
                  "covered_from_ms", "covered_to_ms", "window_from_ms", "window_to_ms"):
        progress[field] = getattr(run, field)
    cutoff = int(time.time() * 1000) - ENTRY_SIGNAL_RETENTION_MS
    aged_out = run.window_to_ms <= cutoff
    progress["status"] = "completed" if aged_out or run.completed_series == run.total_series else "running"
    progress["window_from_ms"] = min(run.window_to_ms, max(run.window_from_ms, cutoff))
    if run.covered_to_ms is None or run.covered_to_ms < cutoff:
        progress["covered_from_ms"] = progress["covered_to_ms"] = None
    elif run.covered_from_ms is not None:
        progress["covered_from_ms"] = max(run.covered_from_ms, cutoff)
    query = PatternHistorySignal.objects.filter(run=run, trigger_time__gte=cutoff)
    progress["matched_signals"] = query.count()
    if rule_type != REVERSAL_TYPE:
        query = query.filter(interval__in=RULE_INTERVALS[rule_type])
    filters = [run.pk, symbol, interval, direction]
    if excluded_symbols:
        query = query.exclude(symbol__in=excluded_symbols)
        filters.append(sha256(",".join(sorted(excluded_symbols)).encode()).hexdigest())
    if symbol:
        query = query.filter(symbol=symbol)
    if interval:
        query = query.filter(interval=interval)
    if direction:
        query = query.filter(direction=direction)
    if cursor:
        try:
            scope, highest_id, stamp, last_id = signing.loads(cursor, salt=CURSOR_SALT)
            if scope != filters:
                raise ValueError("翻页条件已变更，请重新加载")
        except signing.BadSignature as exc:
            raise ValueError("翻页参数无效") from exc
        query = query.filter(Q(trigger_time__lt=stamp) | Q(trigger_time=stamp, pk__lt=last_id))
    else:
        # New matches can be older than the last item returned. Freeze membership
        # for this browsing session so every matching hit can be paged exactly once.
        highest_id = query.order_by("-pk").values_list("pk", flat=True).first() or 0
    rows = list(query.filter(pk__lte=highest_id).order_by("-trigger_time", "-pk")
                .values_list("pk", "trigger_time", "payload")[:limit + 1])
    next_cursor = None
    if len(rows) > limit:
        rows.pop()
        last_id, stamp, _ = rows[-1]
        next_cursor = signing.dumps([filters, highest_id, stamp, last_id], salt=CURSOR_SALT)
    return {"items": [row[2] for row in rows], "next_cursor": next_cursor, "progress": progress}
