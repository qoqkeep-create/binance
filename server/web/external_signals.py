"""External signal webhook ingestion -> MySQL persistence -> structured Echobell notification."""
from __future__ import annotations

import hmac
import json
import logging
import threading
from urllib.parse import parse_qs

from django.conf import settings
from django.db import close_old_connections, transaction
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView

from common.response import fail, ok
from positions.profit_alerts import EchobellRejected, send_echobell, validate_echobell_url
from web.models import ExternalSignalEvent

logger = logging.getLogger(__name__)

MAX_PAYLOAD_BYTES = 65_536

_DIRECTION_MAP = {
    "long": "做多",
    "buy": "做多",
    "bull": "做多",
    "bullish": "做多",
    "up": "做多",
    "多": "做多",
    "做多": "做多",
    "买入": "做多",
    "short": "做空",
    "sell": "做空",
    "bear": "做空",
    "bearish": "做空",
    "down": "做空",
    "空": "做空",
    "做空": "做空",
    "卖出": "做空",
    "close": "平仓",
    "exit": "平仓",
    "flat": "平仓",
    "平仓": "平仓",
}

_FIELD_ALIASES = {
    "source": ("source", "app", "platform", "strategy", "from", "sender", "signal_type", "type"),
    "event_id": ("event_id", "eventid", "id", "uuid", "msg_id", "message_id", "request_id"),
    "symbol": ("symbol", "ticker", "pair", "instid", "inst_id", "coin", "asset", "code", "market"),
    "direction": ("direction", "side", "action", "trend", "signal", "bias", "dir"),
    "interval": ("interval", "timeframe", "tf", "period", "cycle", "kline_interval"),
    "price": ("price", "close", "entry", "entry_price", "entryprice", "last", "mark_price", "trigger_price"),
    "stop_loss": ("stop_loss", "stoploss", "sl", "stop", "stop_price"),
    "take_profit": ("take_profit", "takeprofit", "tp", "target", "target_price"),
    "message": ("message", "msg", "note", "reason", "content", "text", "desc", "description", "remark"),
    "signal_time": ("time", "timestamp", "signal_time", "created_at", "ts"),
}

_CONSUMED_KEYS = {alias for aliases in _FIELD_ALIASES.values() for alias in aliases}


def _client_ip(request) -> str:
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    return str(request.META.get("REMOTE_ADDR") or "").strip()[:64]


def _extract_token(request, path_token: str = "") -> str:
    if path_token:
        return path_token.strip()
    header_token = request.headers.get("X-Webhook-Token", "").strip()
    if header_token:
        return header_token
    auth = request.headers.get("Authorization", "").strip()
    if auth.lower().startswith("bearer "):
        return auth[7:].strip()
    return str(request.query_params.get("token") or "").strip()


def _flatten_dict(data: dict) -> dict[str, object]:
    """Merge top-level keys with common nested containers (`data`/`signal`/`payload`) without overwriting."""
    merged: dict[str, object] = {}
    for key, value in data.items():
        if key in ("data", "signal", "payload") and isinstance(value, dict):
            for sub_key, sub_val in value.items():
                if sub_key not in merged:
                    merged[sub_key] = sub_val
        else:
            merged[key] = value
    return merged


def _stringify(value) -> str:
    if value is None:
        return ""
    if isinstance(value, bool):
        return "是" if value else "否"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, str):
        return value.strip()
    return json.dumps(value, ensure_ascii=False)


def _pick(flat_lower: dict[str, tuple[str, object]], field: str) -> str:
    for alias in _FIELD_ALIASES[field]:
        if alias in flat_lower:
            val = _stringify(flat_lower[alias][1])
            if val:
                return val
    return ""


def parse_external_payload(raw_bytes: bytes, content_type: str = "") -> tuple[dict, dict, str]:
    """Parse arbitrary JSON / form / text webhook body into (raw_payload, structured_fields, raw_text)."""
    raw_text = raw_bytes[:MAX_PAYLOAD_BYTES].decode("utf-8", errors="replace").strip()
    ct = (content_type or "").lower()

    parsed_payload: dict
    if not raw_text:
        parsed_payload = {}
    elif "application/x-www-form-urlencoded" in ct:
        qs = parse_qs(raw_text, keep_blank_values=False)
        parsed_payload = {k: (v[0] if len(v) == 1 else v) for k, v in qs.items()}
    else:
        try:
            loaded = json.loads(raw_text)
            if isinstance(loaded, dict):
                parsed_payload = loaded
            elif isinstance(loaded, list):
                parsed_payload = {"items": loaded}
            else:
                parsed_payload = {"text": str(loaded)}
        except (ValueError, TypeError):
            parsed_payload = {"text": raw_text}

    flat = _flatten_dict(parsed_payload)
    flat_lower = {str(k).strip().lower(): (str(k).strip(), v) for k, v in flat.items()}

    source = _pick(flat_lower, "source") or "external"
    event_id = _pick(flat_lower, "event_id")
    symbol = _pick(flat_lower, "symbol").upper()
    raw_direction = _pick(flat_lower, "direction")
    direction = _DIRECTION_MAP.get(raw_direction.lower(), raw_direction) if raw_direction else ""
    interval = _pick(flat_lower, "interval")
    price = _pick(flat_lower, "price")
    stop_loss = _pick(flat_lower, "stop_loss")
    take_profit = _pick(flat_lower, "take_profit")
    message = _pick(flat_lower, "message")
    signal_time = _pick(flat_lower, "signal_time")

    extras: list[tuple[str, str]] = []
    for lower_k, (orig_k, val) in flat_lower.items():
        if lower_k in _CONSUMED_KEYS:
            continue
        text_val = _stringify(val)
        if text_val:
            extras.append((orig_k, text_val[:200]))

    title_parts = [p for p in (symbol, direction) if p]
    if interval:
        title_parts.append(f"({interval})")
    if title_parts:
        title = f"外部信号 · {' '.join(title_parts)}"
    elif source and source != "external":
        title = f"外部信号 · {source}"
    else:
        title = "外部信号通知"

    lines: list[str] = []
    if source and source != "external":
        lines.append(f"来源：{source}")
    if symbol:
        lines.append(f"标的：{symbol}")
    if direction:
        lines.append(f"方向：{direction}")
    if interval:
        lines.append(f"周期：{interval}")
    if price:
        lines.append(f"价格：{price}")
    if stop_loss:
        lines.append(f"止损：{stop_loss}")
    if take_profit:
        lines.append(f"止盈：{take_profit}")
    if signal_time:
        lines.append(f"时间：{signal_time}")
    if message:
        lines.append(f"说明：{message}")
    for key, val in extras[:12]:
        lines.append(f"{key}：{val}")

    if not lines and raw_text:
        lines.append(f"内容：{raw_text[:500]}")

    structured = {
        "source": source[:64],
        "event_id": event_id[:128],
        "symbol": symbol[:64],
        "direction": direction[:32],
        "interval": interval[:32],
        "price": price[:64],
        "title": title[:200],
        "summary": "\n".join(lines),
    }
    return parsed_payload, structured, raw_text


def build_echobell_payload(event: ExternalSignalEvent) -> dict[str, str]:
    """Build final structured Echobell {title, body} strictly from the persisted DB record."""
    title = event.title or f"外部信号 #{event.pk}"
    body_lines = [line for line in (event.summary or "").splitlines() if line.strip()]
    if not body_lines and event.raw_body:
        body_lines.append(event.raw_body[:500])
    body_lines.append(f"记录ID：#{event.pk}")
    return {"title": title, "body": "\n".join(body_lines)}


def dispatch_external_signal(event_id: int, *, channel_url: str | None = None) -> bool:
    """Read stored ExternalSignalEvent from DB and send structured notification to Echobell."""
    close_old_connections()
    try:
        event = ExternalSignalEvent.objects.filter(pk=event_id).first()
        if event is None:
            return False

        raw_url = channel_url if channel_url is not None else getattr(settings, "EXTERNAL_SIGNAL_ECHOBELL_URL", "")
        if not str(raw_url or "").strip():
            ExternalSignalEvent.objects.filter(pk=event_id).update(
                delivery_status="skipped",
                delivery_error="echobell_url_not_configured",
            )
            return False

        try:
            validated_url = validate_echobell_url(raw_url)
        except ValueError:
            ExternalSignalEvent.objects.filter(pk=event_id).update(
                delivery_status="failed",
                delivery_error="invalid_echobell_url",
            )
            return False

        payload = build_echobell_payload(event)
        try:
            send_echobell(payload, channel_url=validated_url)
        except EchobellRejected:
            ExternalSignalEvent.objects.filter(pk=event_id).update(
                delivery_status="failed",
                delivery_error="echobell_rejected",
            )
            logger.warning("external signal echobell rejected id=%s", event_id)
            return False
        except Exception as exc:
            err_name = type(exc).__name__
            ExternalSignalEvent.objects.filter(pk=event_id).update(
                delivery_status="failed",
                delivery_error=err_name[:255],
            )
            logger.warning("external signal echobell failed id=%s err=%s", event_id, err_name)
            return False

        ExternalSignalEvent.objects.filter(pk=event_id).update(
            delivery_status="sent",
            delivery_error="",
            delivered_at=timezone.now(),
        )
        return True
    finally:
        close_old_connections()


def _schedule_dispatch(event_id: int) -> None:
    if getattr(settings, "EXTERNAL_SIGNAL_SYNC_DISPATCH", False):
        dispatch_external_signal(event_id)
        return
    worker = threading.Thread(
        target=dispatch_external_signal,
        args=(event_id,),
        name=f"ext-signal-echo-{event_id}",
        daemon=True,
    )
    worker.start()


class ExternalSignalWebhookView(APIView):
    """Receive external server signals -> persist to MySQL -> dispatch structured Echobell alert."""

    authentication_classes = ()
    permission_classes = (AllowAny,)

    def _authorized(self, request, path_token: str = "") -> bool:
        expected = getattr(settings, "EXTERNAL_SIGNAL_WEBHOOK_TOKEN", "").strip()
        if not expected:
            return False
        provided = _extract_token(request, path_token)
        return bool(provided) and hmac.compare_digest(provided, expected)

    def get(self, request, token: str = ""):
        if not self._authorized(request, token):
            return fail("无效或缺失的 Webhook Token", code=403, status=403)
        return ok({"ready": True, "method": "POST", "maxPayloadBytes": MAX_PAYLOAD_BYTES})

    def post(self, request, token: str = ""):
        if not self._authorized(request, token):
            return fail("无效或缺失的 Webhook Token", code=403, status=403)

        raw_bytes = request.body or b""
        if len(raw_bytes) > MAX_PAYLOAD_BYTES:
            return fail(f"请求体过大，最大支持 {MAX_PAYLOAD_BYTES} 字节", code=413, status=413)

        raw_payload, structured, raw_text = parse_external_payload(raw_bytes, request.content_type or "")
        if not raw_text:
            return fail("请求体不能为空", code=400, status=400)

        header_event_id = str(request.headers.get("X-Event-Id") or "").strip()[:128]
        event_id = header_event_id or structured["event_id"]

        if event_id:
            existing = ExternalSignalEvent.objects.filter(event_id=event_id).first()
            if existing is not None:
                return ok(
                    {
                        "id": existing.pk,
                        "duplicate": True,
                        "deliveryStatus": existing.delivery_status,
                        "parsed": {
                            "source": existing.source,
                            "symbol": existing.symbol,
                            "direction": existing.direction,
                            "interval": existing.interval,
                            "price": existing.price,
                            "title": existing.title,
                        },
                    }
                )

        with transaction.atomic():
            event = ExternalSignalEvent.objects.create(
                source=structured["source"],
                event_id=event_id,
                symbol=structured["symbol"],
                direction=structured["direction"],
                interval=structured["interval"],
                price=structured["price"],
                title=structured["title"],
                summary=structured["summary"],
                raw_body=raw_text,
                raw_payload=raw_payload,
                remote_ip=_client_ip(request),
                delivery_status="pending",
            )
            transaction.on_commit(lambda eid=event.pk: _schedule_dispatch(eid))

        return ok(
            {
                "id": event.pk,
                "duplicate": False,
                "stored": True,
                "parsed": {
                    "source": event.source,
                    "symbol": event.symbol,
                    "direction": event.direction,
                    "interval": event.interval,
                    "price": event.price,
                    "title": event.title,
                    "summary": event.summary,
                },
            }
        )
