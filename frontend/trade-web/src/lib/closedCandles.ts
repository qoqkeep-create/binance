import type { Candle } from "./binance.js";
import { bucketStart } from "./analysisIndicators.js";

// Don't let a missing candle or a ticker-only seed join two independent histories.
export function closedCandleRuns(candles: Candle[], seconds: number, closedThrough: number) {
  const runs: Candle[][] = [];
  let run: Candle[] = [];
  for (const candle of candles) {
    const { time, high, low, open, close } = candle;
    if (time > closedThrough) break;
    if (run.length && time !== run[run.length - 1].time + seconds) run = [];
    if (!candle.seeded && time === bucketStart(time, seconds) && [open, high, low, close].every(Number.isFinite)
      && low > 0 && low <= Math.min(open, close) && high >= Math.max(open, close)) {
      if (!run.length) runs.push(run);
      run.push(candle);
    }
  }
  return runs;
}
