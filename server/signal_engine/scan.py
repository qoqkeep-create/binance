"""后台形态识别使用日本本地行情。"""

import logging
import time

from signal_engine.constants import REVERSAL_INTERVAL, REVERSAL_TYPE, TRIGGER_INTERVALS

logger = logging.getLogger(__name__)


def run_pattern_scan():
    from redis.exceptions import RedisError
    from signal_engine import ema, monitor_targets, patterns

    try:
        scope = monitor_targets.read_selection()
    except RedisError:
        return
    if scope is None:
        return
    now_ms = int(time.time() * 1000)
    live_since, symbol_starts = patterns.monitored_symbols(_eligible_symbols(scope), now_ms)
    counts = {interval: patterns.scan_interval(interval, live_since=live_since, now_ms=now_ms, symbol_starts=symbol_starts)
              for interval in ema.INTERVALS}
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

    def __init__(self):
        self.ready = {}
        self.failures = {}
        self.delayed = {}
        self.live_since = None
        self.starts = {}
        self.next_check = 0
        self.scope = None
        self.reversal_scope = None
        self.reversal_starts = {}
        self.reversal_since = None
        self.config_check = 0
        self.last_check = None
        self.redis_down = False

    def refresh(self, now_ms, *, reconcile=True):
        from django.conf import settings
        from redis.exceptions import RedisError
        from signal_engine import ema, monitor_targets, patterns
        scope = reversal_scope = None
        if not self.redis_down:
            try:
                scope = monitor_targets.read_selection()
                if REVERSAL_INTERVAL in TRIGGER_INTERVALS:
                    reversal_scope = monitor_targets.read_selection(REVERSAL_TYPE)
            except RedisError:
                pass
        self.scope = scope
        self.reversal_scope = reversal_scope
        previous = self.starts
        previous_reversal = self.reversal_starts
        if scope is None:
            monitor = patterns._monitor(now_ms)
            self.live_since = monitor.started_at_ms
            # A missing account snapshot pauses processing without turning a
            # temporary outage into an explicit removal from the watch pool.
            allowed = set() if settings.SIGNAL_MONITOR_SOURCE_URL else set(ema._scope_symbols("all"))
            self.starts = {
                symbol: start for symbol, start in (monitor.symbol_starts or {}).items()
                if symbol in allowed
            }
        else:
            self.live_since, self.starts = patterns.monitored_symbols(_eligible_symbols(scope), now_ms)
        self.reversal_starts = {}
        if REVERSAL_INTERVAL in TRIGGER_INTERVALS and reversal_scope is not None and (settings.SIGNAL_MONITOR_SOURCE_URL or settings.MARKET_PROVIDER == "bitget"):
            from signal_engine.models import PatternMonitoringStart
            if reversal_scope or self.reversal_since is not None or PatternMonitoringStart.objects.filter(signal_type=REVERSAL_TYPE).exists():
                self.reversal_since, self.reversal_starts = patterns.monitored_symbols(
                    _eligible_symbols(reversal_scope), now_ms, REVERSAL_INTERVAL)
        check = self.starts if reconcile else {s: start for s, start in self.starts.items() if previous.get(s) != start}
        if reconcile:
            self.last_check = time.monotonic()
            self.next_check = self.last_check + max(1, settings.SIGNAL_RECONCILE_SECONDS)
        reversal_check = self.reversal_starts if reconcile else {
            s: start for s, start in self.reversal_starts.items() if previous_reversal.get(s) != start}
        for interval in TRIGGER_INTERVALS:
            starts, since = (reversal_check, self.reversal_since) if interval == REVERSAL_INTERVAL else (check, self.live_since)
            if not starts:
                continue
            for symbol in patterns.pending_series(interval, since, starts, now_ms):
                self.ready.setdefault((symbol, interval), None)

    def step(self):
        from itertools import islice
        from market_stream.catalog import published_universe
        from signal_engine import live_queue, monitor_targets, patterns
        from redis.exceptions import RedisError
        now_ms = int(time.time() * 1000)
        clock = time.monotonic()
        hints = live_queue.take(self.BATCH)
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
                scope_changed |= self.scope != monitor_targets.read_selection()
                if REVERSAL_INTERVAL in TRIGGER_INTERVALS:
                    scope_changed |= self.reversal_scope != monitor_targets.read_selection(REVERSAL_TYPE)
            except RedisError:
                pass
        if reconcile or scope_changed:
            self.refresh(now_ms, reconcile=reconcile)
        for key, due in list(self.delayed.items()):
            if clock >= due:
                self.ready.setdefault(key, None)
                del self.delayed[key]
        for key in hints:
            if key == live_queue.SCOPE_CHANGED:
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
            starts, since = ((self.reversal_starts, self.reversal_since) if interval == REVERSAL_INTERVAL
                             else (self.starts, self.live_since))
            if symbol not in allowed or symbol not in starts or interval not in TRIGGER_INTERVALS:
                self.failures.pop(key, None)
                continue
            retry_at, attempts = self.failures.get(key, (0, 0))
            if retry_at > clock:
                continue
            worked = True
            try:
                hits, retry = patterns.advance_symbol(symbol, interval, now_ms=now_ms,
                                                     live_since=since, observing_since=starts[symbol])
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
