"""Resolve the shared Binance candle subscriptions from account selections."""

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache

from market_stream.core import default_watchlist
from market_stream.models import MarketWatchlist

COLLECTION_KEY = "market:candle-subscriptions"


def uses_watchlist_collection():
    # Maintain K-line subscriptions and history across the full Top 100 universe
    # so opening any catalogued contract works without adding it to a watchlist first.
    return False


def collection_symbols(candidates):
    if not candidates or not uses_watchlist_collection() or settings.SIGNAL_MODULE_ONLY:
        return candidates

    from web.signal_monitor import selected_symbols
    from signal_engine.constants import ACTIVE_SIGNAL_TYPES

    quote = settings.MARKET_QUOTE_ASSET
    watchlists = MarketWatchlist.objects.filter(user__is_active=True, quote_asset=quote)
    selected = {symbol for symbols in watchlists.values_list("symbols", flat=True) for symbol in symbols}
    if get_user_model().objects.filter(is_active=True).exclude(pk__in=watchlists.values("user_id")).exists():
        selected.update(default_watchlist(quote))
    for kind in ACTIVE_SIGNAL_TYPES:
        selected.update(selected_symbols(kind, universe=candidates) or ())
    return [symbol for symbol in candidates if symbol in selected]


def published_collection():
    return cache.get(COLLECTION_KEY, ())


def publish_collection(symbols):
    if uses_watchlist_collection() and not settings.SIGNAL_MODULE_ONLY:
        cache.set(COLLECTION_KEY, symbols, timeout=90)
