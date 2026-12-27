"""Business services for isolated Bitget TradFi Gold (XAUUSD) trading."""
from __future__ import annotations

import hashlib
from decimal import Decimal, ROUND_HALF_UP

from django.db import IntegrityError

from bitget_cfd.client import (
    BitgetCfdClient,
    BitgetCfdCredentials,
    BitgetCfdError,
    calculate_gold_order_preview,
    fetch_gold_ticker,
    quantize_price,
    quantize_qty,
    to_decimal,
)
from bitget_cfd.models import BitgetCfdActionLog, BitgetCfdBinding
from common.utils import aes_decrypt, aes_encrypt, mask_api_key

MIN_STOP_LOSS_USD = Decimal("10.00")
MAX_STOP_LOSS_USD = Decimal("10000.00")


def _fingerprint(api_key: str) -> str:
    return hashlib.sha256(f"bitget-cfd:{api_key.strip()}".encode("utf-8")).hexdigest()


def get_binding(user) -> BitgetCfdBinding | None:
    return BitgetCfdBinding.objects.filter(user=user, status=1).first()


def client_for_binding(binding: BitgetCfdBinding) -> BitgetCfdClient:
    creds = BitgetCfdCredentials(
        user_id=binding.user_id,
        api_key=aes_decrypt(binding.api_key_encrypted),
        secret_key=aes_decrypt(binding.secret_key_encrypted),
        passphrase=aes_decrypt(binding.passphrase_encrypted),
    )
    return BitgetCfdClient(creds)


def serialize_binding(binding: BitgetCfdBinding | None) -> dict:
    if binding is None:
        return {
            "bound": False,
            "symbol": "XAUUSD",
            "accountMode": "ecn",
            "alias": "",
            "apiKeyMasked": "",
            "stopLossAmount": "50.00",
            "instrument": {
                "symbol": "XAUUSD",
                "contractSize": "100",
                "minQty": "0.01",
                "maxQty": "100",
                "qtyStep": "0.01",
                "tickSize": "0.01",
                "tickValue": "1.00",
                "pricePrecision": 2,
                "leverage": "",
                "commissionType": "",
                "commissionRate": "",
                "tradeTime": "",
                "currentTimezone": "",
                "priceCurrency": "USD",
            },
        }
    meta = binding.instrument_meta or {}
    return {
        "bound": True,
        "symbol": binding.symbol,
        "accountMode": binding.account_mode,
        "alias": binding.alias,
        "apiKeyMasked": binding.api_key_masked,
        "stopLossAmount": str(binding.stop_loss_amount),
        "instrument": {
            "symbol": binding.symbol,
            "contractSize": str(meta.get("contractSize") or "100"),
            "minQty": str(meta.get("minQty") or "0.01"),
            "maxQty": str(meta.get("maxQty") or "100"),
            "qtyStep": str(meta.get("qtyStep") or "0.01"),
            "tickSize": str(meta.get("tickSize") or "0.01"),
            "tickValue": str(meta.get("tickValue") or "1.00"),
            "pricePrecision": int(meta.get("pricePrecision") if meta.get("pricePrecision") is not None else 2),
            "leverage": str(meta.get("leverage") or ""),
            "commissionType": str(meta.get("commissionType") or ""),
            "commissionRate": str(meta.get("commissionRate") or ""),
            "tradeTime": str(meta.get("tradeTime") or ""),
            "currentTimezone": str(meta.get("currentTimezone") or ""),
            "priceCurrency": str(meta.get("priceCurrency") or "USD"),
        },
        "updatedAt": binding.updated_at.isoformat() if binding.updated_at else None,
    }


def bind_api_key(user, *, api_key: str, secret_key: str, passphrase: str, alias: str = "") -> dict:
    key = (api_key or "").strip()
    secret = (secret_key or "").strip()
    pass_val = (passphrase or "").strip()
    alias_val = (alias or "").strip() or "Bitget 黄金 TradFi"
    if not (key and secret and pass_val):
        raise BitgetCfdError("请完整填写 Bitget API Key、Secret Key 和 Passphrase")

    client = BitgetCfdClient(
        BitgetCfdCredentials(user_id=user.id, api_key=key, secret_key=secret, passphrase=pass_val)
    )
    instrument = client.detect_gold_instrument()
    fund = client.get_fund_detail(use_cache=False)

    fp = _fingerprint(key)
    conflict = BitgetCfdBinding.objects.filter(api_key_fingerprint=fp).exclude(user=user).exists()
    if conflict:
        raise BitgetCfdError("该 Bitget API Key 已被其他账号绑定")

    meta_to_store = {k: v for k, v in instrument.items() if k != "raw"}
    try:
        binding, _ = BitgetCfdBinding.objects.update_or_create(
            user=user,
            defaults={
                "alias": alias_val[:64],
                "api_key_encrypted": aes_encrypt(key),
                "secret_key_encrypted": aes_encrypt(secret),
                "passphrase_encrypted": aes_encrypt(pass_val),
                "api_key_masked": mask_api_key(key),
                "api_key_fingerprint": fp,
                "symbol": instrument["symbol"],
                "account_mode": instrument["accountMode"],
                "instrument_meta": meta_to_store,
                "status": 1,
            },
        )
    except IntegrityError as exc:
        raise BitgetCfdError("Bitget API Key 冲突，请更换密钥") from exc

    return {
        "binding": serialize_binding(binding),
        "fund": {k: v for k, v in fund.items() if k != "raw"},
    }


def refresh_instrument_meta(user) -> dict:
    """Re-query Bitget CFD instruments to refresh symbol suffix, leverage, commission & trade hours."""
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")
    client = client_for_binding(binding)
    instrument = client.detect_gold_instrument()
    binding.symbol = instrument["symbol"]
    binding.account_mode = instrument["accountMode"]
    binding.instrument_meta = {k: v for k, v in instrument.items() if k != "raw"}
    binding.save(update_fields=["symbol", "account_mode", "instrument_meta", "updated_at"])
    return serialize_binding(binding)


def unbind_api_key(user) -> dict:
    binding = get_binding(user)
    if binding is None:
        return {"unbound": True}
    try:
        client = client_for_binding(binding)
        positions = client.get_positions(symbol=binding.symbol)
        if positions:
            raise BitgetCfdError("当前 Bitget 黄金仍有持仓，请先平仓后再解绑 API")
    except BitgetCfdError as exc:
        if exc.status_code != 401:
            raise
    binding.delete()
    return {"unbound": True}


def update_stop_loss_amount(user, amount_raw) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")
    amount = to_decimal(amount_raw)
    if amount is None or amount < MIN_STOP_LOSS_USD or amount > MAX_STOP_LOSS_USD:
        raise BitgetCfdError(f"单笔风险金额须在 {MIN_STOP_LOSS_USD} ～ {MAX_STOP_LOSS_USD} USD 之间")
    binding.stop_loss_amount = amount.quantize(Decimal("0.01"))
    binding.save(update_fields=["stop_loss_amount", "updated_at"])
    return serialize_binding(binding)


def _instrument_params(binding: BitgetCfdBinding | None) -> dict:
    meta = (binding.instrument_meta if binding else None) or {}
    return {
        "contract_size": to_decimal(meta.get("contractSize"), Decimal("100")),
        "min_qty": to_decimal(meta.get("minQty"), Decimal("0.01")),
        "max_qty": to_decimal(meta.get("maxQty"), Decimal("100")),
        "qty_step": to_decimal(meta.get("qtyStep"), Decimal("0.01")),
        "precision": int(meta.get("pricePrecision") if meta.get("pricePrecision") is not None else 2),
        "leverage": to_decimal(meta.get("leverage")),
        "commission_type": str(meta.get("commissionType") or ""),
        "commission_rate": to_decimal(meta.get("commissionRate")),
    }


def _enrich_position(row: dict, ticker: dict, contract_size: Decimal) -> dict:
    """Attach live bid/ask mark valuation, SL expected loss, and TP expected profit."""
    clean = {k: v for k, v in row.items() if k != "raw"}
    side = clean.get("side", "")
    qty = to_decimal(clean.get("qty"), Decimal("0")) or Decimal("0")
    open_p = to_decimal(clean.get("openPrice"), Decimal("0")) or Decimal("0")
    sl_p = to_decimal(clean.get("stopLoss"))
    tp_p = to_decimal(clean.get("takeProfit"))

    # Longs close at Bid; Shorts close at Ask.
    mark_val = ticker.get("bid") if side == "buy" else ticker.get("ask")
    mark_p = to_decimal(mark_val)
    if mark_p is not None:
        clean["currentPrice"] = str(mark_p)

    oz = qty * contract_size
    if mark_p is not None and open_p > 0 and oz > 0:
        diff = (mark_p - open_p) if side == "buy" else (open_p - mark_p)
        calc_pnl = (diff * oz).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if not clean.get("unrealizedPnl"):
            clean["unrealizedPnl"] = str(calc_pnl)
        clean["livePnlUsd"] = str(calc_pnl)
    else:
        clean["livePnlUsd"] = clean.get("unrealizedPnl") or "0"

    if sl_p is not None and open_p > 0 and oz > 0:
        sl_diff = (sl_p - open_p) if side == "buy" else (open_p - sl_p)
        clean["slPnlUsd"] = str((sl_diff * oz).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
    else:
        clean["slPnlUsd"] = None

    if tp_p is not None and open_p > 0 and oz > 0:
        tp_diff = (tp_p - open_p) if side == "buy" else (open_p - tp_p)
        clean["tpPnlUsd"] = str((tp_diff * oz).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
    else:
        clean["tpPnlUsd"] = None

    return clean


def get_account_summary(user, *, fresh: bool = False) -> dict:
    binding = get_binding(user)
    symbol = binding.symbol if binding else "XAUUSD"
    ticker = fetch_gold_ticker(symbol)
    if binding is None:
        return {
            "binding": serialize_binding(None),
            "ticker": ticker,
            "fund": None,
            "positions": [],
            "orders": [],
            "exposure": {"longLots": "0.00", "shortLots": "0.00", "netLots": "0.00", "totalPnl": "0.00"},
        }

    client = client_for_binding(binding)
    fund = client.get_fund_detail(use_cache=not fresh)
    positions_raw = client.get_positions(symbol=binding.symbol)
    orders_raw = client.get_unfilled_orders(symbol=binding.symbol)

    spec = _instrument_params(binding)
    positions = [_enrich_position(row, ticker, spec["contract_size"]) for row in positions_raw]
    orders = [{k: v for k, v in row.items() if k != "raw"} for row in orders_raw]

    long_lots = sum((to_decimal(p["qty"], Decimal("0")) for p in positions if p["side"] == "buy"), Decimal("0"))
    short_lots = sum((to_decimal(p["qty"], Decimal("0")) for p in positions if p["side"] == "sell"), Decimal("0"))
    total_pnl = sum((to_decimal(p.get("livePnlUsd") or p.get("unrealizedPnl"), Decimal("0")) for p in positions), Decimal("0"))

    return {
        "binding": serialize_binding(binding),
        "ticker": ticker,
        "fund": {k: v for k, v in fund.items() if k != "raw"},
        "positions": positions,
        "orders": orders,
        "exposure": {
            "longLots": str(long_lots.quantize(Decimal("0.01"))),
            "shortLots": str(short_lots.quantize(Decimal("0.01"))),
            "netLots": str((long_lots - short_lots).quantize(Decimal("0.01"))),
            "totalPnl": str(total_pnl.quantize(Decimal("0.01"))),
        },
    }


def _record_log(user, *, action: str, symbol: str, side: str = "", qty: str = "", req=None, resp=None, ok: bool, err: str = ""):
    BitgetCfdActionLog.objects.create(
        user=user,
        action=action,
        symbol=symbol,
        side=side,
        qty=qty,
        request_payload=req or {},
        response_payload=resp if isinstance(resp, dict) else {"result": resp},
        ok=ok,
        error_message=err[:1000],
    )


def preview_order(user, data: dict) -> dict:
    binding = get_binding(user)
    symbol = binding.symbol if binding else "XAUUSD"
    side = str(data.get("side") or "").lower()
    order_type = str(data.get("orderType") or "market").lower()
    if order_type not in {"market", "limit"}:
        raise BitgetCfdError("委托类型仅支持 market（市价）或 limit（限价）")

    entry_price = to_decimal(data.get("price")) if order_type == "limit" else None
    if entry_price is None:
        ticker = fetch_gold_ticker(symbol)
        ref = ticker["ask"] if side == "buy" else ticker["bid"]
        entry_price = to_decimal(ref)
        if entry_price is None:
            raise BitgetCfdError("暂时无法获取实时买卖价，请稍后重试")

    stop_loss = to_decimal(data.get("stopLoss"))
    take_profit = to_decimal(data.get("takeProfit"))
    manual_qty = to_decimal(data.get("qty"))
    risk_usd = to_decimal(data.get("riskAmountUsd"))
    if risk_usd is None and manual_qty is None:
        risk_usd = binding.stop_loss_amount if binding else Decimal("50.00")

    spec = _instrument_params(binding)
    available_margin = None
    leverage = spec["leverage"]
    if binding is not None:
        try:
            fund = client_for_binding(binding).get_fund_detail(use_cache=True)
            available_margin = to_decimal(fund.get("available"))
            if leverage is None:
                leverage = to_decimal(fund.get("leverage"))
        except BitgetCfdError:
            pass

    result = calculate_gold_order_preview(
        side=side,
        entry_price=entry_price,
        stop_loss=stop_loss,
        take_profit=take_profit,
        risk_amount_usd=risk_usd,
        manual_qty=manual_qty,
        contract_size=spec["contract_size"],
        min_qty=spec["min_qty"],
        max_qty=spec["max_qty"],
        qty_step=spec["qty_step"],
        price_precision=spec["precision"],
        leverage=leverage,
        commission_type=spec["commission_type"],
        commission_rate=spec["commission_rate"],
        available_margin_usd=available_margin,
    )
    result["symbol"] = symbol
    result["orderType"] = order_type
    return result


def open_order(user, data: dict) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API 后再下单")

    preview = preview_order(user, data)
    symbol = binding.symbol
    order_type = preview["orderType"]
    side = preview["side"]
    qty = preview["qty"]
    price = preview["entryPrice"] if order_type == "limit" else None
    stop_loss = preview["stopLoss"]
    take_profit = preview["takeProfit"]

    req_log = {
        "symbol": symbol,
        "orderType": order_type,
        "side": side,
        "qty": qty,
        "price": price,
        "stopLoss": stop_loss,
        "takeProfit": take_profit,
    }
    client = client_for_binding(binding)
    try:
        resp = client.place_order(
            symbol=symbol,
            order_type=order_type,
            side=side,
            qty=qty,
            price=price,
            stop_loss=stop_loss,
            take_profit=take_profit,
        )
        _record_log(user, action="open", symbol=symbol, side=side, qty=qty, req=req_log, resp=resp, ok=True)
        return {"preview": preview, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="open", symbol=symbol, side=side, qty=qty, req=req_log, ok=False, err=exc.message)
        raise


def modify_sl_tp(user, data: dict) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    # Bitget CFD v3 modify-order requires `orderId` (for both resting orders and open positions).
    order_id = str(data.get("orderId") or data.get("positionId") or "").strip()
    if not order_id:
        raise BitgetCfdError("请提供 orderId 或 positionId")

    spec = _instrument_params(binding)
    precision = spec["precision"]
    sl_dec = to_decimal(data.get("stopLoss"))
    tp_dec = to_decimal(data.get("takeProfit"))
    price_dec = to_decimal(data.get("price"))
    qty_str = str(data.get("qty") or "").strip() or None

    stop_loss = str(quantize_price(sl_dec, precision)) if sl_dec is not None else None
    take_profit = str(quantize_price(tp_dec, precision)) if tp_dec is not None else None
    price = str(quantize_price(price_dec, precision)) if price_dec is not None else None

    if stop_loss is None and take_profit is None and price is None:
        raise BitgetCfdError("请至少填写止损价、止盈价或委托价中的一项")

    req_log = {
        "orderId": order_id,
        "price": price,
        "qty": qty_str,
        "stopLoss": stop_loss,
        "takeProfit": take_profit,
    }
    client = client_for_binding(binding)
    try:
        resp = client.modify_order(
            order_id=order_id,
            price=price,
            qty=qty_str,
            stop_loss=stop_loss,
            take_profit=take_profit,
        )
        _record_log(user, action="modify", symbol=binding.symbol, req=req_log, resp=resp, ok=True)
        return {"exchange": resp, "orderId": order_id, "price": price, "stopLoss": stop_loss, "takeProfit": take_profit}
    except BitgetCfdError as exc:
        _record_log(user, action="modify", symbol=binding.symbol, req=req_log, ok=False, err=exc.message)
        raise


def move_stop_to_breakeven(user, data: dict) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    position_id = str(data.get("positionId") or "").strip()
    if not position_id:
        raise BitgetCfdError("缺少持仓 positionId")

    client = client_for_binding(binding)
    positions = client.get_positions(symbol=binding.symbol)
    target = next((row for row in positions if row["positionId"] == position_id), None)
    if target is None:
        raise BitgetCfdError("未找到对应活动持仓，可能已平仓")

    open_price = to_decimal(target.get("openPrice"))
    if open_price is None or open_price <= 0:
        raise BitgetCfdError("无法确认持仓开仓价，拒绝推保本")

    offset = to_decimal(data.get("offsetUsd"), Decimal("0")) or Decimal("0")
    side = target.get("side", "")
    be_price = open_price + offset if side == "buy" else open_price - offset
    spec = _instrument_params(binding)
    be_q = quantize_price(be_price, spec["precision"])
    be_str = str(be_q)

    # Guard: break-even SL must be on the profitable side of current live price (Bid for long, Ask for short).
    ticker = fetch_gold_ticker(binding.symbol)
    live_ref = to_decimal(ticker["bid"] if side == "buy" else ticker["ask"])
    if live_ref is not None:
        if side == "buy" and live_ref <= be_q:
            raise BitgetCfdError(f"当前卖价 {live_ref} 尚未高于保本止损价 {be_str}，暂不可推保本")
        if side == "sell" and live_ref >= be_q:
            raise BitgetCfdError(f"当前买价 {live_ref} 尚未低于保本止损价 {be_str}，暂不可推保本")

    tp_existing = target.get("takeProfit") or None
    target_order_id = target.get("orderId") or position_id
    req_log = {"orderId": target_order_id, "positionId": position_id, "stopLoss": be_str, "takeProfit": tp_existing}
    try:
        resp = client.modify_order(
            order_id=target_order_id,
            stop_loss=be_str,
            take_profit=tp_existing,
        )
        _record_log(user, action="breakeven", symbol=binding.symbol, side=side, qty=target.get("qty", ""), req=req_log, resp=resp, ok=True)
        return {"positionId": position_id, "stopLoss": be_str, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="breakeven", symbol=binding.symbol, side=side, req=req_log, ok=False, err=exc.message)
        raise


def close_position(user, data: dict) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    position_id = str(data.get("positionId") or "").strip()
    if not position_id:
        raise BitgetCfdError("缺少持仓 positionId")

    client = client_for_binding(binding)
    spec = _instrument_params(binding)
    qty_dec = to_decimal(data.get("qty"))

    # Bitget CFD v3 close-positions requires `qty`. Look up live position size if omitted.
    positions = client.get_positions(symbol=binding.symbol)
    target = next((row for row in positions if row["positionId"] == position_id), None)
    if target is None:
        raise BitgetCfdError("未找到对应活动持仓，可能已平仓")

    held_qty = to_decimal(target.get("qty"))
    if held_qty is None or held_qty <= 0:
        raise BitgetCfdError("持仓数量异常，无法平仓")

    if qty_dec is None:
        close_qty = held_qty
    else:
        close_qty = quantize_qty(min(qty_dec, held_qty), spec["qty_step"])
        if close_qty < spec["min_qty"]:
            raise BitgetCfdError(f"平仓手数 {close_qty} 小于最小手数 {spec['min_qty']}")

    qty_str = str(close_qty)
    req_log = {"positionId": position_id, "symbol": binding.symbol, "qty": qty_str}
    try:
        resp = client.close_position(position_id=position_id, qty=qty_str)
        _record_log(user, action="close", symbol=binding.symbol, side=target.get("side", ""), qty=qty_str, req=req_log, resp=resp, ok=True)
        return {"positionId": position_id, "qty": qty_str, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="close", symbol=binding.symbol, qty=qty_str, req=req_log, ok=False, err=exc.message)
        raise


def close_all_positions(user) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    client = client_for_binding(binding)
    req_log = {"symbol": binding.symbol}
    try:
        resp = client.close_all_positions(symbol=binding.symbol)
        _record_log(user, action="close_all", symbol=binding.symbol, req=req_log, resp=resp, ok=True)
        return {"symbol": binding.symbol, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="close_all", symbol=binding.symbol, req=req_log, ok=False, err=exc.message)
        raise


def cancel_order(user, data: dict) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    order_id = str(data.get("orderId") or "").strip()
    if not order_id:
        raise BitgetCfdError("缺少委托 orderId")

    req_log = {"orderId": order_id}
    client = client_for_binding(binding)
    try:
        resp = client.cancel_order(order_id)
        _record_log(user, action="cancel", symbol=binding.symbol, req=req_log, resp=resp, ok=True)
        return {"orderId": order_id, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="cancel", symbol=binding.symbol, req=req_log, ok=False, err=exc.message)
        raise


def cancel_all_orders(user) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    client = client_for_binding(binding)
    req_log = {"symbol": binding.symbol}
    try:
        resp = client.cancel_all_orders(symbol=binding.symbol)
        _record_log(user, action="cancel_all", symbol=binding.symbol, req=req_log, resp=resp, ok=True)
        return {"symbol": binding.symbol, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="cancel_all", symbol=binding.symbol, req=req_log, ok=False, err=exc.message)
        raise


def get_history_and_logs(user, *, limit: int = 30) -> dict:
    binding = get_binding(user)
    exchange_orders = []
    if binding is not None:
        try:
            exchange_orders = client_for_binding(binding).get_history_orders(symbol=binding.symbol, limit=limit)
        except BitgetCfdError:
            exchange_orders = []
    logs = list(
        BitgetCfdActionLog.objects.filter(user=user)[:limit].values(
            "id", "action", "symbol", "side", "qty", "ok", "error_message", "request_payload", "created_at"
        )
    )
    for row in logs:
        row["createdAt"] = row.pop("created_at").isoformat()
        row["errorMessage"] = row.pop("error_message")
        row["requestPayload"] = row.pop("request_payload")
    return {"orders": exchange_orders, "logs": logs}
