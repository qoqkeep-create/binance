from django.urls import path

from web.signal_monitor import signal_monitor_targets
from web.views import PlanEntryAlertView, WebSettingsView

urlpatterns = [
    path("settings", WebSettingsView.as_view()),
    path("plan-entry-alert", PlanEntryAlertView.as_view()),
    path("signal-monitor/targets", signal_monitor_targets),
]
