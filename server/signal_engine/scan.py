"""后台形态识别使用日本本地行情。"""

import logging
import time

logger = logging.getLogger(__name__)


def run_pattern_scan():
    from signal_engine import ema, patterns

    scope = ema.load_config()["scope"]
    now_ms = int(time.time() * 1000)
    live_since, symbol_starts = patterns.monitored_symbols(ema._scope_symbols(scope) or (), now_ms)
    counts = {interval: patterns.scan_interval(interval, live_since=live_since, now_ms=now_ms, symbol_starts=symbol_starts)
              for interval in ema.INTERVALS}
    logger.info("形态扫描完成 scope=%s new_signals=%s", scope, counts)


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
        self.config_check = 0
        self.last_check = None
        self.redis_down = False

    def refresh(self, now_ms, *, reconcile=True):
        from django.conf import settings
        from redis.exceptions import RedisError
        from market_stream.catalog import business_universe
        from market_stream.models import MarketSymbol
        from signal_engine import ema, live_queue, patterns
        scope = self.scope
        if not self.redis_down:
            try:
                scope = ema.load_config(read=live_queue.read_cache)["scope"]
            except RedisError:
                scope = None
        available = MarketSymbol.objects.filter(active=True, quote_asset=settings.MARKET_QUOTE_ASSET)
        if scope is None:
            # During an outage preserve the last committed scope across restarts.
            starts = patterns._monitor(now_ms).symbol_starts
            symbols = tuple(starts) if starts is not None else business_universe(available.values_list("symbol", flat=True))
        elif scope == "pinned":
            symbols = available.filter(symbol__in=ema._scope_symbols(scope)).values_list("symbol", flat=True)
        else:
            symbols = business_universe(available.values_list("symbol", flat=True))
        self.scope = scope
        previous = self.starts
        self.live_since, self.starts = patterns.monitored_symbols(symbols, now_ms)
        check = self.starts if reconcile else {s: start for s, start in self.starts.items() if previous.get(s) != start}
        if reconcile:
            self.last_check = time.monotonic()
            self.next_check = self.last_check + max(1, settings.SIGNAL_RECONCILE_SECONDS)
        if not check:
            return
        for interval in ema.INTERVALS:
            for symbol in patterns.pending_series(interval, self.live_since, check, now_ms):
                self.ready.setdefault((symbol, interval), None)

    def step(self):
        from itertools import islice
        from signal_engine import live_queue, patterns, ema
        from redis.exceptions import RedisError
        now_ms = int(time.time() * 1000)
        clock = time.monotonic()
        hints = live_queue.take(self.BATCH)
        offline = hints is None
        if offline != self.redis_down:
            logger.warning("实时收线 Redis %s", "不可用；按数据库游标补查" if offline else "已恢复")
            self.redis_down = offline
        hints = hints or ()
        reconcile = (clock >= self.next_check or self.last_check is None
                     or (offline and clock >= self.last_check + 30))
        scope_changed = live_queue.SCOPE_CHANGED in hints
        if not offline and clock >= self.config_check:
            self.config_check = clock + 30
            try:
                scope_changed |= self.scope != ema.load_config(read=live_queue.read_cache)["scope"]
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
        for key in list(islice(self.ready, self.BATCH)):
            del self.ready[key]
            symbol, interval = key
            if symbol not in self.starts or interval not in ema.INTERVALS:
                self.failures.pop(key, None)
                continue
            retry_at, attempts = self.failures.get(key, (0, 0))
            if retry_at > clock:
                continue
            worked = True
            try:
                hits, retry = patterns.advance_symbol(symbol, interval, now_ms=now_ms,
                                                     live_since=self.live_since, observing_since=self.starts[symbol])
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
