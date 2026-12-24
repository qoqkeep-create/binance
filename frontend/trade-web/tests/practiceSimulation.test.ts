function assert(cond: unknown, message = "assertion failed"): asserts cond {
  if (!cond) throw new Error(message);
}
assert.equal = <T>(actual: T, expected: T, message?: string) => {
  if (actual !== expected) throw new Error(message ?? `expected ${String(expected)}, got ${String(actual)}`);
};
import type { Candle } from "../src/lib/binance.js";
import {
  alignReplayTimeForInterval,
  closePracticeOrderManually,
  computePracticeStats,
  findReplayIndexByTime,
  formatReplayDateTimeInput,
  mergeReplayCandles,
  openPracticeOrder,
  parseReplayDateTimeInput,
  pickRandomReplaySegment,
  practiceOrderToPositionRow,
  resolvePracticeOrderWithRule,
  setPracticeOrderBreakEven,
  stepPracticeOrder,
  type PracticeStrategy,
} from "../src/lib/practiceSimulation.js";

function makeBars(closes: number[], highs?: number[], lows?: number[]): Candle[] {
  return closes.map((close, index) => ({
    time: 1_700_000_000 + index * 900,
    open: index > 0 ? closes[index - 1] : close,
    high: highs?.[index] ?? close + 1,
    low: lows?.[index] ?? close - 1,
    close,
    volume: 100,
  }));
}

// 1. Random segment always keeps enough prefix bars and future bars
{
  const bars = makeBars(Array.from({ length: 1200 }, (_, i) => 100 + i * 0.1));
  const lowPick = pickRandomReplaySegment(bars, () => 0);
  const highPick = pickRandomReplaySegment(bars, () => 0.9999);
  assert(lowPick.startIndex >= 300, "keeps at least 300 prefix bars for EMA144 warmup");
  assert(highPick.startIndex <= bars.length - 100, "leaves at least 100 future bars to play");
  assert(lowPick.startIndex === lowPick.cursorIndex);
}

// 2. Market-only long position with take-profit rule closes automatically when resolved
{
  const strategy: PracticeStrategy = {
    id: "strat-1",
    name: "2R 全平",
    levels: [{ profitRR: 2, reducePosition: 100, stopLossType: "none", stopLossRR: null, stopLossAbsoluteRR: null }],
  };
  const bars = makeBars([100, 102, 108, 121], [101, 104, 110, 122], [99, 101, 101, 119]);
  const opened = openPracticeOrder({
    id: "ord-1",
    symbol: "BTCUSDT",
    interval: "15m",
    candle: bars[0],
    candleIndex: 0,
    stopPrice: 90,
    riskAmount: 100,
    includeFee: false,
    strategy,
  })!;
  assert(opened !== null);
  assert.equal(opened.side, "long");
  assert.equal(opened.hasTakeProfitRule, true);
  assert.equal(opened.status, "open");

  const resolved = resolvePracticeOrderWithRule(opened, bars, 0);
  assert.equal(resolved.status, "closed");
  assert.equal(resolved.closeReason, "止盈全部平仓");
  assert.equal(resolved.closePrice, 120);
  assert.equal(resolved.closeIndex, 3);
  assert(resolved.realizedPnl > 190, "2R win yields ~200U minus fees");
}

// 3. Position WITHOUT take-profit rule stays open when resolved/inspected unless SL hits during playback
{
  const bars = makeBars([100, 104, 112, 125], [101, 106, 114, 126], [99, 102, 105, 115]);
  const opened = openPracticeOrder({
    id: "ord-2",
    symbol: "ETHUSDT",
    interval: "15m",
    candle: bars[0],
    candleIndex: 0,
    stopPrice: 110,
    riskAmount: 100,
    includeFee: false,
    strategy: null,
  })!;
  assert(opened !== null);
  assert.equal(opened.side, "short");
  assert.equal(opened.hasTakeProfitRule, false);

  const inspected = resolvePracticeOrderWithRule(opened, bars, 0);
  assert.equal(inspected.status, "open", "without TP rule, inspecting must remain open");
  assert.equal(inspected.closeReason, null);

  // Playback hits stop loss at bar 2 (high 114 >= 110)
  const afterBar1 = stepPracticeOrder(opened, bars[1], 1);
  assert.equal(afterBar1.status, "open");
  const afterBar2 = stepPracticeOrder(afterBar1, bars[2], 2);
  assert.equal(afterBar2.status, "closed");
  assert.equal(afterBar2.closeReason, "触发止损平仓");
  assert.equal(afterBar2.closePrice, 110);
  assert(afterBar2.realizedPnl < -95);
}

// 4. Partial TP + move SL to breakeven + break-even button + manual close + stats
{
  const strategy: PracticeStrategy = {
    id: "strat-2",
    name: "1R 减半保本",
    levels: [{ profitRR: 1, reducePosition: 50, stopLossType: "absoluteRR", stopLossRR: null, stopLossAbsoluteRR: 0 }],
  };
  const bars = makeBars([100, 111, 100], [101, 112, 105], [99, 104, 99]);
  const opened = openPracticeOrder({
    id: "ord-3",
    symbol: "SOLUSDT",
    interval: "15m",
    candle: bars[0],
    candleIndex: 0,
    stopPrice: 90,
    riskAmount: 100,
    includeFee: false,
    strategy,
  })!;
  const afterTp1 = stepPracticeOrder(opened, bars[1], 1);
  assert.equal(afterTp1.status, "open");
  assert.equal(afterTp1.remainingRatio, 0.5);
  assert.equal(afterTp1.currentStopPrice, 100);

  const afterBeStop = stepPracticeOrder(afterTp1, bars[2], 2);
  assert.equal(afterBeStop.status, "closed");
  assert.equal(afterBeStop.closeReason, "保本止损平仓");
  assert.equal(afterBeStop.closePrice, 100);
  assert(afterBeStop.realizedPnl > 45);

  const openNoRule = openPracticeOrder({
    id: "ord-4",
    symbol: "BTCUSDT",
    interval: "15m",
    candle: bars[0],
    candleIndex: 0,
    stopPrice: 90,
    riskAmount: 100,
    includeFee: false,
    strategy: null,
  })!;
  assert.equal(setPracticeOrderBreakEven(openNoRule, 99), null, "cannot breakeven while underwater");
  const be = setPracticeOrderBreakEven(openNoRule, 105);
  assert(be !== null && be.currentStopPrice === 100);
  const manual = closePracticeOrderManually(be!, bars[1], 1);
  assert.equal(manual.status, "closed");
  assert.equal(manual.closeReason, "手动平仓");

  const row = practiceOrderToPositionRow(openNoRule, 105);
  assert.equal(row.symbol, "BTCUSDT");
  assert.equal(row.side, 0);

  const stats = computePracticeStats([afterBeStop, openNoRule], { BTCUSDT: 105 });
  assert.equal(stats.totalOpened, 2);
  assert.equal(stats.openCount, 1);
  assert.equal(stats.closedCount, 1);
  assert.equal(stats.wins, 1);
  assert.equal(stats.winRate, 100);
  assert(stats.unrealizedPnl > 45);
}

// 5. Time-jump lookup, datetime-local roundtrip, and chronological merge
{
  const bars = makeBars([100, 101, 102, 103, 104]);
  const sampleSeconds = bars[2].time;
  const formatted = formatReplayDateTimeInput(sampleSeconds);
  assert(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(formatted), "must format local YYYY-MM-DDTHH:mm");
  assert.equal(parseReplayDateTimeInput(formatted), Math.floor(sampleSeconds / 60) * 60);
  assert.equal(parseReplayDateTimeInput("2026-02-30T10:00"), null, "invalid calendar date must be rejected");
  assert.equal(findReplayIndexByTime(bars, bars[0].time - 100), 0);
  assert.equal(findReplayIndexByTime(bars, bars[2].time), 2);
  assert.equal(findReplayIndexByTime(bars, bars[2].time + 450), 2, "mid-candle timestamp resolves to opening candle");
  assert.equal(findReplayIndexByTime(bars, bars[4].time + 900), 4);
  assert.equal(findReplayIndexByTime([], 1_700_000_000), -1);

  const older = [{ time: bars[0].time - 900, open: 99, high: 100, low: 98, close: 99.5, volume: 50 }, { ...bars[0], close: 999 }];
  const merged = mergeReplayCandles(older, bars);
  assert.equal(merged.length, 6);
  assert.equal(merged[0].time, bars[0].time - 900);
  assert.equal(merged[1].close, bars[0].close, "existing candle overwrites duplicate timestamp");
}

// 6. Cross-interval time alignment (roll back 1 bar when small period cannot fill the larger bar)
{
  const base = Date.UTC(2026, 0, 10, 12, 0, 0) / 1000;
  // 15m (12:00) -> 3m lands on 12:12 (closing bar of that 15m candle)
  assert.equal(alignReplayTimeForInterval(base, 900, 180), base + 720, "15m -> 3m lands on 12:12");
  // 3m (12:12) -> 15m rounds back to 12:00 (exact round-trip)
  assert.equal(alignReplayTimeForInterval(base + 720, 180, 900), base, "3m 12:12 -> 15m lands on 12:00");
  // 3m (12:27) -> 15m fills 12:15 bar completely
  assert.equal(alignReplayTimeForInterval(base + 1620, 180, 900), base + 900, "3m 12:27 -> 15m lands on 12:15");
  // 3m (12:18) -> 15m cannot fill 12:15 bar, rolls back 1 bar to 12:00
  assert.equal(alignReplayTimeForInterval(base + 1080, 180, 900), base, "3m 12:18 -> 15m rolls back to 12:00");
  // 15m (12:00) -> 1h cannot fill 12:00 bar, rolls back 1 hour to 11:00
  assert.equal(alignReplayTimeForInterval(base, 900, 3600), base - 3600, "15m 12:00 -> 1h rolls back to 11:00");
  // 15m (12:45) -> 1h fills 12:00 bar completely
  assert.equal(alignReplayTimeForInterval(base + 2700, 900, 3600), base, "15m 12:45 -> 1h lands on 12:00");
  // 15m (12:00) -> 5m lands on 12:10
  assert.equal(alignReplayTimeForInterval(base, 900, 300), base + 600, "15m -> 5m lands on 12:10");
  // Non-divisible: 5m (12:10) -> 3m lands on 12:12
  assert.equal(alignReplayTimeForInterval(base + 600, 300, 180), base + 720, "5m 12:10 -> 3m lands on 12:12");
  // Non-divisible: 3m (12:03) -> 5m cannot fill 12:05 bar, rolls back to 12:00
  assert.equal(alignReplayTimeForInterval(base + 180, 180, 300), base, "3m 12:03 -> 5m rolls back to 12:00");
  // Same interval unchanged
  assert.equal(alignReplayTimeForInterval(base + 900, 900, 900), base + 900, "same interval stays unchanged");
  // Daily boundary: 1h 00:00 -> 1d rolls back 1 day; 1h 23:00 -> 1d lands on same day
  const day = Date.UTC(2026, 0, 10, 0, 0, 0) / 1000;
  assert.equal(alignReplayTimeForInterval(day, 3600, 86400), day - 86400, "1h 00:00 -> 1d rolls back to previous day");
  assert.equal(alignReplayTimeForInterval(day + 23 * 3600, 3600, 86400), day, "1h 23:00 -> 1d fills same day");
}

console.log("practiceSimulation: random segment, market open, TP rule close, no-TP open, breakeven, time alignment and stats passed");
