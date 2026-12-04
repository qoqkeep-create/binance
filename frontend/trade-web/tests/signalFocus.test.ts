import { fetchSignalWindow, signalCandleIndex, signalCandleTime, signalFocusRange } from "../src/lib/signalFocus.js";
import type { Candle } from "../src/lib/binance.js";
function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
const candle = (time: number): Candle => ({ time, open: 100, close: 101, high: 102, low: 99, volume: 1 });
const solHourlyOpen = Date.parse("2026-12-04T06:00:00+08:00") / 1000;
for (const [width, expected] of [
  [180, solHourlyOpen], [300, solHourlyOpen], [900, solHourlyOpen], [3600, solHourlyOpen],
  [14400, Date.parse("2026-12-04T04:00:00+08:00") / 1000],
  [86400, Date.parse("2026-12-03T00:00:00Z") / 1000],
]) {
  const surrounding = [expected - width, expected, expected + width].map(candle);
  assert(signalCandleIndex(surrounding, solHourlyOpen, width) === 1, "each chart interval must locate the candle containing the original SOL signal open");
}
const open = 1_800_000_000;
for (const width of [900, 3600, 14400, 86400]) {
  const aligned = Math.floor(open / width) * width;
  assert(signalCandleTime((aligned * 1000 + width * 1000 - 1) / 1000, width) === aligned, "close minus one millisecond maps to the original candle for each signal period");
  assert(signalCandleTime(aligned, width) === aligned, "already aligned open time stays unchanged");
  assert(signalCandleIndex([candle(aligned), candle(aligned + 2 * width)], aligned + width + 5, width) === -1, "missing candles must never focus the next candle");
}
const controller = new AbortController();
let before = 0;
const rows = await fetchSignalWindow(open + 899, 900, async (limit, boundary, signal) => {
  assert(limit === 300 && signal === controller.signal, "target window preserves bounded request and cancellation");
  before = boundary;
  return [candle(open + 900), candle(open), candle(open)];
}, controller.signal);
assert(before === (open + 151 * 900) * 1000, "historical requests are anchored near the signal rather than latest history");
assert(rows.length === 2 && signalCandleIndex(rows, open + 899, 900) === 0, "target history is sorted, deduplicated and exactly locatable");
const range = signalFocusRange(0, 80);
assert(range.from === -40 && range.to === 40, "even first or last candles can be centered with whitespace padding");
let cancelled = false;
try {
  await fetchSignalWindow(open, 900, async () => { controller.abort(); return [candle(open)]; }, controller.signal);
} catch (error) { cancelled = error instanceof DOMException && error.name === "AbortError"; }
assert(cancelled, "a late response must be discarded when its signal request was cancelled");
console.log("Signal candle alignment and history focus tests passed");
