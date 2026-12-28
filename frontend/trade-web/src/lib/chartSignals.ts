import type { Candle } from "./binance.js";
import { intervalSeconds, type ChartInterval } from "./analysisIndicators.js";
import { closedCandleRuns } from "./closedCandles.js";
import { ema, macd, stochRsi, supertrend } from "./chartIndicators.js";
import {
  ALIGN_MOMENTUM_TYPE,
  alignMomentumDirection,
  chartSupportsRule,
  SIGNAL_TYPES,
  signalRule,
  ST_FLIP_DUAL_PRE_FLIP_BARS,
  ST_FLIP_DUAL_TYPE,
  ST_FLIP_PARAMS,
  stFlipDualDirection,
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
  const runAlign = chartSupportsRule(ALIGN_MOMENTUM_TYPE, interval);
  const runFlipDual = chartSupportsRule(ST_FLIP_DUAL_TYPE, interval);
  if (!runAlign && !runFlipDual) return [];
  const seconds = intervalSeconds[interval];
  const result: SignalRow[] = [];
  for (const run of closedCandleRuns(candles, seconds, closedThrough)) {
    if (run.length < 144) continue;
    const closes = run.map(c => c.close);
    const fast = ema(closes, 21), mid = ema(closes, 55), slow = ema(closes, 144);
    if (runAlign) {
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
    if (runFlipDual) {
      const st = supertrend(run, ST_FLIP_PARAMS.supertrendPeriod, ST_FLIP_PARAMS.supertrendMultiplier);
      const rule = signalRule(ST_FLIP_DUAL_TYPE);
      let prevDir: 1 | -1 | null = null;
      let pendingFlipOpenMs: number | null = null;
      let pendingEmaCrossOpenMs: number | null = null;
      let prevFast: number | null = null;
      let prevSlow: number | null = null;
      let lastCrossUpMs: number | null = null;
      let lastCrossDownMs: number | null = null;
      type PreTouch = {
        time: number; open: number; high: number; low: number; close: number;
        a: number; b: number; c: number; crossMs: number;
      };
      let firstPreTouchLong: PreTouch | null = null;
      let firstPreTouchShort: PreTouch | null = null;
      const barMs = seconds * 1000;
      const pushHit = (
        bar: { time: number; open: number; high: number; low: number; close: number },
        direction: "long" | "short",
        trendDir: "up" | "down",
        a: number, b: number, c: number,
        flipMs: number, crossMs: number,
      ) => {
        if (bar.time < first) return;
        const barsSinceCross = Math.max(0, Math.floor((bar.time * 1000 - crossMs) / barMs));
        result.push({
          symbol, interval, direction, level: 144, touch_levels: [55, 144],
          signal_type: ST_FLIP_DUAL_TYPE, rule_version: rule.version,
          name: direction === "long" ? "ST6 翻转双触做多" : "ST6 翻转双触做空",
          trigger_open_time: bar.time * 1000, trigger_time: (bar.time + seconds) * 1000 - 1, score: 100, price: bar.close,
          ohlc: { open: bar.open, close: bar.close, high: bar.high, low: bar.low }, ema21: a, ema55: b, ema144: c,
          supertrend_flip_time: flipMs, supertrend_direction: trendDir,
          ema_cross_time: crossMs, bars_since_ema_cross: barsSinceCross,
          parameters: { emaFast: 21, emaMid: 55, emaSlow: 144, ...ST_FLIP_PARAMS },
        });
      };
      for (let i = 0; i < run.length; i++) {
        const a = fast[i], b = mid[i], c = slow[i];
        const openMs = run[i].time * 1000;
        if (a !== null && c !== null) {
          if (prevFast !== null && prevSlow !== null) {
            if (prevFast <= prevSlow && a > c) {
              lastCrossUpMs = openMs;
              firstPreTouchLong = null;
            } else if (prevFast >= prevSlow && a < c) {
              lastCrossDownMs = openMs;
              firstPreTouchShort = null;
            }
          }
          prevFast = a;
          prevSlow = c;
          if (b !== null) {
            const { time, open, high, low, close } = run[i];
            if (a > c && lastCrossUpMs !== null && firstPreTouchLong === null
                && stFlipDualDirection(low, high, a, b, c, "up") === "long") {
              firstPreTouchLong = { time, open, high, low, close, a, b, c, crossMs: lastCrossUpMs };
            } else if (a < c && lastCrossDownMs !== null && firstPreTouchShort === null
                && stFlipDualDirection(low, high, a, b, c, "down") === "short") {
              firstPreTouchShort = { time, open, high, low, close, a, b, c, crossMs: lastCrossDownMs };
            }
          }
        }
        const dir = st[i].direction;
        if (dir === null) continue;
        if (prevDir !== null && prevDir !== dir) {
          pendingFlipOpenMs = null;
          pendingEmaCrossOpenMs = null;
          if (a !== null && c !== null) {
            if ((dir === 1 && a <= c) || (dir === -1 && a >= c)) {
              pendingFlipOpenMs = openMs;
            } else {
              const crossMs = dir === 1 ? lastCrossUpMs : lastCrossDownMs;
              if (crossMs !== null && openMs - crossMs >= 0 && openMs - crossMs <= ST_FLIP_DUAL_PRE_FLIP_BARS * barMs) {
                const pre = dir === 1 ? firstPreTouchLong : firstPreTouchShort;
                if (pre !== null && pre.crossMs === crossMs) {
                  pushHit(pre, dir === 1 ? "long" : "short", dir === 1 ? "up" : "down", pre.a, pre.b, pre.c, openMs, crossMs);
                } else {
                  pendingFlipOpenMs = openMs;
                  pendingEmaCrossOpenMs = crossMs;
                }
              }
            }
          }
          prevDir = dir;
          continue;
        }
        prevDir = dir;
        if (pendingFlipOpenMs === null || i < 143) continue;
        if (a === null || b === null || c === null) continue;
        const trendDir: "up" | "down" = dir === 1 ? "up" : "down";
        const emaOk = trendDir === "down" ? (a < c || (a < b && b < c)) : (a > c || (a > b && b > c));
        if (!emaOk) continue;
        if (pendingEmaCrossOpenMs === null) pendingEmaCrossOpenMs = openMs;
        const { time, high, low, open, close } = run[i];
        const direction = stFlipDualDirection(low, high, a, b, c, trendDir);
        if (!direction) continue;
        const flipMs = pendingFlipOpenMs;
        const crossMs = pendingEmaCrossOpenMs;
        pendingFlipOpenMs = null;
        pendingEmaCrossOpenMs = null;
        pushHit({ time, open, high, low, close }, direction, trendDir, a, b, c, flipMs, crossMs);
      }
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
