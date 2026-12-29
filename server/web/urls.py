from django.urls import path

from users.views import PasswordResetWithCodeView
from web.auth import WebLoginView, WebLogoutView, WebRefreshView, WebRegisterView
from web.signal_monitor import signal_monitor_targets
from web.views import EchobellTestView, PlanEntryAlertView, WebSettingsView, WebSocketTicketView

urlpatterns = [
    path("auth/login", WebLoginView.as_view()),
    path("auth/register", WebRegisterView.as_view()),
    path("auth/password-reset/code", PasswordResetWithCodeView.as_view()),
    path("auth/<str:owner>/refresh", WebRefreshView.as_view()),
    path("auth/<str:owner>/logout", WebLogoutView.as_view()),
    path("settings", WebSettingsView.as_view()),
    path("ws-ticket", WebSocketTicketView.as_view()),
    path("plan-entry-alert", PlanEntryAlertView.as_view()),
    path("signal-notifications/echobell-test", EchobellTestView.as_view()),
    path("signal-monitor/targets", signal_monitor_targets),
]
