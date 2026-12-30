import { detectChartSignals, initialSignalLayers, visibleChartSignals, mergeSignalRows, signalCandleKey } from "../src/lib/chartSignals.js";
import { ALIGN_MOMENTUM_TYPE, ALIGN_MOMENTUM_COLOR, ST_FLIP_DUAL_TYPE, ST_FLIP_DUAL_COLOR, chartSupportsRule, alignMomentumDirection, signalRowToMarker, signalIdentity } from "../src/lib/signals.js";

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

for (const sign of [1, -1]) {
  const fast = 100 + 2 * sign;
  const slow = 100 - 2 * sign;
  const k = sign > 0 ? 5 : 95;
  const dif = sign * 0.5;
  const dea = sign * 1.0;
  check(alignMomentumDirection(sign > 0 ? 98.4 : 99, sign > 0 ? 101 : 101.6, fast, 100, slow, k, dif, dea) === (sign > 0 ? "long" : "short"), "align momentum predicate matches direction near EMA144");
  check(alignMomentumDirection(sign > 0 ? 97.5 : 101.5, sign > 0 ? 98.5 : 102.5, fast, 100, slow, k, dif, dea) === (sign > 0 ? "long" : "short"), "align momentum predicate matches EMA144 touch");
  check(!alignMomentumDirection(99.8, 100.2, fast, 100, slow, k, dif, dea), "EMA55-only touch is excluded");
  check(!alignMomentumDirection(sign > 0 ? 99.0 : 100.2, sign > 0 ? 99.5 : 100.8, fast, 100, slow, k, dif, dea), "too far from EMA144 is excluded");
  check(!alignMomentumDirection(sign > 0 ? 97.5 : 101.5, sign > 0 ? 98.5 : 102.5, 100 + 8 * sign, 100, slow, k, dif, dea), "excessive EMA spread is excluded");
  check(!alignMomentumDirection(sign > 0 ? 97.5 : 101.5, sign > 0 ? 98.5 : 102.5, fast, 100, slow, sign > 0 ? 10 : 90, dif, dea), "exact StochRSI boundary is excluded");
  check(!alignMomentumDirection(sign > 0 ? 97.5 : 101.5, sign > 0 ? 98.5 : 102.5, fast, 100, slow, k, 0, dea), "dif=0 is excluded");
  check(!alignMomentumDirection(sign > 0 ? 97.5 : 101.5, sign > 0 ? 98.5 : 102.5, fast, 100, slow, k, dea, dif), "wrong MACD side is excluded");
}

for (const [interval, width] of [["5m", 300], ["15m", 900], ["1h", 3600], ["4h", 14400], ["1d", 86400]] as const) {
  const symbol = "BTCUSDT";
  check(chartSupportsRule(ALIGN_MOMENTUM_TYPE, interval) === (interval === "1h"), "rule only runs on 1h");
  for (const sign of [1, -1]) {
    const closes = [
      ...Array<number>(170).fill(200),
      ...Array.from({ length: 35 }, (_, i) => 200 + sign * (i + 1) * 0.35),
      ...[1, 2, 3, 4, 5, 6].map((i) => 200 + sign * 12.25 - sign * i * 0.6),
    ];
    const candles = closes.map((close, i) => ({
      time: i * width,
      open: close - sign * 0.1,
      close,
      high: close + (i >= 200 ? 15 : 1),
      low: close - (i >= 200 ? 15 : 1),
      volume: 1,
    }));
    const last = candles[candles.length - 1];
    const rows = detectChartSignals(candles, symbol, interval, 0, last.time);
    if (interval !== "1h") {
      check(rows.filter((r) => r.signal_type === ALIGN_MOMENTUM_TYPE).length === 0, "no 1h align-momentum signals emitted outside 1h");
      continue;
    }
    check(rows.length >= 1, "1h detects the aligned pullback");
    for (const row of rows) {
      check(row.signal_type === ALIGN_MOMENTUM_TYPE, "only new rule emitted");
      check(row.direction === (sign > 0 ? "long" : "short"), "correct direction");
      check(row.trigger_time === (row.trigger_open_time! + width * 1000 - 1), "trigger_time is candle close");
      const marker = signalRowToMarker(row);
      check(marker.color === ALIGN_MOMENTUM_COLOR && marker.color === "#D4A017", "muted yellow marker color");
      check(marker.shape === (sign > 0 ? "triangle-up" : "triangle-down"), "marker direction matches");
    }
    const sample = rows[0];
    const key = signalCandleKey(sample);
    const show = (overrides = new Map()) => visibleChartSignals(rows, symbol, interval, initialSignalLayers, overrides);
    check(show(new Map([[key, sample]])).size === rows.length, "selecting an existing mark cannot duplicate it");
    check(show(new Map([[key, null]])).size === rows.length - 1, "canceling a mark hides it");
    check(visibleChartSignals(rows, symbol, interval, { [ALIGN_MOMENTUM_TYPE]: "hidden" }, new Map()).size === 0, "hidden layer clears drawings");
    check(visibleChartSignals(rows, symbol, interval, { [ALIGN_MOMENTUM_TYPE]: "removed" }, new Map()).size === 0, "removed layer clears drawings");
    const merged = mergeSignalRows([sample, sample], rows);
    check(merged.length === rows.length && signalIdentity(merged[0]) === signalIdentity(rows[rows.length - 1]), "dedupe and newest-first");
    const gap = detectChartSignals(candles.filter((_, i) => i !== 130), symbol, interval, sample.trigger_open_time! / 1000, sample.trigger_open_time! / 1000);
    check(gap.length === 0, "gap resets indicator warmup");
  }
}

console.log("Main chart 1H align-momentum signal detection and selection checks passed");

for (const [interval, width] of [["5m", 300], ["15m", 900], ["1h", 3600], ["4h", 14400], ["1d", 86400]] as const) {
  check(chartSupportsRule(ST_FLIP_DUAL_TYPE, interval), `ST6 dual-touch runs on ${interval}`);
  for (const sign of [-1, 1] as const) {
    const base = 100;
    const candles = Array.from({ length: 190 }, (_, i) => {
      let close = base;
      if (i < 150) close = base - sign * i * 0.1;
      else if (i < 170) close = (base - sign * 14.9) + sign * (i - 149) * 1.4;
      else close = (base - sign * 14.9) + sign * 28.0 + sign * (i - 169) * 0.2;
      return { time: i * width, open: close - sign * 0.1, close, high: close + 0.5, low: close - 0.5, volume: 1 };
    });
    // Add two qualifying dual-touch candles after flip: only the first should fire.
    const refClose = candles[candles.length - 1].close;
    const touch1 = {
      time: candles.length * width,
      open: refClose,
      close: refClose,
      high: Math.max(refClose + 1, 125),
      low: Math.min(refClose - 1, 75),
      volume: 1,
    };
    const touch2 = { ...touch1, time: (candles.length + 1) * width };
    candles.push(touch1, touch2);
    const rows = detectChartSignals(candles, "XAUUSD", interval, 0, touch2.time)
      .filter((r) => r.signal_type === ST_FLIP_DUAL_TYPE);
    check(rows.length === 1, `${interval} ST6 dual-touch fires exactly once per flip`);
    check(rows[0].direction === (sign > 0 ? "long" : "short"), `${interval} ST6 dual-touch direction matches flip`);
    check(rows[0].trigger_open_time === touch1.time * 1000, `${interval} ST6 dual-touch triggers on first qualifying candle`);
    const marker = signalRowToMarker(rows[0]);
    check(marker.color === ST_FLIP_DUAL_COLOR && marker.color === "#A855F7", "ST6 dual-touch <= 30 bars uses purple");
    check(marker.shape === (sign > 0 ? "triangle-up" : "triangle-down"), "ST6 dual-touch marker shape matches");
  }
}
check(!chartSupportsRule(ST_FLIP_DUAL_TYPE, "3m"), "removed 3m interval is excluded");
check(!chartSupportsRule(ST_FLIP_DUAL_TYPE, "30m"), "unsupported 30m interval is excluded");

console.log("Main chart 5M ST6 flip dual-touch signal detection checks passed");

{
  // Reject flip when EMA21 < EMA144 already formed BEFORE ST6 flipped down
  const width = 300;
  const candles = [
    ...Array.from({ length: 150 }, (_, i) => {
      const p = 100 + i * 0.1;
      return { time: i * width, open: p, close: p, high: p + 6, low: p - 6, volume: 1 };
    }),
    ...Array.from({ length: 35 }, (_, j) => {
      const p = 115 - (j + 1) * 0.35;
      return { time: (150 + j) * width, open: p, close: p, high: p + 4, low: p - 4, volume: 1 };
    }),
    ...Array.from({ length: 15 }, (_, j) => {
      const p = 102 - (j + 1) * 5.0;
      return { time: (185 + j) * width, open: p, close: p, high: p + 1, low: p - 1, volume: 1 };
    }),
  ];
  const touch = { time: candles.length * width, open: 27, close: 27, high: 120, low: 26.5, volume: 1 };
  candles.push(touch);
  const rows = detectChartSignals(candles, "XAUUSD", "5m", 0, touch.time)
    .filter((r) => r.signal_type === ST_FLIP_DUAL_TYPE);
  check(rows.length === 0, "5m ST6 dual-touch rejects flip when EMA21 < EMA144 formed before ST6 switch");
}
