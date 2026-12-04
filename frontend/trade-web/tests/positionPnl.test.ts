import { BRAND_GREEN } from "../src/lib/indicatorSettings.js";
import { chartPnlLabel, projectedPositionPnl } from "../src/lib/positionPnl.js";

function expectEqual(actual: unknown, expected: unknown) {
  if (actual !== expected) throw new Error(`Expected ${expected}, got ${actual}`);
}

const long = { side: 0, open_price: "100", current_price: "110", position_amount: "550" };
const remaining = { ...long, position_amount: "220" };
const short = { ...remaining, side: 1 };
const before = chartPnlLabel("stop", projectedPositionPnl(long, 95));
const after = chartPnlLabel("stop", projectedPositionPnl(remaining, 105));
expectEqual(before.text, "止损 -25.00U");
expectEqual(after.text, "止损 +10.00U");
expectEqual(before.labelColor, "#F63C55");
expectEqual(after.labelColor, BRAND_GREEN);
expectEqual(chartPnlLabel("live", projectedPositionPnl(remaining, 110)).text, "浮盈 +20.00U");
expectEqual(chartPnlLabel("live", projectedPositionPnl(remaining, 112)).text, "浮盈 +24.00U");
expectEqual(projectedPositionPnl(short, 95), 10);
expectEqual(projectedPositionPnl(short, 105), -10);
expectEqual(chartPnlLabel("live", projectedPositionPnl(short, 110)).text, "浮亏 -20.00U");
expectEqual(chartPnlLabel("stop", projectedPositionPnl(short, 100)).text, "止损 0.00U");
expectEqual(chartPnlLabel("stop", projectedPositionPnl(short, 100.001)).text, "止损 0.00U");
expectEqual(projectedPositionPnl({ ...remaining, position_amount: "0" }, 105), 0);
expectEqual(projectedPositionPnl({ ...remaining, position_amount: "" }, 105), null);
expectEqual(projectedPositionPnl({ ...remaining, current_price: 0 }, 105), null);
expectEqual(projectedPositionPnl(remaining, NaN), null);
expectEqual(chartPnlLabel("stop", null).text, "止损");
console.log("positionPnl: moved stops, remaining exposure, live prices, breakeven and incomplete snapshots passed");
