"""Public Bitget USDT perpetual data for an isolated signal collector."""
import asyncio
import json
import logging
import threading
import time

import requests
from decimal import Decimal
from django.conf import settings
from django.core.cache import cache
from websockets.asyncio.client import connect

from market_stream.catalog import GOLD, is_rank_excluded, universe_size
from market_stream.core import INTERVAL_MS, bucket_open_time, is_market_symbol, rest_candle

log = logging.getLogger(__name__)
PRODUCT = "USDT-FUTURES"
GRANULARITY = {"1m": "1m", "3m": "3m", "5m": "5m", "15m": "15m", "30m": "30m", "1h": "1H", "4h": "4H", "1d": "1Dutc"}
_local = threading.local()
_lock = threading.Lock()
_next_request = 0.0


def _get(endpoint, **params):
    global _next_request
    # One collector per deployment. Share the budget across repair and live finalization.
    with _lock:
        time.sleep(max(0, _next_request - time.monotonic()))
        _next_request = time.monotonic() + 0.16
    if not hasattr(_local, "session"):
        _local.session = requests.Session()
    response = _local.session.get("https://api.bitget.com/api/v2/mix/market/" + endpoint,
                                  params={"productType": PRODUCT, **params}, timeout=(3, 8), allow_redirects=False)
    if response.status_code == 429:
        with _lock:
            _next_request = max(_next_request, time.monotonic() + 10)
    response.raise_for_status()
    body = response.json()
    if body.get("code") != "00000" or not isinstance(body.get("data"), list):
        raise ValueError("Invalid Bitget market response")
    return body["data"]


def directory():
    rows = []
    for item in _get("contracts"):
        symbol = item["symbol"]
        if (item["symbolStatus"] != "normal" or item["symbolType"] != "perpetual"
                or item["quoteCoin"] != "USDT" or not is_market_symbol(symbol)
                or symbol != item["baseCoin"] + "USDT" or is_rank_excluded(symbol)):
            continue
        if symbol != GOLD and (item.get("isRwa") != "NO" or symbol in {"XAUTUSDT", "PAXGUSDT"}):
            continue
        rows.append({"symbol": symbol, "baseAsset": item["baseCoin"], "maxLever": item.get("maxLever"),
                     "filters": filters(item) if "pricePlace" in item else [], "onboardDate": int(item.get("openTime") or 0),
                     "status": "TRADING", "contractType": "PERPETUAL", "quoteAsset": "USDT"})
    if len(rows) < universe_size() or not any(row["symbol"] == GOLD for row in rows):
        raise ValueError("Incomplete Bitget directory")
    return {"symbols": rows}


def candles(symbol, interval, *, end, limit, start=None):
    """History uses an exclusive end. Recent pages can include the open bar."""
    width = INTERVAL_MS[interval]
    current = bucket_open_time(int(time.time() * 1000), interval)
    until = min(current, bucket_open_time(end, interval) + width) if end is not None else current
    # At rollover history-candles can serve an old partial snapshot for
    # ~10 seconds. The current endpoint settles sooner. Allow its cache to
    # update and require the next bucket before trusting the most recent bar.
    recent = until == current
    if recent:
        time.sleep(max(0, current / 1000 + 4 - time.time()))
    data = _get("candles" if recent else "history-candles", symbol=symbol,
                granularity=GRANULARITY[interval], endTime=until, limit=min(1000, limit + 1) if recent else min(200, limit))
    if recent and not any(int(row[0]) >= current for row in data):
        raise ValueError("Bitget has not rolled over yet")
    rows = {}
    for row in data:
        at = int(row[0])
        if at % width or len(row) < 7:
            raise ValueError("Malformed Bitget candle")
        if at < until and (start is None or at >= start):
            rows[at] = [at, *row[1:6], at + width - 1, row[6]]
    return [rows[at] for at in sorted(rows)[-limit:]]


def minute(event, symbols):
    arg = event.get("arg", {})
    symbol = arg.get("instId")
    if (arg.get("instType") != PRODUCT or arg.get("channel") != "candle1m"
            or symbol not in symbols or not event.get("data")):
        return None
    at = max(int(row[0]) for row in event["data"])
    if at % 60000 or not at <= int(event["ts"]) < at + 60000:
        return None
    return symbol, at


async def _ping(socket):
    while True:
        await asyncio.sleep(24)
        await socket.send("ping")


async def stream(collector, symbols):
    # A slow REST settlement must not stall live chart updates on this socket.
    async with asyncio.TaskGroup() as group:
        pending = asyncio.Queue(maxsize=2 * len(symbols))
        group.create_task(_settle(collector, pending))
        await _listen(collector, symbols, "candle1m", pending)


async def ticker_stream(collector, symbols):
    await _listen(collector, symbols, "ticker", None)


async def _settle(collector, pending):
    while True:
        symbol, at = await pending.get()
        try:
            rows = await asyncio.to_thread(candles, symbol, "1m", end=at - 1, limit=2)
            if rows and rows[-1][0] == at - 60000:
                collector.accept(rest_candle(symbol, "1m", rows[-1], at))
        except Exception as exc:
            log.warning("Bitget close deferred symbol=%s (%s)", symbol, type(exc).__name__)


async def _listen(collector, symbols, channel, pending):
    # The public minute push has no final flag. On rollover read the exchange's
    # settled bar, never promote a potentially stale last tick into a signal.
    args = [{"instType": PRODUCT, "channel": channel, "instId": symbol} for symbol in symbols]
    seen = {}
    delay = 1
    while True:
        try:
            async with connect("wss://ws.bitget.com/v2/ws/public", ping_interval=None, open_timeout=12,
                               max_queue=512, proxy=None) as socket:
                await socket.send(json.dumps({"op": "subscribe", "args": args}))
                ping = asyncio.create_task(_ping(socket))
                try:
                    while True:
                        raw = await asyncio.wait_for(socket.recv(), timeout=35)
                        if raw == "pong":
                            continue
                        event = json.loads(raw)
                        if event.get("event") == "error":
                            raise ValueError("Bitget subscription rejected")
                        if channel == "ticker":
                            for row in event.get("data", []):
                                if row["instId"] in symbols:
                                    collector.ticker_pending[row["instId"]] = ticker(row)
                                    collector.tickers_ready.set()
                                    delay = 1
                            continue
                        update = minute(event, symbols)
                        if not update:
                            continue
                        delay = 1
                        symbol, at = update
                        if time.monotonic() - collector.last_seen_written >= 1:
                            collector.last_seen_written = time.monotonic()
                            await asyncio.to_thread(cache.set, "market:collector:last_message", int(time.time()*1000), 300)
                        if not settings.SIGNAL_MODULE_ONLY:
                            for row in event["data"]:
                                if int(row[0]) == at:
                                    collector.accept(rest_candle(symbol, "1m", [at, *row[1:6], at+59999, row[6]],
                                                                 int(event["ts"])))
                        if at > seen.get(symbol, 0) and not pending.full():
                            pending.put_nowait((symbol, at))
                            seen[symbol] = at
                finally:
                    ping.cancel()
                    await asyncio.gather(ping, return_exceptions=True)
        except Exception as exc:
            log.warning("Bitget stream reconnecting (%s)", type(exc).__name__)
            await asyncio.sleep(delay)
            delay = min(60, delay * 2)


def filters(item):
    tick = Decimal(item["priceEndStep"]).scaleb(-int(item["pricePlace"]))
    return [{"filterType": "PRICE_FILTER", "tickSize": format(tick, "f")},
            {"filterType": "LOT_SIZE", "minQty": item["minTradeNum"], "stepSize": item["sizeMultiplier"]},
            {"filterType": "MIN_NOTIONAL", "notional": item["minTradeUSDT"]}]


def ticker(row):
    return {"symbol": row.get("symbol") or row["instId"], "lastPrice": row["lastPr"],
            "highPrice": row.get("high24h"), "lowPrice": row.get("low24h"),
            "price": row["lastPr"], "markPrice": row.get("markPrice"), "quoteVolume": row["quoteVolume"],
            "bidPrice": row.get("bidPr"), "askPrice": row.get("askPr"), "bidQty": row.get("bidSz"),
            "askQty": row.get("askSz"), "priceChangePercent": str(Decimal(row["change24h"]) * 100),
            "E": int(row["ts"])}


def history(symbol, interval, *, start, end, limit, now):
    from collections import defaultdict
    from market_stream.core import aggregate_complete
    source = interval if interval in GRANULARITY else ("1d" if interval in {"3d", "1w"} else "1h")
    ratio = INTERVAL_MS[interval] // INTERVAL_MS[source]
    raw = candles(symbol, source, start=start, end=end, limit=limit * ratio)
    rows = [rest_candle(symbol, source, row, now) for row in raw]
    if source == interval:
        return rows
    groups = defaultdict(list)
    for row in rows:
        groups[bucket_open_time(row["openTime"], interval)].append(row)
    return [bar for group in groups.values() if (bar := aggregate_complete(group, interval, source))]


def statistics(name, query):
    symbol = query.get("symbol") or query["pair"]
    if name in {"openInterestHist", "basis"}:
        row = _get("ticker", symbol=symbol)[0]
        if name == "basis":
            diff = Decimal(row["lastPr"]) - Decimal(row["indexPrice"])
            return [dict(timestamp=row["ts"], basis=str(diff), basisRate=str(diff / Decimal(row["indexPrice"])),
                         futuresPrice=row["lastPr"], indexPrice=row["indexPrice"])]
        return [dict(timestamp=row["ts"], sumOpenInterest=row["holdingAmount"],
                     sumOpenInterestValue=str(Decimal(row["holdingAmount"]) * Decimal(row["markPrice"])))]
    endpoint, fields = {
        "topLongShortAccountRatio": ("account-long-short", ("longAccountRatio", "shortAccountRatio", "longShortAccountRatio")),
        "topLongShortPositionRatio": ("position-long-short", ("longPositionRatio", "shortPositionRatio", "longShortPositionRatio")),
        "globalLongShortAccountRatio": ("long-short", ("longRatio", "shortRatio", "longShortRatio")),
        "takerlongshortRatio": ("taker-buy-sell", ("buyVolume", "sellVolume")),
    }[name]
    keys = ("buyVol", "sellVol") if len(fields) == 2 else ("longAccount", "shortAccount", "longShortRatio")
    rows = _get(endpoint, symbol=symbol, period=query["period"])
    return [dict(timestamp=row["ts"], **{k: row[v] for k, v in zip(keys, fields)}) for row in rows]


def public(path, query):
    """Map existing internal market requests exclusively to Bitget."""
    symbol = query.get("symbol")
    if path == "/fapi/v1/exchangeInfo":
        return directory()
    if path in {"/fapi/v1/ticker/24hr", "/fapi/v1/ticker/bookTicker", "/fapi/v2/ticker/price"}:
        if symbol:
            return ticker(_get("ticker", symbol=symbol)[0])
        from market_stream.catalog import published_universe
        allowed = set(published_universe())
        return [ticker(row) for row in _get("tickers") if row["symbol"] in allowed]
    if path in {"/fapi/v1/klines", "/fapi/v1/markPriceKlines"}:
        iv = query["interval"]
        args = dict(symbol=symbol, granularity=GRANULARITY[iv], limit=min(query["limit"], 1000),
                    kLineType="MARK" if "markPrice" in path else "MARKET")
        args.update({k: query[k] for k in ("startTime", "endTime") if k in query})
        return [[int(r[0]), *r[1:6], int(r[0])+INTERVAL_MS[iv]-1, r[6]] for r in _get("candles", **args)]
    if path == "/fapi/v1/fundingRate":
        return _get("history-fund-rate", symbol=symbol, pageSize=min(100, query["limit"]))
    if path.startswith("/futures/data/"):
        return statistics(path.split("/")[-1], query)
    raise ValueError("Unsupported Bitget public market request")
