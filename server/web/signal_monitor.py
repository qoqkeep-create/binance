"""Resolve saved Web scan selections to a deduplicated contract set."""

from hmac import compare_digest

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from market_stream import service
from market_stream.catalog import business_universe
from market_stream.core import default_watchlist, is_market_symbol
from market_stream.models import MarketWatchlist
from signal_engine.constants import FIRST_TOUCH_TYPE, REVERSAL_TYPE
from web.models import WebSettings


def selected_symbols(signal_type=FIRST_TOUCH_TYPE):
    selection = selected_symbols_by_user(signal_type)
    if selection is None:
        return None
    universe, targets = selection
    selected = set().union(*targets.values())
    return [symbol for symbol in universe if symbol in selected]


def selected_symbols_by_user(signal_type):
    """Resolve the same configured groups for scanning and per-account delivery."""
    groups_by_user = {}
    excluded_by_user = {}
    rows = WebSettings.objects.filter(user__is_active=True, settings__signalConfigs__has_key=signal_type)
    for user_id, preferences in rows.values_list("user_id", "settings").iterator():
        rule = preferences["signalConfigs"].get(signal_type)
        groups = rule.get("targetGroups") if isinstance(rule, dict) else None
        if isinstance(groups, list) and groups:
            groups_by_user[user_id] = {group for group in groups if isinstance(group, str)}
            excluded = preferences.get("excludedSymbols")
            excluded_by_user[user_id] = {symbol for symbol in excluded if is_market_symbol(symbol)} if isinstance(excluded, list) else set()
    if not groups_by_user:
        return (), {}

    universe = business_universe(service.symbols(cached_only=True))
    if not universe:
        return None
    allowed = set(universe)
    groups = set().union(*groups_by_user.values())
    sources = {"gainers": set(), "losers": set()}
    watchlist_users = [user_id for user_id, values in groups_by_user.items() if "watchlist" in values]
    watchlists = {}
    if watchlist_users:
        quote_asset = settings.MARKET_QUOTE_ASSET
        saved = dict(MarketWatchlist.objects.filter(user_id__in=watchlist_users, quote_asset=quote_asset)
                     .values_list("user_id", "symbols"))
        watchlists = {user_id: set(saved.get(user_id, default_watchlist(quote_asset))) for user_id in watchlist_users}
    if groups.intersection(("gainers", "losers")):
        tickers = service.tickers(cached_only=True)
        if not tickers:
            return None
        for ticker in tickers:
            change = ticker["priceChangePercent24h"]
            if change > 0:
                sources["gainers"].add(ticker["symbol"])
            elif change < 0:
                sources["losers"].add(ticker["symbol"])
    targets = {}
    for user_id, values in groups_by_user.items():
        excluded = excluded_by_user[user_id]
        selected = watchlists.get(user_id, set()).copy()
        if "top20" in values:
            selected.update([symbol for symbol in universe if symbol not in excluded][:20])
        for group in values:
            selected.update(sources.get(group, ()))
        targets[user_id] = allowed.intersection(selected) - excluded
    return universe, targets


@require_GET
def signal_monitor_targets(request):
    expected = settings.SIGNAL_MONITOR_KEY
    provided = request.headers.get("X-Signal-Monitor-Key", "")
    if not expected or not compare_digest(expected.encode(), provided.encode()):
        return JsonResponse({"code": 403}, status=403, headers={"Cache-Control": "no-store"})
    symbols = selected_symbols()
    reversal = selected_symbols(REVERSAL_TYPE)
    if symbols is None or reversal is None:
        return JsonResponse({"code": 503}, status=503, headers={"Cache-Control": "no-store"})
    return JsonResponse({"code": 200, "data": {"symbols": symbols, "reversal_symbols": reversal}},
                        headers={"Cache-Control": "no-store"})
