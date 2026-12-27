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
