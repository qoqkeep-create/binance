"""Shared bounds for the Web market filters, computed outside request handling."""
import logging
import time

from django.core.cache import cache
from django.db import close_old_connections, connection
from django.db.models import Max, Min

from market_stream.core import INTERVAL_MS, bucket_open_time
from market_stream.history_cache import revision_key
from market_stream.models import MarketCandle
from market_stream.service import RETENTION_DAYS


log = logging.getLogger(__name__)
CACHE_KEY = "market:daily-ranges:v1"
POLL_SECONDS = 15
AUDIT_SECONDS = 3600
DAY = INTERVAL_MS["1d"]


def _load_bounds(symbols, today, onboard):
    cutoff = today - RETENTION_DAYS["1d"] * DAY
    ranges = {}
    for offset in range(0, len(symbols), 16):
        bounds = (
            MarketCandle.objects.filter(symbol__in=symbols[offset:offset + 16], interval="1d",
                                        open_time__gte=cutoff, open_time__lt=today)
            .values("symbol")
            .annotate(first=Min("open_time"), last=Max("open_time"), high=Max("high_price"), low=Min("low_price"))
        )
        for row in bounds:
            symbol = row["symbol"]
            first_full_day = bucket_open_time(onboard.get(symbol, 0) - 1, "1d") + DAY
            if row["first"] <= max(first_full_day, cutoff) and row["last"] == today - DAY and row["low"] > 0:
                ranges[symbol] = {"high": str(row["high"]), "low": str(row["low"])}
    return ranges


class DailyRanges:
    """One collector owns the snapshot and tracks post-commit candle revisions."""

    def __init__(self):
        self.inputs = {}
        self.last_full_at = None

    def refresh(self, symbols, *, now=None):
        if not symbols:
            return daily_ranges_snapshot()
        now = int(time.time() * 1000) if now is None else now
        today = bucket_open_time(now, "1d")
        keys = {symbol: revision_key(symbol, "1d") for symbol in symbols}
        values = cache.get_many([CACHE_KEY, "market:onboard", *keys.values()])
        onboard = values.get("market:onboard", {})
        inputs = {symbol: (values.get(key), onboard.get(symbol, 0)) for symbol, key in keys.items()}
        previous = values.get(CACHE_KEY) or {"ranges": {}, "asOf": None}
        # The UTC day also moves the retention edge. A full audit repairs lost
        # revision notifications after Redis or process failures.
        full = (previous["asOf"] != today or self.last_full_at is None
                or now - self.last_full_at >= AUDIT_SECONDS * 1000)
        if not full and inputs == self.inputs:
            return previous
        dirty = sorted(symbol for symbol, state in inputs.items() if full or self.inputs.get(symbol) != state)
        ranges = {} if full else {symbol: price for symbol, price in previous["ranges"].items() if symbol in inputs}
        for symbol in dirty:
            ranges.pop(symbol, None)
        recycle_connection = not connection.in_atomic_block
        if recycle_connection:
            close_old_connections()
        try:
            ranges.update(_load_bounds(dirty, today, onboard))
            payload = {"ranges": ranges, "asOf": today}
            cache.set(CACHE_KEY, payload, timeout=AUDIT_SECONDS * 4)
        finally:
            if recycle_connection:
                close_old_connections()
        # Remember the token read before the query. A close committed during
        # this pass will still be picked up at the next poll.
        self.inputs = inputs
        if full:
            self.last_full_at = now
        log.info("Daily market ranges updated symbols=%s refreshed=%s full=%s", len(inputs), len(dirty), full)
        return payload


def daily_ranges_snapshot():
    return cache.get(CACHE_KEY) or {"ranges": {}, "asOf": None}
