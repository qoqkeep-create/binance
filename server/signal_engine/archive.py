"""Read-only, stable pagination over already committed historical hits."""

from django.core import signing
from django.db.models import Q

from signal_engine.first_touch import RULE_VERSION, SIGNAL_TYPE
from signal_engine.models import PatternHistoryRun, PatternHistorySignal

CURSOR_SALT = "signal_engine.archive.v1"


def archive_page(*, symbol, interval, direction, cursor, limit):
    run = PatternHistoryRun.objects.filter(monitor__signal_type=SIGNAL_TYPE, monitor__rule_version=RULE_VERSION).first()
    progress = {
        "status": "pending", "rule_version": RULE_VERSION,
        "total_series": 0, "completed_series": 0, "data_series": 0,
        "processed_bars": 0, "matched_signals": 0, "covered_from_ms": None, "covered_to_ms": None,
        "window_from_ms": None, "window_to_ms": None,
    }
    if run is None:
        if cursor:
            raise ValueError("历史任务已切换，请重新加载")
        return {"items": [], "next_cursor": None, "progress": progress}
    for field in ("total_series", "completed_series", "data_series", "processed_bars", "matched_signals",
                  "covered_from_ms", "covered_to_ms", "window_from_ms", "window_to_ms"):
        progress[field] = getattr(run, field)
    progress["status"] = "completed" if run.completed_series == run.total_series else "running"
    query = PatternHistorySignal.objects.filter(run=run)
    filters = [run.pk, symbol, interval, direction]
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
        highest_id = PatternHistorySignal.objects.filter(run=run).order_by("-pk").values_list("pk", flat=True).first() or 0
    rows = list(query.filter(pk__lte=highest_id).order_by("-trigger_time", "-pk")
                .values_list("pk", "trigger_time", "payload")[:limit + 1])
    next_cursor = None
    if len(rows) > limit:
        rows.pop()
        last_id, stamp, _ = rows[-1]
        next_cursor = signing.dumps([filters, highest_id, stamp, last_id], salt=CURSOR_SALT)
    return {"items": [row[2] for row in rows], "next_cursor": next_cursor, "progress": progress}
