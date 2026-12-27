"""Lightweight Redis wakeup channel for mobile_worker.

Avoids sub-second empty MySQL polling when idle while keeping dispatch latency
near-instant whenever a TradingCommand, AccountInbox, or AccountOutbox row commits.
"""
import time

from django.conf import settings
from django.db import transaction

WAKE_KEY = "integrated:mobile-worker:wake"


def _push_wake() -> None:
    if not getattr(settings, "USE_REDIS_CACHE", False):
        return
    try:
        from market_stream.bus import connection

        client = connection()
        pipe = client.pipeline(transaction=False)
        pipe.lpush(WAKE_KEY, "1")
        pipe.ltrim(WAKE_KEY, 0, 7)
        pipe.expire(WAKE_KEY, 30)
        pipe.execute()
    except Exception:
        pass


def notify_worker() -> None:
    """Schedule a best-effort Redis wake signal after the current transaction commits."""
    if not getattr(settings, "USE_REDIS_CACHE", False):
        return
    try:
        transaction.on_commit(_push_wake)
    except Exception:
        _push_wake()


def wait_for_work(timeout: float = 2.5) -> bool:
    """Block on Redis BLPOP up to `timeout` seconds; return True if woken early."""
    if not getattr(settings, "USE_REDIS_CACHE", False):
        time.sleep(min(timeout, 0.25))
        return False
    try:
        from redis import Redis

        client = Redis.from_url(
            settings.MARKET_REDIS_URL,
            socket_connect_timeout=1.0,
            socket_timeout=max(timeout + 1.0, 2.0),
            decode_responses=False,
        )
        try:
            item = client.blpop(WAKE_KEY, timeout=timeout)
            return item is not None
        finally:
            client.close()
    except Exception:
        time.sleep(min(timeout, 1.0))
        return False
