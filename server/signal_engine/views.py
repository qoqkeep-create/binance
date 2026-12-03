"""信号模块 HTTP 接口（日本部署，精简模式无 DRF，用原生 JsonResponse）。

列表接口公开；配置写入校验 X-Signal-Key，该头由首尔 nginx 反代时注入。
"""

import json
import unicodedata

from django.core.cache import cache
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET

from signal_engine import ema


def _json_ok(data, message="成功"):
    return JsonResponse({"code": 200, "message": message, "data": data})


def _json_fail(message, code=400, status=400):
    return JsonResponse({"code": code, "message": message, "data": None}, status=status)


@require_GET
def signal_list(request):
    interval = request.GET.get("interval", "1h")
    if interval not in ema.INTERVALS:
        return _json_fail("周期参数不正确，可选：15m/1h/4h/1d")
    scope = ema.load_config()["scope"]
    signals = cache.get(f"{ema.LIST_CACHE_KEY}:{interval}")
    items = ema.recent_signals(signals or [])
    allowed = ema._scope_symbols(scope)
    if allowed is not None:
        items = [hit for hit in items if hit["symbol"] in allowed]
    if settings.SIGNAL_MODULE_ONLY:
        from signal_engine import ema144_touch, macd_reversal, patterns

        # Older snapshots can contain both rules during a rolling deployment.
        items = [hit for hit in items if hit.get("signal_type") not in {
            patterns.SIGNAL_TYPE, macd_reversal.SIGNAL_TYPE, ema144_touch.SIGNAL_TYPE,
        }]
        items.extend(patterns.recent_records(interval, scope))
        items.extend(macd_reversal.recent_records(interval, scope))
        items.extend(ema144_touch.recent_records(interval, scope))
        items.sort(key=lambda hit: hit["trigger_time"], reverse=True)
    return _json_ok({"interval": interval, "items": items, "emaPending": signals is None})


@require_GET
def signal_history(request):
    """信号验证：单币种单周期历史溯源，返回过去 1 年全部匹配信号。"""
    symbol = (request.GET.get("symbol") or "").strip().upper()
    interval = request.GET.get("interval", "1h")
    if (not symbol or len(symbol) > 32 or not symbol.endswith("USDT")
            or any(not (char.isalnum() or unicodedata.category(char).startswith("L")) for char in symbol)):
        return _json_fail("币种参数不正确，需为 USDT 合约（如 BTCUSDT）")
    if interval not in ema.INTERVALS:
        return _json_fail("周期参数不正确，可选：15m/1h/4h/1d")
    items = ema.history_scan(symbol, interval)
    if settings.SIGNAL_MODULE_ONLY:
        from signal_engine import ema144_touch
        from signal_engine import macd_reversal
        from signal_engine.patterns import history_scan
        items.extend(history_scan(symbol, interval))
        items.extend(macd_reversal.history_scan(symbol, interval))
        items.extend(ema144_touch.history_scan(symbol, interval))
        items.sort(key=lambda item: item["trigger_time"], reverse=True)
    return _json_ok({"symbol": symbol, "interval": interval, "window_days": ema.HISTORY_DAYS, "items": items})


@csrf_exempt
def signal_config(request):
    if request.method == "GET":
        return _json_ok(ema.load_config())
    if request.method != "PUT":
        return _json_fail("不支持的方法", code=405, status=405)
    expected = getattr(settings, "SIGNAL_API_KEY", "")
    provided = request.headers.get("X-Signal-Key", "")
    if not expected or provided != expected:
        return _json_fail("配置写入未授权", code=403, status=403)
    try:
        body = json.loads(request.body or b"{}")
        scope = body.get("scope")
    except (ValueError, AttributeError):
        return _json_fail("请求体必须是 JSON")
    if not isinstance(scope, str) or scope not in ema.SCOPES:
        return _json_fail(f"扫描范围必须是 {ema.SCOPES} 之一")
    config = ema.save_config(scope)
    return _json_ok(config, message="扫描范围已更新")
