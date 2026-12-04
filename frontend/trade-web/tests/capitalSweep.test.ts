import { canExecuteCapital, capitalExecutionInput, capitalRequestID, capitalRequestKey, clearCapitalRequest, formatCapitalAmount, maskCapitalAddress, pendingCapitalCollection, sumCapitalAmounts } from "../src/lib/capitalSweep.js";
import type { CapitalPreview } from "../src/lib/capitalSweep.js";
import { tradeApi } from "../src/lib/tradeApi.js";

function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

const plan: CapitalPreview = { status: "normalization_required", operation: "to_spot", plan_token: "reviewed-plan", futures_collect: "0.01" };
assert(canExecuteCapital(plan, "to_spot"), "the server's 0.01 excess plan must remain confirmable");
assert(!canExecuteCapital(plan, "transfer"), "changing tabs must not submit a different operation using the old plan");
assert(!canExecuteCapital({ ...plan, plan_token: "" }, "to_spot"), "an unreviewable/missing plan cannot execute");
assert(!canExecuteCapital({ ...plan, status: "blocked" }, "to_spot"), "a blocked account must not execute");
const input = capitalExecutionInput(plan, "to_spot", "b7499242-2936-426d-948c-11eb1768e760");
assert(input.expected_plan === "reviewed-plan" && !input.collection_id, "new operations carry the exact reviewed plan token");

const pending: CapitalPreview = { status: "collection_pending", collection_id: 42, operation: "transfer", collection_error: "等待回执" };
const nested: CapitalPreview = { status: "ready", pending_collection: pending };
assert(pendingCapitalCollection(nested) === pending, "legacy nested pending journals must remain visible");
assert(canExecuteCapital(nested, "transfer"), "a pending journal can be checked using its original action");
assert(!canExecuteCapital(nested, "to_spot"), "an unrelated selected action cannot continue the journal");
assert(!canExecuteCapital({ ...pending, collection_id: undefined }, "transfer"), "missing journal identity cannot be resumed");
assert(capitalExecutionInput(nested, "transfer", input.request_id).collection_id === 42, "checking an unknown result preserves the original journal id");
assert(!canExecuteCapital({ ...pending, operation: undefined }, "transfer"), "legacy journals use the legacy reconciliation path, never a guessed wallet action");

const saved = new Map<string, string>();
const storage = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value); }, removeItem: (key: string) => { saved.delete(key); } };
const firstID = capitalRequestID(storage, "user-1:ordinary:binding-label", "transfer", () => input.request_id);
assert(capitalRequestID(storage, "user-1:ordinary:binding-label", "transfer", () => { throw new Error("must reuse original UUID"); }) === firstID, "a network failure/reopen reuses the persisted UUID");
assert(capitalRequestKey("user-1:ordinary:binding-label", "transfer") !== capitalRequestKey("user-2:ordinary:binding-label", "transfer"), "request slots are isolated by logged in user");
assert(capitalRequestKey("user-1:ordinary:binding-label", "transfer") !== capitalRequestKey("user-1:ordinary:binding-label", "to_spot"), "different operations have independent identities");
assert([...saved.values()].every((value) => value === firstID), "only an opaque UUID is persisted; balances and destination are not");
clearCapitalRequest(storage, "user-1:ordinary:binding-label", "transfer");
assert(saved.size === 0, "a definitive server response can clear the finished request slot");

assert(formatCapitalAmount("9007199254740993.995") === "9,007,199,254,740,994.00", "large money strings retain precision during display rounding");
assert(formatCapitalAmount("0.01") === "0.01", "one-cent excess must remain visible");
assert(formatCapitalAmount(undefined) === "--" && formatCapitalAmount("NaN") === "--", "missing/invalid values must not be displayed as zero");
assert(formatCapitalAmount("-0.004") === "0.00", "display avoids negative zero");
assert(sumCapitalAmounts(["0.1", "0.2"]) === "0.3", "plan amount display uses exact decimal addition");
assert(sumCapitalAmounts([undefined, "0.2"]) === null, "unknown components must not produce a fake total");
assert(maskCapitalAddress("0x12345678901234567890") === "0x1234••••••7890", "destination follows native masking");
assert(maskCapitalAddress("") === "未设置收款账号", "empty destinations remain explicit");

const originalFetch = globalThis.fetch;
const requests: Array<{ url: string; method: string; body: Record<string, unknown> | null }> = [];
try {
  globalThis.fetch = async (url, init) => {
    assert(new Headers(init?.headers).get("X-Trading-Mode") === "ordinary", "all capital calls explicitly target ordinary mode");
    requests.push({ url: String(url), method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : null });
    return new Response(JSON.stringify({ code: 200, data: plan }), { status: 200 });
  };
  await tradeApi.capitalWalletPrecheck("to_spot");
  assert(requests.length === 1 && requests[0].url === "/v1/trade/capital/wallet/precheck", "opening a wallet preview only calls the preview endpoint");
  await tradeApi.capitalWalletExecute(input);
  const execute = requests[1];
  assert(execute.url === "/v1/trade/capital/wallet/execute" && execute.body?.request_id === firstID && execute.body.expected_plan === "reviewed-plan", "execute preserves UUID and reviewed server token");
  await tradeApi.capitalNormalize({ expected_status: "collection_pending", purpose: "manual_sweep", collection_id: 42 });
  assert(requests[2].body?.collection_id === 42 && requests[2].body.purpose === "manual_sweep", "legacy checks preserve journal identity and explicit manual purpose");
  await tradeApi.transferHistory(2);
  assert(requests[3].method === "GET" && requests[3].url === "/v1/account/transfer-history?page=2&page_size=20", "opening history reads the local database without a sync mutation");
  await tradeApi.syncTransferHistory();
  assert(requests[4].method === "POST" && requests[4].url === "/v1/account/transfer-history/sync", "history sync is a separate explicit action");
  let attempted = 0;
  globalThis.fetch = async () => { attempted++; throw new TypeError("network unavailable"); };
  await tradeApi.capitalWalletExecute(input).then(() => { throw new Error("unreachable"); }, () => undefined);
  assert(attempted === 1, "unknown network results never automatically resubmit wallet operations");
} finally { globalThis.fetch = originalFetch; }

console.log("capital sweep: reviewed plans, exact amounts, journal/UUID recovery and mocked API boundaries passed");
