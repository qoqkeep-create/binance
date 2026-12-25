from datetime import datetime, timedelta
from decimal import Decimal, ROUND_CEILING, ROUND_DOWN
from typing import Callable, Optional

from django.db import transaction
from django.utils import timezone

from api_bindings.services import get_user_binance_credentials
from common.binance import (
    BinanceApiError,
    BinanceFuturesClient,
    get_usdt_equity_snapshot,
    get_usdt_total_equity,
)
from common.errors import safe_error_summary

MIN_STOP_LOSS_AMOUNT = Decimal("30")
ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT = Decimal("50")
MAX_STOP_LOSS_EQUITY_RATIO = Decimal("0.20")
STOP_LOSS_RAISE_MULTIPLIER = Decimal("2")
STOP_LOSS_RAISE_COOLDOWN = timedelta(hours=24)


def validate_stop_loss_amount(amount: Decimal) -> Decimal:
    if not amount.is_finite() or amount < MIN_STOP_LOSS_AMOUNT:
        raise ValueError("止损金额不能低于 30 USDT")
    if amount.quantize(Decimal("0.01")) != amount:
        raise ValueError("止损金额最多保留两位小数")
    return amount.quantize(Decimal("0.01"))


def _format_cooldown_remaining(seconds: int) -> str:
    if seconds <= 0:
        return "0 分钟"
    days, rem = divmod(seconds, 86400)
    hours, rem = divmod(rem, 3600)
    minutes = max(1, (rem + 59) // 60) if days == 0 and hours == 0 else rem // 60
    parts = []
    if days > 0:
        parts.append(f"{days} 天")
    if hours > 0:
        parts.append(f"{hours} 小时")
    if days == 0 and minutes > 0:
        parts.append(f"{minutes} 分钟")
    return "".join(parts) or "1 分钟"


def round_up_stop_loss(value: Decimal) -> Decimal:
    if value < Decimal("20"):
        step = Decimal("1")
    elif value < Decimal("100"):
        step = Decimal("5")
    else:
        step = Decimal("10")
    quotient = (value / step).to_integral_value(rounding=ROUND_CEILING)
    return max(step, quotient * step)


def touch_pending_stop_loss(user) -> bool:
    # 调高冷却已改为“立即生效 + 24 小时内禁止再次调高”。
    # 若数据库里还留有旧版本生成的待生效记录，先落地以兼容历史数据。
    if not user.pending_stop_loss_amount:
        return False

    user.stop_loss_amount = user.pending_stop_loss_amount
    user.pending_stop_loss_amount = None
    user.pending_stop_loss_from = None
    user.pending_stop_loss_effective_at = None
    user.save(
        update_fields=[
            "stop_loss_amount",
            "pending_stop_loss_amount",
            "pending_stop_loss_from",
            "pending_stop_loss_effective_at",
            "updated_at",
        ]
    )
    return True


def get_user_trade_balance(user) -> Decimal:
    """Return the user's total USDT assets across futures, funding and spot."""
    credentials = get_user_binance_credentials(user)
    if not credentials:
        raise BinanceApiError("请先绑定API后再设置止损金额")
    client = BinanceFuturesClient(credentials)
    futures_total = Decimal(get_usdt_total_equity(client))
    spot_total = Decimal(str(client.get_spot_usdt_balance("USDT", fresh=True) or "0"))
    funding_total = Decimal(str(client.get_funding_usdt_balance("USDT", fresh=True) or "0"))
    total = futures_total + spot_total + funding_total
    if total <= 0:
        raise BinanceApiError("未读取到账户总资产，暂时无法设置止损金额")
    return total


def get_user_futures_equity(user, *, fresh: bool = False) -> Decimal:
    """Return the user's USDT futures total equity for stop-loss cap calculation."""
    credentials = get_user_binance_credentials(user)
    if not credentials:
        raise BinanceApiError("请先绑定API后再设置止损金额")
    client = BinanceFuturesClient(credentials)
    _available, total = get_usdt_equity_snapshot(client, fresh=fresh)
    equity = Decimal(str(total or "0"))
    if not equity.is_finite() or equity < 0:
        raise BinanceApiError("未读取到有效合约总权益，暂时无法设置止损金额")
    return equity.quantize(Decimal("0.01"), rounding=ROUND_DOWN)


def compute_equity_max_stop_loss(futures_equity: Decimal) -> Decimal:
    if not futures_equity.is_finite() or futures_equity < 0:
        raise BinanceApiError("未读取到有效合约总权益，暂时无法设置止损金额")
    return (futures_equity * MAX_STOP_LOSS_EQUITY_RATIO).quantize(Decimal("0.01"), rounding=ROUND_DOWN)


def build_stop_loss_state(
    *,
    current_amount: Decimal,
    initialized: bool,
    cooldown_until: Optional[datetime],
    equity_reader: Callable[[], Decimal],
    pending_amount: Optional[Decimal] = None,
    pending_from: Optional[Decimal] = None,
    pending_effective_at: Optional[datetime] = None,
) -> dict:
    now = timezone.now()
    normalized_current = Decimal(current_amount or 0).quantize(Decimal("0.01"), rounding=ROUND_DOWN)
    is_initial = (not initialized) or (normalized_current <= 0)

    futures_equity: Optional[Decimal] = None
    equity_max: Optional[Decimal] = None
    can_update = False
    status_message: Optional[str] = None
    try:
        futures_equity = Decimal(equity_reader()).quantize(Decimal("0.01"), rounding=ROUND_DOWN)
        equity_max = compute_equity_max_stop_loss(futures_equity)
        can_update = True
        if equity_max < ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT:
            status_message = (
                f"当前合约总权益 {format(futures_equity, 'f')} USDT 的 20%"
                f"（{format(equity_max, 'f')} USDT）低于 {format(ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT, 'f')} USDT，"
                f"当前仍可选择 {format(MIN_STOP_LOSS_AMOUNT, 'f')}～{format(ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT, 'f')} USDT"
            )
    except BinanceApiError as exc:
        status_message = safe_error_summary(exc, include_type=False)

    cooldown_active = (not is_initial) and bool(cooldown_until and cooldown_until > now)
    cooldown_seconds = max(int((cooldown_until - now).total_seconds()), 0) if cooldown_active else 0
    single_raise_max = (
        None
        if is_initial
        else (normalized_current * STOP_LOSS_RAISE_MULTIPLIER).quantize(Decimal("0.01"), rounding=ROUND_DOWN)
    )

    maximum_amount: Optional[Decimal] = None
    if can_update and equity_max is not None:
        effective_equity_max = max(ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT, equity_max)
        if is_initial:
            maximum_amount = effective_equity_max
        elif cooldown_active:
            maximum_amount = min(effective_equity_max, max(MIN_STOP_LOSS_AMOUNT, normalized_current))
        else:
            maximum_amount = min(effective_equity_max, max(MIN_STOP_LOSS_AMOUNT, single_raise_max))

    countdown_seconds = 0
    pending_effective_at_iso = None
    pending_amount_str = None
    pending_from_str = None
    if pending_amount and pending_effective_at:
        delta = pending_effective_at - now
        countdown_seconds = max(int(delta.total_seconds()), 0)
        pending_effective_at_iso = pending_effective_at.isoformat()
        pending_amount_str = format(pending_amount, "f")
        pending_from_str = format(pending_from or normalized_current, "f")

    return {
        "current_amount": format(normalized_current, "f"),
        "initialized": not is_initial,
        "can_update": can_update,
        "status_message": status_message,
        "futures_balance": format(futures_equity, "f") if futures_equity is not None else None,
        "balance": format(futures_equity, "f") if futures_equity is not None else None,
        # Explicit name for new clients; ``balance`` remains for compatibility.
        "total_balance": format(futures_equity, "f") if futures_equity is not None else None,
        "minimum_amount": format(MIN_STOP_LOSS_AMOUNT, "f"),
        "maximum_amount": format(maximum_amount, "f") if maximum_amount is not None else None,
        "equity_max_amount": format(equity_max, "f") if equity_max is not None else None,
        "single_raise_max_amount": format(single_raise_max, "f") if single_raise_max is not None else None,
        "cooldown_active": cooldown_active,
        "cooldown_until": cooldown_until.isoformat() if cooldown_active and cooldown_until else None,
        "cooldown_seconds": cooldown_seconds,
        "pending_amount": pending_amount_str,
        "pending_from_amount": pending_from_str,
        "pending_effective_at": pending_effective_at_iso,
        "countdown_seconds": countdown_seconds,
    }


def validate_and_compute_stop_loss_mutation(
    *,
    target_amount: Decimal,
    current_amount: Decimal,
    initialized: bool,
    cooldown_until: Optional[datetime],
    futures_equity: Decimal,
    now: datetime,
) -> tuple[Decimal, bool, Optional[datetime], str, bool]:
    """Return (new_amount, new_initialized, new_cooldown_until, message, changed)."""
    equity_max = compute_equity_max_stop_loss(futures_equity)
    effective_equity_max = max(ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT, equity_max)
    if target_amount > effective_equity_max:
        if equity_max < ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT:
            raise BinanceApiError(
                f"止损金额不能超过保底可选上限 {format(ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT, 'f')} USDT"
                f"（当前合约总权益的 20% 为 {format(equity_max, 'f')} USDT）"
            )
        raise BinanceApiError(
            f"止损金额不能超过当前合约总权益的 20%（最高 {format(equity_max, 'f')} USDT）"
        )

    normalized_current = Decimal(current_amount or 0).quantize(Decimal("0.01"), rounding=ROUND_DOWN)
    is_initial = (not initialized) or (normalized_current <= 0)
    if is_initial:
        return target_amount, True, None, "止损金额已设置并立即生效", True

    if target_amount == normalized_current:
        return normalized_current, True, cooldown_until, "当前止损金额未变化", False

    if target_amount > normalized_current:
        if cooldown_until and cooldown_until > now:
            rem = _format_cooldown_remaining(int((cooldown_until - now).total_seconds()))
            raise BinanceApiError(f"调高止损金额冷却中，还需等待 {rem} 后才可再次调高；如需调低可立即生效")
        single_raise_max = (normalized_current * STOP_LOSS_RAISE_MULTIPLIER).quantize(
            Decimal("0.01"), rounding=ROUND_DOWN
        )
        if target_amount > single_raise_max:
            cap = min(single_raise_max, effective_equity_max)
            raise BinanceApiError(
                f"单次调高止损金额不能超过当前的 2 倍（本次最高可调至 {format(cap, 'f')} USDT）"
            )
        return (
            target_amount,
            True,
            now + STOP_LOSS_RAISE_COOLDOWN,
            "止损金额已调高并立即生效，24 小时内不可再次调高",
            True,
        )

    # 调低立即生效，且不解除/缩短原调高冷却。
    return target_amount, True, cooldown_until, "止损金额已调低并立即生效", True


def get_stop_loss_state(user, balance: Optional[Decimal] = None, *, fresh: bool = False) -> dict:
    touch_pending_stop_loss(user)
    equity_reader = (lambda: balance) if balance is not None else (lambda: get_user_futures_equity(user, fresh=fresh))
    return build_stop_loss_state(
        current_amount=user.stop_loss_amount,
        initialized=bool(getattr(user, "stop_loss_initialized", False)),
        cooldown_until=getattr(user, "stop_loss_raise_cooldown_until", None),
        equity_reader=equity_reader,
        pending_amount=user.pending_stop_loss_amount,
        pending_from=user.pending_stop_loss_from,
        pending_effective_at=user.pending_stop_loss_effective_at,
    )


def update_stop_loss_amount(user, amount: Decimal) -> tuple[str, dict]:
    target_amount = validate_stop_loss_amount(amount)
    futures_equity = get_user_futures_equity(user, fresh=True)
    now = timezone.now()
    with transaction.atomic():
        locked_user = type(user).objects.select_for_update().get(pk=user.pk)
        touch_pending_stop_loss(locked_user)
        new_amount, new_initialized, new_cooldown_until, message, changed = validate_and_compute_stop_loss_mutation(
            target_amount=target_amount,
            current_amount=locked_user.stop_loss_amount,
            initialized=bool(locked_user.stop_loss_initialized),
            cooldown_until=locked_user.stop_loss_raise_cooldown_until,
            futures_equity=futures_equity,
            now=now,
        )
        if changed or not locked_user.stop_loss_initialized:
            locked_user.stop_loss_amount = new_amount
            locked_user.stop_loss_initialized = new_initialized
            locked_user.stop_loss_raise_cooldown_until = new_cooldown_until
            locked_user.pending_stop_loss_amount = None
            locked_user.pending_stop_loss_from = None
            locked_user.pending_stop_loss_effective_at = None
            locked_user.save(
                update_fields=[
                    "stop_loss_amount",
                    "stop_loss_initialized",
                    "stop_loss_raise_cooldown_until",
                    "pending_stop_loss_amount",
                    "pending_stop_loss_from",
                    "pending_stop_loss_effective_at",
                    "updated_at",
                ]
            )
        user = locked_user
    return message, get_stop_loss_state(user, balance=futures_equity)


@transaction.atomic
def cancel_pending_stop_loss(user) -> dict:
    user = type(user).objects.select_for_update().get(pk=user.pk)
    user.pending_stop_loss_amount = None
    user.pending_stop_loss_from = None
    user.pending_stop_loss_effective_at = None
    user.save(
        update_fields=[
            "pending_stop_loss_amount",
            "pending_stop_loss_from",
            "pending_stop_loss_effective_at",
            "updated_at",
        ]
    )
    return get_stop_loss_state(user)
