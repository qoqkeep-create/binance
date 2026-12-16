"""One Redis reader per ASGI event loop; connection queues remain independent."""
import asyncio
import json
import logging
import time
from weakref import WeakKeyDictionary

from django.conf import settings
import redis.asyncio as redis

from market_stream.bus import ACTIVE_SYMBOLS_KEY, ACTIVE_SYMBOLS_WINDOW, BUS_CHANNEL, EQUITY_VIEWERS

logger = logging.getLogger(__name__)
_fanouts = WeakKeyDictionary()
CLOSE_TIMEOUT = 3


def active_symbols_from_topics(topics):
    """Symbols a client is actively viewing, from kline subscription topics."""
    symbols = set()
    for topic in topics:
        parts = topic.rsplit(":", 2)
        if len(parts) != 3 or not parts[1]:
            continue
        if parts[0].rsplit(":", 1)[-1] != "market.kline":
            continue
        symbols.add(parts[1])
    return symbols


class FanoutError(Exception):
    def __init__(self, reason):
        self.reason = reason


class Subscription:
    def __init__(self, owner, queue, accepts):
        self.owner, self.queue, self.accepts = owner, queue, accepts
        self.topics = set()
        self.expand_ticker_batch = True
        self._equity_renewed = None
        self.failure = asyncio.get_running_loop().create_future()

    def fail(self, reason):
        if not self.failure.done():
            self.failure.set_result(reason)

    def enqueue(self, wire, payload):
        if payload.get("channel") == "market.ticker.batch" and self.expand_ticker_batch:
            for item in payload.get("data", {}).get("items", []):
                if not isinstance(item, dict):
                    continue
                expanded = {**payload, "channel": "market.ticker", "data": item}
                if not self.accepts(expanded):
                    continue
                expanded_wire = json.dumps(expanded, separators=(",", ":"))
                self._enqueue_wire(expanded_wire, expanded)
            return
        self._enqueue_wire(wire, payload)

    def _enqueue_wire(self, wire, payload):
        put_event = getattr(self.queue, "put_event", None)
        if put_event is not None:
            data = payload.get("data") or {}
            put_event(wire, channel=payload.get("channel"), symbol=data.get("symbol"))
            return
        # Isolated fanout tests use a plain asyncio.Queue, which keeps the
        # existing one-argument queue contract.
        self.queue.put_nowait(wire)

    async def update(self, topics, timeout=3):
        await self.owner.change(self, set(topics), timeout)

    async def renew_equity(self):
        symbols = {topic.rsplit(":", 2)[1] for topic in self.topics if ":equity.kline:" in topic}
        if not symbols or self.owner._client is None:
            return
        now = int(time.time())
        if self._equity_renewed and self._equity_renewed[0] == symbols and now - self._equity_renewed[1] < 25:
            return
        try:
            await self.owner._client.zadd(EQUITY_VIEWERS, dict.fromkeys(symbols, now))
            self._equity_renewed = (symbols, now)
        except redis.RedisError:
            logger.warning("Equity viewer renewal deferred")

    async def close(self):
        await self.owner.detach(self)


class MarketFanout:
    def __init__(self):
        self._members = set()
        self._routes = {}
        self._lock = asyncio.Lock()
        self._changed = asyncio.Event()
        self._requested, self._applied = set(), set()
        self._client = self._pubsub = self._reader = None
        self._failure = None
        self.closed = False

    async def attach(self, queue, accepts, timeout=3):
        member = Subscription(self, queue, accepts)
        try:
            await self.change(member, set(), timeout, attach=True)
        except BaseException:
            await member.close()
            raise
        return member

    async def change(self, member, topics, timeout, *, attach=False):
        # A departing socket must not cancel a half-written Redis subscription.
        # Complete the bounded change under the lock; detach reconciles after it.
        task = asyncio.create_task(self._change(member, topics, timeout, attach))
        try:
            await asyncio.shield(task)
        except asyncio.CancelledError:
            task.add_done_callback(lambda done: None if done.cancelled() else done.exception())
            raise

    async def _change(self, member, topics, timeout, attach):
        async with self._lock:
            if self.closed or self._failure:
                raise FanoutError(self._failure or "cancelled")
            if attach:
                self._members.add(member)
            elif member not in self._members:
                raise FanoutError("cancelled")
            member.topics = topics
            await self._mark_active(member)
            try:
                async with asyncio.timeout(timeout):
                    if self._reader is None:
                        self._client = redis.Redis.from_url(settings.MARKET_REDIS_URL, socket_connect_timeout=3)
                        self._pubsub = self._client.pubsub()
                        await self._pubsub.subscribe(BUS_CHANNEL)
                        self._requested.add(BUS_CHANNEL)
                        self._reader = asyncio.create_task(self._receive())
                    await self._reconcile(timeout)
            except TimeoutError:
                self._fail("subscription_timeout")
                raise FanoutError("subscription_timeout") from None
            except redis.RedisError:
                self._fail("redis_error")
                raise FanoutError("redis_error") from None

    async def _mark_active(self, member):
        if self._client is None:
            return
        symbols = active_symbols_from_topics(member.topics)
        if not symbols:
            return
        try:
            now = int(time.time())
            async with self._client.pipeline() as pipe:
                for symbol in symbols:
                    pipe.zadd(ACTIVE_SYMBOLS_KEY, {symbol: now})
                pipe.zremrangebyscore(ACTIVE_SYMBOLS_KEY, 0, now - ACTIVE_SYMBOLS_WINDOW)
                await pipe.execute()
        except Exception:
            # Best-effort viewer hint; a failed write must never break a subscription.
            pass

    async def _reconcile(self, timeout):
        self._routes = {}
        for member in self._members:
            for topic in member.topics:
                self._routes.setdefault(topic, set()).add(member)
        desired = {BUS_CHANNEL, *self._routes}
        try:
            async with asyncio.timeout(timeout):
                added, removed = desired - self._requested, self._requested - desired
                if added:
                    await self._pubsub.psubscribe(*sorted(added))
                if removed:
                    await self._pubsub.punsubscribe(*sorted(removed))
                self._requested = desired
                while self._applied != desired:
                    if self._failure:
                        raise FanoutError(self._failure)
                    self._changed.clear()
                    await self._changed.wait()
        except TimeoutError:
            self._fail("subscription_timeout")
            raise FanoutError("subscription_timeout") from None
        if self._failure:
            raise FanoutError(self._failure)

    async def detach(self, member):
        async with self._lock:
            self._members.discard(member)
            member.fail("client_disconnect")
            if not self._members:
                await self._close_locked()
            elif not self.closed and not self._failure:
                try:
                    await self._reconcile(CLOSE_TIMEOUT)
                except redis.RedisError:
                    self._fail("redis_error")
                except FanoutError:
                    pass

    def _fail(self, reason):
        self._failure = self._failure or reason
        self._changed.set()
        for member in self._members:
            member.fail(self._failure)

    async def _receive(self):
        try:
            while True:
                incoming = await self._pubsub.get_message(ignore_subscribe_messages=False, timeout=1)
                if incoming is None:
                    continue
                kind = incoming.get("type") if isinstance(incoming, dict) else None
                if kind in {"subscribe", "psubscribe", "unsubscribe", "punsubscribe"}:
                    topic = self._text(incoming["channel"])
                    if kind in {"subscribe", "psubscribe"}:
                        self._applied.add(topic)
                    else:
                        self._applied.discard(topic)
                    self._changed.set()
                elif kind in {"message", "pmessage"}:
                    self._dispatch(incoming)
                    # Buffered Redis reads may complete without suspending. Let
                    # healthy senders drain before a burst fills their queues.
                    await asyncio.sleep(0)
        except redis.RedisError:
            # Preserve the existing reconnect + snapshot recovery boundary.
            # Continuing silently after Redis reconnect could hide lost events.
            self._fail("redis_error")
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.warning("Market fanout reader stopped unexpectedly (%s)", type(exc).__name__)
            self._fail("internal_error")

    @staticmethod
    def _text(value):
        return value.decode("utf-8") if isinstance(value, bytes) else value

    def _dispatch(self, incoming):
        topic = self._text(incoming.get("channel", BUS_CHANNEL))
        # subscription_topics permits wildcards only for symbol and interval.
        # Four lookups replace a scan of every connection's topic collection.
        parts = topic.rsplit(":", 2)
        patterns = {topic}
        if len(parts) == 3:
            prefix, symbol, interval = parts
            patterns.update((f"{prefix}:*:{interval}", f"{prefix}:{symbol}:*", f"{prefix}:*:*"))
        if incoming["type"] == "pmessage":
            # Redis delivers once per matching pattern. Use one active pattern
            # as the owner, including during subscribe/unsubscribe transitions.
            matching = patterns.intersection(self._applied)
            if not matching or self._text(incoming["pattern"]) != min(matching):
                return
        candidates = self._members if topic == BUS_CHANNEL else set().union(
            *(self._routes.get(pattern, ()) for pattern in patterns))
        recipients = [member for member in candidates if not member.failure.done()]
        if not recipients:
            return
        try:
            wire = self._text(incoming["data"])
            payload = json.loads(wire)
            if not isinstance(payload, dict):
                raise ValueError("Invalid event")
            if any(key.startswith("_") for key in payload):
                wire = json.dumps({key: value for key, value in payload.items() if not key.startswith("_")},
                                  separators=(",", ":"))
        except (ValueError, TypeError, KeyError, AttributeError) as exc:
            logger.warning("Market fanout invalid event on topic=%s (%s); failing %d recipients",
                           topic, type(exc).__name__, len(recipients))
            for member in recipients:
                member.fail("invalid_event")
            return
        for member in recipients:
            try:
                # Filter the original envelope, before stripping private identity.
                if member.accepts(payload):
                    member.enqueue(wire, payload)
            except asyncio.QueueFull:
                member.fail("slow_consumer")
            except (ValueError, TypeError, KeyError, AttributeError):
                member.fail("invalid_event")
            except Exception:
                member.fail("internal_error")

    async def close(self):
        async with self._lock:
            self._fail("cancelled")
            await self._close_locked()

    async def _close_locked(self):
        if self.closed:
            return
        self.closed = True
        if self._reader is not None:
            self._reader.cancel()
            await asyncio.gather(self._reader, return_exceptions=True)
        for resource in (self._pubsub, self._client):
            if resource is not None:
                try:
                    async with asyncio.timeout(CLOSE_TIMEOUT):
                        await resource.aclose()
                except (Exception, asyncio.CancelledError):
                    pass
        self._members.clear()
        self._routes.clear()
        loop = asyncio.get_running_loop()
        if _fanouts.get(loop) is self:
            del _fanouts[loop]


def get_fanout():
    loop = asyncio.get_running_loop()
    current = _fanouts.get(loop)
    if current is None or current.closed or current._failure:
        current = _fanouts[loop] = MarketFanout()
    return current


async def close_fanout():
    current = _fanouts.get(asyncio.get_running_loop())
    if current is not None:
        await current.close()
