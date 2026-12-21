function assert(cond: unknown, message = "assertion failed"): asserts cond {
  if (!cond) throw new Error(message);
}
function equal<T>(actual: T, expected: T, message?: string) {
  if (actual !== expected) throw new Error(message ?? `expected ${String(expected)}, got ${String(actual)}`);
}

import type { Candle } from "../src/lib/binance.js";
import {
  clearMemoryKlineCache,
  getIncrementalKlines,
  isCacheFreshForInstantPaint,
  mergeIncrementalCandles,
  planIncrementalFetch,
  putMemoryKlines,
  trimClosedCandles,
} from "../src/lib/klineStore.js";

function series(startSec: number, count: number, widthSec = 900, basePrice = 100): Candle[] {
  return Array.from({ length: count }, (_, i) => ({
    time: startSec + i * widthSec,
    open: basePrice + i * 0.1,
    high: basePrice + i * 0.1 + 1,
    low: basePrice + i * 0.1 - 1,
    close: basePrice + i * 0.1 + 0.5,
    volume: 50,
  }));
}

// 1. Cold cache plans full fetch; warm continuous cache plans small delta
{
  const width = 900;
  const nowSec = 1_800_000_000;
  const currentOpen = Math.floor(nowSec / width) * width;
  const bars = series(currentOpen - 600 * width, 600, width);

  const cold = planIncrementalFetch(undefined, "15m", 600, nowSec);
  equal(cold.mode, "full");
  assert(cold.mode === "full" && cold.fetchLimit === 600);

  const warm = planIncrementalFetch(bars, "15m", 600, nowSec);
  equal(warm.mode, "delta");
  assert(warm.mode === "delta" && warm.fetchLimit >= 4 && warm.fetchLimit <= 6, "expected tiny delta");

  // Offline too long (> 200 bars missing) falls back to full fetch
  const stale = planIncrementalFetch(bars, "15m", 600, nowSec + 250 * width);
  equal(stale.mode, "full");
  assert(stale.mode === "full" && stale.fetchLimit === 600);

  // Prefix hit when cached history already covers beforeOpenTime
  const prefixBoundaryMs = bars[400].time * 1000;
  const prefixHit = planIncrementalFetch(bars, "15m", 200, nowSec, prefixBoundaryMs);
  equal(prefixHit.mode, "hit");
  if (prefixHit.mode === "hit") {
    equal(prefixHit.rows.length, 200);
    equal(prefixHit.rows[199].time, bars[399].time);
  }
}

// 2. trimClosedCandles drops forming candle
{
  const width = 900;
  const nowSec = 1_800_000_123;
  const currentOpen = Math.floor(nowSec / width) * width;
  const bars = series(currentOpen - 3 * width, 4, width);
  const closed = trimClosedCandles(bars, width, nowSec);
  equal(closed.length, 3);
  assert(closed.every((b) => b.time < currentOpen));
}

// 3. mergeIncrementalCandles detects gaps and rejects broken deltas
{
  const width = 900;
  const base = series(1_700_000_100, 20, width);
  const gapped = series(base[19].time + 2 * width, 5, width);
  const bad = mergeIncrementalCandles(base, gapped, "15m");
  equal(bad.ok, false);

  const overlapped = series(base[18].time, 5, width, 200);
  const good = mergeIncrementalCandles(base, overlapped, "15m");
  equal(good.ok, true);
  equal(good.candles.length, 23);
  equal(good.candles[18].close, overlapped[0].close, "incoming delta overwrites overlap tail");
}

// 4. End-to-end getIncrementalKlines: delta fetch, gap fallback, prefix hit, and inflight coalescing
await (async () => {
  clearMemoryKlineCache();
  const width = 900;
  const nowSec = Math.floor(Date.now() / 1000);
  const currentOpen = Math.floor(nowSec / width) * width;
  const initial = series(currentOpen - 602 * width, 600, width);
  putMemoryKlines("BTCUSDT", "15m", initial);

  const calls: Array<{ limit: number; before?: number }> = [];
  const rows = await getIncrementalKlines("BTCUSDT", "15m", 600, undefined, undefined, async (_s, _i, limit, _sig, before) => {
    calls.push({ limit: limit ?? 0, before });
    return series(currentOpen - (limit! - 1) * width, limit!, width, 500);
  });
  equal(calls.length, 1);
  assert(calls[0].limit <= 10, `expected small delta request, got limit=${calls[0].limit}`);
  equal(rows.length, 600);
  equal(rows[599].time, currentOpen);
  equal(rows[599].close, 500 + (calls[0].limit - 1) * 0.1 + 0.5);

  // Prefix request before rows[0].time fetches once, then hits cache with 0 network calls
  const olderBoundary = rows[0].time * 1000;
  let prefixCalls = 0;
  const olderFetcher = async (_s: string, _i?: string, limit = 300, _sig?: AbortSignal, before?: number) => {
    prefixCalls += 1;
    const beforeSec = Math.floor((before ?? 0) / 1000);
    return series(beforeSec - limit * width, limit, width, 50);
  };
  const firstOlder = await getIncrementalKlines("BTCUSDT", "15m", 200, undefined, olderBoundary, olderFetcher);
  equal(firstOlder.length, 200);
  equal(prefixCalls, 1);
  const secondOlder = await getIncrementalKlines("BTCUSDT", "15m", 200, undefined, olderBoundary, olderFetcher);
  equal(secondOlder.length, 200);
  equal(prefixCalls, 1, "second prefix read must hit local store with 0 network requests");

  // Coalescing concurrent latest reads (600 + 300 share 1 request)
  clearMemoryKlineCache();
  let ethCalls = 0;
  const ethFetcher = async (_s: string, _i?: string, limit = 600) => {
    ethCalls += 1;
    await new Promise((r) => setTimeout(r, 15));
    return series(currentOpen - (limit - 1) * width, limit, width, 3000);
  };
  const [main600, ind300] = await Promise.all([
    getIncrementalKlines("ETHUSDT", "15m", 600, undefined, undefined, ethFetcher),
    getIncrementalKlines("ETHUSDT", "15m", 300, undefined, undefined, ethFetcher),
  ]);
  equal(ethCalls, 1, "concurrent 600 and 300 reads must coalesce into one request");
  equal(main600.length, 600);
  equal(ind300.length, 300);
  equal(ind300[299].time, main600[599].time);

  // Gap in delta response triggers automatic full fallback
  clearMemoryKlineCache();
  putMemoryKlines("SOLUSDT", "15m", series(currentOpen - 605 * width, 600, width));
  const solLimits: number[] = [];
  const solRows = await getIncrementalKlines("SOLUSDT", "15m", 600, undefined, undefined, async (_s, _i, limit = 600) => {
    solLimits.push(limit);
    if (limit < 600) {
      // Return only the latest 2 bars so there is a gap after cached tail
      return series(currentOpen - width, 2, width, 999);
    }
    return series(currentOpen - 599 * width, 600, width, 888);
  });
  equal(solLimits.length, 2, "gapped delta must fall back to full fetch");
  equal(solLimits[1], 600);
  equal(solRows.length, 600);

  // Cross-symbol price discontinuity in cached history must reject delta merge and force full reload
  clearMemoryKlineCache();
  const polluted = series(currentOpen - 602 * width, 600, width, 58); // e.g. SOL prices accidentally stored under ETH
  const ethDelta = series(currentOpen - 4 * width, 5, width, 1500);
  const badMerge = mergeIncrementalCandles(polluted, ethDelta, "15m");
  equal(badMerge.ok, false, "cross-symbol price jump must reject incremental merge");
  putMemoryKlines("ETHUSDT", "15m", polluted);
  const cleanEth = series(currentOpen - 599 * width, 600, width, 1500);
  putMemoryKlines("ETHUSDT", "15m", cleanEth);
  const storedEth = await getIncrementalKlines("ETHUSDT", "15m", 600, undefined, undefined, async (_s, _i, limit = 600) =>
    series(currentOpen - (limit - 1) * width, limit, width, 1500));
  assert(storedEth.every((bar) => bar.close >= 1400), "putMemoryKlines must discard price-inconsistent stale cache");
})();

// 5. isCacheFreshForInstantPaint blocks stale caches so old bars keep loading spinner
{
  const w15 = 900;
  const nowSec = 1_800_000_000;
  const currentOpen15 = Math.floor(nowSec / w15) * w15;
  const fresh15 = series(currentOpen15 - 600 * w15, 600, w15);
  equal(isCacheFreshForInstantPaint(fresh15, "15m", nowSec, 600), true, "1 bar behind on 15m is fresh");

  const staleByBars15 = series(currentOpen15 - 603 * w15, 600, w15);
  equal(isCacheFreshForInstantPaint(staleByBars15, "15m", nowSec, 600), false, ">2 bars behind must show loading animation");

  const w4h = 14_400;
  const currentOpen4h = Math.floor(nowSec / w4h) * w4h;
  // Forming 4h candle cached in memory is fresh
  const forming4h = series(currentOpen4h - 599 * w4h, 600, w4h);
  equal(isCacheFreshForInstantPaint(forming4h, "4h", currentOpen4h + 3600, 600), true, "current forming 4h bar is fresh");
  // Closed-only 4h cache from 2 hours ago is stale (> 30 min age)
  const closedOld4h = series(currentOpen4h - 600 * w4h, 600, w4h);
  equal(isCacheFreshForInstantPaint(closedOld4h, "4h", currentOpen4h + 7200, 600), false, "closed 4h bar > 30min old must show loading animation");
}

console.log("klineStore: incremental delta, gap fallback, prefix cache hit and inflight coalescing passed");
