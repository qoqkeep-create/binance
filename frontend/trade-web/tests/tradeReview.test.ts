import { loadReview, reviewRecords, saveReview } from "../src/lib/reviewCache.js";
import type { IChartApi, ISeriesApi, Logical } from "lightweight-charts";
import type { Candle } from "../src/lib/binance.js";
import {
  excludedByShare, rankReviewTrades, fetchReviewWindow, reviewPoints, reviewPrimitive, reviewRange, reviewTime, reviewWindow, type ReviewTrade,
} from "../src/lib/tradeReview.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const candle = (time: number): Candle => ({ time, open: 100, high: 102, low: 99, close: 101, volume: 10 });
const start = Date.parse("2026-12-10T02:00:00+08:00") / 1000;
const row: ReviewTrade = {
  symbol: "TESTUSDT", side: "long", openTime: start + 480, closeTime: start + 750,
  openPrice: "750.123456", closePrice: "801.01234", leverage: null, quantity: null, roi: null, pnl: null,
};
assert(reviewTime(row.openTime) === "2026-12-10 02:08" && reviewTime(row.closeTime) === "2026-12-10 02:12:30",
  "review must consistently display Beijing dates regardless of browser timezone");
const point = reviewPoints([row], 900, (bucket) => bucket === start ? 7 : null)[0];
assert(point.open.index === 7 && point.open.fraction === 8 / 15 && point.close.index === 7 && point.close.fraction === 750 / 900,
  "two fills in the same candle must have distinct time coordinates");
assert(point.open.price === 750.123456 && point.close.price === 801.01234, "do not round prices to the visible axis precision");
const earlier = { ...row, side: "short" as const, openTime: start - 400 * 900, closeTime: start - 200 * 900 };
const rows = [row, earlier];
assert(reviewPoints(rows, 900, (time) => time === start ? 0 : null).length === 1, "do not draw an incomplete pair");
assert(!reviewRange([candle(start)], rows, 900, 100), "never focus the closest candle for missing data");
const range = reviewWindow(rows, 900);
assert(range.before === (start + 151 * 900) * 1000 && range.limit === 701, "load history around both endpoints including padding");
const candles = await fetchReviewWindow(rows, 900, [candle(start)], async (limit, before) => {
  assert(limit === range.limit && before === range.before, "one bounded history request covers the whole symbol");
  return [candle(earlier.closeTime), candle(earlier.openTime), candle(earlier.closeTime)];
});
assert(candles.length === 3 && candles[0].time === earlier.openTime && candles[2].time === start,
  "sort, deduplicate and include current forming bar");
const logical = reviewRange(candles, rows, 900, 100);
assert(logical && logical.from < 0 && logical.to > 2.83, "frame opening and closing prices even at window edges");
const oversized = await fetchReviewWindow([{ ...row, openTime: start - 1600 * 900 }], 900, [], async () => {
  throw new Error("overlong windows must not be silently truncated");
});
assert(oversized.length === 0, "allow a larger interval or single-row focus for a distant trade");

let spacing = 30, current = true;
const chart = { timeScale: () => ({
  timeToIndex: (bucket: number, nearest: boolean) => !nearest && bucket === start ? 2 : null,
  logicalToCoordinate: (index: number) => index * spacing,
  options: () => ({ barSpacing: spacing }),
}) } as unknown as IChartApi;
const series = { priceToCoordinate: (price: number) => 900 - price } as ISeriesApi<"Candlestick">;
const overlay = reviewPrimitive(chart, series, [row], 900, () => current);
const renderer = overlay.primitive.paneViews!()[0].renderer()!;
const trace: [number, number][] = [];
const context = {
  save() {}, restore() {}, beginPath() {}, stroke() {}, fill() {}, arc() {},
  moveTo(x: number, y: number) { trace.push([x, y]); }, lineTo(x: number, y: number) { trace.push([x, y]); },
};
const draw = () => renderer.draw({
  useMediaCoordinateSpace: (render: (scope: unknown) => void) => render({ context, mediaSize: { width: 400 } }),
} as unknown as Parameters<typeof renderer.draw>[0]);
draw();
assert(trace.length === 2 && trace[0][0] === 76 && trace[1][0] === 85 && trace[0][1] === 900 - Number(row.openPrice)
  && trace[1][1] === 900 - Number(row.closePrice), "a single segment must join the two projected points");
assert(overlay.nearest(85, trace[1][1])?.entry === false, "hover uses the rendered closing point");
const autoscale = overlay.primitive.autoscaleInfo!;
assert(autoscale(0 as Logical, 3 as Logical)?.priceRange?.maxValue === Number(row.closePrice)
  && autoscale(10 as Logical, 12 as Logical) === null, "only visible prices contribute to the price scale");
spacing = 60;
draw();
assert(trace[2][0] === 152 && trace[3][0] === 170, "zoom must reproject the original timestamps");
current = false;
draw();
assert(!overlay.nearest(152, trace[2][1]) && !autoscale(0 as Logical, 3 as Logical), "stale symbol/interval must clear both hits and prices");
console.log("Trade review time, history, scaled price, zoom and paired overlay checks passed");

const ordered = rankReviewTrades([null, "0", "-20.123456789012345678901231", "100.34", "+100.340",
  "-1000", "20.123456789012345678901232"].map((pnl) => ({ ...row, pnl })));
assert(ordered.map((r) => r.pnl).join() === "-1000,100.34,+100.340,20.123456789012345678901232,-20.123456789012345678901231,0,",
  "absolute PnL ranking must preserve ties, full precision and unknowns last");
for (const [share, count] of [[100, 7], [50, 4], [30, 3], [10, 1]] as const) {
  const excluded = excludedByShare(ordered, share);
  assert(ordered.every((trade, i) => excluded.has(trade) === (i >= count)), "top share must round up");
}
const local = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => local.get(key), setItem: (key: string, data: string) => local.set(key, data),
} });
const clean = reviewRecords({ trades: [{ ...row, preview: "blob:preview" }], skipped: 1, image: "data:image/png" });
assert(clean && saveReview("alice", clean), "persist a valid response");
assert(![...local.values()][0].match(/preview|blob:|image/), "never store preview data");
assert(!loadReview("bob") && !loadReview() && loadReview("alice")?.trades[0].openPrice === row.openPrice, "separate by account");
assert(saveReview("alice", { trades: ordered, skipped: 0 }) && loadReview("alice")?.trades.length === 7 && local.size === 1,
  "replace with the most recent full result");
assert(!reviewRecords({ trades: [{ ...row, closeTime: 0 }] }) && !reviewRecords({ trades: [{ ...row, openPrice: "NaN" }] }), "reject bad cached data");
local.set([...local.keys()][0], "{");
assert(!loadReview("alice"), "corrupt cache");
Object.defineProperty(globalThis, "localStorage", { get() { throw Error("blocked"); } });
assert(!loadReview("alice") && !saveReview("alice", clean), "disabled local storage");
console.log("Review ranking, share selection and account-scoped local record cache passed");
