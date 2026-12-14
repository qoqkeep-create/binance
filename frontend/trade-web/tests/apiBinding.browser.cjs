// Playwright with mocked business requests. Only static Web files may leave the browser.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright");

async function run(browser) {
  const base = new URL(process.argv[2] || "http://127.0.0.1:5173/");
  const context = await browser.newContext({ viewport: { width: 1400, height: 860 }, serviceWorkers: "block" });
  context.setDefaultTimeout(10000);
  const user = { id: "1", email: "trader@example.invalid", displayName: "trader" };
  const errors = [];
  const bindings = [];
  let api = null, blockUnbind = true, failRead = false;
  const sample = { alias: "主账户", status: 1, api_key_masked: "AB123**CD456" };
  await context.addInitScript(user => {
    localStorage.setItem("trade-web.saved-account.1", JSON.stringify(user));
    sessionStorage.setItem("trade-web.tab-account", "1");
    window.WebSocket = class { static OPEN = 1; static CLOSED = 3; readyState = 0; close() {} };
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async s => { window.copied = s; } } });
  }, user);
  await context.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base.origin) return route.abort();
    const path = url.pathname.replace(/^\/integrated\//, "/");
    if (!/^\/(api|v1)\//.test(path)) return req.method() === "GET" ? route.continue() : route.abort();
    const reply = (data, status = 200, message = "") => route.fulfill({ status, json: { code: status, data, message } });
    if (path === "/api/web/auth/1/refresh") return reply({ user, accessToken: "fixture" });
    if (path === "/api/web/settings") return reply({ settings: { activeNav: "账户", theme: "dark" }, version: 1 });
    if (path === "/v1/account/info") return reply({ balance: 1850, today_pnl: 12, spot_balance: 250, funding_balance: 80, stop_loss_amount: "90" });
    if (path === "/v1/account/profile") return reply({ display_name: api?.alias || "Binance 账户", bound: !!api });
    if (path === "/v1/api/info") return failRead ? reply(null, 503) : reply(api);
    if (path === "/v1/api/bind") {
      bindings.push(req.postDataJSON());
      if (bindings.length === 1) return reply(null, 400, "请检查合约交易权限");
      api = sample;
      return reply(null);
    }
    if (path === "/v1/api/unbind") {
      if (blockUnbind) return reply(null, 400, "仍有持仓，暂不能解绑");
      api = null;
      return reply(null);
    }
    if (req.method() !== "GET") errors.push(path);
    return reply(path.endsWith("/list") ? [] : {});
  });
  const page = await context.newPage();
  page.on("pageerror", e => errors.push(e.message));
  const card = page.locator(".api-card");
  const button = name => card.getByRole("button", { name, exact: true });
  const status = state => card.locator(".api-status").filter({ hasText: state }).waitFor();
  async function check(name) {
    const overflow = await card.evaluate(el => el.scrollWidth - el.clientWidth);
    assert.ok(overflow < 2, name + " overflows by " + overflow);
    const heading = await card.locator(".api-heading").boundingBox();
    const copy = await button("复制白名单 IP").boundingBox();
    assert.ok(Math.abs(heading.x + heading.width - copy.x - copy.width) < 2, name + " IP is not right aligned");
    if (process.env.SHOTS) await card.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  }
  await page.goto(base.href);
  await status("未绑定");
  await check("unbound");
  assert.match(await card.innerText(), /请务必在 API 设置中添加 IP 白名单/);
  await button("复制白名单 IP").click();
  await card.getByText("已复制").waitFor();
  assert.equal(await page.evaluate(() => window.copied), "8.216.45.0");
  await button("绑定 API").click();
  await card.locator(".api-copy-feedback").filter({ hasText: "已复制" }).waitFor({ state: "hidden" });
  await check("form");
  const alias = card.getByLabel("API 别名"), key = card.getByLabel("API Key"), secret = card.getByLabel("Secret Key");
  await key.fill(" fixture-key ");
  await secret.fill(" fixture-secret ");
  assert.ok(await button("确认绑定").isDisabled());
  await button("取消").click();
  await button("绑定 API").click();
  assert.equal(await secret.inputValue(), "");
  await alias.fill(" 主账户 ");
  await key.fill(" fixture-key ");
  await secret.fill(" fixture-secret ");
  await button("确认绑定").click();
  await card.getByText("请检查合约交易权限").waitFor();
  assert.equal(await alias.inputValue(), " 主账户 ");
  await button("确认绑定").click();
  await status("已绑定");
  assert.deepEqual(bindings[1], { alias: "主账户", api_key: "fixture-key", secret_key: "fixture-secret" });
  assert.equal(await card.locator("input").count(), 0);
  assert.match(await card.innerText(), /AB123\*\*CD456/);
  await check("bound");
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/page.png" });
  await page.evaluate(() => document.documentElement.dataset.theme = "light");
  await check("light");
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error("denied"); }; });
  await button("复制白名单 IP").click();
  await card.getByText("请手动复制").waitFor();
  assert.equal(await page.evaluate(() => window.getSelection().toString()), "8.216.45.0");
  await button("解除绑定").click();
  if (process.env.SHOTS) await page.locator(".api-confirm").screenshot({ path: process.env.SHOTS + "/confirm.png" });
  await button("确认解除").click();
  await card.getByText("仍有持仓，暂不能解绑").waitFor();
  await page.keyboard.press("Escape");
  await card.locator(".api-copy-feedback").filter({ hasText: "请手动复制" }).waitFor({ state: "hidden" });
  await status("已绑定");
  api = { ...sample, alias: "用于长字符串截断检查的二十个汉字测试账号", status: 0 };
  const refresh = () => page.getByRole("button", { name: "刷新余额" }).click();
  await refresh();
  await status("连接异常");
  for (const width of [900, 720, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 920 });
    await check("error-" + width);
  }
  failRead = true;
  await refresh();
  await status("读取失败");
  assert.equal(await button("绑定 API").count(), 0);
  failRead = false;
  api = sample;
  await button("重新读取").click();
  await status("已绑定");
  blockUnbind = false;
  await button("解除绑定").click();
  await button("确认解除").click();
  await status("未绑定");
  await button("绑定 API").click();
  await check("small-form");
  await alias.fill("草稿");
  await key.fill("draft-key");
  await secret.fill("draft-secret");
  api = sample;
  await refresh();
  await status("已绑定");
  api = null;
  await refresh();
  await status("未绑定");
  await button("绑定 API").click();
  assert.deepEqual(await card.locator("input").evaluateAll(fields => fields.map(input => input.value)), ["", "", ""]);
  assert.deepEqual(errors, []);
  console.log("API card states, IP copy, masking, cancel, validation, failed/successful bind and unbind, retry and responsive layout passed");
}

(async () => {
  const browser = process.env.BROWSER === "webkit"
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH, headless: true })
    : await chromium.launch({ channel: "chrome", headless: true });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
