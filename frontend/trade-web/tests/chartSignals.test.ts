import { detectChartSignals, initialSignalLayers, visibleChartSignals } from "../src/lib/chartSignals.js";
import { EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, EMA55_COLOR } from "../src/lib/signals.js";

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

// Same continuation fixture as the Python detector, reflected for long entries.
for (const width of [180, 300, 900, 3600, 14400, 86400]) {
  for (const sign of [1, -1]) {
    const closes = [...Array<number>(170).fill(200), ...Array.from({ length: 35 }, (_, i) => 200 - sign * (i + 1) / 2),
      ...[1, 2, 3].map(i => 200 - sign * 17.5 + sign * i)];
    const candles = closes.map((close, i) => {
      const open = i === 206 ? 200 + sign * 4 : close - sign * .1;
      return { time: i * width, open, close, high: Math.max(open, close) + 10, low: Math.min(open, close) - 10, volume: 1 };
    });
    const time = 206 * width;
    const groups = detectChartSignals(candles, width, time, time);
    const visible = visibleChartSignals(groups, initialSignalLayers, []);
    check(visible.length === 2 && visible.every(m => m.time === time), "only the closed shared candle is marked");
    check(visible.every(m => m.shape === (sign > 0 ? "triangle-down" : "triangle-up")), "correct direction");
    const selected = groups[EMA55_TOUCH_TYPE][0];
    check(selected.color === EMA55_COLOR && groups[EMA_CROSS_TYPE].length === 1, "independent markers");
    check(visibleChartSignals(groups, initialSignalLayers, [selected]).length === 2, "selecting an existing mark cannot duplicate it");
    check(visibleChartSignals(groups, { [EMA_CROSS_TYPE]: "hidden", [EMA55_TOUCH_TYPE]: "removed" }, []).length === 0, "both controls clear drawings");
    const next = detectChartSignals(candles, width, time + width, time + width);
    check(next[EMA55_TOUCH_TYPE].length === 1 && !next[EMA_CROSS_TYPE].length, "seed bars are excluded and newly closed bars appear");
    const gap = detectChartSignals(candles.filter((_, i) => i !== 130), width, time, time);
    check(!gap[EMA55_TOUCH_TYPE].length && !gap[EMA_CROSS_TYPE].length, "a gap resets warmup");
  }
}
console.log("Main chart automatic signal detection and selection checks passed");
