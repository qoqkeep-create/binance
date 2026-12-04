"""行情与业务数据的保留窗口清理。

清理只针对可再生的历史/诊断/投递日志，绝不触碰交易订单、持仓、
资金账本与通知事件主表。scheduler 每日调用 purge_all()，也可用
manage.py purge_retention 手动执行首次清理。
"""

from datetime import timedelta

from django.conf import settings
from django.db import connection
from django.utils import timezone

from market_stream.core import candle_retention_cutoff
from market_stream.models import ChartLoadReport, MarketCandle

# 信号模块部署不包含 mobile 应用；按 INSTALLED_APPS 判断，
# 避免导入 mobile.models 时模型类定义抛 RuntimeError（非 ImportError）。
if "mobile" in settings.INSTALLED_APPS:
    from mobile.models import AccountInbox, AccountOutbox
else:
    AccountInbox = AccountOutbox = None

# 采集器按 service.RETENTION_DAYS 清理 1d/3d/1w 等周期。
CANDLE_RETENTION_DAYS = {
    "1m": 7,
    "3m": 30,
    "5m": 30,
    "15m": 90,
    "30m": 90,
    "1h": 180,
    "2h": 365,
    "4h": 365,
    "8h": 365,
    "12h": 365,
    "16h": 365,
}

# 信号模块（日本探测机）需要滚动保留 1 年数据供历史溯源筛查，
# 覆盖信号周期保留窗口为 365 天；首尔看盘不受影响。
if getattr(settings, "SIGNAL_MODULE_ONLY", False):
    CANDLE_RETENTION_DAYS = {**CANDLE_RETENTION_DAYS, "15m": 365, "1h": 365, "4h": 365}

# 已完成的历史任务由 market_stream.repair 每日清理（保留 1 天），此处不再重复。
CHART_REPORT_RETENTION_DAYS = 7

ACCOUNT_FLOW_RETENTION_DAYS = 90

CANDLE_BATCH_SIZE = 900


def purge_old_candles() -> int:
    """按周期窗口分批删除过期 K 线，返回删除行数。"""
    total = 0
    now = int(timezone.now().timestamp() * 1000)
    for interval, days in CANDLE_RETENTION_DAYS.items():
        cutoff = candle_retention_cutoff(now, interval, days)
        while True:
            qs = MarketCandle.objects.filter(interval=interval, open_time__lt=cutoff)
            batch = list(qs.values_list("id", flat=True)[:CANDLE_BATCH_SIZE])
            if not batch:
                break
            deleted, _ = MarketCandle.objects.filter(id__in=batch).delete()
            total += deleted
            if len(batch) < CANDLE_BATCH_SIZE:
                break
    return total


def purge_old_diagnostics() -> int:
    cutoff = timezone.now() - timedelta(days=CHART_REPORT_RETENTION_DAYS)
    deleted, _ = ChartLoadReport.objects.filter(received_at__lt=cutoff).delete()
    return deleted


def purge_old_account_flows() -> int:
    if AccountInbox is None:
        return 0
    cutoff = timezone.now() - timedelta(days=ACCOUNT_FLOW_RETENTION_DAYS)
    total = 0
    for model in (AccountOutbox, AccountInbox):
        total += model.objects.filter(created_at__lt=cutoff).count()
        model.objects.filter(created_at__lt=cutoff).delete()
    return total


def purge_old_auth_artifacts() -> int:
    """清理 JWT 黑名单与 Django session 中已过期的记录。"""
    from django.contrib.sessions.models import Session

    total = 0
    now = timezone.now()
    if "rest_framework_simplejwt" in settings.INSTALLED_APPS:
        from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken

        total += BlacklistedToken.objects.filter(token__expires_at__lt=now).count()
        BlacklistedToken.objects.filter(token__expires_at__lt=now).delete()
    total += Session.objects.filter(expire_date__lt=now).count()
    Session.objects.filter(expire_date__lt=now).delete()
    return total


def purge_measure_symbols() -> int:
    """删除衡量币（稳定币）的目录与存量行情/信号数据；不触碰交易订单、持仓与资金表。"""
    from django.apps import apps

    from market_stream.catalog import MEASURE_BASES, coin_symbol
    from market_stream.models import MarketHistoryTask, MarketSymbol, MarketWatchlist

    targets = [symbol for symbol in MarketSymbol.objects.values_list("symbol", flat=True)
               if coin_symbol(symbol) in MEASURE_BASES]
    if not targets:
        return 0
    excluded = set(targets)
    MarketCandle.objects.filter(symbol__in=targets).delete()
    MarketHistoryTask.objects.filter(symbol__in=targets).delete()
    if apps.is_installed("signal_engine"):
        from signal_engine.models import PatternScanState, PatternSignal

        PatternSignal.objects.filter(symbol__in=targets).delete()
        PatternScanState.objects.filter(symbol__in=targets).delete()
    for watchlist in MarketWatchlist.objects.all():
        kept = [symbol for symbol in watchlist.symbols if symbol not in excluded]
        if len(kept) != len(watchlist.symbols):
            watchlist.symbols = kept
            watchlist.save(update_fields=["symbols"])
    MarketSymbol.objects.filter(symbol__in=targets).delete()
    return len(targets)


def purge_all() -> dict:
    counts = {
        "candles": purge_old_candles(),
        "diagnostics": purge_old_diagnostics(),
        "account_flows": purge_old_account_flows(),
        "auth_artifacts": purge_old_auth_artifacts(),
        "measure_symbols": purge_measure_symbols(),
    }
    return counts
