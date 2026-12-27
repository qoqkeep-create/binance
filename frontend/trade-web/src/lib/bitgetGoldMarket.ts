import type { Candle, StreamEvent } from "./binance.js";
import { intervalSeconds, isChartInterval } from "./analysisIndicators.js";
import { bitgetCfdApi, type GoldTicker } from "./bitgetCfdApi.js";

type Handler = (event: StreamEvent) => void;
interface Subscription {
  symbol: string;
  interval: string;
  handler: Handler;
}

export interface GoldKlineStatus {
  ok: boolean;
  detail: string;
  ms: number;
}

type KlineStatusListener = (status: GoldKlineStatus) => void;
const klineStatusListeners = new Set<KlineStatusListener>();
let lastKlineStatus: GoldKlineStatus | null = null;

function emitKlineStatus(status: GoldKlineStatus) {
  lastKlineStatus = status;
  for (const listener of klineStatusListeners) {
    listener(status);
  }
}

export function subscribeGoldKlineStatus(listener: KlineStatusListener) {
  klineStatusListeners.add(listener);
  if (lastKlineStatus) listener(lastKlineStatus);
  return () => {
    klineStatusListeners.delete(listener);
  };
}

class GoldRealtimeBus {
  private subs = new Set<Subscription>();
  private lastCandles = new Map<string, Candle>();

  subscribe(options: { symbol: string; interval: string; handler: Handler; tickerSymbols?: () => readonly string[] }) {
    const sub: Subscription = { symbol: options.symbol, interval: options.interval, handler: options.handler };
    this.subs.add(sub);
    return () => {
      this.subs.delete(sub);
    };
  }

  seedLatest(symbol: string, interval: string, candle: Candle) {
    this.lastCandles.set(`${symbol}:${interval}`, candle);
  }

  pushTicker(ticker: GoldTicker, latencyMs: number) {
    const price = ticker.bid ?? ticker.mid ?? ticker.ask ?? 0;
    const eventTime = ticker.quoteTime || Date.now();
    for (const sub of this.subs) {
      sub.handler({ type: "latency", ms: latencyMs });
      if (price > 0) {
        sub.handler({
          type: "ticker",
          symbol: ticker.symbol,
          price,
          changePercent: ticker.changePercent ?? 0,
          highPrice: ticker.highPrice ?? undefined,
          lowPrice: ticker.lowPrice ?? undefined,
          eventTime,
        });
      }
      if (!ticker.marketClosed && price > 0 && isChartInterval(sub.interval)) {
        const width = intervalSeconds[sub.interval];
        const bucketTime = Math.floor(eventTime / 1000 / width) * width;
        const key = `${ticker.symbol}:${sub.interval}`;
        const prev = this.lastCandles.get(key);
        const candle: Candle =
          prev && prev.time === bucketTime
            ? {
                time: bucketTime,
                open: prev.open,
                high: Math.max(prev.high, price),
                low: Math.min(prev.low, price),
                close: price,
                volume: 0,
              }
            : { time: bucketTime, open: price, high: price, low: price, close: price, volume: 0 };
        this.lastCandles.set(key, candle);
        if (sub.symbol === "*" || sub.symbol === ticker.symbol) {
          sub.handler({
            type: "kline",
            symbol: ticker.symbol,
            candle,
            closed: false,
            eventTime,
          });
        }
      }
    }
  }

  pushDisconnected() {
    for (const sub of this.subs) {
      sub.handler({ type: "disconnected" });
    }
  }
}

export const goldRealtime = new GoldRealtimeBus();

export async function getGoldKlines(
  symbol: string,
  interval = "15m",
  limit = 500,
  signal?: AbortSignal,
  beforeOpenTime?: number,
): Promise<Candle[]> {
  const started = performance.now();
  try {
    const res = await bitgetCfdApi.klines(interval, "buy", limit, symbol, signal, beforeOpenTime);
    const ms = Math.round(performance.now() - started);
    const candles: Candle[] = res.items.map((row) => ({
      time: Math.floor(row.openTime / 1000),
      open: row.open,
      high: row.high,
      low: row.low,
      close: row.close,
      volume: 0,
    }));
    if (!beforeOpenTime && candles.length > 0) {
      goldRealtime.seedLatest(res.symbol, interval, candles[candles.length - 1]);
    }
    emitKlineStatus({
      ok: true,
      detail: `${interval} 缓存 ${res.totalCached ?? candles.length} 根 · ${ms}ms`,
      ms,
    });
    return candles;
  } catch (err) {
    if (!signal?.aborted) {
      const ms = Math.round(performance.now() - started);
      emitKlineStatus({
        ok: false,
        detail: err instanceof Error ? err.message : "K线加载失败",
        ms,
      });
    }
    throw err;
  }
}

export const goldMarket = {
  getKlines: getGoldKlines,
  marketRealtime: goldRealtime as unknown as import("./realtime.js").MarketRealtime,
  chartKey: "chart",
};
