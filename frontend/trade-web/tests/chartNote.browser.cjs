// Use the overview fixture's private settings and mock market. No live writes.
const assert = require("node:assert/strict");

exports.setup = async function setup(page, settings) {
  const original = { text: "先看趋势，再看位置。", color: "#00A88F", weight: 500 };
  settings.chartNote = original;
  const patches = [];
  page.on("request", req => {
    if (req.method() === "PATCH" && req.url().endsWith("/api/web/settings")) {
      const { chartNote } = req.postDataJSON().patch;
      if (chartNote) patches.push(chartNote);
    }
  });
  // Only step the rotation timer, leaving the rest of the terminal running normally.
  if (!process.env.REAL_TIME) await page.addInitScript(() => {
    const interval = window.setInterval;
    window.setInterval = (callback, delay, ...args) =>
      interval(callback, delay === 20000 ? 1400 : delay, ...args);
  });
  return async function run() {
    page.setDefaultTimeout(6000);
    const bar = page.getByRole("group", { name: "个人文字", exact: true });
    const open = bar.getByRole("button", { name: "添加或编辑文字记录" });
    const dialog = page.getByRole("dialog", { name: "文字记录" });
    const rows = dialog.locator(".chart-note-row input");
    const save = dialog.getByRole("button", { name: "保存", exact: true });
    const add = dialog.getByRole("button", { name: "添加一条" });
    const active = bar.locator(".chart-note-track > span:last-child");
    await active.waitFor();
    assert.equal(await active.innerText(), original.text);
    assert.equal(await bar.locator(".chart-note-count").count(), 0);
    await open.click();
    assert.equal(await rows.first().inputValue(), original.text);
    await add.click();
    await rows.last().fill("未保存的文字");
    for (let i = 0; i < 6; i++) await add.click();
    await rows.last().fill("A".repeat(256));
    assert(await dialog.locator(".chart-note-list").evaluate(el => el.scrollHeight > el.clientHeight));
    assert(await dialog.locator(".chart-note-preview").evaluate(el => el.scrollWidth <= el.clientWidth));
    assert(await save.isEnabled());
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(patches.length, 0);
    await open.click();
    assert.equal(await rows.count(), 1);
    await rows.first().dispatchEvent("keydown", { key: "Enter", isComposing: true });
    assert.equal(await rows.count(), 1);
    await rows.first().press("Enter");
    await rows.nth(1).fill("等待收盘确认。");
    await add.click();
    await rows.nth(2).fill("字".repeat(257));
    assert(await save.isDisabled());
    await rows.nth(2).fill("记录每次决策的理由。");
    await dialog.getByLabel("字体颜色 #4185FF").click();
    await dialog.getByText("半粗", { exact: true }).click();
    const preview = dialog.locator(".chart-note-preview");
    assert.equal(await preview.innerText(), "记录每次决策的理由。");
    const readStyle = el => [getComputedStyle(el).color, getComputedStyle(el).fontWeight];
    assert.deepEqual(await preview.evaluate(readStyle), ["rgb(65, 133, 255)", "600"]);
    for (const width of [1860, 900, 740]) {
      await page.setViewportSize({ width, height: width < 1000 ? 640 : 900 });
      assert.equal((await dialog.boundingBox()).width, Math.min(760, width - 32));
      assert(await dialog.evaluate(el => {
        const card = el.querySelector(".chart-note-options"), list = el.querySelector(".chart-note-list");
        return Math.abs(card.clientWidth - list.clientWidth) <= 2 && [el, card, ...card.children]
          .every(node => node.scrollWidth <= node.clientWidth + 1);
      }));
      if (process.env.SHOTS) await dialog.screenshot({ path: process.env.SHOTS + "/note-" + width + ".png" });
    }
    assert.equal(patches.length, 0);
    const start = Date.now();
    await save.click();
    await dialog.waitFor({ state: "hidden" });
    const expected = { text: original.text, additional: ["等待收盘确认。", "记录每次决策的理由。"], color: "#4185FF", weight: 600 };
    assert.deepEqual(patches, [expected]);
    assert.deepEqual(await active.evaluate(readStyle), ["rgb(65, 133, 255)", "600"]);
    if (process.env.SHOTS) await bar.screenshot({ path: process.env.SHOTS + "/bar.png" });
    const lines = [expected.text, ...expected.additional];
    const startIndex = lines.indexOf(await active.innerText());
    assert(startIndex >= 0);
    const counter = bar.locator(".chart-note-count");
    assert.equal(await counter.innerText(), `${startIndex + 1} / 3`);
    assert.equal(await bar.locator(".chart-note-track [aria-hidden]").count(), 0, "no motion on first display");
    for (let index = 0; index < lines.length; index++) {
      const next = (startIndex + index + 1) % lines.length;
      await active.filter({ hasText: lines[next] }).waitFor({ timeout: 23000 });
      assert.equal(await counter.innerText(), `${next + 1} / 3`);
      const elapsed = Date.now() - start;
      if (process.env.REAL_TIME) assert(Math.abs(elapsed - (index + 1) * 20000) < 1500);
      console.log("Rotation", index + 1, "after", elapsed, "ms");
    }
    assert.equal(patches.length, 1, "no writes while rotating");
    // Force a non-first start on reload, then change the random source to catch re-sampling.
    await page.addInitScript(() => { Math.random = () => 0.5; });
    await page.reload();
    await active.waitFor();
    assert.equal(await active.innerText(), lines[1]);
    assert.equal(await counter.innerText(), "2 / 3");
    await page.waitForFunction(() => window.testSockets.some(s => s.subscription?.channel === "market.ticker.batch"));
    await page.evaluate(() => {
      Math.random = () => 0.99;
      const channel = "market.ticker.batch";
      const ticker = window.testSockets.find(s => s.subscription?.channel === channel);
      ticker.onmessage({ data: JSON.stringify({ type: "event", channel, data: {
        eventTime: Date.now(), items: [{ symbol: "BTCUSDT", lastPrice: 102, priceChangePercent24h: 2 }] } }) });
    });
    await page.locator(".kline-price").filter({ hasText: "102" }).waitFor();
    assert.equal(await active.innerText(), lines[1], "a price update keeps the current line");
    await page.locator(".timeframe").filter({ hasText: /^5m$/i }).click();
    await page.locator(".timeframe.active").filter({ hasText: /^5m$/i }).waitFor();
    assert.equal(await active.innerText(), lines[1], "a period change keeps the current line");
    await active.filter({ hasText: lines[2] }).waitFor({ timeout: 23000 });
    assert.equal(await counter.innerText(), "3 / 3");
    assert.equal(patches.length, 1, "reload and rotation leave the stored order unchanged");
    await open.click();
    assert.deepEqual(await rows.evaluateAll(inputs => inputs.map(input => input.value)), [original.text, ...expected.additional]);
    await dialog.getByText("恢复默认").click();
    await dialog.getByLabel("删除第 2 条文字").click();
    await dialog.getByLabel("删除第 1 条文字").click();
    await save.click();
    await open.click();
    assert.deepEqual(patches.at(-1), { text: expected.additional[1], weight: 400, color: null });
    await dialog.getByLabel("删除第 1 条文字").click();
    await save.click();
    await bar.locator(".chart-note-placeholder").waitFor();
    assert.deepEqual(patches.at(-1), { text: "", weight: 400, color: null });
    assert.deepEqual(await page.evaluate(() => Object.values(localStorage).some(v => v.includes("等待收盘确认"))), false);
    console.log("Private note editing, rolling, reload, clearing, sizing and draft isolation passed");
  };
};
