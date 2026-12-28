"""Read fresh Japan observations and queue account-scoped App alerts in Seoul."""
import logging
import math
import uuid
from datetime import datetime, timedelta, timezone as dt_timezone
from urllib.parse import urlsplit

import requests
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from market_stream.core import is_market_symbol
from mobile.models import NotificationDelivery, NotificationEvent
from mobile.push import (MARKET_SIGNAL_ECHO_TARGET, MARKET_SIGNAL_PREFIX, USER_SIGNAL_ECHO_PREFIX,
                         enqueue_app_notification, is_fresh_signal)
from positions.profit_alerts import validate_echobell_url
from signal_engine.constants import ALIGN_MOMENTUM_TYPE, DAILY_TOUCH_TYPE, ECHOBELL_INTERVALS, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, RULE_INTERVALS, ST_FLIP_DUAL_TYPE, ST_FLIP_TYPE
from web.signal_monitor import DEFAULT_SIGNAL_NOTIFICATIONS, notification_channels_by_user, selected_symbols_by_user

RULE_NAMES = {
    ALIGN_MOMENTUM_TYPE: "EMA 排列回调",
    EMA_CROSS_TYPE: "EMA 双线穿越",
    EMA55_TOUCH_TYPE: "EMA55/144 触线",
    DAILY_TOUCH_TYPE: "日线双触",
    ST_FLIP_TYPE: "ST6 翻转首触 EMA55",
    ST_FLIP_DUAL_TYPE: "5M ST6 翻转双触",
}
DISPLAY_TZ = dt_timezone(timedelta(hours=8))
logger = logging.getLogger(__name__)


def _is_candidate(row, now):
    if not isinstance(row, dict):
        return False
    symbol, interval, kind = row.get("symbol"), row.get("interval"), row.get("signal_type")
    price = row.get("price")
    quote = settings.MARKET_QUOTE_ASSET
    return (
        isinstance(kind, str) and interval in RULE_INTERVALS.get(kind, ())
        and is_market_symbol(symbol) and symbol.endswith(quote) and len(symbol) > len(quote)
        and row.get("direction") in ("long", "short")
        and type(price) in (int, float) and 0 < price < math.inf
        and is_fresh_signal(row.get("trigger_time"), now)
    )


def _message(row):
    symbol, interval, kind = row["symbol"], row["interval"], row["signal_type"]
    price, stamp = row["price"], row["trigger_time"]
    direction = "LONG" if row["direction"] == "long" else "SHORT"
    label = "做多" if direction == "LONG" else "做空"
    name = RULE_NAMES[kind]
    period = "日线" if interval == "1d" else interval
    title = f"{symbol} · {period} · {label}"
    clock = datetime.fromtimestamp(stamp / 1000, DISPLAY_TZ).strftime("%m-%d %H:%M:%S")
    levels = row.get("touch_levels")
    label = name
    if kind == EMA55_TOUCH_TYPE and levels in ([55], [144], [55, 144]):
        label = "EMA" + "/".join(map(str, levels)) + " 触线"
    body = f"{label} · {price} · {clock}（北京时间）"
    # Candle identity deliberately survives a rule-version bump or a retry.
    signal_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{kind}:{symbol}:{interval}:{stamp}"))
    return {
        "aps": {"alert": {"title": title, "body": body}, "sound": "default"},
        "route": "strategy.signal", "source": "internal", "id": signal_id,
        "symbol": symbol, "interval": interval, "strategyName": name, "direction": direction,
        "triggerPrice": price, "triggeredAt": stamp / 1000, "triggerTimeMs": stamp,
    }


def _queue_echo(payload, event_key):
    alert = payload["aps"]["alert"]
    webhook = {
        **alert, "message": alert["body"], "symbol": payload["symbol"], "interval": payload["interval"],
        "direction": payload["direction"], "strategy": payload["strategyName"], "price": payload["triggerPrice"],
        "triggerTime": payload["triggerTimeMs"], "eventId": payload["id"],
    }
    with transaction.atomic():
        event, _ = NotificationEvent.objects.get_or_create(
            event_key=event_key + ":echo",
            defaults={"payload": {"interval": payload["interval"], "triggerTimeMs": payload["triggerTimeMs"],
                                  "webhook": webhook}},
        )
        NotificationDelivery.objects.get_or_create(event=event, target=MARKET_SIGNAL_ECHO_TARGET)


def _queue_user_echo(payload, event_key, *, user_id, kind_label, channel_url):
    try:
        validated_url = validate_echobell_url(channel_url)
    except ValueError:
        return
    alert = payload["aps"]["alert"]
    webhook = {
        **alert, "message": alert["body"], "symbol": payload["symbol"], "interval": payload["interval"],
        "direction": payload["direction"], "strategy": payload["strategyName"], "price": payload["triggerPrice"],
        "triggerTime": payload["triggerTimeMs"], "eventId": payload["id"], "channel": kind_label,
    }
    with transaction.atomic():
        event, _ = NotificationEvent.objects.get_or_create(
            event_key=f"{event_key}:user:{user_id}:echo:{kind_label}",
            defaults={"payload": {
                "interval": payload["interval"],
                "triggerTimeMs": payload["triggerTimeMs"],
                "symbol": payload["symbol"],
                "recipientUserId": str(user_id),
                "channelUrl": validated_url,
                "webhook": webhook,
            }},
        )
        NotificationDelivery.objects.get_or_create(
            event=event,
            target=f"{USER_SIGNAL_ECHO_PREFIX}{user_id}:{kind_label}",
            defaults={"user_id_snapshot": user_id},
        )


def sync_signal_notifications():
    url = settings.SIGNAL_NOTIFICATION_SOURCE_URL
    echo = settings.SIGNAL_NOTIFICATION_ECHOBELL_URL
    if not url:
        return
    if urlsplit(url).scheme != "https":
        raise ValueError("signal notification source requires HTTPS")
    if echo:
        try:
            validate_echobell_url(echo)
        except ValueError:
            logger.warning("invalid signal Echobell channel configuration")
            echo = ""
    response = requests.get(url, headers={"Accept": "application/json"}, timeout=(2, 4), allow_redirects=False)
    if response.status_code != 200:
        raise RuntimeError("signal notification source unavailable")
    page = response.json()
    rows = page["data"]["items"]
    if page.get("code") != 200 or not isinstance(rows, list):
        raise ValueError("invalid signal notification response")
    now = timezone.now()
    rows = [row for row in rows if _is_candidate(row, now)]
    targets = {}
    channels_by_kind = {}
    for kind in {row["signal_type"] for row in rows}:
        selected = selected_symbols_by_user(kind)
        if selected is not None:
            targets[kind] = selected[1]
            channels_by_kind[kind] = notification_channels_by_user(kind)
    for row in rows:
        payload = _message(row)
        key = MARKET_SIGNAL_PREFIX + payload["id"]
        kind = row["signal_type"]
        user_channels = channels_by_kind.get(kind, {})
        for user_id, symbols in targets.get(kind, {}).items():
            if row["symbol"] not in symbols:
                continue
            prefs = user_channels.get(user_id, DEFAULT_SIGNAL_NOTIFICATIONS)
            if settings.APNS_ENABLED and prefs.get("app", True):
                enqueue_app_notification(event_key=f"{key}:user:{user_id}",
                                         payload={**payload, "recipientUserId": str(user_id)},
                                         user_id=user_id, snapshot_devices=True)
            if prefs.get("echobellMessageEnabled") and prefs.get("echobellMessageUrl"):
                _queue_user_echo(payload, key, user_id=user_id, kind_label="message",
                                 channel_url=prefs["echobellMessageUrl"])
            if prefs.get("echobellCallEnabled") and prefs.get("echobellCallUrl"):
                _queue_user_echo(payload, key, user_id=user_id, kind_label="call",
                                 channel_url=prefs["echobellCallUrl"])
        if echo and row["interval"] in ECHOBELL_INTERVALS:
            _queue_echo(payload, key)
