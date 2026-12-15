from unittest.mock import patch

from django.test import TestCase, override_settings

from signal_engine import patterns
from signal_engine.constants import ENTRY_SIGNAL_RETENTION_MS, ENTRY_SIGNAL_TYPES
from signal_engine.models import PatternHistoryRun, PatternHistorySignal, PatternMonitoringStart, PatternSignal
from signal_engine.retention import purge_expired_entry_signals


@override_settings(SIGNAL_MODULE_ONLY=True, ROOT_URLCONF="riskon.urls_signal")
class EntrySignalRetentionTests(TestCase):
    def test_cleanup_prunes_only_entry_hits_before_cutoff(self):
        now = 1_800_000_000_000
        cutoff = now - ENTRY_SIGNAL_RETENTION_MS
        for signal_type in (*ENTRY_SIGNAL_TYPES, "other"):
            monitor = PatternMonitoringStart.objects.create(signal_type=signal_type, rule_version="99", started_at_ms=now)
            run = PatternHistoryRun.objects.create(monitor=monitor, window_from_ms=cutoff - 100,
                                                  window_to_ms=now, total_series=1)
            for stamp in (cutoff - 1, cutoff):
                PatternSignal.objects.create(symbol="BTCUSDT", interval="1h", signal_type=signal_type,
                    rule_version="99", flip_open_time=0, trigger_open_time=stamp, trigger_time=stamp, payload={})
                PatternHistorySignal.objects.create(run=run, symbol="BTCUSDT", interval="1h",
                    direction="long", trigger_time=stamp, payload={})

        with patch("signal_engine.retention.time.sleep"):
            self.assertEqual(purge_expired_entry_signals(now_ms=now, batch_size=1), {"archive": len(ENTRY_SIGNAL_TYPES), "live": len(ENTRY_SIGNAL_TYPES)})
            self.assertEqual(purge_expired_entry_signals(now_ms=now, batch_size=1), {"archive": 0, "live": 0})

        self.assertEqual(list(PatternSignal.objects.filter(trigger_time__lt=cutoff).values_list("signal_type", flat=True)),
                         ["other"])
        self.assertEqual(PatternHistorySignal.objects.filter(trigger_time__lt=cutoff).count(), 1)
        self.assertEqual(PatternHistoryRun.objects.count(), len(ENTRY_SIGNAL_TYPES) + 1)
        self.assertEqual(PatternMonitoringStart.objects.count(), len(ENTRY_SIGNAL_TYPES) + 1)

    def test_archive_hides_expired_hits_before_cleanup_and_reports_retained_count(self):
        now = 1_800_000_000_000
        cutoff = now - ENTRY_SIGNAL_RETENTION_MS
        signal_type, version, _ = patterns.rule_for_interval("1h")
        monitor = PatternMonitoringStart.objects.create(signal_type=signal_type, rule_version=version, started_at_ms=now)
        run = PatternHistoryRun.objects.create(monitor=monitor, window_from_ms=cutoff - 10, window_to_ms=now,
                                               total_series=1, completed_series=1, matched_signals=2)
        for stamp in (cutoff - 1, cutoff):
            PatternHistorySignal.objects.create(run=run, symbol="BTCUSDT", interval="1h",
                                                  direction="long", trigger_time=stamp, payload={"trigger_time": stamp})
        with patch("signal_engine.archive.time.time", return_value=now / 1000):
            r = self.client.get("/v1/signal/archive", {"interval": "1h"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["data"]["items"], [{"trigger_time": cutoff}])
        self.assertEqual(r.json()["data"]["progress"]["matched_signals"], 1)
        self.assertEqual(PatternHistorySignal.objects.count(), 2)
