import type { Candle } from "./binance";
import type { PositionRow } from "./tradeApi";

type Holding = Pick<PositionRow, "symbol" | "side" | "exchange_size" | "size" | "opened_at" | "created_at">;
export interface PositionEntry { time: number; text: "B" | "S" }

function entryTime(raw: Holding["created_at"]): number | null {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  const numeric = Number(value);
  const seconds = Number.isFinite(numeric)
    ? numeric >= 1e12 ? numeric / 1000 : numeric
    : Date.parse(value) / 1000;
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

export function positionEntries(rows: readonly Holding[], symbol: string): PositionEntry[] {
  const entries: PositionEntry[] = [];
  for (const row of rows) {
    if (row.symbol.toUpperCase() !== symbol.toUpperCase()) continue;
    const quantity = Number(row.exchange_size ?? row.size);
    if (!Number.isFinite(quantity) || quantity === 0) continue;
    const side = String(row.side).toLowerCase();
    const text = ["0", "long", "buy"].includes(side) ? "B" : ["1", "short", "sell"].includes(side) ? "S" : null;
    const time = entryTime(row.opened_at) ?? entryTime(row.created_at);
    if (text && time !== null) entries.push({ time, text });
  }
  return entries;
}

/** Locate the actual candle, never the nearest neighbour across a missing interval. */
export function entryCandle(candles: readonly Candle[], time: number, period: number) {
  let left = 0, right = candles.length;
  while (left < right) {
    const middle = (left + right) >>> 1;
    if (candles[middle].time <= time) left = middle + 1;
    else right = middle;
  }
  const candle = candles[left - 1];
  return candle && !candle.seeded && time < candle.time + period ? candle : null;
}

export const ENTRY_SIZE = 16;
export type EntryObstacle = { left: number; right: number; top: number; bottom: number };

/** Keep the candle centre fixed and move outwards past labels on the same side. */
export function entryTop(x: number, wick: number, below: boolean, obstacles: EntryObstacle[]) {
  const gap = 3;
  let top = below ? wick + gap : wick - gap - ENTRY_SIZE;
  const nearby = obstacles.filter(box => box.left < x + ENTRY_SIZE / 2 && box.right > x - ENTRY_SIZE / 2);
  nearby.sort((a, b) => below ? a.top - b.top : b.bottom - a.bottom);
  for (const box of nearby) {
    if (top < box.bottom + gap && top + ENTRY_SIZE > box.top - gap) {
      top = below ? box.bottom + gap : box.top - gap - ENTRY_SIZE;
    }
  }
  return top;
}
