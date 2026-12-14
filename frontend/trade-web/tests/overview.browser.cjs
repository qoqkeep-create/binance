// Browser regression for the chart overlay. All accounts, candles and sockets are fixtures.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function run(browser) {
  const base = new URL(process.argv[2] || "http://127.0.0.1:5173/");
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  const user = { id: "1", email: "chart@example.invalid", displayName: "chart" };
  const symbols = ["BTCUSDT", "ETHUSDT"];
  const errors = [];
  let version = 1, settings = { selectedSymbol: symbols[0], theme: process.env.THEME || "dark" };
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(user => {
    localStorage.setItem("trade-web.saved-account.1", JSON.stringify(user));
    sessionStorage.setItem("trade-web.tab-account", user.id);
    window.triangles = [];
    const ctx = CanvasRenderingContext2D.prototype;
    const { beginPath, moveTo, lineTo, fill } = ctx;
    ctx.beginPath = function () { this.points = []; return beginPath.call(this); };
    ctx.moveTo = function (x, y) { this.points?.push([x, y]); return moveTo.call(this, x, y); };
    ctx.lineTo = function (x, y) { this.points?.push([x, y]); return lineTo.call(this, x, y); };
    ctx.fill = function (...args) {
      if (this.points?.length === 3 && ["#a855f7", "#385bc6"].includes(this.fillStyle)) {
        window.triangles.push({ color: this.fillStyle, x: this.points[0][0], y: this.points[0][1] });
      }
      return fill.apply(this, args);
    };
    window.WebSocket = class { static OPEN = 1; static CLOSED = 3; readyState = 0; close() {} };
  }, user);
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base.origin) return route.abort();
    const path = url.pathname.replace(/^\/integrated\//, "/");
    if (!/^\/(api|v1)\//.test(path)) return req.method() === "GET" ? route.continue() : route.abort();
    const reply = data => route.fulfill({ json: { code: 200, data } });
    if (path === "/api/web/auth/1/refresh") return reply({ user, accessToken: "fixture" });
    if (path === "/api/web/settings") {
      if (req.method() === "PATCH") { Object.assign(settings, req.postDataJSON().patch); version++; }
      return reply({ settings, version, updatedAt: null });
    }
    if (path === "/api/market/symbols") return reply({ symbols });
    if (path === "/api/market/watchlist/defaults") return reply({ symbols, availableSymbols: symbols });
    if (path === "/api/market/tickers") return reply({ tickers: symbols.map(symbol => ({ symbol, lastPrice: 100 })) });
    if (path === "/api/market/klines") {
      const step = ({ "1m": 60, "3m": 180, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400 })[url.searchParams.get("interval")] || 900;
      const last = Math.floor(Date.now() / 1000 / step) * step;
      const flat = url.searchParams.get("symbol") === "ETHUSDT" || step === 3600;
      if (url.searchParams.has("beforeOpenTime")) return reply({ items: [] });
      return reply({ items: Array.from({ length: 300 }, (_, i) => {
        // A bearish body crossing both averages on the second rebound candle also meets the purple rule.
        const close = flat || i <= 260 ? 200 : i <= 295 ? 200 - (i - 260) * .5 : 182.5 + i - 295;
        const open = !flat && i === 297 ? 204 : close - .1;
        return { openTime: (last - (299 - i) * step) * 1000, openPrice: open, highPrice: Math.max(open, close) + 1,
          lowPrice: close - 1, closePrice: close, volume: 10 };
      }) });
    }
    return reply(path.endsWith("/list") ? [] : {});
  });
  await page.goto(base.href);
  const panel = page.locator(".stoch-overview");
  const toggle = panel.locator(".overview-toggle");
  await panel.locator(".macd-overview").waitFor();
  await page.locator(".market-row.selected").filter({ hasText: "BTC" }).waitFor();
  const rect = await panel.boundingBox();
  const legend = page.getByRole("group", { name: "主图信号" });
  const labels = await legend.boundingBox();
  const quote = await page.locator(".kline-symbol").boundingBox();
  assert(labels.y >= quote.y + quote.height && labels.y + labels.height <= rect.y);
  assert.equal(await legend.locator(".chart-signal-row").count(), 2);
  await page.waitForFunction(() => window.triangles.some(b => b.color === "#385bc6"
    && window.triangles.some(p => p.color === "#a855f7" && p.x === b.x && Math.abs(p.y - b.y) > 11)));
  if (process.env.SHOTS) {
    await panel.getByText("正在同步…", { exact: true }).waitFor({ state: "hidden" });
    await page.screenshot({ path: process.env.SHOTS + "/chart-signals-" + settings.theme + ".png" });
  }
  const control = name => legend.getByRole("button", { name, exact: true });
  await control("隐藏EMA55/144 触线").click();
  await control("显示EMA55/144 触线").waitFor();
  const redraw = async () => {
    await page.evaluate(() => { window.triangles = []; });
    const size = page.viewportSize();
    await page.setViewportSize({ ...size, width: size.width + 2 });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
    return page.evaluate(() => [...new Set(window.triangles.map(t => t.color))].sort());
  };
  assert.deepEqual(await redraw(), ["#385bc6"]);
  await control("显示EMA55/144 触线").click();
  await control("移除EMA 双线穿越").click();
  assert.equal(await legend.locator(".chart-signal-row").count(), 1);
  assert.deepEqual(await redraw(), ["#a855f7"]);
  await control("移除EMA55/144 触线").click();
  assert.deepEqual(await redraw(), []);
  await control("恢复信号").click();
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7"]);
  console.log("Main chart auto-markers, shared candle, position, eye, removal and restore passed");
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
  const switchTo = async (interval) => {
    const received = page.waitForResponse(r => {
      const url = new URL(r.url());
      return url.pathname.endsWith("/market/klines") && url.searchParams.get("interval") === interval
        && url.searchParams.get("limit") === "720" && url.searchParams.has("beforeOpenTime");
    });
    await page.locator(".timeframe").filter({ hasText: new RegExp("^" + interval + "$", "i") }).click();
    await received;
  };
  await switchTo("1h");
  assert.deepEqual(await redraw(), []);
  await switchTo("15m");
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7"]);
  await page.locator(".market-row").filter({ hasText: "ETH" }).first().click();
  await page.locator(".market-row.selected").filter({ hasText: "ETH" }).waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await toggle.press("Enter");
  await panel.locator(".macd-overview").waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  await page.locator(".kline-loading").waitFor({ state: "hidden" });
  assert.deepEqual(await redraw(), []);
  assert.deepEqual(errors, []);
  console.log("Indicator hover, rule tooltips, single-line collapse, symbol selection and keyboard expansion passed");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
