import logging
import time
from threading import RLock

from django.conf import settings
from django.core.cache import cache
from django.db import close_old_connections, connection, transaction
from django.db.models import Count, Max, Min

from common.binance import BinanceCredentials, BinanceFuturesClient
from market_stream import bus, history_cache
from market_stream.core import (INTERVAL_MS, PREWARM_INTERVALS, PRICE_FIELDS, aggregate_bucket, aggregate_complete, bucket_open_time,
                                candle_retention_cutoff, rest_candle, wire_candle)
from market_stream.catalog import is_measure_symbol, published_universe_for_write
from market_stream.models import MarketCandle, MarketSymbol

log = logging.getLogger(__name__)
FIELD_MAP = dict(zip(PRICE_FIELDS, ("open_price", "high_price", "low_price", "close_price", "volume", "quote_volume")))
RETENTION_DAYS = {"1m": 7, "3m": 7, "5m": 14, "15m": 30, "30m": 60, "1h": 90, "2h": 120,
                  "4h": 180, "8h": 365, "12h": 730, "16h": 730, "1d": 730, "3d": 2190, "1w": 3650}
# Shared storage retains two years of 15m/1h/4h/1d bars for chart, practice and signal workflows.
if settings.SHARED_SIGNAL_ENGINE:
    RETENTION_DAYS.update({"15m": 730, "1h": 730, "4h": 730})
elif settings.SIGNAL_MODULE_ONLY:
    RETENTION_DAYS.update({"15m": 365, "1h": 365, "4h": 365, "1d": 365})
HOURLY_AGGREGATED_INTERVALS = {"2h", "8h", "12h", "16h", "3d", "1w"}
# Every HTTP page is capped at 1500. Older history has a separate boundary key;
# materializing 3000 here only doubled cold reads and cache serialization work.
HOT_WINDOW_SIZE = {interval: 1500 for interval in INTERVAL_MS}
# All live-cache writers run in the single collector process. Keep its cache
# comparison/write/publication ordered, without holding this lock for DB I/O.
LIVE_STATE_LOCK = RLock()
LIVE_PUBLISH_CHUNK_SIZE = 32


def public_request(path, query=None, *, budget_priority="background", timeout=None):
    if settings.MARKET_PROVIDER == "bitget":
        from market_stream.bitget import public
        return public(path, query or {})
    client = BinanceFuturesClient(BinanceCredentials("", ""))
    if timeout is not None:
        client.timeout_seconds = timeout
    return client._request("GET", path, query=query, signed=False, budget_priority=budget_priority,
                           require_shared_budget=settings.USE_REDIS_CACHE)


def symbols(refresh=False, *, cached_only=False):
    key = "market:universe"
    result = cache.get(key)
    if result is None and cached_only:
        previous = cache.get("market:universe:last")
        if previous is not None:
            return [symbol for symbol in previous if not is_measure_symbol(symbol)]
        return [symbol for symbol in MarketSymbol.objects.filter(active=True, quote_asset=settings.MARKET_QUOTE_ASSET)
                    .order_by("symbol").values_list("symbol", flat=True) if not is_measure_symbol(symbol)]
    if result is None or refresh:
        if settings.MARKET_PROVIDER == "bitget":
            from market_stream.bitget import directory
            info = directory()
        else:
            info = public_request("/fapi/v1/exchangeInfo")
            if not settings.SIGNAL_MODULE_ONLY:
                from market_stream.equity_perps import cache_directory
                try:
                    cache_directory(info)
                except Exception as exc:
                    log.warning("Equity perpetual directory refresh deferred (%s)", type(exc).__name__)
        result = sorted(row["symbol"] for row in info["symbols"] if row.get("status") == "TRADING"
                        and row.get("contractType") == "PERPETUAL" and row.get("quoteAsset") == settings.MARKET_QUOTE_ASSET
                        and not is_measure_symbol(row["symbol"]))
        # Publish only complete, nonempty snapshots. Failed upstream reads keep
        # both the previous database directory and cache available to clients.
        if not result:
            raise ValueError("Empty market directory")
        if refresh:
            with transaction.atomic():
                MarketSymbol.objects.filter(quote_asset=settings.MARKET_QUOTE_ASSET).exclude(symbol__in=result).update(active=False)
                onboard = {row["symbol"]: int(row.get("onboardDate", 0)) for row in info["symbols"] if row["symbol"] in result}
                objects = [MarketSymbol(symbol=symbol, quote_asset=settings.MARKET_QUOTE_ASSET,
                                        onboard_date=onboard[symbol]) for symbol in result]
                MarketSymbol.objects.bulk_create(objects, update_conflicts=True,
                    update_fields=["quote_asset", "onboard_date", "active", "updated_at"],
                    unique_fields=["symbol"] if connection.vendor != "mysql" else None)
        directory_changed = (settings.SHARED_SIGNAL_ENGINE or settings.SIGNAL_MODULE_ONLY) and cache.get("market:universe:last") != result
        cache.set(key, result, 300)
        cache.set("market:universe:last", result, 86400)
        cache.set("market:onboard", {row["symbol"]: int(row.get("onboardDate", 0))
                                     for row in info["symbols"] if row["symbol"] in result}, 86400)
        if directory_changed:
            from signal_engine import live_queue
            transaction.on_commit(lambda: live_queue.enqueue([live_queue.SCOPE_CHANGED]))
    return result


def ticker_payload(raw, now=None):
    return {"symbol": raw["s"] if "s" in raw else raw["symbol"],
            "lastPrice": float(raw.get("c", raw.get("lastPrice", 0))),
            "highPrice": float(raw.get("h", raw.get("highPrice")) or 0),
            "lowPrice": float(raw.get("l", raw.get("lowPrice")) or 0),
            "quoteVolume24h": float(raw.get("q", raw.get("quoteVolume", 0))),
            "priceChangePercent24h": float(raw.get("P", raw.get("priceChangePercent", 0))),
            "eventTime": int(raw.get("E", now or time.time() * 1000))}


def update_tickers(rows, *, emit=True):
    allowed = set(symbols())
    current = cache.get("market:tickers", {})
    updates = []
    for raw in rows:
        item = ticker_payload(raw)
        old = current.get(item["symbol"])
        if item["symbol"] in allowed and (old is None or item["eventTime"] >= old["eventTime"]):
            current[item["symbol"]] = item
            updates.append(item)
    cache.set("market:tickers", current, 86400)
    if emit and updates:
        event_time = max((item["eventTime"] for item in updates), default=0)
        bus.publish_batch("market.ticker.batch", [("all", {"items": updates, "eventTime": event_time})])
    return current


def tickers(*, cached_only=False):
    current = cache.get("market:tickers")
    if not current:
        if cached_only:
            return []
        current = update_tickers(public_request("/fapi/v1/ticker/24hr"), emit=False)
    return sorted(current.values(), key=lambda row: row["quoteVolume24h"], reverse=True)


def from_model(row):
    return {"symbol": row.symbol, "contractType": "PERPETUAL", "interval": row.interval,
            "openTime": row.open_time, "closeTime": row.close_time, "closed": True,
            "eventTime": row.close_time, **{wire: str(getattr(row, field)) for wire, field in FIELD_MAP.items()}}


@transaction.atomic
def persist(rows):
    closed = [row for row in rows if row["closed"]]
    if not closed:
        return
    universe = published_universe_for_write()
    if universe:
        allowed = set(universe)
        closed = [row for row in closed if row["symbol"] in allowed]
        if not closed:
            return
    # Duplicate close events and REST repair share the same database identity.
    # Concurrent upserts acquire the affected candle locks in the same order.
    closed.sort(key=lambda row: (row["symbol"], row["interval"], row["openTime"]))
    objects = [MarketCandle(symbol=row["symbol"], interval=row["interval"],
                            open_time=row["openTime"], close_time=row["closeTime"],
                            **{field: row[wire] for wire, field in FIELD_MAP.items()}) for row in closed]
    def write():
        MarketCandle.objects.bulk_create(objects, update_conflicts=True,
                                        update_fields=["close_time", *FIELD_MAP.values()],
                                        unique_fields=["symbol", "interval", "open_time"] if connection.vendor != "mysql" else None)

    if settings.SHARED_SIGNAL_ENGINE or settings.SIGNAL_MODULE_ONLY:
        from signal_engine.patterns import persist_with_wakeups
        persist_with_wakeups(closed, write)
    else:
        write()
    if settings.SIGNAL_MODULE_ONLY:
        return
    for symbol, interval in {(row["symbol"], row["interval"]) for row in closed}:
        transaction.on_commit(lambda symbol=symbol, interval=interval: history_cache.invalidate(symbol, interval))


def warm_history(symbol, interval, before=None, *, prewarm=False):
    """A shared, limit-independent hot window, also populated at startup."""
    revision_key = history_cache.revision_key(symbol, interval)
    revision = cache.get(revision_key, "initial")
    key = f"market:history:v4:{symbol}:{interval}:{before or 'latest'}:{revision}"
    def read_window():
        query = MarketCandle.objects.filter(symbol=symbol, interval=interval)
        if before is not None:
            query = query.filter(open_time__lt=before)
        size = HOT_WINDOW_SIZE[interval] if before is None else 1500
        return [from_model(row) for row in reversed(list(query.order_by("-open_time")[:size]))]
    return history_cache.read_through(key, read_window, prewarm=prewarm,
                                      revision_key=revision_key, revision=revision)


def partial_bucket(symbol, interval, now):
    width = INTERVAL_MS[interval]
    start = bucket_open_time(now, interval)
    source_interval = "1h" if interval in HOURLY_AGGREGATED_INTERVALS else "1m"
    # Like USDC's selectClosedInRange: only read this forming bucket.
    # Warming 3000 unrelated minutes here made a cache miss delay first paint.
    source = MarketCandle.objects.filter(symbol=symbol, interval=source_interval,
        open_time__gte=start, open_time__lt=start + width).order_by("open_time")
    minutes = {row.open_time: from_model(row) for row in source}
    live = cache.get(f"market:live:{symbol}:{source_interval}")
    if source_interval != "1m" and (not live or live["openTime"] < bucket_open_time(now, source_interval)):
        live = partial_bucket(symbol, source_interval, now)
    if live and start <= live["openTime"] <= now:
        minutes[live["openTime"]] = live
    ordered = sorted(minutes.values(), key=lambda row: row["openTime"])
    if not ordered or ordered[0]["openTime"] != start:
        return None
    return aggregate_bucket(ordered, interval, source_interval=source_interval, partial=True)


SYNC_FILL_COOLDOWN = 30
SYNC_FILL_TIMEOUT = 4
# Fast recent-1m healing: the collector sweeps the universe in bounded batches
# so user-visible gaps close within minutes instead of waiting for the
# deep-history maintenance rotation. Deeper gaps stay the durable queue's job.
GAP_REPAIR_WINDOW_MS = 24 * 3600 * 1000
GAP_SWEEP_INTERVAL_SECONDS = 30
GAP_SWEEP_BATCH_SIZE = 40


def active_viewed_symbols():
    """Symbols with a live kline subscription within the active window, newest first."""
    try:
        client = bus.connection()
        now = int(time.time())
        members = client.zrevrangebyscore(bus.ACTIVE_SYMBOLS_KEY, now, now - bus.ACTIVE_SYMBOLS_WINDOW)
    except Exception:
        return []
    return [member.decode("utf-8") if isinstance(member, bytes) else str(member) for member in members]


def sync_backfill(symbol, interval):
    """One bounded in-request exchange page so a stale first screen heals itself.

    Mirrors the USDC controller: fall back to the durable repair worker whenever
    the shared budget, cooldown or exchange is unavailable, never retry in a
    loop; the per-stream cooldown key coalesces concurrent readers.
    """
    from common.binance import rate_limit_cooldown_remaining
    from market_stream import repair
    if rate_limit_cooldown_remaining("futures") > 0:
        return False
    if not cache.add(f"market:syncfill:{symbol}:{interval}", 1, SYNC_FILL_COOLDOWN):
        return False
    try:
        rows = repair.fetch_page(symbol, interval, budget_priority="normal",
                                 timeout=SYNC_FILL_TIMEOUT)
    except Exception as exc:
        log.info("Market sync backfill deferred symbol=%s interval=%s (%s)",
                 symbol, interval, type(exc).__name__)
        return False
    if not rows:
        return False
    with transaction.atomic():
        persist(rows)
    # TestCase never commits, and readers must not wait for the commit hook.
    history_cache.invalidate(symbol, interval)
    publish_live_batch([row for row in rows if not row["closed"]], emit=False)
    return True


def load_history(symbol, interval, limit=300, before=None, *, schedule_repair=True):
    """Local snapshot first; one bounded exchange page heals a stale or gapped tail."""
    from market_stream import repair
    now = int(time.time() * 1000)
    width = INTERVAL_MS[interval]
    if before is None:
        history_cache.mark_latest_read(symbol, interval)
    stored = warm_history(symbol, interval, before)[-limit:]
    current_open = bucket_open_time(now, interval)

    def tail_state():
        stale = not stored or stored[-1]["openTime"] < current_open - width
        gaps = any(b["openTime"] - a["openTime"] != width for a, b in zip(stored, stored[1:]))
        return stale, gaps

    stale, gaps = tail_state()
    stale = before is None and stale
    # 连续性优先：尾根过期或存在缺口时同步补一页，保证最新 K 线开盘与上根收盘衔接；
    # 客户端缓存/预取承担切币速度，后端不为速度牺牲数据连续。
    if schedule_repair and before is None and (stale or gaps) and sync_backfill(symbol, interval):
        now = int(time.time() * 1000)
        stored = warm_history(symbol, interval, before)[-limit:]
        current_open = bucket_open_time(now, interval)
        stale, gaps = tail_state()
    pending = False
    if schedule_repair and (len(stored) < limit or stale or gaps):
        task = repair.schedule(symbol, interval, before=before)
        pending = not task.completed_at or task.attempts > 0 or task.lease_until > time.time() or task.due_at <= time.time()
        if stale and task.completed_at and time.time() - task.completed_at >= 60:
            pending = True
    if before is None:
        live = cache.get(f"market:live:{symbol}:{interval}")
        if (not live or live["openTime"] < current_open) and interval != "1m":
            live = partial_bucket(symbol, interval, now)
        if live and live["openTime"] >= current_open:
            merged = {row["openTime"]: row for row in stored}
            merged[live["openTime"]] = live
            stored = sorted(merged.values(), key=lambda row: row["openTime"])[-limit:]
    return {"symbol": symbol, "interval": interval, "items": [wire_candle(row) for row in stored],
            "lastOpenTime": stored[-1]["openTime"] if stored else None,
            "serverTime": now, "stale": stale, "historyPending": pending,
            "hasMoreHistory": pending or len(stored) == limit}


def repair_minute_gaps(symbol, *, now=None):
    """Repair one bounded page per pass, including gaps older than the warm tail."""
    close_old_connections()
    try:
        now = int(time.time() * 1000) if now is None else now
        retained = candle_retention_cutoff(now, "1m", RETENTION_DAYS["1m"])
        times = MarketCandle.objects.filter(symbol=symbol, interval="1m", open_time__gte=retained).order_by("open_time").values_list("open_time", flat=True)
        previous = None
        for at in times.iterator(chunk_size=2000):
            if previous is not None and at > previous + 60000:
                start = previous + 60000
                end = min(at-1, start+1000*60000-1)
                rows = _fetch_minutes(symbol, start, end, now)
                return len(rows)
            previous = at
        return 0
    finally:
        close_old_connections()


def candle_page(params, **options):
    if settings.MARKET_PROVIDER == "bitget":
        from market_stream.bitget import candles
        return candles(params["pair"], params["interval"], start=params.get("startTime"),
                       end=params.get("endTime"), limit=params["limit"])
    return public_request("/fapi/v1/continuousKlines", params, **options)


def _fetch_minutes(symbol, start, end, now):
    from market_stream.catalog import published_universe

    universe = published_universe()
    if universe and symbol not in universe:
        return []
    raw = candle_page({"pair": symbol, "contractType": "PERPETUAL",
        "interval": "1m", "startTime": start, "endTime": end, "limit": 1000})
    rows = [rest_candle(symbol, "1m", row, now) for row in raw if start <= row[0] <= end]
    with transaction.atomic():
        persist(rows)
    return rows


def reaggregate_parent_buckets(symbol, minute_start, minute_end, *, now=None):
    """Re-aggregate closed parent buckets that a 1m repair made complete again.

    Aggregates 1m-sourced intervals before hourly-sourced ones so a healed 1h
    bucket feeds its parents. Skips still-forming buckets; missing source rows
    mean the bucket stays missing for the maintenance rotation to retry.
    """
    now = int(time.time() * 1000) if now is None else now
    for interval, width in INTERVAL_MS.items():
        if interval == "1m" or (settings.MARKET_PROVIDER == "bitget" and settings.SIGNAL_MODULE_ONLY and interval not in PREWARM_INTERVALS):
            continue
        source_interval = "1h" if interval in HOURLY_AGGREGATED_INTERVALS else "1m"
        first = bucket_open_time(minute_start, interval)
        for bucket in range(first, minute_end, width):
            if bucket + width > now:
                continue
            if MarketCandle.objects.filter(symbol=symbol, interval=interval, open_time=bucket).exists():
                continue
            minutes = MarketCandle.objects.filter(symbol=symbol, interval=source_interval,
                                                  open_time__gte=bucket, open_time__lt=bucket + width).order_by("open_time")
            result = aggregate_complete([from_model(row) for row in minutes], interval, source_interval=source_interval)
            if result:
                with transaction.atomic():
                    persist([result])
                publish_live_batch([result])


def repair_recent_minute_gaps(symbol, *, now=None):
    """Fast path: heal recent 1m gaps and re-aggregate their parent buckets.

    One bounded page per pass, like repair_minute_gaps; the collector sweeps
    symbols in rotation so recent user-visible gaps close within minutes.
    """
    close_old_connections()
    try:
        now = int(time.time() * 1000) if now is None else now
        current_open = bucket_open_time(now, "1m")
        window_start = now - GAP_REPAIR_WINDOW_MS
        last_expected = current_open - 60000
        # Fast-path: a single index-only aggregate proves zero interior and tail gaps
        # without streaming 1,440 open_time rows per symbol into Python every sweep.
        stats = MarketCandle.objects.filter(
            symbol=symbol, interval="1m", open_time__gte=window_start, open_time__lt=current_open
        ).aggregate(cnt=Count("id"), first=Min("open_time"), last=Max("open_time"))
        cnt = stats["cnt"] or 0
        first = stats["first"]
        last = stats["last"]
        if (
            cnt > 0
            and first is not None
            and last is not None
            and last == last_expected
            and (last - first) % 60000 == 0
            and (last - first) // 60000 + 1 == cnt
        ):
            return 0
        times = MarketCandle.objects.filter(symbol=symbol, interval="1m", open_time__gte=window_start).order_by("open_time").values_list("open_time", flat=True)
        previous = None
        for at in times.iterator(chunk_size=2000):
            if previous is not None and at > previous + 60000:
                start = previous + 60000
                end = min(at - 1, start + 1000 * 60000 - 1)
                rows = _fetch_minutes(symbol, start, end, now)
                if rows:
                    reaggregate_parent_buckets(symbol, start, end + 1, now=now)
                    return len(rows)
                return 0
            previous = at
        if previous is not None and previous < last_expected:
            start = previous + 60000
            end = min(current_open - 1, start + 1000 * 60000 - 1)
            if start <= end:
                rows = _fetch_minutes(symbol, start, end, now)
                if rows:
                    reaggregate_parent_buckets(symbol, start, end + 1, now=now)
                    return len(rows)
        return 0
    finally:
        close_old_connections()


def publish_live_batch(rows, *, emit=True):
    """No database access: live display never waits for closed-bar storage."""
    if not rows or settings.SIGNAL_MODULE_ONLY:
        return
    with LIVE_STATE_LOCK:
        previous_rows = cache.get_many([f"market:live:{row['symbol']}:{row['interval']}" for row in rows])
        updates, events = {}, []
        for row in rows:
            key = f"market:live:{row['symbol']}:{row['interval']}"
            previous = previous_rows.get(key)
            if previous and not row["closed"] and (
                (row["openTime"], row["eventTime"]) < (previous["openTime"], previous["eventTime"])
                or (previous["closed"] and previous["openTime"] == row["openTime"])
            ):
                continue
            if not previous or (row["openTime"], row["eventTime"]) >= (previous["openTime"], previous["eventTime"]) or (
                row["closed"] and row["openTime"] == previous["openTime"]
            ):
                updates[key] = row
                previous_rows[key] = row
            events.append((f"{row['symbol']}:{row['interval']}", wire_candle(row)))
        cache.set_many(updates, 180)
        if emit:
            for start in range(0, len(events), LIVE_PUBLISH_CHUNK_SIZE):
                bus.publish_batch("market.kline", events[start:start + LIVE_PUBLISH_CHUNK_SIZE])


def consume_batch(rows):
    close_old_connections()
    try:
        live = [row for row in rows if not row["closed"]]
        closed = [row for row in rows if row["closed"]]
        publish_live_batch(live)
        if not closed:
            return
        with transaction.atomic():
            persist(closed)
        publish_live_batch(closed)
        for row in closed:
            if row["interval"] == "1m":
                aggregate_closed(row)
    finally:
        close_old_connections()


def aggregate_closed(last):
    end = last["openTime"] + 60000
    periods = [(interval, width, "1h" if interval in HOURLY_AGGREGATED_INTERVALS else "1m")
               for interval, width in INTERVAL_MS.items()
               if interval != "1m" and bucket_open_time(end, interval) == end
               and (settings.MARKET_PROVIDER != "bitget" or not settings.SIGNAL_MODULE_ONLY or interval in PREWARM_INTERVALS)]
    rows_by_source = {}
    for interval, width, source_interval in periods:
        if source_interval not in rows_by_source:
            # Load the shared window on first use. The 1h bar for this close
            # has already been persisted when an hourly-sourced period runs.
            longest = max(size for _, size, source in periods if source == source_interval)
            candles = MarketCandle.objects.filter(symbol=last["symbol"], interval=source_interval,
                                                  open_time__gte=end - longest, open_time__lt=end).order_by("open_time")
            rows_by_source[source_interval] = [from_model(row) for row in candles]
        window = [row for row in rows_by_source[source_interval] if row["openTime"] >= end - width]
        result = aggregate_complete(window, interval, source_interval=source_interval)
        if result:
            with transaction.atomic():
                persist([result])
            publish_live_batch([result])
