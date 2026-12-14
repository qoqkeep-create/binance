import logging
import os
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from rest_framework.exceptions import PermissionDenied
from rest_framework.views import APIView

from common.request import request_data_mapping
from common.response import fail, ok
from web.models import WebSettings
from web.serializers import SettingsPatchSerializer
from signal_engine.constants import ACTIVE_SIGNAL_TYPES, SIGNAL_INTERVALS
from web.validation import SettingsValidationError, current_signal_configs, merge_settings


def _payload(row):
    settings = row.settings if isinstance(row.settings, dict) else {}
    configs = settings.get("signalConfigs")
    if isinstance(configs, dict):
        configs = current_signal_configs(configs)
        configs = {kind: {**rule, "intervals": list(SIGNAL_INTERVALS)}
                   if kind in ACTIVE_SIGNAL_TYPES and isinstance(rule, dict) else rule
                   for kind, rule in configs.items()}
        settings = {**settings, "signalConfigs": configs}
    return {
        "settings": settings,
        "version": row.version,
        "updatedAt": row.updated_at.isoformat() if row.updated_at else timezone.now().isoformat(),
    }


@method_decorator(never_cache, name="dispatch")
class WebSettingsView(APIView):
    """Read and atomically update preferences for the authenticated Web user."""

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        # A different tab can switch the shared refresh cookie while this tab
        # still has the previous user's draft. Never route by the supplied ID.
        expected = request.headers.get("X-Web-Settings-Owner")
        if expected is not None and expected != str(request.user.pk):
            raise PermissionDenied("登录账号已切换，请刷新页面。")

    def get(self, request):
        row, _ = WebSettings.objects.get_or_create(user=request.user)
        return ok(_payload(row))

    def patch(self, request):
        data = request_data_mapping(request)
        if data is None:
            return fail("请求参数必须是对象")
        serializer = SettingsPatchSerializer(data=data)
        if not serializer.is_valid():
            detail = serializer.errors
            message = next(iter(next(iter(detail.values()), ["请求参数错误"])), "请求参数错误")
            return fail(str(message))
        with transaction.atomic():
            row, _ = WebSettings.objects.select_for_update().get_or_create(user=request.user)
            if serializer.validated_data["baseVersion"] != row.version:
                return fail("设置已在其他页面更新。", code=409, status=409, data=_payload(row))
            try:
                row.settings = merge_settings(row.settings, serializer.validated_data["patch"])
            except SettingsValidationError as exc:
                return fail(str(exc))
            row.version += 1
            row.save(update_fields=["settings", "version", "updated_at"])
        return ok(_payload(row))


logger = logging.getLogger(__name__)
DEFAULT_PLAN_ENTRY_ECHOBELL_URL = "https://hook.echobell.one/t/xfmu23scaz09stmilef4"


class PlanEntryAlertView(APIView):
    """Forward trade-plan entry price arrival alerts to EchoBell."""

    def post(self, request):
        payload = request_data_mapping(request)
        if payload is None:
            return fail("请求参数必须是对象")
        symbol = str(payload.get("symbol") or "").strip().upper()
        if not symbol:
            return fail("symbol 不能为空")
        raw_entry = str(payload.get("entry_price") or "").strip()
        try:
            entry_val = Decimal(raw_entry)
        except (InvalidOperation, TypeError):
            entry_val = Decimal("0")
        if entry_val <= 0:
            return fail("entry_price 必须大于 0")

        direction = str(payload.get("direction") or "long").strip().lower()
        side_label = "做空" if direction == "short" else "做多"
        interval = str(payload.get("interval") or "").strip().upper() or "-"
        current_price = str(payload.get("current_price") or "").strip() or raw_entry
        stop_loss = str(payload.get("stop_loss") or "").strip() or "-"
        take_profit = str(payload.get("take_profit") or "").strip() or "-"
        display_symbol = f"{symbol[:-4]}/USDT" if symbol.endswith("USDT") else symbol

        channel_url = os.getenv("PLAN_ENTRY_ECHOBELL_URL", "").strip() or DEFAULT_PLAN_ENTRY_ECHOBELL_URL
        title = f"{display_symbol} 到达计划入场位 {raw_entry}"
        body = (
            f"方向：{side_label}｜周期：{interval}｜现价：{current_price}｜"
            f"入场：{raw_entry}｜止损：{stop_loss}｜止盈：{take_profit}"
        )
        try:
            from positions.profit_alerts import EchobellRejected, send_echobell

            send_echobell({"title": title, "body": body}, channel_url=channel_url)
        except EchobellRejected:
            logger.warning("plan entry echobell rejected user=%s symbol=%s", getattr(request.user, "id", None), symbol)
            return fail("EchoBell 通知被拒绝")
        except Exception as exc:  # noqa: BLE001
            logger.warning(
                "plan entry echobell failed user=%s symbol=%s err=%s",
                getattr(request.user, "id", None),
                symbol,
                type(exc).__name__,
            )
            return fail("EchoBell 通知发送失败")
        return ok({"sent": True, "symbol": symbol, "entry_price": raw_entry})
