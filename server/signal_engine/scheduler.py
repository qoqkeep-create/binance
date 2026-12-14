"""行情+信号模式的独立调度器（信号模块专用）。

只注册行情辅助与信号任务，跳过全部交易任务。该模块与 trading.scheduler
保持独立：信号模块部署时不会打包 trading 应用，因此这里不依赖任何交易代码。
"""

import logging
import time
from datetime import datetime, timedelta
from functools import wraps

from apscheduler.executors.pool import ThreadPoolExecutor
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from django.conf import settings
from django.db import close_old_connections

from common.errors import safe_error_summary
from signal_engine.constants import ACTIVE_SIGNAL_TYPES

logger = logging.getLogger(__name__)

_scheduler = None


def _with_database_connections(job):
    """Give reused scheduler threads the connection cleanup HTTP requests get."""
    @wraps(job)
    def run(*args, **kwargs):
        close_old_connections()
        try:
            return job(*args, **kwargs)
        finally:
            close_old_connections()
    return run


def _scheduler_heartbeat_job():
    """Refresh the scheduler readiness lease without touching business data."""
    try:
        from common.health import touch_scheduler_heartbeat

        touch_scheduler_heartbeat()
    except Exception as e:
        logger.error("定时任务调度器心跳失败: %s", safe_error_summary(e))


@_with_database_connections
def _purge_retention_job():
    """每日按保留窗口清理业务日志与认证记录。"""
    try:
        from market_stream.retention import purge_business_logs

        counts = purge_business_logs()
        logger.info("每日保留窗口清理完成: %s", counts)
    except Exception as e:
        logger.error("每日保留窗口清理失败: %s", safe_error_summary(e))


@_with_database_connections
def _purge_entry_signals_job():
    from signal_engine.retention import purge_expired_entry_signals

    counts = purge_expired_entry_signals()
    if any(counts.values()):
        logger.info("入场信号保留窗口清理完成 %s", counts)


class SignalJobs:
    def __init__(self):
        from signal_engine.scan import LiveRuleGroup
        self.live = LiveRuleGroup()
        self.history_rule = 0
        self.history_due = 0
        self.history_idle = 1

    @_with_database_connections
    def step(self):
        # Run these in priority order on one thread; historical work is a single
        # bounded page, so a new live batch gets the next turn. Heartbeat and
        # retention have their own executor capacity.
        if self.live.step() or self.live.redis_down:
            return
        clock = time.monotonic()
        phase = time.time() % 900
        if clock < self.history_due or phase < 90 or phase >= 890:
            return
        from signal_engine.history_jobs import run_history_step
        for page in range(8):
            started = time.monotonic()
            for _ in ACTIVE_SIGNAL_TYPES:
                kind = ACTIVE_SIGNAL_TYPES[self.history_rule]
                self.history_rule = (self.history_rule + 1) % len(ACTIVE_SIGNAL_TYPES)
                if run_history_step(signal_type=kind):
                    break
            else:
                self.history_idle = min(60, 2 * self.history_idle)
                self.history_due = started + self.history_idle
                return
            self.history_idle = 1
            elapsed = time.monotonic() - started
            self.history_due = clock if elapsed <= 0.2 else time.monotonic() + max(1, 4 * elapsed)
            # Reserve most of each second for the collector, API and live work.
            # One slow page yields immediately; idle fast pages may share 200ms.
            if page == 7 or time.monotonic() + max(0, 0.025 - elapsed) >= clock + 0.2:
                return
            if elapsed < 0.025:
                time.sleep(0.025 - elapsed)
            phase = time.time() % 900
            if phase < 90 or phase >= 890 or self.live.step():
                return


def start_scheduler():
    """启动信号模块调度器。"""
    global _scheduler

    if _scheduler is not None:
        return

    from signal_engine.patterns import start_monitoring
    for kind in ACTIVE_SIGNAL_TYPES:
        start_monitoring(signal_type=kind)
    logging.getLogger("apscheduler.executors.signals").setLevel(logging.WARNING)
    _scheduler = BackgroundScheduler(executors={"default": ThreadPoolExecutor(2), "signals": ThreadPoolExecutor(1)})
    now = datetime.now()

    _scheduler.add_job(
        _scheduler_heartbeat_job,
        trigger=IntervalTrigger(seconds=15),
        id="scheduler_heartbeat",
        name="调度器健康心跳",
        replace_existing=True,
        next_run_time=now + timedelta(seconds=15),
        max_instances=1,
        coalesce=True,
    )
    _scheduler.add_job(
        _purge_entry_signals_job, trigger=IntervalTrigger(hours=1),
        id="purge_entry_signals", next_run_time=now + timedelta(minutes=2),
        max_instances=1, coalesce=True,
    )
    if not settings.SHARED_SIGNAL_ENGINE:
        _scheduler.add_job(
            _purge_retention_job,
            trigger=CronTrigger(hour=3, minute=30, timezone="Asia/Shanghai"),
            id="purge_retention",
            name="数据库保留窗口清理",
            replace_existing=True,
            next_run_time=now + timedelta(minutes=2),
            jitter=120,
            max_instances=1,
            coalesce=True,
        )
    if settings.SIGNAL_MONITOR_SOURCE_URL:
        from signal_engine.monitor_targets import POLL_SECONDS, sync_targets
        _scheduler.add_job(sync_targets, trigger=IntervalTrigger(seconds=POLL_SECONDS),
                           id="signal_monitor_targets", next_run_time=now, max_instances=1, coalesce=True)
    _scheduler.add_job(
        SignalJobs().step,
        trigger=IntervalTrigger(seconds=1),
        executor="signals",
        id="signal_events",
        name="形态信号扫描",
        replace_existing=True,
        next_run_time=now,
        max_instances=1,
        coalesce=True,
    )
    _scheduler.start()
    logger.info("信号模块调度器启动（行情辅助 + 信号检测）")


def stop_scheduler():
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None
