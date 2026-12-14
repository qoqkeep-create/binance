// Browser regression for the chart overlay. All accounts, candles and sockets are fixtures.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function run(browser) {
  const base = new URL(process.argv[2] || "http://127.0.0.1:5173/");
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  const user = { id: "1", email: "chart@example.invalid", displayName: "chart" };
  const symbols = ["BTCUSDT", "ETHUSDT"];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(user => {
    localStorage.setItem("trade-web.saved-account.1", JSON.stringify(user));
    sessionStorage.setItem("trade-web.tab-account", user.id);
    window.WebSocket = class { static OPEN = 1; static CLOSED = 3; readyState = 0; close() {} };
  }, user);
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base.origin) return route.abort();
    const path = url.pathname.replace(/^\/integrated\//, "/");
    if (!/^\/(api|v1)\//.test(path)) return req.method() === "GET" ? route.continue() : route.abort();
    const reply = data => route.fulfill({ json: { code: 200, data } });
    if (path === "/api/web/auth/1/refresh") return reply({ user, accessToken: "fixture" });
    if (path === "/api/web/settings") return reply({ settings: { selectedSymbol: symbols[0] }, version: 1 });
    if (path === "/api/market/symbols") return reply({ symbols });
    if (path === "/api/market/watchlist/defaults") return reply({ symbols, availableSymbols: symbols });
    if (path === "/api/market/tickers") return reply({ tickers: symbols.map(symbol => ({ symbol, lastPrice: 100 })) });
    if (path === "/api/market/klines") {
      const step = ({ "1m": 60, "3m": 180, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400 })[url.searchParams.get("interval")] || 900;
      const last = Math.floor(Date.now() / 1000 / step) * step;
      return reply({ items: Array.from({ length: 300 }, (_, i) => ({
        openTime: (last - (299 - i) * step) * 1000, openPrice: 99, highPrice: 102, lowPrice: 98, closePrice: 100, volume: 10,
      })) });
    }
    return reply(path.endsWith("/list") ? [] : {});
  });
  await page.goto(base.href);
  const panel = page.locator(".stoch-overview");
  const toggle = panel.locator(".overview-toggle");
  await panel.locator(".macd-overview").waitFor();
  await page.locator(".market-row.selected").filter({ hasText: "BTC" }).waitFor();
  const rect = await panel.boundingBox();
  for (const offset of [52, 89, 142, 173]) {
    await page.mouse.move(rect.x + 142, rect.y + offset);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await panel.evaluate(el => getComputedStyle(el).opacity), "1");
  }
  for (const indicator of ["stoch", "macd"]) {
    await panel.locator('[aria-describedby="' + indicator + '-rules"]').hover();
    await panel.locator("#" + indicator + "-rules").waitFor();
  }
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.equal(await panel.innerText(), "Stochrsi & MACD");
  assert.ok((await panel.boundingBox()).height < 37);
  assert.equal(await panel.locator("table").count(), 0);
  await page.locator(".market-row").filter({ hasText: "ETH" }).first().click();
  await page.locator(".market-row.selected").filter({ hasText: "ETH" }).waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await toggle.press("Enter");
  await panel.locator(".macd-overview").waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.deepEqual(errors, []);
  console.log("Indicator hover, rule tooltips, single-line collapse, symbol selection and keyboard expansion passed");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
