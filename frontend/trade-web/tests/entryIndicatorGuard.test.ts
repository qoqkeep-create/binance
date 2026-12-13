import type { Candle } from "../src/lib/binance.js";
import {
  countEntryChecklistDone,
  createEmptyEntryChecklist,
  createEmptyEntryIndicatorMap,
  ENTRY_INDICATOR_INTERVALS,
  evaluateEntryChecklist,
  extractEntryIndicators,
  FIB_CHECKLIST_OPTIONS,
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
assertEqual(formatStochRsi(56.78, 1), "56.8", "chart overview rounds to one decimal");
assertEqual(formatStochRsi(0, 1), "0.0", "zero is a valid reading");
assertEqual(formatStochRsi(100, 1), "100.0", "maximum keeps its decimal");
assertEqual(formatStochRsi(null, 1), "—", "missing reading has no decimal");
assertEqual(formatMacdValue(null), "—", "format macd null");
assertEqual(formatMacdValue(0.000045), "0.000045", "format macd small");

assertEqual(
  FIB_CHECKLIST_OPTIONS.join(","),
  "小于 0.5,0.5,0.618,0.786,大于 0.786",
  "fib options include <0.5 and >0.786",
);

const scoreIndicators = createEmptyEntryIndicatorMap();
scoreIndicators["15m"] = { stochRsi: 12.5, macd: -0.02, macdCross: "死叉", macdZone: "0 轴上方" };

// S-grade full long confluence: 20 + 20 + 25 + 15 + 20 = 100
const perfectLong = createEmptyEntryChecklist();
perfectLong.orderInterval = "15m";
perfectLong.stochIntervals = ["15m"];
perfectLong.macdIntervals = ["15m"];
perfectLong.keyLevelIntervals = ["15m"];
perfectLong.keyLevels = ["ema144", "manual"];
perfectLong.reversalCandle = "yes";
perfectLong.fibLevels = ["0.618"];
const perfectEval = evaluateEntryChecklist(perfectLong, scoreIndicators, "long");
assertEqual(perfectEval.complete, true, "perfect eval complete");
assertEqual(perfectEval.score, 100, "perfect long score");
assertEqual(perfectEval.grade, "S", "perfect long grade");
assertEqual(perfectEval.level, "strong", "perfect long level");
assertEqual(perfectEval.warnings.length, 0, "perfect long has no warnings");

// Direction conflict caps grade at caution even with strong structure
const conflictShort = evaluateEntryChecklist(perfectLong, scoreIndicators, "short");
assertEqual(conflictShort.score, 60, "conflicting short loses stoch and macd points");
assertEqual(conflictShort.level, "caution", "conflicting short capped at caution");
assert(conflictShort.warnings.length >= 2, "conflicting short emits warnings");

// Weak setup (<0.5 + >0.786 + no reversal + ema21)
const weakLong = createEmptyEntryChecklist();
weakLong.orderInterval = "15m";
weakLong.stochIntervals = ["15m"];
weakLong.macdIntervals = ["15m"];
weakLong.keyLevelIntervals = ["15m"];
weakLong.keyLevels = ["ema21"];
weakLong.reversalCandle = "no";
weakLong.fibLevels = ["小于 0.5", "大于 0.786"];
scoreIndicators["15m"] = { stochRsi: 52, macd: 0.01, macdCross: "死叉", macdZone: "0 轴下方" };
const weakEval = evaluateEntryChecklist(weakLong, scoreIndicators, "long");
assertEqual(weakEval.complete, true, "weak eval complete");
assert(weakEval.score < 55, `weak setup should score below 55, got ${weakEval.score}`);
assertEqual(weakEval.level, "avoid", "weak setup should be avoid");
assert(weakEval.warnings.some((w) => w.includes("小于 0.5")), "warns on < 0.5");
assert(weakEval.warnings.some((w) => w.includes("大于 0.786")), "warns on > 0.786");

console.log("entryIndicatorGuard: multi-interval StochRSI/MACD extraction, bias, fib options and scoring checks passed");
