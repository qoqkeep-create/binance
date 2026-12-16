import type { Candle } from "./binance.js";
import { intervalSeconds, type ChartInterval } from "./analysisIndicators.js";
import { closedCandleRuns } from "./closedCandles.js";
import { ema, macd, stochRsi, supertrend } from "./chartIndicators.js";
import { chartSupportsRule, ST_FLIP_TYPE, ST_FLIP_PARAMS, dailyTouchDirection, DAILY_TOUCH_TYPE, crossDirection, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, SIGNAL_TYPES, signalRule, touchDirection, touchLevels, TOUCH_GAP_BARS, type SignalRow } from "./signals.js";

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
  const seconds = intervalSeconds[interval];
  const result: SignalRow[] = [];
  for (const run of closedCandleRuns(candles, seconds, closedThrough)) {
    const scanFlip = chartSupportsRule(ST_FLIP_TYPE, interval);
    if (run.length < (scanFlip ? 55 : 144)) continue;
    const closes = run.map(c => c.close);
    const fast = ema(closes, 21), mid = ema(closes, 55), slow = ema(closes, 144);
    const oscillator = stochRsi(closes), convergence = macd(closes);
    const trend = scanFlip ? supertrend(run, ST_FLIP_PARAMS.supertrendPeriod, ST_FLIP_PARAMS.supertrendMultiplier) : null;
    const freshTouches = touchTracker();
    let pendingFlip: number | undefined;
    for (let i = trend ? 1 : 143; i < run.length; i++) {
      const { time, high, low, open, close } = run[i];
      const b = mid[i];
      // Consume a first touch in the warmup prefix, even if it is outside the visible chart.
      let flip: number | undefined;
      const direction = trend?.[i].direction;
      if (trend && direction && trend[i - 1].direction && trend[i - 1].direction !== direction) {
        pendingFlip = time;
      } else if (pendingFlip !== undefined && b !== null && low <= b && b <= high) {
        flip = pendingFlip;
        pendingFlip = undefined;
      }
      if (b === null) continue;
      const a = fast[i]!, c = slow[i] ?? undefined;
      const makeRow = (type: string, direction: SignalRow["direction"], level: number): SignalRow => {
        const rule = signalRule(type);
        return {
          symbol, interval, direction, level, signal_type: type, rule_version: rule.version, name: rule.name,
          trigger_open_time: time * 1000, trigger_time: (time + seconds) * 1000 - 1, score: 100, price: close,
          ohlc: { open, close, high, low }, ema21: a, ema55: b, ema144: c,
        };
      };
      if (time >= first && flip !== undefined) {
        result.push({ ...makeRow(ST_FLIP_TYPE, direction === 1 ? "long" : "short", 55),
          supertrend_flip_time: flip * 1000, supertrend_direction: direction === 1 ? "up" : "down" });
      }
      if (c === undefined) continue;
      if (time >= first) {
        const crossed = crossDirection(open, close, a, b, c);
        if (crossed) result.push(makeRow(EMA_CROSS_TYPE, crossed, 144));
      }
      const levels = touchLevels(low, high, b, c);
      if (!levels.length) continue;
      const { dif, dea } = convergence[i];
      const k = oscillator[i].k;
      if (k !== null && dif !== null && dea !== null) {
        const touched = touchDirection(a, c, k, dif, dea);
        // The warmup prefix participates even when it is outside the displayed chart.
        const eligible = touched ? freshTouches(i, touched, levels) : [];
        if (time >= first && touched && eligible.length) {
          result.push({ ...makeRow(EMA55_TOUCH_TYPE, touched, eligible[0]), touch_levels: eligible,
            name: "EMA" + eligible.join("/") + " 触线", stoch_k: k, macd_dif: dif, macd_dea: dea });
        }
      }
      if (time < first) continue;
      const daily = dailyTouchDirection(interval, low, high, a, b, c);
      if (daily) result.push(makeRow(DAILY_TOUCH_TYPE, daily, 144));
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
