from django.conf import settings
from django.db import models


class WebSettings(models.Model):
    """Versioned per-user preferences used by the Web terminal.

    Trading state remains owned by the existing trading and market_stream apps;
    this model only replaces the source Flask service's UI preference store.
    """

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="web_settings")
    settings = models.JSONField(default=dict)
    version = models.PositiveBigIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "web_settings"

    def __str__(self):
        return f"web settings for {self.user_id}"


class ExternalSignalEvent(models.Model):
    """Persisted external webhook signal with independent Echobell delivery tracking."""

    source = models.CharField(max_length=64, default="external", db_index=True)
    event_id = models.CharField(max_length=128, blank=True, default="", db_index=True)
    symbol = models.CharField(max_length=64, blank=True, default="", db_index=True)
    direction = models.CharField(max_length=32, blank=True, default="")
    interval = models.CharField(max_length=32, blank=True, default="")
    price = models.CharField(max_length=64, blank=True, default="")
    title = models.CharField(max_length=200, blank=True, default="")
    summary = models.TextField(blank=True, default="")
    raw_body = models.TextField(blank=True, default="")
    raw_payload = models.JSONField(default=dict)
    remote_ip = models.CharField(max_length=64, blank=True, default="")
    delivery_status = models.CharField(max_length=16, default="pending", db_index=True)
    delivery_error = models.CharField(max_length=255, blank=True, default="")
    delivered_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "web_external_signal_event"
        ordering = ["-id"]

    def __str__(self):
        return f"external signal #{self.pk} ({self.symbol or self.source})"
