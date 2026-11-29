"""信号历史溯源数据回填：为全部币种的信号周期排队历史补全任务。

信号模块（日本探测机）滚动保留 1 年数据。本命令把全市场币种 × 信号周期
（15m/1h/4h/1d）的 maintenance 修复任务写入 MarketHistoryTask 队列，
由 market 容器的 repair 循环按预算逐页补齐到 365 天窗口。幂等：任务键
去重，已补齐的历史不重复拉取。首次执行后随数据积累自动维持。
"""

import logging

from django.conf import settings
from django.core.management.base import BaseCommand

from market_stream import repair, service
from signal_engine import ema

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "为信号历史溯源回填全部币种信号周期的 1 年历史（排队给 market repair 消费）"

    def handle(self, *args, **options):
        if not getattr(settings, "SIGNAL_MODULE_ONLY", False):
            self.stdout.write(self.style.WARNING("非信号模式，跳过回填（本命令仅用于日本信号模块）"))
            return
        symbols = sorted(service.symbols(cached_only=True))
        if not symbols:
            symbols = sorted(service.symbols())
        queued = 0
        for symbol in symbols:
            for interval in ema.INTERVALS:
                repair.schedule(symbol, interval, kind="maintenance", priority=8)
                queued += 1
        self.stdout.write(self.style.SUCCESS(
            f"已排队 {queued} 个回填任务（{len(symbols)} 币 × {len(ema.INTERVALS)} 周期），market 容器将按预算补齐 1 年历史"
        ))
