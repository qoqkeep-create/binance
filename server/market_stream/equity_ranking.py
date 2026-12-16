"""Keep only issuer ranking. No stock prices enter the perpetual quote feed."""
import csv
from decimal import Decimal, InvalidOperation
import io
import time

import requests
from django.core.cache import cache

SCREENER = "https://api.nasdaq.com/api/screener/stocks?tableonly=true&limit=10000&offset=0&download=true"
SECURITIES = "https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqtraded.txt"
RANKING = "equity-perps:company-rank:v1"
LIMIT = 30
REFRESH_SECONDS = 6 * 3600
# Binance / Nasdaq Trader / Nasdaq Screener use different class-share punctuation.
LISTING_ALIASES = {"BRKB": "BRK.B"}


def rank_companies(pairs, listings, screener):
    eligible = {r["Symbol"] for r in listings if r.get("Nasdaq Traded") == "Y"
                and r.get("Test Issue") == "N" and r.get("ETF") == "N"}
    contracts = {}
    for pair in pairs:
        base = pair.removesuffix("USDT")
        listing = LISTING_ALIASES.get(base, base)
        if listing in eligible:
            contracts[listing.replace(".", "/")] = pair
    values = {}
    for row in screener:
        symbol = contracts.get(row.get("symbol"))
        if not symbol or "preferred" in (row.get("name") or "").lower():
            continue
        try:
            cap = Decimal(str(row.get("marketCap")))
        except InvalidOperation:
            continue
        if cap.is_finite() and cap > 0:
            values[symbol] = cap
    return sorted(values, key=lambda s: (-values[s], s))


def refresh(pairs):
    """Publish a complete ranking only. A provider outage keeps the last good set."""
    if not pairs:
        return
    previous = cache.get(RANKING)
    now = int(time.time())
    if previous:
        if len(previous["symbols"]) > LIMIT:
            previous = {**previous, "symbols": previous["symbols"][:LIMIT]}
            cache.set(RANKING, previous, max(1, 7 * 86400 - (now - previous["asOf"])))
        if now - previous["asOf"] < REFRESH_SECONDS and set(previous["symbols"]).issubset(pairs):
            return
    if not cache.add(RANKING + ":attempt", True, 240):
        return
    headers = {"User-Agent": "TradeTools-market-catalog/1.0", "Accept": "application/json,text/csv,*/*"}
    directory = requests.get(SECURITIES, headers=headers, timeout=(4, 12))
    directory.raise_for_status()
    stocks = requests.get(SCREENER, headers=headers, timeout=(4, 12))
    stocks.raise_for_status()
    listings = csv.DictReader(io.StringIO(directory.content.decode("utf-8-sig")), delimiter="|")
    data = stocks.json()["data"]
    rows = data["rows"]
    if int(data.get("totalrecords") or 0) > len(rows):
        raise ValueError("Truncated company screener")
    ordered = rank_companies(pairs, listings, rows)
    if len(ordered) < LIMIT:
        raise ValueError("Incomplete issuer ranking")
    cache.set(RANKING, {"asOf": now, "symbols": ordered[:LIMIT]}, 7 * 86400)


def pool(pairs):
    active = set(pairs)
    ranking = cache.get(RANKING) or {}
    return [s for s in ranking.get("symbols", []) if s in active][:LIMIT]
