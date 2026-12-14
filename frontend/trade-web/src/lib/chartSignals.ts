import type { Candle } from "./binance.js";
import { intervalSeconds, type ChartInterval } from "./analysisIndicators.js";
import { ema, macd, stochRsi } from "./chartIndicators.js";
import { crossDirection, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, SIGNAL_TYPES, signalRule, touchDirection, touchLevel, type SignalRow } from "./signals.js";

export type SignalDisplay = "visible" | "hidden" | "removed";
export type SignalLayers = Record<string, SignalDisplay>;
export const initialSignalLayers: SignalLayers = Object.fromEntries(SIGNAL_TYPES.map(({ id }) => [id, "visible"]));

// Chart indicators are configurable. The two signals always use their own fixed parameters.
export function detectChartSignals(candles: Candle[], symbol: string, interval: ChartInterval, first: number, closedThrough: number): SignalRow[] {
  const seconds = intervalSeconds[interval];
  const result: SignalRow[] = [];
  let run: Candle[] = [];
  function scan() {
    if (run.length < 144) return;
    const closes = run.map(c => c.close);
    const fast = ema(closes, 21), mid = ema(closes, 55), slow = ema(closes, 144);
    const oscillator = stochRsi(closes), convergence = macd(closes);
    for (let i = 143; i < run.length; i++) {
      const { time, high, low, open, close } = run[i];
      if (time < first) continue;
      const a = fast[i]!, b = mid[i]!, c = slow[i]!;
      const makeRow = (type: string, direction: SignalRow["direction"], level: number): SignalRow => {
        const rule = signalRule(type);
        return {
          symbol, interval, direction, level, signal_type: type, rule_version: rule.version, name: rule.name,
          trigger_open_time: time * 1000, trigger_time: (time + seconds) * 1000 - 1, score: 100, price: close,
          ohlc: { open, close, high, low }, ema21: a, ema55: b, ema144: c,
        };
      };
      const crossed = crossDirection(open, close, a, b, c);
      if (crossed) result.push(makeRow(EMA_CROSS_TYPE, crossed, 144));
      const level = touchLevel(low, high, b, c);
      if (!level) continue;
      const { dif, dea } = convergence[i];
      const k = oscillator[i].k;
      if (k === null || dif === null || dea === null) continue;
      const touched = touchDirection(a, c, k, dif, dea);
      if (touched) result.push({ ...makeRow(EMA55_TOUCH_TYPE, touched, level), stoch_k: k, macd_dif: dif, macd_dea: dea });
    }
  }
  for (const candle of candles) {
    const { time, high, low, open, close } = candle;
    if (time > closedThrough) break;
    if (run.length && time !== run[run.length - 1].time + seconds) {
      scan();
      run = [];
    }
    if (!candle.seeded && time % seconds === 0 && [open, high, low, close].every(Number.isFinite)
      && low > 0 && low <= Math.min(open, close) && high >= Math.max(open, close)) run.push(candle);
  }
  scan();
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
  const matches = (row: SignalRow) => row.symbol === symbol && row.interval === interval && layers[row.signal_type] === "visible";
  for (const [key, row] of overrides) if (row && matches(row)) rows.set(key, row);
  for (const row of detected) {
    const key = signalCandleKey(row);
    if (matches(row) && overrides.get(key) !== null) rows.set(key, row);
  }
  return rows;
}
