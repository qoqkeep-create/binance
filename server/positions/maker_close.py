"""One post-only exit per position lifecycle. Callers hold the account activity lock."""
import logging
from decimal import Decimal
from uuid import uuid4

from django.core.cache import cache
from django.utils import timezone

from common.binance import BinanceApiError, should_recover_write_by_client_id, to_inst_id
from common.binance_rate_limit import RequestPriority
from common.errors import safe_error_summary
from positions.models import Order
from positions.operation_logs import record_operation


logger = logging.getLogger(__name__)
LIVE = {"live", "partially_filled"}
TERMINAL = {"filled", "canceled", "expired_in_match"}


def _save(order, request):
    # Never let an old reconciliation overwrite another submission or revive a closed order.
    rows = Order.objects.filter(pk=order.pk)
    if order.maker_close_request:
        rows = rows.filter(maker_close_request__client_id=order.maker_close_request["client_id"])
    else:
        rows = rows.filter(status=0, maker_close_request__isnull=True)
    if not rows.update(maker_close_request=request):
        raise BinanceApiError("Maker 委托状态已变化，请刷新持仓")
    order.maker_close_request = request


def _read(order, client):
    request = order.maker_close_request
    inst_id = to_inst_id(order.symbol)
    try:
        payload = client.get_order(
            inst_id, order_id=request.get("order_id", ""), orig_client_order_id=request["client_id"],
        )
    except BinanceApiError as exc:
        # A single -2013 immediately after a timeout is not evidence of rejection.
        if str(exc.code) != "-2013":
            raise
        now = timezone.now().timestamp()
        if not request.get("missing_since"):
            _save(order, {**request, "missing_since": now})
        elif now - request["missing_since"] >= 30:
            pending = client.get_pending_orders(inst_id=inst_id).get("data")
            if isinstance(pending, list) and all(
                row.get("ordId") and row["ordId"] != request.get("order_id")
                and row.get("clientOrderId") and row["clientOrderId"] != request["client_id"]
                for row in pending
            ):
                return "absent"
        raise
    rows = payload.get("data") or []
    row = rows[0] if len(rows) == 1 else {}
    if (not row.get("ordId") or row.get("instId") != inst_id
            or row.get("clientOrderId") != request["client_id"]
            or (request.get("order_id") and row["ordId"] != request["order_id"])
            or row.get("side") != ("sell" if order.side == 0 else "buy")
            or row.get("rawPositionSide") != request["position_side"]
            or (request["position_side"] == "BOTH" and row.get("reduceOnly") is not True)
            or row.get("state") not in LIVE | TERMINAL):
        raise BinanceApiError("Maker 平仓回执不匹配，请核对委托")
    if not request.get("order_id") or request.get("missing_since"):
        _save(order, {**request, "order_id": row["ordId"], "missing_since": None})
    return row["state"]


def reconcile_maker_close(order, client, *, cancel=False):
    """Read the exact order. For a market takeover require a terminal exchange fact."""
    if not order.maker_close_request:
        return None
    state = _read(order, client)
    if cancel and state in LIVE:
        request = order.maker_close_request
        try:
            response = client.cancel_order(to_inst_id(order.symbol), request["order_id"])
            rows = response.get("data") or []
            receipt = rows[0] if len(rows) == 1 else {}
            if (receipt.get("ordId") == request["order_id"]
                    and receipt.get("clientOrderId") == request["client_id"]
                    and receipt.get("rawStatus") and receipt.get("state") in TERMINAL):
                state = receipt["state"]
        except Exception:
            # Cancel may have raced a fill, or its response may have been lost.
            pass
        if state in LIVE:
            state = _read(order, client)
        if state in LIVE:
            raise BinanceApiError("Maker 平仓委托尚未撤销")
    if state not in LIVE:
        _save(order, None)
        record_operation(
            order, action="maker_close", status="info",
            message="Maker 平仓委托已成交" if state == "filled" else "Maker 平仓委托已结束",
        )
    return state


def maintain_maker_close(order, client, *, cancel=False):
    """Housekeeping must not suppress stop maintenance or emergency market exits."""
    if not order.maker_close_request:
        return
    try:
        if cancel or cache.add(f"maker-close-check:{order.pk}", 1, timeout=10):
            reconcile_maker_close(order, client, cancel=cancel)
    except Exception as exc:
        logger.warning("maker_close_pending order=%s err=%s", order.pk, safe_error_summary(exc))


def submit_maker_close(order, client, pos_mode):
    from trading.services import _find_position_row

    if order.maker_close_request:
        # Repeated clicks only check the outstanding intent. No automatic replacement.
        return reconcile_maker_close(order, client)
    if order.external_close_request.get("status") in {"pending", "rejected"}:
        raise BinanceApiError("市价平仓正在核对中，未提交 Maker 委托")
    inst_id = to_inst_id(order.symbol)
    side = "long" if order.side == 0 else "short"
    raw_side = side.upper() if pos_mode == "long_short_mode" else "BOTH"
    positions = client.get_positions("SWAP", inst_id, budget_priority=RequestPriority.CRITICAL)
    row = _find_position_row(order, positions.get("data") or [], pos_mode)
    if (pos_mode not in {"net_mode", "long_short_mode"} or not row
            or row.get("posSide") != side or row.get("rawPositionSide") != raw_side):
        raise BinanceApiError("未确认对应方向的实时持仓，未提交 Maker 委托")
    quantity = abs(Decimal(str(row["pos"])))
    if not quantity.is_finite() or quantity <= 0:
        raise BinanceApiError("持仓数量无效，未提交 Maker 委托")
    book = client.get_book_ticker(inst_id).get("data") or []
    if len(book) != 1 or book[0].get("instId") != inst_id:
        raise BinanceApiError("未获取到当前合约盘口")
    bid, ask = (Decimal(str(book[0].get(key) or 0)) for key in ("bidPx", "askPx"))
    if not bid.is_finite() or not ask.is_finite() or not 0 < bid < ask:
        raise BinanceApiError("盘口异常，未提交 Maker 委托")
    request = {
        "client_id": f"ttmc{uuid4().hex}", "position_side": raw_side,
        "quantity": format(quantity, "f"), "price": format(ask if order.side == 0 else bid, "f"),
    }
    _save(order, request)
    record_operation(
        order, action="maker_close", actor="user", status="pending",
        message=f"提交 Maker 止盈，挂单价 {request['price']}，数量 {request['quantity']}",
    )
    try:
        receipt = client.place_maker_close(
            inst_id, expected_side=side, position_side=raw_side, size=request["quantity"],
            price=request["price"], client_order_id=request["client_id"],
        )
    except Exception as exc:
        if isinstance(exc, BinanceApiError) and not should_recover_write_by_client_id(exc):
            _save(order, None)
            record_operation(
                order, action="maker_close", actor="user", status="failed",
                message=f"Maker 平仓未挂单，{safe_error_summary(exc, include_type=False)}",
            )
            if str(exc.code) == "-5022":
                raise BinanceApiError("盘口已变化，Maker 委托被拒绝，未转市价。请重新挂单") from exc
            raise
        return reconcile_maker_close(order, client)
    state = receipt["state"]
    if state not in LIVE | TERMINAL:
        return reconcile_maker_close(order, client)
    _save(order, None if state in TERMINAL else {**request, "order_id": receipt["ordId"]})
    return state
