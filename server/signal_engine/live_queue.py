"""Cross-process wakeups for closed candles. SQL candles and cursors survive lost hints."""
import threading
import time
from functools import lru_cache

from django.core.cache import cache
from redis import ConnectionPool, Redis
from redis.backoff import NoBackoff
from redis.exceptions import RedisError
from redis.retry import Retry

KEY = "signal:live:ready:v1"
SCOPE_CHANGED = ("", "scope")
_lock = threading.Lock()
_offline_until = 0


@lru_cache(maxsize=4)
def _short_client(pool):
    options = dict(pool.connection_kwargs, socket_connect_timeout=0.2, socket_timeout=0.2,
                   retry=Retry(NoBackoff(), 0), retry_on_timeout=False, retry_on_error=[])
    return Redis(connection_pool=ConnectionPool(connection_class=pool.connection_class,
                                               max_connections=8, **options))


def _client(client):
    return _short_client(client.get_client(write=True).connection_pool)


def read_cache(key):
    """Read existing Django-encoded config via the same bounded Redis connection."""
    client = getattr(cache, "client", None)
    if client is None:
        return cache.get(key)
    value = _client(client).get(cache.make_key(key))
    return client.decode(value) if value is not None else None


def enqueue(series):
    global _offline_until
    if time.monotonic() < _offline_until:
        return
    now = time.time()
    members = {f"{interval}:{symbol}": (0 if (symbol, interval) == SCOPE_CHANGED else now) for symbol, interval in series}
    if not members:
        return
    try:
        client = getattr(cache, "client", None)
        if client is not None:
            _client(client).zadd(cache.make_key(KEY), members, nx=True)
        else:
            with _lock:
                queue = cache.get(KEY, {})
                for member, score in members.items():
                    queue.setdefault(member, score)
                cache.set(KEY, queue, timeout=None)
    except RedisError:
        # The independent SQL reconciliation also handles process death after commit.
        _offline_until = time.monotonic() + 2


def take(limit):
    global _offline_until
    if time.monotonic() < _offline_until:
        return None
    try:
        client = getattr(cache, "client", None)
        if client is not None:
            rows = _client(client).zpopmin(cache.make_key(KEY), count=limit)
            members = [key.decode() if isinstance(key, bytes) else key for key, _ in rows]
        else:
            with _lock:
                queue = cache.get(KEY, {})
                members = sorted(queue, key=queue.get)[:limit]
                if members:
                    for member in members:
                        del queue[member]
                    cache.set(KEY, queue, timeout=None)
    except RedisError:
        _offline_until = time.monotonic() + 2
        return None
    return [(symbol, interval) for interval, symbol in (member.split(":", 1) for member in members)]
