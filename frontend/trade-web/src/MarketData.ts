import { createContext, useContext } from "react";
import { getEquityKlines, type Candle } from "./lib/binance";
import { getIncrementalKlines } from "./lib/klineStore";
import { marketRealtime, MarketRealtime } from "./lib/realtime";

const cryptoKlines = (symbol: string, interval = "15m", limit = 500, signal?: AbortSignal, beforeOpenTime?: number) =>
  getIncrementalKlines(symbol, interval, limit, signal, beforeOpenTime);
const cryptoMarket = { getKlines: cryptoKlines, marketRealtime, chartKey: "chart" };
export const MarketData = createContext(cryptoMarket);
export const useMarketData = () => useContext(MarketData);

// One exchange snapshot per period feeds the chart, signal warmup, overview and upper zones.
// The caller may cancel independently. Release the HTTP request when its last reader leaves.
type Page = { request: Promise<Candle[]>; controller: AbortController; readers: number; settled: boolean };
const pages = new Map<string, Page>();

function snapshot(symbol: string, interval: string) {
  const key = symbol + "/" + interval;
  const existing = pages.get(key);
  if (existing && !existing.controller.signal.aborted) return existing;
  const controller = new AbortController();
  const request = getEquityKlines(symbol, interval, 1020, AbortSignal.any([controller.signal, AbortSignal.timeout(11000)]));
  const page = { request, controller, readers: 0, settled: false };
  pages.set(key, page);
  const release = () => { if (pages.get(key) === page) pages.delete(key); };
  request.then(rows => {
    page.settled = true;
    if (rows.length) window.setTimeout(release, 4000);
    else release();
  }, release);
  return page;
}

async function equityHistory(symbol: string, interval = "15m", limit = 500, signal?: AbortSignal, before?: number) {
  signal?.throwIfAborted();
  if (!before && (limit === 300 || limit === 600 || limit === 1020)) {
    const page = snapshot(symbol, interval);
    page.readers++;
    const leave = () => {
      if (--page.readers === 0 && !page.settled) page.controller.abort();
    };
    signal?.addEventListener("abort", leave, { once: true });
    try {
      const rows = await page.request;
      signal?.throwIfAborted();
      return rows.slice(-limit);
    } finally {
      signal?.removeEventListener("abort", leave);
      if (!signal?.aborted) leave();
    }
  }
  if (before && limit === 720) {
    const page = pages.get(symbol + "/" + interval);
    if (page?.settled) {
      const rows = await page.request;
      const start = Math.max(0, rows.length - 300);
      if (rows[start]?.time * 1000 === before) return rows.slice(0, start);
    }
  }
  // Arbitrary scroll boundaries never reuse a mismatched prefix.
  return getEquityKlines(symbol, interval, limit, signal, before);
}

export const equityMarket = { getKlines: equityHistory, marketRealtime: new MarketRealtime("equity"), chartKey: "equityChart" };
