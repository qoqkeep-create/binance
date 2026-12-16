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
const long = evaluateEntry(snapshot);
check(long.alignment === "多头排列" && long.total?.long === 100 && long.total.short === 0, "complete long");
const short = evaluateEntry({ ...snapshot, ema21: 1, ema144: 3, macd: { dif: -1, dea: -2, histogram: 2 }, k: 81 });
check(short.alignment === "空头排列" && short.total?.short === 100 && short.total.long === 0, "complete short");
for (const [ema21, ema55, ema144, bull, bear] of [
  [2, 1, 3, 15, 15], [2, 3, 1, 15, 15], [3, 1, 2, 30, 0], [1, 3, 2, 0, 30],
  [2, 2, 1, 15, 0], [2, 3, 2, 0, 15], [3, 2, 2, 30, 0], [2, 2, 2, 0, 0],
]) {
  const result = evaluateEntry({ ...snapshot, ema21, ema55, ema144 });
  check(result.alignment === "未形成排列", "strict alignment");
  check(result.total?.long === bull + 60 && result.total.short === bear, "two independent comparisons, no bonus");
}
for (const [dif, dea, bull, bear] of [
  [1, 2, 30, 0], [-2, -1, 15, 0], [-1, -2, 0, 30], [2, 1, 0, 15],
  [1, -1, 0, 15], [-3, 1, 15, 0], [0, 0, 0, 0],
]) {
  const macd = { dif, dea, histogram: 2 * (dif - dea) };
  const result = evaluateEntry({ ...snapshot, macd });
  check(result.scores.macd?.long === bull && result.scores.macd.short === bear, "cross and zero axis preference");
  check(result.macdState === macdOutlook(macd).state, "same water line as overview");
}
for (const [k, bull, bear] of [[0, 30, 0], [19.999, 30, 0], [20, 15, 15], [80, 15, 15], [80.001, 0, 30]]) {
  const result = evaluateEntry({ ...snapshot, k });
  check(result.scores.stoch?.long === bull && result.scores.stoch.short === bear, "strict %K boundaries");
}
for (const missing of [{ k: NaN }, { d: null }, { ema144: null }, { macd: { ...snapshot.macd, dea: null } }]) {
  check(evaluateEntry({ ...snapshot, ...missing }).total === null, "never give points for missing data");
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
check(evaluateEntry(read(bars.slice(-144))).total !== null, "144 consecutive bars");
for (const missing of [read([]), read(bars, now + 600), read(bars, now - 300), read(bars.slice(-143)),
  read(bars.filter((_, i) => i !== 210)), read(bars.map((c, i) => i === 299 ? { ...c, close: NaN } : c))]) {
  check(evaluateEntry(missing).total === null, "gaps and stale, invalid or insufficient candles suppress totals");
}
check(formatMacdValue(null) === "—" && formatStochRsi(null) === "—" && formatStochRsi(50, 1) === "50.0", "format");
console.log("Live entry scoring, comparisons, direction, customized indicators, freshness and gaps passed");
