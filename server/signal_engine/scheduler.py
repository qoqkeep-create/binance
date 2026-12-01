"""行情+信号模式的独立调度器（信号模块专用）。

只注册行情辅助与信号任务，跳过全部交易任务。该模块与 trading.scheduler
保持独立：信号模块部署时不会打包 trading 应用，因此这里不依赖任何交易代码。
"""

import logging
from datetime import datetime, timedelta
from functools import wraps

from apscheduler.executors.pool import ThreadPoolExecutor
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from django.conf import settings
from django.db import close_old_connections

from common.errors import safe_error_summary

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
def _prewarm_major_histories_job():
    """预热置顶+成交量前20币种的历史热窗，使信号检测首次访问也命中本地缓存。"""
    try:
        from django.core.cache import cache
        from market_stream import repair
        from signal_engine.constants import SIGNAL_PINNED_SYMBOLS

        tickers = cache.get("market:tickers") or {}
        majors = sorted(tickers.values(), key=lambda row: row.get("quoteVolume24h", 0), reverse=True)[:20]
        symbols = list(dict.fromkeys([*SIGNAL_PINNED_SYMBOLS, *(row["symbol"] for row in majors)]))
        repair.prewarm_majors(symbols)
    except Exception as e:
        logger.error("定时预热主要币种历史失败: %s", safe_error_summary(e))


@_with_database_connections
def _purge_retention_job():
    """每日按保留窗口清理行情数据，控制数据库增长与 IO 压力。"""
    try:
        from market_stream.retention import purge_all

        counts = purge_all()
        logger.info("每日保留窗口清理完成: %s", counts)
    except Exception as e:
        logger.error("每日保留窗口清理失败: %s", safe_error_summary(e))


@_with_database_connections
def _run_signal_scan_job():
    try:
        from signal_engine.ema import scan_all

        scan_all()
    except Exception as e:
        logger.error("EMA 回踩扫描失败: %s", safe_error_summary(e))


@_with_database_connections
def _run_pattern_scan_job():
    try:
        from signal_engine.scan import run_pattern_scan

        run_pattern_scan()
    except Exception as e:
        logger.error("翻多回踩EMA144扫描失败: %s", safe_error_summary(e))


def start_scheduler():
    """启动信号模块调度器。"""
    global _scheduler

    if _scheduler is not None:
        return

    _scheduler = BackgroundScheduler(executors={"default": ThreadPoolExecutor(10)})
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
    if settings.MARKET_STREAM_ENABLED:
        _scheduler.add_job(
            _prewarm_major_histories_job,
            trigger=IntervalTrigger(seconds=60),
            id="prewarm_major_histories",
            name="主要币种历史预热",
            replace_existing=True,
            next_run_time=now + timedelta(seconds=20),
            jitter=5,
            max_instances=1,
            coalesce=True,
        )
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
    _scheduler.add_job(
        _run_signal_scan_job,
        trigger=IntervalTrigger(seconds=settings.SIGNAL_SCAN_INTERVAL_SECONDS),
        id="signal_scan",
        name="EMA 回踩扫描",
        replace_existing=True,
        next_run_time=now + timedelta(seconds=5),
        jitter=5,
        max_instances=1,
        coalesce=True,
    )
    _scheduler.add_job(
        _run_pattern_scan_job,
        trigger=IntervalTrigger(seconds=settings.SIGNAL_SCAN_INTERVAL_SECONDS),
        id="pattern_scan",
        name="翻多回踩EMA144扫描",
        replace_existing=True,
        next_run_time=now + timedelta(seconds=45),
        jitter=5,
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
