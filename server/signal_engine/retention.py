"""Keep recent entry hits and preserve all candle, order and replay checkpoint data."""

import time

from signal_engine.constants import ENTRY_SIGNAL_RETENTION_MS, ENTRY_SIGNAL_TYPES
from signal_engine.models import PatternHistoryRun, PatternHistorySignal, PatternSignal


def _purge_batches(query, *, batch_size):
    removed = 0
    while True:
        ids = list(query.order_by("pk").values_list("pk", flat=True)[:batch_size])
        if not ids:
            return removed
        count, _ = query.filter(pk__in=ids).delete()
        removed += count
        time.sleep(0.05)


def purge_expired_entry_signals(*, now_ms=None, batch_size=1000):
    cutoff = (int(time.time() * 1000) if now_ms is None else now_ms) - ENTRY_SIGNAL_RETENTION_MS
    runs = PatternHistoryRun.objects.filter(monitor__signal_type__in=ENTRY_SIGNAL_TYPES).values_list("pk", flat=True)
    archived = sum(_purge_batches(PatternHistorySignal.objects.filter(run_id=run, trigger_time__lt=cutoff),
                                  batch_size=batch_size) for run in runs)
    live = _purge_batches(PatternSignal.objects.filter(signal_type__in=ENTRY_SIGNAL_TYPES, trigger_time__lt=cutoff),
                          batch_size=batch_size)
    return {"archive": archived, "live": live}
