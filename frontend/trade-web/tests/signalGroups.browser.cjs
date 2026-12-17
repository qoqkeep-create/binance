// Only the Web assets come from the target. Accounts, groups and markets are fixtures.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright");

async function run(browser) {
  const base = new URL(process.argv[2] || "http://127.0.0.1:5173/");
  const context = await browser.newContext({ serviceWorkers: "block" });
  context.setDefaultTimeout(8000);
  const user = { id: "1", email: "trader@example.invalid", displayName: "trader" };
  const selected = "BTC ETH ZEC SOL HYPE XRP BTW NEAR TRUMP BNB DOGE SUI 1000PEPE STRK ENA TAO UNI ADA".split(" ").map(name => name + "USDT");
  const symbols = selected.concat(Array.from({ length: 30 }, (_, i) => "TEST" + i + "USDT"));
  const settings = { activeNav: "信号", theme: process.env.THEME || "light", signalSymbolGroups: [
    { id: "default", name: "默认分组", symbols: selected },
    { id: "custom:empty", name: "空分组", symbols: [] },
  ] };
  await context.addInitScript(user => {
    localStorage.setItem("trade-web.saved-account.1", JSON.stringify(user));
    sessionStorage.setItem("trade-web.tab-account", "1");
    window.WebSocket = class { static OPEN = 1; static CLOSED = 3; readyState = 0; close() {} };
  }, user);
  await context.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base.origin) return route.abort();
    const path = url.pathname.replace(/^\/integrated\//, "/");
    if (!/^\/(api|v1)\//.test(path)) return req.method() === "GET" ? route.continue() : route.abort();
    const reply = data => route.fulfill({ json: { code: 200, data, message: "" } });
    if (path === "/api/web/auth/1/refresh") return reply({ user, accessToken: "fixture" });
    if (path === "/api/web/settings") return reply({ settings, version: 1 });
    if (path === "/api/market/symbols") return reply({ symbols, marketCaps: Object.fromEntries(symbols.map((s, i) => [s, 1000 - i])) });
    if (path === "/api/market/watchlist/defaults") return reply({ symbols, availableSymbols: symbols });
    if (path === "/api/market/tickers") return reply({ tickers: [] });
    return reply({ items: [] });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(base.href);
  const dialog = page.getByRole("dialog", { name: "币种分组管理" });
  const search = dialog.getByLabel("搜索要添加的币种");
  const rows = dialog.locator(".signal-groups-contract-row");
  const confirm = dialog.locator("footer button");
  for (const [width, height] of [[1280, 800], [900, 560], [390, 844], [600, 375]]) {
    await page.setViewportSize({ width, height });
    await page.getByRole("button", { name: "管理币种分组", exact: true }).click();
    await rows.last().waitFor();
    assert.equal(await rows.count(), symbols.length);
    assert.equal(await dialog.locator(".signal-groups-chips").count(), 0);
    assert.equal(await dialog.locator(".signal-groups-added-row").count(), selected.length);
    if (process.env.SHOTS) await dialog.screenshot({ path: process.env.SHOTS + "/groups-" + width + ".png" });
    const original = await confirm.boundingBox();
    const initialSearch = await search.boundingBox();
    assert.ok(initialSearch.y + initialSearch.height <= (await dialog.locator("footer").boundingBox()).y);
    const stable = async () => assert.deepEqual(await confirm.boundingBox(), original, "confirm moved at " + width);
    await search.fill("btc");
    assert.equal(await rows.count(), 1);
    await stable();
    await search.fill("nothing");
    await dialog.getByText("未找到相关币种").waitFor();
    await stable();
    await dialog.getByLabel("清除搜索").click();
    const box = await dialog.boundingBox();
    const footer = await dialog.locator("footer").boundingBox();
    const body = await dialog.locator(".signal-groups-body").boundingBox();
    const addedPane = await dialog.locator(".signal-groups-added").boundingBox();
    const field = await dialog.locator(".signal-groups-search").boundingBox();
    const sidebar = await dialog.locator(".signal-groups-sidebar").boundingBox();
    const picker = await dialog.locator(".signal-groups-picker").boundingBox();
    assert.ok(
      (sidebar.x + sidebar.width <= addedPane.x + 1 && addedPane.x + addedPane.width <= picker.x + 1)
      || (sidebar.y + sidebar.height <= addedPane.y + 1 && addedPane.y + addedPane.height <= picker.y + 1),
      "three columns must not overlap at " + width,
    );
    assert.ok(box.y >= 0 && box.y + box.height <= height);
    assert.ok(Math.abs(footer.y + footer.height - box.y - box.height) <= 2 && body.y + body.height <= footer.y);
    assert.ok(original.x + original.width > footer.x + footer.width - 24);
    assert.ok(field.y >= picker.y && field.y - picker.y <= 16, "search sits at top of picker without chips");
    await rows.last().scrollIntoViewIfNeeded();
    const last = await rows.last().boundingBox();
    assert.ok(last.y + last.height <= footer.y, "last row obscured by footer");
    await stable();
    await dialog.getByRole("button", { name: /^空分组/ }).click();
    assert.equal(await dialog.locator(".signal-groups-added-row").count(), 0);
    await dialog.getByText("暂未添加币种").waitFor();
    await stable();
    await rows.last().getByRole("button").click();
    const added = dialog.locator(".signal-groups-added-row");
    assert.equal(await added.count(), 1);
    await stable();
    await added.getByRole("button").click();
    assert.equal(await added.count(), 0);
    await stable();
    await dialog.getByRole("button", { name: "创建", exact: true }).click();
    await dialog.getByText("请输入分组名称").waitFor();
    await stable();
    await dialog.getByRole("button", { name: "确定", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    console.log(width + "x" + height + " passed");
  }
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = process.env.BROWSER === "webkit"
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch({ channel: "chrome" });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
