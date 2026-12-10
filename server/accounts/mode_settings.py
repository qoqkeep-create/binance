"""Lead portfolio risk settings never overwrite ordinary account settings."""
from decimal import Decimal, ROUND_DOWN
from typing import Optional

from django.db import transaction
from django.utils import timezone

from accounts.models import LeadTradingSettings
from accounts.services import (
    build_stop_loss_state,
    validate_and_compute_stop_loss_mutation,
    validate_stop_loss_amount,
)
from api_bindings.services import get_user_binance_credentials
from common.binance import BinanceApiError, BinanceFuturesClient, get_usdt_equity_snapshot
from common.trading_mode import TradingMode


def lead_stop_loss_amount(user):
    amount = LeadTradingSettings.objects.filter(user=user).values_list("stop_loss_amount", flat=True).first()
    return amount if amount is not None else Decimal("0")


def lead_balance(user, *, fresh=False):
    credentials = get_user_binance_credentials(user, trading_mode=TradingMode.LEAD)
    if credentials is None:
        raise BinanceApiError("请先绑定带单组合 API")
    return get_usdt_equity_snapshot(BinanceFuturesClient(credentials), fresh=fresh)


def lead_futures_equity(user, *, fresh: bool = False) -> Decimal:
    _available, total = lead_balance(user, fresh=fresh)
    equity = Decimal(str(total or "0"))
    if not equity.is_finite() or equity < 0:
        raise BinanceApiError("未读取到有效带单合约总权益，暂时无法设置止损金额")
    return equity.quantize(Decimal("0.01"), rounding=ROUND_DOWN)


def lead_stop_loss_state(user, *, balance: Optional[Decimal] = None, fresh: bool = False):
    row = LeadTradingSettings.objects.filter(user=user).first()
    amount = row.stop_loss_amount if row is not None else Decimal("0")
    initialized = bool(row.stop_loss_initialized) if row is not None else False
    cooldown_until = row.stop_loss_raise_cooldown_until if row is not None else None
    equity_reader = (lambda: balance) if balance is not None else (lambda: lead_futures_equity(user, fresh=fresh))
    return build_stop_loss_state(
        current_amount=amount,
        initialized=initialized,
        cooldown_until=cooldown_until,
        equity_reader=equity_reader,
    )


def update_lead_stop_loss_amount(user, amount: Decimal) -> tuple[str, dict]:
    target_amount = validate_stop_loss_amount(amount)
    futures_equity = lead_futures_equity(user, fresh=True)
    now = timezone.now()
    with transaction.atomic():
        LeadTradingSettings.objects.get_or_create(user=user, defaults={"stop_loss_amount": Decimal("0")})
        row = LeadTradingSettings.objects.select_for_update().get(user=user)
        new_amount, new_initialized, new_cooldown_until, message, changed = validate_and_compute_stop_loss_mutation(
            target_amount=target_amount,
            current_amount=row.stop_loss_amount,
            initialized=bool(row.stop_loss_initialized),
            cooldown_until=row.stop_loss_raise_cooldown_until,
            futures_equity=futures_equity,
            now=now,
        )
        if changed or not row.stop_loss_initialized:
            row.stop_loss_amount = new_amount
            row.stop_loss_initialized = new_initialized
            row.stop_loss_raise_cooldown_until = new_cooldown_until
            row.save(
                update_fields=[
                    "stop_loss_amount",
                    "stop_loss_initialized",
                    "stop_loss_raise_cooldown_until",
                ]
            )
    return message, lead_stop_loss_state(user, balance=futures_equity)


def lead_account_info(user, *, fresh=False):
    balance, total = "--", "--"
    try:
        balance, total = lead_balance(user, fresh=fresh)
    except BinanceApiError:
        pass
    return {"balance": balance, "total_balance": total, "spot_balance": "--", "funding_balance": "--",
            "today_pnl": "--", "stop_loss_amount": format(lead_stop_loss_amount(user), "f"),
            "trading_mode": "lead"}
