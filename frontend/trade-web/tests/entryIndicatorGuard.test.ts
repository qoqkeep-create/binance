import type { Candle } from "../src/lib/binance.js";
import {
  checkEntryCondition,
  ENTRY_INDICATOR_INTERVAL,
  ENTRY_INDICATOR_SECONDS,
  extractEntryIndicators,
  formatMacdValue,
  formatStochRsi,
} from "../src/lib/entryIndicatorGuard.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual<T>(actual: T, expected: T, message: string) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

assertEqual(ENTRY_INDICATOR_INTERVAL, "3m", "interval");
assertEqual(ENTRY_INDICATOR_SECONDS, 180, "seconds");

const empty = extractEntryIndicators([]);
assertEqual(empty.stochRsi, null, "empty stochRsi");
assertEqual(empty.macd, null, "empty macd");
assertEqual(empty.macdCross, null, "empty macdCross");
const emptyCheck = checkEntryCondition(true, empty);
assertEqual(emptyCheck.ok, true, "empty check ok");
assertEqual(emptyCheck.warningMessage, null, "empty check warning");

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

const longOk = checkEntryCondition(true, { stochRsi: 18.5, macd: -0.25, macdCross: "死叉" });
assertEqual(longOk.ok, true, "long ok");
assertEqual(longOk.warningMessage, null, "long ok warning");

const longHighStoch = checkEntryCondition(true, { stochRsi: 25, macd: -0.25, macdCross: "死叉" });
assertEqual(longHighStoch.ok, false, "long high stoch");
assertEqual(
  longHighStoch.warningMessage,
  "当前不符合开仓条件。stochrsi=25.00>20 macd =-0.2500（死叉），确认要开仓吗？",
  "long high stoch msg",
);

const longWrongMacd = checkEntryCondition(true, { stochRsi: 15, macd: 0.12, macdCross: "金叉" });
assertEqual(longWrongMacd.ok, false, "long wrong macd");
assertEqual(
  longWrongMacd.warningMessage,
  "当前不符合开仓条件。stochrsi=15.00<20 macd =0.1200（金叉），确认要开仓吗？",
  "long wrong macd msg",
);

const shortOk = checkEntryCondition(false, { stochRsi: 82.1, macd: 0.35, macdCross: "金叉" });
assertEqual(shortOk.ok, true, "short ok");
assertEqual(shortOk.warningMessage, null, "short ok warning");

const shortLowStoch = checkEntryCondition(false, { stochRsi: 56, macd: -0.1, macdCross: "死叉" });
assertEqual(shortLowStoch.ok, false, "short low stoch");
assertEqual(
  shortLowStoch.warningMessage,
  "当前不符合开仓条件。stochrsi=56.00<80 macd =-0.1000（死叉），确认要开仓吗？",
  "short low stoch msg",
);

const shortWrongMacd = checkEntryCondition(false, { stochRsi: 88.8, macd: -0.05, macdCross: "死叉" });
assertEqual(shortWrongMacd.ok, false, "short wrong macd");
assertEqual(
  shortWrongMacd.warningMessage,
  "当前不符合开仓条件。stochrsi=88.80>80 macd =-0.0500（死叉），确认要开仓吗？",
  "short wrong macd msg",
);

assertEqual(checkEntryCondition(true, { stochRsi: 20, macd: -0.1, macdCross: "死叉" }).ok, false, "long boundary 20");
assertEqual(checkEntryCondition(false, { stochRsi: 80, macd: 0.1, macdCross: "金叉" }).ok, false, "short boundary 80");

assertEqual(formatStochRsi(null), "—", "format stoch null");
assertEqual(formatStochRsi(56), "56.00", "format stoch 56");
assertEqual(formatMacdValue(null), "—", "format macd null");
assertEqual(formatMacdValue(0.000045), "0.000045", "format macd small");

console.log("entryIndicatorGuard: 3m StochRSI/MACD extraction and entry guard checks passed");
