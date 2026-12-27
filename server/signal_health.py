"""Minimal health probes used by the signal-module containers.

This file deliberately does not import Django.  The market and scheduler
checks read the same cache keys written by the workers, while the API check
uses the already running loopback HTTP server.
"""

import http.client
import os
import pickle
import sys
import time
from datetime import datetime, timezone

from redis import Redis
from redis.backoff import NoBackoff
from redis.exceptions import RedisError
from redis.retry import Retry


_HEARTBEAT_MAX_AGE_MS = 120_000


def _key(name):
    prefix = os.getenv("CACHE_KEY_PREFIX", "trade-integrated")
    version = os.getenv("CACHE_VERSION", "1")
    return f"{prefix}:{version}:{name}"


def _redis():
    return Redis.from_url(
        os.getenv("REDIS_URL", "redis://redis:6379/0"),
        socket_connect_timeout=0.2,
        socket_timeout=0.2,
        retry=Retry(NoBackoff(), retries=0),
        retry_on_timeout=False,
        decode_responses=False,
    )


def _value(raw):
    if raw is None:
        return None
    try:
        return int(raw)
    except (TypeError, ValueError):
        pass
    try:
        return pickle.loads(raw)
    except (pickle.PickleError, EOFError, TypeError, ValueError):
        try:
            return raw.decode("utf-8")
        except (AttributeError, UnicodeDecodeError):
            return None


def _timestamp_ms(value):
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return int(value)
    if isinstance(value, str):
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
            return int(parsed.timestamp() * 1000)
        except ValueError:
            return None
    return None


def _fresh(value, pttl, now_ms=None):
    stamp = _timestamp_ms(value)
    now_ms = int(time.time() * 1000) if now_ms is None else now_ms
    return stamp is not None and 0 <= now_ms - stamp <= _HEARTBEAT_MAX_AGE_MS and pttl > 0


def check_worker(component, *, client=None, now_ms=None):
    keys = {
        "market": ("market:collector:heartbeat", "market:collector:last_message"),
        "scheduler": ("ops:signal-scheduler:heartbeat",),
        "trading-scheduler": ("ops:scheduler:heartbeat",),
        "worker": ("mobile:worker:heartbeat",),
    }
    if component not in keys:
        raise ValueError(component)
    try:
        client = _redis() if client is None else client
        pipe = client.pipeline(transaction=False)
        for name in keys[component]:
            pipe.get(_key(name))
            pipe.pttl(_key(name))
        values = pipe.execute()
    except (RedisError, OSError, TimeoutError):
        return False
    except Exception:
        return False
    if any(not _fresh(_value(values[index]), values[index + 1], now_ms) for index in range(0, len(values), 2)):
        return False
    return True


def check_api(*, host=None, port=None):
    host = host or os.getenv("HEALTH_HOST", "127.0.0.1")
    port = int(port or os.getenv("HEALTH_PORT", "8787"))
    connection = http.client.HTTPConnection(host, port, timeout=0.5)
    try:
        connection.request("GET", "/v1/health/api", headers={"Host": os.getenv("HEALTH_HOST_HEADER", "localhost")})
        response = connection.getresponse()
        response.read()
        return response.status == 200
    finally:
        connection.close()


def main(argv=None):
    args = sys.argv[1:] if argv is None else argv
    if len(args) != 1 or args[0] not in ("market", "scheduler", "trading-scheduler", "worker", "api"):
        return 2
    component = args[0]
    try:
        healthy = check_api() if component == "api" else check_worker(component)
    except Exception:
        healthy = False
    return 0 if healthy else 1


if __name__ == "__main__":
    raise SystemExit(main())
