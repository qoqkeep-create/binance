import { type Candle } from "./binance.js";
import { getIncrementalKlines, getMemoryKlines, getPersistedKlines, isCacheFreshForInstantPaint, putMemoryKlines } from "./klineStore.js";

// 跨组件共享的 K 线 SWR 缓存（内存 LRU + IndexedDB 持久化）：KlineChart 回切/刷新瞬时出图，列表悬停预取复用同一份。
const inflight = new Map<string, Promise<Candle[]>>();

export const klineCacheKey = (symbol: string, interval: string) => `${symbol}|${interval}`;

export function getCachedKlines(symbol: string, interval: string): Candle[] | undefined {
  return getMemoryKlines(symbol, interval);
}

export function putCachedKlines(symbol: string, interval: string, candles: Candle[]) {
  putMemoryKlines(symbol, interval, candles);
}

export { getPersistedKlines, isCacheFreshForInstantPaint };

export function prefetchKlines(symbol: string, interval: string, limit = 600) {
  const key = klineCacheKey(symbol, interval);
  if (getMemoryKlines(symbol, interval) || inflight.has(key)) return;
  const promise = getIncrementalKlines(symbol, interval, limit)
    .then((candles) => {
      // 空表（冷币异步修复中）不入缓存，避免回切读到空快照。
      if (candles.length) putCachedKlines(symbol, interval, candles);
      inflight.delete(key);
      return candles;
    })
    .catch(() => {
      inflight.delete(key);
      return [] as Candle[];
    });
  inflight.set(key, promise);
}