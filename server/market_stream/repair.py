"""Durable, budgeted public-data repair, executed by the market collector only."""
import hashlib
import logging
import math
import time
import random

from django.conf import settings
from django.core.cache import cache
from django.db import close_old_connections, transaction
from django.db.models import Count, Max, Min
from redis.exceptions import RedisError

from market_stream import deep_budget
from market_stream.core import (INTERVAL_MS, PREWARM_INTERVALS, aggregate_bucket, bucket_open_time,
                                candle_retention_cutoff, rest_candle)
from market_stream.models import MarketCandle, MarketHistoryTask

log = logging.getLogger(__name__)
MAX_PAGE_ROWS = 1500
SHARED_YEAR_INTERVALS = ("15m", "1h", "4h")
LONG_HISTORY_INTERVALS = (*SHARED_YEAR_INTERVALS, "1d")


def _paced_history(interval):
    return settings.SIGNAL_MODULE_ONLY or settings.MARKET_PROVIDER == "bitget" or (settings.SHARED_SIGNAL_ENGINE and interval in SHARED_YEAR_INTERVALS)


def _healthy_maintenance_delay(now_ms, current_ms, width_ms):
    """Wait until the next bar closes (+20s grace for live aggregation), capped at 1h."""
    if width_ms <= 60_000:
        return 60
    until_close = max(0, (current_ms + width_ms - now_ms) // 1000)
    return max(60, min(3600, until_close + 20))


def _first_gap(times, first, last, width, span_key):
    """Find the first absent range, rechecking verified spans periodically."""
    try:
        span = cache.get(span_key)
    except RedisError:
        span = None
    now = time.time()
    covered = span is not None and span[2] > now and span[0] <= first <= span[1] <= last
    previous = span[1] if covered else first - width
    gap = None
    expected_count = (last - previous) // width if last > previous else 0
    fast_verified = False
    if expected_count >= 200 and (last - previous) % width == 0:
        stats = times.filter(open_time__gt=previous, open_time__lte=last).aggregate(
            cnt=Count("id"), first_open=Min("open_time"), last_open=Max("open_time")
        )
        if (
            stats["cnt"] == expected_count
            and stats["first_open"] == previous + width
            and stats["last_open"] == last
        ):
            previous = last
            fast_verified = True
    if not fast_verified:
        for at in times.filter(open_time__gt=previous, open_time__lte=last).iterator(chunk_size=2000):
            if at > previous + width:
                gap = (previous + width, at - 1)
                break
            previous = at
    # Advance past newly verified pages without extending the original audit
    # deadline. A deferred gap must not rescan an ever-growing prefix.
    if previous >= first and (not covered or previous - span[1] >= 128 * width):
        ttl = 21600 if span_key.endswith(":deep") else 3600
        expires = span[2] if covered else now + ttl
        try:
            cache.set(span_key, (first, previous, expires), timeout=max(1, math.ceil(expires - time.time())))
        except RedisError:
            pass
    if gap is None and previous < last:
        gap = (previous + width, last + width - 1)
    return gap


def task_key(symbol, interval, before, kind):
    identity = f"{symbol}:{interval}:{before}:{kind}"
    if interval in LONG_HISTORY_INTERVALS and kind == "maintenance":
        from market_stream.service import RETENTION_DAYS
        # Expanding retention must reopen exhausted maintenance checkpoints.
        identity += f":{RETENTION_DAYS[interval]}d"
    return hashlib.sha256(identity.encode()).hexdigest()


def schedule(symbol, interval, *, before=None, kind="history", priority=1):
    # Limits share a task; repair fetches one bounded 1500-row page.
    before = int(before or 0)
    key = task_key(symbol, interval, before, kind)
    task, _ = MarketHistoryTask.objects.get_or_create(key=key, defaults={
        "symbol": symbol, "interval": interval, "before": before,
        "kind": kind, "priority": priority})
    now = time.time()
    cooldown = 30 if kind.startswith("stats:") else 60
    if task.completed_at and not task.attempts and now - task.completed_at >= cooldown:
        # Repeated foreground reads should not postpone an already queued job.
        eligible = MarketHistoryTask.objects.filter(pk=task.pk, completed_at=task.completed_at,
                                                     attempts=0, lease_until__lte=now)
        if task.due_at > now:
            if eligible.filter(due_at=task.due_at).update(due_at=now, priority=min(priority, task.priority)):
                task.due_at = now
        elif task.priority > priority:
            eligible.filter(priority__gt=priority).update(priority=priority)
    elif not task.completed_at and task.priority > priority:
        MarketHistoryTask.objects.filter(pk=task.pk).update(priority=priority)
    return task


def seed(symbols, *, intervals=PREWARM_INTERVALS):
    MarketHistoryTask.objects.exclude(symbol__in=symbols).delete()
    MarketHistoryTask.objects.exclude(kind="maintenance").filter(completed_at__gt=0, completed_at__lt=time.time()-86400).delete()
    for interval in LONG_HISTORY_INTERVALS:
        active_keys = [task_key(symbol, interval, 0, "maintenance") for symbol in symbols]
        MarketHistoryTask.objects.filter(interval=interval, kind="maintenance", before=0).exclude(
            key__in=active_keys).delete()
    _ensure_maintenance_tasks(symbols, intervals=intervals)


def _ensure_maintenance_tasks(symbols, *, intervals=PREWARM_INTERVALS):
    # Completed maintenance jobs already schedule their own next pass. Keeping
    # their due times also preserves retry backoff, leases and queue order.
    existing = set(MarketHistoryTask.objects.filter(kind="maintenance", before=0, symbol__in=symbols)
                   .values_list("key", flat=True))
    missing = []
    for symbol in symbols:
        for interval in intervals:
            key = task_key(symbol, interval, 0, "maintenance")
            if key not in existing:
                missing.append(MarketHistoryTask(key=key, symbol=symbol, interval=interval, kind="maintenance"))
    if missing:
        MarketHistoryTask.objects.bulk_create(missing, batch_size=250, ignore_conflicts=True)


def prewarm_majors(symbols):
    """Unlike seed, never deletes other symbols' tasks; only tops up maintenance warm tasks."""
    from market_stream import service
    from market_stream.catalog import business_universe
    from market_stream.collection import published_collection, uses_watchlist_collection
    universe = set(published_collection() if uses_watchlist_collection() else business_universe(service.symbols(cached_only=True)))
    _ensure_maintenance_tasks([symbol for symbol in symbols if symbol in universe])


def fetch_page(symbol, interval, *, start=None, end=None, source_limit=MAX_PAGE_ROWS, budget_priority="background", timeout=None):
    """One bounded 1500-row exchange page, normalized and retention-filtered."""
    from market_stream import service
    from market_stream.catalog import published_universe
    universe = published_universe()
    if universe and symbol not in universe:
        return []
    now = int(time.time() * 1000)
    source_interval = "8h" if interval == "16h" else interval
    params = {"pair": symbol, "contractType": "PERPETUAL", "interval": source_interval, "limit": source_limit}
    source_width = INTERVAL_MS[source_interval]
    if start is not None and end is not None:
        params["limit"] = min(source_limit, (end - start) // source_width + 1)
    if start is not None:
        params["startTime"] = start
    if end is not None:
        params["endTime"] = end
    if settings.MARKET_PROVIDER == "bitget":
        from market_stream.bitget import history
        rows = history(symbol, interval, start=start, end=end, limit=source_limit, now=now)
        cutoff = candle_retention_cutoff(now, interval, service.RETENTION_DAYS[interval])
        return [row for row in rows if row["openTime"] >= cutoff]
    raw = service.candle_page(params, budget_priority=budget_priority, timeout=timeout)
    if interval == "16h":
        # Binance has no native 16h interval. Two bounded 8h pages produce up to 1500 16h bars.
        if len(raw) == MAX_PAGE_ROWS and (start is None or min(row[0] for row in raw) > start):
            older_params = {**params, "endTime": min(row[0] for row in raw) - 1}
            if start is not None:
                older_params["limit"] = min(MAX_PAGE_ROWS, (older_params["endTime"] - start) // source_width + 1)
            older = service.public_request("/fapi/v1/continuousKlines", older_params,
                budget_priority=budget_priority, timeout=timeout)
            raw = older + raw
        sources = {int(row[0]): rest_candle(symbol, source_interval, row, now) for row in raw}
        groups = {}
        for row in sources.values():
            groups.setdefault(bucket_open_time(row["openTime"], "16h"), []).append(row)
        rows = []
        for at, group in sorted(groups.items()):
            row = aggregate_bucket(group, "16h", source_interval="8h",
                partial=at == bucket_open_time(now, "16h"))
            if row is not None:
                rows.append(row)
    else:
        rows = [rest_candle(symbol, interval, row, now) for row in raw]
    cutoff = candle_retention_cutoff(now, interval, service.RETENTION_DAYS[interval])
    return [row for row in rows if row["openTime"] >= cutoff
            and (start is None or row["openTime"] >= start) and (end is None or row["openTime"] <= end)]


def _fetch(task, *, start=None, end=None, after=None, source_limit=MAX_PAGE_ROWS):
    from market_stream import service
    rows = fetch_page(task.symbol, task.interval, start=start, end=end, source_limit=source_limit)
    if after is not None:
        rows = [row for row in rows if row["openTime"] > after]
    with transaction.atomic():
        service.persist(rows)
    # HTTP readers see a repaired snapshot immediately, without replaying old
    # REST candles into the ordered live Socket stream.
    service.publish_live_batch([row for row in rows if not row["closed"]], emit=False)
    return rows


def repair_history(task):
    from market_stream.service import RETENTION_DAYS
    width = INTERVAL_MS[task.interval]
    now = int(time.time() * 1000)
    cutoff = candle_retention_cutoff(now, task.interval, RETENTION_DAYS[task.interval])
    onboard = cache.get("market:onboard", {}).get(task.symbol, 0)
    if onboard > 0:
        cutoff = max(cutoff, bucket_open_time(onboard - 1, task.interval) + width)
    if task.kind != "maintenance":
        if task.before and task.before <= cutoff:
            return True, 3600
        rows = _fetch(task, end=task.before - 1 if task.before else None)
        return not rows, 3600 if task.before else 60

    current = bucket_open_time(now, task.interval)
    query = MarketCandle.objects.filter(symbol=task.symbol, interval=task.interval, open_time__gte=cutoff,
                                        open_time__lt=current)
    expected = current - width
    closed = query.filter(close_time__lt=now)
    expected_bar = closed.filter(open_time=expected)
    if expected_bar.exists():
        latest = expected
    else:
        latest = closed.order_by("-open_time").values_list("open_time", flat=True).first()
        if latest is not None and bucket_open_time(latest, task.interval) != latest:
            # A legacy off-grid row is not a repair boundary. A live writer
            # may have inserted the expected bar since our first lookup.
            latest = expected if latest > expected and expected_bar.exists() else None
    if latest is None or latest < expected:
        source_width = INTERVAL_MS["8h"] if task.interval == "16h" else width
        source_limit = MAX_PAGE_ROWS
        end = now
        if _paced_history(task.interval):
            deep_budget.cancel(task)
        if settings.SIGNAL_MODULE_ONLY:
            from signal_engine.constants import WARMUP_BARS
            source_limit = min(MAX_PAGE_ROWS, (1 + WARMUP_BARS) * (width // source_width))
            end = current - 1
        if latest is not None and end - (latest + width) < source_limit * source_width:
            rows = _fetch(task, start=latest + width, end=end)
        else:
            # No lower bound: even a suspended symbol can return its last real
            # page. Ignore rows already present when this is a tail repair.
            rows = _fetch(task, end=end if settings.SIGNAL_MODULE_ONLY else None,
                          source_limit=source_limit, after=latest)
        advanced = any(row["closed"] and row["openTime"] == expected for row in rows)
        return False, 1 if advanced else 60
    times = query.order_by("open_time").values_list("open_time", flat=True)
    earliest = times.first()
    if earliest is None:  # Concurrent pruning or removal of a delisted symbol.
        return False, 1
    span_key = f"market:verified-span:v2:{task.symbol}:{task.interval}"
    if _paced_history(task.interval):
        from signal_engine.constants import WARMUP_BARS
        warm_start = max(cutoff, current - (WARMUP_BARS + 1) * width)
        if warm_start > cutoff:
            # A gap crossing the boundary fills its recent side first. Empty
            # recent ranges (e.g. a suspension) do not prove older history ended.
            # On the chart collector close an internal gap before extending
            # a short series backwards to fill the signal warmup window.
            if settings.SHARED_SIGNAL_ENGINE and not settings.SIGNAL_MODULE_ONLY and earliest > warm_start:
                gap = _first_gap(times, earliest, latest, width, span_key)
                if gap:
                    rows = _fetch(task, start=gap[0], end=gap[1])
                    return task.exhausted, 1 if rows else 60
            first = max(earliest, warm_start) if task.exhausted else warm_start
            result = _signal_gap(task, times, first, latest, width, span_key + ":warm", deep=False)
            if result is not None:
                deep_budget.cancel(task)
                return result
            last = warm_start - width
            if earliest > last and task.exhausted:
                deep_budget.cancel(task)
                return True, _healthy_maintenance_delay(now, current, width)
            # Check before traversing old index pages. Only claim the global
            # slot when a specific page is actually about to be requested.
            deep_budget.reserve(task)
            result = _signal_gap(task, times, earliest, last, width, span_key + ":deep", deep=True)
            if result is not None:
                return result
            end = min(earliest, warm_start) - 1
            if end >= cutoff and not task.exhausted:
                deep_budget.reserve(task, claim=True)
                rows = _past_page(task, cutoff, end, width)
                return not rows, deep_budget.PAGE_INTERVAL + 1
            deep_budget.cancel(task)
            return task.exhausted or (settings.MARKET_PROVIDER == "bitget" and earliest <= cutoff), _healthy_maintenance_delay(now, current, width)
    gap = _first_gap(times, earliest, latest, width, span_key)
    if gap:
        start, end = gap
        rows = _fetch(task, start=start, end=min(end, start + MAX_PAGE_ROWS * width - 1))
        return task.exhausted, 1 if rows else 60
    if earliest > cutoff and not task.exhausted:
        rows = _fetch(task, start=max(cutoff, earliest - MAX_PAGE_ROWS * width), end=earliest - 1)
        return not any(row["openTime"] < earliest for row in rows), 1
    return task.exhausted or (settings.MARKET_PROVIDER == "bitget" and earliest <= cutoff), _healthy_maintenance_delay(now, current, width)


def _past_page(task, start, end, width):
    # Anchor wide historical gaps at their end so an empty near edge doesn't
    # conceal older trading across an extended suspension. Filter before SQL.
    # Two 8h bars make a 16h bar. Keep even large 16h repairs to one source call.
    step = INTERVAL_MS["8h"] if task.interval == "16h" else width
    cap = MAX_PAGE_ROWS - 2 if task.interval == "16h" else MAX_PAGE_ROWS
    if (end - start) // step + 1 <= cap:
        return _fetch(task, start=start, end=end)
    return _fetch(task, end=end, after=start - 1, source_limit=cap)


def _signal_gap(task, times, first, last, width, span_key, *, deep):
    while first <= last:
        gap = _first_gap(times, first, last, width, span_key)
        if gap is None:
            break
        start, end = gap
        empty_key = f"{span_key}:empty:{end}"
        try:
            known_empty = cache.get(empty_key)
        except RedisError:
            known_empty = None
        if known_empty is not None and known_empty <= start:
            first = end + 1
            continue
        if deep:
            deep_budget.reserve(task, claim=True)
            rows = _past_page(task, start, end, width)
        else:
            rows = _fetch(task, start=start, end=end)
        if not rows:
            # Other gaps and older prefixes remain eligible after this ranged
            # lookup returned no exchange bars. Recheck suspensions periodically.
            try:
                cache.set(empty_key, start, timeout=3600)
            except RedisError:
                pass  # Retrying an empty range is safe.
        delay = deep_budget.PAGE_INTERVAL + 1 if deep else 1
        return task.exhausted, delay if rows else 60
    return None


def notify_ready(task):
    from market_stream import bus
    try:
        bus.publish_batch("market.history", [(f"{task.symbol}:{task.interval}", {
            "symbol": task.symbol, "interval": task.interval, "kind": task.kind,
            "beforeOpenTime": task.before or None,
        })])
    except Exception as exc:
        # A missing notice is repaired by the client's periodic reconciliation;
        # it must not turn a committed history job into a failed REST retry.
        log.warning("Market readiness notice deferred (%s)", type(exc).__name__)


def run_next(lane="history", *, symbols=None):
    """One bounded task per pass. Failed/abandoned leases become retryable."""
    if symbols is not None and not symbols:
        return False
    close_old_connections()
    now = time.time()
    from common.binance import rate_limit_cooldown_remaining
    if rate_limit_cooldown_remaining("futures") > 0:
        close_old_connections()
        return False
    try:
        eligible = MarketHistoryTask.objects.filter(due_at__lte=now, lease_until__lte=now)
        if symbols is not None:
            eligible = eligible.filter(symbol__in=symbols)
        if lane == "statistics":
            # On MySQL the plain LIKE can seek the kind index; LIKE BINARY
            # alone scans the queue. Retain the exact-case lane boundary too.
            query = eligible.filter(kind__istartswith="stats:", kind__startswith="stats:")
        else:
            query = eligible.exclude(kind__startswith="stats:")
        task = query.order_by("priority", "due_at", "id").first()
        claim = eligible
        if (settings.SIGNAL_MODULE_ONLY or settings.SHARED_SIGNAL_ENGINE) and lane == "history" and (task is None or task.priority >= 10):
            # A full queue of periodic jobs can take minutes to rotate through.
            # Wake the FIFO head when its slot opens, after higher-priority work.
            head = deep_budget.preferred_task_id()
            if head is not None and (task is None or task.pk != head):
                pending = MarketHistoryTask.objects.filter(pk=head, kind="maintenance", attempts=0,
                                                          lease_until__lte=now)
                if symbols is not None:
                    pending = pending.filter(symbol__in=symbols)
                preferred = pending.first()
                if preferred is None:
                    deep_budget.cancel_id(head)
                else:
                    task = preferred
                    claim = pending.filter(due_at=task.due_at, lease_until=task.lease_until)
        if task is None:
            return False
        lease = now + 180
        # Only lock the chosen primary key. A concurrent worker which wins the
        # lease or finishes this job invalidates our eligibility predicate.
        if not claim.filter(pk=task.pk).update(lease_until=lease):
            return True
        try:
            if task.kind.startswith("stats:"):
                from market_stream import trading_data
                snapshot = trading_data.scheduled_context(task.symbol, task.interval)
                trading_data.load_series(snapshot, task.kind.removeprefix("stats:"))
                exhausted, delay = False, 30
            else:
                exhausted, delay = repair_history(task)
                from market_stream import history_cache, service
                maintenance = task.kind == "maintenance"
                if not settings.SIGNAL_MODULE_ONLY and (
                    not maintenance or history_cache.has_latest_reader(task.symbol, task.interval)
                ):
                    service.warm_history(task.symbol, task.interval, task.before or None,
                                         prewarm=maintenance)
            completed = time.time()
            # On-demand tasks stop after success; maintenance rotates fairly.
            due = completed + delay if task.kind == "maintenance" else completed + 86400 * 365
            updated = MarketHistoryTask.objects.filter(pk=task.pk, lease_until=lease).update(
                exhausted=exhausted, completed_at=completed, attempts=0, lease_until=0,
                due_at=due, priority=10 if task.kind == "maintenance" else 5)
            if updated and task.kind != "maintenance":
                transaction.on_commit(lambda: notify_ready(task))
        except deep_budget.Deferred as deferred:
            # Return the lease without recording successful work or a failure.
            MarketHistoryTask.objects.filter(pk=task.pk, lease_until=lease).update(
                lease_until=0, due_at=time.time() + deferred.delay)
        except Exception as exc:
            if task.kind == "maintenance" and _paced_history(task.interval):
                deep_budget.cancel(task)
            attempts = min(task.attempts + 1, 16)
            budget_wait = getattr(exc.__cause__, "retry_after", 0)
            delay = max(min(300, 2 ** attempts), budget_wait, rate_limit_cooldown_remaining("futures"))
            MarketHistoryTask.objects.filter(pk=task.pk, lease_until=lease).update(
                attempts=attempts, lease_until=0, due_at=time.time() + delay + random.uniform(0, 1), priority=5)
            log.warning("Market repair deferred symbol=%s interval=%s kind=%s (%s)",
                        task.symbol, task.interval, task.kind, type(exc).__name__)
        return True
    finally:
        close_old_connections()
