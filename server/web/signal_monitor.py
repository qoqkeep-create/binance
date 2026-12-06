"""Resolve saved Web scan selections to a deduplicated contract set."""

from hmac import compare_digest

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from market_stream import service
from market_stream.catalog import business_universe
from market_stream.core import default_watchlist
from market_stream.models import MarketWatchlist
from signal_engine.constants import FIRST_TOUCH_TYPE, REVERSAL_TYPE
from web.models import WebSettings


def selected_symbols(signal_type=FIRST_TOUCH_TYPE):
    choices = set()
    watchlist_users = []
    rows = WebSettings.objects.filter(user__is_active=True, settings__signalConfigs__has_key=signal_type)
    for user_id, preferences in rows.values_list("user_id", "settings").iterator():
        rule = preferences["signalConfigs"].get(signal_type)
        groups = rule.get("targetGroups") if isinstance(rule, dict) else None
        if not isinstance(groups, list):
            continue
        choices.update(group for group in groups if isinstance(group, str))
        if "watchlist" in groups:
            watchlist_users.append(user_id)
    if not choices:
        return []

    universe = business_universe(service.symbols(cached_only=True))
    if not universe:
        return None
    selected = set(universe[:20]) if "top20" in choices else set()
    if watchlist_users:
        quote_asset = settings.MARKET_QUOTE_ASSET
        watchlists = MarketWatchlist.objects.filter(user_id__in=watchlist_users, quote_asset=quote_asset)
        saved = dict(watchlists.values_list("user_id", "symbols"))
        for user_id in watchlist_users:
            selected.update(saved.get(user_id, default_watchlist(quote_asset)))
    if choices.intersection(("gainers", "losers")):
        tickers = service.tickers(cached_only=True)
        if not tickers:
            return None
        for ticker in tickers:
            change = ticker["priceChangePercent24h"]
            if (change > 0 and "gainers" in choices) or (change < 0 and "losers" in choices):
                selected.add(ticker["symbol"])
    return [symbol for symbol in universe if symbol in selected]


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
