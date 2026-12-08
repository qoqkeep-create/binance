import {
  analysisRecordsStorageKey,
  createAnalysisRecord,
  findAnalysisRecord,
  formatRecordInterval,
  formatRecordSymbol,
  sanitizeDecimalInput,
  upsertAnalysisRecord,
  validateAnalysisDraft,
} from "../src/analysisNotes/analysisRecords.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

assert(sanitizeDecimalInput("abc12.3.45x") === "12.345", "decimal sanitizer must keep only one dot and digits");
assert(formatRecordSymbol("BTCUSDT") === "BTC/USDT", "symbol formatter must split USDT suffix");
assert(formatRecordInterval("4h") === "4H" && formatRecordInterval("15m") === "15m", "interval formatter must render readable label");
assert(analysisRecordsStorageKey(42) === "orbital.analysisRecords.v1:42", "storage key must scope by user id");

assert(
  validateAnalysisDraft({
    symbol: "BTCUSDT",
    interval: "",
    direction: "long",
    fibExpectation: "98500",
    keyLevel: "95000",
    stopLoss: "92000",
    takeProfit: "102000",
  }) === "请选择周期",
  "missing interval must fail validation",
);

assert(
  validateAnalysisDraft({
    symbol: "BTCUSDT",
    interval: "1h",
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
    interval: "4h",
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
    interval: "4h",
    direction: "long",
    fibExpectation: "98500",
    keyLevel: "94200",
    stopLoss: "92800",
    takeProfit: "103000",
  },
  new Date("2026-12-08T15:30:00.000Z"),
);

assert(record.symbol === "BTCUSDT", "created record symbol must normalize to uppercase");
assert(record.interval === "4h", "created record interval must be preserved");
assert(record.direction === "long", "created record direction must be preserved");
assert(record.fibExpectation === "98500" && record.keyLevel === "94200" && record.stopLoss === "92800" && record.takeProfit === "103000", "all numeric fields must be stored");
assert(record.createdAt === "2026-12-08T15:30:00.000Z", "createdAt must use ISO timestamp");

// 每个币种只保留一条记录：同币种再次写入时覆盖旧记录并保留原 id。
let list = upsertAnalysisRecord([], {
  symbol: "BTCUSDT",
  interval: "1h",
  direction: "long",
  fibExpectation: "98500",
  keyLevel: "94200",
  stopLoss: "92800",
  takeProfit: "103000",
});
const btcId = list[0].id;
list = upsertAnalysisRecord(list, {
  symbol: "ETHUSDT",
  interval: "15m",
  direction: "short",
  fibExpectation: "3400",
  keyLevel: "3550",
  stopLoss: "3620",
  takeProfit: "3100",
});
list = upsertAnalysisRecord(list, {
  symbol: "btcusdt",
  interval: "4h",
  direction: "short",
  fibExpectation: "96000",
  keyLevel: "97500",
  stopLoss: "99000",
  takeProfit: "91000",
});
assert(list.length === 2, "each symbol must retain at most one analysis record");
const updatedBtc = findAnalysisRecord(list, "BTCUSDT");
assert(
  updatedBtc !== null
  && updatedBtc.id === btcId
  && updatedBtc.interval === "4h"
  && updatedBtc.direction === "short"
  && updatedBtc.takeProfit === "91000",
  "upsert must overwrite existing symbol record in place",
);
assert(findAnalysisRecord(list, "SOLUSDT") === null, "missing symbol must return null");

console.log("analysisRecords: validation, normalization and storage scope tests passed");
