import { useEffect, useState } from "react";
import { bucketStart, intervalSeconds, type KnownInterval } from "./lib/analysisIndicators";
import { useMarketData } from "./MarketData";
import { priceZoneHistory, type ZoneLevels } from "./lib/priceZones";

interface Page {
  symbol: string;
  interval: KnownInterval;
  end: number;
  history: Map<number, ZoneLevels>;
  missing: boolean;
}

// Fetch native candles, never resample the shorter chart (3m does not divide
// 5m). One page covers 300 review bars and the same 720-bar seed as the chart.
export function useUpperZones(symbol: string, interval: KnownInterval, latest: number | null, cursor: number | null) {
  const { getKlines } = useMarketData();
  const [page, setPage] = useState<Page>();
  const width = intervalSeconds[interval];
  const stride = 300 * width;
  const end = latest === null || cursor === null ? null : latest - Math.floor((latest - cursor) / stride) * stride;

  useEffect(() => {
    if (end === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number;
    const load = async (attempt: number) => {
      const newest = bucketStart(Date.now() / 1000, width) - width;
      const before = end < newest - width ? (end + width) * 1000 : undefined;
      try {
        const rows = await getKlines(symbol, interval, 1020, AbortSignal.any([signal, AbortSignal.timeout(12000)]), before);
        if (signal.aborted) return;
        const missing = !rows.some(row => row.time === end);
        setPage({ symbol, interval, end, history: priceZoneHistory(rows, width, end), missing });
        if (!missing) return;
      } catch {
        if (signal.aborted) return;
        setPage({ symbol, interval, end, history: new Map(), missing: true });
      }
      // Allow a delayed final candle or a cold weekly history to arrive.
      if (attempt < 3) timer = window.setTimeout(() => load(attempt + 1), [1500, 5000, 15000][attempt]);
    };
    timer = window.setTimeout(() => load(0), 140);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [symbol, interval, end, width, getKlines]);

  // A late response must never leak levels between symbols or timeframes.
  return page?.symbol === symbol && page.interval === interval && page.end === end ? page : undefined;
}
