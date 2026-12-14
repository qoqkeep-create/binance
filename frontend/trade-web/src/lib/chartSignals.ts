import type { Candle } from "./binance.js";
import { ema, macd, stochRsi } from "./chartIndicators.js";
import type { SignalMarker } from "./signalMarkerView.js";
import { candleSignalMarker, crossDirection, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, SIGNAL_TYPES, touchDirection, touchLevel } from "./signals.js";

export type SignalDisplay = "visible" | "hidden" | "removed";
export type SignalLayers = Record<string, SignalDisplay>;
export const initialSignalLayers: SignalLayers = Object.fromEntries(SIGNAL_TYPES.map(({ id }) => [id, "visible"]));
export type ChartSignals = Record<string, SignalMarker[]>;

// Chart indicators are configurable. The two signals always use their own fixed parameters.
export function detectChartSignals(candles: Candle[], seconds: number, first: number, closedThrough: number): ChartSignals {
  const result: ChartSignals = { [EMA_CROSS_TYPE]: [], [EMA55_TOUCH_TYPE]: [] };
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
      const crossed = crossDirection(open, close, a, b, c);
      if (crossed) result[EMA_CROSS_TYPE].push(candleSignalMarker(EMA_CROSS_TYPE, crossed, time, high, low));
      if (!touchLevel(low, high, b, c)) continue;
      const { dif, dea } = convergence[i];
      const touched = touchDirection(a, c, oscillator[i].k!, dif!, dea!);
      if (touched) result[EMA55_TOUCH_TYPE].push(candleSignalMarker(EMA55_TOUCH_TYPE, touched, time, high, low));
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

export function visibleChartSignals(groups: ChartSignals, layers: SignalLayers, selected: SignalMarker[]) {
  const markers = [...selected];
  for (const { id } of SIGNAL_TYPES) {
    if (layers[id] !== "visible") continue;
    for (const marker of groups[id] ?? []) {
      // A selection from the signal rail may already be drawn on this candle.
      if (!selected.some(item => item.time === marker.time && item.color === marker.color)) markers.push(marker);
    }
  }
  return markers;
}
