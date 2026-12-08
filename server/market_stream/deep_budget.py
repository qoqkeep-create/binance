"""Shared FIFO for discretionary historical repairs on the signal collector."""
import threading
import time

from django.conf import settings
from django.core.cache import cache
from redis.exceptions import RedisError

PAGE_INTERVAL = 1 if settings.MARKET_PROVIDER == "bitget" else 8
KEY = "market:signal:deep-budget:v2"
_STATE_TTL = 7200
_HEAD_GRACE = 30
_local_lock = threading.Lock()

# Keep queue operations O(log N). A single script decides admission for all workers;
# an expired or deleted DB task is also discarded by the normal queue consumer.
_REDIS_GATE = """
local op, member, now = ARGV[1], ARGV[2], tonumber(ARGV[3])
if op == 'cancel' then
    redis.call('ZREM', KEYS[1], member)
    if redis.call('HGET', KEYS[4], 'member') == member then redis.call('DEL', KEYS[4]) end
    return ''
end
local next_at = tonumber(redis.call('GET', KEYS[2]) or '0')
local head = redis.call('ZRANGE', KEYS[1], 0, 0)[1]
if head and now >= next_at then
    local seen = redis.call('HMGET', KEYS[4], 'member', 'until')
    if seen[1] == head and now >= tonumber(seen[2]) then
        redis.call('ZREM', KEYS[1], head)
        head = redis.call('ZRANGE', KEYS[1], 0, 0)[1]
        redis.call('DEL', KEYS[4])
        seen = {}
    end
    if head and seen[1] ~= head then
        redis.call('HSET', KEYS[4], 'member', head, 'until', now + tonumber(ARGV[5]))
        redis.call('EXPIRE', KEYS[4], ARGV[6])
    end
end
if op == 'prefer' then
    if now < next_at or not head then return '' end
    local last = tonumber(redis.call('GET', KEYS[5]) or '-2')
    if now < last + 1 then return '' end
    redis.call('SET', KEYS[5], tostring(now), 'EX', 2)
    return head
end
if now < next_at or (head and head ~= member) then
    if not redis.call('ZSCORE', KEYS[1], member) then
        redis.call('ZADD', KEYS[1], redis.call('INCR', KEYS[3]), member)
        redis.call('EXPIRE', KEYS[1], ARGV[6])
        redis.call('EXPIRE', KEYS[3], ARGV[6])
    end
    return 'wait'
end
if op == 'claim' then
    redis.call('SET', KEYS[2], tostring(now + tonumber(ARGV[4])), 'EX', ARGV[6])
    redis.call('ZREM', KEYS[1], member)
    redis.call('DEL', KEYS[4])
end
return ''
"""


class Deferred(Exception):
    def __init__(self, delay):
        self.delay = delay


def _local_gate(op, member, now):
    """Single-process development cache. Production uses the atomic Redis queue."""
    with _local_lock:
        queue, next_at, head, until, dispatch = cache.get(KEY, ([], 0, "", 0, -2))
        reply = ""
        if op == "cancel":
            if member in queue:
                queue.remove(member)
            if head == member:
                head = ""
        else:
            if queue and now >= next_at:
                if queue[0] == head and now >= until:
                    queue.pop(0)
                    head = ""
                if queue and head != queue[0]:
                    head, until = queue[0], now + _HEAD_GRACE
            if op == "prefer":
                if queue and now >= next_at and now >= dispatch + 1:
                    reply, dispatch = queue[0], now
            elif now < next_at or (queue and queue[0] != member):
                if member not in queue:
                    queue.append(member)
                reply = "wait"
            elif op == "claim":
                if queue:
                    queue.pop(0)
                head, next_at = "", now + PAGE_INTERVAL
        cache.set(KEY, (queue, next_at, head, until, dispatch), _STATE_TTL)
        return reply


def _gate(op, member, now):
    client = getattr(cache, "client", None)
    if client is None:
        return _local_gate(op, member, now)
    redis = client.get_client(write=True)
    keys = [cache.make_key(f"{KEY}:{part}") for part in ("queue", "next", "ticket", "head", "dispatch")]
    result = redis.register_script(_REDIS_GATE)(keys=keys, args=[op, member, now, PAGE_INTERVAL, _HEAD_GRACE, _STATE_TTL])
    return result.decode() if isinstance(result, bytes) else result


def _member(task):
    return str(task.pk) if task.pk is not None else f"@{task.symbol}:{task.interval}"


def _quiet_delay(now):
    phase = now % 900
    return (90 - phase) % 900 if phase >= 890 or phase < 90 else 0


def reserve(task, *, claim=False):
    """Check eligibility first, then claim only when a real deep page is needed."""
    now = time.time()
    quiet = _quiet_delay(now)
    if quiet:
        # Keep checking the same maintenance job's recent tail during the quiet window.
        raise Deferred(min(PAGE_INTERVAL, quiet))
    try:
        waiting = _gate("claim" if claim else "check", _member(task), now)
    except RedisError:
        raise Deferred(PAGE_INTERVAL) from None
    if waiting:
        raise Deferred(PAGE_INTERVAL)


def preferred_task_id():
    """Nominate the oldest waiter for a primary-key wakeup when a slot is free."""
    now = time.time()
    if _quiet_delay(now):
        return None
    try:
        member = _gate("prefer", "", now)
    except RedisError:
        return None
    return int(member) if member and member.isdecimal() else None


def cancel_id(member):
    try:
        _gate("cancel", str(member), time.time())
    except RedisError:
        pass


def cancel(task):
    cancel_id(_member(task))
