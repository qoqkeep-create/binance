import pickle
import time
import unittest
from unittest.mock import patch

import signal_health


class _Pipeline:
    def __init__(self, values):
        self.values = values

    def get(self, key):
        return self

    def pttl(self, key):
        return self

    def execute(self):
        return self.values


class _Redis:
    def __init__(self, values):
        self.values = values

    def pipeline(self, transaction=False):
        self.transaction = transaction
        return _Pipeline(self.values)


class SignalHealthTests(unittest.TestCase):
    def test_reads_django_redis_integer_and_pickled_iso_heartbeat(self):
        now = int(time.time() * 1000)
        iso = "2026-12-05T00:00:00+00:00"
        with patch("signal_health.time.time", return_value=1796428800):
            now = 1796428800000
            values = [str(now).encode(), 30_000, pickle.dumps(iso), 59_000]
            self.assertTrue(signal_health.check_worker("market", client=_Redis(values), now_ms=now))
            self.assertTrue(signal_health.check_worker("worker", client=_Redis([str(now).encode(), 55_000]), now_ms=now))
            self.assertTrue(signal_health.check_worker("trading-scheduler", client=_Redis([pickle.dumps(iso), 55_000]), now_ms=now))

    def test_stale_or_expired_heartbeat_fails_closed(self):
        now = 1_000_000
        values = [str(now - 120_001).encode(), 30_000, pickle.dumps("1970-01-01T00:00:00+00:00"), 59_000]
        self.assertFalse(signal_health.check_worker("market", client=_Redis(values), now_ms=now))
        self.assertFalse(signal_health.check_worker("scheduler", client=_Redis([pickle.dumps("1970-01-01T00:00:00+00:00"), 0]), now_ms=now))

    def test_redis_errors_and_wrong_component_fail_fast(self):
        class Broken:
            def pipeline(self, **kwargs):
                raise TimeoutError()

        self.assertFalse(signal_health.check_worker("scheduler", client=Broken(), now_ms=1))
        with self.assertRaises(ValueError):
            signal_health.check_worker("trading", client=Broken())

    @patch("signal_health.http.client.HTTPConnection")
    def test_api_probe_uses_loopback_and_short_request(self, factory):
        response = factory.return_value.getresponse.return_value
        response.status = 200
        self.assertTrue(signal_health.check_api())
        factory.assert_called_once_with("127.0.0.1", 8787, timeout=0.5)
        factory.return_value.request.assert_called_once_with(
            "GET", "/v1/health/api", headers={"Host": "localhost"})

    @patch("signal_health.http.client.HTTPConnection")
    def test_api_probe_fails_closed_on_http_unready_or_timeout(self, factory):
        factory.return_value.getresponse.return_value.status = 503
        self.assertFalse(signal_health.check_api())
        factory.return_value.request.side_effect = TimeoutError()
        self.assertEqual(signal_health.main(["api"]), 1)
