"""Rank issuers without importing any stock prices into the perpetual quote feed."""
import csv
from decimal import Decimal, InvalidOperation
import io
import logging
import time

import requests
from django.core.cache import cache

from market_stream.equity_profiles import FEATURED, PROFILES

log = logging.getLogger(__name__)
SCREENER = "https://api.nasdaq.com/api/screener/stocks?tableonly=true&limit=10000&offset=0&download=true"
SECURITIES = "https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqtraded.txt"
RANKING = "equity-perps:company-rank:v1"
LIMIT = 30
MAX_POOL_SIZE = LIMIT + len(FEATURED)
REFRESH_SECONDS = 6 * 3600
FALLBACK_RETRY_SECONDS = 1800
# Binance / Nasdaq Trader / Nasdaq Screener use different class-share punctuation.
LISTING_ALIASES = {"BRKB": "BRK.B", "STXX": "STX"}
# Deterministic fallback order used only when Nasdaq is unreachable and no cached ranking exists.
FALLBACK_COMPANIES = (
    "NVDAUSDT", "AAPLUSDT", "MSFTUSDT", "AMZNUSDT", "GOOGLUSDT",
    "METAUSDT", "AVGOUSDT", "TSMUSDT", "TSLAUSDT", "BRKBUSDT",
    "LLYUSDT", "WMTUSDT", "JPMUSDT", "VUSDT", "ORCLUSDT",
    "XOMUSDT", "JNJUSDT", "COSTUSDT", "HDUSDT", "ABBVUSDT",
    "ASMLUSDT", "PLTRUSDT", "AMDUSDT", "CSCOUSDT", "KOUSDT",
    "MRKUSDT", "MUUSDT", "PANWUSDT", "INTCUSDT", "ARMUSDT",
    "TXNUSDT", "DELLUSDT", "MRVLUSDT", "NETUSDT", "CEGUSDT",
    "COINUSDT", "HOODUSDT", "MSTRUSDT", "WDCUSDT", "STXXUSDT",
    "SMCIUSDT", "VSTUSDT", "RDDTUSDT", "CRCLUSDT", "COHRUSDT",
    "TERUSDT", "STMUSDT", "NBISUSDT", "SPCXUSDT", "ANTUSDT",
    "SKHYUSDT",
)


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


def seed_fallback(pairs):
    """Populate a deterministic top-30 fallback when Nasdaq is unreachable and cache is empty."""
    if not pairs or cache.get(RANKING):
        return False
    active = set(pairs)
    top = [s for s in FALLBACK_COMPANIES if s in active][:LIMIT]
    if not top:
        return False
    now = int(time.time())
    cache.set(
        RANKING,
        {"asOf": now - REFRESH_SECONDS + FALLBACK_RETRY_SECONDS, "symbols": top, "issuers": {}, "fallback": True},
        7 * 86400,
    )
    return True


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
        if previous is None:
            seed_fallback(pairs)
        return
    headers = {"User-Agent": "TradeTools-market-catalog/1.0", "Accept": "application/json,text/csv,*/*"}
    try:
        directory = requests.get(SECURITIES, headers=headers, timeout=(4, 6))
        directory.raise_for_status()
        stocks = requests.get(SCREENER, headers=headers, timeout=(4, 6))
        stocks.raise_for_status()
    except requests.RequestException as exc:
        log.warning("Equity issuer ranking upstream failed (%s)", type(exc).__name__)
        if previous is None:
            seed_fallback(pairs)
        return
    listings = csv.DictReader(io.StringIO(directory.content.decode("utf-8-sig")), delimiter="|")
    data = stocks.json()["data"]
    rows = data["rows"]
    if int(data.get("totalrecords") or 0) > len(rows):
        raise ValueError("Truncated company screener")
    ordered = rank_companies(pairs, listings, rows)
    if len(ordered) < LIMIT:
        raise ValueError("Incomplete issuer ranking")
    # A future top-30 entrant may not have a hand-written note yet.
    top = ordered[:LIMIT]
    missing = {LISTING_ALIASES.get(s[:-4], s[:-4]).replace(".", "/"): s for s in top if s not in PROFILES}
    issuers = {}
    for row in rows:
        symbol = missing.get(row.get("symbol"))
        if symbol and row.get("name"):
            issuers[symbol] = {"name": row["name"], "industry": row.get("industry") or row.get("sector")}
    cache.set(RANKING, {"asOf": now, "symbols": top, "issuers": issuers}, 7 * 86400)


def pool(pairs):
    """Return active contracts in display order. Only the ranked subset has a rank."""
    active = set(pairs)
    ranking = cache.get(RANKING) or {}
    members = {s: i for i, s in enumerate(ranking.get("symbols", [])[:LIMIT], 1) if s in active}
    if members:
        for symbol in FEATURED:
            if symbol in active:
                members.setdefault(symbol, None)
    return members


def profile(symbol):
    if symbol in PROFILES:
        return PROFILES[symbol]
    issuer = (cache.get(RANKING) or {}).get("issuers", {}).get(symbol, {})
    name = issuer.get("name") or symbol.removesuffix("USDT")
    industry = issuer.get("industry")
    description = f"所属行业为 {industry}。" if industry else ""
    return {"kind": "company", "name": name, "category": "上市公司",
            "description": description + "该公司位于币安美股永续合约覆盖企业的市值前 30 名。"}
