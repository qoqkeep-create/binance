import { fetchRecentSignals, fetchSignalList, filterRecentSignals, readNotificationSignal, recentOrWatchedSignals, signalAge, signalIdentity, signalPeriodLabel, signalRowToMarker, signalsWithinRetentionWindow, SIGNAL_INTERVALS, SIGNAL_TYPES, ST_EMA_WICK_TYPE, MACD_REVERSAL_TYPE, EMA144_TOUCH_TYPE, EMA144_TOUCH_VERSION, type SignalRow } from "../src/lib/signals.js";
import { allArchiveSignals, archiveSymbol, fetchSignalArchive } from "../src/lib/signalArchive.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}
function row(symbol: string, interval: string, time: number, type = EMA144_TOUCH_TYPE): SignalRow {
  return { symbol, interval, trigger_time: time, signal_type: type, direction: "long", name: "翻多首触 EMA144",
    rule_version: "9", level: 144, touch_levels: [144], price: 100, score: 100, bars_since_flip: 1,
    supertrend_flip_time: time - 2, trigger_open_time: time - 1,
    ohlc: { open: 100, high: 101, low: 98, close: 100 }, ema21: 101, ema55: 102, ema144: 99, ema_spread: 3,
    parameters: { emaFast: 21, emaMid: 55, emaSlow: 144, supertrendPeriod: 10, supertrendMultiplier: 6, supertrendLookback: 30 } };
}
const response = (interval: string, items: unknown) => new Response(JSON.stringify({ code: 200, data: { interval, items } }), { status: 200 });
const intervalOf = (input: RequestInfo | URL) => new URL(String(input), "https://example.invalid").searchParams.get("interval")!;

{
  const stamp = 1_800_000_000_000;
  const raw = { ...row("BTCUSDT", "3m", stamp + 179_999, "st-15m-3m-reversal"),
    trigger_open_time: stamp, rule_version: "2", level: 55, ema55: 101, reasons: ["ema_alignment", "ema55_retest"] };
  const signal = readNotificationSignal(raw);
  assert(signal, "dual timeframe notifications must be recognized");
  equal(signalPeriodLabel(signal), "3m·ST6", "dual timeframe signal uses its trigger period");
  equal(signalRowToMarker(signal), { time: stamp / 1000, price: 98, position: "below-candle", shape: "triangle-up" },
    "dual timeframe signal marks the exact 3m candle");
  equal(signal.reasons, ["ema_alignment", "ema55_retest"], "merged trigger reasons survive validation");
  equal(readNotificationSignal(signal), signal, "a normalized notification can be reopened");
  assert(!readNotificationSignal({ ...raw, rule_version: "1" }), "superseded dual timeframe rows are hidden");
  let rejectedWithoutTouch = false;
  try { readNotificationSignal({ ...raw, ema55: 102, reasons: ["ema_alignment"] }); }
  catch { rejectedWithoutTouch = true; }
  assert(rejectedWithoutTouch, "a dual timeframe signal requires an EMA55 touch");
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
  equal(recentOrWatchedSignals(rows, stars, now, subscribed), [freshStar, cutoff, watched],
    "the combined list respects monitoring scope, keeps older stars, and includes fresh starred rows once");
  equal(recentOrWatchedSignals(rows.slice(1), stars, now + 1, subscribed), [freshStar, watched],
    "aged-out fresh rows expire without a fetch while stars remain");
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
  const open = 1_800_000_000_000;
  const current = row("BTCUSDT", "1h", open + 3_600_000 - 1);
  current.trigger_open_time = open;
  current.supertrend_flip_time = open - 3_600_000;
  equal(SIGNAL_TYPES.map(({ id }) => id), [EMA144_TOUCH_TYPE, "st-15m-3m-reversal"], "both active rules are offered");
  const retired = ["ema-pullback", ST_EMA_WICK_TYPE, MACD_REVERSAL_TYPE, EMA144_TOUCH_TYPE]
    .map((type) => ({ ...current, signal_type: type, rule_version: "3" }));
  await withFetch(async () => response("1h", [...retired, current]), async () => {
    const signals = await fetchSignalList("1h");
    equal(signals.length, 1, "retired rows never enter the feed");
    for (const key of Object.keys(current) as Array<keyof SignalRow>) equal(signals[0][key], current[key], `API preserves ${key}`);
    equal(signalRowToMarker(signals[0]), { time: open / 1000, price: 98, position: "below-candle", shape: "triangle-up" }, "mark the exact triggering candle");
    assert(signalIdentity(current) !== signalIdentity(retired[3]), "old watch entries cannot select new-rule signals");
  });
  const short: SignalRow = { ...current, direction: "short", name: "翻空首触 EMA55", ema21: 98, ema55: 100, level: 55, touch_levels: [55] };
  const later: SignalRow = { ...short, name: "翻空首触 EMA144", level: 144, touch_levels: [144], trigger_open_time: open + 3_600_000, trigger_time: current.trigger_time + 3_600_000 };
  const combined: SignalRow = { ...short, name: "翻空首触 EMA55、EMA144", level: 144, touch_levels: [55, 144] };
  await withFetch(async () => response("1h", [{ ...current, rule_version: "5" }, short, later]), async () => {
    const rows = await fetchSignalList("1h");
    equal(rows.map((row) => row.touch_levels), [[55], [144]], "two different first touches in one flip enter the v6 feed");
    equal(signalRowToMarker(rows[0]), { time: open / 1000, price: 101, position: "above-candle", shape: "triangle-down" }, "mark the high of the exact short candle");
    equal(signalRowToMarker(rows[1]).time, open / 1000 + 3600, "the second target marks its own candle");
  });
  const long55: SignalRow = { ...current, level: 55, touch_levels: [55], name: "翻多首触 EMA55" };
  const longBoth: SignalRow = { ...current, touch_levels: [55, 144], name: "翻多首触 EMA55、EMA144" };
  await withFetch(async () => response("1h", [long55, longBoth]), async () => {
    equal((await fetchSignalList("1h")).map((hit) => hit.touch_levels), [[55], [55, 144]], "the Web accepts long EMA55 and combined hits");
  });
  equal(signalIdentity({ ...long55, rule_version: "8" }), signalIdentity(long55), "day rule upgrade retains long EMA55 stars");
  assert(signalIdentity(long55) !== signalIdentity(current), "a new long EMA55 hit has its own identity");
  const legacyLong = { ...current, rule_version: "5", touch_levels: undefined };
  const legacyShort = { ...short, rule_version: "5", touch_levels: undefined };
  equal(signalIdentity(current), signalIdentity(legacyLong), "the same long candle retains stars and notification receipts after the upgrade");
  for (const hit of [current, short, combined, later]) {
    equal(signalIdentity({ ...hit, rule_version: "6" }), signalIdentity(hit), "unchanged candles retain their stars and receipts under the relaxed rule");
  }
  equal(signalIdentity(short), signalIdentity(legacyShort), "the same short EMA55 candle retains receipts");
  equal(signalIdentity(combined), signalIdentity(legacyShort), "a combined EMA55/144 candle retains the old EMA55 receipt");
  assert(signalIdentity(later) !== signalIdentity(short), "a later EMA144 candle has a new receipt");
  equal(readNotificationSignal(legacyShort)?.trigger_open_time, open, "clicking an existing v5 notification still opens the right candle");
  const primary = { multiplier: 6, flip_open_time: open - 3_600_000, bars_since_flip: 1, touch_levels: [55] } as const;
  const alternate = { multiplier: 3, flip_open_time: open - 7_200_000, bars_since_flip: 2, touch_levels: [144] } as const;
  const upgraded: SignalRow = { ...longBoth, rule_version: EMA144_TOUCH_VERSION,
    supertrend_matches: [{ ...primary, touch_levels: [55] }, { ...alternate, touch_levels: [144] }] };
  const extended = { ...upgraded, bars_since_flip: 100, parameters: { ...upgraded.parameters, supertrendLookback: 100 },
    supertrend_matches: [{ ...primary, bars_since_flip: 100 }, alternate] };
  equal(readNotificationSignal(extended)?.bars_since_flip, 100, "top ten supports the 100th closed candle");
  equal(readNotificationSignal({ ...upgraded, rule_version: "12" })?.rule_version, "12", "v12 remains visible during replay");
  for (const bad of [{ ...extended, bars_since_flip: 101 }, { ...extended, rule_version: "12" },
    { ...extended, parameters: upgraded.parameters }, { ...extended, supertrend_matches: [{ ...alternate, bars_since_flip: 101 }] }]) {
    await withFetch(async () => response("1h", [bad]), async () => {
      await rejected(fetchSignalList("1h"), "数据返回异常");
    });
  }
  const alternateOnly = { ...upgraded, interval: "15m", rule_version: "10", supertrend_matches: upgraded.supertrend_matches?.slice(1) };
  await withFetch(async () => response("1h", [upgraded]), async () => {
    const [hit] = await fetchSignalList("1h");
    equal(hit.supertrend_matches, upgraded.supertrend_matches, "preserve separate times, levels and factors");
    equal(signalPeriodLabel(hit), "1h·ST6/ST3", "both factors share one badge");
    equal(signalIdentity(hit), signalIdentity(long55), "adding ST3 to the same candle preserves its ST6 star");
  });
  equal(signalPeriodLabel(alternateOnly), "15m·ST3", "the matching factor controls the badge");
  equal(readNotificationSignal(alternateOnly)?.trigger_open_time, open, "a delivered v10 ST3 notification can still open its original candle");
  equal(signalIdentity(upgraded), signalIdentity({ ...upgraded, rule_version: "10" }), "v11 retains watch and alert identity for unchanged hits");
  equal(signalPeriodLabel(long55), "1h·ST6", "v9 intraday records fall back to their recorded factor");
  await withFetch(async () => response("1h", [combined, combined]), async () => {
    const merged = await fetchRecentSignals(undefined, ["1h"]);
    equal(merged.map((row) => row.touch_levels), [[55, 144]], "both targets on one candle produce just one selectable marker");
  });
  for (const patch of [{ trigger_open_time: undefined }, { ohlc: undefined }, { bars_since_flip: 31 }, { level: 55, touch_levels: [55, 144] }, { touch_levels: undefined }, { touch_levels: [144, 55] }, { direction: "short", touch_levels: [144, 144] }, { direction: "short", level: 55, touch_levels: [144] }, { parameters: {} }, { ema144: null }]) {
    await withFetch(async () => response("1h", [{ ...current, ...patch }]), async () => {
      await rejected(fetchSignalList("1h"), "数据返回异常");
    });
  }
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
    "3m": [],
    "5m": [{ ...row("SOLUSDT", "5m", 5000), rule_version: EMA144_TOUCH_VERSION }],
    "15m": [row("BTCUSDT", "15m", 1000), row("哈基米USDT", "15m", 4000)],
    "1h": [row("ETHUSDT", "1h", 3000), row("ETHUSDT", "1h", 3000)],
    "4h": [row("BTCUSDT", "4h", 2000)],
    "1d": [row("ADAUSDT", "1d", 3000, "other-signal")],
  };
  await withFetch(async (input) => { const interval = intervalOf(input); calls.push(interval); return response(interval, groups[interval]); }, async () => {
    const rows = await fetchRecentSignals();
    equal(calls, [...SIGNAL_INTERVALS], "all supported intervals must be requested once");
    equal(rows.map((item) => item.trigger_time), [5000, 4000, 3000, 2000, 1000], "recent signals must be globally sorted before any display limit");
    assert(rows.length === 5, "duplicate signal identities must be removed without dropping Unicode symbols");
    assert(rows.filter((item) => item.symbol === "BTCUSDT").length === 2, "the same symbol's different intervals are distinct signals");
    equal(filterRecentSignals(rows, EMA144_TOUCH_TYPE, "all").map((item) => item.symbol), ["SOLUSDT", "哈基米USDT", "ETHUSDT", "BTCUSDT", "BTCUSDT"], "type filtering keeps global time order and the original contract symbol");
    equal(filterRecentSignals(rows, "all", "5m").map(signalPeriodLabel), ["5m·ST6"], "the new filter shows the 5m ST6 badge");
    equal(filterRecentSignals(rows, "all", "4h").map((item) => [item.symbol, item.interval, item.trigger_time]), [["BTCUSDT", "4h", 2000]], "period filtering uses each row's actual interval");
    assert(filterRecentSignals(rows, "missing", "all").length === 0, "an unmatched signal type yields no rows");
    equal(filterRecentSignals(rows), rows, "all/all retains all unique recent signals");
    assert(groups["1h"].length === 2, "merging must not mutate source arrays");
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
  await withFetch(async (input) => { const interval = intervalOf(input); calls.push(interval); return response(interval, [row("BTCUSDT", interval, 1000)]); }, async () => {
    const rows = await fetchRecentSignals(undefined, ["1h", "15m", "1h"]);
    equal(calls, ["1h", "15m"], "account detection requests only its configured periods once each");
    equal(rows.map((item) => item.interval).sort(), ["15m", "1h"], "unconfigured periods never enter the account feed");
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
    { code: 200, data: { interval: "1h", items: [{ ...row("BTCUSDT", "1h", 1000), price: "100" }] } },
    { code: 200, data: { interval: "1h", items: [{ ...row("BTCUSDT", "1h", 1000), interval: "1d" }] } },
    { code: 200, data: { interval: "1h", items: [{ ...row("BTCUSDT", "1h", 1000), trigger_time: -1 }] } },
    { code: 200, data: { interval: "1h", items: [row("哈/基米USDT", "1h", 1000)] } },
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
    resolveJson({ code: 200, data: { interval: "1h", items: [row("BTCUSDT", "1h", 1000)] } });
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

console.log("signals: five-period merge, identity, sorting, filters, response validation, failure, abort and timeout checks passed");

{
  equal(["", "btc", " eth/usdt ", "哈基米"].map(archiveSymbol), ["", "BTCUSDT", "ETHUSDT", "哈基米USDT"], "archive symbol filters accept full or base contracts");
  for (const invalid of ["/USDT", "BTC X", "BTC/BUSD"]) {
    let failed = false;
    try { archiveSymbol(invalid); } catch { failed = true; }
    assert(failed, "malformed symbol cannot start an archive request");
  }
  const items = [row("BTCUSDT", "1d", 1000), row("ETHUSDT", "15m", 500)];
  const progress = { status: "running", rule_version: "9", total_series: 4, completed_series: 2, matched_signals: 2, processed_bars: 40,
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
    equal(first.items.map(({ symbol, interval, trigger_time }) => [symbol, interval, trigger_time]), [["BTCUSDT", "1d", 1000], ["ETHUSDT", "15m", 500]], "preserve all periods and old timestamps in server order");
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
