"""Japan-only recognition records, deliberately independent of trading models."""

from django.db import models


class PatternSignal(models.Model):
    symbol = models.CharField(max_length=32)
    interval = models.CharField(max_length=4)
    signal_type = models.CharField(max_length=64)
    rule_version = models.CharField(max_length=24)
    flip_open_time = models.BigIntegerField()
    trigger_open_time = models.BigIntegerField()
    trigger_time = models.BigIntegerField()
    payload = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(
            fields=["symbol", "interval", "signal_type", "rule_version", "flip_open_time", "trigger_open_time"],
            name="pattern_signal_flip_bar",
        )]
        indexes = [models.Index(fields=["interval", "-trigger_time"], name="pattern_signal_recent")]


class PatternScanState(models.Model):
    symbol = models.CharField(max_length=32)
    interval = models.CharField(max_length=4)
    signal_type = models.CharField(max_length=64)
    rule_version = models.CharField(max_length=24)
    # Once seeded, replay never moves its origin with the wall clock or retention.
    anchor_open_time = models.BigIntegerField(null=True)
    last_open_time = models.BigIntegerField(null=True)
    dirty_from = models.BigIntegerField(null=True)
    state = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(
            fields=["symbol", "interval", "signal_type", "rule_version"],
            name="pattern_scan_identity",
        )]
