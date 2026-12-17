// Browser regression for the chart overlay. All accounts, candles and sockets are fixtures.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const background = locator => locator.evaluate(el => getComputedStyle(el).backgroundColor);

async function checkRowHover(row, main, actions) {
  await row.page().mouse.move(0, 0);
  const idle = await background(row);
  await main.hover();
  const hover = await background(row);
  assert.notEqual(hover, idle, "hover paints the whole row");
  assert.equal(await background(main), "rgba(0, 0, 0, 0)", "text has no separate hover panel");
  for (const action of actions) {
    await action.hover();
    assert.equal(await background(row), hover, "row stays highlighted over its controls");
  }
}

async function checkSignalConfiguration(page, theme) {
  const signalNav = page.getByRole("navigation", { name: "主导航" }).getByRole("button", { name: "信号", exact: true });
  await signalNav.click();
  assert.equal(await signalNav.textContent(), "信号");
  const list = page.getByRole("group", { name: "选择信号类型" });
  await list.waitFor();
  const rules = list.getByRole("button");
  assert.equal(await rules.count(), 4, "one full-width button per rule");
  assert.equal(await list.locator(".signal-layer-toggle").count(), 0);
  const next = list.locator('[aria-pressed="false"]').first();
  const box = await next.boundingBox();
  assert.equal(box.width, (await list.boundingBox()).width);
  const idle = await background(next);
  await next.hover({ position: { x: 4, y: box.height / 2 } });
  const hover = await background(next);
  assert.notEqual(hover, idle);
  await next.hover({ position: { x: box.width - 4, y: box.height / 2 } });
  assert.equal(await background(next), hover);
  if (process.env.SHOTS) await list.screenshot({ path: process.env.SHOTS + "/configuration-" + theme + ".png" });
  const name = await next.locator("strong").innerText();
  await next.click({ position: { x: 4, y: box.height / 2 } });
  assert.equal(await list.locator('[aria-pressed="true"] strong').innerText(), name);
  assert.equal(await page.locator(".signal-layer-notice").count(), 0);
  await rules.filter({ hasText: "ST6 翻转首触 EMA55" }).click();
  assert.deepEqual(await page.locator(".signal-config-period").allTextContents(), ["3 分钟", "5 分钟"]);
  await rules.filter({ hasText: "日线双触" }).click();
  assert.deepEqual(await page.locator(".signal-config-period").allTextContents(), ["1 日"]);
  await page.getByText("单币验证", { exact: true }).click();
  assert.deepEqual(await page.locator(".signal-verify-intervals button").allTextContents(), ["1D"]);
  await page.getByRole("button", { name: "验证信号", exact: true }).click();
  await page.getByRole("option", { name: "ST6 翻转首触 EMA55" }).click();
  assert.deepEqual(await page.locator(".signal-verify-intervals button").allTextContents(), ["3m", "5m"]);
  assert.equal(await page.locator(".signal-verify-intervals .active").innerText(), "3m");
}

async function checkDrawingPriority(page) {
  const tool = name => page.getByRole("button", { name, exact: true });
  const pane = await page.locator(".kline-container canvas").first().boundingBox();
  const x = Math.round(pane.x + pane.width * .4), y = Math.round(pane.y + pane.height * .6);
  const horizontal = page.locator(".chart-line-tool.horizontal");
  const vertical = page.locator(".chart-line-tool.vertical");
  await tool("横线工具").click();
  await page.mouse.click(x, y);
  await horizontal.waitFor();
  await tool("竖线工具").click();
  await page.mouse.click(x, y);
  assert.equal(await vertical.count(), 1, "a vertical line can start directly on an existing horizontal line");
  assert.equal(await horizontal.count(), 1);

  const fib = page.locator(".fib-tool-drawing");
  await tool("斐波那契回撤").click();
  await page.mouse.click(x - 130, y);
  assert.equal(await tool("斐波那契回撤").getAttribute("aria-pressed"), "true");
  await page.mouse.click(x, y - 110);
  assert.equal(await fib.count(), 1, "both anchors can land on guide lines");
  assert.equal(await tool("斐波那契回撤").getAttribute("aria-pressed"), "false");
  await tool("横线工具").click();
  await page.mouse.click(x - 65, y - 60);
  assert.equal(await horizontal.count(), 2, "a line can start inside a Fibonacci band");
  assert.equal(await page.locator(".chart-line-editor").count(), 1, "only the new drawing is selected");
  await page.keyboard.press("Delete");
  assert.equal(await fib.count(), 1, "deleting the new line preserves the drawing underneath");
  await page.mouse.click(x - 65, y - 60);
  await page.keyboard.press("Delete");
  assert.equal(await fib.count(), 0);
  await page.mouse.click(x, y + 30);
  await page.keyboard.press("Delete");
  assert.equal(await vertical.count(), 0);

  await tool("多头测量").click();
  await page.mouse.click(x, y);
  const handle = await tool("左右调整宽度").boundingBox();
  await tool("空头测量").click();
  await page.mouse.click(handle.x + handle.width / 2, handle.y + handle.height / 2);
  assert.equal(await page.locator(".position-tool-drawing.short.is-selected").count(), 1,
    "a new measurement can start at the previous measurement's edge");
  await page.keyboard.press("Delete");
  assert.equal(await page.locator(".position-tool-drawing.long").count(), 1);
  await page.mouse.click(x + 35, y - 15);
  await page.keyboard.press("Delete");
  assert.equal(await page.locator(".position-tool-drawing").count(), 0);

  await tool("竖线工具").click();
  await page.keyboard.press("Escape");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 30, { steps: 5 });
  await page.mouse.up();
  assert.equal(await vertical.count(), 0);
  assert(Math.abs((await horizontal.boundingBox()).y - (y + 30)) < 2, "Escape restores dragging");
  await page.keyboard.press("Delete");
  assert.equal(await horizontal.count(), 0);
  console.log("All five drawing tools take precedence over earlier drawings and restore editing after placement or Escape");
}

async function checkEntryIndicators(page, commands, theme) {
  const panel = page.locator(".trade-panel");
  const submit = panel.locator(".trade-submit");
  const check = panel.getByRole("button", { name: /开仓信息得分/ });
  const score = check.locator("strong");
  const checklist = page.getByRole("dialog", { name: "开仓信息校验" });
  const next = checklist.getByRole("button", { name: "确定" });
  const sides = checklist.getByRole("group", { name: "评分方向" });
  const choose = name => sides.getByRole("button", { name, exact: true }).click();
  const periods = checklist.getByRole("group", { name: "开单周期" });
  const select = name => periods.getByRole("button", { name, exact: true }).click();
  const chartPeriod = name => page.locator(".timeframe").filter({ hasText: new RegExp("^" + name + "$", "i") }).click();
  const selectedPeriod = periods.locator('[aria-pressed="true"]');
  const table = checklist.getByRole("table", { name: "开仓条件评分" });
  const compareOverview = async index => {
    const top = page.locator(".overview-readings");
    const k = await top.locator("tbody:first-of-type tr").first().locator("td").nth(index).innerText();
    const d = await top.locator("tbody:first-of-type tr").last().locator("td").nth(index).innerText();
    const state = await top.locator(".macd-overview tr").nth(1).locator("td").nth(index).innerText();
    assert.equal(await table.locator("tbody tr").last().locator("small").textContent(), "%K " + k + "　%D " + d);
    assert.equal(await table.locator("tbody tr").nth(1).locator("strong").textContent(), state);
  };
  assert.equal(await page.locator(".analysis-records-overlay").count(), 0);
  assert(await submit.isDisabled(), "a stop is still required");
  await check.click();
  await table.getByText("实时 · 含未收盘 K 线").waitFor({ timeout: 4000 });
  assert.equal(await selectedPeriod.innerText(), "15m");
  assert.equal(await checklist.locator("input").count(), 0);
  assert.doesNotMatch(await checklist.innerText(), /反转|斐波那契|支撑|压力/);
  assert.deepEqual(await table.locator("tfoot td").allTextContents(), ["15"], "one column, flat market");
  assert.equal(await table.locator("tbody tr").count(), 3);
  assert.equal(await table.locator("tbody td").count(), 3);
  assert.equal(await sides.locator('[aria-pressed="true"]').innerText(), "做多");
  assert.equal(await score.innerText(), "15");
  const emaCondition = table.locator("tbody tr").first().locator("strong");
  assert.equal(await emaCondition.innerText(), "未满足条件");
  await select("5m");
  assert.equal(await emaCondition.innerText(), "仅 EMA21 > EMA55");
  assert.deepEqual(await table.locator("tbody td").allTextContents(), ["15", "0", "0"]);
  await choose("做空");
  assert.equal(await emaCondition.innerText(), "仅 EMA21 < EMA144");
  assert.deepEqual(await table.locator("tbody td").allTextContents(), ["15", "15", "30"]);
  assert.equal(await table.locator("tfoot td").innerText(), "60");
  assert.equal(await page.locator(".timeframe.active").innerText(), "15M", "manual checks leave the chart alone");
  const intervals = ["3m", "5m", "15m", "1h", "4h", "1d"];
  for (const [index, period] of intervals.slice(0, 5).entries()) {
    await select(period);
    await compareOverview(index);
  }
  for (const [index, period] of intervals.entries()) {
    await chartPeriod(period);
    assert.equal(await selectedPeriod.innerText(), period, "open entry check follows chart " + period);
    assert.equal(await checklist.getAttribute("data-direction"), "short");
    await table.getByText("实时 · 含未收盘 K 线").waitFor({ timeout: 4000 });
    if (period === "1d") await page.waitForFunction(() => /[0-9]/.test(
      document.querySelector(".overview-readings tbody tr td:last-child")?.textContent ?? ""), undefined, { timeout: 4000 });
    await compareOverview(index);
    const points = await table.locator("tfoot td").innerText();
    assert.equal(await score.innerText(), points);
    assert.equal(points, period === "5m" ? "60" : "15", "recompute using the selected period");
  }
  assert.deepEqual(await periods.getByRole("button").allTextContents(), intervals);
  assert.equal(commands.length, 0);
  await chartPeriod("15m");
  await select("1d");
  await table.getByText("实时 · 含未收盘 K 线").waitFor({ timeout: 4000 });
  assert.equal(await selectedPeriod.innerText(), "1d");
  assert.equal(await page.locator(".timeframe.active").innerText(), "15M");
  await checklist.getByRole("button", { name: "取消" }).click();
  assert.match(await check.innerText(), /做多 · 15m/);
  await panel.getByPlaceholder("输入止损价").fill("95");
  const placeOrder = async action => {
    const count = commands.length;
    const limit = action === "limit-create";
    await panel.getByRole("button", { name: limit ? "限价挂单" : "市价开仓" }).click();
    if (limit) await panel.getByPlaceholder("输入挂单价格").fill("99");
    await submit.click();
    await checklist.waitFor({ timeout: 3000 });
    assert(await next.isEnabled());
    assert.equal(await checklist.getAttribute("data-direction"), "long");
    await chartPeriod(limit ? "4h" : "5m");
    assert.equal(await selectedPeriod.innerText(), limit ? "4h" : "5m");
    if (process.env.SHOTS && !limit) await checklist.screenshot({ path: process.env.SHOTS + "/checklist.png" });
    await next.click();
    const dialog = page.getByRole("dialog").filter({ hasText: limit ? "确认挂单" : "确认开仓" });
    await dialog.waitFor({ timeout: 3000 });
    assert.equal(commands.length, count, "no command before final confirmation");
    assert((await dialog.innerText()).includes("校验周期 " + (limit ? "4h" : "5m")));
    assert((await check.innerText()).includes(limit ? "4h" : "5m"));
    await dialog.getByRole("button", { name: "确认", exact: true }).click();
    await dialog.waitFor({ state: "detached", timeout: 3000 });
    assert.equal(commands.length, count + 1);
    assert.equal(commands[count].action, action);
    assert(!("period" in commands[count].payload) && !("score" in commands[count].payload)
      && !("direction" in commands[count].payload));
    const { symbol, stop_loss_price, strategy_id, limit_price } = commands[count].payload;
    assert.deepEqual([symbol, stop_loss_price, strategy_id, limit_price], ["ETHUSDT", "95", "active", limit ? "99" : undefined]);
    if (!limit) await page.locator(".open-success").getByRole("button", { name: "关闭" }).click();
    await chartPeriod("15m");
  };

  await placeOrder("open");
  await placeOrder("limit-create");
  assert.match(await check.innerText(), /做多 · 15m/);
  await panel.getByPlaceholder("输入止损价").fill("220");
  await check.click();
  assert.equal(await checklist.getAttribute("data-direction"), "short");
  await select("5m");
  if (process.env.SHOTS) await checklist.screenshot({ path: process.env.SHOTS + "/check-short.png" });
  await next.click();
  assert.equal(await score.innerText(), "60");
  assert.match(await check.innerText(), /做空 · 5m/);
  assert(await check.evaluate(el => el.scrollWidth <= el.clientWidth));
  if (process.env.SHOTS) await check.screenshot({ path: process.env.SHOTS + "/outer.png" });
  await check.locator("svg").click();
  assert.equal(await table.locator("tfoot td").innerText(), "60");
  await chartPeriod("4h");
  assert.equal(await selectedPeriod.innerText(), "4h");
  await checklist.getByRole("button", { name: "取消" }).click();
  assert.match(await check.innerText(), /做空 · 5m/, "cancel discards the synced draft");
  await chartPeriod("1d");
  assert.match(await check.innerText(), /做空 · 5m/, "closed checks retain the confirmed period");
  await check.click();
  assert.equal(await selectedPeriod.innerText(), "5m");
  await chartPeriod("3m");
  await chartPeriod("1d");
  await chartPeriod("15m");
  await next.click();
  assert.match(await check.innerText(), /做空 · 15m/, "the final chart period wins after quick changes");
  assert.equal(await score.innerText(), "15");
  await page.evaluate(() => {
    const s = window.testSockets.find(s => s.subscription?.channel === "market.ticker.batch");
    s.onmessage({ data: JSON.stringify({ type: "event", channel: "market.ticker.batch", data: {
      eventTime: Date.now(), items: [{ symbol: "ETHUSDT", lastPrice: 201, priceChangePercent24h: 1 }] } }) });
  });
  await score.filter({ hasText: "30" }).waitFor({ timeout: 3000 });
  await check.click();
  await compareOverview(2);
  assert.equal(await table.locator("tfoot td").innerText(), await score.innerText());
  await choose("做多");
  assert.equal(await emaCondition.innerText(), "EMA21 > EMA55 且 EMA21 > EMA144");
  assert.equal(await table.locator("tbody td").first().innerText(), "40");
  assert.match(await checklist.innerText(), /当前止损价对应开空/);
  if (process.env.SHOTS) await checklist.screenshot({ path: process.env.SHOTS + "/check-both.png" });
  await select("3m");
  await checklist.getByRole("button", { name: "关闭" }).click();
  assert.match(await check.innerText(), /做空 · 15m/);
  assert.equal(await score.innerText(), "30");
  await check.click();
  await choose("做多");
  await next.click();
  assert.match(await check.innerText(), /做多 · 15m/);
  await submit.click();
  const confirm = page.getByRole("dialog").filter({ hasText: "确认挂单" });
  assert.match(await confirm.innerText(), /评分选择了做多，当前止损价对应开空/);
  await confirm.getByRole("button", { name: "取消" }).click();
  await check.click();
  await choose("做空");
  await next.click();
  assert.equal(commands.length, 2, "cancel does not submit an order");
  await panel.getByRole("button", { name: "交易设置" }).click();
  const settings = panel.getByRole("dialog", { name: "交易设置" });
  await settings.getByRole("checkbox", { name: "市价开仓用 Maker" }).check();
  await settings.getByRole("button", { name: "完成" }).click();
  await panel.getByRole("button", { name: "市价开仓" }).click();
  await submit.click();
  const maker = page.getByRole("dialog").filter({ hasText: "确认开仓" });
  assert.match(await maker.innerText(), /开空，校验周期 15m/);
  assert.equal(commands.length, 2);
  await maker.getByRole("button", { name: "确认", exact: true }).click();
  const waiting = page.getByRole("dialog", { name: "Maker 委托等待成交" });
  await waiting.getByRole("button", { name: "关闭" }).click({ timeout: 3000 });
  assert.equal(commands[2].payload.execution_mode, "maker");
  assert.match(await check.innerText(), /做空 · 15m/);
  console.log("Six chart periods sync open entry scores, manual selection, live parity, simulated market, limit, Maker and cancel passed");
}

async function checkCurrentColumn(panel, interval) {
  const table = panel.getByRole("table", { name: "多周期 StochRSI 和 MACD" });
  const active = table.locator("th[aria-current=true]");
  assert.equal(await active.innerText(), interval);
  assert.equal(await table.locator("thead th").count(), interval === "1d" ? 7 : 6);
  const fills = panel.locator(".overview-current");
  assert.equal(await fills.count(), 1);
  const cells = await active.evaluate(th => [...th.closest("table").rows]
    .map(row => row.cells[th.cellIndex]).filter(Boolean).map(cell => cell.getBoundingClientRect()));
  assert.equal(cells.length, 6);
  const inset = await panel.evaluate(el => el.closest(".kline-studies").clientWidth <= 530 ? 2 : 4);
  const headings = await panel.locator(".stoch-heading, .macd-heading").evaluateAll(nodes =>
    nodes.map(n => n.getBoundingClientRect()));
  assert.equal(headings.length, 2);
  assert(headings.every(box => box.right <= cells[0].left), "both titles and descriptions precede the period columns");
  const fill = fills.first();
  const style = await fill.evaluate(el => {
    const css = getComputedStyle(el);
    return [css.borderWidth, css.boxShadow, css.pointerEvents, parseFloat(css.borderRadius), css.backgroundColor];
  });
  assert.deepEqual(style.slice(0, 3), ["0px", "none", "none"]);
  assert(style[3] === 6 && style[4] !== "rgba(0, 0, 0, 0)");
  const box = await fill.boundingBox();
  assert(cells.every(cell => Math.abs(cell.x + cell.width / 2 - box.x - box.width / 2) <= 1 &&
    Math.abs(cell.width - box.width - 2 * inset) < 1), "current period centered on " + interval + JSON.stringify({cell: cells[0], box, inset}));
  assert.equal(box.y, cells[0].top);
  assert.equal(box.y + box.height, cells.at(-1).bottom);
}

async function checkManualProfit(page, commands, theme) {
  const open = page.getByRole("button", { name: "打开交易抽屉" });
  if (await open.count()) await open.click();
  const row = page.locator(".positions-dock-row").first();
  const set = row.locator(".pd-tp-set");
  await row.getByText("自动止盈中").waitFor({ timeout: 4000 });
  assert.equal(await set.innerText(), "手动止盈");
  await set.click();
  const dialog = page.getByRole("dialog", { name: "设置止盈" });
  const submit = dialog.getByRole("button", { name: "确认切换" });
  assert.match(await dialog.innerText(), /原止损保持不变/);
  assert(await submit.isDisabled());
  await dialog.locator("input").fill("210");
  await dialog.getByRole("button", { name: "只做 Maker" }).click();
  if (process.env.SHOTS) await dialog.screenshot({ path: process.env.SHOTS + "/manual-tp.png" });
  assert.deepEqual(commands, []);
  await submit.click();
  await dialog.getByText("模拟拒单").waitFor({ timeout: 3000 });
  assert.equal(await row.getByText("自动止盈中").count(), 1);
  await submit.click();
  await dialog.waitFor({ state: "detached", timeout: 3000 });
  await row.getByText(/210\.0000/).waitFor({timeout: 4000});
  assert.match(await row.innerText(), /90\.0000/);
  assert.equal(await row.getByText("自动止盈中").count(), 0);
  if (theme === "light") {
    await row.getByText("撤单待核对").click();
    await page.getByText(/部分原策略止盈单尚未确认撤销/).waitFor();
    await page.locator(".pg-confirm footer").getByText("关闭").click();
  } else {
    assert.equal(await row.getByText("策略已停").count(), 1);
  }
  assert.deepEqual(commands, Array(2).fill({ action: "take-profit",
    payload: { position_id: 1, take_profit_price: "210", order_type: "limit" } }));
  await set.click();
  assert.equal(await dialog.getByText("确认切换").count(), 0);
  assert.equal(await dialog.getByText("取消止盈").count(), 1);
  console.log(theme, "manual take profit confirms strategy replacement, preserves stop and handles failures");
}

async function checkPositionEntries(page, positions, theme) {
  const check = async (period) => {
    const nodes = page.locator(".chart-trade-layer [data-position-entry]");
    await page.waitForFunction(() => document.querySelectorAll("[data-position-entry]").length === 2);
    for (const [i, letter] of ["B", "S"].entries()) {
      const node = nodes.filter({ hasText: letter });
      const box = await node.boundingBox();
      assert.equal(box.width, 16);
      assert.equal(box.height, 16);
      assert.equal(await background(node), i ? "rgb(246, 60, 85)" : "rgb(0, 168, 143)");
      assert(await node.evaluate(el => getComputedStyle(el).pointerEvents === "none"));
      // A crosshair through the badge must read the actual opening candle.
      const timestamp = Date.parse(positions[i].opened_at);
      const label = await page.evaluate(ms => {
        const d = new Date(ms);
        return [d.getHours(), d.getMinutes()].map(n => String(n).padStart(2, "0")).join(":");
      }, Math.floor(timestamp / period) * period);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.locator(".kline-crosshair-time").filter({ hasText: label }).waitFor({ timeout: 3000 });
    }
    await page.mouse.move(0, 0);
  };
  await check(900000);
  if (process.env.SHOTS) await page.locator(".kline-stage").screenshot({ path: process.env.SHOTS + "/entries-" + theme + ".png" });
  const buy = page.locator('[data-position-entry="B"]');
  const beforeZoom = await buy.boundingBox();
  await page.mouse.move(beforeZoom.x + 145, beforeZoom.y);
  await page.mouse.wheel(0, -120);
  await page.waitForFunction(oldX => document.querySelector('[data-position-entry="B"]')?.getBoundingClientRect().x < oldX - 3, beforeZoom.x, { timeout: 4000 });
  await check(900000);
  const beforeSwitch = await buy.boundingBox();
  await page.locator(".timeframe").filter({ hasText: /^5m$/i }).click();
  await page.locator(".timeframe.active").filter({ hasText: /^5m$/i }).waitFor();
  await page.waitForFunction(oldX => document.querySelector('[data-position-entry="B"]')?.getBoundingClientRect().x < oldX - 40, beforeSwitch.x, { timeout: 5000 });
  await check(300000);
  await page.locator(".market-row").filter({ hasText: "ETH" }).first().click();
  await page.locator(".market-row.selected").filter({ hasText: "ETH" }).waitFor();
  await page.locator("[data-position-entry]").waitFor({ state: "detached" });
  await page.locator(".market-row").filter({ hasText: "BTC" }).first().click();
  await page.locator('[data-position-entry="B"]').waitFor();
  positions[0].exchange_size = "0";
  positions.splice(1);
  await page.waitForFunction(() => !document.querySelector("[data-position-entry]"), null, { timeout: 8000 });
  console.log("B/S direction, crosshair alignment, zoom, interval remapping, symbol isolation and position removal passed");
}

async function run(browser) {
  const base = new URL(process.argv[2] || "http://127.0.0.1:5173/");
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  const longDay = process.env.THEME === "light";
  const user = { id: "1", email: "chart@example.invalid", displayName: "chart" };
  const symbols = ["BTCUSDT", "ETHUSDT"];
  const errors = [];
  const commands = [];
  const markerTime = Math.floor(Date.now() / 900000) * 900000;
  const positions = process.env.ENTRY_MARKERS ? [19, 8].map((bars, side) => ({
    id: side + 1, symbol: "BTCUSDT", side, size: "2", exchange_size: "2", current_price: 190,
    open_price: side ? 184 : 190, position_amount: 380, leverage: 5, margin: 76, pnl: 0, pnl_ratio: 0,
    opened_at: new Date(markerTime - bars * 900000 + 419000).toISOString(),
  })) : [];
  if (process.env.MANUAL_TP) positions.push({
    id: 1, symbol: "BTCUSDT", side: 0, size: "1", exchange_size: "1", current_price: 190,
    open_price: 190, position_amount: 190, margin: 38, pnl: 0, pnl_ratio: 0, leverage: 5,
    strategy_status: 1, strategy_name: "模拟策略", market_stop_price: "90",
  });
  let manyZones = false, flipFixture = !!process.env.EQUITIES;
  let delayPool = false;
  const equityRequests = [];
  let version = 1, settings = { selectedSymbol: symbols[0], theme: process.env.THEME || "dark" };
  if (process.env.EQUITIES) settings.activeNav = "美股";
  else settings.activeNav = "引擎"; // Retired navigation preference falls back to the digital market.
  const notes = process.env.CHART_NOTES ? await require("./chartNote.browser.cjs").setup(page, settings) : null;
  const alerts = process.env.SIGNAL_ALERTS ? await require("./chartAlerts.browser.cjs").setup(page, settings, !!process.env.EQUITIES) : null;
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(user => {
    localStorage.setItem("trade-web.saved-account.1", JSON.stringify(user));
    sessionStorage.setItem("trade-web.tab-account", user.id);
    window.triangles = [];
    const ctx = CanvasRenderingContext2D.prototype;
    const { beginPath, moveTo, lineTo, fill, fillRect, fillText, stroke } = ctx;
    window.zoneTags = [];
    ctx.fillText = function (label, ...args) {
      if (/^\d+[mhdw] (支撑|压力) [0-9]/.test(label)) window.zoneTags.push(label);
      return fillText.call(this, label, ...args);
    };
    window.bands = [];
    ctx.fillRect = function (x, y, w, h) {
      if (/^rgba.*0\.(11|22)\)$/.test(this.fillStyle) && h > 0 && w > 0) {
        this.pendingBand = { x, y, w, h, color: this.fillStyle };
        window.bands.push(this.pendingBand);
      }
      return fillRect.call(this, x, y, w, h);
    };
    ctx.stroke = function (...args) {
      if (this.pendingBand) {
        Object.assign(this.pendingBand, { path: this.points, dash: this.getLineDash(), lineWidth: this.lineWidth });
        this.pendingBand = null;
      }
      return stroke.apply(this, args);
    };
    ctx.beginPath = function () { this.points = []; return beginPath.call(this); };
    ctx.moveTo = function (x, y) { this.points?.push([x, y]); return moveTo.call(this, x, y); };
    ctx.lineTo = function (x, y) { this.points?.push([x, y]); return lineTo.call(this, x, y); };
    ctx.fill = function (...args) {
      if (this.points?.length === 3 && ["#a855f7", "#385bc6", "#e47b19", "#089db5"].includes(this.fillStyle)) {
        const { x, y } = this.canvas.getBoundingClientRect();
        window.triangles.push({ color: this.fillStyle, x: x + this.points[0][0], y: y + (this.points[0][1] + this.points[1][1]) / 2 });
      }
      return fill.apply(this, args);
    };
    window.testSockets = [];
    window.WebSocket = class {
      static OPEN = 1; static CLOSED = 3; readyState = 0;
      constructor() {
        window.testSockets.push(this);
        setTimeout(() => {
          if (this.readyState === 0) { this.readyState = 1; this.onopen?.(); }
        }, 10);
      }
      send(text) {
        const msg = JSON.parse(text);
        if (msg.type === "subscribe") this.subscription = msg.subscriptions[0];
      }
      close() { this.readyState = 3; }
    };
  }, user);
  await page.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base.origin) return route.abort();
    const path = url.pathname.replace(/^\/integrated\//, "/");
    if (!/^\/(api|v1)\//.test(path)) return req.method() === "GET" ? route.continue() : route.abort();
    if (process.env.EQUITIES) equityRequests.push({ path, symbol: url.searchParams.get("symbol"), interval: url.searchParams.get("interval") });
    const reply = data => route.fulfill({ json: { code: 200, data } });
    if (path === "/api/web/auth/1/refresh") return reply({ user, accessToken: "fixture" });
    if (path === "/api/web/settings") {
      if (req.method() === "PATCH") { Object.assign(settings, req.postDataJSON().patch); version++; }
      return reply({ settings, version, updatedAt: null });
    }
    if (path === "/api/market/symbols") return reply({ symbols });
    if (path === "/api/market/watchlist/defaults") return reply({ symbols, availableSymbols: symbols });
    if (path === "/api/market/tickers") return reply({ tickers: [
      { symbol: "BTCUSDT", lastPrice: 100, lowPrice: 90, highPrice: 110, quoteVolume24h: 2150000, priceChangePercent24h: 1.25 },
      { symbol: "ETHUSDT", lastPrice: 100, quoteVolume24h: 1200, priceChangePercent24h: 0 },
    ] });
    if (path === "/v1/position/list") return reply(positions);
    if (path === "/v1/strategy/list") return reply([{ id: "active", is_active: true, name: "模拟策略", levels: [] }]);
    if (path === "/api/commands" && req.method() === "POST") {
      commands.push(req.postDataJSON());
      return reply({ id: "mock-" + commands.length });
    }
    if (path.startsWith("/api/commands/mock-")) {
      if (process.env.MANUAL_TP && commands.at(-1).action === "take-profit") {
        if (commands.length === 1) return reply({ status: "FAILED", result: { message: "模拟拒单" } });
        Object.assign(positions[0], { strategy_status: 2, strategy_cleanup_pending: settings.theme === "light", manual_take_profit_price: "210", manual_take_profit_order_type: "limit" });
        return reply({ status: "SUCCEEDED", result: { message: "止盈已设置，自动止盈策略已取消，原止损保持不变" } });
      }
      if (commands.at(-1).action === "open" && commands.at(-1).payload.execution_mode === "maker") {
        return reply({ status: "SUCCEEDED", result: { data: { state: "PENDING_MAKER", client_request_id: "demo",
          maker_price: "202", market_price: "201", size: "2", filled_size: "0" } } });
      }
      const data = commands.at(-1).action === "open" ? { position_id: 1 } : {};
      return reply({ status: "SUCCEEDED", result: { data } });
    }
    if (url.searchParams.get("source") === "external") errors.push("unexpected external signal request");
    if (path === "/v1/signal/list") {
      // No monitored records: chart detections must still reach the list.
      const interval = url.searchParams.get("interval");
      return reply({ interval, items: alerts?.items(interval) ?? [] });
    }
    if (path === "/api/equity-perps/quotes") {
      const symbols = ["TSLA", "NVDA", "AAPL", "MSTR", "JPM", "MSFT", "AMZN", "GOOGL", "META", "COIN", "AMD", "PLTR", "TSM", "AVGO",
        ...Array.from({ length: 87 }, (_, i) => "TEST" + (i + 15))];
      if (delayPool) return new Promise(resolve => setTimeout(resolve, 280)).then(() => sendQuotes());
      return sendQuotes();
      function sendQuotes() {
        const extra = ["STXX", "WDC", "SQQQ"];
        const names = { TSLA: "特斯拉", NVDA: "英伟达", STXX: "希捷科技", WDC: "西部数据", SQQQ: "ProShares 纳指 100 ETF" };
        return reply({ items: [...symbols, ...extra].map((s, index) => ({
          symbol: s + "USDT", rank: extra.includes(s) ? null : index + 1, lastPrice: 186.5 + index * 3,
          highPrice: 202 + index * 3, lowPrice: 180 + index * 3, quoteVolume24h: 182500000 / (index + 1),
          priceChangePercent24h: (index % 3 - 1) * 2.15 + index * 0.11,
          profile: s === "SQQQ"
            ? { name: names[s], kind: "etf", category: "3 倍反向 ETF", description: "目标是获得纳斯达克 100 指数单日涨跌幅的反向 3 倍。每日重置，跨日回报可能偏离该倍数。" }
            : { name: names[s] || s, kind: "company", category: s === "TSLA" ? "新能源汽车" : "科技",
                description: s === "TSLA" ? "设计、制造和销售电动汽车，提供充电和辅助驾驶服务，同时生产家用及电网级储能系统。" : "测试简介 " + s },
        })) });
      }
    }
    if (path === "/api/market/klines" || path === "/api/equity-perps/klines") {
      const tf = url.searchParams.get("interval");
      const step = ({ "1m": 60, "3m": 180, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400, "1w": 604800 })[tf];
      const offset = tf === "1w" ? 4 * 86400 : 0;
      const last = Math.floor(((alerts?.now ?? Date.now()) / 1000 - offset) / step) * step + offset;
      const flat = url.searchParams.get("symbol") === "ETHUSDT" || step === 3600;
      if (url.searchParams.has("beforeOpenTime")) return reply({ items: [] });
      return reply({ items: Array.from({ length: 300 }, (_, i) => {
        if (alerts) return alerts.candle(tf, i, (last - (299 - i) * step) * 1000) ?? { openTime: (last - (299 - i) * step) * 1000, openPrice: i === 299 ? 195 : 200,
          closePrice: 200, highPrice: 201, lowPrice: i === 299 ? 194 : 199, volume: 10 };
        if (manyZones) {
          const test = (i - 190) / 12;
          const d = [16, 16, 12, 12, 8, 8, 4, 4][test];
          const delta = d ? d + (["5m", "1h", "1d"].includes(tf) ? .5 : 0) : 1;
          return { openTime: (last - (299 - i) * step) * 1000, openPrice: 200, closePrice: 200 + Math.sin(i) * .5,
            lowPrice: 200 - delta, highPrice: 200 + delta, volume: 12 };
        }
        if (step === 300 && flipFixture) {
          const close = i < (longDay ? 286 : 293) ? 100 : longDay && i >= 293 ? 130 : 70;
          const touch = i >= 295;
          return { openTime: (last - (299 - i) * step) * 1000, openPrice: close, closePrice: close,
            lowPrice: touch && longDay ? 90 : close - 1, highPrice: touch && !longDay ? 100 : close + 1, volume: 10 };
        }
        if (step === 300) {
          // Three distinct tests on each side, preceded by a flat history.
          const wave = j => 200 + 6 * Math.sin(Math.max(0, j - 223) * Math.PI / 12);
          const open = wave(i - 1), close = wave(i);
          return { openTime: (last - (299 - i) * step) * 1000, openPrice: open, closePrice: close,
            lowPrice: Math.min(open, close) - .8, highPrice: Math.max(open, close) + .8, volume: 10 };
        }
        // A bearish body crossing both averages on the second rebound candle also meets the purple rule.
        const close = flat || i <= 260 ? 200 : i <= 295 ? 200 - (i - 260) * .5 : 182.5 + i - 295;
        const open = !flat && i === 297 ? 204 : close - .1;
        if (tf === "1d" && longDay) {
          return { openTime: (last - (299 - i) * step) * 1000, openPrice: 400 - open, highPrice: 401 - Math.min(open, close),
            lowPrice: 399 - Math.max(open, close), closePrice: 400 - close, volume: 10 };
        }
        return { openTime: (last - (299 - i) * step) * 1000, openPrice: open, highPrice: Math.max(open, close) + 1,
          lowPrice: close - 1, closePrice: close, volume: 10 };
      }) });
    }
    return reply(path.endsWith("/list") ? [] : {});
  });
  await page.goto(base.href);
  if (notes || alerts) {
    if (notes) await notes();
    if (alerts) await alerts.run();
    assert.deepEqual(errors, []);
    assert.deepEqual(commands, []);
    return;
  }
  assert.equal(await page.locator(".main-nav .nav-item").filter({ hasText: "信号" }).textContent(), "信号");
  if (process.env.EQUITIES) {
    page.setDefaultTimeout(7000);
    await page.locator(".equity-insight").waitFor();
    await page.locator(".stoch-overview .macd-overview").waitFor();
    const left = page.locator(".equity-workspace .market-rail");
    const mode = left.locator(".market-rail-switch");
    assert.deepEqual(await mode.locator("button").allTextContents(), ["行情", "信号"]);
    assert.equal(await page.locator(".nav-item").first().innerText(), "数字");
    assert.equal(await left.locator(".market-row").count(), 20);
    assert.equal(await left.getByText("全部", {exact:true}).count(), 0);
    assert.ok(await page.locator(".equity-preview .trade-submit").isDisabled());
    assert.equal(await page.locator(".positions-dock, .chart-trade-toggle").count(), 0);
    await page.waitForFunction(() => window.testSockets.some(s => s.subscription?.channel === "equity.kline"
      && s.subscription.filters.symbols[0] === "TSLAUSDT"));
    assert.equal(await page.evaluate(() => window.testSockets.some(s => s.subscription?.channel.startsWith("market."))), false);
    await page.evaluate(() => {
      const s = window.testSockets.find(s => s.subscription?.channel === "equity.ticker.batch");
      s.onmessage({ data: JSON.stringify({ type: "event", channel: "equity.ticker.batch", data: {
        eventTime: Date.now(), items: [{ symbol: "TSLAUSDT", lastPrice: 186.72, priceChangePercent24h: -2.11,
          highPrice: 202, lowPrice: 180, quoteVolume24h: 182500000 }] } }) });
    });
    await page.locator(".kline-price").filter({ hasText: "186.72" }).waitFor();
    assert.equal(await page.locator(".contract-quote .contract-price strong").innerText(), "186.72");
    assert.equal(await page.locator(".contract-quote .contract-turnover b").innerText(), "182.5M USDT");
    const profile = page.getByRole("region", { name: "标的简介" });
    assert.equal(await profile.locator("h3").innerText(), "特斯拉");
    assert.ok((await profile.boundingBox()).y > (await page.locator(".equity-preview").boundingBox()).y);
    const history = equityRequests.filter(r => r.path === "/api/equity-perps/klines");
    assert.deepEqual(history.map(r => r.interval).sort(), ["15m", "1d", "1h", "3m", "4h", "5m"]);
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/equities.png" });
    await mode.getByText("信号").click();
    const events = left.locator(".signal-market-item");
    const daily = events.filter({ hasText: "日线双触" }).first();
    const flip = events.filter({ hasText: "ST6 首触" }).filter({ hasText: "5m" }).first();
    await daily.waitFor();
    await flip.waitFor();
    assert.equal(await left.locator(".signal-layer-toggle").count(), 4);
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/equity-signals.png" });
    await left.locator(".signal-market-watch").first().click();
    await left.getByText("仅看星标").click();
    assert.equal(await events.count(), 1);
    await left.getByText("仅看星标").click();
    await daily.click();
    await page.waitForFunction(() => window.triangles.some(t => t.color === "#e47b19"));
    await flip.click();
    await page.waitForFunction(() => window.triangles.some(t => t.color === "#089db5"));
    for (const color of ["#385bc6", "#a855f7"]) assert.ok(await page.evaluate(c => window.triangles.some(t => t.color === c), color));
    await left.locator(".signal-layer-toggle").last().click();
    await page.getByText("信号已从 K 线移除").waitFor();
    await left.locator(".signal-layer-toggle").last().click();
    await left.getByRole("button", { name: "信号规则说明", exact: true }).click();
    await page.getByRole("button", { name: "关闭规则说明" }).click();
    await mode.getByText("行情").click();
    await left.getByText("添加自选").click();
    const dialog = page.locator(".market-watchlist-dialog");
    assert.equal(await dialog.locator(".watchlist-result").count(), 33);
    assert.equal(await dialog.locator(".watchlist-result").filter({hasText:"市值 #"}).count(), 30);
    assert.equal(await dialog.locator(".is-added").count(), 20);
    await page.getByLabel("搜索美股永续合约").fill("test28");
    assert.equal(await dialog.locator(".watchlist-result").count(), 1);
    const savedList = page.waitForResponse(response => {
      const req = response.request();
      if (!req.url().endsWith("/api/web/settings") || req.method() !== "PATCH") return false;
      const list = req.postDataJSON().patch.equityWatchlist;
      return list?.includes("TEST28USDT") && !list.includes("AAPLUSDT");
    });
    await dialog.getByLabel("加自选 TEST28USDT").click();
    await page.getByLabel("搜索美股永续合约").fill("aapl");
    await dialog.getByLabel("取消自选 AAPLUSDT").click();
    await page.getByLabel("搜索美股永续合约").fill("nvda");
    await dialog.getByLabel("查看 NVDAUSDT K 线").click();
    await savedList;
    await page.locator(".kline-symbol").filter({ hasText: "NVDA" }).waitFor();
    assert.equal(await left.locator(".market-row").count(), 20);
    await left.getByText("TEST28").waitFor();
    assert.equal(await left.getByText("AAPL").count(), 0);
    await mode.getByText("信号").click();
    await events.first().waitFor();
    assert.equal(await events.filter({ hasText: "TSLA" }).count(), 0);
    assert.ok(await events.filter({ hasText: "NVDA" }).count() > 0);
    await mode.getByText("行情").click();
    await page.waitForFunction(() => window.testSockets.some(s => s.subscription?.channel === "equity.kline"
      && s.subscription.filters.symbols[0] === "NVDAUSDT"));
    await page.getByLabel("收起合约速览").click();
    await page.getByLabel("显示合约速览").click();
    await page.setViewportSize({ width: 1200, height: 780 });
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/equity-narrow.png" });
    assert.ok(equityRequests.filter(r => r.path === "/api/equity-perps/klines").every(r => ["TSLAUSDT", "NVDAUSDT"].includes(r.symbol)));
    assert.deepEqual(equityRequests.filter(r => !r.path.startsWith("/api/equity-perps/") && !r.path.startsWith("/api/web/")), []);
    delayPool = true;
    for (const width of [960, 1120, 1190, 1440]) {
      await page.setViewportSize({width, height: 820});
      await page.locator(".nav-item").filter({ hasText: "数字" }).click();
      await page.locator(".kline-symbol").filter({ hasText: "BTC" }).waitFor();
      await page.locator(".trade-card").waitFor();
      await page.evaluate(() => {
        const bounds = () => [...document.querySelectorAll(".nav-item")].flatMap(node => {
          const box = node.getBoundingClientRect();
          return [box.x, box.y, box.width, box.height];
        });
        const quoteBounds = () => {
          const card = document.querySelector(".contract-quote");
          if (!card) return [];
          return [card, ...card.children].flatMap(node => {
            const {x, y, width, height} = node.getBoundingClientRect();
            return [x, y, width, height];
          }).concat(parseFloat(getComputedStyle(card.querySelector("h2")).fontSize));
        };
        const initial = bounds(), initialQuote = quoteBounds();
        const result = window.navMovement = {max: 0, quoteShift: 0, frames: 0, pending: 0};
        const sample = () => {
          const current = bounds(), quote = quoteBounds();
          if (!quote.length || quote.length !== initialQuote.length) result.quoteShift = Infinity;
          else result.quoteShift = Math.max(result.quoteShift, ...quote.map((n, i) => Math.abs(n - initialQuote[i])));
          result.frames++;
          if (document.querySelector(".equity-workspace .equity-empty")) result.pending++;
          result.max = Math.max(result.max, ...current.map((n, i) => Math.abs(n - initial[i])));
          const chart = document.querySelector(".chart-workspace");
          if (chart) result.max = Math.max(result.max, Math.abs(chart.getBoundingClientRect().left - initial[0]));
          result.id = requestAnimationFrame(sample);
        };
        sample();
      });
      await page.locator(".nav-item").filter({ hasText: "美股" }).click();
      await page.locator(".kline-symbol").filter({ hasText: "NVDA" }).waitFor();
      const movement = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => {
        cancelAnimationFrame(window.navMovement.id);
        resolve(window.navMovement);
      })));
      assert.ok(movement.pending > 0 && movement.max < 0.5, width + "px nav geometry " + JSON.stringify(movement));
      assert.equal(movement.quoteShift, 0, width + "px shared quote layout while switching markets");
      console.log(width + "px max navigation and quote shift", movement.max, movement.quoteShift, "px across", movement.frames, "frames");
    }
    delayPool = false;
    await page.waitForTimeout(650);
    await page.locator(".timeframe.active").filter({ hasText: "5m" }).waitFor();
    assert.deepEqual(errors, []);
    await left.getByText("TEST28").waitFor();
    assert.equal(settings.equityWatchlist.length, 20);
    assert.ok(!settings.equityWatchlist.includes("AAPLUSDT"));
    assert.equal(settings.equitySignalWatchlist.length, 1);
    assert.equal(settings.signalWatchlist, undefined);
    await page.reload();
    await left.getByText("TEST28").waitFor();
    assert.equal(await left.getByText("AAPL").count(), 0);
    assert.equal(await left.locator(".market-row").count(), 20);
    assert.equal(await profile.locator("h3").innerText(), "英伟达");
    await left.getByText("添加自选").click();
    const query = page.getByLabel("搜索美股永续合约");
    for (const term of ["希捷", "STX/USDT"]) {
      await query.fill(term);
      assert.equal(await dialog.locator(".watchlist-result").count(), 1);
      assert.equal(await dialog.getByLabel("加自选 STXXUSDT").count(), 1);
    }
    await query.fill("反向");
    assert.equal(await dialog.locator(".watchlist-result").count(), 1);
    assert.ok(!(await dialog.locator(".watchlist-result").innerText()).includes("市值"));
    await dialog.getByLabel("加自选 SQQQUSDT").click();
    await dialog.getByLabel("查看 SQQQUSDT K 线").click();
    await profile.locator("h3").filter({ hasText: "ProShares" }).waitFor();
    assert.match(await profile.innerText(), /3 倍反向 ETF/);
    assert.match(await profile.innerText(), /每日重置/);
    await page.locator(".kline-symbol").filter({ hasText: "SQQQ" }).waitFor();
    assert.equal(await left.locator(".market-row").count(), 21);
    assert.ok(await page.locator(".equity-preview .trade-submit").isDisabled());
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/etf-profile.png" });
    settings.activeNav = "美股";
    settings.equityWatchlist = [];
    await page.reload();
    await left.getByText("暂无自选").waitFor();
    await left.getByText("添加自选").click();
    assert.equal(await dialog.locator(".is-added").count(), 0);
    assert.deepEqual(errors, []);
    console.log("Top 30 + extra issuers and ETF, profiles, 20 defaults, explicit empty list, signal/watchlist isolation passed");
    console.log("Equity-only REST and sockets, quote, four signals, rule dialog, period navigation, favorites and isolated trading passed");
    return;
  }
  const panel = page.locator(".stoch-overview");
  const toggle = panel.locator(".overview-toggle");
  await panel.locator(".macd-overview").waitFor();
  await page.locator(".market-row.selected").filter({ hasText: "BTC" }).waitFor();
  if (process.env.MANUAL_TP) {
    await checkManualProfit(page, commands, settings.theme);
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.ENTRY_MARKERS) {
    await checkPositionEntries(page, positions, settings.theme);
    assert.deepEqual(errors, []);
    assert.deepEqual(commands, []);
    return;
  }
  const card = page.locator(".digital-insight .contract-quote");
  assert.equal(await page.locator(".nav-item.active").innerText(), "数字");
  assert.equal(await page.locator(".nav-item").filter({ hasText: "引擎" }).count(), 0);
  assert.equal(await page.locator(".digital-insight .pulse-card, .digital-insight .sentiment-card").count(), 0);
  assert.equal(await card.locator("h2").innerText(), "BTC / USDT");
  assert.equal(await card.locator(".positive").innerText(), "+1.25%");
  assert.deepEqual(await card.locator(".contract-stat b").allTextContents(), ["90.000", "110.00", "2.15M USDT"]);
  assert.equal(await card.locator(".contract-range i").evaluate(el => el.style.left), "50%");
  await page.waitForFunction(() => window.testSockets.some(s => s.subscription?.channel === "market.ticker.batch"));
  await page.evaluate(() => {
    const s = window.testSockets.find(s => s.subscription?.channel === "market.ticker.batch");
    s.onmessage({ data: JSON.stringify({ type: "event", channel: "market.ticker.batch", data: {
      eventTime: Date.now(), items: [{ symbol: "BTCUSDT", lastPrice: 100, priceChangePercent24h: -2.34,
        highPrice: 130, lowPrice: 90, quoteVolume24h: 5150000 }] } }) });
  });
  await card.locator(".negative").filter({ hasText: "-2.34%" }).waitFor({timeout: 3500});
  assert.deepEqual(await card.locator(".contract-stat b").allTextContents(), ["90.000", "130.00", "5.15M USDT"]);
  assert.equal(await card.locator(".contract-range i").evaluate(el => el.style.left), "25%");
  assert.ok(await page.locator(".digital-insight .panel-more").evaluate(el =>
    el.getBoundingClientRect().bottom <= el.closest(".insight-panel").getBoundingClientRect().bottom),
    "assistant entry fits below the order controls at desktop height");
  if (process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + "/digital-quote.png"});
  await page.getByRole("button", { name: "合约分析助手", exact: true }).click();
  await page.locator(".assistant-structures").waitFor({timeout: 4000});
  assert.ok(await card.isHidden());
  await page.getByRole("button", { name: "关闭合约分析助手" }).click();
  await page.locator(".digital-insight .trade-card").waitFor();
  assert.ok(await card.isVisible());
  console.log("Digital quote snapshot, ticker update, retired nav fallback, assistant and trade controls passed");
  const rect = await panel.boundingBox();
  const legend = page.getByRole("group", { name: "主图信号" });
  const checkLayout = async () => {
    const width = page.viewportSize().width;
    // The pane controls are detached before the chart finishes resizing its canvases.
    await page.waitForFunction(() => {
      const pane = document.querySelector(".kline-container canvas")?.getBoundingClientRect();
      const stage = document.querySelector(".kline-stage").getBoundingClientRect();
      const overview = document.querySelector(".stoch-overview").getBoundingClientRect();
      if (!pane || (!document.querySelector(".pane-hide-indicator") && pane.height < stage.height - 48)) return false;
      return Math.abs(pane.right - overview.right - 10) < 3;
    }, undefined, { timeout: 3000 });
    const quote = await page.locator(".kline-symbol").boundingBox();
    const labels = legend.locator(".chart-signal-row");
    const interval = (await page.locator(".timeframe.active").innerText()).toLowerCase();
    assert.equal(await labels.count(), ["3m", "5m", "1d"].includes(interval) ? 3 : 2);
    assert(await legend.evaluate(el => el.scrollHeight <= el.clientHeight), "all signal controls fit at " + width);
    const a = await labels.first().boundingBox(), b = await labels.last().boundingBox();
    const pane = await page.locator(".kline-container canvas").first().boundingBox();
    assert(a.x === quote.x && Math.abs(a.x - pane.x - 10) < 2 && Math.abs(a.y - quote.y - quote.height - 5) < 2,
      "signals below the quote at the top left at " + width);
    assert(a.x === b.x && a.y + a.height <= b.y, "signal titles stack vertically at " + width);
    assert(await labels.evaluateAll(rows => rows.every(row => {
      const style = getComputedStyle(row);
      const icon = row.querySelector(".chart-signal-icon");
      return style.borderWidth === "0px" && style.backgroundColor === "rgba(0, 0, 0, 0)" &&
        parseFloat(style.fontSize) < 12 && row.scrollWidth <= row.clientWidth &&
        icon.offsetWidth === icon.offsetHeight && parseFloat(getComputedStyle(icon).borderRadius) > 0;
    })), "compact frameless titles with square badges at " + width);
    await checkCurrentColumn(panel, interval);
    const table = await panel.boundingBox();
    const alignedRight = box => Math.abs(pane.x + pane.width - box.x - box.width - 10) < 3;
    assert(alignedRight(table) && Math.abs(table.y - pane.y - 8) < 2 &&
      [quote, a, b].every(box => box.x + box.width <= table.x), "indicator table at the top right at " + width);
    const zones = await page.locator(".price-zones").boundingBox();
    assert(zones.x + zones.width <= table.x && zones.y >= b.y + b.height, "zones fit below signals at " + width);
    const stoch = await panel.locator(".stoch-heading").boundingBox(), macd = await panel.locator(".macd-heading").boundingBox();
    assert(macd.x === stoch.x && macd.y >= stoch.y + stoch.height, "MACD below StochRSI at " + width);
  };
  await checkLayout();
  await checkDrawingPriority(page);
  await page.waitForFunction(() => window.triangles.some(b => b.color === "#385bc6"
    && window.triangles.some(p => p.color === "#a855f7" && p.x === b.x && Math.abs(p.y - b.y) > 11)));
  // Allow the measured legend height to reach the chart's automatic price scale before hit testing.
  await page.waitForFunction(() => {
    const labels = document.querySelector(".chart-signals").getBoundingClientRect();
    return window.triangles.at(-1).y > labels.bottom + 6;
  });
  if (process.env.SHOTS) {
    await panel.getByText("正在同步…", { exact: true }).waitFor({ state: "hidden" });
    await page.screenshot({ path: process.env.SHOTS + "/chart-signals-" + settings.theme + ".png" });
  }
  const tooltip = page.locator(".signal-tooltip");
  const stacked = await page.evaluate(() => {
    const blue = window.triangles.filter(t => t.color === "#385bc6").at(-1);
    return [blue, window.triangles.findLast(t => t.color === "#a855f7" && t.x === blue.x)];
  });
  assert(stacked.every(mark => mark.x + 7 < rect.x || mark.y > rect.y + rect.height),
    "visible triangles clear the right indicator panel");
  for (const mark of stacked) {
    await page.mouse.move(mark.x, mark.y);
    const isBlue = mark.color === "#385bc6";
    const heading = isBlue ? "EMA 双线穿越" : "EMA55/144 触线";
    await tooltip.getByText(heading, { exact: true }).waitFor({ timeout: 4000 });
    const text = await tooltip.innerText();
    assert.equal(text.includes("空头排列"), !isBlue);
    assert.equal(text.includes("EMA21 < EMA55 < EMA144"), !isBlue);
    for (const label of ["做空", "EMA21 < EMA144", ...(isBlue
      ? ["阴线实体", "204 → 184.5", "下穿 EMA55", "下穿 EMA144"]
      : ["实体触及 EMA55", "实体触及 EMA144", "StochRSI %K", "> 80", "MACD 水下金叉", "DIF", "> DEA"])]) {
      assert.ok(text.includes(label), label + " not found in " + text);
    }
    assert.equal(await tooltip.evaluate(el => getComputedStyle(el).pointerEvents), "none");
    const box = await tooltip.boundingBox(), stage = await page.locator(".kline-stage").boundingBox();
    assert.ok(box.x >= stage.x && box.y >= stage.y && box.x + box.width <= stage.x + stage.width
      && box.y + box.height <= stage.y + stage.height);
    assert.ok(box.x + box.width < mark.x || box.x > mark.x);
    if (process.env.SHOTS) await page.locator(".kline-stage").screenshot({
      path: process.env.SHOTS + "/" + settings.theme + (isBlue ? "-cross.png" : "-touch.png"),
    });
  }
  await page.mouse.move(stacked[0].x, stacked[0].y + 26);
  await tooltip.waitFor({ state: "detached", timeout: 3000 });
  console.log("Hovering stacked markers shows the matching rule, then clears off the triangle");
  const control = name => legend.getByRole("button", { name, exact: true });
  const titles = legend.locator(".chart-signal-name");
  const hoverRule = name => titles.filter({ hasText: name }).hover();
  const checkTools = async row => {
    const states = await legend.getByRole("button").evaluateAll(buttons => buttons.map(button => {
      const { opacity, pointerEvents } = getComputedStyle(button);
      return [Number(opacity), pointerEvents];
    }));
    assert.deepEqual(states, [0, 0, 0, 1, 1, 1].map(i => i === row ? [1, "auto"] : [0, "none"]));
  };
  const ruleDialog = page.getByRole("dialog", { name: "信号规则说明" });
  const inspectRule = async (name, expected, shot) => {
    const info = control(name + "规则说明");
    const buttons = legend.locator(".chart-signal-row").filter({ hasText: name }).getByRole("button");
    assert.equal(await buttons.first().getAttribute("aria-label"), name + "规则说明");
    assert.match(await buttons.nth(1).getAttribute("aria-label"), /^隐藏|^显示/);
    const shown = await buttons.nth(1).getAttribute("aria-pressed");
    await info.click();
    await ruleDialog.waitFor({ timeout: 2500 });
    assert.equal(await ruleDialog.locator(".signal-rule-summary").count(), 1);
    assert.deepEqual(await ruleDialog.locator("dt").allTextContents(), ["做多", "做空"]);
    const text = await ruleDialog.innerText();
    for (const part of [name, ...expected]) assert(text.includes(part), part + " missing from " + text);
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/rule-" + shot + "-" + settings.theme + ".png" });
    if (shot === "cross") await ruleDialog.getByRole("button", { name: "关闭规则说明" }).click();
    else await page.keyboard.press("Escape");
    await ruleDialog.waitFor({ state: "hidden" });
    assert.equal(await buttons.nth(1).getAttribute("aria-pressed"), shown);
  };
  await checkTools(null);
  const restingBounds = await legend.boundingBox();
  await hoverRule("EMA 双线穿越");
  await checkTools(0);
  await page.locator(".kline-crosshair-h").waitFor({ state: "detached", timeout: 2000 });
  assert.deepEqual(await legend.boundingBox(), restingBounds);
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/legend-hover-" + settings.theme + ".png" });
  await inspectRule("EMA 双线穿越", ["实体须同时穿过 EMA55 和 EMA144", "阳线", "阴线", "仅影线穿越"], "cross");
  await hoverRule("EMA55/144");
  await checkTools(1);
  await control("隐藏EMA55/144 触线").click();
  await control("显示EMA55/144 触线").waitFor();
  await page.mouse.move(0, 0);
  await checkTools(null);
  await page.keyboard.press("Tab");
  await checkTools(1);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await control("隐藏EMA55/144 触线").waitFor();
  await checkTools(1);
  await hoverRule("EMA55/144");
  await control("隐藏EMA55/144 触线").click();
  console.log("Only the hovered or keyboard-focused signal exposes controls without moving the labels");
  const redraw = async () => {
    await page.evaluate(() => { window.triangles = []; });
    const size = page.viewportSize();
    await page.setViewportSize({ ...size, width: size.width + 2 });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
    return page.evaluate(() => [...new Set(window.triangles.map(t => t.color))].sort());
  };
  assert.deepEqual(await redraw(), ["#385bc6"]);
  await hoverRule("EMA55/144");
  await inspectRule("EMA55/144 触线", ["EMA21 > EMA144 或 EMA21 > EMA55 > EMA144", "EMA21 < EMA144 或 EMA21 < EMA55 < EMA144",
    "影线刚好碰线也算", "%K < 20", "%K > 80", "0 < DIF < DEA", "DEA < DIF < 0", "更早的 K 线"], "touch");
  await hoverRule("EMA55/144");
  await control("显示EMA55/144 触线").click();
  await hoverRule("EMA 双线穿越");
  await control("移除EMA 双线穿越").click();
  assert.equal(await legend.locator(".chart-signal-row").count(), 1);
  assert.deepEqual(await redraw(), ["#a855f7"]);
  await hoverRule("EMA55/144");
  await control("移除EMA55/144 触线").click();
  assert.deepEqual(await redraw(), []);
  assert.equal(await legend.count(), 0);
  assert.equal(await page.getByText("恢复信号").count(), 0);
  const rail = page.locator(".signal-market-rail");
  const mode = page.locator(".market-rail-switch button");
  await mode.filter({ hasText: "信号" }).click();
  await rail.locator(".signal-market-row").first().waitFor({timeout: 3000});
  await rail.getByRole("button", { name: "信号规则说明" }).click();
  await ruleDialog.waitFor({ timeout: 2500 });
  assert.equal(await ruleDialog.locator(".signal-rule-summary").count(), 4, "rail still explains all rules");
  await page.mouse.click(8, 8);
  await ruleDialog.waitFor({ state: "hidden" });
  const selectRule = name => rail.locator(".signal-category > button").filter({ hasText: name }).click();
  const notice = page.locator(".signal-layer-notice");
  const ruleSwitches = rail.locator(".signal-layer-toggle");
  const firstRule = ruleSwitches.first(), secondRule = ruleSwitches.nth(1);
  const watch = rail.locator(".signal-market-type-watch");
  const added = "信号已添加到 K 线", removed = "信号已从 K 线移除";
  assert.equal(await rail.getByText("外部信号").count(), 0);
  assert.equal(await rail.locator(".signal-layer-action, .signal-category .signal-chart-toggle").count(), 0);
  assert.equal(await ruleSwitches.count(), 4);
  const category = rail.locator(".signal-category").filter({ hasText: "EMA 双线穿越" });
  await checkRowHover(category, category.locator(".signal-market-type-rule"), [firstRule]);
  for (const rule of [firstRule, secondRule]) {
    const box = await rule.boundingBox();
    assert(box.width === box.height && box.width >= 24, "square toggle");
    assert.equal(await rule.getAttribute("aria-pressed"), "false");
    assert.equal(await rule.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
    assert(await rule.evaluate(el => el.getBoundingClientRect().right <= el.nextElementSibling.getBoundingClientRect().left));
  }
  await firstRule.click();
  assert.equal(await firstRule.getAttribute("aria-pressed"), "true");
  assert.notEqual(await firstRule.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)");
  assert.equal(await secondRule.getAttribute("aria-pressed"), "false");
  assert.equal(await notice.innerText(), added);
  assert.equal(await watch.getAttribute("aria-pressed"), "true", "toggle does not change the current filter");
  assert.deepEqual(await redraw(), ["#385bc6"]);
  await selectRule("EMA55/144");
  const selectedCategory = rail.locator(".signal-category").filter({ hasText: "EMA55/144" });
  await checkRowHover(selectedCategory, selectedCategory.locator(".signal-market-type-rule"), [secondRule]);
  await category.locator(".signal-market-type-rule").hover();
  if (process.env.SHOTS) await rail.locator(".signal-market-types").screenshot({path: process.env.SHOTS + "/market-types-" + settings.theme + ".png"});
  assert.equal(await secondRule.getAttribute("aria-pressed"), "false", "selecting a rule cannot attach it");
  if (process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + "/added-" + settings.theme + ".png"});
  await secondRule.press("Space");
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7"]);
  await checkLayout();
  await hoverRule("EMA55/144");
  await control("隐藏EMA55/144 触线").click();
  assert.equal(await secondRule.getAttribute("aria-pressed"), "true", "hidden rules stay attached");
  assert.deepEqual(await redraw(), ["#385bc6"]);
  await secondRule.click();
  assert.equal(await secondRule.getAttribute("aria-pressed"), "false");
  assert.equal(await notice.innerText(), removed);
  assert.equal(await legend.locator(".chart-signal-row").count(), 1);
  assert.equal(await page.getByText("恢复信号").count(), 0);
  if (process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + "/removed-" + settings.theme + ".png"});
  await secondRule.click();
  assert.equal(await notice.innerText(), added);
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7"]);
  await hoverRule("EMA 双线穿越");
  await control("移除EMA 双线穿越").click();
  assert.equal(await notice.innerText(), removed);
  assert.equal(await firstRule.getAttribute("aria-pressed"), "false");
  await firstRule.press("Enter");
  assert.equal(await notice.innerText(), added);
  await notice.waitFor({state:"detached", timeout:3500});
  await selectRule("最近/观察列表");
  console.log("Empty and filled rule squares, chart sync, independent filters and transient notices passed");
  const row = rail.locator(".signal-market-row").filter({hasText: "下穿"});
  const display = row.locator(".signal-chart-toggle");
  await checkRowHover(row, row.locator(".signal-market-item"), [row.locator(".signal-market-watch"), display]);
  assert.equal(await display.getAttribute("aria-pressed"), "true");
  await display.click();
  assert.deepEqual(await redraw(), ["#a855f7"]);
  assert.equal(await display.getAttribute("aria-pressed"), "false");
  await display.click();
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7"]);
  await row.locator(".signal-market-watch").click();
  await rail.getByText("仅看星标").click();
  assert.equal(await rail.locator(".signal-market-row").count(), 1);
  await rail.getByText("仅看星标").click();
  console.log("List receives chart-only detections, supports row and layer controls independently of starring");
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
  assert.equal(await panel.locator(".overview-current").count(), 0);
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
  assert.equal(await display.getAttribute("aria-pressed"), "false");
  await switchTo("1d");
  assert.equal(await legend.locator(".chart-signal-row").count(), 3);
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7", "#e47b19"]);
  const daily = await page.evaluate(() => window.triangles.findLast(t => t.color === "#e47b19"));
  await page.mouse.move(daily.x, daily.y);
  await tooltip.getByText("日线双触", { exact: true }).waitFor({ timeout: 4000 });
  const dailyDetails = await tooltip.innerText();
  for (const label of [longDay ? "做多" : "做空", longDay ? "EMA21 > EMA144" : "EMA21 < EMA144", "触及 EMA55", "触及 EMA144"]) assert.ok(dailyDetails.includes(label));
  assert.doesNotMatch(dailyDetails, /MACD|StochRSI|阴线实体|阳线实体/);
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/daily-" + settings.theme + ".png" });
  await hoverRule("日线双触");
  await control("隐藏日线双触").click();
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7"]);
  await control("显示日线双触").click();
  await selectRule("日线双触");
  assert.deepEqual(await rail.locator(".signal-market-periods button").allTextContents(), ["1D"]);
  await rail.locator(".signal-market-row").filter({ hasText: "日线双触" }).first().waitFor({timeout: 3000});
  const flipName = "ST6 翻转首触 EMA55";
  assert.equal(await legend.getByText(flipName).count(), 0);
  flipFixture = true;
  await switchTo("5m");
  await selectRule("ST6 翻转首触");
  assert.deepEqual(await rail.locator(".signal-market-periods button").allTextContents(), ["全部", "3m", "5m"]);
  await rail.locator(".signal-market-row").filter({ hasText: "ST6 首触" }).first().waitFor({ timeout: 3000 });
  assert.equal(await rail.locator(".signal-market-row").count(), 1, "one touch after the latest flip");
  assert.ok((await redraw()).includes("#089db5"));
  const flip = await page.evaluate(() => window.triangles.findLast(t => t.color === "#089db5"));
  await page.mouse.move(flip.x, flip.y);
  await tooltip.getByText(flipName, { exact: true }).waitFor({ timeout: 4000 });
  const flipDetails = await tooltip.innerText();
  for (const label of [longDay ? "ST6 翻多" : "ST6 翻空", "第 2 根首触", longDay ? "下影线触及 EMA55" : "上影线触及 EMA55"]) assert.ok(flipDetails.includes(label));
  assert.doesNotMatch(flipDetails, /EMA144|EMA21|MACD|StochRSI/);
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/flip-" + settings.theme + ".png" });
  await hoverRule(flipName);
  await inspectRule(flipName, ["3m 和 5m 独立检测", "从下一根", "每次翻转只提示一次", "ATR 10"], "flip");
  await hoverRule(flipName);
  await control("隐藏" + flipName).click();
  assert.ok(!(await redraw()).includes("#089db5"));
  await control("显示" + flipName).click();
  flipFixture = false;
  await selectRule("最近/观察列表");
  await switchTo("3m");
  assert.equal(await legend.getByText(flipName).count(), 1);
  assert.equal(await legend.getByText("日线双触").count(), 0);
  await rail.locator(".signal-market-periods button").filter({ hasText: /^3m$/ }).click();
  await rail.locator(".interval-3m").first().waitFor({timeout: 3000});
  assert.deepEqual(await redraw(), ["#089db5", "#385bc6", "#a855f7"]);
  const shortHit = rail.locator(".signal-market-row").filter({ hasText: "ST6 首触" });
  assert.equal(await shortHit.count(), 1);
  assert.equal(await shortHit.locator(".signal-chart-toggle").getAttribute("aria-pressed"), "true");
  await rail.locator(".signal-market-periods button").filter({ hasText: /^全部$/ }).click();
  const stamps = await rail.locator("time").evaluateAll(list => list.map(item => item.dateTime));
  assert.deepEqual(stamps, [...stamps].sort().reverse());
  const target = row.filter({hasText: "15m"}).locator(".signal-chart-toggle");
  assert.equal(await target.getAttribute("aria-pressed"), "false");
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/mixed-" + settings.theme + ".png" });
  await target.click();
  await page.locator(".timeframe.active").filter({hasText: /^15m$/i}).waitFor();
  await page.locator(".kline-loading").waitFor({state:"hidden"});
  assert.deepEqual(await redraw(), ["#385bc6", "#a855f7"]);
  assert.equal(await legend.getByText(flipName).count(), 0);
  assert.equal(await row.filter({hasText:"3m"}).locator(".signal-chart-toggle").getAttribute("aria-pressed"), "false");
  await mode.filter({ hasText: "行情" }).click();
  console.log("Switching timeframes filters the main chart without losing recent rows");
  await page.locator(".market-row").filter({ hasText: "ETH" }).first().click();
  await page.locator(".market-row.selected").filter({ hasText: "ETH" }).waitFor();
  assert.equal(await card.locator("h2").innerText(), "ETH / USDT");
  assert.equal(await card.locator(".contract-range i").count(), 0);
  assert.deepEqual(await card.locator(".contract-stat b").allTextContents(), ["—", "—", "1.2K USDT"]);
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await toggle.press("Enter");
  await panel.locator(".macd-overview").waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  await page.locator(".kline-loading").waitFor({ state: "hidden" });
  assert.deepEqual(await redraw(), []);
  for (const width of [930, 970, 1024, 1100, 1280, 1366, 1440, 1500, 1600, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await checkLayout();
    if (width === 930) {
      await hoverRule("EMA55/144");
      await inspectRule("EMA55/144 触线", ["MACD 水上死叉", "MACD 水下金叉"], "narrow");
    }
  }
  await checkEntryIndicators(page, commands, settings.theme);
  const pivotLegend = page.locator(".pane-legend").filter({ hasText: "拐点结构" });
  await pivotLegend.waitFor();
  assert.match(await pivotLegend.innerText(), /拐点结构\(15M\)/);
  const pivotPixels = await pivotLegend.evaluate(el => {
    const canvas = el.parentElement?.querySelector("canvas");
    if (!canvas) return 0;
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    const [r0, g0, b0] = data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] !== r0 || data[i + 1] !== g0 || data[i + 2] !== b0) count++;
    return count;
  });
  assert(pivotPixels > 100, "pivots sub-pane draws visible pivots and structure on its canvas: " + pivotPixels);
  const paneRowsBefore = await page.locator(".kline-container table > tbody > tr, .kline-container table > tr")
    .evaluateAll(rows => rows.filter(r => r.querySelector("canvas")).map(r => r.getBoundingClientRect().height));
  assert(paneRowsBefore.length >= 5, "main pane plus four sub-panes are visible");
  const sepBox = await pivotLegend.evaluate(el => {
    const tr = el.closest("tr");
    const sep = tr?.previousElementSibling;
    const rect = sep?.getBoundingClientRect();
    return rect ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } : null;
  });
  assert(sepBox, "sub-pane separator handle is present");
  await page.mouse.move(sepBox.x, sepBox.y);
  await page.mouse.down();
  await page.mouse.move(sepBox.x, sepBox.y - 50, { steps: 6 });
  await page.mouse.up();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const paneRowsAfter = await page.locator(".kline-container table > tbody > tr, .kline-container table > tr")
    .evaluateAll(rows => rows.filter(r => r.querySelector("canvas")).map(r => r.getBoundingClientRect().height));
  assert(paneRowsAfter[4] > paneRowsBefore[4] + 25, "dragged sub-pane grows taller");
  assert(paneRowsAfter[0] < paneRowsBefore[0] - 25, "main K-line pane absorbs the height reduction");
  for (const idx of [1, 2, 3]) {
    assert(Math.abs(paneRowsAfter[idx] - paneRowsBefore[idx]) <= 2, "other sub-panes keep their height: " + idx);
  }
  for (const name of ["MACD", "StochRSI", "KDJ", "拐点结构"]) {
    const button = page.getByRole("button", { name, exact: true });
    if (await button.getAttribute("aria-pressed") === "true") await button.click();
  }
  await page.locator(".pane-hide-indicator").first().waitFor({ state: "detached" });
  await checkLayout();
  const zones = page.getByRole("group", { name: "支撑压力" });
  const info = zones.getByRole("button", { name: "支撑压力规则说明" });
  assert.match(await info.innerText(), /待确认/);
  await page.evaluate(() => window.bands = []);
  await switchTo("5m");
  await zones.getByText("支撑 193.20").waitFor({ timeout: 3000 });
  await zones.getByText("压力 206.80").waitFor({ timeout: 3000 });
  await page.waitForFunction(() => new Set(window.bands.map(b => b.color)).size >= 2, undefined, { timeout: 3000 });
  const bands = await page.evaluate(() => window.bands.slice(-2));
  assert(bands[0].x > bands[1].x && bands[1].x > 0 && bands[0].y > bands[1].y, "bands start at their respective confirmations");
  assert((await page.evaluate(() => window.zoneTags)).includes("5m 支撑 193.20 · 3次"), "price tag in empty right margin");
  await checkLayout();
  if (process.env.SHOTS) await page.locator(".kline-stage").screenshot({ path: process.env.SHOTS + "/zones-" + settings.theme + ".png" });
  await info.click();
  const details = page.getByRole("dialog", { name: "支撑与压力 · 5m" });
  await details.waitFor({ timeout: 3000 });
  assert.equal(await details.getByText("3 次确认", { exact: true }).count(), 2);
  assert.match(await details.innerText(), /ATR\(14\)/);
  const [support, resistance] = await details.locator("dd").evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()));
  assert(support.x === resistance.x && support.bottom < resistance.top, "price and test count on a separate row per side");
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/zone-rules-" + settings.theme + ".png" });
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 930, height: 850 });
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await checkLayout();
  if (process.env.SHOTS) await page.locator(".kline-stage").screenshot({ path: process.env.SHOTS + "/narrow-zones.png" });
  assert(await zones.evaluate(el => el.scrollWidth <= el.clientWidth), "both zone prices fit at 930px");
  await page.setViewportSize({ width: 1920, height: 850 });
  await info.hover();
  await zones.getByRole("button", { name: "隐藏支撑压力" }).click();
  assert.equal(await page.evaluate(() => localStorage.getItem("trade-web.price-zones.1")), "off");
  await page.evaluate(() => window.bands = []);
  await switchTo("1h");
  await switchTo("5m");
  assert.deepEqual(await page.evaluate(() => window.bands), []);
  await zones.getByRole("button", { name: "显示支撑压力" }).click();
  await page.waitForFunction(() => window.bands.length >= 2, undefined, { timeout: 3000 });
  const box = await page.locator(".kline-container canvas").first().boundingBox();
  const y = box.y + box.height * .55;
  await page.mouse.move(box.x + 40, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 40, y, { steps: 12 });
  await page.mouse.up();
  await zones.locator('.zone-row[data-layer="current"]').getByText(/待确认/).waitFor({ timeout: 3000 });
  const auto = page.locator(".view-mode");
  if (await auto.getAttribute("aria-pressed") === "true") await auto.click();
  await auto.click();
  await zones.getByText("压力 206.80").waitFor({ timeout: 3000 });
  await switchTo("1h");
  assert.match(await info.innerText(), /待确认/);
  manyZones = true;
  for (const [tf, upper] of [["3m","5m"], ["5m","15m"], ["15m","1h"], ["1h","4h"], ["4h","1d"], ["1d","1w"]]) {
    await page.evaluate(() => { window.bands = []; window.zoneTags = []; });
    await switchTo(tf);
    await checkCurrentColumn(panel, tf);
    if (tf === "1d") await page.waitForFunction(() => /[0-9]/.test(
      document.querySelector(".macd-overview td:last-child").textContent), null, { timeout: 3000 });
    if (process.env.SHOTS) await panel.screenshot({ path: process.env.SHOTS + "/column-" + tf + ".png" });
    await page.waitForFunction(() => document.querySelectorAll(".zone-row small").length === 4, undefined, { timeout: 5000 });
    assert.deepEqual(await zones.locator(".zone-row b").allTextContents(), [tf, upper]);
    assert.deepEqual(await zones.locator(".zone-row small").allTextContents(), ["+2", "+2", "+2", "+2"]);
    await page.waitForFunction(() => window.bands.slice(-12).filter(b => b.color.endsWith("0.22)")).length === 6,
      undefined, { timeout: 3000 });
    const fills = await page.evaluate(() => window.bands.slice(-12));
    assert.equal(fills.filter(b => b.color.endsWith("0.11)")).length, 6);
    for (const band of fills) {
      const upperLayer = band.color.endsWith("0.22)");
      assert(band.h <= (upperLayer ? 5 : 3), "limit the highlight even for wide ATR zones");
      assert.equal(band.dash.length === 0, upperLayer, "solid upper levels and dashed current levels");
      assert.equal(band.lineWidth, 1);
      assert.equal(band.path.length, 2);
      assert(band.path.every(([, y]) => Math.abs(y - band.y - band.h / 2) < 0.001), "stroke stays centered");
    }
    const tags = await page.evaluate(() => window.zoneTags.slice(-12));
    assert.equal(new Set(tags).size, 12, "all twelve right labels fit in the wide chart");
    assert(tags.some(t => t.startsWith(tf + " ")) && tags.some(t => t.startsWith(upper + " ")));
    assert(tags.every(t => t.endsWith(" · 2次")), "independent right side test counts");
    if (tf === "15m" && process.env.SHOTS) await page.locator(".kline-stage").screenshot({ path: process.env.SHOTS + "/multi-" + settings.theme + ".png" });
    await info.click();
    const modal = page.getByRole("dialog", { name: "支撑与压力 · " + tf });
    assert.match(await modal.innerText(), /完整价格区间/);
    assert.equal(await modal.getByText("2 次确认", { exact: true }).count(), 12);
    for (const group of await modal.locator(".zone-levels").all()) {
      assert.deepEqual(await group.locator("dt").allTextContents(), ["支撑 1", "支撑 2", "支撑 3", "压力 1", "压力 2", "压力 3"]);
    }
    if (tf === "15m" && process.env.SHOTS) await modal.screenshot({ path: process.env.SHOTS + "/multi-rules-" + settings.theme + ".png" });
    await page.keyboard.press("Escape");
    if (tf === "15m") {
      await page.setViewportSize({ width: 930, height: 850 });
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await checkLayout();
      assert(await zones.evaluate(el => el.scrollWidth <= el.clientWidth), "two periods fit in the narrow chart");
      await page.setViewportSize({ width: 1920, height: 850 });
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      // Earliest test in the fixture confirms on candle 205. Pan past it
      // on the short chart while the parent has moved back only ~35 bars.
      // Re-measure after resizing the panes. Start above the bottom-right notification.
      const pane = await page.locator(".kline-container canvas").first().boundingBox();
      const panY = pane.y + pane.height * .45;
      assert(!await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest(".chart-alert-stack") != null,
        [pane.x + 20, panY]));
      for (const end of [pane.x + pane.width - 20, pane.x + 220]) {
        await page.mouse.move(pane.x + 20, panY);
        await page.mouse.down();
        await page.mouse.move(end, panY, { steps: 16 });
        await page.mouse.up();
      }
      await zones.locator('[data-layer="current"]').getByText(/待确认/).waitFor({ timeout: 3000 });
      assert.match(await zones.locator('[data-layer="upper"]').innerText(), /支撑/);
      if (await auto.getAttribute("aria-pressed") === "true") await auto.click();
      await auto.click();
      await page.waitForFunction(() => document.querySelectorAll(".zone-row small").length === 4);
    }
  }
  await page.setViewportSize({ width: 930, height: 850 });
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await checkCurrentColumn(panel, "1d");
  assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), "daily indicators fit a narrow chart");
  const histogramFits = height => panel.locator(".macd-values td").evaluateAll((cells, expected) =>
    cells.every(cell => cell.offsetHeight === expected && cell.scrollWidth <= cell.clientWidth), height);
  const pendingAlerts = page.locator(".chart-alert-stack");
  if (await pendingAlerts.count()) {
    assert(await histogramFits(15), "compact histograms stay on one line under catch-up alerts");
    const clear = pendingAlerts.locator(".chart-alert-clear");
    if (await clear.count()) await clear.click();
    else await pendingAlerts.getByRole("button", { name: /关闭/ }).click();
    await pendingAlerts.waitFor({ state: "hidden" });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await checkCurrentColumn(panel, "1d");
  }
  assert(await histogramFits(18), "histograms stay on one line");
  if (process.env.SHOTS) await panel.screenshot({ path: process.env.SHOTS + "/column-narrow.png" });
  await page.setViewportSize({ width: 1920, height: 850 });
  console.log("All six chart intervals and their next higher periods show three zones per side with separate opacity and counts");
  console.log("Support and resistance bands, viewport history, visibility, details and interval isolation passed");
  await checkSignalConfiguration(page, settings.theme);
  console.log("Full-row hover and independent market and configuration actions passed");
  assert.deepEqual(errors, []);
  console.log("Indicator hover, rule tooltips, single-line collapse, symbol selection and keyboard expansion passed");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
