import { buildChartIndicators } from "../src/lib/chartIndicators.js";
import { DEFAULT_INDICATORS } from "../src/lib/indicatorSettings.js";
import { STOCH_PERIODS, readStoch, stochZone, summarizeStoch, type StochReading } from "../src/lib/stochOverview.js";

function check(value: unknown, reason: string) {
  if (!value) throw new Error(reason);
}
function readings(...values: (number | null)[]): StochReading[] {
  return STOCH_PERIODS.map((period, i) => ({ period, k: values[i], d: 50 }));
}
const summary = (...values: (number | null)[]) => summarizeStoch(readings(...values)).label;
check(STOCH_PERIODS.join() === "3m,5m,15m,1h,4h", "ordered periods");
check(stochZone(19.999) === "low" && stochZone(80.001) === "high", "strict color bounds");
for (const value of [20, 80, 50, NaN, null]) check(stochZone(value) === "neutral", "neutral boundaries");
check(summary(20, 80, 30, 40, 50) === "中性 · 暂无共振", "no extremes");
check(summary(1, 18, 10, 20, 80) === "3 周期共振 · 看多", "three oversold");
check(summary(88, 98, 81, 99, 80) === "4 周期共振 · 看空", "four overbought");
check(summary(0, 0, 0, 0, 0) === "5 周期共振 · 看多", "zero is valid");
check(summary(1, 1, 1, 1, 95) === "长短周期分歧", "opposite extreme overrides majority");
check(summary(1, 91, 45, 40, 34) === "多空分歧", "opposing short periods");
check(summary(1, 1, 1, 1, null) === "数据不足", "incomplete candles cannot produce a call");
check(summary(1, 1, 24, 44, 50) === "短周期共振 · 偏多", "short pair");
check(summary(51, 45, 24, 94, 99) === "大周期共振 · 偏空", "long pair");
const crossed = readings(35, 55, 10, 45, 50);
crossed[2] = { period: "15m", k: 15, d: 11, previous: { k: 9, d: 11 } };
check(summarizeStoch(crossed).label === "15m 低位金叉", "fresh low cross");
crossed[2] = { period: "15m", k: 85, d: 91, previous: { k: 95, d: 91 } };
check(summarizeStoch(crossed).label === "15m 高位死叉", "fresh high cross");
crossed[2].previous = { k: 84, d: 90 };
check(summarizeStoch(crossed).label === "15m 超买 · 观察", "do not repeat a previous cross");

const bars = Array.from({ length: 300 }, (_, i) => ({
  time: 180 * (i + 1), close: 100 + Math.sin(i * 0.7), high: 102, low: 98, open: 100, volume: 5,
}));
const now = 180 * 300 + 25;
const stoch = { ...DEFAULT_INDICATORS.stoch, rsi: 8, stoch: 11, k: 4, d: 5 };
const points = buildChartIndicators(bars, { ...DEFAULT_INDICATORS, stoch }).stoch;
const last = readStoch("3m", bars, stoch, now);
check(last.k !== null && last.k === points[299].k && last.d === points[299].d && last.previous?.k === points[298].k, "custom chart settings");
check(readStoch("3m", bars, stoch, now + 360).k === null, "stale");
check(readStoch("3m", bars, stoch, now - 180).k === null, "future");
check(readStoch("3m", bars.filter((_, i) => i !== 293), stoch, now).k === null, "missing interval");
check(readStoch("3m", [], stoch, now).k === null, "loading");
console.log("StochRSI overview: zone colors, summary rules, chart parity and gaps passed");
