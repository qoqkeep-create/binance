"""Durable pair ordering. HTTP reads never wait for the public data provider."""
import json
import math
import re
import time
from datetime import timedelta
from decimal import Decimal, InvalidOperation
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from market_stream.models import MarketCapitalization, MarketSymbol


def coin_symbol(symbol):
    base = symbol.removesuffix(settings.MARKET_QUOTE_ASSET)
    # Binance bundles such as 1000SHIB represent the underlying coin's cap.
    return re.sub(r"^[1-9]0{3,}(?=[A-Z])", "", base)


def _amount(value):
    try:
        number = Decimal(str(value))
        return number if number.is_finite() and number > 0 else Decimal(0)
    except (InvalidOperation, ValueError, TypeError):
        return Decimal(0)


BUSINESS_UNIVERSE_LIMIT = 400

# 以 USD 锚定的稳定币（含脱锚/算法稳定币）本身是衡量尺度，不是投资标的：
# 不入目录、不入池、不入库，存量由 retention.purge_measure_symbols 清理。
MEASURE_BASES = frozenset({
    "USDC", "FDUSD", "TUSD", "BUSD", "DAI", "USDP", "USDE", "USD1", "PYUSD",
    "USDD", "GUSD", "LUSD", "FRAX", "USTC", "USDK", "HUSD", "OUSD", "USDN",
    "SUSD", "MIM", "DOLA", "USDX", "USD0", "USR", "DEUSD",
})


def is_measure_symbol(symbol):
    return coin_symbol(symbol) in MEASURE_BASES


def _cap_snapshot(available):
    snapshot = MarketCapitalization.objects.filter(pk="coingecko").first()
    coins = snapshot.coins if snapshot else {}
    caps = {symbol: str(coins.get(coin_symbol(symbol), {}).get("market_cap", "0")) for symbol in available}
    return snapshot, caps


def _ranked(available, caps):
    return sorted(available, key=lambda symbol: (-_amount(caps[symbol]), symbol))


def _pool(ranked, caps):
    # Only coins with a real cap enter the business pool; missing cap never backfills.
    ranked = [symbol for symbol in ranked if not is_measure_symbol(symbol)]
    capped = [symbol for symbol in ranked if _amount(caps[symbol]) > 0]
    return capped[:BUSINESS_UNIVERSE_LIMIT] if capped else ranked


def business_universe(available):
    """业务标的池：真实市值降序前 200。无市值快照时退回全目录，不猜测排名。"""
    _snapshot, caps = _cap_snapshot(available)
    return _pool(_ranked(available, caps), caps)


def catalog_response(available):
    snapshot, caps = _cap_snapshot(available)
    universe = _pool(_ranked(available, caps), caps)
    return {
        "availableSymbols": universe,
        "marketCaps": {symbol: caps[symbol] for symbol in universe},
        "marketCapsUpdatedAt": snapshot.refreshed_at.isoformat() if snapshot and snapshot.refreshed_at else None,
    }


def _fetch_coins(symbols):
    query = urlencode({"vs_currency": "usd", "symbols": ",".join(symbol.lower() for symbol in symbols),
                       "include_tokens": "top", "order": "market_cap_desc", "per_page": 250,
                       "page": 1, "sparkline": "false"})
    request = Request("https://api.coingecko.com/api/v3/coins/markets?" + query,
                      headers={"User-Agent": "BinanceTools/1.0", "Accept": "application/json"})
    for attempt in range(3):
        delay = 60 * (attempt + 1)
        try:
            with urlopen(request, timeout=15) as response:
                payload = json.loads(response.read(), parse_float=Decimal)
        except HTTPError as exc:
            if exc.code not in {429, 500, 502, 503, 504} or attempt == 2:
                raise
            try:
                retry_after = float((exc.headers or {}).get("Retry-After", "0"))
            except (TypeError, ValueError):
                retry_after = 0
            # Longer provider cooldowns use the outer six-hour retry instead.
            if not math.isfinite(retry_after) or retry_after > 300:
                raise
            delay = max(delay, retry_after)
            exc.close()
        except (URLError, TimeoutError):
            if attempt == 2:
                raise
        else:
            if not isinstance(payload, list):
                raise ValueError("Invalid market capitalization response")
            return payload
        time.sleep(delay)


def refresh_market_caps():
    """Weekly on success; bounded retry after failures. Never touches trading state."""
    now = timezone.now()
    available = list(MarketSymbol.objects.filter(active=True, quote_asset=settings.MARKET_QUOTE_ASSET)
                     .values_list("symbol", flat=True))
    if not available:
        return False
    with transaction.atomic():
        MarketCapitalization.objects.get_or_create(pk="coingecko")
        snapshot = MarketCapitalization.objects.select_for_update().get(pk="coingecko")
        if snapshot.refreshed_at and now - snapshot.refreshed_at < timedelta(days=7):
            return False
        if snapshot.attempted_at and now - snapshot.attempted_at < timedelta(hours=6):
            return False
        snapshot.attempted_at = now
        snapshot.save(update_fields=["attempted_at"])
    bases = sorted({coin_symbol(symbol) for symbol in available})
    coins = {}
    for offset in range(0, len(bases), 50):
        if offset:
            # Keep unauthenticated public requests below five per minute.
            time.sleep(13)
        for item in _fetch_coins(bases[offset:offset + 50]):
            if not isinstance(item, dict):
                raise ValueError("Invalid market capitalization item")
            base = str(item.get("symbol", "")).upper()
            amount = _amount(item.get("market_cap"))
            if base in bases and amount > _amount(coins.get(base, {}).get("market_cap")):
                coins[base] = {"id": str(item.get("id", "")), "market_cap": str(amount)}
    if not coins:
        raise ValueError("Empty market capitalization snapshot")
    # Commit only after every page succeeded. A timeout preserves the last good snapshot.
    MarketCapitalization.objects.filter(pk="coingecko").update(coins=coins, refreshed_at=now)
    if settings.SIGNAL_MODULE_ONLY:
        from signal_engine import live_queue
        transaction.on_commit(lambda: live_queue.enqueue([live_queue.SCOPE_CHANGED]))
    return True
