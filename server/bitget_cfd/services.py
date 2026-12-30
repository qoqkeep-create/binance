"""Business services for isolated Bitget TradFi Gold (XAUUSD) trading."""
from __future__ import annotations

import hashlib
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.core.cache import cache
from django.db import IntegrityError
from django.utils import timezone

from bitget_cfd import client as cfd_client
from bitget_cfd.client import (
    BitgetCfdClient,
    BitgetCfdCredentials,
    BitgetCfdError,
    calculate_gold_dual_sizing,
    calculate_gold_order_preview,
    is_silver_symbol,
    normalize_gold_symbol,
    quantize_price,
    quantize_qty,
    symbol_for_mode,
    to_decimal,
)
from bitget_cfd.models import (
    BitgetCfdActionLog,
    BitgetCfdBinding,
    BitgetCfdPendingOrderMeta,
    BitgetCfdPositionPlan,
)
from common.utils import aes_decrypt, aes_encrypt, mask_api_key
from trading.models import Strategy
from trading.strategy_views import _serialize_strategy

MIN_STOP_LOSS_USD = Decimal("30.00")
ALWAYS_ALLOWED_MAX_STOP_LOSS_USD = Decimal("50.00")
MAX_STOP_LOSS_EQUITY_RATIO = Decimal("0.20")
SINGLE_RAISE_MULTIPLIER = Decimal("1.50")
STOP_LOSS_RAISE_COOLDOWN = timedelta(hours=24)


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
            "stopLossInitialized": False,
            "activeStrategyId": None,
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
        "stopLossInitialized": bool(binding.stop_loss_initialized),
        "activeStrategyId": binding.active_strategy_id,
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
    default_strat = Strategy.objects.filter(user=user, is_active=True).values_list("id", flat=True).first()
    try:
        binding, created = BitgetCfdBinding.objects.update_or_create(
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
        if created and default_strat and binding.active_strategy_id is None:
            binding.active_strategy_id = default_strat
            binding.save(update_fields=["active_strategy_id"])
    except IntegrityError as exc:
        raise BitgetCfdError("Bitget API Key 冲突，请更换密钥") from exc

    return {
        "binding": serialize_binding(binding),
        "fund": {k: v for k, v in fund.items() if k != "raw"},
    }


def refresh_instrument_meta(user) -> dict:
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


def get_stop_loss_state(user) -> dict:
    """Binance-aligned stop-loss discipline adapted to Bitget CFD equity."""
    binding = get_binding(user)
    current = binding.stop_loss_amount if binding else Decimal("50.00")
    initialized = bool(binding.stop_loss_initialized) if binding else False
    equity = None
    if binding is not None:
        try:
            fund = client_for_binding(binding).get_fund_detail(use_cache=True)
            equity = to_decimal(fund.get("equity"))
        except BitgetCfdError:
            equity = None

    equity_max = (
        (equity * MAX_STOP_LOSS_EQUITY_RATIO).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if (equity is not None and equity > 0)
        else Decimal("0")
    )
    effective_equity_max = max(ALWAYS_ALLOWED_MAX_STOP_LOSS_USD, equity_max)
    if initialized and current > 0:
        single_raise_max = (current * SINGLE_RAISE_MULTIPLIER).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        cap = min(single_raise_max, effective_equity_max)
        cap = max(MIN_STOP_LOSS_USD, cap)
    else:
        single_raise_max = effective_equity_max
        cap = effective_equity_max

    now = timezone.now()
    cooldown_seconds = 0
    cooldown_until = None
    if binding and binding.stop_loss_raised_at:
        until = binding.stop_loss_raised_at + STOP_LOSS_RAISE_COOLDOWN
        if until > now:
            cooldown_seconds = int((until - now).total_seconds())
            cooldown_until = until.isoformat()

    return {
        "bound": binding is not None,
        "current_amount": str(current),
        "initialized": initialized,
        "can_update": binding is not None,
        "equity": str(equity) if equity is not None else None,
        "minimum_amount": str(MIN_STOP_LOSS_USD),
        "maximum_amount": str(cap),
        "equity_max_amount": str(effective_equity_max),
        "single_raise_max_amount": str(single_raise_max),
        "cooldown_active": cooldown_seconds > 0,
        "cooldown_until": cooldown_until,
        "cooldown_seconds": cooldown_seconds,
    }


def update_stop_loss_amount(user, amount_raw) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")
    amount = to_decimal(amount_raw)
    if amount is None or amount < MIN_STOP_LOSS_USD:
        raise BitgetCfdError(f"单笔止损金额不能低于 {MIN_STOP_LOSS_USD} USD")
    amount = amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    state = get_stop_loss_state(user)
    current = binding.stop_loss_amount
    raising = binding.stop_loss_initialized and amount > current
    if raising:
        if state["cooldown_active"]:
            raise BitgetCfdError("24 小时内不可再次调高黄金止损金额（调低不受限制）")
        max_allowed = to_decimal(state["maximum_amount"], ALWAYS_ALLOWED_MAX_STOP_LOSS_USD)
        if amount > max_allowed:
            raise BitgetCfdError(f"调高后不能超过上限 {max_allowed} USD（受权益 20% 与单次 1.5x 限制）")
        binding.stop_loss_raised_at = timezone.now()
    else:
        max_eq = to_decimal(state["equity_max_amount"], ALWAYS_ALLOWED_MAX_STOP_LOSS_USD)
        if amount > max_eq:
            raise BitgetCfdError(f"止损金额不能超过上限 {max_eq} USD（30～50 USD 保底，超过 50 按账户净值 20% 封顶）")

    binding.stop_loss_amount = amount
    binding.stop_loss_initialized = True
    binding.save(update_fields=["stop_loss_amount", "stop_loss_initialized", "stop_loss_raised_at", "updated_at"])
    return get_stop_loss_state(user)


def list_gold_strategies(user) -> dict:
    binding = get_binding(user)
    rows = list(Strategy.objects.filter(user=user).prefetch_related("levels").order_by("id"))
    active_id = binding.active_strategy_id if binding else None
    serialized = []
    for item in rows:
        data = _serialize_strategy(item)
        data["is_gold_active"] = (item.id == active_id) if active_id is not None else False
        serialized.append(data)
    return {
        "activeStrategyId": active_id,
        "items": serialized,
    }


def set_active_gold_strategy(user, strategy_id) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")
    if strategy_id in (None, "", 0, "0"):
        binding.active_strategy_id = None
        binding.save(update_fields=["active_strategy_id", "updated_at"])
        return list_gold_strategies(user)
    strat = Strategy.objects.filter(user=user, id=int(strategy_id)).first()
    if strat is None:
        raise BitgetCfdError("所选止盈策略不存在")
    binding.active_strategy_id = strat.id
    binding.save(update_fields=["active_strategy_id", "updated_at"])
    return list_gold_strategies(user)


def _resolve_strategy_snapshot(user, binding: BitgetCfdBinding | None, strategy_id=None) -> tuple[int | None, str, list]:
    sid = strategy_id if strategy_id not in (None, "") else (binding.active_strategy_id if binding else None)
    if not sid:
        return None, "", []
    strat = Strategy.objects.filter(user=user, id=int(sid)).prefetch_related("levels").first()
    if strat is None:
        return None, "", []
    data = _serialize_strategy(strat)
    return strat.id, strat.name, data["levels"]


def resolve_active_symbol(binding: BitgetCfdBinding | None, requested_symbol: str | None = None) -> str:
    if requested_symbol and str(requested_symbol).strip():
        norm = normalize_gold_symbol(str(requested_symbol))
        if binding is not None:
            return symbol_for_mode(norm, binding.account_mode)
        return norm
    return binding.symbol if binding else "XAUUSD"


def _default_instrument_for(symbol: str) -> dict:
    if is_silver_symbol(symbol):
        return {
            "symbol": symbol,
            "contractSize": "5000",
            "minQty": "0.01",
            "maxQty": "100",
            "qtyStep": "0.01",
            "tickSize": "0.001",
            "tickValue": "5.00",
            "pricePrecision": 3,
            "leverage": "500",
            "commissionType": "",
            "commissionRate": "",
            "tradeTime": "",
            "currentTimezone": "",
            "priceCurrency": "USD",
        }
    return {
        "symbol": symbol,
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
    }


def _get_instrument_meta(binding: BitgetCfdBinding | None, symbol: str | None = None) -> dict:
    sym = resolve_active_symbol(binding, symbol)
    if binding is None:
        return _default_instrument_for(sym)
    if sym == binding.symbol:
        return serialize_binding(binding)["instrument"]
    cache_key = f"bitget_cfd:instrument:{binding.user_id}:{sym}"
    cached = cache.get(cache_key)
    if isinstance(cached, dict):
        return cached
    try:
        detected = client_for_binding(binding).detect_instrument(sym)
        meta = {k: v for k, v in detected.items() if k != "raw"}
        cache.set(cache_key, meta, timeout=600)
        return meta
    except BitgetCfdError:
        return _default_instrument_for(sym)


def _instrument_params(binding: BitgetCfdBinding | None, symbol: str | None = None) -> dict:
    sym = resolve_active_symbol(binding, symbol)
    meta = _get_instrument_meta(binding, sym)
    default_contract = Decimal("5000") if is_silver_symbol(sym) else Decimal("100")
    default_precision = 3 if is_silver_symbol(sym) else 2
    return {
        "contract_size": to_decimal(meta.get("contractSize"), default_contract),
        "min_qty": to_decimal(meta.get("minQty"), Decimal("0.01")),
        "max_qty": to_decimal(meta.get("maxQty"), Decimal("100")),
        "qty_step": to_decimal(meta.get("qtyStep"), Decimal("0.01")),
        "precision": int(meta.get("pricePrecision") if meta.get("pricePrecision") is not None else default_precision),
        "leverage": to_decimal(meta.get("leverage")),
        "commission_type": str(meta.get("commissionType") or ""),
        "commission_rate": to_decimal(meta.get("commissionRate")),
    }


def _enrich_position(row: dict, ticker: dict, contract_size: Decimal, plan: BitgetCfdPositionPlan | None) -> dict:
    clean = {k: v for k, v in row.items() if k != "raw"}
    side = clean.get("side", "")
    qty = to_decimal(clean.get("qty"), Decimal("0")) or Decimal("0")
    open_p = to_decimal(clean.get("openPrice"), Decimal("0")) or Decimal("0")
    sl_p = to_decimal(clean.get("stopLoss"))
    tp_p = to_decimal(clean.get("takeProfit"))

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

    # Attach strategy plan state for chart TP lines and drawer controls
    if plan is not None:
        clean["strategyStatus"] = plan.strategy_status
        clean["strategyId"] = plan.strategy_id
        clean["strategyName"] = plan.strategy_name
        clean["strategyConfig"] = plan.strategy_config or []
        clean["initialStopPrice"] = str(plan.initial_stop_price)
        clean["initialQty"] = str(plan.initial_qty)
        clean["triggeredLevels"] = list(plan.triggered_levels or [])
    else:
        clean["strategyStatus"] = 0
        clean["strategyId"] = None
        clean["strategyName"] = ""
        clean["strategyConfig"] = []
        clean["initialStopPrice"] = clean.get("stopLoss") or ""
        clean["initialQty"] = clean.get("qty") or "0"
        clean["triggeredLevels"] = []

    return clean


def get_account_summary(user, *, fresh: bool = False, symbol: str | None = None) -> dict:
    binding = get_binding(user)
    active_symbol = resolve_active_symbol(binding, symbol)
    ticker = cfd_client.fetch_gold_ticker(active_symbol)
    strategies = list_gold_strategies(user)
    active_instrument = _get_instrument_meta(binding, active_symbol)
    binding_payload = serialize_binding(binding)
    binding_payload["symbol"] = active_symbol
    binding_payload["instrument"] = active_instrument
    if binding is None:
        return {
            "binding": binding_payload,
            "ticker": ticker,
            "fund": None,
            "positions": [],
            "orders": [],
            "strategies": strategies,
            "exposure": {"longLots": "0.00", "shortLots": "0.00", "netLots": "0.00", "totalPnl": "0.00"},
        }

    client = client_for_binding(binding)
    fund = client.get_fund_detail(use_cache=not fresh)
    positions_raw = client.get_positions(symbol=active_symbol)
    orders_raw = client.get_unfilled_orders(symbol=active_symbol)

    plans_by_pid = {
        p.position_id: p
        for p in BitgetCfdPositionPlan.objects.filter(user=user, is_open=True)
    }
    spec = _instrument_params(binding, active_symbol)
    positions = [
        _enrich_position(row, ticker, spec["contract_size"], plans_by_pid.get(row.get("positionId", "")))
        for row in positions_raw
    ]
    orders = [{k: v for k, v in row.items() if k != "raw"} for row in orders_raw]

    long_lots = sum((to_decimal(p["qty"], Decimal("0")) for p in positions if p["side"] == "buy"), Decimal("0"))
    short_lots = sum((to_decimal(p["qty"], Decimal("0")) for p in positions if p["side"] == "sell"), Decimal("0"))
    total_pnl = sum((to_decimal(p.get("livePnlUsd") or p.get("unrealizedPnl"), Decimal("0")) for p in positions), Decimal("0"))

    return {
        "binding": binding_payload,
        "ticker": ticker,
        "fund": {k: v for k, v in fund.items() if k != "raw"},
        "positions": positions,
        "orders": orders,
        "strategies": strategies,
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


def _resolve_entry_and_side(symbol: str, order_type: str, raw_price, raw_stop, explicit_side: str = "") -> tuple[Decimal, str]:
    stop_dec = to_decimal(raw_stop)
    if order_type == "limit":
        entry = to_decimal(raw_price)
        if entry is None or entry <= 0:
            raise BitgetCfdError("限价单必须填写有效委托价")
        if explicit_side in {"buy", "sell"}:
            return entry, explicit_side
        if stop_dec is None or stop_dec == entry:
            raise BitgetCfdError("请填写止损价以自动判断做多或做空")
        return entry, ("buy" if stop_dec < entry else "sell")

    ticker = cfd_client.fetch_gold_ticker(symbol)
    if explicit_side in {"buy", "sell"}:
        side = explicit_side
    else:
        mid = to_decimal(ticker.get("mid")) or to_decimal(ticker.get("bid")) or to_decimal(ticker.get("ask"))
        if mid is None or stop_dec is None or stop_dec == mid:
            raise BitgetCfdError("请填写有效止损价以自动判断做多或做空")
        side = "buy" if stop_dec < mid else "sell"

    ref = ticker["ask"] if side == "buy" else ticker["bid"]
    entry = to_decimal(ref)
    if entry is None:
        raise BitgetCfdError("暂时无法获取实时买卖价，请稍后重试")
    return entry, side


def preview_order(user, data: dict) -> dict:
    binding = get_binding(user)
    symbol = resolve_active_symbol(binding, data.get("symbol"))
    order_type = str(data.get("orderType") or "market").lower()
    if order_type not in {"market", "limit"}:
        raise BitgetCfdError("委托类型仅支持 market（市价）或 limit（限价）")

    explicit_side = str(data.get("side") or "").lower()
    stop_loss = to_decimal(data.get("stopLoss"))
    take_profit = to_decimal(data.get("takeProfit"))
    manual_qty = to_decimal(data.get("qty"))
    risk_usd = to_decimal(data.get("riskAmountUsd"))
    if risk_usd is None:
        risk_usd = binding.stop_loss_amount if binding else Decimal("50.00")

    entry_price, side = _resolve_entry_and_side(symbol, order_type, data.get("price"), stop_loss, explicit_side)
    spec = _instrument_params(binding, symbol)

    # Always use the highest leverage reported between instrument spec and fund detail
    available_margin = None
    leverage = spec["leverage"]
    if binding is not None:
        try:
            fund = client_for_binding(binding).get_fund_detail(use_cache=True)
            available_margin = to_decimal(fund.get("available"))
            fund_lev = to_decimal(fund.get("leverage"))
            if fund_lev is not None and (leverage is None or fund_lev > leverage):
                leverage = fund_lev
        except BitgetCfdError:
            pass

    if manual_qty is not None:
        res = calculate_gold_order_preview(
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
        res["symbol"] = symbol
        res["orderType"] = order_type
        return res

    if stop_loss is None:
        raise BitgetCfdError("必须填写止损价")

    dual = calculate_gold_dual_sizing(
        entry_price=entry_price,
        stop_loss=stop_loss,
        take_profit=take_profit,
        risk_amount_usd=risk_usd,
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
    dual["symbol"] = symbol
    dual["orderType"] = order_type
    return dual


def open_order(user, data: dict) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API 后再下单")

    sizing_variant = str(data.get("sizingVariant") or "conservative").lower()
    if sizing_variant not in {"conservative", "aggressive"}:
        sizing_variant = "conservative"

    preview = preview_order(user, data)
    symbol = preview["symbol"]
    order_type = preview["orderType"]
    side = preview["side"]
    price = preview["entryPrice"] if order_type == "limit" else None
    stop_loss = preview["stopLoss"]
    take_profit = preview["takeProfit"]

    if "conservative" in preview:
        chosen = preview[sizing_variant]
        if not chosen.get("available") or not chosen.get("qty"):
            raise BitgetCfdError(chosen.get("reason") or "所选档位手数不可用")
        qty = chosen["qty"]
        actual_risk = chosen.get("actualRiskUsd")
    else:
        qty = preview["qty"]
        actual_risk = preview.get("actualRiskUsd")

    # Resolve strategy snapshot (disabled if explicit manual takeProfit is given, unless strategyId explicitly passed)
    use_strategy = data.get("useStrategy", True)
    strat_id, strat_name, strat_levels = (
        _resolve_strategy_snapshot(user, binding, data.get("strategyId"))
        if (use_strategy and not take_profit)
        else (None, "", [])
    )

    # If single-level 100% strategy and no manual TP, also set exchange hard TP directly for extra safety
    exchange_tp = take_profit
    if not exchange_tp and len(strat_levels) == 1 and float(strat_levels[0].get("reducePosition", 0)) >= 100 and stop_loss:
        entry_d = to_decimal(preview["entryPrice"])
        sl_d = to_decimal(stop_loss)
        p_rr = to_decimal(strat_levels[0].get("profitRR"))
        if entry_d and sl_d and p_rr:
            base_r = abs(entry_d - sl_d)
            raw_tp = entry_d + p_rr * base_r if side == "buy" else entry_d - p_rr * base_r
            exchange_tp = str(quantize_price(raw_tp, _instrument_params(binding, symbol)["precision"]))

    req_log = {
        "symbol": symbol,
        "orderType": order_type,
        "side": side,
        "sizingVariant": sizing_variant,
        "qty": qty,
        "price": price,
        "stopLoss": stop_loss,
        "takeProfit": exchange_tp,
        "strategyName": strat_name,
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
            take_profit=exchange_tp,
        )
        _record_log(user, action="open", symbol=symbol, side=side, qty=qty, req=req_log, resp=resp, ok=True)

        # Persist strategy plan / pending order meta so the 5s daemon manages trailing & partial TP!
        resp_id = ""
        if isinstance(resp, dict):
            resp_id = str(resp.get("positionId") or resp.get("orderId") or resp.get("id") or "")
        entry_dec = to_decimal(preview["entryPrice"]) or Decimal("0")
        sl_dec = to_decimal(stop_loss) or Decimal("0")
        qty_dec = to_decimal(qty) or Decimal("0")

        if order_type == "limit" and resp_id:
            BitgetCfdPendingOrderMeta.objects.create(
                user=user,
                order_id=resp_id,
                symbol=symbol,
                side=side,
                limit_price=entry_dec,
                stop_loss_price=sl_dec,
                qty=qty_dec,
                strategy_id=strat_id,
                strategy_name=strat_name,
                strategy_config=strat_levels,
                is_active=True,
            )
        elif order_type == "market":
            # Look up newly opened position ID if not returned directly
            pos_id = resp_id
            ord_id = resp_id
            if not pos_id:
                try:
                    live = client.get_positions(symbol=symbol)
                    existing = set(BitgetCfdPositionPlan.objects.filter(user=user, is_open=True).values_list("position_id", flat=True))
                    newest = next((p for p in live if p["positionId"] not in existing and p["side"] == side), None)
                    if newest:
                        pos_id = newest["positionId"]
                        ord_id = newest.get("orderId") or pos_id
                except BitgetCfdError:
                    pass
            if pos_id:
                BitgetCfdPositionPlan.objects.update_or_create(
                    user=user,
                    position_id=pos_id,
                    defaults={
                        "order_id": ord_id,
                        "symbol": symbol,
                        "side": side,
                        "open_price": entry_dec,
                        "initial_stop_price": sl_dec,
                        "current_stop_price": sl_dec,
                        "manual_take_profit_price": to_decimal(take_profit),
                        "initial_qty": qty_dec,
                        "remaining_qty": qty_dec,
                        "last_extreme_price": entry_dec,
                        "strategy_id": strat_id,
                        "strategy_name": strat_name,
                        "strategy_config": strat_levels,
                        "strategy_status": 1 if strat_levels else 0,
                        "triggered_levels": [],
                        "is_open": True,
                    },
                )

        return {
            "preview": {**preview, "qty": qty, "actualRiskUsd": actual_risk, "sizingVariant": sizing_variant},
            "exchange": resp,
        }
    except BitgetCfdError as exc:
        _record_log(user, action="open", symbol=symbol, side=side, qty=qty, req=req_log, ok=False, err=exc.message)
        raise


def cancel_position_strategy(user, position_id: str) -> dict:
    pid = str(position_id or "").strip()
    if not pid:
        raise BitgetCfdError("缺少 positionId")
    updated = BitgetCfdPositionPlan.objects.filter(user=user, position_id=pid, is_open=True).update(strategy_status=0)
    return {"positionId": pid, "cancelled": updated > 0}


def rebind_position_strategy(user, position_id: str, strategy_id) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")
    pid = str(position_id or "").strip()
    if not pid:
        raise BitgetCfdError("缺少 positionId")
    strat_id, strat_name, strat_levels = _resolve_strategy_snapshot(user, binding, strategy_id)
    if not strat_id or not strat_levels:
        raise BitgetCfdError("请选择有效的止盈策略")

    client = client_for_binding(binding)
    positions = client.get_positions()
    live = next((p for p in positions if p["positionId"] == pid), None)
    if live is None:
        raise BitgetCfdError("未找到该活动持仓")
    pos_symbol = live.get("symbol") or binding.symbol

    open_p = to_decimal(live.get("openPrice")) or Decimal("0")
    sl_p = to_decimal(live.get("stopLoss"))
    if sl_p is None or sl_p <= 0 or sl_p == open_p:
        raise BitgetCfdError("请先为该持仓设置有效止损价，再绑定自动止盈策略")
    qty_p = to_decimal(live.get("qty")) or Decimal("0")

    plan, _ = BitgetCfdPositionPlan.objects.update_or_create(
        user=user,
        position_id=pid,
        defaults={
            "order_id": live.get("orderId") or pid,
            "symbol": pos_symbol,
            "side": live.get("side") or "buy",
            "open_price": open_p,
            "initial_stop_price": sl_p,
            "current_stop_price": sl_p,
            "initial_qty": qty_p,
            "remaining_qty": qty_p,
            "last_extreme_price": open_p,
            "strategy_id": strat_id,
            "strategy_name": strat_name,
            "strategy_config": strat_levels,
            "strategy_status": 1,
            "triggered_levels": [],
            "is_open": True,
        },
    )
    return {"positionId": pid, "strategyId": plan.strategy_id, "strategyName": plan.strategy_name}


def modify_sl_tp(user, data: dict) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    order_id = str(data.get("orderId") or data.get("positionId") or "").strip()
    pos_id = str(data.get("positionId") or "").strip()
    if not order_id:
        raise BitgetCfdError("请提供 orderId 或 positionId")

    target_symbol = resolve_active_symbol(binding, data.get("symbol"))
    spec = _instrument_params(binding, target_symbol)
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
        # Keep local strategy plan synced when user manually updates SL/TP
        if pos_id:
            plan = BitgetCfdPositionPlan.objects.filter(user=user, position_id=pos_id, is_open=True).first()
            if plan:
                fields = ["updated_at"]
                if stop_loss is not None:
                    plan.current_stop_price = to_decimal(stop_loss)
                    fields.append("current_stop_price")
                if take_profit is not None:
                    plan.manual_take_profit_price = to_decimal(take_profit)
                    plan.strategy_status = 0
                    fields.extend(["manual_take_profit_price", "strategy_status"])
                plan.save(update_fields=fields)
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
    positions = client.get_positions()
    target = next((row for row in positions if row["positionId"] == position_id), None)
    if target is None:
        raise BitgetCfdError("未找到对应活动持仓，可能已平仓")

    pos_symbol = target.get("symbol") or binding.symbol
    open_price = to_decimal(target.get("openPrice"))
    if open_price is None or open_price <= 0:
        raise BitgetCfdError("无法确认持仓开仓价，拒绝推保本")

    offset = to_decimal(data.get("offsetUsd"), Decimal("0")) or Decimal("0")
    side = target.get("side", "")
    be_price = open_price + offset if side == "buy" else open_price - offset
    spec = _instrument_params(binding, pos_symbol)
    be_q = quantize_price(be_price, spec["precision"])
    be_str = str(be_q)

    ticker = cfd_client.fetch_gold_ticker(pos_symbol)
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
        BitgetCfdPositionPlan.objects.filter(user=user, position_id=position_id, is_open=True).update(
            current_stop_price=be_q
        )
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
    qty_dec = to_decimal(data.get("qty"))

    positions = client.get_positions()
    target = next((row for row in positions if row["positionId"] == position_id), None)
    if target is None:
        raise BitgetCfdError("未找到对应活动持仓，可能已平仓")
    pos_symbol = target.get("symbol") or binding.symbol
    spec = _instrument_params(binding, pos_symbol)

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
        if close_qty >= held_qty:
            BitgetCfdPositionPlan.objects.filter(user=user, position_id=position_id, is_open=True).update(
                is_open=False, remaining_qty=Decimal("0"), strategy_status=2
            )
        return {"positionId": position_id, "qty": qty_str, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="close", symbol=binding.symbol, qty=qty_str, req=req_log, ok=False, err=exc.message)
        raise


def close_all_positions(user, symbol: str | None = None) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    target_symbol = resolve_active_symbol(binding, symbol)
    client = client_for_binding(binding)
    req_log = {"symbol": target_symbol}
    try:
        resp = client.close_all_positions(symbol=target_symbol)
        _record_log(user, action="close_all", symbol=target_symbol, req=req_log, resp=resp, ok=True)
        BitgetCfdPositionPlan.objects.filter(user=user, symbol=target_symbol, is_open=True).update(
            is_open=False, remaining_qty=Decimal("0"), strategy_status=2
        )
        return {"symbol": target_symbol, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="close_all", symbol=target_symbol, req=req_log, ok=False, err=exc.message)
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
        BitgetCfdPendingOrderMeta.objects.filter(user=user, order_id=order_id, is_active=True).update(is_active=False)
        return {"orderId": order_id, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="cancel", symbol=binding.symbol, req=req_log, ok=False, err=exc.message)
        raise


def cancel_all_orders(user, symbol: str | None = None) -> dict:
    binding = get_binding(user)
    if binding is None:
        raise BitgetCfdError("请先绑定 Bitget TradFi API")

    target_symbol = resolve_active_symbol(binding, symbol)
    client = client_for_binding(binding)
    req_log = {"symbol": target_symbol}
    try:
        resp = client.cancel_all_orders(symbol=target_symbol)
        _record_log(user, action="cancel_all", symbol=target_symbol, req=req_log, resp=resp, ok=True)
        BitgetCfdPendingOrderMeta.objects.filter(user=user, symbol=target_symbol, is_active=True).update(is_active=False)
        return {"symbol": target_symbol, "exchange": resp}
    except BitgetCfdError as exc:
        _record_log(user, action="cancel_all", symbol=target_symbol, req=req_log, ok=False, err=exc.message)
        raise


def get_history_and_logs(user, *, limit: int = 30, symbol: str | None = None) -> dict:
    binding = get_binding(user)
    target_symbol = resolve_active_symbol(binding, symbol) if binding is not None else None
    exchange_orders = []
    if binding is not None:
        try:
            exchange_orders = client_for_binding(binding).get_history_orders(symbol=target_symbol, limit=limit)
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
