import type { Candle } from "./binance.js";
import { ema, type MacdPoint, type StochPoint } from "./chartIndicators.js";
import type { IndicatorSettings } from "./indicatorSettings.js";
import { macdOutlook, readOverview, STOCH_PERIODS, stochZone } from "./stochOverview.js";

export type EntryPeriod = typeof STOCH_PERIODS[number];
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

export function evaluateEntry({ ema21, ema55, ema144, macd, k, d }: EntryReading) {
  const vs55 = compare(ema21, ema55);
  const vs144 = compare(ema21, ema144);
  const slow = compare(ema55, ema144);
  const aligned = vs55 === ">" && slow === ">" ? "多头排列"
    : vs55 === "<" && slow === "<" ? "空头排列" : "未形成排列";
  const macdState = macdOutlook(macd).state;
  const zone = finite(k) && finite(d) ? stochZone(k) : null;
  const pair = (relation: typeof vs55) => relation && ({
    long: relation === ">" ? 15 : 0, short: relation === "<" ? 15 : 0,
  });
  const scores = {
    vs55: pair(vs55),
    vs144: pair(vs144),
    alignment: vs55 && vs144 && slow ? {
      long: aligned === "多头排列" ? 10 : 0, short: aligned === "空头排列" ? 10 : 0,
    } : null,
    macd: macdScores[macdState],
    stoch: zone && { long: zone === "low" ? 30 : zone === "high" ? 0 : 15,
      short: zone === "high" ? 30 : zone === "low" ? 0 : 15 },
  };
  // Never present an incomplete sum as a score out of 100.
  const total = Object.values(scores).reduce<Points | null>((sum, points) =>
    sum && points && { long: sum.long + points.long, short: sum.short + points.short }, { long: 0, short: 0 });
  return { vs55, vs144, alignment: scores.alignment ? aligned : "—", macdState, zone, scores, total };
}
