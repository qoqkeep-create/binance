// Optional browser regression. Supply Playwright via NODE_PATH and a running Web build.
// All APIs and sockets stay offline, including when checking deployed static assets.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function run(browser) {
  const base = new URL(process.argv[2] || "http://127.0.0.1:5173/");
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: "block" });
  context.setDefaultTimeout(8000);
  const symbols = ["ETHUSDT", "ZECUSDT", "SOLUSDT", "BTCUSDT"];
  const users = ["alpha", "beta"].map((name, index) => ({
    id: String(index + 1), email: name + "@example.invalid", displayName: name,
  }));
  const prefs = users.map((_, i) => ({ version: 1, settings: { selectedSymbol: symbols[i] } }));
  const sessions = new Set();
  const errors = [];
  let failures = false;
  let conflicts = 0;
  let delayed = false;
  await context.addInitScript(() => {
    window.WebSocket = class { static OPEN = 1; static CLOSED = 3; readyState = 0; close() { this.readyState = 3; } send() {} };
  });
  context.on("page", page => page.on("pageerror", error => errors.push(error.message)));
  await context.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== base.origin) return route.abort();
    const path = url.pathname.replace(/^\/integrated\//, "/");
    if (!/^\/(api|v1)\//.test(path)) return req.method() === "GET" ? route.continue() : route.abort();
    const reply = (data, status = 200) => route.fulfill({ status, json: { data, code: status } });
    const auth = path.match(/^\/api\/web\/auth\/(\d+)\/(refresh|logout)$/);
    if (auth || path === "/api/web/auth/login") {
      const user = auth ? users.find(row => row.id === auth[1]) : users.find(row => row.email === req.postDataJSON().account);
      if (!user) return reply({}, 400);
      if (!auth) sessions.add(user.id);
      if (auth?.[2] === "logout") { sessions.delete(user.id); return reply({}); }
      if (failures) return reply({}, 503);
      if (!sessions.has(user.id)) return reply({}, 401);
      return reply({ user, accessToken: "fixture-" + user.id });
    }
    const id = req.headers().authorization?.replace("Bearer fixture-", "");
    if (path === "/api/web/settings") {
      if (!id || req.headers()["x-web-settings-owner"] !== id) {
        errors.push("settings crossed accounts");
        return reply({}, 403);
      }
      const value = prefs[Number(id) - 1];
      if (req.method() === "PATCH") {
        const { patch, baseVersion } = req.postDataJSON();
        if (baseVersion !== value.version) { conflicts++; return reply(value, 409); }
        if (delayed) await new Promise(resolve => setTimeout(resolve, 400));
        Object.assign(value.settings, patch);
        value.version++;
      }
      return reply(value);
    }
    if (path === "/api/market/symbols") return reply({ symbols });
    if (path === "/api/market/watchlist/defaults") return reply({ symbols, availableSymbols: symbols });
    if (path === "/api/market/tickers") return reply({ tickers: symbols.map(symbol => ({ symbol, lastPrice: 100 })) });
    if (path === "/api/market/klines") return reply({ items: [] });
    if (req.method() !== "GET") errors.push("unexpected write " + path);
    return reply(path.endsWith("/list") ? [] : {});
  });

  const page = await context.newPage();
  const button = (name) => page.getByRole("button", { name, exact: true });
  const menu = () => page.locator(".account-profile-trigger").click();
  const selected = (tab, symbol) => tab.locator(".market-row.selected").filter({ hasText: symbol }).waitFor();
  const pick = async (symbol) => {
    await page.locator(".market-row").filter({ hasText: symbol }).click();
    await selected(page, symbol);
  };
  async function login(user) {
    await page.locator("input[autocomplete=username]").fill(user.email);
    await page.locator("input[autocomplete=current-password]").fill("fixture-only");
    await page.locator(".account-submit").click();
    await page.locator(".account-profile-trigger").filter({ hasText: user.displayName }).waitFor();
  }
  await page.goto(base.href);
  await login(users[0]);
  await selected(page, "ETH");
  delayed = true;
  const firstWrite = page.waitForRequest(req => req.method() === "PATCH");
  await pick("ZEC");
  await firstWrite;
  await pick("SOL");
  await page.waitForFunction(() => document.querySelector(".account-sync-dot.is-saved"));
  delayed = false;
  assert.equal(prefs[0].settings.selectedSymbol, "SOLUSDT");
  for (const other of ["ETHUSDT", "ZECUSDT"]) {
    prefs[0].settings.selectedSymbol = other;
    prefs[0].version++;
    const saved = page.waitForResponse(r => r.request().method() === "PATCH" && r.ok());
    await page.locator(".insight-toggle").click();
    await saved;
    await page.waitForFunction(() => document.querySelector(".account-sync-dot.is-saved"));
    assert.match(await page.locator(".market-row.selected").innerText(), /SOL/);
  }
  assert.equal(conflicts, 2);
  await pick("BTC");
  await menu();
  await button("新增账号").click();
  await login(users[1]);
  await selected(page, "ZEC");
  const second = await context.newPage();
  await second.goto(base.href);
  await selected(second, "ZEC");
  await menu();
  failures = true;
  await button("切换到 " + users[0].email).click();
  await page.locator(".saved-accounts [role=alert]").waitFor();
  await selected(page, "ZEC");
  failures = false;
  await button("切换到 " + users[0].email).click();
  await selected(page, "BTC");
  await second.reload();
  await selected(second, "ZEC");
  await menu();
  for (const user of [users[1], users[0]]) {
    await button("删除 " + user.email + " 的登录状态").click();
    await button("确认删除").click();
    if (user === users[1]) {
      await second.locator(".account-page-backdrop").waitFor();
      await selected(page, "BTC");
    }
  }
  await page.locator(".account-page-backdrop").waitFor();
  assert.equal(sessions.size, 0);
  assert.deepEqual(errors, []);
  console.log("Delayed saves, ETH/ZEC conflicts, two tabs, account switching and removal passed");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
