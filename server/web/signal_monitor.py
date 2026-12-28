"""Resolve saved Web scan selections to a deduplicated contract set."""

from hmac import compare_digest

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from market_stream import service
from market_stream.catalog import business_universe
from market_stream.core import default_watchlist, is_market_symbol
from market_stream.models import MarketWatchlist
from signal_engine.constants import ALIGN_MOMENTUM_TYPE, DAILY_TOUCH_TYPE, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, ST_FLIP_DUAL_TYPE, ST_FLIP_TYPE
from web.models import WebSettings
from web.validation import current_signal_configs


def selected_symbols(signal_type=EMA_CROSS_TYPE, *, universe=None):
    selection = selected_symbols_by_user(signal_type, universe=universe)
    if selection is None:
        return None
    universe, targets = selection
    selected = set().union(*targets.values())
    return [symbol for symbol in universe if symbol in selected]


def selected_symbols_by_user(signal_type, *, universe=None):
    """Resolve the same configured groups for scanning and per-account delivery."""
    groups_by_user = {}
    excluded_by_user = {}
    explicit_by_user = {}
    scoped_rankings = settings.SHARED_SIGNAL_ENGINE and settings.MARKET_PROVIDER == "binance"
    rows = WebSettings.objects.filter(user__is_active=True)
    for user_id, preferences in rows.values_list("user_id", "settings").iterator():
        configs = preferences.get("signalConfigs")
        configs = current_signal_configs(configs) if isinstance(configs, dict) else {}
        rule = configs.get(signal_type)
        if signal_type in (ALIGN_MOMENTUM_TYPE, ST_FLIP_DUAL_TYPE, EMA55_TOUCH_TYPE, DAILY_TOUCH_TYPE, ST_FLIP_TYPE) and signal_type not in configs:
            rule = configs.get(EMA_CROSS_TYPE)
        groups = ["default"]
        if isinstance(rule, dict):
            groups = rule.get("targetGroups", [] if "targetGroup" in rule else ["default"])
        saved_groups = preferences.get("signalSymbolGroups")
        symbol_groups = saved_groups if isinstance(saved_groups, list) else []
        if isinstance(groups, list) and groups and (rule is not None or symbol_groups):
            chosen = {group for group in groups if isinstance(group, str)}
            groups_by_user[user_id] = chosen
            explicit_by_user[user_id] = {
                symbol for group in symbol_groups if isinstance(group, dict) and group.get("id") in chosen
                and isinstance(group.get("symbols"), list) for symbol in group["symbols"] if is_market_symbol(symbol)
            }
            excluded = preferences.get("excludedSymbols")
            excluded_by_user[user_id] = {symbol for symbol in excluded if is_market_symbol(symbol)} if isinstance(excluded, list) else set()
    if not groups_by_user:
        return (), {}

    if universe is None:
        universe = business_universe(service.symbols(cached_only=True))
    if not universe:
        return None
    allowed = set(universe)
    groups = set().union(*groups_by_user.values())
    sources = {"gainers": set(), "losers": set()}
    watchlist_groups = {"watchlist", "top20", "gainers", "losers"} if scoped_rankings else {"watchlist"}
    watchlist_users = [user_id for user_id, values in groups_by_user.items() if values & watchlist_groups]
    watchlists = {}
    if watchlist_users:
        quote_asset = settings.MARKET_QUOTE_ASSET
        saved = dict(MarketWatchlist.objects.filter(user_id__in=watchlist_users, quote_asset=quote_asset)
                     .values_list("user_id", "symbols"))
        watchlists = {user_id: set(saved.get(user_id, default_watchlist(quote_asset))) for user_id in watchlist_users}
    if groups.intersection(("gainers", "losers")):
        tickers = service.tickers(cached_only=True)
        if not tickers and not scoped_rankings:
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
        watched = watchlists.get(user_id, set())
        ranked_scope = watched if scoped_rankings else allowed
        selected = explicit_by_user[user_id].copy()
        if "watchlist" in values:
            selected.update(watched)
        if "top20" in values:
            selected.update([symbol for symbol in universe if symbol in ranked_scope and symbol not in excluded][:20])
        for group in values:
            selected.update(ranked_scope.intersection(sources.get(group, ())))
        targets[user_id] = allowed.intersection(selected) - excluded
    return universe, targets


DEFAULT_SIGNAL_NOTIFICATIONS = {
    "app": True,
    "web": True,
    "echobellMessageEnabled": False,
    "echobellMessageUrl": "",
    "echobellCallEnabled": False,
    "echobellCallUrl": "",
}


def notification_channels_by_user(signal_type):
    """Resolve per-user notification channel preferences for a signal type."""
    result = {}
    rows = WebSettings.objects.filter(user__is_active=True)
    for user_id, preferences in rows.values_list("user_id", "settings").iterator():
        configs = preferences.get("signalConfigs") if isinstance(preferences, dict) else None
        configs = current_signal_configs(configs) if isinstance(configs, dict) else {}
        rule = configs.get(signal_type)
        if not isinstance(rule, dict):
            result[user_id] = dict(DEFAULT_SIGNAL_NOTIFICATIONS)
            continue
        raw = rule.get("notifications")
        if not isinstance(raw, dict):
            result[user_id] = dict(DEFAULT_SIGNAL_NOTIFICATIONS)
            continue
        result[user_id] = {
            "app": raw.get("app", True) is True,
            "web": raw.get("web", True) is True,
            "echobellMessageEnabled": raw.get("echobellMessageEnabled", False) is True,
            "echobellMessageUrl": str(raw.get("echobellMessageUrl") or "").strip(),
            "echobellCallEnabled": raw.get("echobellCallEnabled", False) is True,
            "echobellCallUrl": str(raw.get("echobellCallUrl") or "").strip(),
        }
    return result


@require_GET
def signal_monitor_targets(request):
    expected = settings.SIGNAL_MONITOR_KEY
    provided = request.headers.get("X-Signal-Monitor-Key", "")
    if not expected or not compare_digest(expected.encode(), provided.encode()):
        return JsonResponse({"code": 403}, status=403, headers={"Cache-Control": "no-store"})
    symbols = selected_symbols()
    align_symbols = selected_symbols(ALIGN_MOMENTUM_TYPE)
    ema55_symbols = selected_symbols(EMA55_TOUCH_TYPE)
    daily_symbols = selected_symbols(DAILY_TOUCH_TYPE)
    flip_symbols = selected_symbols(ST_FLIP_TYPE)
    flip_dual_symbols = selected_symbols(ST_FLIP_DUAL_TYPE)
    if None in (symbols, align_symbols, ema55_symbols, daily_symbols, flip_symbols, flip_dual_symbols):
        return JsonResponse({"code": 503}, status=503, headers={"Cache-Control": "no-store"})
    return JsonResponse({"code": 200, "data": {"symbols": symbols, "align_symbols": align_symbols,
                                                "ema55_symbols": ema55_symbols,
                                                "daily_symbols": daily_symbols, "flip_symbols": flip_symbols,
                                                "flip_dual_symbols": flip_dual_symbols,
                                                "reversal_symbols": []}},
                        headers={"Cache-Control": "no-store"})
