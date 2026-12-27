"""Server-side take-profit & trailing-stop daemon for Bitget TradFi Gold (XAUUSD).

Because Bitget CFD v3 has no native partial-take-profit conditional orders or
native TRAILING_STOP_MARKET orders, this isolated 5s engine:
1. Short-circuits immediately with zero overhead when no open plans or pending metas exist.
2. Promotes filled pending limit orders into live `BitgetCfdPositionPlan` rows.
3. Tracks live closing prices (Bid for buy, Ask for sell) and extreme profit R.
4. Executes partial/full `close_position` and strictly-tightening `modify_order` SL moves
   through BitgetCfdClient's 1.12s per-user throttle lock.
"""
from __future__ import annotations

import logging
from decimal import Decimal

from django.db import close_old_connections

from bitget_cfd.client import (
    BitgetCfdError,
    fetch_gold_ticker,
    quantize_price,
    quantize_qty,
    to_decimal,
)
from bitget_cfd.models import (
    BitgetCfdActionLog,
    BitgetCfdBinding,
    BitgetCfdPendingOrderMeta,
    BitgetCfdPositionPlan,
)
from bitget_cfd.services import _instrument_params, client_for_binding

log = logging.getLogger(__name__)


def _normalize_levels(config) -> list[dict]:
    if not isinstance(config, list):
        return []
    out = []
    for raw in config:
        if not isinstance(raw, dict):
            continue
        p_rr = to_decimal(raw.get("profitRR"))
        red = to_decimal(raw.get("reducePosition"), Decimal("0")) or Decimal("0")
        if p_rr is None or p_rr <= 0:
            continue
        out.append({
            "profitRR": p_rr,
            "reducePosition": red,
            "stopLossType": str(raw.get("stopLossType") or "none"),
            "stopLossRR": to_decimal(raw.get("stopLossRR")),
            "stopLossAbsoluteRR": to_decimal(raw.get("stopLossAbsoluteRR")),
        })
    out.sort(key=lambda item: item["profitRR"])
    return out


def _compute_target_stop(
    *,
    side: str,
    open_price: Decimal,
    base_r: Decimal,
    extreme: Decimal,
    level: dict,
    precision: int,
) -> Decimal | None:
    sl_type = level["stopLossType"]
    if sl_type == "absoluteRR" and level["stopLossAbsoluteRR"] is not None:
        r_mult = level["stopLossAbsoluteRR"]
        raw = open_price + r_mult * base_r if side == "buy" else open_price - r_mult * base_r
        return quantize_price(raw, precision)
    if sl_type == "fixedRR" and level["stopLossRR"] is not None:
        trail = level["stopLossRR"]
        raw = extreme - trail * base_r if side == "buy" else extreme + trail * base_r
        return quantize_price(raw, precision)
    return None


def _is_tighter_stop(side: str, new_sl: Decimal, current_sl: Decimal | None) -> bool:
    if current_sl is None or current_sl <= 0:
        return True
    return new_sl > current_sl if side == "buy" else new_sl < current_sl


def run_gold_strategy_engine() -> None:
    """Single non-blocking tick for all active Bitget CFD Gold position plans."""
    close_old_connections()
    try:
        has_plans = BitgetCfdPositionPlan.objects.filter(is_open=True).exists()
        has_pending = BitgetCfdPendingOrderMeta.objects.filter(is_active=True).exists()
        if not has_plans and not has_pending:
            return

        user_ids = set(
            BitgetCfdPositionPlan.objects.filter(is_open=True).values_list("user_id", flat=True)
        ) | set(
            BitgetCfdPendingOrderMeta.objects.filter(is_active=True).values_list("user_id", flat=True)
        )
        bindings = {
            b.user_id: b
            for b in BitgetCfdBinding.objects.filter(user_id__in=user_ids, status=1).select_related("user")
        }

        for uid, binding in bindings.items():
            try:
                _process_user(binding)
            except Exception as exc:
                log.warning("Bitget gold strategy user=%s failed: %s", uid, exc)
    finally:
        close_old_connections()


def _process_user(binding: BitgetCfdBinding) -> None:
    client = client_for_binding(binding)
    ticker = fetch_gold_ticker(binding.symbol)
    if ticker.get("marketClosed"):
        return

    live_positions = client.get_positions(symbol=binding.symbol)
    live_orders = client.get_unfilled_orders(symbol=binding.symbol)
    pos_by_id = {p["positionId"]: p for p in live_positions if p.get("positionId")}
    live_order_ids = {o["orderId"] for o in live_orders if o.get("orderId")}
    spec = _instrument_params(binding)

    # 1. Promote any pending limit order that disappeared from unfilled orders and now has a live position
    pending_metas = list(BitgetCfdPendingOrderMeta.objects.filter(user_id=binding.user_id, is_active=True))
    existing_plan_ids = set(
        BitgetCfdPositionPlan.objects.filter(user_id=binding.user_id, is_open=True).values_list("position_id", flat=True)
    )
    for meta in pending_metas:
        if meta.order_id in live_order_ids:
            continue
        # Look for matching unmanaged live position
        matched = next(
            (
                p
                for p in live_positions
                if p["positionId"] not in existing_plan_ids
                and p["side"] == meta.side
                and p["symbol"] == meta.symbol
            ),
            None,
        )
        if matched is not None:
            open_p = to_decimal(matched.get("openPrice"), meta.limit_price) or meta.limit_price
            qty_p = to_decimal(matched.get("qty"), meta.qty) or meta.qty
            BitgetCfdPositionPlan.objects.update_or_create(
                user_id=binding.user_id,
                position_id=matched["positionId"],
                defaults={
                    "order_id": matched.get("orderId") or matched["positionId"],
                    "symbol": meta.symbol,
                    "side": meta.side,
                    "open_price": open_p,
                    "initial_stop_price": meta.stop_loss_price,
                    "current_stop_price": to_decimal(matched.get("stopLoss")) or meta.stop_loss_price,
                    "initial_qty": qty_p,
                    "remaining_qty": qty_p,
                    "last_extreme_price": open_p,
                    "strategy_id": meta.strategy_id,
                    "strategy_name": meta.strategy_name,
                    "strategy_config": meta.strategy_config,
                    "strategy_status": 1 if meta.strategy_config else 0,
                    "triggered_levels": [],
                    "is_open": True,
                },
            )
            existing_plan_ids.add(matched["positionId"])
        meta.is_active = False
        meta.save(update_fields=["is_active", "updated_at"])

    # 2. Evaluate active position plans
    plans = list(BitgetCfdPositionPlan.objects.filter(user_id=binding.user_id, is_open=True))
    for plan in plans:
        live = pos_by_id.get(plan.position_id)
        if live is None:
            plan.is_open = False
            if plan.strategy_status == 1:
                plan.strategy_status = 2
            plan.save(update_fields=["is_open", "strategy_status", "updated_at"])
            continue

        live_qty = to_decimal(live.get("qty"), plan.remaining_qty) or plan.remaining_qty
        live_sl = to_decimal(live.get("stopLoss"))
        if live_qty != plan.remaining_qty or (live_sl is not None and live_sl != plan.current_stop_price):
            plan.remaining_qty = live_qty
            if live_sl is not None:
                plan.current_stop_price = live_sl
            plan.save(update_fields=["remaining_qty", "current_stop_price", "updated_at"])

        if plan.strategy_status != 1:
            continue

        levels = _normalize_levels(plan.strategy_config)
        if not levels:
            continue

        base_r = abs(plan.open_price - plan.initial_stop_price)
        if base_r <= 0:
            continue

        # Use live closing price: Bid for buy, Ask for sell
        live_price = to_decimal(ticker["bid"] if plan.side == "buy" else ticker["ask"])
        if live_price is None or live_price <= 0:
            continue

        prev_ext = plan.last_extreme_price or plan.open_price
        extreme = max(prev_ext, live_price) if plan.side == "buy" else min(prev_ext, live_price)
        if extreme != plan.last_extreme_price:
            plan.last_extreme_price = extreme
            plan.save(update_fields=["last_extreme_price", "updated_at"])

        profit_dist = (extreme - plan.open_price) if plan.side == "buy" else (plan.open_price - extreme)
        current_rr = profit_dist / base_r

        triggered = list(plan.triggered_levels or [])
        changed = False
        best_sl = plan.current_stop_price

        for idx, level in enumerate(levels):
            if current_rr < level["profitRR"]:
                continue

            # Continuous trailing stop for already-triggered fixedRR levels, or newly triggered levels
            target_sl = _compute_target_stop(
                side=plan.side,
                open_price=plan.open_price,
                base_r=base_r,
                extreme=extreme,
                level=level,
                precision=spec["precision"],
            )
            if target_sl is not None and _is_tighter_stop(plan.side, target_sl, best_sl):
                # Ensure target SL is strictly on the valid side of live market price
                valid_side = (target_sl < live_price) if plan.side == "buy" else (target_sl > live_price)
                if valid_side:
                    try:
                        client.modify_order(
                            order_id=plan.order_id or plan.position_id,
                            stop_loss=str(target_sl),
                            take_profit=live.get("takeProfit") or None,
                        )
                        best_sl = target_sl
                        plan.current_stop_price = target_sl
                        changed = True
                        BitgetCfdActionLog.objects.create(
                            user_id=binding.user_id,
                            action="strategy_move_sl",
                            symbol=plan.symbol,
                            side=plan.side,
                            qty=str(plan.remaining_qty),
                            request_payload={"positionId": plan.position_id, "level": idx + 1, "stopLoss": str(target_sl)},
                            ok=True,
                        )
                    except BitgetCfdError as exc:
                        log.warning("Bitget gold move_sl failed pos=%s: %s", plan.position_id, exc)

            # One-shot partial/full take-profit execution per level
            if idx not in triggered:
                triggered.append(idx)
                changed = True
                reduce_pct = level["reducePosition"]
                if reduce_pct > 0 and plan.remaining_qty > 0:
                    if reduce_pct >= Decimal("100"):
                        close_qty = plan.remaining_qty
                    else:
                        desired = quantize_qty(
                            plan.initial_qty * reduce_pct / Decimal("100"),
                            spec["qty_step"],
                        )
                        if desired < spec["min_qty"]:
                            desired = spec["min_qty"]
                        close_qty = min(desired, plan.remaining_qty)
                        if plan.remaining_qty - close_qty < spec["min_qty"]:
                            close_qty = plan.remaining_qty
                    try:
                        client.close_position(position_id=plan.position_id, qty=str(close_qty))
                        plan.remaining_qty = max(Decimal("0"), plan.remaining_qty - close_qty)
                        BitgetCfdActionLog.objects.create(
                            user_id=binding.user_id,
                            action="strategy_take_profit",
                            symbol=plan.symbol,
                            side=plan.side,
                            qty=str(close_qty),
                            request_payload={"positionId": plan.position_id, "level": idx + 1, "reducePct": str(reduce_pct)},
                            ok=True,
                        )
                        if plan.remaining_qty <= 0:
                            plan.is_open = False
                            plan.strategy_status = 2
                            break
                    except BitgetCfdError as exc:
                        log.warning("Bitget gold partial TP failed pos=%s: %s", plan.position_id, exc)

        if changed:
            plan.triggered_levels = triggered
            if len(triggered) >= len(levels) and all(lv["stopLossType"] != "fixedRR" for lv in levels):
                plan.strategy_status = 2
            plan.save(
                update_fields=[
                    "current_stop_price",
                    "remaining_qty",
                    "triggered_levels",
                    "strategy_status",
                    "is_open",
                    "updated_at",
                ]
            )
