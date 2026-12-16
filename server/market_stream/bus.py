import json
import time
from functools import lru_cache

from django.conf import settings
import redis

BUS_CHANNEL = "integrated:events:v1"
EQUITY_VIEWERS = "equity-perps:viewers"
KLINE_CHANNELS = {"market.kline", "equity.kline"}
TICKER_BATCHES = {"market.ticker.batch", "equity.ticker.batch"}
MARKET_CHANNELS = KLINE_CHANNELS | TICKER_BATCHES | {"market.ticker", "market.history"}
# Sorted set of symbols with a live kline subscription; score = last seen epoch seconds.
ACTIVE_SYMBOLS_KEY = "market:active-symbols"
ACTIVE_SYMBOLS_WINDOW = 90
PUBLISH_SEQUENCED = """
local sequence = redis.call('INCR', KEYS[1])
redis.call('EXPIRE', KEYS[1], 86400)
local suffix = ''
if ARGV[3] == '1' then
    local closed = redis.call('INCR', KEYS[2])
    redis.call('EXPIRE', KEYS[2], 86400)
    suffix = ',\"closedSequence\":' .. closed
end
redis.call('PUBLISH', ARGV[1], ARGV[2] .. sequence .. suffix .. '}')
return sequence
"""


def delivery_topic(payload):
    if payload.get("channel") in TICKER_BATCHES:
        return f"integrated:market:v2:{payload['channel']}:all:-"
    if payload.get("channel") not in MARKET_CHANNELS:
        return BUS_CHANNEL
    data = payload["data"]
    return f"integrated:market:v2:{payload['channel']}:{data['symbol']}:{data.get('interval', '-')}"


def subscription_topics(subscriptions):
    """Redis routes public data before an individual connection receives it."""
    topics = set()
    for channel, filters in subscriptions.items():
        if channel not in MARKET_CHANNELS:
            continue
        if channel in TICKER_BATCHES:
            topics.add(f"integrated:market:v2:{channel}:all:-")
            continue
        symbols = filters["symbols"] or {"*"}
        intervals = {"-"} if channel == "market.ticker" else filters["intervals"] or {"*"}
        topics.update(f"integrated:market:v2:{channel}:{symbol}:{interval}"
                      for symbol in symbols for interval in intervals)
        if channel == "market.ticker":
            topics.add("integrated:market:v2:market.ticker.batch:all:-")
    return topics


@lru_cache(maxsize=1)
def connection():
    return redis.Redis.from_url(settings.MARKET_REDIS_URL, socket_connect_timeout=3, socket_timeout=3)


def publish_batch(channel, entries):
    _publish_batch([(channel, key, data, None, None) for key, data in entries])


def publish_private_batch(entries):
    """Publish ordered (channel, key, data, user_id, mode) entries in one trip."""
    entries = list(entries)
    if any(channel in MARKET_CHANNELS or user_id is None or mode not in {"ordinary", "lead"}
           for channel, _, _, user_id, mode in entries):
        raise ValueError("Private events require an account scope and private channel")
    _publish_batch(entries)


def sequence_key(channel, key, data):
    return f"integrated:sequence:{channel}:{key}"


def closed_sequence_key(channel, key, data):
    suffix = ":closed" if channel in KLINE_CHANNELS and data.get("closed") is True else ""
    return f"integrated:sequence:{channel}:{key}{suffix}"


def _publish_batch(entries):
    """Allocate sequence and publish atomically, including across producers."""
    if not entries:
        return
    client = connection()
    now = int(time.time() * 1000)
    with client.pipeline() as pipe:
        for channel, key, data, user_id, mode in entries:
            payload = {"version": 1, "type": "event", "channel": channel, "event": "upsert",
                       "key": key, "timestamp": now, "data": data}
            if user_id is not None:
                payload.update(_user=str(user_id), _mode=mode)
            prefix = json.dumps(payload, separators=(",", ":"))[:-1] + ',"sequence":'
            pipe.eval(PUBLISH_SEQUENCED, 2, sequence_key(channel, key, data),
                      closed_sequence_key(channel, key, data), delivery_topic(payload), prefix,
                      "1" if channel in KLINE_CHANNELS and data.get("closed") is True else "0")
        pipe.execute()
