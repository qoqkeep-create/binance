import type { Candle } from "../src/lib/binance.js";
import {
  countEntryChecklistDone,
  createEmptyEntryChecklist,
  createEmptyEntryIndicatorMap,
  ENTRY_INDICATOR_INTERVALS,
  extractEntryIndicators,
  formatMacdValue,
  formatStochRsi,
  isEntryChecklistComplete,
  macdBias,
  stochRsiBias,
} from "../src/lib/entryIndicatorGuard.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual<T>(actual: T, expected: T, message: string) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

assertEqual(
  ENTRY_INDICATOR_INTERVALS.map((item) => item.value).join(","),
  "3m,15m,1h,4h",
  "intervals",
);
const emptyMap = createEmptyEntryIndicatorMap();
assertEqual(Object.keys(emptyMap).join(","), "3m,15m,1h,4h", "empty map keys");

const empty = extractEntryIndicators([]);
assertEqual(empty.stochRsi, null, "empty stochRsi");
assertEqual(empty.macd, null, "empty macd");
assertEqual(empty.macdCross, null, "empty macdCross");
assertEqual(empty.macdZone, null, "empty macdZone");

const candles: Candle[] = Array.from({ length: 80 }, (_, index) => {
  const base = 100 + Math.sin(index / 5) * 4 + index * 0.1;
  return {
    time: 1_700_000_000 + index * 180,
    open: base - 0.3,
    high: base + 0.8,
    low: base - 0.8,
    close: base,
    volume: 100 + index,
  };
});
const snapshot = extractEntryIndicators(candles);
assert(typeof snapshot.stochRsi === "number", "stochRsi should be computed");
assert(typeof snapshot.macd === "number", "macd should be computed");
assert(snapshot.macdCross === "金叉" || snapshot.macdCross === "死叉", "macdCross should be 金叉 or 死叉");
assert(snapshot.macdZone === "0 轴上方" || snapshot.macdZone === "0 轴下方", "macdZone should be 0 轴上方 or 0 轴下方");

assertEqual(stochRsiBias(null), "无偏向", "stoch null bias");
assertEqual(stochRsiBias(18.5), "建议做多", "stoch < 20 bias");
assertEqual(stochRsiBias(20), "无偏向", "stoch == 20 bias");
assertEqual(stochRsiBias(56), "无偏向", "stoch middle bias");
assertEqual(stochRsiBias(80), "无偏向", "stoch == 80 bias");
assertEqual(stochRsiBias(82.1), "建议做空", "stoch > 80 bias");

assertEqual(macdBias("死叉", "0 轴上方"), "建议做多", "macd above zero + death cross = long");
assertEqual(macdBias("金叉", "0 轴下方"), "建议做空", "macd below zero + golden cross = short");
assertEqual(macdBias("金叉", "0 轴上方"), "持续观察", "macd above zero + golden cross = watch");
assertEqual(macdBias("死叉", "0 轴下方"), "持续观察", "macd below zero + death cross = watch");
assertEqual(macdBias(null, null), "持续观察", "macd null = watch");

const checklist = createEmptyEntryChecklist();
assertEqual(countEntryChecklistDone(checklist), 0, "empty checklist count");
assertEqual(isEntryChecklistComplete(checklist), false, "empty checklist incomplete");

checklist.orderInterval = "15m";
checklist.stochIntervals = ["3m"]; // missing orderInterval 15m
checklist.macdIntervals = ["15m"];
checklist.keyLevelIntervals = ["15m", "1h"];
checklist.keyLevels = ["ema144"];
checklist.reversalCandle = "yes";
checklist.fibLevels = ["0.618"];
assertEqual(isEntryChecklistComplete(checklist), false, "must require selected orderInterval in stochIntervals");

checklist.stochIntervals = ["3m", "15m"];
assertEqual(isEntryChecklistComplete(checklist), true, "complete when orderInterval is checked across stoch, macd, and keyLevels");

checklist.keyLevelIntervals = ["1h"]; // missing orderInterval 15m
assertEqual(isEntryChecklistComplete(checklist), false, "must require selected orderInterval in keyLevelIntervals");

checklist.keyLevelIntervals = ["15m"];
assertEqual(countEntryChecklistDone(checklist), 5, "5/5 checklist count");
assertEqual(isEntryChecklistComplete(checklist), true, "5/5 checklist complete");

assertEqual(formatStochRsi(null), "—", "format stoch null");
assertEqual(formatStochRsi(56), "56.00", "format stoch 56");
assertEqual(formatMacdValue(null), "—", "format macd null");
assertEqual(formatMacdValue(0.000045), "0.000045", "format macd small");

console.log("entryIndicatorGuard: multi-interval StochRSI/MACD extraction, bias and 5-item checklist checks passed");
