"""Read-only Binance equity perpetuals. Never populate the trading universe."""
import logging
import time

from django.conf import settings
from django.core.cache import cache
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView

from common.response import fail, ok
from market_stream import bus, equity_ranking, service
from market_stream.core import INTERVAL_MS, bucket_open_time, is_market_symbol, normalize_kline, rest_candle, wire_candle

log = logging.getLogger(__name__)
CONTRACT = "TRADIFI_PERPETUAL"  # Binance wire spelling
DIRECTORY = "equity-perps:directory"
LIVE_QUOTES = "equity-perps:quotes"
INTERVALS = ("3m", "5m", "15m", "1h", "4h", "1d", "1w")


def cache_directory(info):
    pairs = sorted({r["symbol"] for r in info["symbols"]
                    if r.get("contractType") == CONTRACT and r.get("status") == "TRADING"
                    and r.get("underlyingType") == "EQUITY"
                    and r.get("quoteAsset") == r.get("marginAsset") == "USDT"
                    and is_market_symbol(r.get("symbol")) and r["symbol"].endswith("USDT")
                    and r.get("pair") == r["symbol"]})
    cache.set(DIRECTORY, pairs, 600)
    return pairs


def directory(*, cached_only=False):
    return list(_pool(cached_only=cached_only))


def _pool(*, cached_only=False):
    if settings.MARKET_PROVIDER != "binance":
        return {}
    pairs = cache.get(DIRECTORY)
    if pairs is None and not cached_only:
        pairs = cache_directory(service.public_request("/fapi/v1/exchangeInfo", timeout=8))
    if pairs and not cached_only:
        if not settings.USE_REDIS_CACHE:
            # In local development the collector and HTTP server have separate caches.
            equity_ranking.refresh(pairs)
        elif cache.get(equity_ranking.RANKING) is None:
            # Never return 503 when Redis cache is cold or Nasdaq is unreachable;
            # the collector refreshes the live ranking asynchronously.
            equity_ranking.seed_fallback(pairs)
    return equity_ranking.pool(pairs or [])


def quote(raw):
    return service.ticker_payload(raw, raw.get("closeTime"))


def update_tickers(rows):
    allowed = set(directory(cached_only=True))
    if not allowed:
        return
    current = {s: q for s, q in cache.get(LIVE_QUOTES, {}).items() if s in allowed}
    updates = []
    for raw in rows:
        symbol = raw.get("s")
        if symbol not in allowed:
            continue
        item = quote(raw)
        if item["lastPrice"] > 0 and item["eventTime"] >= current.get(symbol, {}).get("eventTime", 0):
            current[symbol] = item
            updates.append(item)
    if updates:
        cache.set(LIVE_QUOTES, current, 120)
        bus.publish_batch("equity.ticker.batch", [("all", {"items": updates,
                          "eventTime": max(row["eventTime"] for row in updates)})])


def quotes():
    pairs = _pool()
    if not pairs:
        return []
    # REST seeds even quiet pairs. Keep it separate from the collector's live
    # snapshot so a slow HTTP response can never overwrite a newer WS tick.
    seed_key = "equity-perps:seed"
    seed = cache.get(seed_key)
    allowed = set(pairs)
    if seed is None or seed.keys() != allowed:
        rows = service.public_request("/fapi/v1/ticker/24hr", timeout=8)
        seed = dict.fromkeys(allowed, {})
        seed.update({r["symbol"]: quote(r) for r in rows if r["symbol"] in allowed})
        cache.set(seed_key, seed, 120)
    live = cache.get(LIVE_QUOTES, {})
    result = []
    for symbol, rank in pairs.items():
        latest = max((seed.get(symbol, {}), live.get(symbol, {})), key=lambda r: r.get("eventTime", 0))
        result.append({**latest, "symbol": symbol, "rank": rank, "profile": equity_ranking.profile(symbol)})
    return result


def klines(symbol, interval, limit, beforeOpenTime=None):
    if symbol not in directory():
        raise serializers.ValidationError("仅支持当前美股永续自选池中的合约")
    key = f"equity-perps:bars:{symbol}:{interval}:{limit}:{beforeOpenTime or 0}"
    rows = cache.get(key)
    if rows is not None:
        return rows
    params = {"pair": symbol, "contractType": CONTRACT, "interval": interval, "limit": limit}
    now = int(time.time() * 1000)
    if beforeOpenTime:
        params["endTime"] = beforeOpenTime - 1
    raw = service.public_request("/fapi/v1/continuousKlines", params, timeout=9, budget_priority="normal")
    rows = []
    for bar in raw:
        item = wire_candle(rest_candle(symbol, interval, bar, now))
        item["contractType"] = CONTRACT
        if (item["openTime"] != bucket_open_time(item["openTime"], interval)
                or item["closeTime"] != item["openTime"] + INTERVAL_MS[interval] - 1
                or item["lowPrice"] <= 0 or item["highPrice"] < max(item["closePrice"], item["openPrice"])
                or item["lowPrice"] > min(item["closePrice"], item["openPrice"])
                or (rows and rows[-1]["openTime"] >= item["openTime"])
                or (beforeOpenTime and item["openTime"] >= beforeOpenTime)):
            raise ValueError("Invalid upstream equity candle")
        rows.append(item)
    # Do not keep a forming candle across a close, even on paged reads.
    historical = beforeOpenTime and beforeOpenTime <= now and (not rows or rows[-1]["closed"])
    until_close = (bucket_open_time(now, interval) + INTERVAL_MS[interval] - now) / 1000
    cache.set(key, rows, 600 if historical else min(4, until_close))
    return rows


def live_candle(data, active):
    if (data.get("ct") != CONTRACT or data.get("ps") not in active
            or data.get("k", {}).get("i") != "1m"):
        return None
    return {**wire_candle(normalize_kline(data)), "contractType": CONTRACT}


class HistoryQuery(serializers.Serializer):
    symbol = serializers.CharField(max_length=32)
    interval = serializers.ChoiceField(choices=INTERVALS)
    limit = serializers.IntegerField(min_value=1, max_value=1500, default=500)
    beforeOpenTime = serializers.IntegerField(min_value=1, max_value=9999999999999, required=False)


class QuotesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            items = quotes()
            if items:
                return ok({"items": items, "contractType": CONTRACT, "quoteAsset": "USDT"})
        except Exception as exc:
            log.warning("Equity perpetual quotes unavailable (%s)", type(exc).__name__)
        return fail("美股永续行情暂不可用，请稍后重试", code=503, status=503)


class HistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = HistoryQuery(data=request.query_params)
        if not query.is_valid():
            return fail("美股永续 K 线参数不正确")
        params = query.validated_data
        try:
            return ok({"symbol": params["symbol"], "interval": params["interval"], "items": klines(**params)})
        except serializers.ValidationError:
            return fail("仅支持当前美股永续自选池中的合约")
        except Exception as exc:
            log.warning("Equity perpetual history unavailable (%s)", type(exc).__name__)
            return fail("美股永续 K 线暂不可用，请稍后重试", code=503, status=503)
