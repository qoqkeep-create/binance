from django.urls import path

from common.health import deep_health

# 信号模块最小路由：只暴露健康检查；行情采集与信号检测走管理命令，无 HTTP 接口。
urlpatterns = [
    path("v1/health", deep_health),
]
