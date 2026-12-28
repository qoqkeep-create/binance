import { ALIGN_MOMENTUM_TYPE, ALIGN_MOMENTUM_VERSION, ALIGN_MOMENTUM_COLOR, ALIGN_MOMENTUM_NAME, alignMomentumDirection, ST_FLIP_DUAL_TYPE, ST_FLIP_DUAL_VERSION, ST_FLIP_DUAL_COLOR, ST_FLIP_DUAL_SLOW_COLOR, ST_FLIP_DUAL_NAME, stFlipDualDirection, ST_FLIP_TYPE, DAILY_TOUCH_TYPE, fetchRecentSignals, fetchSignalList, filterRecentSignals, readNotificationSignal, recentOrWatchedSignals, signalAge, signalIdentity, signalPeriodLabel, signalRowToMarker, signalsWithinRetentionWindow, SIGNAL_INTERVALS, SIGNAL_TYPES, ST_EMA_WICK_TYPE, MACD_REVERSAL_TYPE, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, type SignalRow } from "../src/lib/signals.js";
import { allArchiveSignals, archiveSymbol, fetchSignalArchive } from "../src/lib/signalArchive.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}
function row(symbol: string, interval: string, time: number, type = ALIGN_MOMENTUM_TYPE): SignalRow {
  const width = ({"15m": 900_000, "1h": 3_600_000, "4h": 14_400_000, "1d": 86_400_000} as Record<string, number>)[interval] ?? 180_000;
  return { symbol, interval, trigger_time: time, signal_type: type, direction: "long", name: ALIGN_MOMENTUM_NAME,
    rule_version: ALIGN_MOMENTUM_VERSION, level: 144, price: 101, score: 100, trigger_open_time: time - width + 1,
    ohlc: { open: 98, high: 102, low: 98, close: 101 }, ema21: 102, ema55: 100, ema144: 99,
    stoch_k: 9.5, previous_dif: 0.5, previous_dea: 0.9, macd_dif: 0.4, macd_dea: 0.8,
    parameters: { emaFast: 21, emaMid: 55, emaSlow: 144, rsi: 14, stoch: 14, k: 3, macdFast: 12, macdSlow: 26, macdSignal: 9 } };
}
const stamp = (index: number) => (20_000 + index) * 86_400_000 - 1;
const response = (interval: string, items: unknown) => new Response(JSON.stringify({ code: 200, data: { interval, items } }), { status: 200 });
const intervalOf = (input: RequestInfo | URL) => new URL(String(input), "https://example.invalid").searchParams.get("interval")!;

{
  const stamp = 1_800_000_000_000;
  const raw = { ...row("BTCUSDT", "3m", stamp + 179_999, "st-15m-3m-reversal"),
    trigger_open_time: stamp, rule_version: "2", level: 55, ema55: 101, reasons: ["ema_alignment", "ema55_retest"] };
  assert(!readNotificationSignal(raw), "retired 3m dual timeframe notifications are ignored");
}

{
  const now = 1_800_000_000_000;
  const boundary = now - 3 * 24 * 60 * 60 * 1000;
  const signals = [row("BTCUSDT", "1h", now), row("哈基米USDT", "15m", boundary), row("ETHUSDT", "1h", boundary - 1)];
  equal(signalsWithinRetentionWindow(signals, now), signals.slice(0, 2), "both list and count retain only the last three days");
  equal(signalsWithinRetentionWindow(signals, now + 1), signals.slice(0, 1), "cached rows expire even with no successful refresh");
  equal(signalAge(now - 59_999, now), "刚刚", "sub-minute signals show as just now");
  equal(signalAge(now - 3_599_999, now), "59 分钟前", "relative time does not round up to an hour");
  equal(signalAge(now - 3_600_000, now), "1 时前", "one hour uses the hour label");
}
{
  const now = 1_800_000_000_000;
  const [future, freshStar, otherAccount, cutoff, stale, watched] = [
    row("BTCUSDT", "5m", now + 1), row("BTCUSDT", "5m", now),
    row("SOLUSDT", "5m", now), row("BTCUSDT", "15m", now - 300_000),
    row("BTCUSDT", "4h", now - 300_001), row("ETHUSDT", "1h", now - 600_000),
  ];
  const rows = [future, freshStar, otherAccount, cutoff, stale, watched];
  const stars = new Set([freshStar, watched].map(signalIdentity));
  const subscribed = (signal: SignalRow) => signal.symbol === "BTCUSDT";
  equal(recentOrWatchedSignals(rows, stars, now, subscribed), [freshStar, cutoff, stale, watched],
    "the combined list respects monitoring scope, keeps older stars, and includes fresh starred rows once");
  equal(recentOrWatchedSignals(rows.slice(1), stars, now + 1, subscribed), [freshStar, cutoff, stale, watched],
    "hits remain available after five minutes, including stars outside the current scope");
}
async function withFetch(implementation: typeof fetch, test: () => Promise<void>) {
  const original = globalThis.fetch;
  globalThis.fetch = implementation;
  try { await test(); } finally { globalThis.fetch = original; }
}
async function rejected(operation: Promise<unknown>, expected?: string): Promise<unknown> {
  return operation.then(() => { throw new Error("operation unexpectedly succeeded"); }, (error: unknown) => {
    if (expected) assert(error instanceof Error && error.message.includes(expected), `expected error containing ${expected}`);
    return error;
  });
}

{
  const open = 500_000 * 3_600_000;
  const current = row("BTCUSDT", "1h", open + 3_600_000 - 1);
  current.trigger_open_time = open;
  equal(SIGNAL_TYPES.map(({ id }) => id), [ALIGN_MOMENTUM_TYPE, ST_FLIP_DUAL_TYPE], "active 1H and 5M rules are enabled");
  equal(stFlipDualDirection(98, 103, 97, 100, 102, "down"), "short", "5m ST6 flip short dual touch matches");
  equal(stFlipDualDirection(98, 101.75, 97, 100, 102, "down"), "short", "5m ST6 flip short touching EMA55 and within 0.3% of EMA144 matches");
  equal(stFlipDualDirection(98, 101.6, 97, 100, 102, "down"), null, "5m ST6 flip short touching EMA55 but > 0.3% away from EMA144 excluded");
  equal(stFlipDualDirection(101, 103, 97, 100, 102, "down"), "short", "5m ST6 flip short direct EMA144 touch alone matches");
  equal(stFlipDualDirection(98, 103, 101, 100, 102, "down"), "short", "5m ST6 flip short with ema21 < ema144 matches");
  equal(stFlipDualDirection(98, 103, 105, 100, 102, "up"), "long", "5m ST6 flip long dual touch matches");
  equal(stFlipDualDirection(98.25, 103, 105, 100, 98, "up"), "long", "5m ST6 flip long touching EMA55 and within 0.3% of EMA144 matches");
  equal(stFlipDualDirection(98, 103, 97, 100, 102, "up"), null, "5m ST6 flip wrong EMA direction excluded");
  equal(alignMomentumDirection(99.3, 101, 102, 100, 99, 9.99, 0.2, 0.5), "long", "long near EMA144 predicate");
  equal(alignMomentumDirection(98.8, 99.2, 102, 100, 99, 9.99, 0.2, 0.5), "long", "long touches EMA144 predicate");
  equal(alignMomentumDirection(99.8, 100.2, 102, 100, 99, 9.99, 0.2, 0.5), null, "long EMA55-only touch excluded");
  equal(alignMomentumDirection(99.6, 99.9, 102, 100, 99, 9.99, 0.2, 0.5), null, "long too far from EMA144 excluded");
  equal(alignMomentumDirection(98.8, 99.2, 105, 100, 99, 9.99, 0.2, 0.5), null, "long spread > 5% excluded");
  equal(alignMomentumDirection(99, 101.4, 98, 100, 101, 90.01, -0.2, -0.5), "short", "short near EMA144 predicate");
  equal(alignMomentumDirection(100.8, 101.2, 98, 100, 101, 90.01, -0.2, -0.5), "short", "short touches EMA144 predicate");
  equal(alignMomentumDirection(99.8, 100.2, 98, 100, 101, 90.01, -0.2, -0.5), null, "short EMA55-only touch excluded");
  equal(alignMomentumDirection(100.1, 100.4, 98, 100, 101, 90.01, -0.2, -0.5), null, "short too far from EMA144 excluded");
  equal(alignMomentumDirection(100.8, 101.2, 95, 100, 101, 90.01, -0.2, -0.5), null, "short spread > 5% excluded");
  equal(alignMomentumDirection(99.3, 101, 102, 100, 99, 10, 0.2, 0.5), null, "k=10 excluded");
  equal(alignMomentumDirection(99, 101.4, 98, 100, 101, 90, -0.2, -0.5), null, "k=90 excluded");
  equal(alignMomentumDirection(99.3, 101, 102, 100, 99, 5, 0, 0.5), null, "dif=0 excluded");
  equal(alignMomentumDirection(99, 101.4, 98, 100, 101, 95, 0, -0.5), null, "dif=0 short excluded");
  const retired = ["ema-pullback", ST_EMA_WICK_TYPE, MACD_REVERSAL_TYPE, "st-ema144-touch",
    EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, DAILY_TOUCH_TYPE, ST_FLIP_TYPE]
    .map((type) => ({ ...current, signal_type: type, rule_version: "1" }));
  await withFetch(async () => response("1h", [...retired, current]), async () => {
    const signals = await fetchSignalList("1h");
    equal(signals.length, 1, "retired rows never enter the feed");
    for (const key of Object.keys(current) as Array<keyof SignalRow>) equal(signals[0][key], current[key], `API preserves ${key}`);
    const { details, ...marker } = signalRowToMarker(signals[0]);
    assert(details?.ema21 === 102 && details.close === 101 && details.momentum?.k === 9.5, "tooltip uses the triggering bar");
    equal(marker, { color: ALIGN_MOMENTUM_COLOR, time: open / 1000, price: 98, position: "below-candle", shape: "triangle-up" }, "mark the exact triggering candle");
    assert(signalIdentity(current) !== signalIdentity(retired[0]), "old watch entries cannot select new-rule signals");
  });
  const short: SignalRow = { ...current, direction: "short", name: "1H 空头排列回调", ema21: 98, ema55: 100, ema144: 101,
    ohlc: { open: 101, high: 102, low: 97, close: 98 }, price: 98, stoch_k: 90.5, macd_dif: -0.4, macd_dea: -0.8 };
  await withFetch(async () => response("1h", [{ ...current, rule_version: "0" }, short, short]), async () => {
    const rows = await fetchRecentSignals(undefined, ["1h"]);
    equal(rows.length, 1, "duplicate deliveries yield a single marker");
    const { details, ...marker } = signalRowToMarker(rows[0]);
    assert(details?.direction === "short" && details.time === open / 1000, "short details retain the original time");
    equal(marker, { color: ALIGN_MOMENTUM_COLOR, time: open / 1000, price: 102, position: "above-candle", shape: "triangle-down" }, "short marker on the high");
  });
  equal(readNotificationSignal(short)?.trigger_open_time, open, "a current notification opens its candle");
  for (const old of retired) assert(!readNotificationSignal(old), "retired notifications cannot reopen old signals");
  for (const patch of [{ trigger_open_time: undefined }, { trigger_open_time: open + 1 }, { ohlc: undefined },
    { interval: "15m" }, { direction: "short" }, { parameters: {} }, { ema144: null }, { ema21: 99 },
    { stoch_k: 10 }, { macd_dif: 0 }, { macd_dif: 1 }, { price: 99 }]) {
    await withFetch(async () => response("1h", [{ ...current, ...patch }]), async () => {
      await rejected(fetchSignalList("1h"), "数据返回异常");
    });
  }
}

{
  const close = stamp(7);
  const long = row("BTCUSDT", "1h", close);
  const short: SignalRow = { ...long, direction: "short", ema21: 98, ema55: 100, ema144: 101,
    ohlc: { open: 101, high: 102, low: 97, close: 98 }, price: 98, stoch_k: 92, macd_dif: -0.5, macd_dea: -1.1 };
  await withFetch(async () => response("1h", [long, short, short]), async () => {
    const hits = await fetchRecentSignals(undefined, ["1h"]);
    equal(hits.length, 2, "distinct directions on one candle are kept separately");
    equal(filterRecentSignals(hits, ALIGN_MOMENTUM_TYPE).length, 2, "filter by the active rule");
  });
  await withFetch(async (input) => {
    equal(new URL(String(input), "https://example.invalid").searchParams.get("signal_type"), ALIGN_MOMENTUM_TYPE, "archive rule");
    return new Response(JSON.stringify({ code: 200, data: { items: [{ ...long, signal_type: EMA_CROSS_TYPE }, short], next_cursor: null,
      progress: { status: "completed", rule_version: "1", total_series: 4, completed_series: 4, matched_signals: 1,
        processed_bars: 320, covered_from_ms: null, covered_to_ms: null, window_from_ms: null, window_to_ms: null } } }));
  }, async () => {
    const result = await fetchSignalArchive(allArchiveSignals, null, new AbortController().signal, ALIGN_MOMENTUM_TYPE);
    equal(result.items.map((item) => item.signal_type), [ALIGN_MOMENTUM_TYPE], "archive excludes other rules");
  });
}

{
  const modes: Array<string | null> = [];
  await withFetch(async (input) => {
    modes.push(new URL(String(input), "https://example.invalid").searchParams.get("include_history"));
    return response("1h", []);
  }, async () => {
    await fetchRecentSignals(undefined, ["1h"]);
    await fetchRecentSignals(undefined, ["1h"], { includeHistory: true });
  });
  equal(modes, [null, "1"], "archive hits require an explicit display opt-in");
}

{
  const calls: string[] = [];
  const groups: Record<string, SignalRow[]> = {
    "3m": [], "5m": [],
    "15m": [],
    "1h": [
      row("BTCUSDT", "1h", stamp(1)),
      row("哈基米USDT", "1h", stamp(4)),
      row("ETHUSDT", "1h", stamp(3)),
      row("ETHUSDT", "1h", stamp(3)),
      { ...row("BTCUSDT", "1h", stamp(2)), direction: "short", ema21: 98, ema55: 100, ema144: 101,
        ohlc: { open: 101, high: 102, low: 97, close: 98 }, price: 98, stoch_k: 92, macd_dif: -0.4, macd_dea: -0.8 },
    ],
    "4h": [],
    "1d": [row("ADAUSDT", "1d", stamp(3), "other-signal")],
  };
  await withFetch(async (input) => { const interval = intervalOf(input); calls.push(interval); return response(interval, groups[interval]); }, async () => {
    const rows = await fetchRecentSignals();
    equal(calls, [...SIGNAL_INTERVALS], "all supported intervals must be requested once");
    equal(rows.map((item) => item.trigger_time), [stamp(4), stamp(3), stamp(2), stamp(1)], "recent signals must be globally sorted before any display limit");
    assert(rows.length === 4, "duplicate signal identities must be removed without dropping Unicode symbols");
    assert(rows.filter((item) => item.symbol === "BTCUSDT").length === 2, "the same symbol's different candles are distinct signals");
    equal(filterRecentSignals(rows, ALIGN_MOMENTUM_TYPE, "all").map((item) => item.symbol), ["哈基米USDT", "ETHUSDT", "BTCUSDT", "BTCUSDT"], "type filtering keeps global time order and the original contract symbol");
    equal(filterRecentSignals(rows, "all", "1h").map(signalPeriodLabel), ["1h", "1h", "1h", "1h"], "the period filter shows the 1h badge");
    assert(filterRecentSignals(rows, "all", "4h").length === 0, "no 4h signals match");
    assert(filterRecentSignals(rows, "missing", "all").length === 0, "an unmatched signal type yields no rows");
    equal(filterRecentSignals(rows), rows, "all/all retains all unique recent signals");
    assert(groups["1h"].length === 5, "merging must not mutate source arrays");
  });
}

{
  let calls = 0;
  await withFetch(async () => { calls += 1; return response("1h", []); }, async () => {
    await rejected(fetchSignalList("all"), "周期");
    const controller = new AbortController();
    controller.abort();
    const failure = await rejected(fetchRecentSignals(controller.signal));
    assert(failure instanceof DOMException && failure.name === "AbortError", "pre-cancelled requests must reject as AbortError");
    assert(calls === 0, "invalid and cancelled input must not start network requests");
  });
}

{
  const calls: string[] = [];
  await withFetch(async (input) => { const interval = intervalOf(input); calls.push(interval); return response(interval, interval === "1h" ? [row("BTCUSDT", interval, stamp(1))] : []); }, async () => {
    const rows = await fetchRecentSignals(undefined, ["1h", "15m", "1h"]);
    equal(calls, ["1h", "15m"], "account detection requests only its configured periods once each");
    equal(rows.map((item) => item.interval), ["1h"], "only valid active 1h signals enter the account feed");
    await rejected(fetchRecentSignals(undefined, []), "周期");
    await rejected(fetchRecentSignals(undefined, ["30m"]), "周期");
    assert(calls.length === 2, "invalid configured periods cannot trigger requests");
  });
}

{
  const signals: AbortSignal[] = [];
  await withFetch(async (_input, init) => new Promise<Response>((_resolve, reject) => {
    const signal = init?.signal;
    assert(signal instanceof AbortSignal, "each child request must carry an abort signal");
    signals.push(signal);
    signal.addEventListener("abort", () => reject(new DOMException("cancelled", "AbortError")), { once: true });
  }), async () => {
    const controller = new AbortController();
    const pending = fetchRecentSignals(controller.signal);
    assert(signals.length === SIGNAL_INTERVALS.length, "all period requests should share the cancellation lifetime");
    controller.abort();
    const failure = await rejected(pending);
    assert(failure instanceof DOMException && failure.name === "AbortError", "parent cancellation must retain AbortError semantics");
    assert(signals.every((signal) => signal.aborted), "parent cancellation must abort every interval request");
  });
}

{
  const signals: AbortSignal[] = [];
  await withFetch(async (input, init) => {
    assert(init?.signal instanceof AbortSignal, "request must have an abort signal");
    if (intervalOf(input) === "15m") return new Response(JSON.stringify({ code: 503, message: "scan busy" }), { status: 503 });
    signals.push(init.signal);
    return new Promise<Response>((_resolve, reject) => { init.signal!.addEventListener("abort", () => reject(new DOMException("cancelled", "AbortError")), { once: true }); });
  }, async () => {
    await rejected(fetchRecentSignals(), "scan busy");
    assert(signals.every((signal) => signal.aborted), "one failed interval must cancel its pending siblings and prevent a partial recent list");
  });
}

{
  const invalid = [
    null,
    { code: 200, data: { interval: "4h", items: [] } },
    { code: 200, data: { interval: "1h", items: null } },
    { code: 200, data: { interval: "1h", items: [{ ...row("BTCUSDT", "1h", stamp(1)), price: "100" }] } },
    { code: 200, data: { interval: "1h", items: [{ ...row("BTCUSDT", "1h", stamp(1)), interval: "1d" }] } },
    { code: 200, data: { interval: "1h", items: [{ ...row("BTCUSDT", "1h", stamp(1)), trigger_time: -1 }] } },
    { code: 200, data: { interval: "1h", items: [row("哈/基米USDT", "1h", stamp(1))] } },
  ];
  for (const payload of invalid) {
    await withFetch(async () => new Response(JSON.stringify(payload), { status: 200 }), async () => {
      await rejected(fetchSignalList("1h"), "数据返回异常");
    });
  }
  await withFetch(async () => new Response("not json", { status: 200 }), async () => { await rejected(fetchSignalList("1h"), "数据返回异常"); });
}

{
  let resolveJson!: (value: unknown) => void;
  await withFetch(async () => ({ ok: true, status: 200, json: () => new Promise((resolve) => { resolveJson = resolve; }) } as Response), async () => {
    const controller = new AbortController();
    const pending = fetchSignalList("1h", controller.signal);
    await Promise.resolve();
    controller.abort();
    resolveJson({ code: 200, data: { interval: "1h", items: [row("BTCUSDT", "1h", stamp(1))] } });
    const failure = await rejected(pending);
    assert(failure instanceof DOMException && failure.name === "AbortError", "cancellation during JSON parsing must reject a late successful payload");
  });
}

{
  const originalTimeout = globalThis.setTimeout;
  let timeout!: () => void;
  globalThis.setTimeout = ((callback: TimerHandler) => { assert(typeof callback === "function", "timeout must use a callback"); timeout = callback as () => void; return 0; }) as typeof setTimeout;
  try {
    await withFetch(async (_input, init) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("timeout", "AbortError")), { once: true });
    }), async () => {
      const pending = fetchSignalList("1h");
      timeout();
      await rejected(pending, "超时");
    });
  } finally { globalThis.setTimeout = originalTimeout; }
}

console.log("signals: four-period merge, identity, sorting, filters, response validation, failure, abort and timeout checks passed");

{
  equal(["", "btc", " eth/usdt ", "哈基米"].map(archiveSymbol), ["", "BTCUSDT", "ETHUSDT", "哈基米USDT"], "archive symbol filters accept full or base contracts");
  for (const invalid of ["/USDT", "BTC X", "BTC/BUSD"]) {
    let failed = false;
    try { archiveSymbol(invalid); } catch { failed = true; }
    assert(failed, "malformed symbol cannot start an archive request");
  }
  const items = [row("BTCUSDT", "1h", stamp(1)), row("ETHUSDT", "1h", stamp(0))];
  const progress = { status: "running", rule_version: ALIGN_MOMENTUM_VERSION, total_series: 4, completed_series: 2, matched_signals: 2, processed_bars: 40,
    window_from_ms: null, window_to_ms: null, covered_from_ms: null, covered_to_ms: null };
  const urls: URL[] = [];
  await withFetch(async (input, init) => {
    const url = new URL(String(input), "https://example.invalid");
    assert(url.pathname === "/v1/signal/archive" && (init?.method ?? "GET") === "GET", "browsing archive only issues dedicated read requests");
    urls.push(url);
    return new Response(JSON.stringify({ code: 200, data: { items: url.searchParams.has("cursor") ? [] : items, next_cursor: "x+:=", progress } }));
  }, async () => {
    const controller = new AbortController();
    const first = await fetchSignalArchive(allArchiveSignals, null, controller.signal);
    equal(first.items.map(({ symbol, interval, trigger_time }) => [symbol, interval, trigger_time]), [["BTCUSDT", "1h", stamp(1)], ["ETHUSDT", "1h", stamp(0)]], "preserve all periods and old timestamps in server order");
    await fetchSignalArchive({ symbol: "哈基米USDT", interval: "15m", direction: "short" }, first.next_cursor, controller.signal);
    equal(urls[0].search, "?limit=50", "all-market first page needs no filters");
    equal(["limit", "symbol", "interval", "direction", "cursor"].map((key) => urls[1].searchParams.get(key)), ["50", "哈基米USDT", "15m", "short", "x+:="], "filters and an opaque cursor survive encoding");
  });
  await withFetch(async () => new Response(JSON.stringify({ code: 200, data: { items, progress: {}, next_cursor: null } })), async () => {
    await rejected(fetchSignalArchive(allArchiveSignals, null, new AbortController().signal), "格式异常");
  });
  await withFetch(async (_input, init) => new Promise((_resolve, reject) =>
    init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true })), async () => {
    const request = new AbortController();
    const pending = fetchSignalArchive(allArchiveSignals, null, request.signal);
    request.abort();
    assert((await rejected(pending)) instanceof DOMException, "leaving archive cancels in-flight read");
  });
  console.log("signal archive: read-only archive route, unbounded age, mixed periods, cursor, filters, invalid responses and cancellation passed");
}

for (const direction of ["short", "long"] as const) {
  const retiredDaily: SignalRow = { ...row("BTCUSDT", "1d", stamp(8), DAILY_TOUCH_TYPE),
    direction, ema21: direction === "short" ? 95 : 105, ema55: 98, ema144: 102,
    ohlc: { open: 101, close: 101, high: 102, low: 98 } };
  assert(!readNotificationSignal(retiredDaily), "retired daily touch notifications are ignored");
}

for (const [interval, width] of [["3m", 180_000], ["5m", 300_000]] as const) {
  const retiredFlip = { ...row("BTCUSDT", interval, stamp(9), ST_FLIP_TYPE), level: 55, ema144: undefined,
    trigger_open_time: stamp(9) + 1 - width, supertrend_flip_time: stamp(9) + 1 - 3 * width, supertrend_direction: "up" as const,
    parameters: { emaFast: 21, emaMid: 55, emaSlow: 144, supertrendPeriod: 10, supertrendMultiplier: 6 } };
  assert(!readNotificationSignal(retiredFlip), "retired ST6 flip notifications are ignored");
}

{
  const open = 6_000_000 * 300_000;
  const dualRow: SignalRow = {
    symbol: "BTCUSDT", interval: "5m", trigger_time: open + 299_999, trigger_open_time: open,
    signal_type: ST_FLIP_DUAL_TYPE, direction: "short", name: ST_FLIP_DUAL_NAME, rule_version: ST_FLIP_DUAL_VERSION,
    level: 144, price: 98.5, score: 100, ohlc: { open: 99, high: 103, low: 98, close: 98.5 },
    ema21: 97, ema55: 100, ema144: 102, supertrend_direction: "down", supertrend_flip_time: open - 600_000,
    parameters: { emaFast: 21, emaMid: 55, emaSlow: 144, supertrendPeriod: 10, supertrendMultiplier: 6 },
  };
  await withFetch(async () => response("5m", [dualRow]), async () => {
    const signals = await fetchSignalList("5m");
    equal(signals.length, 1, "active 5m ST6 dual-touch row enters the feed");
    const { details, ...marker } = signalRowToMarker(signals[0]);
    assert(details?.direction === "short" && details.ema55 === 100 && details.ema144 === 102, "5m ST6 dual-touch tooltip preserves EMAs");
    equal(marker, { color: ST_FLIP_DUAL_COLOR, time: open / 1000, price: 103, position: "above-candle", shape: "triangle-down" }, "5m ST6 dual-touch <= 20 bars marker is bright purple");
  });
  const slowRow: SignalRow = { ...dualRow, ema_cross_time: open - 21 * 300_000, bars_since_ema_cross: 21 };
  equal(signalRowToMarker(slowRow).color, ST_FLIP_DUAL_SLOW_COLOR, "5m ST6 dual-touch > 20 bars marker is yellow");
  const fastRow: SignalRow = { ...dualRow, ema_cross_time: open - 20 * 300_000, bars_since_ema_cross: 20 };
  equal(signalRowToMarker(fastRow).color, ST_FLIP_DUAL_COLOR, "5m ST6 dual-touch == 20 bars marker is bright purple");
  equal(readNotificationSignal(dualRow)?.trigger_open_time, open, "active 5m ST6 dual-touch notification opens its candle");
}
