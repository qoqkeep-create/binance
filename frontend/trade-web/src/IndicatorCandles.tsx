import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { intervalSeconds } from "./lib/analysisIndicators";
import type { Candle } from "./lib/binance";
import { useMarketData } from "./MarketData";
import { mergeBucketKline, mergeTicker, sourceClosesBucket } from "./lib/candleMerge";
import { INDICATOR_PERIODS, STOCH_PERIODS, type StochPeriod } from "./lib/stochOverview";

const DAILY = ["1d"] as const;
export type Bars = Partial<Record<StochPeriod, Candle[]>>;
type Snapshot = { symbol: string; bars: Bars; loading: boolean; now: number };
const empty: Snapshot = { symbol: "", bars: {}, loading: true, now: 0 };
const IndicatorContext = createContext(empty);
export const useIndicatorCandles = () => useContext(IndicatorContext);

// The checklist and the market overview use one live history per interval.
// Keep the feed independent of chart panning and drawer visibility.
export function IndicatorCandles({ symbol, active, children }: {
  symbol: string; active: boolean; children: ReactNode;
}) {
  const { chartKey } = useMarketData();
  const snapshot = useIndicatorFeed(symbol, active, chartKey === "equityChart" ? INDICATOR_PERIODS : STOCH_PERIODS);
  return <IndicatorContext.Provider value={snapshot}>{children}</IndicatorContext.Provider>;
}

// Daily scores can stay selected after the chart moves away from 1d. Load that
// history on demand without restarting the five shared intraday feeds.
export function useDailyEntryCandles(symbol: string, active: boolean) {
  return useIndicatorFeed(symbol, active, DAILY);
}

function useIndicatorFeed(symbol: string, active: boolean, periods: readonly StochPeriod[]) {
  const { getKlines, marketRealtime, chartKey } = useMarketData();
  const [snapshot, setSnapshot] = useState(empty);
  useEffect(() => {
    if (!active || !symbol) { setSnapshot(empty); return; }
    const controller = new AbortController();
    const { signal } = controller;
    const bars: Bars = {};
    const closedThrough = new Map<StochPeriod, number>();
    const updated = new Map<StochPeriod, number>();
    let loading = true;
    let generation = 0;
    let disconnected = false;
    let paint: number | undefined;
    const publish = () => {
      if (signal.aborted || paint !== undefined) return;
      paint = window.setTimeout(() => {
        paint = undefined;
        setSnapshot({ symbol, bars: { ...bars }, loading: loading || disconnected, now: Date.now() / 1000 });
      }, 160);
    };
    async function load(periods: readonly StochPeriod[]) {
      const request = ++generation;
      loading = true;
      publish();
      await Promise.all(periods.map(async (period) => {
        try {
          const rows = await getKlines(symbol, period, chartKey === "equityChart" ? 1020 : 300, AbortSignal.any([signal, AbortSignal.timeout(15_000)]));
          if (signal.aborted || request !== generation || !rows.length) return;
          const live = bars[period] ?? [];
          const last = rows[rows.length - 1].time;
          // A tick received during the request is newer than the matching snapshot tail.
          if (updated.get(period) === request && live.length && live[live.length - 1].time >= last) {
            const tail = live.filter((row) => row.time >= last);
            bars[period] = [...(tail[0].time === last ? rows.slice(0, -1) : rows), ...tail];
          } else {
            bars[period] = rows;
          }
          publish();
        } catch { /* Retry missing intervals on the next health check. */ }
      }));
      if (signal.aborted || request !== generation) return;
      loading = false;
      publish();
    }
    void load(periods);
    const unsubscribe = marketRealtime.subscribe({ symbol, interval: "1m", handler: (event) => {
      if (signal.aborted) return;
      if (event.type === "disconnected") { disconnected = true; publish(); return; }
      if (event.type === "gap" && event.symbol === symbol && event.interval === "1m") {
        void load(periods);
        return;
      }
      if ((event.type !== "ticker" && event.type !== "kline") || event.symbol !== symbol) return;
      if (disconnected) { disconnected = false; void load(periods); }
      const time = event.type === "kline" ? event.candle.time : (event.eventTime || Date.now()) / 1000;
      const price = event.type === "kline" ? event.candle.close : event.price;
      if (!Number.isFinite(time) || !Number.isFinite(price) || price <= 0) return;
      for (const period of periods) {
        const width = intervalSeconds[period];
        const bucket = Math.floor(time / width) * width;
        const closed = event.type === "kline" && sourceClosesBucket(bucket, width, time, 60, event.closed);
        if (closed) closedThrough.set(period, Math.max(closedThrough.get(period) ?? 0, bucket));
        else if (bucket <= (closedThrough.get(period) ?? 0)) continue;
        const previous = bars[period] ?? [];
        // A lone tick must not make a failed daily history request look complete.
        if (!previous.length && (chartKey === "equityChart" || period === "1d")) continue;
        const next = event.type === "kline" ? mergeBucketKline(previous, event.candle, bucket, closed)
          : mergeTicker(previous, event.price, bucket);
        if (next !== previous) {
          updated.set(period, generation);
          bars[period] = next;
          publish();
        }
      }
    } });
    const check = window.setInterval(() => {
      if (loading) return;
      const now = Date.now() / 1000;
      const missing = periods.filter((period) => {
        const rows = bars[period];
        if (!rows?.length || (chartKey !== "equityChart" && period !== "1d" && rows.length < 34)) return true;
        // Recover gaps across EMA144 without continually reloading newly listed contracts.
        const required = chartKey === "equityChart" ? 34 : 144;
        const width = intervalSeconds[period];
        const last = rows.length - 1;
        return rows[last].time + 2 * width <= now ||
          rows.slice(-required).some((row, i, tail) => i > 0 && row.time - tail[i - 1].time !== width);
      });
      if (missing.length) void load(missing);
      publish();
    }, 30_000);
    return () => {
      controller.abort();
      unsubscribe();
      window.clearTimeout(paint);
      window.clearInterval(check);
    };
  }, [symbol, active, periods, chartKey, getKlines, marketRealtime]);
  return active && snapshot.symbol === symbol ? snapshot : empty;
}
