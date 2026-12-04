"""Shared bounds for the Web market filters, computed outside request handling."""
import time

from django.core.cache import cache
from django.db import close_old_connections
from django.db.models import Max, Min

from market_stream.core import INTERVAL_MS, bucket_open_time
from market_stream.models import MarketCandle
from market_stream.service import RETENTION_DAYS


CACHE_KEY = "market:daily-ranges:v1"
REFRESH_SECONDS = 300


def refresh_daily_ranges(symbols, *, now=None):
    day = INTERVAL_MS["1d"]
    today = bucket_open_time(int(time.time() * 1000) if now is None else now, "1d")
    cutoff = today - RETENTION_DAYS["1d"] * day
    onboard = cache.get("market:onboard", {})
    close_old_connections()
    try:
        # Bounded symbol ranges use the (symbol, interval, open_time) index.
        # Publish the snapshot only after every batch has succeeded.
        active = sorted(set(symbols))
        ranges = {}
        for offset in range(0, len(active), 16):
            bounds = (
                MarketCandle.objects.filter(symbol__in=active[offset:offset + 16], interval="1d",
                                            open_time__gte=cutoff, open_time__lt=today)
                .values("symbol")
                .annotate(first=Min("open_time"), last=Max("open_time"), high=Max("high_price"), low=Min("low_price"))
            )
            for row in bounds:
                symbol = row["symbol"]
                first_full_day = bucket_open_time(onboard.get(symbol, 0) - 1, "1d") + day
                if row["first"] <= max(first_full_day, cutoff) and row["last"] == today - day and row["low"] > 0:
                    ranges[symbol] = {"high": str(row["high"]), "low": str(row["low"])}
        payload = {"ranges": ranges, "asOf": today}
        cache.set(CACHE_KEY, payload, timeout=REFRESH_SECONDS * 6)
        return payload
    finally:
        close_old_connections()


def daily_ranges_snapshot():
    return cache.get(CACHE_KEY) or {"ranges": {}, "asOf": None}
