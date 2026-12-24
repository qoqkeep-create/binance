import type { Candle } from "./binance.js";
import { intervalSeconds, type ChartInterval } from "./analysisIndicators.js";
import { closedCandleRuns } from "./closedCandles.js";
import { ema, macd, stochRsi } from "./chartIndicators.js";
import {
  ALIGN_MOMENTUM_TYPE,
  alignMomentumDirection,
  chartSupportsRule,
  SIGNAL_TYPES,
  signalRule,
  TOUCH_GAP_BARS,
  type SignalRow,
} from "./signals.js";

export type SignalDisplay = "visible" | "hidden" | "removed";
export type SignalLayers = Record<string, SignalDisplay>;
export const initialSignalLayers: SignalLayers = Object.fromEntries(SIGNAL_TYPES.map(({ id }) => [id, "visible"]));

// One detector per continuous series. Only accepted contacts advance a line's window.
export function touchTracker() {
  const last = new Map<string, number>();
  return (index: number, direction: SignalRow["direction"], levels: number[]) => levels.filter(level => {
    const key = direction + ":" + level;
    const previous = last.get(key);
    if (previous !== undefined && index - previous < TOUCH_GAP_BARS) return false;
    last.set(key, index);
    return true;
  });
}

// Chart indicators are configurable. The signals always use their own fixed parameters.
export function detectChartSignals(candles: Candle[], symbol: string, interval: ChartInterval, first: number, closedThrough: number): SignalRow[] {
  if (!chartSupportsRule(ALIGN_MOMENTUM_TYPE, interval)) return [];
  const seconds = intervalSeconds[interval];
  const result: SignalRow[] = [];
  for (const run of closedCandleRuns(candles, seconds, closedThrough)) {
    if (run.length < 144) continue;
    const closes = run.map(c => c.close);
    const fast = ema(closes, 21), mid = ema(closes, 55), slow = ema(closes, 144);
    const oscillator = stochRsi(closes), convergence = macd(closes);
    const rule = signalRule(ALIGN_MOMENTUM_TYPE);
    for (let i = 143; i < run.length; i++) {
      const { time, high, low, open, close } = run[i];
      if (time < first) continue;
      const a = fast[i], b = mid[i], c = slow[i];
      const { dif, dea } = convergence[i];
      const k = oscillator[i].k;
      if (a === null || b === null || c === null || k === null || dif === null || dea === null) continue;
      const direction = alignMomentumDirection(low, high, a, b, c, k, dif, dea);
      if (!direction) continue;
      result.push({
        symbol, interval, direction, level: 144, signal_type: ALIGN_MOMENTUM_TYPE, rule_version: rule.version,
        name: direction === "long" ? "EMA 排列回调做多" : "EMA 排列反弹做空",
        trigger_open_time: time * 1000, trigger_time: (time + seconds) * 1000 - 1, score: 100, price: close,
        ohlc: { open, close, high, low }, ema21: a, ema55: b, ema144: c,
        stoch_k: k, macd_dif: dif, macd_dea: dea,
      });
    }
  }
  return result;
}

// One occurrence per rule and source candle, even if a later price correction changes the touched EMA.
export function signalCandleKey(row: SignalRow) {
  return [row.symbol, row.interval, row.signal_type, row.rule_version, row.trigger_time].join("|");
}

export function mergeSignalRows(first: readonly SignalRow[], second: readonly SignalRow[]) {
  const rows = new Map<string, SignalRow>();
  for (const row of [...first, ...second]) rows.set(signalCandleKey(row), row);
  return [...rows.values()].sort((a, b) => b.trigger_time - a.trigger_time || signalCandleKey(a).localeCompare(signalCandleKey(b)));
}

// Only the main chart's exact market and source interval may enter its marker series.
// Null overrides suppress a single automatic marker without affecting the rest of its layer.
export function visibleChartSignals(detected: SignalRow[], symbol: string, interval: string, layers: SignalLayers,
  overrides: ReadonlyMap<string, SignalRow | null>) {
  const rows = new Map<string, SignalRow>();
  const matches = (row: SignalRow) => row.symbol === symbol && row.interval === interval
    && chartSupportsRule(row.signal_type, interval) && layers[row.signal_type] === "visible";
  for (const [key, row] of overrides) if (row && matches(row)) rows.set(key, row);
  for (const row of detected) {
    const key = signalCandleKey(row);
    if (matches(row) && overrides.get(key) !== null) rows.set(key, row);
  }
  return rows;
}
