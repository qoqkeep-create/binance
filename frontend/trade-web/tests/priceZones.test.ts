import { priceZoneHistory } from "../src/lib/priceZones.js";
import type { Candle } from "../src/lib/binance.js";

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

const step = 300;
const time = (index: number) => index * step;
function sample(tests: number[], length = 60) {
  return Array.from({ length }, (_, i): Candle => ({
    time: time(i), open: 100, close: 100, high: 101, low: tests.includes(i) ? 96 : 99, volume: 1,
  }));
}
function mirror(rows: Candle[]) {
  return rows.map(row => ({ ...row, low: 200 - row.high, high: 200 - row.low, open: 200 - row.open, close: 200 - row.close }));
}
const history = (rows: Candle[], end = rows.length - 1) => priceZoneHistory(rows, step, time(end));
function support(rows: Candle[], end: number) {
  return history(rows, end).get(time(end))?.support;
}
const rows = sample([20, 30, 42], 174);
const past = history(rows);
const first = past.get(time(33))?.support;
check(first && first.center === 96 && first.tests === 2 && first.confirmedAt === time(33), "activate on second confirmation");
check(!past.get(time(32))?.support && !history(rows, 32).has(time(33)), "no early pivot or unfinished bar");
const third = past.get(time(45))?.support;
check(third && third.tests === 3 && third.confirmedAt === first.confirmedAt && third.radius === first.radius, "freeze first bounds and start");
check(past.get(time(165))?.support && !past.get(time(166))?.support, "expire after 120 bars without another test");
for (let i = 0; i < rows.length; i++) {
  check(JSON.stringify(history(rows.slice(0, i + 1)).get(time(i))) === JSON.stringify(past.get(time(i))), "as-of replay " + i);
}
check(!support(sample([]), 59) && !support(sample([20]), 59), "no band on flat prices or a single low");
check(!support(sample([20, 26]), 40) && support(sample([20, 27]), 40), "non-overlapping pivot windows");
check(!support(sample([20, 21, 27]), 40), "a tied low counts only once at its last bar");
const weak = sample([]);
weak[20].low = weak[30].low = 98.9;
check(!support(weak, 40), "require a measurable reaction");
for (const kind of ["gap", "seed", "invalid"]) {
  const broken = sample([20, 30]);
  if (kind === "gap") broken.splice(25, 1);
  if (kind === "seed") broken[25].seeded = true;
  if (kind === "invalid") broken[25].low = NaN;
  check(!support(broken, 40), "reset on " + kind);
}
const scaled = rows.map(c => ({ ...c, high: c.high * 10, low: c.low * 10, open: c.open * 10, close: c.close * 10 }));
check(Math.abs(support(scaled, 33)!.radius - first.radius * 10) < 1e-8, "width tracks volatility in price units");
const adjacent = sample([20, 30]);
adjacent[30].low += first.radius * .99;
check(support(adjacent, 33)?.center === 96, "merge near hits into original zone");
adjacent[30].low += first.radius * .02;
check(!support(adjacent, 33), "do not merge outside the original band");

for (const side of ["support", "resistance"] as const) {
  const bars = sample([20, 30]);
  const at = (index: number) => history(side === "support" ? bars : mirror(bars)).get(time(index))?.[side];
  bars[34].low = 92;
  check(at(34), "wick alone cannot invalidate " + side);
  bars[35].low = bars[36].low = bars[35].close = bars[36].close = 95;
  check(at(35) && !at(36), "two consecutive minor closes invalidate " + side);
  bars[35].close = 100;
  check(at(36), "interrupted closes do not invalidate " + side);
  bars[36].close = bars[36].low = 90;
  check(!at(36) && !at(38), "decisive one-bar break removes " + side);
}
const multiple = sample([20, 30]);
multiple[40].low = multiple[50].low = 98;
multiple[24].high = multiple[40].high = 104;
const pair = history(multiple).get(time(53));
check(pair?.support?.center === 98 && pair.resistance?.center === 104, "only the nearest band on each side");
multiple[54].low = multiple[54].close = 96;
check(support(multiple, 54)?.center === 96, "older intact support becomes nearest after breakout");
console.log("Price zones: confirmed pivots, volatility, replay, ranking, invalidation, gaps and expiry passed");
