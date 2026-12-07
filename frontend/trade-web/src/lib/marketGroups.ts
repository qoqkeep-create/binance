import type { MarketRow } from "./binance.js";

export const MARKET_GROUPS = [
  ["watchlist", "自选"], ["top20", "市值前 20"], ["gainers", "涨幅榜"],
  ["losers", "跌幅榜"], ["nearHigh", "顶部"], ["nearLow", "底部"],
] as const;

export type MarketGroup = typeof MARKET_GROUPS[number][0];
export type DailyRanges = Record<string, { high: string; low: string }>;
export type RankedMarketRow = MarketRow & { rangeDistance?: number };
export type MarketGroups = { top20: MarketRow[]; all: MarketRow[] };

export const isMarketGroup = (value: unknown): value is MarketGroup => MARKET_GROUPS.some(([group]) => group === value);

export function rankMarketCap(rows: MarketRow[]): MarketRow[] {
  return rows.filter((row) => row.rank !== undefined)
    .sort((a, b) => a.rank! - b.rank!)
    .slice(0, 20).map((row, index) => ({ ...row, rank: index + 1 }));
}

export function filterExcludedMarkets(groups: MarketGroups, excluded: ReadonlySet<string>): MarketGroups {
  if (!excluded.size) return groups;
  const all = groups.all.filter((row) => !excluded.has(row.symbol));
  return { all, top20: rankMarketCap(all) };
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
