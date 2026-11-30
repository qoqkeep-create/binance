import { MarketWatchlistStore, type MarketWatchlistApi } from "../src/lib/marketWatchlist.js";
import { getMarketWatchlist, saveMarketWatchlist } from "../src/lib/binance.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
type Result = { symbols: readonly string[] };
function fixture() {
  const reads: Array<{ signal: AbortSignal; result: ReturnType<typeof deferred<Result>> }> = [];
  const writes: Array<{ signal: AbortSignal; symbols: readonly string[]; result: ReturnType<typeof deferred<Result>> }> = [];
  const api: MarketWatchlistApi = {
    load(signal) { const result = deferred<Result>(); reads.push({ signal, result }); return result.promise; },
    save(symbols, signal) { const result = deferred<Result>(); writes.push({ signal, symbols, result }); return result.promise; },
  };
  return { store: new MarketWatchlistStore(api), reads, writes };
}
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

{
  const { store, reads, writes } = fixture();
  await store.toggle("BTCUSDT", null);
  await store.reload(null);
  assert(reads.length === 0 && writes.length === 0, "signed-out users must not read or write account watchlists");
  store.setOwner("a");
  assert(store.getSnapshot().loading && !store.getSnapshot().ready, "first read must block editing");
  await store.add("BTCUSDT", "a");
  assert(writes.length === 0, "editing before hydration must not overwrite server defaults");
  reads[0].result.resolve({ symbols: [] });
  await settle();
  assert(store.getSnapshot().ready, "a confirmed empty server watchlist must hydrate successfully");
  equal(store.getSnapshot().symbols, [], "empty watchlists must not become defaults");
}

{
  const { store, reads, writes } = fixture();
  store.setOwner("a");
  store.setOwner("b");
  assert(reads[0].signal.aborted, "switching accounts must abort the previous account read");
  reads[0].result.resolve({ symbols: ["BTCUSDT"] });
  await settle();
  equal(store.getSnapshot().symbols, [], "late account A response must not appear in account B");
  assert(store.getSnapshot().loading, "late account A completion must not clear account B loading");
  reads[1].result.resolve({ symbols: ["ETHUSDT"] });
  await settle();
  await store.toggle("BTCUSDT", "a");
  assert(writes.length === 0, "callbacks captured by account A must not write account B");
  equal(store.getSnapshot().symbols, ["ETHUSDT"], "account B owns its hydrated list");
  store.setOwner(null);
  equal(store.getSnapshot().symbols, [], "sign-out must clear account symbols");
  assert(!store.getSnapshot().loading && !store.getSnapshot().ready, "sign-out resets request state");
}

{
  const { store, reads, writes } = fixture();
  store.setOwner("a");
  reads[0].result.resolve({ symbols: ["ETHUSDT"] });
  await settle();
  const firstSave = store.add(" btcusdt ", "a");
  assert(store.getSnapshot().saving, "saving must be visible while the request is pending");
  equal(writes[0].symbols, ["ETHUSDT", "BTCUSDT"], "adding keeps saved order and normalizes one symbol");
  await store.toggle("SOLUSDT", "a");
  assert(writes.length === 1, "a save lock must prevent overlapping full-list writes");
  store.setOwner("b");
  assert(writes[0].signal.aborted, "switching accounts must abort the previous account save");
  writes[0].result.resolve({ symbols: ["ETHUSDT", "BTCUSDT"] });
  await firstSave;
  equal(store.getSnapshot().symbols, [], "late save results must not replace the new account list");
  assert(store.getSnapshot().loading && !store.getSnapshot().saving, "old save completion must not mutate new account request state");
  reads[1].result.resolve({ symbols: ["SOLUSDT"] });
  await settle();
  equal(store.getSnapshot().symbols, ["SOLUSDT"], "new account load must win over the previous save");
}

{
  const { store, reads, writes } = fixture();
  store.setOwner("a");
  reads[0].result.resolve({ symbols: ["BTCUSDT"] });
  await settle();
  const save = store.remove("BTCUSDT", "a");
  equal(writes[0].symbols, [], "removing the last symbol must POST an empty list");
  writes[0].result.reject(new Error("save offline"));
  await save;
  equal(store.getSnapshot().symbols, ["BTCUSDT"], "failed saves retain confirmed server symbols");
  assert(store.getSnapshot().error === "save offline" && !store.getSnapshot().saving, "failed saves expose a retryable error");
  await store.add("ETHUSDT", "a");
  assert(writes.length === 1, "unresolved save errors must block new edits");
  const retry = store.retry("a");
  equal(writes[1].symbols, [], "retry must preserve the exact failed empty-list edit");
  writes[1].result.resolve({ symbols: [] });
  await retry;
  equal(store.getSnapshot().symbols, [], "retry can persist an empty watchlist");
  assert(store.getSnapshot().error === null && store.getSnapshot().ready, "successful retry clears the error");
}

{
  const { store, reads, writes } = fixture();
  store.setOwner("a");
  reads[0].result.resolve({ symbols: ["BTCUSDT"] });
  await settle();
  const add = store.toggle("ETHUSDT", "a");
  equal(writes[0].symbols, ["BTCUSDT", "ETHUSDT"], "the search-result toggle must add an unselected symbol");
  writes[0].result.resolve({ symbols: ["BTCUSDT", "ETHUSDT"] });
  await add;
  const remove = store.toggle("ETHUSDT", "a");
  equal(writes[1].symbols, ["BTCUSDT"], "clicking the same saved search result again must remove only that symbol");
  writes[1].result.resolve({ symbols: ["BTCUSDT"] });
  await remove;
  equal(store.getSnapshot().symbols, ["BTCUSDT"], "the second toggle must expose the confirmed removal to all consumers");
}

{
  const { store, reads, writes } = fixture();
  store.setOwner("a");
  reads[0].result.resolve({ symbols: ["BTCUSDT", "ETHUSDT", "BTCUSDT"] });
  await settle();
  equal(store.getSnapshot().symbols, ["BTCUSDT", "ETHUSDT"], "server duplicate symbols are removed without sorting");
  const reload = store.reload("a");
  equal(store.getSnapshot().symbols, ["BTCUSDT", "ETHUSDT"], "reload keeps the confirmed list visible until it succeeds");
  await store.toggle("SOLUSDT", "a");
  assert(writes.length === 0, "reload blocks editing while the server list is unresolved");
  reads[1].result.reject(new Error("load offline"));
  await reload;
  assert(!store.getSnapshot().ready && store.getSnapshot().error === "load offline", "failed reload blocks editing and reports the error");
  const retry = store.retry("a");
  reads[2].result.resolve({ symbols: ["SOLUSDT"] });
  await retry;
  equal(store.getSnapshot().symbols, ["SOLUSDT"], "read retry replaces symbols only after successful hydration");
  const invalid = store.reload("a");
  reads[3].result.resolve({ symbols: ["bad"] });
  await invalid;
  assert(!!store.getSnapshot().error && !store.getSnapshot().ready, "invalid payloads must not enable writes");
  equal(store.getSnapshot().symbols, ["SOLUSDT"], "invalid payloads preserve confirmed symbols");
}

{
  const { store, reads } = fixture();
  store.setOwner("a");
  const newest = store.reload("a");
  assert(reads[0].signal.aborted, "same-account reload must abort the older request");
  reads[1].result.resolve({ symbols: ["ETHUSDT"] });
  await newest;
  reads[0].result.resolve({ symbols: ["BTCUSDT"] });
  await settle();
  equal(store.getSnapshot().symbols, ["ETHUSDT"], "same-owner stale reads require a request-generation guard");
}

{
  const { store, reads, writes } = fixture();
  store.setOwner("a");
  reads[0].result.reject(new DOMException("The request was aborted", "AbortError"));
  await settle();
  assert(!store.getSnapshot().loading && !store.getSnapshot().ready && !!store.getSnapshot().error, "an aborted read must release loading and expose recovery");
  const readRetry = store.retry("a");
  reads[1].result.resolve({ symbols: ["BTCUSDT"] });
  await readRetry;
  assert(store.getSnapshot().ready && store.getSnapshot().error === null, "a successful retry must recover after read abort");
  const save = store.add("ETHUSDT", "a");
  writes[0].result.reject(new DOMException("The request was aborted", "AbortError"));
  await save;
  assert(!store.getSnapshot().saving && !!store.getSnapshot().error, "an aborted save must release its busy lock");
  equal(store.getSnapshot().symbols, ["BTCUSDT"], "an aborted save must retain the confirmed server list");
  const saveRetry = store.retry("a");
  equal(writes[1].symbols, ["BTCUSDT", "ETHUSDT"], "save retry must retain the interrupted full-list edit");
  writes[1].result.resolve({ symbols: ["BTCUSDT", "ETHUSDT"] });
  await saveRetry;
  assert(!store.getSnapshot().saving && store.getSnapshot().error === null, "a successful retry must recover after save abort");
}

{
  const { store, reads, writes } = fixture();
  store.setOwner("a");
  reads[0].result.resolve({ symbols: ["BTCUSDT"] });
  await settle();
  const invalidSave = store.add("OLDUSDT", "a");
  writes[0].result.reject(new Error("400: 部分交易对不存在或已下架，请刷新目录后重试"));
  await invalidSave;
  assert(!!store.getSnapshot().error && !store.getSnapshot().saving, "a permanent rejection must expose reload recovery");
  const reload = store.reload("a");
  assert(store.getSnapshot().loading && store.getSnapshot().error === null, "reload must leave a rejected save and start reading the latest server list");
  reads[1].result.resolve({ symbols: ["SOLUSDT"] });
  await reload;
  const validSave = store.add("ETHUSDT", "a");
  equal(writes[1].symbols, ["SOLUSDT", "ETHUSDT"], "editing after reload must discard the rejected pending symbols");
  writes[1].result.resolve({ symbols: ["SOLUSDT", "ETHUSDT"] });
  await validSave;
  equal(store.getSnapshot().symbols, ["SOLUSDT", "ETHUSDT"], "a fresh valid edit must succeed after permanent-save recovery");
}

{
  const originalFetch = globalThis.fetch;
  const originalTimeout = AbortSignal.timeout;
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const deadlines: Array<{ milliseconds: number; controller: AbortController }> = [];
  let httpStatus = 200;
  AbortSignal.timeout = (milliseconds) => {
    const controller = new AbortController();
    deadlines.push({ milliseconds, controller });
    return controller.signal;
  };
  globalThis.fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    return new Response(JSON.stringify({ code: httpStatus, message: "session expired", data: { symbols: [] } }), { status: httpStatus });
  };
  try {
    const owner = new AbortController();
    const signal = owner.signal;
    await getMarketWatchlist(signal);
    equal(calls[0].url, "/api/market/watchlist/defaults", "watchlist reads must reuse the iOS watchlist endpoint");
    assert(calls[0].init?.signal !== signal && !calls[0].init?.signal?.aborted, "watchlist reads must combine the account signal with a deadline");
    await saveMarketWatchlist([], signal);
    assert(calls[1].init?.method === "POST", "watchlist writes must use POST");
    equal(JSON.parse(String(calls[1].init?.body)), { symbols: [] }, "HTTP writes preserve an explicitly empty list");
    assert(new Headers(calls[1].init?.headers).get("Content-Type") === "application/json", "watchlist writes must declare JSON");
    equal(deadlines.map(({ milliseconds }) => milliseconds), [15_000, 15_000], "watchlist read and save must retain a 15-second timeout with owner cancellation");
    owner.abort();
    assert(calls[0].init?.signal?.aborted && calls[1].init?.signal?.aborted, "account cancellation must abort both combined request signals");
    await getMarketWatchlist();
    deadlines[2].controller.abort(new DOMException("Timed out", "TimeoutError"));
    assert(calls[2].init?.signal?.aborted && calls[2].init?.signal?.reason.name === "TimeoutError", "a watchlist request must abort when its own deadline expires");
    const freshOwner = new AbortController();
    await saveMarketWatchlist([], freshOwner.signal);
    deadlines[3].controller.abort(new DOMException("Timed out", "TimeoutError"));
    assert(calls[3].init?.signal?.aborted && !freshOwner.signal.aborted, "a save deadline must abort independently of the account signal");
    httpStatus = 401;
    const before = calls.length;
    await getMarketWatchlist(freshOwner.signal).then(() => { throw new Error("401 read unexpectedly succeeded"); }, () => undefined);
    await saveMarketWatchlist(["BTCUSDT"], freshOwner.signal).then(() => { throw new Error("401 write unexpectedly succeeded"); }, () => undefined);
    assert(calls.length === before + 2, "account-owned requests must not replay with another login's token after 401");
  } finally { globalThis.fetch = originalFetch; AbortSignal.timeout = originalTimeout; }
}

console.log("market watchlist: account isolation, save lock, stale replies, retry and empty-list checks passed");
