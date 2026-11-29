from django.core.management.base import BaseCommand

from market_stream.retention import purge_all


class Command(BaseCommand):
    help = "按保留窗口清理行情与业务日志数据（K线/诊断/投递记录/认证残留）"

    def handle(self, *args, **options):
        counts = purge_all()
        self.stdout.write("purge_retention 完成: " + ", ".join(f"{k}={v}" for k, v in counts.items()))
