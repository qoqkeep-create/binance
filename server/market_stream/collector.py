"""One market collector per environment; HTTP and WebSocket workers share Redis."""
import asyncio
import json
import logging
import os
import time

from django.conf import settings
from django.core.cache import cache
from redis.exceptions import RedisError
from websockets.asyncio.client import connect

from market_stream import equity_live, equity_perps, equity_ranking, repair, service, upstream
from market_stream.catalog import published_universe, refresh_market_caps
from market_stream.collection import collection_symbols, publish_collection
from market_stream.core import INTERVAL_MS, PREWARM_INTERVALS, normalize_kline
from market_stream.retention import purge_old_candles, purge_outside_universe

log = logging.getLogger(__name__)
MAX_PENDING_CLOSED = 10000
LIVE_FLUSH_COALESCE_SECONDS = 0.15
TICKER_FLUSH_COALESCE_SECONDS = 0.25
BACKFILL_IDLE_SLEEP_SECONDS = 5.0


class MarketCollector:
    def __init__(self):
        self.pending = {}
        self.ticker_pending = {}
        self.closed_pending = {}
        self.closed_overflow = 0
        self.live_ready = asyncio.Event()
        self.closed_ready = asyncio.Event()
        self.tickers_ready = asyncio.Event()
        self.warm_ready = asyncio.Event()
        self.symbols = []
        self.symbol_set = set()
        self.last_seen_written = 0

    def accept(self, candle):
        if candle["closed"]:
            key = (candle["symbol"], candle["interval"], candle["openTime"])
            self.closed_pending[key] = candle
            if len(self.closed_pending) > MAX_PENDING_CLOSED:
                self.closed_pending.pop(next(iter(self.closed_pending)))
                self.closed_overflow += 1
            self.closed_ready.set()
        else:
            key = (candle["symbol"], candle["interval"])
            previous = self.pending.get(key)
            if not previous or (candle["openTime"], candle["eventTime"]) >= (previous["openTime"], previous["eventTime"]):
                self.pending[key] = candle
                self.live_ready.set()

    async def consume(self, streams, *, receiver=None):
        url = settings.MARKET_WS_URL.rstrip("/") + "/stream?streams=" + "/".join(streams)
        attempt = 0
        while True:
            wait = await asyncio.to_thread(upstream.reserve_connection)
            if wait > 0:
                await asyncio.sleep(min(wait, 60))
                continue
            connected_at = None
            try:
                async with connect(url, ping_interval=20, ping_timeout=20, open_timeout=15,
                                   max_size=4_000_000, max_queue=64, proxy=os.getenv("MARKET_WS_PROXY") or None) as socket:
                    connected_at = time.monotonic()
                    try:
                        # Spread rotations before Binance's 24h connection expiry.
                        async with asyncio.timeout(upstream.rotation_seconds()):
                            if receiver:
                                return await receiver(socket)
                            await self.receive_messages(socket)
                    except TimeoutError:
                        log.info("Market stream rotating before expiry")
                        attempt = 0
                        continue
                    raise ConnectionError("Market stream ended")
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                # Brief handshakes must not reset the retry delay in an outage.
                if connected_at is not None and time.monotonic() - connected_at >= 60:
                    attempt = 0
                attempt += 1
                cooldown = await asyncio.to_thread(upstream.defer_handshake, exc)
                delay = max(cooldown, upstream.reconnect_delay(attempt))
                log.warning("Market stream disconnected (%s); retry in %.1fs", type(exc).__name__, delay)
                await asyncio.sleep(delay)

    async def receive_messages(self, socket):
        async for message in socket:
            try:
                data = json.loads(message).get("data")
                if data and time.monotonic() - self.last_seen_written >= 1:
                    self.last_seen_written = time.monotonic()
                    await asyncio.to_thread(cache.set, "market:collector:last_message", int(time.time()*1000), 300)
                if isinstance(data, list):
                    for ticker in data:
                        self.ticker_pending[ticker["s"]] = ticker
                    self.tickers_ready.set()
                elif isinstance(data, dict) and "k" in data:
                    # The signal-only API consumes completed database bars.
                    # Its upstream connection still updates last_message above.
                    if not settings.SIGNAL_MODULE_ONLY or data["k"]["x"]:
                        candle = normalize_kline(data)
                        if candle["symbol"] in self.symbol_set:
                            self.accept(candle)
            except (ValueError, TypeError, KeyError, AttributeError):
                log.warning("Market stream invalid public event skipped")

    async def flush(self):
        while True:
            await self.live_ready.wait()
            self.live_ready.clear()
            candles, self.pending = self.pending, {}
            try:
                if candles:
                    await asyncio.to_thread(service.publish_live_batch, list(candles.values()))
            except Exception as exc:
                log.warning("Market live delivery deferred (%s)", type(exc).__name__)
            # Leading-edge coalesce: first tick delivers immediately, bursts batch every 150ms.
            if LIVE_FLUSH_COALESCE_SECONDS > 0:
                await asyncio.sleep(LIVE_FLUSH_COALESCE_SECONDS)

    async def store_closed(self):
        while True:
            await self.closed_ready.wait()
            self.closed_ready.clear()
            candles, self.closed_pending = self.closed_pending, {}
            if self.closed_overflow:
                log.warning("Market closed buffer dropped %s old entries; continuity repair will recover them", self.closed_overflow)
                self.closed_overflow = 0
            try:
                if candles:
                    await asyncio.to_thread(service.consume_batch, list(candles.values()))
            except Exception as exc:
                log.warning("Market closed storage deferred (%s); continuity repair will recover it", type(exc).__name__)

    async def flush_tickers(self):
        while True:
            await self.tickers_ready.wait()
            self.tickers_ready.clear()
            tickers, self.ticker_pending = self.ticker_pending, {}
            if not tickers:
                continue
            batch = list(tickers.values())
            try:
                await asyncio.to_thread(service.update_tickers, batch)
            except Exception as exc:
                log.warning("Market ticker delivery deferred (%s)", type(exc).__name__)
            if settings.MARKET_PROVIDER == "binance":
                try:
                    await asyncio.to_thread(equity_perps.update_tickers, batch)
                except Exception as exc:
                    log.warning("Equity ticker delivery deferred (%s)", type(exc).__name__)
            if TICKER_FLUSH_COALESCE_SECONDS > 0:
                await asyncio.sleep(TICKER_FLUSH_COALESCE_SECONDS)

    async def backfill(self, lane="history"):
        while True:
            try:
                worked = await asyncio.to_thread(repair.run_next, lane=lane, symbols=self.symbols)
            except Exception as exc:
                worked = False
                log.warning("Market repair worker deferred (%s)", type(exc).__name__)
            await asyncio.sleep(0.2 if worked else BACKFILL_IDLE_SLEEP_SECONDS)

    async def minute_gap_sweep(self):
        """Fast recent-1m healing so user-visible gaps close within minutes.

        The durable maintenance rotation still covers deep history; this loop
        only sweeps the recent window and re-aggregates the parent buckets its
        repairs complete. Bounded batches plus the shared rate-limit cooldown
        keep the maintenance worker and live sync path unharmed.
        """
        from common.binance import rate_limit_cooldown_remaining
        cursor = 0
        while True:
            symbols = sorted(self.symbols)
            if symbols and rate_limit_cooldown_remaining("futures") <= 0:
                batch = await self._sweep_batch(symbols, cursor)
                for symbol in batch:
                    try:
                        await asyncio.to_thread(service.repair_recent_minute_gaps, symbol)
                    except Exception as exc:
                        log.warning("Market minute gap sweep deferred symbol=%s (%s)",
                                    symbol, type(exc).__name__)
                cursor = (cursor + len(batch)) % len(symbols) if batch else 0
            await asyncio.sleep(service.GAP_SWEEP_INTERVAL_SECONDS)

    async def _sweep_batch(self, symbols, cursor):
        """Viewed symbols lead the batch so their gaps close within one pass."""
        try:
            active = await asyncio.to_thread(service.active_viewed_symbols)
        except Exception:
            active = []
        leading = [symbol for symbol in active if symbol in symbols]
        known = set(leading)
        rotated = symbols[cursor:] + symbols[:cursor]
        rest = [symbol for symbol in rotated if symbol not in known]
        return (leading + rest)[:service.GAP_SWEEP_BATCH_SIZE]

    async def warm(self):
        while True:
            await self.warm_ready.wait()
            self.warm_ready.clear()
            try:
                targets = await asyncio.to_thread(self._warm_targets)
            except Exception as exc:
                log.warning("Market warmup target scan deferred (%s)", type(exc).__name__)
                continue
            for symbol, interval in targets:
                try:
                    await asyncio.to_thread(service.warm_history, symbol, interval, prewarm=True)
                except Exception as exc:
                    log.warning("Market warmup deferred (%s)", type(exc).__name__)
                await asyncio.sleep(0)

    def _warm_targets(self):
        from trading.constants import PINNED_TRADING_SYMBOLS

        universe = set(self.symbols)
        viewed = [symbol for symbol in service.active_viewed_symbols() if symbol in universe]
        try:
            tickers = cache.get("market:tickers") or {}
        except RedisError:
            tickers = {}
        ranked = sorted((symbol for symbol in tickers if symbol in universe),
                        key=lambda symbol: tickers[symbol].get("quoteVolume24h", 0), reverse=True)[:20]
        targets = [(symbol, interval) for symbol in viewed for interval in PREWARM_INTERVALS]
        # Web and native charts initially open on 15m and 1h respectively.
        for symbol in dict.fromkeys([*PINNED_TRADING_SYMBOLS, *ranked]):
            if symbol in universe and symbol not in viewed:
                targets.extend([(symbol, "15m"), (symbol, "1h")])
        return targets

    async def heartbeat(self):
        while True:
            try:
                await asyncio.to_thread(cache.set, "market:collector:heartbeat", int(time.time()*1000), 30)
            except Exception as exc:
                log.warning("Market heartbeat deferred (%s)", type(exc).__name__)
            await asyncio.sleep(5)

    async def daily_ranges(self):
        from market_stream.daily_ranges import DailyRanges, POLL_SECONDS

        daily_ranges = DailyRanges()
        while True:
            try:
                await asyncio.to_thread(daily_ranges.refresh, self.symbols)
            except Exception as exc:
                log.warning("Daily market ranges refresh deferred (%s)", type(exc).__name__)
            await asyncio.sleep(POLL_SECONDS)

    async def refresh_equity_ranking(self):
        while True:
            pairs = None
            try:
                pairs = await asyncio.to_thread(cache.get, equity_perps.DIRECTORY)
                if pairs:
                    await asyncio.to_thread(equity_ranking.refresh, pairs)
            except Exception as exc:
                log.warning("Equity issuer ranking refresh deferred (%s)", type(exc).__name__)
                if pairs:
                    await asyncio.to_thread(equity_ranking.seed_fallback, pairs)
            await asyncio.sleep(300 if pairs else 5)

    async def refresh_universe(self):
        while True:
            try:
                await asyncio.to_thread(refresh_market_caps)
            except Exception as exc:
                log.warning("Market capitalization refresh deferred (%s)", type(exc).__name__)
            await asyncio.sleep(300)

    async def prune_universe(self):
        cleaned = None
        while True:
            try:
                universe = await asyncio.to_thread(published_universe)
                if universe and universe != cleaned:
                    await asyncio.to_thread(purge_outside_universe, universe)
                    cleaned = universe
            except Exception as exc:
                log.warning("Market universe cleanup deferred (%s)", type(exc).__name__)
            await asyncio.sleep(60)

    async def retention(self):
        while True:
            try:
                await asyncio.to_thread(purge_old_candles)
            except Exception as exc:
                log.warning("Market retention deferred (%s)", type(exc).__name__)
            try:
                from market_stream.retention import purge_measure_symbols
                await asyncio.to_thread(purge_measure_symbols)
            except Exception as exc:
                log.warning("Measure symbol purge deferred (%s)", type(exc).__name__)
            try:
                from market_stream.diagnostics import prune_reports
                await asyncio.to_thread(prune_reports)
            except Exception as exc:
                log.warning("Chart diagnostics retention deferred (%s)", type(exc).__name__)
            await asyncio.sleep(3600)

    async def run(self):
        streams = []
        tasks = [asyncio.create_task(worker()) for worker in (
            self.store_closed, self.backfill, self.heartbeat, self.retention,
            self.minute_gap_sweep, self.refresh_universe, self.prune_universe,
        )]
        if settings.SIGNAL_MODULE_ONLY:
            from signal_engine.constants import TRIGGER_INTERVALS
            intervals = ("1m", *TRIGGER_INTERVALS)
        else:
            intervals = INTERVAL_MS
            if settings.MARKET_PROVIDER == "binance":
                tasks.append(asyncio.create_task(self.consume(["!ticker@arr"])))
                tasks.append(asyncio.create_task(equity_live.watch(self)))
                tasks.append(asyncio.create_task(self.refresh_equity_ranking()))
            tasks.extend([asyncio.create_task(self.flush()), asyncio.create_task(self.flush_tickers())])
            workers = 1 if settings.MARKET_PROVIDER == "bitget" else 6
            tasks.extend(asyncio.create_task(self.backfill("statistics")) for _ in range(workers))
            tasks.extend([asyncio.create_task(self.warm()), asyncio.create_task(self.daily_ranges())])
        next_discovery = next_seed = 0
        try:
            while True:
                try:
                    now = time.monotonic()
                    if now >= next_discovery:
                        next_discovery = now + 300
                        await asyncio.to_thread(service.symbols, True)
                        if settings.MARKET_PROVIDER == "bitget" and not await asyncio.to_thread(published_universe):
                            await asyncio.to_thread(refresh_market_caps)
                    available = set(await asyncio.to_thread(service.symbols, cached_only=True))
                    ranked = await asyncio.to_thread(published_universe)
                    candidates = [symbol for symbol in ranked if symbol in available]
                    selected = sorted(await asyncio.to_thread(collection_symbols, candidates))
                    if selected != self.symbols:
                        for task in streams:
                            task.cancel()
                        await asyncio.gather(*streams, return_exceptions=True)
                        self.symbols = selected
                        self.symbol_set = set(selected)
                        self.pending = {key: row for key, row in self.pending.items() if key[0] in self.symbol_set}
                        self.closed_pending = {
                            key: row for key, row in self.closed_pending.items() if key[0] in self.symbol_set
                        }
                        if settings.MARKET_PROVIDER == "bitget":
                            from market_stream.bitget import stream, ticker_stream
                            streams = [asyncio.create_task(stream(self, selected[i:i+30]))
                                       for i in range(0, len(selected), 30)]
                            if not settings.SIGNAL_MODULE_ONLY:
                                streams.extend(asyncio.create_task(ticker_stream(self, selected[i:i+30]))
                                               for i in range(0, len(selected), 30))
                        else:
                            channels = [f"{symbol.lower()}_perpetual@continuousKline_1m" for symbol in selected]
                            streams = [asyncio.create_task(self.consume(channels[i:i+80]))
                                       for i in range(0, len(channels), 80)]
                        next_seed = 0
                        log.info("Market collector subscribed to %s %s contracts", len(selected), settings.MARKET_QUOTE_ASSET)
                    await asyncio.to_thread(publish_collection, selected)
                    if ranked and available and now >= next_seed:
                        await asyncio.to_thread(repair.seed, selected, intervals=intervals)
                        next_seed = now + 300
                        self.warm_ready.set()
                except Exception as exc:
                    log.warning("Market universe unavailable (%s)", type(exc).__name__)
                await asyncio.sleep(15)
        finally:
            for task in tasks + streams:
                task.cancel()
            await asyncio.gather(*tasks, *streams, return_exceptions=True)
