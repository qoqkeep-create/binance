import { entryCandle, entryTop, positionEntries, ENTRY_SIZE } from "../src/lib/positionEntryMarkers.js";

function equal(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const time = Date.UTC(2026, 11, 15) / 1000;
const row = { symbol: "BTCUSDT", side: 0, size: "2", exchange_size: "1.25",
  opened_at: "2026-12-15T08:00:00+08:00", created_at: time + 91 };
equal(positionEntries([
  row,
  { ...row, side: "1", exchange_size: "-1.5", opened_at: (time + 32) * 1000 },
  { ...row, side: "SELL", exchange_size: null, opened_at: "bad" },
  { ...row, exchange_size: "0" }, { ...row, exchange_size: "NaN" },
  { ...row, side: 2 }, { ...row, symbol: "ETHUSDT" }, { ...row, opened_at: null, created_at: null },
], "BTCUSDT"), [{ time, text: "B" }, { time: time + 32, text: "S" }, { time: time + 91, text: "S" }]);

const bars = [0, 300, 900].map(offset => ({ time: time + offset, open: 2, high: 3, low: 1, close: 2, volume: 10 }));
equal(entryCandle(bars, time - 1, 300), null);
equal(entryCandle(bars, time + 299.999, 300), bars[0]);
equal(entryCandle(bars, time + 300, 300), bars[1]);
equal(entryCandle(bars, time + 620, 300), null);
equal(entryCandle(bars, time + 901, 300), bars[2]);
equal(entryCandle(bars, time + 1200, 300), null);
equal(entryCandle([{ ...bars[0], seeded: true }], time, 300), null);
equal(entryCandle([bars[0], bars[2]], time + 620, 900), bars[0]);
const blocked = [{ left: 4, right: 100, top: 90, bottom: 110 }, { left: 20, right: 60, top: 114, bottom: 125 }];
equal(entryTop(45, 100, true, blocked), 128);
equal(entryTop(40, 100, false, blocked), 87 - ENTRY_SIZE);
equal(entryTop(130, 100, true, blocked), 103);
console.log("Position entries: active sizes, direction, date formats, time gaps, wick offsets and label avoidance passed");
