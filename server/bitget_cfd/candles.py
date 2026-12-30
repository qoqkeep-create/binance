"""Persistent MySQL candle store & incremental sync for Bitget TradFi Gold (XAUUSD)."""
from __future__ import annotations

import logging
import time
from decimal import Decimal

from django.core.cache import cache
from django.db import close_old_connections, connection

from bitget_cfd.client import (
    INTERVAL_MS,
    NATIVE_INTERVALS,
    SUPPORTED_INTERVALS,
    BitgetCfdError,
    _public_get,
    aggregate_candles,
    infer_account_mode,
    normalize_gold_symbol,
    symbol_for_mode,
)
from bitget_cfd.models import BitgetCfdBinding, BitgetGoldCandle

log = logging.getLogger(__name__)

# Target cached history depth per native interval (mirrors crypto MarketCandle UX).
TARGET_CACHE_BARS = {
    "1m": 3000,   # ~2+ trading days (also feeds 600 bars of 5m)
    "15m": 2000,  # ~30+ trading days (also feeds 1000 bars of 30m)
    "1h": 2000,   # ~120+ trading days
    "4h": 1500,   # ~1 year
    "1d": 1200,   # ~4+ years (all Bitget daily gold history)
}
TAIL_SYNC_COOLDOWN_SECONDS = {
    "1m": 15,
    "15m": 30,
    "1h": 60,
    "4h": 120,
    "1d": 300,
}


def _row_to_dict(row: BitgetGoldCandle) -> dict:
    return {
        "openTime": int(row.open_time),
        "open": float(row.open_price),
        "high": float(row.high_price),
        "low": float(row.low_price),
        "close": float(row.close_price),
    }


def _persist_raw_bars(symbol: str, interval: str, side: str, raw_rows: list) -> list[int]:
    """Bulk upsert Bitget [ts, O, H, L, C] rows into MySQL BitgetGoldCandle."""
    objs = []
    seen: set[int] = set()
    for item in raw_rows:
        if not isinstance(item, list) or len(item) < 5:
            continue
        ts = int(item[0])
        if ts in seen:
            continue
        seen.add(ts)
        objs.append(
            BitgetGoldCandle(
                symbol=symbol,
                interval=interval,
                side=side,
                open_time=ts,
                open_price=Decimal(str(item[1])),
                high_price=Decimal(str(item[2])),
                low_price=Decimal(str(item[3])),
                close_price=Decimal(str(item[4])),
            )
        )
    if not objs:
        return []
    extra = (
        {"unique_fields": ["symbol", "interval", "side", "open_time"]}
        if connection.features.supports_update_conflicts_with_target
        else {}
    )
    BitgetGoldCandle.objects.bulk_create(
        objs,
        batch_size=500,
        update_conflicts=True,
        update_fields=["open_price", "high_price", "low_price", "close_price"],
        **extra,
    )
    return sorted(seen)


def _fetch_and_store_pages(
    symbol: str,
    interval: str,
    side: str,
    *,
    end_time: int | None = None,
    max_pages: int = 3,
    target_new_bars: int = 300,
) -> tuple[int, bool]:
    """Fetch backwards from Bitget CFD history-candlestick and persist into MySQL.

    Returns (fetched_count, reached_exchange_end).
    Note: Bitget returns max 90 bars/page for 1d (90-day query window) and max 100
    for intraday intervals, so we only treat empty response or non-advancing oldest
    timestamp as end-of-history.
    """
    cursor = end_time
    total = 0
    exhausted = False
    for page in range(max_pages):
        params: dict[str, object] = {
            "symbol": symbol,
            "interval": interval,
            "side": side,
            "limit": 100,
        }
        if cursor is not None:
            params["endTime"] = cursor
        raw = _public_get("/api/v3/cfd/market/history-candlestick", params)
        if not isinstance(raw, list) or not raw:
            exhausted = True
            break
        timestamps = _persist_raw_bars(symbol, interval, side, raw)
        if not timestamps:
            exhausted = True
            break
        oldest = timestamps[0]
        total += len(timestamps)
        if cursor is not None and oldest >= cursor:
            exhausted = True
            break
        cursor = oldest - 1
        if total >= target_new_bars:
            break
        if page + 1 < max_pages:
            time.sleep(0.08)
    return total, exhausted


def _sync_tail_if_stale(symbol: str, interval: str, side: str, *, force: bool = False) -> None:
    """Keep the newest candle(s) fresh with a short cooldown per (symbol, interval, side)."""
    cd_key = f"bitget_cfd:tail_sync:{symbol}:{interval}:{side}"
    if not force and cache.get(cd_key):
        return
    cache.set(cd_key, 1, timeout=TAIL_SYNC_COOLDOWN_SECONDS.get(interval, 30))
    try:
        latest_ts = (
            BitgetGoldCandle.objects.filter(symbol=symbol, interval=interval, side=side)
            .order_by("-open_time")
            .values_list("open_time", flat=True)
            .first()
        )
        now_ms = int(time.time() * 1000)
        width = INTERVAL_MS[interval]
        # Fetch 1 page if we already have recent data, else up to 5 pages to warm initial history quickly
        if latest_ts is None:
            _fetch_and_store_pages(symbol, interval, side, max_pages=5, target_new_bars=500)
        elif now_ms - latest_ts >= width:
            gap_bars = min(500, max(10, (now_ms - latest_ts) // width + 5))
            max_pages = min(5, max(1, (gap_bars + 89) // 90))
            _fetch_and_store_pages(symbol, interval, side, max_pages=max_pages, target_new_bars=gap_bars)
    except BitgetCfdError as exc:
        log.warning("Bitget gold tail sync failed %s %s %s: %s", symbol, interval, side, exc)


def _load_native_cached(
    symbol: str,
    interval: str,
    side: str,
    *,
    limit: int,
    before: int | None,
) -> tuple[list[dict], bool]:
    qs = BitgetGoldCandle.objects.filter(symbol=symbol, interval=interval, side=side)
    if before is None:
        _sync_tail_if_stale(symbol, interval, side)
    else:
        qs = qs.filter(open_time__lt=before)

    rows = list(qs.order_by("-open_time")[:limit])
    exhausted = False
    if len(rows) < limit:
        oldest_existing = rows[-1].open_time if rows else before
        needed = limit - len(rows)
        max_pages = min(6, max(2, (needed + 89) // 90))
        try:
            _, exhausted = _fetch_and_store_pages(
                symbol,
                interval,
                side,
                end_time=(oldest_existing - 1) if oldest_existing is not None else None,
                max_pages=max_pages,
                target_new_bars=needed + 20,
            )
            qs2 = BitgetGoldCandle.objects.filter(symbol=symbol, interval=interval, side=side)
            if before is not None:
                qs2 = qs2.filter(open_time__lt=before)
            rows = list(qs2.order_by("-open_time")[:limit])
        except BitgetCfdError as exc:
            log.warning("Bitget gold backfill failed %s %s %s: %s", symbol, interval, side, exc)

    rows.reverse()
    items = [_row_to_dict(r) for r in rows]
    has_more = (not exhausted) and (len(items) >= limit or (before is None and len(items) > 0))
    return items, has_more


def load_cached_gold_candles(
    symbol: str = "XAUUSD",
    interval: str = "15m",
    *,
    side: str = "buy",
    limit: int = 500,
    before: int | None = None,
) -> dict:
    """Serve deep historical XAUUSD candles from MySQL cache with seamless backfill."""
    sym = normalize_gold_symbol(symbol)
    if interval not in SUPPORTED_INTERVALS:
        raise BitgetCfdError(f"不支持的周期：{interval}，可选：{', '.join(SUPPORTED_INTERVALS)}")
    side_clean = "sell" if side == "sell" else "buy"
    limit_clean = max(50, min(int(limit or 500), 1500))
    before_int = int(before) if before not in (None, "") else None

    # Derived interval -> (native_source_interval, multiplier)
    DERIVED_SOURCE = {
        "5m": ("1m", 5),
        "30m": ("15m", 2),
        "2h": ("1h", 2),
        "8h": ("1h", 8),
        "12h": ("1h", 12),
        "16h": ("1h", 16),
        "3d": ("1d", 3),
        "1w": ("1d", 7),
    }

    if interval in NATIVE_INTERVALS:
        items, has_more = _load_native_cached(sym, interval, side_clean, limit=limit_clean, before=before_int)
        total_cached = BitgetGoldCandle.objects.filter(symbol=sym, interval=interval, side=side_clean).count()
    elif interval in DERIVED_SOURCE:
        src_iv, mult = DERIVED_SOURCE[interval]
        src_limit = min(4000, limit_clean * mult + mult)
        src_items, has_more = _load_native_cached(sym, src_iv, side_clean, limit=src_limit, before=before_int)
        items = aggregate_candles(src_items, interval)
        if before_int is not None:
            items = [b for b in items if b["openTime"] < before_int]
        items = items[-limit_clean:]
        total_cached = BitgetGoldCandle.objects.filter(symbol=sym, interval=src_iv, side=side_clean).count() // mult
    else:
        items, has_more, total_cached = [], False, 0

    return {
        "symbol": sym,
        "interval": interval,
        "side": side_clean,
        "items": items,
        "hasMoreHistory": has_more,
        "totalCached": total_cached,
        "oldestOpenTime": items[0]["openTime"] if items else None,
        "newestOpenTime": items[-1]["openTime"] if items else None,
    }


def backfill_symbol_history(symbol: str = "XAUUSD", *, side: str = "buy", intervals=NATIVE_INTERVALS) -> dict[str, int]:
    """Pre-populate deep MySQL candle cache across all native intervals for a gold symbol."""
    close_old_connections()
    sym = normalize_gold_symbol(symbol)
    summary: dict[str, int] = {}
    for iv in intervals:
        target = TARGET_CACHE_BARS.get(iv, 1500)
        # Step 1: refresh latest tail
        _sync_tail_if_stale(sym, iv, side, force=True)
        count = BitgetGoldCandle.objects.filter(symbol=sym, interval=iv, side=side).count()
        # Step 2: backfill older history until target reached or exchange exhausted
        while count < target:
            oldest = (
                BitgetGoldCandle.objects.filter(symbol=sym, interval=iv, side=side)
                .order_by("open_time")
                .values_list("open_time", flat=True)
                .first()
            )
            fetched, exhausted = _fetch_and_store_pages(
                sym,
                iv,
                side,
                end_time=(oldest - 1) if oldest is not None else None,
                max_pages=5,
                target_new_bars=min(500, target - count),
            )
            new_count = BitgetGoldCandle.objects.filter(symbol=sym, interval=iv, side=side).count()
            if exhausted or fetched == 0 or new_count <= count:
                count = new_count
                break
            count = new_count
            time.sleep(0.15)
        summary[iv] = count
    close_old_connections()
    return summary


def sync_active_gold_tails() -> None:
    """Lightweight periodic job (every 60s) to keep cached XAUUSD & XAGUSD bars fresh in MySQL."""
    close_old_connections()
    try:
        symbols = {"XAUUSD", "XAGUSD"}
        for sym in BitgetCfdBinding.objects.filter(status=1).values_list("symbol", flat=True).distinct():
            if sym:
                mode = infer_account_mode(sym)
                symbols.add(symbol_for_mode("XAUUSD", mode))
                symbols.add(symbol_for_mode("XAGUSD", mode))
        for sym in sorted(symbols):
            for iv in NATIVE_INTERVALS:
                _sync_tail_if_stale(sym, iv, "buy", force=False)
    except Exception as exc:
        log.warning("sync_active_gold_tails failed: %s", exc)
    finally:
        close_old_connections()
