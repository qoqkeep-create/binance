"""Share one on-demand continuous-kline socket among equity chart viewers."""
import asyncio
import json
import logging
import time

from django.core.cache import cache

from market_stream import bus, equity_perps

log = logging.getLogger(__name__)


def viewed():
    now = int(time.time())
    with bus.connection().pipeline() as pipe:
        pipe.zremrangebyscore(bus.EQUITY_VIEWERS, 0, now - bus.ACTIVE_SYMBOLS_WINDOW)
        pipe.zrange(bus.EQUITY_VIEWERS, 0, -1)
        _, symbols = pipe.execute()
    if not symbols:
        return set()
    return set(cache.get(equity_perps.DIRECTORY, [])) & {s.decode() for s in symbols}


def stream_name(symbol):
    return f"{symbol.lower()}_{equity_perps.CONTRACT.lower()}@continuousKline_1m"


async def receive(socket, initial):
    # A change of selection must not interrupt other users' minute streams.
    active = {initial}
    next_check = request = 0
    while True:
        if time.monotonic() >= next_check:
            wanted = await asyncio.to_thread(viewed)
            if not wanted:
                return
            for method, symbols in (("SUBSCRIBE", wanted - active), ("UNSUBSCRIBE", active - wanted)):
                if symbols:
                    request += 1
                    await socket.send(json.dumps({"method": method, "id": request,
                                                 "params": [stream_name(s) for s in sorted(symbols)]}))
            active = wanted
            next_check = time.monotonic() + 2
        try:
            message = json.loads(await asyncio.wait_for(socket.recv(), max(.01, next_check - time.monotonic())))
        except TimeoutError:
            continue
        if "code" in message:
            raise ValueError("Equity stream subscription failed")
        data = message.get("data")
        if not isinstance(data, dict):
            continue
        candle = equity_perps.live_candle(data, active)
        if candle:
            await asyncio.to_thread(bus.publish_batch, "equity.kline", [(candle["symbol"] + ":1m", candle)])


async def watch(collector):
    while True:
        try:
            symbols = await asyncio.to_thread(viewed)
            if symbols:
                initial = min(symbols)
                await collector.consume([stream_name(initial)], receiver=lambda socket: receive(socket, initial))
        except Exception as exc:
            log.warning("Equity stream deferred (%s)", type(exc).__name__)
        await asyncio.sleep(2)
