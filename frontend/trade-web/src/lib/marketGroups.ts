import type { MarketRow } from "./binance.js";

export type DailyRanges = Record<string, { high: string; low: string }>;
export type RankedMarketRow = MarketRow & { rangeDistance?: number };
export type MarketGroups = { top20: MarketRow[]; all: MarketRow[] };

export function rankMarketCap(rows: MarketRow[]): MarketRow[] {
  return rows.filter((row) => row.rank !== undefined)
    .sort((a, b) => a.rank! - b.rank!)
    .slice(0, 20);
}

export function rankNearDailyExtreme(rows: MarketRow[], ranges: DailyRanges, group: "nearHigh" | "nearLow"): RankedMarketRow[] {
  return rows.flatMap((row) => {
    const range = ranges[row.symbol];
    if (!range || !Number.isFinite(row.lastPrice) || row.lastPrice <= 0) return [];
    const extreme = Number(group === "nearHigh" ? range.high : range.low);
    if (!Number.isFinite(extreme) || extreme <= 0) return [];
    const change = group === "nearHigh" ? extreme - row.lastPrice : row.lastPrice - extreme;
    const distance = Math.max(0, change / extreme);
    return distance <= 0.05 + Number.EPSILON ? [{ ...row, rangeDistance: distance }] : [];
  }).sort((a, b) => a.rangeDistance - b.rangeDistance || a.symbol.localeCompare(b.symbol));
}
