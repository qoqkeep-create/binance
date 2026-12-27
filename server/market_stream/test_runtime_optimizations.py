"""Regression tests for runtime CPU/DB/Redis optimizations."""
from datetime import timedelta
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone

from api_bindings.models import ApiBinding
from market_stream import retention, service
from market_stream.models import MarketCandle
from mobile import worker_wake
from trading import scheduler


def _make_1m_candle(symbol: str, open_time: int) -> MarketCandle:
    return MarketCandle(
        symbol=symbol,
        interval="1m",
        open_time=open_time,
        close_time=open_time + 59_999,
        open_price=Decimal("100"),
        high_price=Decimal("101"),
        low_price=Decimal("99"),
        close_price=Decimal("100.5"),
        volume=Decimal("10"),
        quote_volume=Decimal("1000"),
    )


class MinuteGapFastPathTests(TestCase):
    def test_contiguous_1m_window_exits_via_aggregate_fast_path(self):
        base = 1_760_000_040_000  # exact 1m boundary
        now = base + 5 * 60_000 + 12_000  # 5 closed minutes: base .. base + 4m
        MarketCandle.objects.bulk_create([_make_1m_candle("BTCUSDT", base + i * 60_000) for i in range(5)])
        with patch("market_stream.service._fetch_minutes") as fetch:
            with self.assertNumQueries(1):
                repaired = service.repair_recent_minute_gaps("BTCUSDT", now=now)
        self.assertEqual(repaired, 0)
        fetch.assert_not_called()

    def test_interior_1m_gap_triggers_repair(self):
        base = 1_760_000_040_000
        now = base + 5 * 60_000 + 12_000
        # Missing minute index 2
        MarketCandle.objects.bulk_create([_make_1m_candle("BTCUSDT", base + i * 60_000) for i in (0, 1, 3, 4)])
        with patch("market_stream.service._fetch_minutes", return_value=[{"openTime": base + 2 * 60_000}]) as fetch, \
             patch("market_stream.service.reaggregate_parent_buckets") as reagg:
            repaired = service.repair_recent_minute_gaps("BTCUSDT", now=now)
        self.assertEqual(repaired, 1)
        fetch.assert_called_once_with("BTCUSDT", base + 2 * 60_000, base + 3 * 60_000 - 1, now)
        reagg.assert_called_once()

    def test_tail_1m_gap_triggers_repair(self):
        base = 1_760_000_040_000
        now = base + 5 * 60_000 + 12_000
        # Missing tail minute index 4
        MarketCandle.objects.bulk_create([_make_1m_candle("BTCUSDT", base + i * 60_000) for i in (0, 1, 2, 3)])
        with patch("market_stream.service._fetch_minutes", return_value=[{"openTime": base + 4 * 60_000}]) as fetch, \
             patch("market_stream.service.reaggregate_parent_buckets") as reagg:
            repaired = service.repair_recent_minute_gaps("BTCUSDT", now=now)
        self.assertEqual(repaired, 1)
        fetch.assert_called_once_with("BTCUSDT", base + 4 * 60_000, base + 5 * 60_000 - 1, now)
        reagg.assert_called_once()


class RetentionAuthCleanupTests(TestCase):
    def test_purge_old_auth_artifacts_cleans_expired_outstanding_tokens(self):
        from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

        User = get_user_model()
        user = User.objects.create_user(email="opt_token_user@example.com", password="secret")
        now = timezone.now()
        OutstandingToken.objects.create(
            user=user,
            jti="expired-jti-1",
            token="tok-expired",
            created_at=now - timedelta(days=30),
            expires_at=now - timedelta(days=1),
        )
        OutstandingToken.objects.create(
            user=user,
            jti="active-jti-1",
            token="tok-active",
            created_at=now,
            expires_at=now + timedelta(days=7),
        )
        deleted = retention.purge_old_auth_artifacts()
        self.assertGreaterEqual(deleted, 1)
        self.assertFalse(OutstandingToken.objects.filter(jti="expired-jti-1").exists())
        self.assertTrue(OutstandingToken.objects.filter(jti="active-jti-1").exists())


class SchedulerShortCircuitTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_empty_lead_mode_short_circuits_without_running_engine(self):
        with patch("trading.services.run_strategy_engine") as run_engine, \
             patch("trading.services.sync_all_pending_limit_orders") as sync_limits:
            scheduler._run_strategy_engine_job(trading_mode="lead")
            scheduler._sync_limit_orders_job(trading_mode="lead")
        run_engine.assert_not_called()
        sync_limits.assert_not_called()

    def test_active_binding_runs_scheduler_job(self):
        User = get_user_model()
        user = User.objects.create_user(email="opt_sched_user@example.com", password="secret")
        ApiBinding.objects.create(
            user=user,
            trading_mode="ordinary",
            api_key="k",
            secret_key="s",
            passphrase="",
            alias="main",
            status=1,
        )
        cache.clear()
        with patch("trading.services.run_strategy_engine") as run_engine:
            scheduler._run_strategy_engine_job(trading_mode="ordinary")
        run_engine.assert_called_once_with(trading_mode="ordinary")


class WorkerWakeTests(TestCase):
    @override_settings(USE_REDIS_CACHE=True, MARKET_REDIS_URL="redis://127.0.0.1:6379/0")
    def test_notify_and_wait_use_redis_list_signal(self):
        mock_client = MagicMock()
        mock_pipe = MagicMock()
        mock_client.pipeline.return_value = mock_pipe
        with patch("market_stream.bus.connection", return_value=mock_client):
            worker_wake._push_wake()
        mock_pipe.lpush.assert_called_once_with(worker_wake.WAKE_KEY, "1")
        mock_pipe.execute.assert_called_once()

        mock_blpop_client = MagicMock()
        mock_blpop_client.blpop.return_value = (b"k", b"1")
        with patch("redis.Redis.from_url", return_value=mock_blpop_client):
            woken = worker_wake.wait_for_work(timeout=2.5)
        self.assertTrue(woken)
        mock_blpop_client.blpop.assert_called_once_with(worker_wake.WAKE_KEY, timeout=2.5)
        mock_blpop_client.close.assert_called_once()


class RepairMaintenanceBackoffTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_healthy_maintenance_delay_scales_with_interval_close(self):
        from market_stream import repair
        from market_stream.core import INTERVAL_MS

        # 1m always keeps 60s cadence
        self.assertEqual(repair._healthy_maintenance_delay(60_000, 60_000, INTERVAL_MS["1m"]), 60)
        # 1h right after open waits full 3600s cap
        self.assertEqual(repair._healthy_maintenance_delay(3_600_000, 3_600_000, INTERVAL_MS["1h"]), 3600)
        # 1h 90s before close waits 90 + 20 = 110s (past next close)
        self.assertEqual(repair._healthy_maintenance_delay(3_600_000 + 3_510_000, 3_600_000, INTERVAL_MS["1h"]), 110)
        # 1d/1w capped at 3600s
        self.assertEqual(repair._healthy_maintenance_delay(0, 0, INTERVAL_MS["1d"]), 3600)
        self.assertEqual(repair._healthy_maintenance_delay(0, 0, INTERVAL_MS["1w"]), 3600)

    def test_first_gap_aggregate_fast_path_for_large_contiguous_span(self):
        from market_stream import repair

        width = 60_000
        base = 1_760_000_040_000
        MarketCandle.objects.bulk_create([_make_1m_candle("BTCUSDT", base + i * width) for i in range(250)])
        times = MarketCandle.objects.filter(symbol="BTCUSDT", interval="1m").order_by("open_time").values_list("open_time", flat=True)
        with self.assertNumQueries(1):
            gap = repair._first_gap(times, base, base + 249 * width, width, "test:span:deep")
        self.assertIsNone(gap)
