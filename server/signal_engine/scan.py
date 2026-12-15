"""后台形态识别使用日本本地行情。"""

import logging
import time

from signal_engine.constants import ACTIVE_SIGNAL_TYPES, EMA_CROSS_TYPE, RULE_INTERVALS

logger = logging.getLogger(__name__)


def run_pattern_scan(signal_type=EMA_CROSS_TYPE):
    from redis.exceptions import RedisError
    from signal_engine import monitor_targets, patterns

    try:
        scope = monitor_targets.read_selection(signal_type)
    except RedisError:
        return
    if scope is None:
        return
    now_ms = int(time.time() * 1000)
    live_since, symbol_starts = patterns.monitored_symbols(_eligible_symbols(scope), now_ms, signal_type=signal_type)
    counts = {interval: patterns.scan_interval(interval, live_since=live_since, now_ms=now_ms, symbol_starts=symbol_starts, signal_type=signal_type)
              for interval in RULE_INTERVALS[signal_type]}
    logger.info("形态扫描完成 symbols=%s new_signals=%s", len(symbol_starts), counts)


def _eligible_symbols(scope):
    from signal_engine import ema
    if isinstance(scope, str):
        return ema._scope_symbols(scope)
    return set(ema._scope_symbols("all")).intersection(scope) if scope else set()


class LiveScanner:
    """Single bounded consumer. SQL reconciliation runs even if Redis never delivers a hint."""
    BATCH = 16
    STEP_SECONDS = 0.4

    def __init__(self, signal_type=EMA_CROSS_TYPE):
        self.signal_type = signal_type
        self.intervals = RULE_INTERVALS[signal_type]
        self.ready = {}
        self.failures = {}
        self.delayed = {}
        self.live_since = None
        self.starts = {}
        self.next_check = 0
        self.scope = None
        self.config_check = 0
        self.last_check = None
        self.redis_down = False

    def refresh(self, now_ms, *, reconcile=True):
        from django.conf import settings
        from redis.exceptions import RedisError
        from signal_engine import ema, monitor_targets, patterns
        scope = None
        if not self.redis_down:
            try:
                scope = monitor_targets.read_selection(self.signal_type)
            except RedisError:
                pass
        self.scope = scope
        previous = self.starts
        if scope is None:
            monitor = patterns._monitor(now_ms, signal_type=self.signal_type)
            self.live_since = monitor.started_at_ms
            # A missing account snapshot pauses processing without turning a
            # temporary outage into an explicit removal from the watch pool.
            allowed = set() if settings.SIGNAL_MONITOR_SOURCE_URL else set(ema._scope_symbols("all"))
            self.starts = {
                symbol: start for symbol, start in (monitor.symbol_starts or {}).items()
                if symbol in allowed
            }
        else:
            self.live_since, self.starts = patterns.monitored_symbols(_eligible_symbols(scope), now_ms, signal_type=self.signal_type)
        check = self.starts if reconcile else {s: start for s, start in self.starts.items() if previous.get(s) != start}
        if reconcile:
            self.last_check = time.monotonic()
            self.next_check = self.last_check + max(1, settings.SIGNAL_RECONCILE_SECONDS)
        if not check:
            return
        for interval in self.intervals:
            for symbol in patterns.pending_series(interval, self.live_since, check, now_ms, signal_type=self.signal_type):
                self.ready.setdefault((symbol, interval), None)

    def step(self):
        from signal_engine import live_queue
        return self.process(live_queue.take(self.BATCH))

    def process(self, hints):
        from itertools import islice
        from market_stream.catalog import published_universe
        from signal_engine import live_queue, monitor_targets, patterns
        from redis.exceptions import RedisError
        now_ms = int(time.time() * 1000)
        clock = time.monotonic()
        offline = hints is None
        redis_changed = offline != self.redis_down
        if redis_changed:
            logger.warning("实时收线 Redis %s", "不可用；按数据库游标补查" if offline else "已恢复")
            self.redis_down = offline
        hints = hints or ()
        reconcile = (clock >= self.next_check or self.last_check is None
                     or (offline and clock >= self.last_check + 30))
        scope_changed = redis_changed or live_queue.SCOPE_CHANGED in hints
        if not offline and clock >= self.config_check:
            self.config_check = clock + 10
            try:
                scope_changed |= self.scope != monitor_targets.read_selection(self.signal_type)
            except RedisError:
                pass
        if reconcile or scope_changed:
            self.refresh(now_ms, reconcile=reconcile)
        for key, due in list(self.delayed.items()):
            if clock >= due:
                self.ready.setdefault(key, None)
                del self.delayed[key]
        for key in hints:
            if key == live_queue.SCOPE_CHANGED or key[1] not in self.intervals:
                continue
            self.delayed.pop(key, None)
            self.ready.setdefault(key, None)
        for key, (retry_at, _) in list(self.failures.items()):
            if clock >= retry_at:
                self.ready.setdefault(key, None)
        deadline = time.monotonic() + self.STEP_SECONDS
        worked = False
        batch = list(islice(self.ready, self.BATCH))
        allowed = set(published_universe()) if batch else set()
        for key in batch:
            del self.ready[key]
            symbol, interval = key
            if symbol not in allowed or symbol not in self.starts or interval not in self.intervals:
                self.failures.pop(key, None)
                continue
            retry_at, attempts = self.failures.get(key, (0, 0))
            if retry_at > clock:
                continue
            worked = True
            try:
                hits, retry = patterns.advance_symbol(symbol, interval, now_ms=now_ms,
                                                     live_since=self.live_since, observing_since=self.starts[symbol],
                                                     signal_type=self.signal_type)
                self.failures.pop(key, None)
                if retry == 0:
                    self.ready[key] = None
                elif retry is not None:
                    self.delayed[key] = clock + retry
                if hits:
                    logger.info("实时收线识别 symbol=%s interval=%s new_signals=%s", symbol, interval, hits)
            except Exception:
                attempts = min(6, attempts + 1)
                self.failures[key] = (clock + min(60, 2 ** attempts), attempts)
                logger.exception("实时收线等待重试 symbol=%s interval=%s", symbol, interval)
            if time.monotonic() >= deadline:
                break
        return worked or bool(self.ready)


class LiveRuleGroup:
    """Pop a close once and deliver it to every rule, even when another rule has work."""

    def __init__(self):
        self.scanners = [LiveScanner(kind) for kind in ACTIVE_SIGNAL_TYPES]
        self.redis_down = False

    def step(self):
        from signal_engine import live_queue
        hints = live_queue.take(LiveScanner.BATCH)
        self.redis_down = hints is None
        worked = False
        for scanner in self.scanners:
            worked |= scanner.process(hints)
        return worked
