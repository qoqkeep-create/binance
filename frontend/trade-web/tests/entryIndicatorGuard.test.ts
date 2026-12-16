import { evaluateEntry, readEntryIndicators } from "../src/lib/entryIndicatorGuard.js";
import { DEFAULT_INDICATORS } from "../src/lib/indicatorSettings.js";
import { buildChartIndicators } from "../src/lib/chartIndicators.js";
import { formatMacdValue, formatStochRsi, macdOutlook, readOverview } from "../src/lib/stochOverview.js";

function check(condition: unknown, reason: string) {
  if (!condition) throw new Error(reason);
}
const snapshot = {
  ema21: 3, ema55: 2, ema144: 1, macd: { dif: 1, dea: 2, histogram: -2 }, k: 19, d: 21,
};
const long = evaluateEntry(snapshot, "long");
check(long.emaMatch === "both" && long.total === 100 && evaluateEntry(snapshot, "short").total === 0, "complete long");
const bearish = { ...snapshot, ema21: 1, ema144: 3, macd: { dif: -1, dea: -2, histogram: 2 }, k: 81 };
const short = evaluateEntry(bearish, "short");
check(short.emaMatch === "both" && short.total === 100 && evaluateEntry(bearish, "long").total === 0, "complete short");
for (const [ema21, ema55, ema144, bull, bear] of [
  [2, 1, 3, "55", "144"], [2, 3, 1, "144", "55"],
  [3, 1, 2, "both", "none"], [1, 3, 2, "none", "both"],
  [2, 2, 1, "144", "none"], [2, 3, 2, "none", "55"],
  [3, 2, 2, "both", "none"], [1, 2, 2, "none", "both"], [2, 2, 2, "none", "none"],
] as const) {
  const current = { ...snapshot, ema21, ema55, ema144 };
  const points = { both: 40, "55": 15, "144": 15, none: 0 };
  const up = evaluateEntry(current, "long");
  const down = evaluateEntry(current, "short");
  check(up.emaMatch === bull && down.emaMatch === bear, "one EMA condition per direction");
  check(up.total === points[bull] + 60 && down.total === points[bear], "no slower EMA ordering requirement or stacking");
}
for (const [dif, dea, bull, bear] of [
  [1, 2, 30, 0], [-2, -1, 15, 0], [-1, -2, 0, 30], [2, 1, 0, 15],
  [1, -1, 0, 15], [-3, 1, 15, 0], [0, 0, 0, 0],
]) {
  const macd = { dif, dea, histogram: 2 * (dif - dea) };
  const result = evaluateEntry({ ...snapshot, macd }, "long");
  check(result.scores.macd === bull && evaluateEntry({ ...snapshot, macd }, "short").scores.macd === bear, "cross and zero axis preference");
  check(result.macdState === macdOutlook(macd).state, "same water line as overview");
}
for (const [k, bull, bear] of [[0, 30, 0], [19.999, 30, 0], [20, 15, 15], [80, 15, 15], [80.001, 0, 30]]) {
  check(evaluateEntry({ ...snapshot, k }, "long").scores.stoch === bull &&
    evaluateEntry({ ...snapshot, k }, "short").scores.stoch === bear, "strict %K boundaries");
}
for (const missing of [{ k: NaN }, { d: null }, { ema144: null }, { macd: { ...snapshot.macd, dea: null } }]) {
  check(evaluateEntry({ ...snapshot, ...missing }, "long").total === null, "never give points for missing data");
}

const bars = Array.from({ length: 300 }, (_, i) => ({
  time: 300 * (i + 1), close: 100 + Math.sin(i * 0.7), high: 102, low: 98, open: 100, volume: 5,
}));
const now = 300 * 300 + 25;
const settings = { ...DEFAULT_INDICATORS, stoch: { ...DEFAULT_INDICATORS.stoch, rsi: 9 },
  macd: { ...DEFAULT_INDICATORS.macd, fast: 7, slow: 19, signal: 8 } };
const read = (rows: typeof bars, at = now) => readEntryIndicators("5m", rows, settings, at);
const live = read(bars);
const top = readOverview("5m", bars, settings, now);
const full = buildChartIndicators(bars, settings);
check(live.k === top.k && live.d === top.d && live.macd.dif === top.macd.dif && live.macd.dea === top.macd.dea,
  "readings follow customized chart settings");
check(live.ema21 === full.ema21[299] && live.ema55 === full.ema55[299] && live.ema144 === full.ema144[299],
  "same EMA input");
const tick = read(bars.map((c, i) => i === 299 ? { ...c, close: 99 } : c));
check(tick.ema21 !== live.ema21 && tick.macd.dif !== live.macd.dif && tick.k !== live.k, "update before close");
check(evaluateEntry(read(bars.slice(-144)), "short").total !== null, "144 consecutive bars");
for (const missing of [read([]), read(bars, now + 600), read(bars, now - 300), read(bars.slice(-143)),
  read(bars.filter((_, i) => i !== 210)), read(bars.map((c, i) => i === 299 ? { ...c, close: NaN } : c))]) {
  check(evaluateEntry(missing, "short").total === null, "gaps and stale, invalid or insufficient candles suppress totals");
}
check(formatMacdValue(null) === "—" && formatStochRsi(null) === "—" && formatStochRsi(50, 1) === "50.0", "format");
console.log("Live entry scoring, comparisons, direction, customized indicators, freshness and gaps passed");
