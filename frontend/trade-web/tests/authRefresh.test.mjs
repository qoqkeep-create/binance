import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join } from "node:path";

const library = (file) => import(pathToFileURL(join(process.argv[2], "src/lib", file)).href);
const { accountApi, accountWrite, changeAccount, getAccessToken } = await library("account.js");
const { initialAccount, savedAccounts, orderPreferenceKey } = await library("savedAccounts.js");

class Storage {
  setItem(key, value) { this[key] = String(value); }
  getItem(key) { return this[key] ?? null; }
  removeItem(key) { delete this[key]; }
}
globalThis.localStorage = new Storage();
globalThis.sessionStorage = new Storage();
let reloads = 0;
globalThis.window = {
  location: { pathname: "/market/", reload: () => reloads++ },
  setTimeout: (cb, ms) => setTimeout(cb, ms === 800 ? 0 : ms),
  clearTimeout,
};

const a = { id: "1", email: "one@example.invalid", displayName: "one" };
const b = { id: "2", email: "two@example.invalid", displayName: "two" };
const legacy = "old." + btoa(JSON.stringify({ user_id: 1 })) + ".test";
const feeKey = "integrated.chart.order-settings.include-fee";
localStorage.setItem("trade-web.access-token", legacy);
localStorage.setItem(feeKey, "true");
const reply = (data, status = 200) => new Response(JSON.stringify({ code: status, data }), { status });
const signed = (user, accessToken) => reply({ user, accessToken });
let requests = 0;
globalThis.fetch = async (path, init) => {
  assert.equal(path, "/api/web/auth/1/refresh");
  assert.deepEqual(JSON.parse(init.body), { migrate: true });
  return signed(a, "original");
};
assert.equal((await accountApi.session()).user.id, "1");
assert.deepEqual(initialAccount(), { owner: "1", migrate: false });
assert.deepEqual(savedAccounts(), [a]);
assert.equal(localStorage.getItem(orderPreferenceKey(feeKey, a.id)), "true");
assert.equal(localStorage.getItem(orderPreferenceKey(feeKey, b.id)), null);
assert.equal(localStorage.getItem("trade-web.access-token"), null);

globalThis.fetch = async (path, init) => {
  if (path === "/api/auth/me") return init.headers.Authorization === "Bearer updated" ? reply(a) : reply({}, 401);
  assert.equal(path, "/api/web/auth/1/refresh");
  assert.equal(init.headers.Authorization, undefined);
  assert.equal(JSON.parse(init.body).migrate, false);
  ++requests;
  await new Promise((resolve) => setTimeout(resolve, 5));
  return requests === 1 ? reply({}, 401) : signed(a, "updated");
};
await Promise.all([accountApi.session(), accountApi.session(), accountApi.session()]);
assert.equal(requests, 2, "parallel 401 responses share one refresh with one rotation-race retry");
assert.equal(getAccessToken(), "updated");

globalThis.fetch = async () => reply({}, 503);
await assert.rejects(accountApi.switchTo(b.id), { status: 503 });
assert.equal(getAccessToken(), "updated");
globalThis.fetch = async () => signed(a, "wrong-owner");
await assert.rejects(accountApi.switchTo(b.id), { status: 403 });
assert.equal(getAccessToken(), "updated");
assert.equal(reloads, 0);

await accountWrite(() => assert.rejects(changeAccount(async () => {}), { status: 409 }));
await changeAccount(() => assert.rejects(accountWrite(async () => {}), { status: 409 }));
globalThis.fetch = async () => signed(b, "target-token");
await accountApi.switchTo(b.id);
assert.deepEqual(savedAccounts(), [a, b]);
assert.equal(initialAccount().owner, b.id);
assert.equal(reloads, 1);
assert.equal(getAccessToken(), null, "the old document must never get the new owner's access token");
await assert.rejects(accountApi.session(), { name: "AbortError" });
assert.doesNotMatch(JSON.stringify([localStorage, sessionStorage]), /target-token|original|updated|password|access-token/);
console.log("Web login isolation, migration, write guard and rotating refresh tests passed");
