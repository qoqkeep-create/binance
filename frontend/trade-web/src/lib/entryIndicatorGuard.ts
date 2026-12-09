import type { Candle } from "./binance.js";
import { buildChartIndicators } from "./chartIndicators.js";

export const ENTRY_INDICATOR_INTERVALS = [
  { value: "3m", label: "3 分钟", seconds: 180 },
  { value: "15m", label: "15 分钟", seconds: 900 },
  { value: "1h", label: "1 小时", seconds: 3600 },
  { value: "4h", label: "4 小时", seconds: 14_400 },
] as const;

export type EntryIndicatorInterval = (typeof ENTRY_INDICATOR_INTERVALS)[number]["value"];
export type EntryIndicatorMap = Record<EntryIndicatorInterval, EntryIndicatorSnapshot>;

export type MacdCrossState = "金叉" | "死叉";
export type MacdZeroZone = "0 轴上方" | "0 轴下方";

export interface EntryIndicatorSnapshot {
  stochRsi: number | null;
  macd: number | null;
  macdCross: MacdCrossState | null;
  macdZone: MacdZeroZone | null;
}

export type IndicatorBias = "建议做多" | "建议做空" | "无偏向" | "持续观察";

export type KeyLevelOption = "ema144" | "ema55" | "ema21" | "manual";
export type ReversalCandleOption = "yes" | "no";
export type FibChecklistOption = "0.5" | "0.618" | "0.786";

export interface EntryChecklistState {
  orderInterval: EntryIndicatorInterval | null;
  stochIntervals: EntryIndicatorInterval[];
  macdIntervals: EntryIndicatorInterval[];
  keyLevelIntervals: EntryIndicatorInterval[];
  keyLevels: KeyLevelOption[];
  reversalCandle: ReversalCandleOption | null;
  fibLevels: FibChecklistOption[];
}

export const KEY_LEVEL_OPTIONS: ReadonlyArray<{ id: KeyLevelOption; label: string }> = [
  { id: "ema144", label: "ema144" },
  { id: "ema55", label: "ema55" },
  { id: "ema21", label: "ema21" },
  { id: "manual", label: "手动支撑位/压力位" },
];

export const REVERSAL_CANDLE_OPTIONS: ReadonlyArray<{ id: ReversalCandleOption; label: string }> = [
  { id: "yes", label: "有" },
  { id: "no", label: "无" },
];

export const FIB_CHECKLIST_OPTIONS: readonly FibChecklistOption[] = ["0.5", "0.618", "0.786"];

export function createEmptyEntryIndicatorMap(): EntryIndicatorMap {
  return {
    "3m": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
    "15m": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
    "1h": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
    "4h": { stochRsi: null, macd: null, macdCross: null, macdZone: null },
  };
}

export function createEmptyEntryChecklist(): EntryChecklistState {
  return {
    orderInterval: null,
    stochIntervals: [],
    macdIntervals: [],
    keyLevelIntervals: [],
    keyLevels: [],
    reversalCandle: null,
    fibLevels: [],
  };
}

export function countEntryChecklistDone(state: EntryChecklistState): number {
  const required = state.orderInterval;
  let done = 0;
  if (state.stochIntervals.length > 0 && (!required || state.stochIntervals.includes(required))) done += 1;
  if (state.macdIntervals.length > 0 && (!required || state.macdIntervals.includes(required))) done += 1;
  if (
    state.keyLevels.length > 0
    && state.keyLevelIntervals.length > 0
    && (!required || state.keyLevelIntervals.includes(required))
  ) {
    done += 1;
  }
  if (state.reversalCandle !== null) done += 1;
  if (state.fibLevels.length > 0) done += 1;
  return done;
}

export function isEntryChecklistComplete(state: EntryChecklistState): boolean {
  return state.orderInterval !== null && countEntryChecklistDone(state) === 5;
}

export function stochRsiBias(value: number | null): IndicatorBias {
  if (value === null || !Number.isFinite(value)) return "无偏向";
  if (value < 20) return "建议做多";
  if (value > 80) return "建议做空";
  return "无偏向";
}

export function macdBias(cross: MacdCrossState | null, zone: MacdZeroZone | null): IndicatorBias {
  if (zone === "0 轴上方" && cross === "死叉") return "建议做多";
  if (zone === "0 轴下方" && cross === "金叉") return "建议做空";
  return "持续观察";
}

export function extractEntryIndicators(candles: Candle[]): EntryIndicatorSnapshot {
  if (!candles.length) {
    return { stochRsi: null, macd: null, macdCross: null, macdZone: null };
  }
  const indicators = buildChartIndicators(candles);
  const lastIndex = indicators.times.length - 1;
  const stochRsi = indicators.stoch[lastIndex]?.k ?? null;
  const macdPoint = indicators.macd[lastIndex];
  const macd = macdPoint?.histogram ?? null;
  const hasDifDea = macdPoint && macdPoint.dif !== null && macdPoint.dea !== null;
  const macdCross: MacdCrossState | null = hasDifDea
    ? (macdPoint.dif! >= macdPoint.dea! ? "金叉" : "死叉")
    : null;
  const macdZone: MacdZeroZone | null = hasDifDea
    ? (macdPoint.dif! >= 0 && macdPoint.dea! >= 0
      ? "0 轴上方"
      : macdPoint.dif! < 0 && macdPoint.dea! < 0
        ? "0 轴下方"
        : (macdPoint.dif! + macdPoint.dea! >= 0 ? "0 轴上方" : "0 轴下方"))
    : null;
  return { stochRsi, macd, macdCross, macdZone };
}

export function formatStochRsi(value: number | null): string {
  return value === null || !Number.isFinite(value) ? "—" : value.toFixed(2);
}

export function formatMacdValue(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs > 0 && abs < 0.0001) return value.toFixed(6);
  return value.toFixed(4);
}
