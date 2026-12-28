"""Live observation and explicit historical validation on the signal module.

Live records describe what the monitor saw at the time; explicit history uses the
latest stored candles without publishing events or altering live indicators.
"""

import time
from collections import Counter, defaultdict
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import OuterRef, Q, Subquery

from market_stream.models import MarketCandle, MarketSymbol
from signal_engine import ema
from signal_engine.constants import (ACTIVE_SIGNAL_TYPES, ALIGN_MOMENTUM_TYPE, DAILY_TOUCH_TYPE, EMA55_TOUCH_TYPE, RULES_BY_INTERVAL, ENTRY_SIGNAL_RETENTION_MS, REVERSAL_BACKGROUND, REVERSAL_INTERVAL,
                                     REVERSAL_TYPE, RULE_INTERVALS, ST_FLIP_DUAL_TYPE, ST_FLIP_INTERVALS, ST_FLIP_TYPE, TRIGGER_INTERVALS, WARMUP_BARS)
from signal_engine.models import (PatternHistoryRun, PatternHistorySignal,
                                  PatternMonitoringStart, PatternScanState, PatternSignal)
from signal_engine.align_momentum import AlignMomentumDetector
from signal_engine.ema_cross import EmaCrossDetector, RULE_VERSION, SIGNAL_TYPE
from signal_engine.daily_touch import DailyTouchDetector
from signal_engine.ema55_touch import Ema55TouchDetector
from signal_engine.flip_touch import FlipTouchDetector
from signal_engine.st_flip_dual import StFlipDualDetector
from signal_engine.multiframe_reversal import RULE_VERSION as REVERSAL_VERSION, MultiframeReversalDetector

ROW_FIELDS = ("open_time", "open_price", "high_price", "low_price", "close_price", "close_time")
CHUNK_SIZE = 1000
REPAIR_BLOCK_BARS = 128
CATCHUP_BARS = 256
REORDER_GRACE_MS = 30_000


def _require_signal_process():
    if not settings.SIGNAL_MODULE_ONLY:
        raise RuntimeError("形态扫描只允许在独立信号进程内运行")


def rule_for_interval(interval, signal_type=None):
    if signal_type is None and interval in ST_FLIP_INTERVALS:
        signal_type = ST_FLIP_TYPE
    if interval and signal_type in RULE_INTERVALS and interval not in RULE_INTERVALS[signal_type]:
        raise ValueError("该信号仅支持 " + "/".join(RULE_INTERVALS[signal_type]))
    if signal_type == ALIGN_MOMENTUM_TYPE:
        return ALIGN_MOMENTUM_TYPE, AlignMomentumDetector.rule_version, AlignMomentumDetector
    if signal_type == ST_FLIP_DUAL_TYPE:
        return ST_FLIP_DUAL_TYPE, StFlipDualDetector.rule_version, StFlipDualDetector
    if signal_type == ST_FLIP_TYPE:
        return ST_FLIP_TYPE, FlipTouchDetector.rule_version, FlipTouchDetector
    if signal_type == DAILY_TOUCH_TYPE:
        return DAILY_TOUCH_TYPE, DailyTouchDetector.rule_version, DailyTouchDetector
    if signal_type == EMA55_TOUCH_TYPE:
        return EMA55_TOUCH_TYPE, Ema55TouchDetector.rule_version, Ema55TouchDetector
    if signal_type not in (None, SIGNAL_TYPE, REVERSAL_TYPE):
        raise ValueError("不支持的信号类型")
    return ((REVERSAL_TYPE, REVERSAL_VERSION, MultiframeReversalDetector) if signal_type == REVERSAL_TYPE
            else (SIGNAL_TYPE, RULE_VERSION, EmaCrossDetector))


def prepare_detector(detector, rows):
    if isinstance(detector, MultiframeReversalDetector):
        detector.prepare(rows)


def _monitor(now_ms=None, interval=None, *, signal_type=None):
    _require_signal_process()
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    signal_type, version, _ = rule_for_interval(interval, signal_type)
    monitor, _ = PatternMonitoringStart.objects.get_or_create(
        signal_type=signal_type, rule_version=version, defaults={"started_at_ms": now_ms})
    return monitor


def start_monitoring(now_ms=None, interval=None, *, signal_type=None):
    """Only the live scheduler starts an epoch. Container restarts reuse its boundary."""
    return _monitor(now_ms, interval, signal_type=signal_type).started_at_ms


def monitored_symbols(symbols, now_ms, interval=None, *, signal_type=None):
    """Record entry into the monitored pool; a rejoined contract starts a new observation period."""
    monitor = _monitor(now_ms, interval, signal_type=signal_type)
    members = set(symbols)
    if monitor.symbol_starts is not None and members == monitor.symbol_starts.keys():
        return monitor.started_at_ms, monitor.symbol_starts
    with transaction.atomic():
        monitor = PatternMonitoringStart.objects.select_for_update().get(pk=monitor.pk)
        previous = monitor.symbol_starts or {}
        joined = monitor.started_at_ms if monitor.symbol_starts is None and not settings.SIGNAL_MONITOR_SOURCE_URL else now_ms
        starts = {symbol: previous.get(symbol, joined) for symbol in symbols}
        if starts != monitor.symbol_starts:
            monitor.symbol_starts = starts
            monitor.save(update_fields=["symbol_starts"])
    return monitor.started_at_ms, starts


def scan_symbol(symbol, interval, *, now_ms=None, live_since=None, observing_since=None, signal_type=None):
    created, _ = advance_symbol(symbol, interval, now_ms=now_ms, live_since=live_since, observing_since=observing_since, signal_type=signal_type)
    return created


def advance_symbol(symbol, interval, *, now_ms=None, live_since=None, observing_since=None, signal_type=None):
    """Process an ordered SQL page; report if the consumer should schedule another page."""
    _require_signal_process()
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    signal_type, version, detector_class = rule_for_interval(interval, signal_type)
    if live_since is None:
        live_since = start_monitoring(now_ms, interval, signal_type=signal_type)
    duration = ema.INTERVAL_MS[interval]
    if observing_since is None:
        observing_since = live_since
    first_open = observing_since // duration * duration
    query = _closed_candles(symbol, interval, now_ms)
    if not query.filter(open_time__gte=first_open).exists():
        return 0, None
    identity = dict(symbol=symbol, interval=interval, signal_type=signal_type, rule_version=version)
    with transaction.atomic():
        checkpoint = PatternScanState.objects.select_for_update().filter(**identity).first()
        if checkpoint is None:
            # The catalog row exists before a contract can join the monitored pool.
            # Take the same creation lock as an ingest with no existing cursor.
            MarketSymbol.objects.select_for_update().filter(pk=symbol).exists()
            checkpoint, _ = PatternScanState.objects.select_for_update().get_or_create(**identity)
        initialized = (checkpoint.live_since == live_since and checkpoint.observing_since == observing_since
                       and checkpoint.last_open_time is not None)
        observed = checkpoint.last_open_time if initialized else None
        origin = max(0, first_open - WARMUP_BARS * duration)
        anchor = checkpoint.anchor_open_time if initialized else origin
        snapshots = dict(checkpoint.replay_state or {}) if initialized else {}
        original_missing = set(snapshots.pop("missing_live", ()))
        # Only positively observed holes in the live stream can admit a late
        # trigger. An existing bar that is corrected never becomes a new event.
        earliest_live = max(first_open, ((now_ms - ema.RECENT_SIGNAL_WINDOW_MS) // duration) * duration)
        missing = {stamp for stamp in original_missing if stamp >= earliest_live}
        dirty = checkpoint.dirty_from if initialized else None
        baseline = snapshots.get("before")
        # A snapshot taken across missing bars precedes its stored anchor. Older
        # collectors missed repairs inside that gap; probe only that specific
        # index range, when this series next advances.
        last_before = baseline.get("last_open_time") if baseline else None
        resume = last_before + duration if last_before is not None else None
        if initialized and resume is not None and resume < anchor:
            first = max(origin, resume, observed - WARMUP_BARS * duration)
            if first < anchor and query.filter(open_time__gte=first, open_time__lt=anchor).exists():
                dirty = first if dirty is None else min(dirty, first)
        repairing = dirty is not None
        if repairing:
            # The newer snapshot may include the corrected input. Rebuild it from the older one.
            snapshots.pop("next", None)
            oldest = max(origin, observed - 2 * WARMUP_BARS * duration)
            if dirty < anchor or anchor < oldest:
                if resume is not None and oldest <= resume <= dirty:
                    # The saved indicators predate the insertion, including a
                    # previously empty interval between that state and anchor.
                    anchor = resume
                else:
                    # This correction is already baked into the saved indicators.
                    # Warm a fresh detector for this one series before the change.
                    anchor = max(oldest, dirty - WARMUP_BARS * duration)
                    snapshots.clear()
                    baseline = None
        if initialized and not repairing:
            detector = detector_class.from_state(checkpoint.state)
            pending = query.filter(open_time__gt=observed)
            limit = CATCHUP_BARS
        else:
            detector = detector_class.from_state(baseline) if baseline else detector_class(symbol, interval)
            pending = query.filter(open_time__gte=anchor)
            # Enough to restore the entire repair window and still advance after downtime.
            limit = 2 * WARMUP_BARS + CATCHUP_BARS + 1
        if detector.symbol != symbol or detector.interval != interval:
            raise ValueError("形态检查点的币种或周期与扫描请求不一致")
        rows = list(pending.order_by("open_time").values_list(*ROW_FIELDS)[:limit])
        if not rows:
            return 0, None
        prepare_detector(detector, rows)
        snapshot_changed = repairing
        created = 0
        retry_after = None
        recovering_gap = False
        advanced = False
        for row in rows:
            stamp = row[0]
            previous = detector.last_open_time
            if previous is None and stamp >= first_open:
                previous = first_open - duration
            fresh = observed is None or stamp > observed
            background_missing = signal_type == REVERSAL_TYPE and not detector.background_available(row)
            if background_missing and fresh and row[-1] >= observing_since:
                if now_ms < row[-1] + REORDER_GRACE_MS:
                    retry_after = (row[-1] + REORDER_GRACE_MS - now_ms) / 1000
                    break
                if stamp >= earliest_live:
                    missing.add(stamp)
            if (fresh and previous is not None and
                    (observed is not None or row[-1] >= now_ms - duration - REORDER_GRACE_MS)):
                gap_start = max(earliest_live, previous + duration)
                if gap_start < stamp:
                    if now_ms < row[-1] + REORDER_GRACE_MS:
                        # Let a newer close wait briefly for the missing predecessor.
                        # Retry at the deadline or immediately on a predecessor hint.
                        retry_after = (row[-1] + REORDER_GRACE_MS - now_ms) / 1000
                        break
                    missing.update(range(gap_start, stamp, duration))
            # A late A can restore a later B's flip or EMA and reveal a missed
            # hit on B. Never replace an already published observation on B.
            if not background_missing:
                recovering_gap |= stamp in missing
                missing.discard(stamp)
            advanced = True
            newer = snapshots.get("next")
            last_boundary = newer["from"] if newer else anchor
            if stamp >= last_boundary + REPAIR_BLOCK_BARS * duration:
                if newer:
                    anchor = newer["from"]
                    snapshots["before"] = newer["state"]
                snapshots["next"] = {"from": stamp, "state": detector.to_state()}
                snapshot_changed = True
            hit = detector.feed(row, now_ms=now_ms)
            if (hit and hit["trigger_time"] >= max(observing_since, now_ms - ENTRY_SIGNAL_RETENTION_MS)
                    and (fresh or recovering_gap)):
                if not fresh and PatternSignal.objects.filter(**identity, trigger_open_time=stamp).exists():
                    continue
                # A repaired candle can shift the first contact. Keep the original live alert.
                if signal_type == ST_FLIP_TYPE and PatternSignal.objects.filter(
                        **identity, flip_open_time=hit["supertrend_flip_time"]).exists():
                    continue
                _, inserted = PatternSignal.objects.update_or_create(
                    **identity, flip_open_time=hit.get("supertrend_flip_time", hit.get("ema_alignment_time", stamp)),
                    trigger_open_time=stamp,
                    defaults={"live_since": live_since, "trigger_time": hit["trigger_time"], "payload": hit})
                created += int(inserted)
        if not advanced:
            return 0, retry_after
        if missing:
            snapshots["missing_live"] = sorted(missing)
        snapshot_changed |= missing != original_missing
        if repairing and detector.last_open_time < observed:
            # Retention can remove an old tail. Never move the live cursor back across emitted bars.
            return 0, None
        fields = ["last_open_time", "state", "updated_at"]
        checkpoint.last_open_time = detector.last_open_time
        checkpoint.state = detector.to_state()
        if not initialized or snapshot_changed:
            checkpoint.live_since = live_since
            checkpoint.observing_since = observing_since
            checkpoint.anchor_open_time = anchor
            checkpoint.replay_state = snapshots
            fields.extend(["live_since", "observing_since", "anchor_open_time", "replay_state"])
        if checkpoint.dirty_from is not None:
            checkpoint.dirty_from = None
            fields.append("dirty_from")
        checkpoint.save(update_fields=fields)
    return created, 0 if retry_after is None and len(rows) == limit else retry_after


def persist_with_wakeups(rows, write):
    """Commit candles and correction flags together. Redis only accelerates delivery."""
    from signal_engine.live_queue import enqueue

    by_interval = defaultdict(set)
    for row in rows:
        if row["interval"] in TRIGGER_INTERVALS:
            by_interval[row["interval"]].add(row["symbol"])
    if not by_interval:
        write()
        return
    scope = Q()
    for interval, symbols in by_interval.items():
        scope |= Q(interval=interval, symbol__in=symbols)
    with transaction.atomic(savepoint=False):
        # Use the same per-series lock as the scanner before comparing or changing
        # candles. Lock multi-series batches in a stable order across collectors.
        if REVERSAL_TYPE in ACTIVE_SIGNAL_TYPES and REVERSAL_BACKGROUND in by_interval:
            scope |= Q(interval=REVERSAL_INTERVAL, symbol__in=by_interval[REVERSAL_BACKGROUND])
        state_filter = Q()
        for kind in ACTIVE_SIGNAL_TYPES:
            state_filter |= Q(signal_type=kind, rule_version=rule_for_interval(None, kind)[1])
        if REVERSAL_TYPE in ACTIVE_SIGNAL_TYPES:
            state_filter |= Q(signal_type=REVERSAL_TYPE, rule_version=REVERSAL_VERSION)
        states_query = PatternScanState.objects.filter(scope, state_filter)
        # A series can have one independent checkpoint per rule. Serialize
        # first creation with candle writes until all checkpoints exist.
        existing = Counter(states_query.values_list("symbol", "interval"))
        missing_symbols = {symbol for interval, symbols in by_interval.items() for symbol in symbols
                           if existing[symbol, interval] < len(RULES_BY_INTERVAL[interval])}
        if missing_symbols:
            list(MarketSymbol.objects.select_for_update().filter(pk__in=missing_symbols)
                 .order_by("pk").values_list("pk", flat=True))
        locked = states_query.select_for_update().order_by("id").only("id", "symbol", "interval", "live_since", "last_open_time", "dirty_from")
        states = defaultdict(list)
        for state in locked:
            states[state.symbol, state.interval].append(state)
        # Without a checkpoint there is no indicator state to invalidate. A recent
        # upsert still sends a deduplicated hint; deep history stays silent.
        changed = changed_candles(rows) if states else [row for row in rows if row["interval"] in by_interval]
        write()
        groups = defaultdict(list)
        for row in changed:
            groups[(row["symbol"], row["interval"])].append(row["openTime"])
        wakeups = []
        now_ms = int(time.time() * 1000)
        for key, stamps in groups.items():
            duration = ema.INTERVAL_MS[key[1]]
            latest = max(stamps)
            # One hint wakes all rules, including one added after an old checkpoint.
            wake = latest >= (now_ms // duration - 2) * duration and len(states[key]) < len(RULES_BY_INTERVAL[key[1]])
            for state in states[key]:
                cursor = state.last_open_time
                if state.live_since is None or cursor is None:
                    wake |= latest >= (now_ms // duration - 2) * duration
                    continue
                corrected = [stamp for stamp in stamps if cursor - WARMUP_BARS * duration <= stamp <= cursor]
                if corrected and (state.dirty_from is None or min(corrected) < state.dirty_from):
                    state.dirty_from = min(corrected)
                    state.save(update_fields=["dirty_from"])
                wake |= bool(corrected) or latest > cursor
            if wake:
                wakeups.append(key)
        if REVERSAL_TYPE in ACTIVE_SIGNAL_TYPES:
            background_width = ema.INTERVAL_MS[REVERSAL_BACKGROUND]
            trigger_width = ema.INTERVAL_MS[REVERSAL_INTERVAL]
            for (symbol, interval), stamps in groups.items():
                if interval != REVERSAL_BACKGROUND:
                    continue
                trigger_key = (symbol, REVERSAL_INTERVAL)
                state = next(iter(states[trigger_key]), None)
                if state is None or state.last_open_time is None:
                    continue
                affects = [stamp + background_width - trigger_width for stamp in stamps]
                corrected = [stamp for stamp in affects if state.last_open_time - WARMUP_BARS * trigger_width <= stamp <= state.last_open_time]
                if corrected and (state.dirty_from is None or min(corrected) < state.dirty_from):
                    state.dirty_from = min(corrected)
                    state.save(update_fields=["dirty_from"])
                if corrected or max(affects) > state.last_open_time:
                    wakeups.append(trigger_key)
        if wakeups:
            transaction.on_commit(lambda: enqueue(wakeups))


def changed_candles(rows):
    """Ignore identical REST/close upserts so they do not invalidate live indicators."""
    groups = defaultdict(list)
    for row in rows:
        if row["interval"] in TRIGGER_INTERVALS:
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


def scan_interval(interval, scope="all", *, live_since=None, now_ms=None, symbol_starts=None, signal_type=None):
    """Read current cursors once. Only probe the indexed candle tail of series that can advance."""
    _require_signal_process()
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    if live_since is None:
        live_since = start_monitoring(now_ms, interval, signal_type=signal_type)
    duration = ema.INTERVAL_MS[interval]
    first_open = live_since // duration * duration
    last_possible = (now_ms // duration - 1) * duration
    if last_possible < first_open:
        return 0
    if symbol_starts is None:
        symbol_starts = {s: live_since for s in ema._scope_symbols(scope) or ()}
    ready = pending_series(interval, live_since, symbol_starts, now_ms, signal_type=signal_type)
    return sum(scan_symbol(symbol, interval, now_ms=now_ms, live_since=live_since,
                           observing_since=symbol_starts[symbol], signal_type=signal_type) for symbol in ready)


def pending_series(interval, live_since, symbol_starts, now_ms, *, signal_type=None):
    duration = ema.INTERVAL_MS[interval]
    first_open = live_since // duration * duration
    last_possible = (now_ms // duration - 1) * duration
    if last_possible < first_open:
        return []
    signal_type, version, _ = rule_for_interval(interval, signal_type)
    checkpoints = PatternScanState.objects.filter(interval=interval, signal_type=signal_type,
                                                  rule_version=version, live_since=live_since)
    cursors = {symbol: (last, dirty) for symbol, last, dirty, observing_since
               in checkpoints.values_list("symbol", "last_open_time", "dirty_from", "observing_since")
               if symbol_starts.get(symbol) == observing_since}
    candidates = [symbol for symbol, start in symbol_starts.items()
                  if start <= last_possible + duration - 1 and cursors.get(symbol) != (last_possible, None)]
    if not candidates:
        return []
    directory = MarketSymbol.objects.filter(symbol__in=candidates, active=True, quote_asset=settings.MARKET_QUOTE_ASSET)
    latest = _closed_candles(OuterRef("symbol"), interval, now_ms).filter(open_time__gte=first_open)
    latest_by_symbol = directory.annotate(latest=Subquery(latest.order_by("-open_time").values("open_time")[:1]))
    ready = []
    for symbol, last_closed in latest_by_symbol.values_list("symbol", "latest"):
        cursor, dirty = cursors.get(symbol, (None, None))
        start = symbol_starts[symbol]
        if (last_closed is not None and last_closed + duration - 1 >= start
                and (cursor is None or last_closed > cursor or dirty is not None)):
            ready.append(symbol)
    return ready


def recent_records(interval, scope="all", *, now_ms=None, live_since=None, include_history=False,
                   window_ms=ema.RECENT_SIGNAL_WINDOW_MS, signal_type=None):
    _require_signal_process()
    signal_type, version, _ = rule_for_interval(interval, signal_type)
    if live_since is None:
        monitors = PatternMonitoringStart.objects.filter(signal_type=signal_type, rule_version=version)
        live_since = monitors.values_list("started_at_ms", flat=True).first()
    if live_since is None:
        return []
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    cutoff = now_ms - window_ms
    query = PatternSignal.objects.filter(interval=interval, signal_type=signal_type, rule_version=version,
                                         live_since=live_since, trigger_time__lte=now_ms,
                                         trigger_time__gte=max(live_since, cutoff))
    allowed = ema._scope_symbols(scope)
    if allowed is not None:
        query = query.filter(symbol__in=allowed)
    query = query.order_by("-trigger_time", "symbol")
    if not include_history or cutoff >= live_since:
        return list(query.values_list("payload", flat=True))
    run_id = PatternHistoryRun.objects.filter(
        monitor__signal_type=signal_type, monitor__rule_version=version,
        monitor__started_at_ms=live_since,
    ).values_list("pk", flat=True).first()
    historical = PatternHistorySignal.objects.filter(
        run_id=run_id, interval=interval,
        trigger_time__gte=cutoff, trigger_time__lt=live_since, trigger_time__lte=now_ms,
    ).order_by("-trigger_time", "symbol")
    if allowed is not None:
        historical = historical.filter(symbol__in=allowed)

    return list(query.values_list("payload", flat=True)) + list(historical.values_list("payload", flat=True))


def _closed_candles(symbol, interval, now_ms):
    return MarketCandle.objects.filter(symbol=symbol, interval=interval, close_time__lt=now_ms,
                                       open_time__lte=now_ms - ema.INTERVAL_MS[interval])


def _pages(query):
    after = None
    while True:
        page = query if after is None else query.filter(open_time__gt=after)
        rows = list(page.order_by("open_time").values_list(*ROW_FIELDS)[:CHUNK_SIZE])
        if rows:
            yield rows
        if len(rows) < CHUNK_SIZE:
            return
        after = rows[-1][0]


def _warmup(query, first_open_time, detector, now_ms):
    rows = list(reversed(list(query.filter(open_time__lt=first_open_time).order_by("-open_time")
                              .values_list(*ROW_FIELDS)[:WARMUP_BARS])))
    prepare_detector(detector, rows)
    for row in rows:
        detector.feed(row, now_ms=now_ms)
    return len(rows)


def history_scan(symbol, interval, days=ema.HISTORY_DAYS, *, signal_type=None):
    """Read one contract and interval; explicitly requested history has no live side effects."""
    _require_signal_process()
    now_ms = int(time.time() * 1000)
    cutoff = now_ms - days * 86_400_000
    duration = ema.INTERVAL_MS[interval]
    first_open = cutoff // duration * duration
    query = _closed_candles(symbol, interval, now_ms)
    detector = rule_for_interval(interval, signal_type)[2](symbol, interval)
    _warmup(query, first_open, detector, now_ms)
    hits = []
    for rows in _pages(query.filter(open_time__gte=first_open)):
        prepare_detector(detector, rows)
        for row in rows:
            hit = detector.feed(row, now_ms=now_ms)
            if hit and hit["trigger_time"] >= cutoff:
                hits.append(hit)
    return hits[::-1]
