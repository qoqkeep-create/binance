/** Data adapters for the integrated Django market service. */

import { getAccessToken, accountApi, accountWrite } from "./account.js";
import { apiPath } from "./runtime.js";
import { rankMarketCap, type DailyRanges } from "./marketGroups.js";

export interface FuturesSymbol { symbol: string; baseAsset: string; quoteAsset: string; status: string; contractType: string; onboardDate?: number }
export interface Ticker24h { symbol: string; lastPrice: number; priceChangePercent: number; quoteVolume: number; highPrice: number; lowPrice: number; volume: number; count?: number; eventTime?: number }
export interface Candle { time: number; open: number; high: number; low: number; close: number; volume: number; seeded?: boolean }
export interface EquityProfile {
  kind: "company" | "etf";
  name: string;
  category: string;
  description: string;
}
export interface MarketRow extends Ticker24h { baseAsset: string; marketCap?: number; rank?: number; profile?: EquityProfile }
interface Envelope<T> { code: number; message?: string; data: T }
interface TickerPayload { highPrice?: number; lowPrice?: number; symbol: string; lastPrice: number | string; quoteVolume24h: number | string; priceChangePercent24h: number | string; eventTime?: number }
interface KlinePayload { symbol: string; interval: string; items: Array<Record<string, unknown>> }
interface MarketCatalogPayload { symbols: string[]; marketCaps?: Record<string, string | number>; marketCapsUpdatedAt?: string | null }
export interface MarketWatchlistPayload { symbols: string[]; quoteAsset: string; availableSymbols: string[]; isCustomized: boolean }

const toNumber = (value: unknown) => { const parsed = typeof value === "number" ? value : Number(value); return Number.isFinite(parsed) ? parsed : 0; };
const mapTicker = (row: TickerPayload): Ticker24h => ({ symbol: row.symbol, lastPrice: toNumber(row.lastPrice), priceChangePercent: toNumber(row.priceChangePercent24h), quoteVolume: toNumber(row.quoteVolume24h), highPrice: toNumber(row.highPrice), lowPrice: toNumber(row.lowPrice), volume: 0, eventTime: row.eventTime });
const mapCandle = (row: Record<string, unknown>): Candle => ({ time: Math.floor(toNumber(row.openTime) / 1000), open: toNumber(row.openPrice), high: toNumber(row.highPrice), low: toNumber(row.lowPrice), close: toNumber(row.closePrice), volume: toNumber(row.volume) });

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(apiPath(path.replace(/^\/api/, "")), { ...init, headers, credentials: "include", signal: init.signal ?? AbortSignal.timeout(15_000) });
  if (response.status === 401 && retry) {
    try { await accountApi.session(init.signal ?? undefined); return request<T>(path, init, false); } catch { /* report the original failure below */ }
  }
  let payload: unknown;
  try { payload = await response.json(); } catch { throw new Error(`行情服务 ${response.status}`); }
  if (!response.ok || !payload || typeof payload !== "object" || (payload as Envelope<unknown>).code !== 200) {
    const message = payload && typeof payload === "object" && typeof (payload as { message?: unknown }).message === "string" ? (payload as { message: string }).message : `行情服务 ${response.status}`;
    throw new Error(message);
  }
  return (payload as Envelope<T>).data;
}

export async function getPerpetualSymbols(signal?: AbortSignal): Promise<FuturesSymbol[]> {
  const data = await request<MarketCatalogPayload>("/api/market/symbols", { signal });
  return (data.symbols ?? []).map((symbol) => ({ symbol, baseAsset: symbol.replace(/USDT$/, ""), quoteAsset: "USDT", status: "TRADING", contractType: "PERPETUAL" }));
}
export async function get24hTickers(signal?: AbortSignal): Promise<Ticker24h[]> {
  const data = await request<{ tickers?: TickerPayload[]; items?: TickerPayload[] }>("/api/market/tickers", { signal });
  return (data.tickers ?? data.items ?? []).map(mapTicker);
}
export function getMarketDailyRanges(signal: AbortSignal): Promise<{ ranges: DailyRanges }> {
  return request("/api/market/daily-ranges", { signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]) });
}
export async function getMarketWatchlist(signal?: AbortSignal): Promise<MarketWatchlistPayload> {
  // An account-scoped request must not retry with a token installed by a later login.
  const timeout = AbortSignal.timeout(15_000);
  return request<MarketWatchlistPayload>("/api/market/watchlist/defaults", { signal: signal ? AbortSignal.any([signal, timeout]) : timeout }, false);
}
export async function saveMarketWatchlist(symbols: readonly string[], signal?: AbortSignal): Promise<{ symbols: string[] }> {
  const timeout = AbortSignal.timeout(15_000);
  return accountWrite(() => request<{ symbols: string[] }>("/api/market/watchlist", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ symbols }), signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  }, false));
}
export async function getMarketGroups(): Promise<{ top20: MarketRow[]; all: MarketRow[] }> {
  const [catalog, tickers] = await Promise.all([request<MarketCatalogPayload>("/api/market/symbols"), get24hTickers().catch(() => [])]);
  const available = new Set(catalog.symbols ?? []);
  // Keep the server's precise cap order, including contracts with bundled units.
  const ranked = new Map([...available].filter((symbol) => toNumber(catalog.marketCaps?.[symbol]) > 0).map((symbol, index) => [symbol, index + 1]));
  const quotes = new Map(tickers.map((ticker) => [ticker.symbol, ticker]));
  const all = [...available].map((symbol) => {
    const ticker = quotes.get(symbol) ?? mapTicker({ symbol, lastPrice: 0, quoteVolume24h: 0, priceChangePercent24h: 0 });
    const marketCap = toNumber(catalog.marketCaps?.[symbol]);
    return { ...ticker, baseAsset: symbol.replace(/USDT$/, ""), marketCap: marketCap > 0 ? marketCap : undefined, rank: ranked.get(symbol) };
  }).sort((a, b) => b.quoteVolume - a.quoteVolume);
  const top20 = rankMarketCap(all);
  return { top20, all };
}
export async function getEquityQuotes(signal: AbortSignal): Promise<MarketRow[]> {
  type EquityQuote = TickerPayload & { rank: number | null; profile?: EquityProfile };
  const data = await request<{ items: EquityQuote[] }>("/api/equity-perps/quotes", { signal });
  // The service sends ranked issuers first, then the additional contracts in list order.
  return data.items.filter(row => row.rank === null ? !!row.profile : Number.isInteger(row.rank) && row.rank > 0 && row.rank <= 30)
    .map(row => ({ ...mapTicker(row), baseAsset: row.symbol.replace(/USDT$/, ""), rank: row.rank ?? undefined, profile: row.profile }));
}

async function loadKlines(market: "market" | "equity-perps", symbol: string, interval = "15m", limit = 500, signal?: AbortSignal, beforeOpenTime?: number): Promise<Candle[]> {
  const query = new URLSearchParams({ symbol: symbol.toUpperCase(), interval, limit: String(Math.min(1500, Math.max(1, limit))) });
  if (beforeOpenTime !== undefined) query.set("beforeOpenTime", String(Math.floor(beforeOpenTime)));
  const data = await request<KlinePayload>(`/api/${market}/klines?${query}`, { signal });
  return (data.items ?? []).map(mapCandle).filter((candle) => candle.time > 0 && candle.close > 0 && candle.high >= candle.low);
}

export const getKlines = loadKlines.bind(null, "market");
export const getEquityKlines = loadKlines.bind(null, "equity-perps");

export type StreamEvent =
  | { type: "ticker"; symbol: string; price: number; changePercent: number; highPrice?: number; lowPrice?: number; quoteVolume?: number; eventTime?: number; source?: "ws" | "rest" }
  | { type: "kline"; symbol: string; candle: Candle; closed: boolean; eventTime?: number; source?: "ws" | "rest" }
  | { type: "gap"; symbol: string; interval: string; expected: number; received: number }
  | { type: "latency"; ms: number }
  | { type: "disconnected"; reason?: "auth" | "network" | "timeout"; fallbackActive?: boolean }
  | { type: "error"; error: Event | Error };
