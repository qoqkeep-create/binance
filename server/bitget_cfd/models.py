from decimal import Decimal

from django.conf import settings
from django.db import models


class BitgetCfdBinding(models.Model):
    """Isolated Bitget TradFi (CFD) API binding per user, independent from Binance."""

    ACCOUNT_MODE_CHOICES = (
        ("ecn", "ECN (XAUUSD)"),
        ("zero_fee", "Zero-Fee (XAUUSD.s)"),
        ("pro", "Pro (XAUUSD.pro)"),
    )

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bitget_cfd_binding",
    )
    alias = models.CharField(max_length=64, default="Bitget 黄金 TradFi")
    api_key_encrypted = models.TextField()
    secret_key_encrypted = models.TextField()
    passphrase_encrypted = models.TextField()
    api_key_masked = models.CharField(max_length=64)
    api_key_fingerprint = models.CharField(max_length=64, unique=True)
    symbol = models.CharField(max_length=32, default="XAUUSD")
    account_mode = models.CharField(max_length=16, choices=ACCOUNT_MODE_CHOICES, default="ecn")
    instrument_meta = models.JSONField(default=dict, blank=True)
    stop_loss_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("50.00"))
    stop_loss_initialized = models.BooleanField(default=False)
    stop_loss_raised_at = models.DateTimeField(null=True, blank=True)
    active_strategy_id = models.IntegerField(null=True, blank=True)
    status = models.SmallIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "bitget_cfd_binding"

    def __str__(self):
        return f"BitgetCfdBinding(user={self.user_id}, symbol={self.symbol})"


class BitgetCfdActionLog(models.Model):
    """Audit trail for all Bitget CFD order / position mutations."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bitget_cfd_logs",
    )
    action = models.CharField(max_length=32, db_index=True)
    symbol = models.CharField(max_length=32, default="XAUUSD")
    side = models.CharField(max_length=16, blank=True, default="")
    qty = models.CharField(max_length=32, blank=True, default="")
    request_payload = models.JSONField(default=dict, blank=True)
    response_payload = models.JSONField(default=dict, blank=True)
    ok = models.BooleanField(default=False)
    error_message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "bitget_cfd_action_log"
        ordering = ["-created_at", "-id"]


class BitgetGoldCandle(models.Model):
    """Persistent MySQL cache for Bitget TradFi Gold (XAUUSD) historical klines."""

    symbol = models.CharField(max_length=32)
    interval = models.CharField(max_length=8)
    side = models.CharField(max_length=8, default="buy")
    open_time = models.BigIntegerField()
    open_price = models.DecimalField(max_digits=16, decimal_places=4)
    high_price = models.DecimalField(max_digits=16, decimal_places=4)
    low_price = models.DecimalField(max_digits=16, decimal_places=4)
    close_price = models.DecimalField(max_digits=16, decimal_places=4)

    class Meta:
        db_table = "bitget_cfd_candle"
        constraints = [
            models.UniqueConstraint(
                fields=("symbol", "interval", "side", "open_time"),
                name="uniq_bitget_cfd_candle_key",
            )
        ]
        indexes = [
            models.Index(
                fields=("symbol", "interval", "side", "-open_time"),
                name="idx_bitget_cfd_candle_lookup",
            )
        ]


class BitgetCfdPositionPlan(models.Model):
    """Server-side take-profit & trailing-stop strategy state for a Bitget CFD position."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bitget_cfd_plans",
    )
    position_id = models.CharField(max_length=64, db_index=True)
    order_id = models.CharField(max_length=64, blank=True, default="")
    symbol = models.CharField(max_length=32, default="XAUUSD")
    side = models.CharField(max_length=16)  # buy / sell
    open_price = models.DecimalField(max_digits=16, decimal_places=4)
    initial_stop_price = models.DecimalField(max_digits=16, decimal_places=4)
    current_stop_price = models.DecimalField(max_digits=16, decimal_places=4, null=True, blank=True)
    manual_take_profit_price = models.DecimalField(max_digits=16, decimal_places=4, null=True, blank=True)
    initial_qty = models.DecimalField(max_digits=16, decimal_places=4)
    remaining_qty = models.DecimalField(max_digits=16, decimal_places=4)
    last_extreme_price = models.DecimalField(max_digits=16, decimal_places=4, null=True, blank=True)
    strategy_id = models.IntegerField(null=True, blank=True)
    strategy_name = models.CharField(max_length=100, blank=True, default="")
    strategy_config = models.JSONField(default=list, blank=True)
    strategy_status = models.SmallIntegerField(default=0)  # 0=off/manual, 1=running, 2=completed
    triggered_levels = models.JSONField(default=list, blank=True)
    is_open = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "bitget_cfd_position_plan"
        constraints = [
            models.UniqueConstraint(
                fields=("user", "position_id"),
                name="uniq_bitget_cfd_user_pos_plan",
            )
        ]


class BitgetCfdPendingOrderMeta(models.Model):
    """Strategy snapshot attached to a pending Bitget CFD limit order before it fills."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bitget_cfd_pending_metas",
    )
    order_id = models.CharField(max_length=64, db_index=True)
    symbol = models.CharField(max_length=32, default="XAUUSD")
    side = models.CharField(max_length=16)
    limit_price = models.DecimalField(max_digits=16, decimal_places=4)
    stop_loss_price = models.DecimalField(max_digits=16, decimal_places=4)
    qty = models.DecimalField(max_digits=16, decimal_places=4)
    strategy_id = models.IntegerField(null=True, blank=True)
    strategy_name = models.CharField(max_length=100, blank=True, default="")
    strategy_config = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "bitget_cfd_pending_order_meta"
