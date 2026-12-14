import type { Candle } from "./binance.js";
import { wilderAtr } from "./chartIndicators.js";
import { closedCandleRuns } from "./closedCandles.js";

export const ZONE_RULE = {
  flank: 3, atrLength: 14, halfWidth: 0.35, reaction: 0.75, expiry: 120, breakMargin: 0.5,
} as const;

export type ZoneSide = "support" | "resistance";
export interface PriceZone {
  side: ZoneSide;
  center: number;
  radius: number;
  tests: number;
  confirmedAt: number | null;
  lastTest: number;
}

export type ZonePair = Partial<Record<ZoneSide, PriceZone>>;
const { flank, atrLength, halfWidth, reaction, expiry, breakMargin } = ZONE_RULE;

// Use the last bar of a tied extreme. A touch also needs a close away from the
// wick by the confirmation bar, so flat, illiquid runs don't generate levels.
function pivot(rows: Candle[], i: number, side: ZoneSide, atr: number) {
  const field = side === "support" ? "low" : "high";
  const sign = side === "support" ? 1 : -1;
  const price = rows[i][field];
  let rebound = 0;
  for (let j = i - flank; j <= i + flank; j++) {
    const delta = sign * (rows[j][field] - price);
    if (delta < 0 || (j > i && delta === 0)) return null;
    if (j >= i) rebound = Math.max(rebound, sign * (rows[j].close - price));
  }
  return rebound >= reaction * atr ? price : null;
}

function recordTest(levels: PriceZone[], side: ZoneSide, price: number, atr: number, time: number, seconds: number) {
  let match: PriceZone | undefined;
  for (const zone of levels) {
    const distance = Math.abs(zone.center - price);
    if (zone.side === side && distance <= zone.radius && (!match || distance < Math.abs(match.center - price))) match = zone;
  }
  if (!match) {
    levels.push({ side, center: price, radius: halfWidth * atr, tests: 1, lastTest: time, confirmedAt: null });
  } else if (time - match.lastTest >= (flank * 2 + 1) * seconds) {
    // Replace, never mutate a level referenced by an earlier snapshot.
    levels[levels.indexOf(match)] = {
      ...match, tests: match.tests + 1, lastTest: time, confirmedAt: match.confirmedAt ?? time,
    };
  }
}

function nearest(levels: PriceZone[], close: number): ZonePair {
  const distance = (z: PriceZone) => Math.max(0, Math.abs(z.center - close) - z.radius);
  const ranked = levels.filter(z => z.confirmedAt !== null).sort((a, b) =>
    distance(a) - distance(b) || b.tests - a.tests || b.lastTest - a.lastTest);
  const first = ranked[0];
  if (!first) return {};
  const result: ZonePair = { [first.side]: first };
  const other = ranked.find(z => z.side !== first.side && Math.abs(z.center - first.center) > first.radius + z.radius);
  if (other) result[other.side] = other;
  return result;
}

/** Snapshots keyed by the opening timestamp of each closed bar. Moving the
 * viewport back must not reveal a later test, breakout or change of ranking. */
export function priceZoneHistory(candles: Candle[], seconds: number, closedThrough: number) {
  const history = new Map<number, ZonePair>();
  for (const rows of closedCandleRuns(candles, seconds, closedThrough)) {
    const atr = wilderAtr(rows, atrLength);
    let levels: PriceZone[] = [];
    for (let i = atrLength - 1 + flank; i < rows.length; i++) {
      const { close, time } = rows[i];
      levels = levels.filter(zone => {
        if (time - zone.lastTest > expiry * seconds) return false;
        const sign = zone.side === "support" ? 1 : -1;
        const beyond = (price: number) => (zone.center - price) * sign - zone.radius;
        return beyond(close) <= 0 || (beyond(rows[i - 1].close) <= 0 && beyond(close) <= breakMargin * atr[i - 1]!);
      });

      const p = i - flank;
      const scale = atr[p]!;
      if (scale > 0) {
        for (const side of ["support", "resistance"] as const) {
          const price = pivot(rows, p, side, scale);
          if (price !== null) recordTest(levels, side, price, scale, time, seconds);
        }
      }
      if (levels.length) history.set(time, nearest(levels, close));
    }
  }
  return history;
}
