"""Write-only TradingView alerts. Keep the wire text separate from chart metadata."""
import hashlib
import hmac
import json
import re

from django.conf import settings
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView

from common.response import fail, ok
from trading.models import TradingViewMessage


_PAIR = re.compile(
    r"(?<![A-Z0-9_])([A-Z0-9]{1,24})[/_-]?(USDT|USDC)(?:\.P)?(?![A-Z0-9_])",
    re.IGNORECASE | re.ASCII,
)


def chart_symbol(text, fields):
    # An explicit ticker wins over other pairs mentioned in the alert description.
    for key in ("ticker", "symbol", "pair"):
        if isinstance(fields.get(key), str) and fields[key].strip():
            text = fields[key]
            break
    pairs = {(base + quote).upper() for base, quote in _PAIR.findall(text)}
    return next(iter(pairs)) if len(pairs) == 1 else ""


class TradingViewWebhook(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        expected = settings.TRADINGVIEW_WEBHOOK_KEY
        if not expected:
            return fail("未启用 TradingView 接收", code=503, status=503)
        supplied = request.headers.get("X-TradingView-Key", "")
        if not hmac.compare_digest(supplied.encode(), expected.encode()):
            return fail("无效凭证", code=403, status=403)
        if request.content_type.split(";")[0].strip().lower() not in ("text/plain", "application/json"):
            return fail("仅支持文本或 JSON", code=415, status=415)
        body = request.body
        if len(body) > 65536:
            return fail("正文超过 64 KiB", code=413, status=413)
        try:
            text = body.decode("utf-8")
        except UnicodeDecodeError:
            return fail("请发送 UTF-8 正文")
        if not text.strip():
            return fail("正文为空")
        try:
            parsed = json.loads(text)
        except (ValueError, RecursionError):
            parsed = None
        fields = parsed if isinstance(parsed, dict) else {}
        symbol = chart_symbol(text, fields)
        # Repeated alerts with identical text may be distinct triggers.
        identity = fields.get("event_id") or fields.get("eventId")
        event_id = None
        if isinstance(identity, (str, int)) and str(identity).strip():
            event_id = "tv:" + hashlib.sha256(str(identity).encode("utf-8", "surrogatepass")).hexdigest()
        values = dict(
            raw_payload={"text": text},
            normalized_payload={"provider": "TradingView", "symbol": symbol, "format": "tv_raw"},
            qoderwork_status=TradingViewMessage.STATUS_ACKED,
            acked_at=timezone.now(),
        )
        source = TradingViewMessage.SOURCE_EXTERNAL
        if event_id:
            row, created = TradingViewMessage.objects.get_or_create(
                source=source, event_id=event_id, defaults=values,
            )
        else:
            row = TradingViewMessage.objects.create(source=source, **values)
            created = True
        return ok({"id": row.pk, "duplicate": not created})
