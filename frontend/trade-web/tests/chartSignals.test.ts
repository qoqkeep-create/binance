import { detectChartSignals, initialSignalLayers, visibleChartSignals, mergeSignalRows, signalCandleKey } from "../src/lib/chartSignals.js";
import { DAILY_TOUCH_TYPE, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, EMA55_COLOR, signalRowToMarker, signalIdentity, touchAlignment, touchDirection } from "../src/lib/signals.js";

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

for (const sign of [1, -1]) {
  const fast = 100 + 2 * sign, slow = 100 - 2 * sign;
  const direction = sign === 1 ? "long" : "short";
  check(touchAlignment(fast, 100, slow) === direction, "EMA55 strictly between EMA21 and EMA144");
  for (const mid of [fast, slow, fast + sign, slow - sign]) {
    check(touchAlignment(fast, mid, slow) === null, "ties and unordered EMAs have no three-line label");
  }
  check(touchDirection(fast, slow, 50 - sign * 40, sign, 2 * sign) === direction, "the original EMA21/144 condition remains sufficient");
  check(!touchDirection(fast, slow, 50, sign, 2 * sign), "alignment cannot bypass StochRSI");
  check(!touchDirection(fast, slow, 50 - sign * 40, 2 * sign, sign), "alignment cannot bypass MACD");
}

// Same continuation fixture as the Python detector, reflected for long entries.
for (const [interval, width] of [["3m", 180], ["5m", 300], ["15m", 900], ["1h", 3600], ["4h", 14400], ["1d", 86400]] as const) {
  const symbol = "BTCUSDT";
  for (const sign of [1, -1]) {
    const closes = [...Array<number>(170).fill(200), ...Array.from({ length: 35 }, (_, i) => 200 - sign * (i + 1) / 2),
      ...[1, 2, 3].map(i => 200 - sign * 17.5 + sign * i)];
    const candles = closes.map((close, i) => {
      const open = i === 206 ? 200 + sign * 4 : close - sign * .1;
      return { time: i * width, open, close, high: Math.max(open, close) + 10, low: Math.min(open, close) - 10, volume: 1 };
    });
    const time = 206 * width;
    const rows = detectChartSignals(candles, symbol, interval, time, time);
    const show = (overrides = new Map()) => visibleChartSignals(rows, symbol, interval, initialSignalLayers, overrides);
    const visible = [...show().values()].map(signalRowToMarker);
    const count = interval === "1d" ? 3 : 2;
    check(rows.some(row => row.signal_type === DAILY_TOUCH_TYPE) === (interval === "1d"), "daily contacts stay on daily candles");
    check(visible.length === count && visible.every(m => m.time === time), "only the closed shared candle is marked");
    check(visible.every(m => m.shape === (sign > 0 ? "triangle-down" : "triangle-up")), "correct direction");
    const selected = rows.find(row => row.signal_type === EMA55_TOUCH_TYPE)!;
    check(touchAlignment(selected.ema21!, selected.ema55!, selected.ema144!) === selected.direction, "aligned candle uses the same purple marker");
    check(rows.filter(row => row.signal_type === EMA55_TOUCH_TYPE).length === 1, "overlapping EMA conditions count once");
    const key = signalCandleKey(selected);
    check(selected.trigger_time === (time + width) * 1000 - 1 && selected.trigger_open_time === time * 1000, "list uses source candle timestamps");
    check(signalRowToMarker(selected).color === EMA55_COLOR && rows.some(r => r.signal_type === EMA_CROSS_TYPE), "independent markers");
    check(show(new Map([[key, selected]])).size === count, "selecting an existing mark cannot duplicate it");
    check(show(new Map([[key, null]])).size === count - 1, "cancel one of several signals on the same candle");
    const other = { ...selected, interval: interval === "3m" ? "1h" : "3m" };
    const otherSymbol = { ...selected, symbol: "ETHUSDT" };
    const mixed = [other, otherSymbol, ...rows];
    const all = new Map(mixed.map(row => [signalCandleKey(row), row]));
    check(visibleChartSignals(mixed, symbol, interval, initialSignalLayers, all).size === count, "no projections from other periods or symbols");
    check(visibleChartSignals(mixed, symbol, interval, { [EMA_CROSS_TYPE]: "hidden", [EMA55_TOUCH_TYPE]: "removed" }, all).size === 0, "both controls clear drawings");
    const next = detectChartSignals(candles, symbol, interval, time + width, time + width);
    check(next.length === 1 && next[0].signal_type === EMA55_TOUCH_TYPE, "seed bars are excluded and newly closed bars appear");
    const merged = mergeSignalRows([...mixed, ...next], rows);
    check(merged.length === count + 3 && signalIdentity(merged[0]) === signalIdentity(next[0]), "deduplicate within a rule only and show latest first");
    const gap = detectChartSignals(candles.filter((_, i) => i !== 130), symbol, interval, time, time);
    check(!gap.length, "a gap resets warmup");
  }
}
console.log("Main chart automatic signal detection and selection checks passed");

for (const sign of [1, -1]) {
  const candles = Array.from({ length: 151 }, (_, i) => {
    const close = 300 + sign * i;
    return { time: i * 86400, open: close, close, high: close + 1, low: close - 1, volume: 1 };
  });
  const last = candles[candles.length - 1];
  last.high = 500;
  last.low = 100;
  const detect = (through: number) => detectChartSignals(candles, "BTCUSDT", "1d", last.time, through);
  check(!detect(last.time - 1).length, "do not anticipate the current day");
  const hits = detect(last.time);
  check(hits.length === 1 && hits[0].signal_type === DAILY_TOUCH_TYPE &&
    hits[0].direction === (sign > 0 ? "long" : "short"), "doji with both contacts and no momentum confirmation");
}
