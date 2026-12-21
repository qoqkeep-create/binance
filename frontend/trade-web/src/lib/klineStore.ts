import { intervalSeconds } from "./analysisIndicators.js";
import { getKlines, type Candle } from "./binance.js";

const DB_NAME = "orbital-kline-cache-v1";
const DB_VERSION = 2;
const STORE_NAME = "series";
const MAX_ADJACENT_PRICE_RATIO = 5;
const MAX_MEMORY_ENTRIES = 48;
const MAX_PERSISTED_ENTRIES = 120;
const MAX_STORED_CANDLES = 2200;
const OVERLAP_BARS = 3;
const MAX_DELTA_BARS = 200;

interface StoredSeries {
  key: string;
  candles: Candle[];
  updatedAt: number;
}

export type IncrementalPlan =
  | { mode: "hit"; rows: Candle[] }
  | { mode: "delta"; fetchLimit: number }
  | { mode: "full"; fetchLimit: number };

const memoryCache = new Map<string, Candle[]>();
const inflightLatest = new Map<string, { limit: number; promise: Promise<Candle[]> }>();
const inflightBefore = new Map<string, Promise<Candle[]>>();

let dbPromise: Promise<IDBDatabase | null> | null = null;
let lastPruneAt = 0;

export function seriesCacheKey(symbol: string, interval: string, scope = defaultScope()): string {
  return `${scope}|${symbol.toUpperCase()}|${interval}`;
}

function defaultScope(): string {
  try {
    return typeof location !== "undefined" && location.host ? location.host : "default";
  } catch {
    return "default";
  }
}

function intervalWidth(interval: string): number {
  return (intervalSeconds as Record<string, number>)[interval] ?? 0;
}

function isContiguous(candles: readonly Candle[], width: number): boolean {
  if (candles.length <= 1 || !width) return true;
  for (let i = 1; i < candles.length; i += 1) {
    if (candles[i].time - candles[i - 1].time !== width) return false;
  }
  return true;
}

export function trimClosedCandles(candles: readonly Candle[], width: number, nowSec: number): Candle[] {
  if (!candles.length || !width) return [...candles];
  const cutoff = Math.floor(nowSec / width) * width;
  return candles.filter((bar) => bar.time < cutoff);
}

const MAX_INSTANT_PAINT_BARS_BEHIND = 2;
const MAX_INSTANT_PAINT_AGE_SEC = 30 * 60;

export function isCacheFreshForInstantPaint(
  cached: readonly Candle[] | undefined,
  interval: string,
  nowSec: number,
  minBars = 600,
): boolean {
  const width = intervalWidth(interval);
  if (!cached || cached.length < minBars || !width) return false;
  const lastTime = cached[cached.length - 1].time;
  const currentOpen = Math.floor(nowSec / width) * width;
  const barsBehind = Math.max(0, Math.floor((currentOpen - lastTime) / width));
  if (barsBehind > MAX_INSTANT_PAINT_BARS_BEHIND) return false;
  const closedAgeSec = nowSec - (lastTime + width);
  if (closedAgeSec > MAX_INSTANT_PAINT_AGE_SEC) return false;
  return true;
}

export function planIncrementalFetch(
  cached: readonly Candle[] | undefined,
  interval: string,
  limit: number,
  nowSec: number,
  beforeMs?: number,
): IncrementalPlan {
  const width = intervalWidth(interval);
  if (!cached || !cached.length || !width || limit <= 0) {
    return { mode: "full", fetchLimit: limit };
  }

  if (beforeMs !== undefined) {
    const beforeSec = Math.floor(beforeMs / 1000);
    // Find the contiguous run strictly before beforeSec.
    let end = cached.length;
    while (end > 0 && cached[end - 1].time >= beforeSec) end -= 1;
    if (end >= limit) {
      const slice = cached.slice(end - limit, end);
      const expectedLast = beforeSec - width;
      if (slice[slice.length - 1].time === expectedLast && isContiguous(slice, width)) {
        return { mode: "hit", rows: slice };
      }
    }
    return { mode: "full", fetchLimit: limit };
  }

  // Latest-window request: verify cached tail covers enough continuous history.
  const closedCutoff = Math.floor(nowSec / width) * width;
  let lastClosedIdx = cached.length - 1;
  while (lastClosedIdx >= 0 && cached[lastClosedIdx].time >= closedCutoff) lastClosedIdx -= 1;
  if (lastClosedIdx < 0) return { mode: "full", fetchLimit: limit };

  const lastClosedTime = cached[lastClosedIdx].time;
  const missingBars = Math.max(0, Math.floor((closedCutoff - lastClosedTime) / width)) + OVERLAP_BARS;
  const maxDelta = Math.min(MAX_DELTA_BARS, Math.max(20, Math.floor(limit * 0.5)));
  if (missingBars > maxDelta) return { mode: "full", fetchLimit: limit };

  const requiredCached = Math.max(1, limit - Math.max(0, missingBars - OVERLAP_BARS));
  if (cached.length < requiredCached) return { mode: "full", fetchLimit: limit };

  const tailCheckStart = Math.max(0, cached.length - Math.min(cached.length, limit));
  if (!isContiguous(cached.slice(tailCheckStart), width)) {
    return { mode: "full", fetchLimit: limit };
  }
  return { mode: "delta", fetchLimit: Math.min(1500, Math.max(4, missingBars)) };
}

function isPriceScaleConsistent(candles: readonly Candle[]): boolean {
  for (let i = 1; i < candles.length; i += 1) {
    const prev = candles[i - 1].close;
    const curr = candles[i].close;
    if (!(prev > 0) || !(curr > 0)) continue;
    const ratio = prev > curr ? prev / curr : curr / prev;
    if (ratio > MAX_ADJACENT_PRICE_RATIO) return false;
  }
  return true;
}

export function mergeIncrementalCandles(
  cached: readonly Candle[],
  incoming: readonly Candle[],
  interval: string,
  maxStored = MAX_STORED_CANDLES,
): { ok: boolean; candles: Candle[] } {
  const width = intervalWidth(interval);
  if (!incoming.length) return { ok: false, candles: [] };
  if (!cached.length) return { ok: true, candles: incoming.slice(-maxStored) };

  const firstIncoming = incoming[0].time;
  const lastCached = cached[cached.length - 1].time;
  // Delta must overlap or touch cached tail; any gap forces a full reload.
  if (width && firstIncoming > lastCached + width) {
    return { ok: false, candles: [] };
  }

  const byTime = new Map<number, Candle>();
  for (const bar of cached) byTime.set(bar.time, bar);
  for (const bar of incoming) byTime.set(bar.time, bar);
  const merged = [...byTime.values()].sort((a, b) => a.time - b.time);

  // Verify time and price continuity across the merged junction window.
  const checkStart = Math.max(0, merged.length - Math.max(incoming.length + 10, 60));
  const junction = merged.slice(checkStart);
  if ((width && !isContiguous(junction, width)) || !isPriceScaleConsistent(junction)) {
    return { ok: false, candles: [] };
  }
  return { ok: true, candles: merged.length > maxStored ? merged.slice(-maxStored) : merged };
}

export function mergeOlderCandles(
  cached: readonly Candle[],
  older: readonly Candle[],
  maxStored = MAX_STORED_CANDLES,
): Candle[] {
  if (!older.length) return [...cached];
  if (!cached.length) return older.slice(-maxStored);
  const byTime = new Map<number, Candle>();
  for (const bar of older) byTime.set(bar.time, bar);
  for (const bar of cached) byTime.set(bar.time, bar);
  const merged = [...byTime.values()].sort((a, b) => a.time - b.time);
  return merged.length > maxStored ? merged.slice(-maxStored) : merged;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: "key" });
          store.createIndex("updatedAt", "updatedAt");
        } else if (event.oldVersion < 2 && req.transaction) {
          // Purge v1 entries that may have been cross-polluted by stale loadOlder cacheSymbol closures.
          req.transaction.objectStore(STORE_NAME).clear();
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function readPersisted(key: string): Promise<Candle[] | undefined> {
  const db = await openDatabase();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        const value = req.result as StoredSeries | undefined;
        resolve(Array.isArray(value?.candles) && value.candles.length ? value.candles : undefined);
      };
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

function writePersisted(key: string, candles: readonly Candle[], interval: string) {
  const width = intervalWidth(interval);
  const closedOnly = trimClosedCandles(candles, width, Date.now() / 1000);
  if (!closedOnly.length) return;
  const payload: StoredSeries = {
    key,
    candles: closedOnly.length > MAX_STORED_CANDLES ? closedOnly.slice(-MAX_STORED_CANDLES) : closedOnly,
    updatedAt: Date.now(),
  };
  void openDatabase().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(payload);
      if (Date.now() - lastPruneAt > 60_000) {
        lastPruneAt = Date.now();
        prunePersisted(db);
      }
    } catch { /* ignore quota or private-mode errors */ }
  });
}

function prunePersisted(db: IDBDatabase) {
  try {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const countReq = store.count();
    countReq.onsuccess = () => {
      let excess = countReq.result - MAX_PERSISTED_ENTRIES;
      if (excess <= 0) return;
      const cursorReq = store.index("updatedAt").openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor || excess <= 0) return;
        cursor.delete();
        excess -= 1;
        cursor.continue();
      };
    };
  } catch { /* ignore pruning errors */ }
}

function touchMemory(key: string, candles: Candle[]) {
  if (memoryCache.has(key)) memoryCache.delete(key);
  else if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
    const oldest = memoryCache.keys().next().value;
    if (oldest !== undefined) memoryCache.delete(oldest);
  }
  memoryCache.set(key, candles);
}

export function getMemoryKlines(symbol: string, interval: string): Candle[] | undefined {
  const key = seriesCacheKey(symbol, interval);
  const hit = memoryCache.get(key);
  if (hit) {
    memoryCache.delete(key);
    memoryCache.set(key, hit);
  }
  return hit;
}

export function putMemoryKlines(symbol: string, interval: string, candles: Candle[]) {
  if (!candles.length) return;
  const key = seriesCacheKey(symbol, interval);
  const existing = memoryCache.get(key);
  let combined = existing?.length ? mergeOlderCandles(candles, existing) : candles.slice(-MAX_STORED_CANDLES);
  if (existing?.length && !isPriceScaleConsistent(combined)) {
    combined = candles.slice(-MAX_STORED_CANDLES);
  }
  touchMemory(key, combined);
  writePersisted(key, combined, interval);
}

export async function getPersistedKlines(symbol: string, interval: string): Promise<Candle[] | undefined> {
  const mem = getMemoryKlines(symbol, interval);
  if (mem?.length) return mem;
  const key = seriesCacheKey(symbol, interval);
  const disk = await readPersisted(key);
  if (disk?.length) {
    touchMemory(key, disk);
    return disk;
  }
  return undefined;
}

function withAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => { signal.removeEventListener("abort", onAbort); resolve(value); },
      (error) => { signal.removeEventListener("abort", onAbort); reject(error); },
    );
  });
}

export async function getIncrementalKlines(
  symbol: string,
  interval = "15m",
  limit = 500,
  signal?: AbortSignal,
  beforeOpenTime?: number,
  fetcher: typeof getKlines = getKlines,
): Promise<Candle[]> {
  signal?.throwIfAborted();
  const normalized = symbol.toUpperCase();
  const key = seriesCacheKey(normalized, interval);
  const cached = await getPersistedKlines(normalized, interval);
  signal?.throwIfAborted();

  const plan = planIncrementalFetch(cached, interval, limit, Date.now() / 1000, beforeOpenTime);
  if (plan.mode === "hit") {
    return plan.rows;
  }

  if (beforeOpenTime !== undefined) {
    const reqKey = `${key}|before:${Math.floor(beforeOpenTime)}|${limit}`;
    let pending = inflightBefore.get(reqKey);
    if (!pending) {
      pending = fetcher(normalized, interval, limit, undefined, beforeOpenTime)
        .then((rows) => {
          if (rows.length) {
            const latestMem = memoryCache.get(key) ?? cached ?? [];
            const merged = mergeOlderCandles(latestMem, rows);
            touchMemory(key, merged);
            writePersisted(key, merged, interval);
          }
          return rows;
        })
        .finally(() => { inflightBefore.delete(reqKey); });
      inflightBefore.set(reqKey, pending);
    }
    return withAbort(pending, signal);
  }

  // Coalesce concurrent latest-window readers when an in-flight request already covers >= limit.
  const existing = inflightLatest.get(key);
  if (existing && existing.limit >= limit) {
    return withAbort(existing.promise.then((rows) => rows.slice(-limit)), signal);
  }
  const promise = (async () => {
    if (plan.mode === "delta" && cached?.length) {
      const delta = await fetcher(normalized, interval, plan.fetchLimit);
      if (delta.length) {
        const merged = mergeIncrementalCandles(cached, delta, interval);
        if (merged.ok && merged.candles.length >= Math.min(limit, cached.length)) {
          touchMemory(key, merged.candles);
          writePersisted(key, merged.candles, interval);
          return merged.candles.slice(-limit);
        }
      }
    }
    const full = await fetcher(normalized, interval, limit);
    if (full.length) {
      const base = memoryCache.get(key) ?? cached ?? [];
      const olderPrefix = base.filter((bar) => bar.time < full[0].time);
      const merged = olderPrefix.length ? mergeOlderCandles(full, olderPrefix) : full.slice(-MAX_STORED_CANDLES);
      touchMemory(key, merged);
      writePersisted(key, merged, interval);
    }
    return full;
  })().finally(() => {
    if (inflightLatest.get(key)?.promise === promise) inflightLatest.delete(key);
  });
  inflightLatest.set(key, { limit, promise });
  return withAbort(promise, signal);
}

export function clearMemoryKlineCache() {
  memoryCache.clear();
  inflightLatest.clear();
  inflightBefore.clear();
}
