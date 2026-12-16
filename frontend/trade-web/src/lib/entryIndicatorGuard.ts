import type { Candle } from "./binance.js";
import { ema, type MacdPoint, type StochPoint } from "./chartIndicators.js";
import type { IndicatorSettings } from "./indicatorSettings.js";
import { macdOutlook, readOverview, STOCH_PERIODS, stochZone } from "./stochOverview.js";

export type EntryPeriod = typeof STOCH_PERIODS[number];
export type EntryDirection = "long" | "short";
export interface EntrySelection {
  period: EntryPeriod;
  direction: EntryDirection;
}
interface EntryReading extends StochPoint {
  ema21: number | null;
  ema55: number | null;
  ema144: number | null;
  macd: MacdPoint;
}

export function readEntryIndicators(period: EntryPeriod, bars: readonly Candle[],
  settings: Pick<IndicatorSettings, "stoch" | "macd">, now: number): EntryReading {
  const { closes, k, d, macd } = readOverview(period, bars, settings, now);
  // The entry rules always use 21/55/144, independent of visible EMA overlays.
  const latest = (length: number) => ema(closes, length)[closes.length - 1] ?? null;
  return { ema21: latest(21), ema55: latest(55), ema144: latest(144), k, d, macd };
}

function finite(value: number | null): value is number {
  return value !== null && Number.isFinite(value);
}

function compare(a: number | null, b: number | null) {
  if (!finite(a) || !finite(b)) return null;
  // SMA seeds of different lengths can differ by rounding on a flat market.
  if (Math.abs(a - b) <= Math.max(Math.abs(a), Math.abs(b)) * 1e-12) return "=";
  return a > b ? ">" : "<";
}

type Points = { long: number; short: number };
const macdScores: Record<ReturnType<typeof macdOutlook>["state"], Points | null> = {
  水上死叉: { long: 30, short: 0 },
  水下死叉: { long: 15, short: 0 },
  水下金叉: { long: 0, short: 30 },
  水上金叉: { long: 0, short: 15 },
  持平: { long: 0, short: 0 },
  "—": null,
};

export function evaluateEntry({ ema21, ema55, ema144, macd, k, d }: EntryReading, direction: EntryDirection) {
  const vs55 = compare(ema21, ema55);
  const vs144 = compare(ema21, ema144);
  const relation = direction === "long" ? ">" : "<";
  // Choose one condition. The order of the two slower EMAs is immaterial.
  const emaMatch = vs55 === null || vs144 === null ? null
    : vs55 === relation && vs144 === relation ? "both"
    : vs55 === relation ? "55"
    : vs144 === relation ? "144" : "none";
  const macdState = macdOutlook(macd).state;
  const zone = finite(k) && finite(d) ? stochZone(k) : null;
  const extreme = direction === "long" ? "low" : "high";
  const scores = {
    ema: emaMatch === null ? null : emaMatch === "both" ? 40 : emaMatch === "none" ? 0 : 15,
    macd: macdScores[macdState]?.[direction] ?? null,
    stoch: zone === null ? null : zone === "neutral" ? 15 : zone === extreme ? 30 : 0,
  };
  const total = scores.ema === null || scores.macd === null || scores.stoch === null
    ? null : scores.ema + scores.macd + scores.stoch;
  return { emaMatch, relation, macdState, zone, scores, total };
}
