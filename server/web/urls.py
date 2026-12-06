from django.urls import path

from web.signal_monitor import signal_monitor_targets
from web.views import WebSettingsView

urlpatterns = [
    path("settings", WebSettingsView.as_view()),
    path("signal-monitor/targets", signal_monitor_targets),
]
