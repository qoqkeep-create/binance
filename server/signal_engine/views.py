"""信号模块 HTTP 接口（独立进程，精简模式无 DRF，用原生 JsonResponse）。

列表接口公开；配置写入校验 X-Signal-Key，通过受信调用方提供。
"""

import json
import time
import unicodedata

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET

from market_stream.core import MAX_EXCLUDED_SYMBOLS, is_market_symbol
from signal_engine import ema
from signal_engine.constants import ACTIVE_SIGNAL_TYPES, NOTIFICATION_WINDOW_MS, RULE_INTERVALS, RULES_BY_INTERVAL, TRIGGER_INTERVALS

SIGNAL_INTERVAL_ERROR = "周期参数不正确，可选：" + "/".join(TRIGGER_INTERVALS)


def _json_ok(data, message="成功"):
    return JsonResponse({"code": 200, "message": message, "data": data})


def _json_fail(message, code=400, status=400):
    return JsonResponse({"code": code, "message": message, "data": None}, status=status)


def _canonical(symbol):
    if settings.MARKET_PROVIDER == "bitget" and symbol == "XAUUSD":
        return "XAUUSDT"
    return symbol


def _valid_symbol(symbol):
    return (bool(symbol) and len(symbol) <= 32 and symbol.endswith("USDT")
            and all(char.isalnum() or unicodedata.category(char).startswith("L") for char in symbol))


@require_GET
def signal_list(request):
    interval = request.GET.get("interval", "1h")
    if interval not in TRIGGER_INTERVALS:
        return _json_fail(SIGNAL_INTERVAL_ERROR)
    kind = request.GET.get("signal_type", "")
    if kind and kind not in ACTIVE_SIGNAL_TYPES:
        return _json_fail("信号类型不正确")
    if kind and interval not in RULE_INTERVALS[kind]:
        return _json_fail("该信号仅支持 " + "/".join(RULE_INTERVALS[kind]))
    scope = "all" if settings.SIGNAL_MONITOR_SOURCE_URL or settings.MARKET_PROVIDER == "bitget" else ema.load_config()["scope"]
    items = []
    if settings.SIGNAL_MODULE_ONLY:
        from signal_engine.patterns import recent_records
        for signal_type in (kind,) if kind else RULES_BY_INTERVAL[interval]:
            items.extend(recent_records(interval, scope, include_history=request.GET.get("include_history") == "1",
                                        signal_type=signal_type))
        items.sort(key=lambda item: -item["trigger_time"])
    return _json_ok({"interval": interval, "items": items})


@require_GET
def signal_notification_candidates(request):
    from signal_engine.patterns import recent_records

    now = int(time.time() * 1000)
    items = [
        row for kind, periods in RULE_INTERVALS.items() for interval in periods
        for row in recent_records(interval, now_ms=now, window_ms=NOTIFICATION_WINDOW_MS, signal_type=kind)
    ]
    response = _json_ok({"items": items})
    response["Cache-Control"] = "no-store"
    return response


@require_GET
def signal_history(request):
    """信号验证：单币种单周期历史溯源，返回所选周期可用历史内的匹配信号。"""
    symbol = _canonical((request.GET.get("symbol") or "").strip().upper())
    interval = request.GET.get("interval", "1h")
    if not _valid_symbol(symbol):
        return _json_fail("币种参数不正确，需为 USDT 合约（如 BTCUSDT）")
    if interval not in TRIGGER_INTERVALS:
        return _json_fail(SIGNAL_INTERVAL_ERROR)
    kind = request.GET.get("signal_type", "")
    if kind and kind not in ACTIVE_SIGNAL_TYPES:
        return _json_fail("信号类型不正确")
    if kind and interval not in RULE_INTERVALS[kind]:
        return _json_fail("该信号仅支持 " + "/".join(RULE_INTERVALS[kind]))
    from market_stream.service import RETENTION_DAYS
    days = min(ema.HISTORY_DAYS, RETENTION_DAYS[interval])
    items = []
    if settings.SIGNAL_MODULE_ONLY and symbol in ema._scope_symbols("all"):
        from signal_engine.patterns import history_scan
        items = history_scan(symbol, interval, days, signal_type=kind or None)
    return _json_ok({"symbol": symbol, "interval": interval, "window_days": days, "items": items})


@require_GET
def signal_archive(request):
    from signal_engine.archive import archive_page

    symbol = _canonical(request.GET.get("symbol", "").strip().upper())
    interval = request.GET.get("interval", "")
    direction = request.GET.get("direction", "")
    signal_type = request.GET.get("signal_type", "")
    exclusion = request.GET.get("exclude", "")
    excluded_symbols = [_canonical(item) for item in exclusion.split(",")] if exclusion else []
    cursor = request.GET.get("cursor", "")
    if symbol and not _valid_symbol(symbol):
        return _json_fail("币种参数不正确，需为 USDT 合约")
    if interval and interval not in TRIGGER_INTERVALS:
        return _json_fail(SIGNAL_INTERVAL_ERROR)
    if signal_type and signal_type not in ACTIVE_SIGNAL_TYPES:
        return _json_fail("信号类型不正确")
    if direction and direction not in ("long", "short"):
        return _json_fail("方向参数不正确，可选：long/short")
    if len(excluded_symbols) > MAX_EXCLUDED_SYMBOLS or any(
        not is_market_symbol(item) or len(item) <= 4 or not item.endswith("USDT") for item in excluded_symbols
    ):
        return _json_fail("排除币种参数不正确")
    if len(cursor) > 1000:
        return _json_fail("翻页参数无效")
    try:
        limit = int(request.GET.get("limit", "50"))
        if not 1 <= limit <= 100:
            raise ValueError
    except ValueError:
        return _json_fail("每页数量必须在 1 到 100 之间")
    try:
        return _json_ok(archive_page(symbol=symbol, interval=interval, direction=direction,
                                     cursor=cursor, limit=limit, signal_type=signal_type or None,
                                     excluded_symbols=set(excluded_symbols)))
    except ValueError as exc:
        return _json_fail(str(exc))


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


@require_GET
def bitget_universe(request):
    from market_stream.catalog import published_universe
    return _json_ok({"provider": "bitget", "product": "USDT-FUTURES",
                     "symbols": published_universe(), "aliases": {"XAUUSD": "XAUUSDT"}})
