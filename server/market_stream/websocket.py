import asyncio
from collections import OrderedDict, deque
from datetime import timedelta
import json
import logging
import re
import secrets
import time
from urllib.parse import parse_qs
import uuid

from asgiref.sync import sync_to_async
from django.conf import settings
from django.core.cache import cache
from django.db import close_old_connections
from rest_framework_simplejwt.authentication import JWTAuthentication

from market_stream.bus import MARKET_CHANNELS, TICKER_BATCHES, subscription_topics
from market_stream.core import INTERVAL_MS, is_market_symbol
from market_stream.fanout import FanoutError, get_fanout

PUBLIC_CHANNELS = MARKET_CHANNELS | {"strategy.signal"}
PRIVATE_CHANNELS = {"trading.account", "trading.position", "trading.order", "trading.fill"}
logger = logging.getLogger(__name__)
OUTGOING_CAPACITY = 128
SEND_TIMEOUT = 5
SUBSCRIPTION_TIMEOUT = 3
WS_TICKET_TTL_SECONDS = 45
WS_TICKET_CACHE_PREFIX = "market:ws:ticket:"
_WS_TICKET_RE = re.compile(r"[A-Za-z0-9_-]{16,64}")
CLOSE_REASONS = frozenset({"client_disconnect", "token_expired", "slow_consumer", "send_timeout",
    "receive_timeout", "subscription_timeout", "redis_error", "invalid_event", "invalid_message",
    "authentication_rejected", "cancelled", "internal_error"})


class SocketEnded(Exception):
    def __init__(self, reason):
        self.reason = reason


class PriorityOutgoingQueue:
    """Bounded per-socket queue with loss-tolerant ticker coalescing.

    K-line, history, control, and private frames retain FIFO delivery and
    consume the bounded capacity. Ticker frames keep only the newest payload
    per symbol, allowing a large ticker burst to yield to selected K-lines.
    """

    def __init__(self, maxsize):
        self.maxsize = maxsize
        self.ticker_limit = max(1024, maxsize)
        self._priority = deque()
        self._tickers = OrderedDict()
        self._wake = asyncio.Event()

    def qsize(self):
        return len(self._priority) + len(self._tickers)

    def put_nowait(self, wire, channel=None, symbol=None):
        if channel == "market.ticker":
            key = symbol or self._ticker_symbol(wire)
            if key is None:
                channel = None
            else:
                if key in self._tickers:
                    self._tickers.pop(key)
                elif len(self._tickers) >= self.ticker_limit:
                    if self._tickers:
                        self._tickers.popitem(last=False)
                    else:
                        raise asyncio.QueueFull
                self._tickers[key] = wire
                self._wake.set()
                return
        if self.qsize() >= self.maxsize:
            if self._tickers:
                self._tickers.popitem(last=False)
            else:
                raise asyncio.QueueFull
        self._priority.append(wire)
        self._wake.set()

    def put_event(self, wire, *, channel=None, symbol=None):
        self.put_nowait(wire, channel=channel, symbol=symbol)

    async def get(self):
        while True:
            if self._priority:
                return self._priority.popleft()
            if self._tickers:
                _, wire = self._tickers.popitem(last=False)
                return wire
            self._wake.clear()
            await self._wake.wait()

    @staticmethod
    def _ticker_symbol(wire):
        try:
            data = json.loads(wire).get("data", {})
            symbol = data.get("symbol")
            return symbol if isinstance(symbol, str) and symbol else None
        except (TypeError, ValueError, AttributeError):
            return None


def record_close(reason):
    # A fixed set of reasons and 120s TTL bound metric cardinality. No identities,
    # tokens, URLs or payloads enter metrics/logs, including exception messages.
    reason = reason if reason in CLOSE_REASONS else "internal_error"
    logger.info("market_ws_closed reason=%s", reason)
    try:
        key = f"market:ws:closed:{int(time.time() // 60)}:{reason}"
        if not cache.add(key, 1, 120):
            cache.incr(key)
    except Exception:
        pass


def issue_ws_ticket(user_id, *, session_ttl=None):
    """Issue a short-lived, single-use opaque ticket for browser WebSocket handshakes."""
    if session_ttl is None:
        lifetime = getattr(settings, "SIMPLE_JWT", {}).get("ACCESS_TOKEN_LIFETIME", timedelta(minutes=15))
        session_ttl = int(lifetime.total_seconds())
    ticket = secrets.token_urlsafe(24)
    expires = int(time.time()) + max(60, int(session_ttl))
    cache.set(
        f"{WS_TICKET_CACHE_PREFIX}{ticket}",
        {"user_id": str(user_id), "expires": expires},
        timeout=WS_TICKET_TTL_SECONDS,
    )
    return {"ticket": ticket, "expiresIn": WS_TICKET_TTL_SECONDS}


def _consume_ws_ticket(raw_ticket):
    if not isinstance(raw_ticket, str) or not _WS_TICKET_RE.fullmatch(raw_ticket):
        raise ValueError("Invalid ticket format")
    key = f"{WS_TICKET_CACHE_PREFIX}{raw_ticket}"
    payload = cache.get(key)
    cache.delete(key)
    if not isinstance(payload, dict) or not payload.get("user_id"):
        raise ValueError("Invalid or expired ticket")
    expires = int(payload.get("expires", 0))
    if expires <= int(time.time()):
        raise ValueError("Expired ticket")
    return str(payload["user_id"]), expires


def _query_ticket(query_string):
    if not query_string:
        return None
    try:
        raw = query_string.decode("ascii") if isinstance(query_string, (bytes, bytearray)) else str(query_string)
        values = parse_qs(raw, keep_blank_values=False).get("ticket")
    except (UnicodeDecodeError, ValueError):
        return None
    if not values:
        return None
    candidate = values[0].strip()
    return candidate if _WS_TICKET_RE.fullmatch(candidate) else None


def authenticate(headers, query_string=b""):
    # ASGI sockets do not pass through Django's HTTP request connection cleanup.
    # A reused authentication thread must not retain an idle MySQL connection.
    close_old_connections()
    try:
        header = headers.get(b"authorization", b"").decode()
        # Browser WebSocket constructors cannot set Authorization headers.
        # Prefer short-lived single-use opaque tickets (?ticket=... or
        # Sec-WebSocket-Protocol: ticket.<ticket>) which survive proxy/extension
        # header stripping and avoid placing long JWTs in handshake headers,
        # while retaining bearer.<jwt> and Authorization: Bearer for native and
        # backwards-compatible clients.
        if not header:
            ticket = _subprotocol_ticket(headers) or _query_ticket(query_string)
            if ticket:
                return _consume_ws_ticket(ticket)
            token = _subprotocol_token(headers)
            if token:
                header = f"Bearer {token}"
        authenticator = JWTAuthentication()
        token = authenticator.get_raw_token(header.encode())
        if token is None:
            raise ValueError("Missing bearer token")
        validated = authenticator.get_validated_token(token)
        user = authenticator.get_user(validated)
        return str(user.pk), int(validated["exp"])
    finally:
        close_old_connections()


def _browser_subprotocol(headers):
    """Return the complete browser auth subprotocol (bearer.<jwt> or ticket.<id>), if valid."""
    raw = headers.get(b"sec-websocket-protocol", b"")
    try:
        protocols = raw.decode("ascii").split(",")
    except (UnicodeDecodeError, AttributeError):
        return None
    for protocol in protocols:
        protocol = protocol.strip()
        if re.fullmatch(r"bearer\.([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)", protocol):
            return protocol
        if re.fullmatch(r"ticket\.([A-Za-z0-9_-]{16,64})", protocol):
            return protocol
    return None


def _subprotocol_token(headers):
    protocol = _browser_subprotocol(headers)
    return protocol.split(".", 1)[1] if protocol and protocol.startswith("bearer.") else None


def _subprotocol_ticket(headers):
    protocol = _browser_subprotocol(headers)
    return protocol.split(".", 1)[1] if protocol and protocol.startswith("ticket.") else None


def message(kind, **fields):
    return {"version": 1, "type": kind, "timestamp": int(time.time()*1000), **fields}


def validate_subscription(item):
    channel = item.get("channel")
    if channel not in PUBLIC_CHANNELS | PRIVATE_CHANNELS:
        raise ValueError("Unsupported channel")
    filters = item.get("filters", {})
    if not isinstance(filters, dict):
        raise ValueError("Invalid filters")
    symbols = filters.get("symbols", [])
    intervals = filters.get("intervals", [])
    if not isinstance(symbols, list) or not isinstance(intervals, list) or len(symbols) > 1000:
        raise ValueError("Too many symbols")
    if any(not is_market_symbol(symbol) for symbol in symbols):
        raise ValueError("Invalid symbols")
    if channel == "equity.kline" and (len(symbols) != 1 or intervals != ["1m"]):
        raise ValueError("Select one equity perpetual")
    if any(i not in INTERVAL_MS for i in intervals):
        raise ValueError("Invalid intervals")
    return channel, {"symbols": set(symbols), "intervals": set(intervals)}


def matches(payload, subscriptions, user_id, mode):
    channel = payload.get("channel")
    subscription_channel = channel
    if channel not in subscriptions:
        if channel == "market.ticker.batch" and "market.ticker" in subscriptions:
            subscription_channel = "market.ticker"
        else:
            return False
    if payload.get("_user") is not None and (payload["_user"] != user_id or payload.get("_mode") != mode):
        return False
    if subscription_channel in PRIVATE_CHANNELS and payload.get("_user") != user_id:
        return False
    filters = subscriptions[subscription_channel]
    data = payload.get("data", {})
    if channel in TICKER_BATCHES:
        items = data.get("items", [])
        return isinstance(items, list) and (
            not filters["symbols"] or any(item.get("symbol") in filters["symbols"] for item in items if isinstance(item, dict))
        )
    return ((not filters["symbols"] or data.get("symbol") in filters["symbols"])
            and (not filters["intervals"] or data.get("interval") in filters["intervals"]))


async def application(scope, receive, send):
    if scope["path"].rstrip("/") != "/ws/v1":
        await send({"type": "websocket.close", "code": 4404})
        return
    await receive()
    headers = dict(scope.get("headers", []))
    # ASGI 把浏览器 bearer subprotocol 放在 scope["subprotocols"]，不一定在 headers；
    # 补进 headers 供 _browser_subprotocol/authenticate 读取，否则 web 端永远 401/403。
    if b"sec-websocket-protocol" not in headers and scope.get("subprotocols"):
        headers[b"sec-websocket-protocol"] = ", ".join(scope["subprotocols"]).encode()
    protocol = None
    try:
        protocol = _browser_subprotocol(headers)
        user_id, expires = await sync_to_async(authenticate, thread_sensitive=False)(
            headers,
            scope.get("query_string", b""),
        )
        mode = headers.get(b"x-trading-mode", b"ordinary").decode()
        if mode not in {"ordinary", "lead"}:
            raise ValueError("Invalid mode")
    except Exception as exc:
        logger.warning("WebSocket authentication rejected (%s)", type(exc).__name__)
        await asyncio.to_thread(record_close, "authentication_rejected")
        await send({"type": "websocket.close", "code": 4401})
        return
    accept = {"type": "websocket.accept"}
    if protocol:
        accept["subprotocol"] = protocol
    await send(accept)
    outgoing = PriorityOutgoingQueue(OUTGOING_CAPACITY)
    subscriptions = {}
    member = None
    tasks = []

    async def enqueue_wire(wire, channel=None, symbol=None):
        try:
            outgoing.put_nowait(wire, channel=channel, symbol=symbol)
        except asyncio.QueueFull:
            raise SocketEnded("slow_consumer") from None

    async def enqueue(payload):
        await enqueue_wire(json.dumps(payload, separators=(",", ":")), payload.get("channel"))

    async def sender():
        while True:
            payload = await outgoing.get()
            try:
                async with asyncio.timeout(SEND_TIMEOUT):
                    await send({"type": "websocket.send", "text": payload})
            except TimeoutError:
                raise SocketEnded("send_timeout") from None

    async def receiver():
        while True:
            try:
                async with asyncio.timeout(60):
                    incoming = await receive()
            except TimeoutError:
                raise SocketEnded("receive_timeout") from None
            if incoming["type"] == "websocket.disconnect":
                return "client_disconnect"
            raw = incoming.get("text", "")
            if len(raw) > 65536:
                raise SocketEnded("invalid_message")
            try:
                data = json.loads(raw)
                if data.get("version", 1) != 1:
                    raise ValueError("Unsupported version")
                kind, request_id = data.get("type"), data.get("requestId")
                if kind == "ping":
                    if "equity.kline" in subscriptions:
                        await member.renew_equity()
                    await enqueue(message("pong", requestId=request_id, data={"clientTimestamp": data.get("timestamp", 0)}))
                elif kind in {"subscribe", "unsubscribe"}:
                    items = data.get("subscriptions", [])
                    if not isinstance(items, list) or len(items) > 16:
                        raise ValueError("Too many subscriptions")
                    validated = [validate_subscription(item) for item in items]
                    for channel, filters in validated:
                        if kind == "subscribe":
                            subscriptions[channel] = filters
                        else:
                            subscriptions.pop(channel, None)
                    member.expand_ticker_batch = "market.ticker.batch" not in subscriptions
                    # Acknowledge only after Redis has installed the new routes.
                    # The client can then read once to recover a notice published
                    # before its subscription became active.
                    await member.update(subscription_topics(subscriptions), SUBSCRIPTION_TIMEOUT)
                    if "equity.kline" in subscriptions:
                        await member.renew_equity()
                    await enqueue(message("ack", requestId=request_id, data={"subscriptions": items}))
                else:
                    raise ValueError("Unsupported message type")
            except (ValueError, TypeError, AttributeError):
                await enqueue(message("error", error={"code": "INVALID_MESSAGE", "message": "订阅参数不正确"}))

    async def subscriber():
        return await member.failure

    async def expiry():
        await asyncio.sleep(max(0, expires - time.time()))
        return "token_expired"

    reason = "internal_error"
    try:
        member = await get_fanout().attach(outgoing,
            lambda payload: matches(payload, subscriptions, user_id, mode), SUBSCRIPTION_TIMEOUT)
        await enqueue(message("ready", data={"connectionId": str(uuid.uuid4()), "heartbeatIntervalMillis": 20000,
                                              "clientTimeoutMillis": 60000, "capabilities": ["market.history"]}))
        tasks = [asyncio.create_task(sender()), asyncio.create_task(receiver()),
                 asyncio.create_task(subscriber()), asyncio.create_task(expiry())]
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            reason = task.result() or reason
    except (SocketEnded, FanoutError) as exc:
        reason = exc.reason
    except asyncio.CancelledError:
        reason = "cancelled"
        raise
    except Exception as exc:
        logger.warning("Market WebSocket ended (%s)", type(exc).__name__)
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        if member is not None:
            await member.close()
        await asyncio.to_thread(record_close, reason)
        try:
            code = 4401 if reason == "token_expired" else 1000 if reason == "client_disconnect" else 1013
            async with asyncio.timeout(SEND_TIMEOUT):
                await send({"type": "websocket.close", "code": code})
        except Exception:
            pass
