"""Japan-only recognition records, deliberately independent of trading models."""

from django.db import models

from signal_engine.numeric_json import SignalJSONDecoder, SignalJSONEncoder


class PatternSignal(models.Model):
    symbol = models.CharField(max_length=32)
    interval = models.CharField(max_length=4)
    signal_type = models.CharField(max_length=64)
    rule_version = models.CharField(max_length=24)
    live_since = models.BigIntegerField(null=True)
    flip_open_time = models.BigIntegerField()
    trigger_open_time = models.BigIntegerField()
    trigger_time = models.BigIntegerField()
    payload = models.JSONField(encoder=SignalJSONEncoder, decoder=SignalJSONDecoder)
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
    live_since = models.BigIntegerField(null=True)
    observing_since = models.BigIntegerField(null=True)
    # Indicator snapshot immediately before the oldest live repairable bar.
    replay_state = models.JSONField(null=True, encoder=SignalJSONEncoder, decoder=SignalJSONDecoder)
    anchor_open_time = models.BigIntegerField(null=True)
    last_open_time = models.BigIntegerField(null=True)
    dirty_from = models.BigIntegerField(null=True)
    state = models.JSONField(default=dict, encoder=SignalJSONEncoder, decoder=SignalJSONDecoder)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(
            fields=["symbol", "interval", "signal_type", "rule_version"],
            name="pattern_scan_identity",
        )]


class PatternMonitoringStart(models.Model):
    """First activation of live-only recognition for each rule version."""
    signal_type = models.CharField(max_length=64)
    rule_version = models.CharField(max_length=24)
    started_at_ms = models.BigIntegerField()
    symbol_starts = models.JSONField(null=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["signal_type", "rule_version"], name="pattern_monitor_rule")]


class PatternHistoryRun(models.Model):
    """One archive of the business pool as it stood when this rule first started replay."""
    monitor = models.OneToOneField(PatternMonitoringStart, on_delete=models.PROTECT)
    window_from_ms = models.BigIntegerField()
    window_to_ms = models.BigIntegerField()
    total_series = models.PositiveIntegerField()
    completed_series = models.PositiveIntegerField(default=0)
    processed_bars = models.PositiveBigIntegerField(default=0)
    matched_signals = models.PositiveIntegerField(default=0)
    data_series = models.PositiveIntegerField(default=0)
    covered_from_ms = models.BigIntegerField(null=True)
    covered_to_ms = models.BigIntegerField(null=True)
    next_step_ms = models.BigIntegerField(default=0)


class PatternHistorySeries(models.Model):
    run = models.ForeignKey(PatternHistoryRun, on_delete=models.CASCADE)
    symbol = models.CharField(max_length=32)
    interval = models.CharField(max_length=4)
    done = models.BooleanField(default=False)
    pages = models.PositiveIntegerField(default=0)
    failures = models.PositiveSmallIntegerField(default=0)
    retry_after_ms = models.BigIntegerField(default=0)
    first_open_ms = models.BigIntegerField(null=True)
    last_open_ms = models.BigIntegerField(null=True)
    processed_bars = models.PositiveIntegerField(default=0)
    state = models.JSONField(default=dict, encoder=SignalJSONEncoder, decoder=SignalJSONDecoder)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["run", "symbol", "interval"], name="archive_series_identity")]
        indexes = [models.Index(fields=["run", "done", "pages", "id"], name="archive_series_queue")]


class PatternHistorySignal(models.Model):
    """Historical hits are never consumed by the live notification pipeline."""
    run = models.ForeignKey(PatternHistoryRun, on_delete=models.CASCADE)
    symbol = models.CharField(max_length=32)
    interval = models.CharField(max_length=4)
    direction = models.CharField(max_length=5)
    trigger_time = models.BigIntegerField()
    payload = models.JSONField(encoder=SignalJSONEncoder, decoder=SignalJSONDecoder)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["run", "symbol", "interval", "trigger_time"],
                                               name="archive_signal_identity")]
        indexes = [
            models.Index(fields=["run", "-trigger_time", "-id"], name="archive_hits_recent"),
            models.Index(fields=["run", "interval", "-trigger_time", "-id"], name="archive_hits_interval"),
        ]
