import {
  FIB_RATIO_OPTIONS,
  analysisRecordsStorageKey,
  computePlanRiskReward,
  createAnalysisRecord,
  findAnalysisRecord,
  formatRecordInterval,
  formatRecordSymbol,
  formatRiskReward,
  hasReachedEntryPrice,
  markRecordNotified,
  removeAnalysisRecord,
  sanitizeDecimalInput,
  toggleRecordNotify,
  upsertAnalysisRecord,
  validateAnalysisDraft,
} from "../src/analysisNotes/analysisRecords.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

assert(sanitizeDecimalInput("abc12.3.45x") === "12.345", "decimal sanitizer must keep only one dot and digits");
assert(formatRecordSymbol("BTCUSDT") === "BTC/USDT", "symbol formatter must split USDT suffix");
assert(formatRecordInterval("4h") === "4H" && formatRecordInterval("15m") === "15m", "interval formatter must render readable label");
assert(FIB_RATIO_OPTIONS.includes("0.618") && FIB_RATIO_OPTIONS.includes("1.618"), "classic fib ratios must be available");
assert(analysisRecordsStorageKey(42) === "orbital.analysisRecords.v1:42", "storage key must scope by user id");

assert(
  validateAnalysisDraft({
    symbol: "BTCUSDT",
    interval: "",
    direction: "long",
    entryPrice: "95000",
    fibExpectation: "0.618",
    keyLevel: "94000",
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
    entryPrice: "",
    fibExpectation: "0.618",
    keyLevel: "95000",
    stopLoss: "92000",
    takeProfit: "102000",
  }) === "请填写入场位",
  "missing entryPrice must fail validation",
);

// 盈亏比计算：做多、做空与非法反向均正确处理
const longRR = computePlanRiskReward("long", "100", "95", "115");
assert(longRR !== null && Math.abs(longRR - 3) < 1e-9, "long RR = (115-100)/(100-95) = 3");
assert(formatRiskReward(longRR) === "1 : 3.00", "formatted RR must be 1 : 3.00");

const shortRR = computePlanRiskReward("short", "100", "104", "90");
assert(shortRR !== null && Math.abs(shortRR - 2.5) < 1e-9, "short RR = (100-90)/(104-100) = 2.5");
assert(formatRiskReward(shortRR) === "1 : 2.50", "formatted short RR must be 1 : 2.50");

assert(computePlanRiskReward("long", "100", "105", "110") === null, "invalid long stop above entry must return null");
assert(formatRiskReward(null) === "—", "null RR must format as em dash");

const record = createAnalysisRecord(
  {
    symbol: "btcusdt",
    interval: "4h",
    direction: "long",
    entryPrice: "95000",
    fibExpectation: "0.618",
    keyLevel: "94200",
    stopLoss: "92800",
    takeProfit: "103000",
  },
  new Date("2026-12-08T15:30:00.000Z"),
);

assert(record.symbol === "BTCUSDT" && record.entryPrice === "95000" && record.fibExpectation === "0.618", "created record fields must be stored");
assert(record.notifyEnabled === false, "new analysis record must default notifyEnabled to false");

// 每个币种只保留一条记录：同币种再次写入时覆盖旧记录并保留原 id。
let list = upsertAnalysisRecord([], {
  symbol: "BTCUSDT",
  interval: "1h",
  direction: "long",
  entryPrice: "95000",
  fibExpectation: "0.618",
  keyLevel: "94200",
  stopLoss: "92800",
  takeProfit: "103000",
});
const btcId = list[0].id;
list = upsertAnalysisRecord(list, {
  symbol: "btcusdt",
  interval: "4h",
  direction: "short",
  entryPrice: "96500",
  fibExpectation: "0.382",
  keyLevel: "97500",
  stopLoss: "99000",
  takeProfit: "91000",
});
assert(list.length === 1, "each symbol must retain at most one analysis record");
const updatedBtc = findAnalysisRecord(list, "BTCUSDT");
assert(
  updatedBtc !== null
  && updatedBtc.id === btcId
  && updatedBtc.entryPrice === "96500"
  && updatedBtc.fibExpectation === "0.382"
  && updatedBtc.direction === "short",
  "upsert must overwrite existing symbol record in place",
);

// 入场位到达检测与通知去重逻辑
assert(hasReachedEntryPrice(96000, 95000, 95000) === true, "falling across entry must trigger");
assert(hasReachedEntryPrice(94000, 95200, 95000) === true, "rising across entry must trigger");
assert(hasReachedEntryPrice(null, 95000, 95000) === true, "exact match must trigger");
assert(hasReachedEntryPrice(96000, 95500, 95000) === false, "not yet reached must not trigger");
assert(hasReachedEntryPrice(null, 96000, 95000) === false, "initial price away from entry must not trigger");

let notifyList = toggleRecordNotify(list, "BTCUSDT");
assert(findAnalysisRecord(notifyList, "BTCUSDT")?.notifyEnabled === true, "toggle must enable notify");
notifyList = markRecordNotified(notifyList, "BTCUSDT", "96500");
assert(findAnalysisRecord(notifyList, "BTCUSDT")?.notifiedEntryPrice === "96500", "markRecordNotified must persist entry");
notifyList = upsertAnalysisRecord(notifyList, {
  symbol: "BTCUSDT",
  interval: "4h",
  direction: "short",
  entryPrice: "97000",
  fibExpectation: "0.382",
  keyLevel: "97500",
  stopLoss: "99000",
  takeProfit: "91000",
});
assert(
  findAnalysisRecord(notifyList, "BTCUSDT")?.notifyEnabled === true
  && findAnalysisRecord(notifyList, "BTCUSDT")?.notifiedEntryPrice === "",
  "updating entryPrice must preserve notifyEnabled and reset notifiedEntryPrice",
);

const afterRemove = removeAnalysisRecord(notifyList, "btcusdt");
assert(findAnalysisRecord(afterRemove, "BTCUSDT") === null && afterRemove.length === 0, "removeAnalysisRecord must remove symbol record");

console.log("analysisRecords: validation, normalization and storage scope tests passed");
