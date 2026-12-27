from django.urls import path

from bitget_cfd import views

urlpatterns = [
    path("market/ticker", views.market_ticker),
    path("market/klines", views.market_klines),
    path("binding", views.binding_view),
    path("binding/refresh", views.binding_refresh_view),
    path("settings/stop-loss", views.stop_loss_setting_view),
    path("strategies", views.strategies_list_view),
    path("strategies/set-active", views.strategies_set_active_view),
    path("position/strategy/cancel", views.position_strategy_cancel_view),
    path("position/strategy/rebind", views.position_strategy_rebind_view),
    path("account/summary", views.account_summary_view),
    path("trade/preview", views.trade_preview_view),
    path("trade/open", views.trade_open_view),
    path("trade/modify", views.trade_modify_view),
    path("trade/break-even", views.trade_breakeven_view),
    path("trade/close", views.trade_close_view),
    path("trade/close-all", views.trade_close_all_view),
    path("trade/cancel", views.trade_cancel_view),
    path("trade/cancel-all", views.trade_cancel_all_view),
    path("trade/history", views.trade_history_view),
]
