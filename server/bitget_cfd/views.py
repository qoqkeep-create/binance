"""REST views for the isolated Bitget TradFi Gold (XAUUSD) workspace."""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated

from bitget_cfd import candles as cfd_candles
from bitget_cfd import client as cfd_client
from bitget_cfd import services
from common.response import fail, ok


def _handle(fn):
    try:
        return ok(fn())
    except cfd_client.BitgetCfdError as exc:
        return fail(exc.message, code=exc.status_code, status=exc.status_code)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def market_ticker(request):
    def run():
        binding = services.get_binding(request.user)
        symbol = services.resolve_active_symbol(binding, request.query_params.get("symbol"))
        return cfd_client.fetch_gold_ticker(symbol)

    return _handle(run)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def market_klines(request):
    def run():
        binding = services.get_binding(request.user)
        symbol = services.resolve_active_symbol(binding, request.query_params.get("symbol"))
        interval = request.query_params.get("interval") or "15m"
        side = request.query_params.get("side") or "buy"
        limit = int(request.query_params.get("limit") or 500)
        before_raw = request.query_params.get("before")
        before = int(before_raw) if before_raw not in (None, "") else None
        return cfd_candles.load_cached_gold_candles(
            symbol,
            interval,
            side=side,
            limit=limit,
            before=before,
        )

    return _handle(run)


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticated])
def binding_view(request):
    if request.method == "GET":
        return _handle(lambda: services.serialize_binding(services.get_binding(request.user)))
    if request.method == "POST":
        body = request.data or {}
        return _handle(
            lambda: services.bind_api_key(
                request.user,
                api_key=body.get("api_key") or body.get("apiKey") or "",
                secret_key=body.get("secret_key") or body.get("secretKey") or "",
                passphrase=body.get("passphrase") or "",
                alias=body.get("alias") or "",
            )
        )
    return _handle(lambda: services.unbind_api_key(request.user))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def binding_refresh_view(request):
    return _handle(lambda: services.refresh_instrument_meta(request.user))


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def stop_loss_setting_view(request):
    if request.method == "GET":
        return _handle(lambda: services.get_stop_loss_state(request.user))
    body = request.data or {}
    return _handle(lambda: services.update_stop_loss_amount(request.user, body.get("amount")))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def strategies_list_view(request):
    return _handle(lambda: services.list_gold_strategies(request.user))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def strategies_set_active_view(request):
    body = request.data or {}
    return _handle(lambda: services.set_active_gold_strategy(request.user, body.get("strategy_id") or body.get("strategyId")))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def position_strategy_cancel_view(request):
    body = request.data or {}
    return _handle(lambda: services.cancel_position_strategy(request.user, body.get("positionId") or ""))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def position_strategy_rebind_view(request):
    body = request.data or {}
    return _handle(
        lambda: services.rebind_position_strategy(
            request.user,
            body.get("positionId") or "",
            body.get("strategy_id") or body.get("strategyId"),
        )
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def account_summary_view(request):
    fresh = request.query_params.get("fresh") in {"1", "true", "True"}
    symbol = request.query_params.get("symbol")
    return _handle(lambda: services.get_account_summary(request.user, fresh=fresh, symbol=symbol))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_preview_view(request):
    return _handle(lambda: services.preview_order(request.user, request.data or {}))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_open_view(request):
    return _handle(lambda: services.open_order(request.user, request.data or {}))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_modify_view(request):
    return _handle(lambda: services.modify_sl_tp(request.user, request.data or {}))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_breakeven_view(request):
    return _handle(lambda: services.move_stop_to_breakeven(request.user, request.data or {}))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_close_view(request):
    return _handle(lambda: services.close_position(request.user, request.data or {}))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_close_all_view(request):
    body = request.data or {}
    return _handle(lambda: services.close_all_positions(request.user, symbol=body.get("symbol")))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_cancel_view(request):
    return _handle(lambda: services.cancel_order(request.user, request.data or {}))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def trade_cancel_all_view(request):
    body = request.data or {}
    return _handle(lambda: services.cancel_all_orders(request.user, symbol=body.get("symbol")))


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def trade_history_view(request):
    limit = int(request.query_params.get("limit") or 30)
    symbol = request.query_params.get("symbol")
    return _handle(lambda: services.get_history_and_logs(request.user, limit=limit, symbol=symbol))
