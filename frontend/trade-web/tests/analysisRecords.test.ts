import {
  analysisRecordsStorageKey,
  createAnalysisRecord,
  formatRecordSymbol,
  sanitizeDecimalInput,
  validateAnalysisDraft,
} from "../src/analysisNotes/analysisRecords.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

assert(sanitizeDecimalInput("abc12.3.45x") === "12.345", "decimal sanitizer must keep only one dot and digits");
assert(formatRecordSymbol("BTCUSDT") === "BTC/USDT", "symbol formatter must split USDT suffix");
assert(analysisRecordsStorageKey(42) === "orbital.analysisRecords.v1:42", "storage key must scope by user id");

assert(
  validateAnalysisDraft({
    symbol: "BTCUSDT",
    direction: "long",
    fibExpectation: "",
    keyLevel: "95000",
    stopLoss: "92000",
    takeProfit: "102000",
  }) === "请填写斐波那契测量预期",
  "missing fib expectation must fail validation",
);

assert(
  validateAnalysisDraft({
    symbol: "ETHUSDT",
    direction: "short",
    fibExpectation: "0",
    keyLevel: "3500",
    stopLoss: "3600",
    takeProfit: "3200",
  }) === "斐波那契测量预期必须为大于 0 的数值",
  "non-positive numeric fields must fail validation",
);

const record = createAnalysisRecord(
  {
    symbol: "btcusdt",
    direction: "long",
    fibExpectation: "98500",
    keyLevel: "94200",
    stopLoss: "92800",
    takeProfit: "103000",
  },
  new Date("2026-12-08T15:30:00.000Z"),
);

assert(record.symbol === "BTCUSDT", "created record symbol must normalize to uppercase");
assert(record.direction === "long", "created record direction must be preserved");
assert(record.fibExpectation === "98500" && record.keyLevel === "94200" && record.stopLoss === "92800" && record.takeProfit === "103000", "all numeric fields must be stored");
assert(record.createdAt === "2026-12-08T15:30:00.000Z", "createdAt must use ISO timestamp");

console.log("analysisRecords: validation, normalization and storage scope tests passed");
