"""Durable pair ordering. HTTP reads never wait for the public data provider."""
import json
import math
import re
import time
from datetime import timedelta
from decimal import Decimal, InvalidOperation
from itertools import islice
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from django.db import connection, transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime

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


BUSINESS_UNIVERSE_LIMIT = 30
BITGET_UNIVERSE_LIMIT = 30
GOLD = "XAUUSDT"


def crypto_universe_limit():
    return BITGET_UNIVERSE_LIMIT if settings.MARKET_PROVIDER == "bitget" else BUSINESS_UNIVERSE_LIMIT


def universe_size():
    return crypto_universe_limit() + int(settings.MARKET_PROVIDER == "bitget")


# 以 USD 锚定的稳定币（含脱锚/算法稳定币）本身是衡量尺度，不是投资标的：
# 不入目录、不入池、不入库，存量由 retention.purge_measure_symbols 清理。
MEASURE_BASES = frozenset({
    "USDC", "FDUSD", "TUSD", "BUSD", "DAI", "USDP", "USDE", "USD1", "PYUSD",
    "USDD", "GUSD", "LUSD", "FRAX", "USTC", "USDK", "HUSD", "OUSD", "USDN",
    "SUSD", "MIM", "DOLA", "USDX", "USD0", "USR", "DEUSD",
})

# Fiat references and additional fiat-pegged tokens excluded from the ranking.
REFERENCE_BASES = MEASURE_BASES | frozenset({
    "USD", "EUR", "GBP", "JPY", "CHF", "CNY", "CNH", "HKD", "SGD", "AUD", "CAD",
    "NZD", "KRW", "INR", "BRL", "MXN", "TRY", "RUB", "PLN", "IDR", "PHP", "VND",
    "NGN", "ZAR", "AED", "SAR", "NOK", "SEK",
    "USDT", "USDS", "USDG", "RLUSD", "USDL", "USDM", "SUSDE", "SUSDS",
    "EURC", "EUROC", "EURT", "EURI", "EURS", "EURCV", "AEUR", "CNHT", "XSGD",
    "GYEN", "XIDR", "IDRT", "IDRX",
})


def is_measure_symbol(symbol):
    return coin_symbol(symbol) in MEASURE_BASES


def is_rank_excluded(symbol):
    base = coin_symbol(symbol)
    return base == settings.MARKET_QUOTE_ASSET or base in REFERENCE_BASES


def _caps(symbols, coins):
    return {symbol: str(coins.get(coin_symbol(symbol), {}).get("market_cap", "0")) for symbol in symbols}


def rank_universe(available, coins):
    if settings.MARKET_PROVIDER == "bitget":
        available = set(available)
        if GOLD not in available:
            return []
        available.remove(GOLD)
    caps = _caps(available, coins)
    eligible = [symbol for symbol, cap in caps.items() if not is_rank_excluded(symbol) and _amount(cap) > 0]
    ranked = sorted(eligible, key=lambda symbol: (-_amount(caps[symbol]), symbol))[:crypto_universe_limit()]
    return ranked + [GOLD] if settings.MARKET_PROVIDER == "bitget" else ranked


def _active_symbols():
    return list(MarketSymbol.objects.filter(active=True, quote_asset=settings.MARKET_QUOTE_ASSET)
                .values_list("symbol", flat=True))


def _published_symbols(symbols):
    # Apply the current cutoff to older weekly snapshots before local availability
    # checks, so replicas and candle writers use exactly the same frozen ranks.
    if settings.MARKET_PROVIDER == "bitget":
        if len(symbols) != universe_size() or len(set(symbols)) != len(symbols) or symbols[-1] != GOLD:
            return []
        return list(symbols) if not any(map(is_rank_excluded, symbols)) else []
    eligible = (symbol for symbol in symbols if not is_rank_excluded(symbol))
    return list(islice(eligible, BUSINESS_UNIVERSE_LIMIT))


def _publication(snapshot, available):
    if not snapshot or not snapshot.refreshed_at:
        return []
    return [symbol for symbol in _published_symbols(snapshot.universe) if symbol in available]


def business_universe(available):
    selected = published_universe()
    if not selected:
        return []
    available = set(available)
    return [symbol for symbol in selected if symbol in available]


def catalog_response(available):
    snapshot = MarketCapitalization.objects.filter(pk="coingecko").first()
    universe = _publication(snapshot, set(available))
    return {
        "availableSymbols": universe,
        "marketCaps": _caps(universe, snapshot.coins) if snapshot else {},
        "marketCapsUpdatedAt": snapshot.refreshed_at.isoformat() if snapshot and snapshot.refreshed_at else None,
    }


def published_universe():
    symbols = MarketCapitalization.objects.filter(pk="coingecko").values_list("universe", flat=True).first()
    return _published_symbols(symbols or [])


def published_universe_for_write():
    """Keep publication behind this transaction without serializing candle writers."""
    if not connection.in_atomic_block:
        raise transaction.TransactionManagementError("Market universe write checks require a transaction")
    if connection.vendor != "mysql":
        return published_universe()
    table = connection.ops.quote_name(MarketCapitalization._meta.db_table)
    with connection.cursor() as cursor:
        cursor.execute(f"SELECT `universe` FROM {table} WHERE `key` = %s LOCK IN SHARE MODE", ["coingecko"])
        row = cursor.fetchone()
    return _published_symbols(json.loads(row[0])) if row else []


def universe_payload():
    snapshot = MarketCapitalization.objects.filter(pk="coingecko").first()
    if not snapshot or not snapshot.refreshed_at:
        return None
    universe = _published_symbols(snapshot.universe)
    if len(universe) != universe_size():
        return None
    return {"quoteAsset": settings.MARKET_QUOTE_ASSET, "symbols": universe,
            "marketCaps": _caps(universe, snapshot.coins), "updatedAt": snapshot.refreshed_at.isoformat()}


def _notify_scope_change():
    if settings.SHARED_SIGNAL_ENGINE or settings.SIGNAL_MODULE_ONLY:
        from signal_engine import live_queue
        transaction.on_commit(lambda: live_queue.enqueue([live_queue.SCOPE_CHANGED]))


def _sync_universe(source):
    from market_stream.core import symbol_name

    with urlopen(Request(source, headers={"Accept": "application/json"}), timeout=10) as response:
        data = json.loads(response.read(128_000))["data"]
    symbols, caps = data["symbols"], data["marketCaps"]
    updated_at = parse_datetime(data["updatedAt"])
    quote_asset = settings.MARKET_QUOTE_ASSET
    if (data["quoteAsset"] != quote_asset or not isinstance(symbols, list)
            or len(symbols) != BUSINESS_UNIVERSE_LIMIT or len(set(symbols)) != BUSINESS_UNIVERSE_LIMIT
            or not updated_at or timezone.is_naive(updated_at) or updated_at > timezone.now() + timedelta(minutes=5)
            or any(symbol_name(symbol, quote_asset) != symbol or is_rank_excluded(symbol)
                   or _amount(caps.get(symbol)) <= 0 for symbol in symbols)):
        raise ValueError("Invalid weekly market universe")
    coins = {coin_symbol(symbol): {"market_cap": caps[symbol]} for symbol in symbols}
    if rank_universe(symbols, coins) != symbols:
        raise ValueError("Invalid weekly market universe order")
    with transaction.atomic():
        MarketCapitalization.objects.get_or_create(pk="coingecko")
        snapshot = MarketCapitalization.objects.select_for_update().get(pk="coingecko")
        if snapshot.universe and snapshot.refreshed_at and updated_at <= snapshot.refreshed_at:
            return False
        snapshot.coins, snapshot.universe, snapshot.refreshed_at = coins, symbols, updated_at
        snapshot.save(update_fields=["coins", "universe", "refreshed_at"])
        _notify_scope_change()
    return True


def _fetch_coins(symbols):
    params = {"vs_currency": "usd", "order": "market_cap_desc", "per_page": 250, "page": 1, "sparkline": "false"}
    if symbols:
        params.update(symbols=",".join(symbol.lower() for symbol in symbols), include_tokens="top")
    query = urlencode(params)
    request = Request("https://api.coingecko.com/api/v3/coins/markets?" + query,
                      headers={"User-Agent": "TradeTools/1.0", "Accept": "application/json"})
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
    if settings.MARKET_UNIVERSE_SOURCE_URL:
        return _sync_universe(settings.MARKET_UNIVERSE_SOURCE_URL)
    now = timezone.now()
    available = _active_symbols()
    if not available:
        return False
    with transaction.atomic():
        MarketCapitalization.objects.get_or_create(pk="coingecko")
        snapshot = MarketCapitalization.objects.select_for_update().get(pk="coingecko")
        if snapshot.refreshed_at and now - snapshot.refreshed_at < timedelta(days=1):
            if snapshot.universe and (len(snapshot.universe) == universe_size() if settings.MARKET_PROVIDER == "bitget" else len(snapshot.universe) >= universe_size()):
                return False
            universe = rank_universe(available, snapshot.coins)
            if len(universe) == universe_size():
                snapshot.universe = universe
                snapshot.save(update_fields=["universe"])
                _notify_scope_change()
                return True
        if snapshot.attempted_at and now - snapshot.attempted_at < timedelta(minutes=5 if settings.MARKET_PROVIDER == "bitget" else 360):
            return False
        snapshot.attempted_at = now
        snapshot.save(update_fields=["attempted_at"])
    bases = sorted({coin_symbol(symbol) for symbol in available})
    coins = {}
    # The Bitget pool only needs the highest-cap contracts, not hundreds of long-tail lookups.
    batches = [None] if settings.MARKET_PROVIDER == "bitget" else [bases[i:i+50] for i in range(0, len(bases), 50)]
    for index, batch in enumerate(batches):
        if index:
            # Keep unauthenticated public requests below five per minute.
            time.sleep(13)
        for item in _fetch_coins(batch):
            if not isinstance(item, dict):
                raise ValueError("Invalid market capitalization item")
            base = str(item.get("symbol", "")).upper()
            amount = _amount(item.get("market_cap"))
            if base in bases and amount > _amount(coins.get(base, {}).get("market_cap")):
                coins[base] = {"id": str(item.get("id", "")), "market_cap": str(amount)}
    universe = rank_universe(_active_symbols(), coins)
    if len(universe) != universe_size():
        raise ValueError("Incomplete weekly market universe")
    # Commit only after every page succeeded. A timeout preserves the last good snapshot.
    with transaction.atomic():
        updated = MarketCapitalization.objects.filter(pk="coingecko", attempted_at=now).update(
            coins=coins, universe=universe, refreshed_at=now)
        if updated:
            _notify_scope_change()
    return bool(updated)
