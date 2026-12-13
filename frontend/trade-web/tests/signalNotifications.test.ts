import type { MarketRow } from "../src/lib/binance.js";
import { EMA144_TOUCH_TYPE, MACD_REVERSAL_TYPE, ST_EMA_WICK_TYPE, signalIdentity, type SignalRow } from "../src/lib/signals.js";
import {
  BOOTSTRAP_FRESH_MS,
  buildSignalScopes,
  computeNotifyRows,
  deliverNotifyRows,
  formatNotifyBody,
  formatNotifyTitle,
  inNotifyScope,
  notifyIntervalKey,
  notifyScopeKey,
  pruneSeen,
} from "../src/lib/signalNotifications.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}
function row(symbol: string, interval: string, time: number, type = "ema-pullback"): SignalRow {
  return { symbol, interval, trigger_time: time, signal_type: type, direction: "long", name: "EMA 多头回踩", level: 55, price: 100, score: 40 };
}
function market(symbol: string, change: number): MarketRow {
  return { symbol, baseAsset: symbol.replace(/USDT$/, ""), lastPrice: 10, priceChangePercent: change, quoteVolume: 1000, highPrice: 11, lowPrice: 9, volume: 100 };
}

const now = 1_800_000_000_000;
const ranked = [{ ...market("BTCUSDT", 5), rank: 1 }, { ...market("ETHUSDT", -3), rank: 2 }, { ...market("SOLUSDT", 9), rank: 3 }];
const markets = { all: ranked, top20: ranked };
const configs = {
  "ema-pullback": { intervals: ["1h", "4h"], targetGroups: ["top20"] },
  [ST_EMA_WICK_TYPE]: { intervals: ["15m"], targetGroups: [] },
  [MACD_REVERSAL_TYPE]: { intervals: ["15m", "1h"], targetGroups: ["gainers"] },
};
const scopes = buildSignalScopes(configs, markets, ["BTCUSDT"], ["ema-pullback", ST_EMA_WICK_TYPE, MACD_REVERSAL_TYPE]);

assert(!scopes.has(ST_EMA_WICK_TYPE), "an unconfigured signal type must not join the notification scopes");
equal([...scopes.keys()], ["ema-pullback", MACD_REVERSAL_TYPE], "only configured types notify");
equal(notifyIntervalKey(scopes).split(",").sort(), ["15m", "1h", "4h"], "the polling periods are the union of configured scopes");
assert(inNotifyScope(row("BTCUSDT", "1h", now), scopes), "a configured type, period and target must notify");
assert(!inNotifyScope(row("SOLUSDT", "1h", now), scopes), "symbols outside the selected groups must not notify");
assert(!inNotifyScope(row("BTCUSDT", "1d", now), scopes), "periods outside the saved config must not notify");
assert(!inNotifyScope(row("BTCUSDT", "1h", now, ST_EMA_WICK_TYPE), scopes), "unconfigured types must never notify");
assert(!inNotifyScope({ ...row("SOLUSDT", "15m", now, MACD_REVERSAL_TYPE), name: "翻多 MACD 反转" }, scopes), "gainers ranking never includes a climber outside the watchlist");
const reordered = buildSignalScopes(configs, { all: [...markets.all].reverse(), top20: [...markets.top20].reverse() }, ["BTCUSDT"], ["ema-pullback", ST_EMA_WICK_TYPE, MACD_REVERSAL_TYPE]);
equal(notifyScopeKey(reordered), notifyScopeKey(scopes), "price refresh reordering must not restart the notifier");

{
  const fresh = row("BTCUSDT", "1h", now - 60_000);
  const stale = row("ETHUSDT", "1h", now - BOOTSTRAP_FRESH_MS - 1);
  const middle = row("SOLUSDT", "1h", now - 200_000);
  const seen = new Set([signalIdentity(stale)]);
  equal(computeNotifyRows([fresh, stale, middle], seen, now, false).map(({ symbol }) => symbol), ["SOLUSDT", "BTCUSDT"], "watch rounds skip seen identities and notify oldest first");
  equal(computeNotifyRows([fresh, stale], new Set(), now, true).map(({ symbol }) => symbol), ["BTCUSDT"], "the bootstrap round stays silent for backlog older than the fresh window");
  equal(computeNotifyRows([fresh], new Set([signalIdentity(fresh)]), now, false), [], "already-notified identities never notify again");
}

{
  const entries = { old: now - 7 * 24 * 60 * 60 * 1000 - 1, recent: now - 1000, middle: now - 5000 };
  equal(Object.keys(pruneSeen(entries, now)), ["middle", "recent"], "the seen list prunes entries beyond their retention and keeps insertion sorted");
  const crowded: Record<string, number> = {};
  for (let index = 0; index < 10; index += 1) crowded[`id${index}`] = now - (10 - index) * 1000;
  equal(Object.keys(pruneSeen(crowded, now, 60_000, 4)), ["id6", "id7", "id8", "id9"], "the seen list caps its size keeping the newest identities");
  equal(pruneSeen({ broken: "not-a-number" as unknown as number, fine: now }, now), { fine: now }, "malformed seen timestamps are dropped");
}

{
  const titleRow = { ...row("BTCUSDT", "15m", now, ST_EMA_WICK_TYPE), name: "翻多回踩EMA144" };
  equal(formatNotifyTitle(titleRow), "新信号 · BTCUSDT 15m 翻多回踩EMA144", "the title names the contract, period and rule");
  equal(formatNotifyTitle(row("BTCUSDT", "1d", now)), "新信号 · BTCUSDT 1D EMA 多头回踩", "the daily badge stays consistent with the rail");
  const body = formatNotifyBody(row("ETHUSDT", "1h", now), now);
  assert(body.includes("做多") && body.includes("触发价 100"), "the body carries direction and trigger price");
  assert(!body.includes("评级"), "signals without grades show no grade segment");
  const graded: SignalRow = { ...row("SOLUSDT", "1h", now, MACD_REVERSAL_TYPE), name: "翻多 MACD 反转", direction: "short", grade: "good", grade_label: "良", grade_labels: ["良"], ema155: 1, macd_dif: 1, macd_dea: 2, macd_histogram: -1 };
  const gradedBody = formatNotifyBody(graded, now);
  assert(gradedBody.includes("做空") && gradedBody.includes("评级 良"), "a graded row shows its selected grade");
}

{
  const stale = row("OLDUSDT", "15m", now - BOOTSTRAP_FRESH_MS - 1);
  const first = row("BTCUSDT", "15m", now - 1000);
  const second = row("ETHUSDT", "15m", now);
  const attempts: string[] = [];
  const batch = [stale, first, second, second];
  let rejectFirst = true;
  const send = async (candidate: SignalRow) => {
    attempts.push(candidate.symbol);
    if (candidate === first && rejectFirst) throw new Error("Notification rejected");
  };
  let failed = false;
  try { await deliverNotifyRows(batch, true, now, send, () => true); } catch { failed = true; }
  assert(failed, "a rejected notification is reported");
  rejectFirst = false;
  await deliverNotifyRows(batch, false, now + 30_000, send, () => false);
  await deliverNotifyRows(batch, false, now + 60_000, send, () => true);
  await deliverNotifyRows(batch, false, now + 90_000, send, () => true);
  equal(attempts, ["BTCUSDT", "ETHUSDT", "BTCUSDT"], "retry only failed deliveries, suppress backlog and stop while disabled");
}

{
  const first: SignalRow = { ...row("SOLUSDT", "1h", now - 3_600_000, EMA144_TOUCH_TYPE),
    direction: "short", level: 55, rule_version: "5", name: "翻空首触 EMA55" };
  const sameCandle: SignalRow = { ...first, rule_version: "6", touch_levels: [55] };
  const nextCandle: SignalRow = { ...sameCandle, trigger_time: now, level: 144, touch_levels: [144], name: "翻空首触 EMA144" };
  const combined: SignalRow = { ...nextCandle, symbol: "ETHUSDT", touch_levels: [55, 144], name: "翻空首触 EMA55、EMA144" };
  const titles: string[] = [];
  const send = async (candidate: SignalRow) => { titles.push(formatNotifyTitle(candidate)); };
  await deliverNotifyRows([first], false, now, send, () => true);
  await deliverNotifyRows([sameCandle, nextCandle, nextCandle], false, now, send, () => true);
  equal(titles, ["新信号 · SOLUSDT 1h 翻空首触 EMA55", "新信号 · SOLUSDT 1h 翻空首触 EMA144"], "a recorded v5 delivery stays seen; the added EMA144 candle notifies once");
  await deliverNotifyRows([combined, combined], false, now, send, () => true);
  equal(titles.slice(2), ["新信号 · ETHUSDT 1h 翻空首触 EMA55、EMA144"], "one notification names both targets on their simultaneous first touch");
}

console.log("signal notifications: scope filtering, bootstrap silence, dedupe rounds, seen retention and copy passed");
