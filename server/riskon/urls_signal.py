from django.conf import settings
from django.urls import path

from common.health import api_health, deep_health
from signal_engine.views import signal_archive, signal_config, signal_history, signal_list, signal_notification_candidates

# 信号模块最小路由：健康检查 + 信号列表/历史溯源/扫描配置；行情采集与信号检测走管理命令。
urlpatterns = [
    path("v1/health", deep_health),
    path("v1/health/api", api_health),
    path("v1/signal/list", signal_list),
    path("v1/signal/notifications", signal_notification_candidates),
    path("v1/signal/history", signal_history),
    path("v1/signal/archive", signal_archive),
    path("v1/signal/config", signal_config),
]

if settings.MARKET_PROVIDER == "bitget":
    from signal_engine.views import bitget_universe
    urlpatterns.append(path("v1/signal/universe", bitget_universe))
