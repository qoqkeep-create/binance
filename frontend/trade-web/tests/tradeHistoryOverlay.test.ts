import {
  findOverlayCandleIndex,
  historyOverlayFocusTime,
  historyOverlayVisibleRange,
  historyRowToOverlay,
  parseHistoryTimestamp,
} from "../src/lib/tradeHistoryOverlay.js";
import type { Candle } from "../src/lib/binance.js";
import type { HistoryRow } from "../src/lib/tradeApi.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

// 1. Timestamp parsing (ISO-8601, epoch seconds/ms, invalid)
assert(parseHistoryTimestamp("2026-12-29T10:00:00+00:00") === 1798538400, "ISO timestamp");
assert(parseHistoryTimestamp(1798538400) === 1798538400, "epoch seconds");
assert(parseHistoryTimestamp(1798538400000) === 1798538400, "epoch ms");
assert(parseHistoryTimestamp("") === null, "empty string");
assert(parseHistoryTimestamp(null) === null, "null timestamp");

// 2. Converting HistoryRow -> HistoryTradeOverlay
const sampleRow: HistoryRow = {
  id: 42,
  symbol: "ethusdt",
  side: 0,
  pnl: "15.25",
  pnl_ratio: "0.045",
  open_price: "2010.5",
  close_price: "2040.0",
  position_amount: "500",
  fee: "-0.3",
  funding_fee: "0",
  opened_at: "2026-12-29T10:00:30+00:00",
  closed_at: "2026-12-29T11:30:15+00:00",
};
const overlay = historyRowToOverlay(sampleRow, 999);
assert(overlay !== null, "overlay should be created");
assert(overlay.symbol === "ETHUSDT", "symbol uppercased");
assert(overlay.side === "long", "long side");
assert(overlay.entryPrice === 2010.5, "entryPrice");
assert(overlay.exitPrice === 2040, "exitPrice");
assert(overlay.entryTime === 1798538430, "entryTime");
assert(overlay.exitTime === 1798543815, "exitTime");
assert(overlay.pnl === 15.25, "pnl");
assert(overlay.focusKey === "history:42:999", "focusKey");
assert(historyOverlayFocusTime(overlay) === Math.floor((1798538430 + 1798543815) / 2), "midpoint focus");

// Reject missing/zero prices
assert(historyRowToOverlay({ ...sampleRow, open_price: "0" }) === null, "reject zero open_price");
assert(historyRowToOverlay({ ...sampleRow, close_price: "" }) === null, "reject empty close_price");

// 3. Candle alignment & visible logical range calculation
const base = 1798538400; // 10:00:00 UTC
const candles: Candle[] = Array.from({ length: 100 }, (_, i) => ({
  time: base - 20 * 900 + i * 900, // 15m bars covering 05:00 -> 30:00
  open: 2000,
  high: 2050,
  low: 1990,
  close: 2020,
  volume: 100,
}));

const entryIdx = findOverlayCandleIndex(candles, overlay.entryTime, 900);
const exitIdx = findOverlayCandleIndex(candles, overlay.exitTime, 900);
assert(entryIdx === 20, `expected entryIdx 20, got ${entryIdx}`);
assert(exitIdx === 26, `expected exitIdx 26, got ${exitIdx}`);

const range = historyOverlayVisibleRange(candles, overlay, 900, 60);
assert(range !== null, "range should exist");
assert(range.from < entryIdx && range.to > exitIdx, "range must frame both entry and exit candles");
assert(range.to - range.from >= 60, "range must respect minimum visible bars");

// Out-of-window timestamps return -1
assert(findOverlayCandleIndex(candles, base - 100 * 900, 900) === -1, "out of range returns -1");

console.log("tradeHistoryOverlay: timestamp parsing, row mapping, candle alignment and viewport range checks passed");
