import { intervalSeconds } from "./analysisIndicators.js";
import type { Candle } from "./binance.js";
import { macd, stochRsi, type MacdPoint, type StochPoint } from "./chartIndicators.js";
import type { IndicatorSettings } from "./indicatorSettings.js";

export const STOCH_PERIODS = ["3m", "5m", "15m", "1h", "4h"] as const;
export type StochPeriod = typeof STOCH_PERIODS[number] | "1d";
export interface StochReading extends StochPoint {
  period: StochPeriod;
  previous?: StochPoint;
}
type Tone = "low" | "high" | "neutral";
export function stochZone(value: number | null): Tone {
  if (value === null || !Number.isFinite(value)) return "neutral";
  return value < 20 ? "low" : value > 80 ? "high" : "neutral";
}

export function macdOutlook({ dif, dea }: MacdPoint) {
  if (dif === null || dea === null || !Number.isFinite(dif) || !Number.isFinite(dea)) {
    return { state: "—", focus: "—", tone: "flat" };
  }
  if (dif === dea) return { state: "持平", focus: "观察", tone: "flat" };
  // Keep showing the current side of the cross on subsequent candles. Match
  // the entry checklist's mean when the two lines straddle zero.
  const above = dif + dea >= 0;
  if (dif < dea) return above
    ? { state: "水上死叉", focus: "优先找多", tone: "bull" }
    : { state: "水下死叉", focus: "次选找多", tone: "secondary" };
  return above
    ? { state: "水上金叉", focus: "观察", tone: "flat" }
    : { state: "水下金叉", focus: "优先找空", tone: "bear" };
}

export function histogramText(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  const compact = String(Number(value.toPrecision(3)));
  return compact.length <= 7 ? compact : value.toExponential(1);
}

export function readOverview(period: StochPeriod, candles: readonly Candle[],
  settings: Pick<IndicatorSettings, "stoch" | "macd">, now: number): StochReading & { macd: MacdPoint } {
  const width = intervalSeconds[period];
  const last = candles.length - 1;
  const empty = { period, k: null, d: null, macd: { dif: null, dea: null, histogram: null } };
  // A fresh tick after a missing bucket must not bridge a gap in the RSI history.
  if (last < 0 || candles[last].time + 2 * width <= now || candles[last].time > now + 60) return empty;
  let first = last;
  while (first > 0 && candles[first].time - candles[first - 1].time === width) first--;
  const closes = candles.slice(first).map((row) => row.close);
  const { stoch, macd: params } = settings;
  const points = stochRsi(closes, stoch.rsi, stoch.stoch, stoch.k, stoch.d);
  const values = macd(closes, params.fast, params.slow, params.signal);
  return { period, ...points[points.length - 1], previous: points[points.length - 2], macd: values[values.length - 1] };
}

type Direction = "bull" | "bear" | "flat";
export interface StochSummary { label: string; direction: Direction }
export function summarizeStoch(readings: StochReading[]): StochSummary {
  const valid = readings.filter(({ k, d }) => Number.isFinite(k) && Number.isFinite(d));
  if (valid.length !== STOCH_PERIODS.length) return { label: "数据不足", direction: "flat" };
  const low = valid.filter(({ k }) => stochZone(k) === "low");
  const high = valid.filter(({ k }) => stochZone(k) === "high");
  const short = (period: StochPeriod) => period === "3m" || period === "5m";
  const long = (period: StochPeriod) => period === "1h" || period === "4h";
  if (low.length && high.length) {
    const split = (low.some(({ period }) => short(period)) && high.some(({ period }) => long(period)))
      || (high.some(({ period }) => short(period)) && low.some(({ period }) => long(period)));
    return { label: split ? "长短周期分歧" : "多空分歧", direction: "flat" };
  }
  // Follow the terminal's existing contrarian %K convention. Each timeframe counts once.
  const extremes = low.length ? low : high;
  if (!extremes.length) return { label: "中性 · 暂无共振", direction: "flat" };
  const bullish = low.length > 0;
  const direction = bullish ? "bull" : "bear";
  if (extremes.length >= 3) {
    return { label: `${extremes.length} 周期共振 · ${bullish ? "看多" : "看空"}`, direction };
  }
  const crosses = extremes.filter(({ k, d, previous }) => {
    if (previous?.k == null || previous.d == null || k == null || d == null) return false;
    return bullish ? previous.k <= previous.d && k > d : previous.k >= previous.d && k < d;
  });
  if (crosses.length) {
    const scope = crosses.length > 1 ? "双周期" : crosses[0].period;
    return { label: `${scope} ${bullish ? "低位金叉" : "高位死叉"}`, direction };
  }
  if (extremes.length === 2) {
    const scope = extremes.every(({ period }) => long(period)) ? "大周期" :
      extremes.every(({ period }) => short(period)) ? "短周期" : "双周期";
    return { label: `${scope}共振 · ${bullish ? "偏多" : "偏空"}`, direction };
  }
  return { label: `${extremes[0].period} ${bullish ? "超卖" : "超买"} · 观察`, direction: "flat" };
}
