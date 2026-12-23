// Drive the actual chart collector and Web Audio graph. No live accounts or OS notifications.
const assert = require("node:assert/strict");
const quarter = 900_000;

exports.setup = async function setup(page, settings, equity) {
  const boundary = Math.floor(Date.now() / quarter) * quarter + (equity ? 300_000 : quarter);
  const touches = !!process.env.TOUCH_ALERTS;
  if (touches) settings[equity ? "equityChart" : "chart"] = { interval: "3m" };
  const catchUp = !!process.env.ALERT_CATCH_UP;
  const reduced = catchUp && equity && settings.theme === "light";
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  let now = boundary - (catchUp ? 1 : 10_000);
  const symbol = equity ? "TSLAUSDT" : "BTCUSDT";
  const width = equity ? 300_000 : quarter;
  const feed = [];
  let polls = 0;
  if (!equity) settings.signalSymbolGroups = [{ id: "default", name: "默认分组", symbols: ["ETHUSDT", "BTCUSDT"] }];
  await page.addInitScript(({ start, noGesture }) => {
    // Playwright evaluation itself can set user activation in Chromium.
    if (noGesture) Object.defineProperty(navigator, "userActivation", { value: { hasBeenActive: false } });
    window.marketNow = start;
    Date.now = () => window.marketNow;
    const timeout = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => timeout(fn, ms === 30000 ? 350 : ms, ...args);
    // Observe the decoded clip, its output, and its natural end before the next signal.
    window.alertAnimations = [];
    document.addEventListener("animationstart", event => {
      if (event.target.closest(".chart-alert-list")) window.alertAnimations.push(event.animationName);
    });
    window.peaks = [];
    window.clips = [];
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(target, ...args) {
      if (!(target instanceof AudioDestinationNode)) return connect.call(this, target, ...args);
      const probe = this.context.createAnalyser();
      probe.fftSize = 32768;
      connect.call(this, probe);
      const result = connect.call(probe, target, ...args);
      const index = window.peaks.push(0) - 1;
      const clip = { duration: this.buffer?.duration, ended: false };
      window.clips.push(clip);
      this.addEventListener("ended", () => { clip.ended = true; });
      const samples = new Float32Array(probe.fftSize);
      const stop = performance.now() + 700;
      function sample() {
        probe.getFloatTimeDomainData(samples);
        let peak = 0;
        for (const value of samples) peak = Math.max(peak, Math.abs(value));
        window.peaks[index] = Math.max(window.peaks[index], peak);
        if (performance.now() < stop && peak < 0.1) timeout(sample, 50);
      }
      sample();
      return result;
    };
  }, { start: now, noGesture: !!process.env.NO_GESTURE });
  function hit(contract, end) {
    return {
      symbol: contract, interval: "15m", direction: "long", signal_type: "ema-dual-cross",
      rule_version: "1", name: "EMA 双线穿越", price: 210, score: 100, level: 144,
      trigger_time: end - 1, trigger_open_time: end - quarter, ema21: 201, ema55: 200, ema144: 199,
      parameters: { emaFast: 21, emaMid: 55, emaSlow: 144 },
      ohlc: { open: 195, close: 210, high: 211, low: 194 },
    };
  }
  feed.push(hit("ETHUSDT", boundary - 3 * quarter));
  if (catchUp) {
    feed.push(hit("ETHUSDT", boundary - 2 * quarter), hit("ETHUSDT", boundary - quarter),
      hit("BTCUSDT", boundary - quarter), hit("OTHERUSDT", boundary), hit("ETHUSDT", boundary + quarter));
    await page.addInitScript(() => {
      localStorage.setItem("trade-web.chartAlerts.readThrough.2.chart", String(Date.now()));
      Object.defineProperty(document, "hidden", { get: () => !!window.testHidden });
      Object.defineProperty(document, "visibilityState", { get: () => window.testHidden ? "hidden" : "visible" });
    });
  }
  return {
    get now() { return now; },
    // Consecutive 3m contacts with 55, 55, then both lines. Only 55 and 144 should appear.
    candle(tf, i, openTime) {
      if (!touches || tf !== "3m") return;
      const close = i < 260 ? 200 : i < 295 ? 200 - (i - 259) / 2 : 182.5 + i - 294;
      return { openTime, openPrice: close, closePrice: close, lowPrice: close - 2,
        highPrice: i >= 298 ? 204 : i >= 296 ? 193 : close + 2, volume: 10 };
    },
    items(interval) {
      if (interval !== "15m") return [];
      polls++;
      return feed;
    },
    async run() {
      page.setDefaultTimeout(6500);
      const stage = page.locator(".kline-stage").first();
      await stage.locator(".kline-symbol").filter({ hasText: symbol.replace("USDT", "") }).waitFor();
      await stage.locator(".kline-loading").waitFor({ state: "hidden" });
      const stack = stage.getByRole("region", { name: "新信号提醒" });
      const cards = stack.locator("article");
      const total = stack.locator(".chart-alert-total");
      const notificationCount = async () => stack.evaluate(el => {
        const count = el.querySelector(".chart-alert-total strong");
        return count ? Number(count.textContent) : el.querySelectorAll("article").length;
      });
      const peek = stack.locator(".chart-alert-peek");
      const clear = stack.getByRole("button", { name: "全部关闭" });
      await page.waitForFunction(channel => window.testSockets.some(s => s.subscription?.channel === channel),
        (equity ? "equity" : "market") + ".kline");
      if (!process.env.NO_GESTURE) await page.locator(".brand-lockup").click();
      await page.waitForTimeout(500);
      if (touches) {
        await total.filter({ hasText: "2 次通知" }).waitFor();
        await total.click();
        assert.deepEqual(await cards.locator(".chart-alert-rule").allInnerTexts(), ["EMA144 触线", "EMA55 触线"]);
        const stamps = await cards.locator("time").evaluateAll(nodes => nodes.map(n => Date.parse(n.dateTime)));
        assert.equal(stamps[0] - stamps[1], 2 * 180_000, "second 55 is skipped, next candle alerts on 144");
        await page.locator(".market-rail-switch button").filter({ hasText: "信号" }).click();
        await page.locator(".signal-category > button").filter({ hasText: "EMA55/144" }).click();
        const rows = page.locator(".signal-market-row").filter({ hasText: "3m" });
        await rows.nth(1).waitFor();
        assert.equal(await rows.count(), 2, "no duplicate 55 in list");
        assert.deepEqual(await rows.locator(".signal-market-rule").allInnerTexts(), ["▼ 金叉做空 · 144", "▼ 金叉做空 · 55"]);
        await clear.click();
        await stack.waitFor({ state: "hidden" });
        await page.reload();
        await stage.locator(".kline-symbol").waitFor();
        await page.waitForTimeout(650);
        assert.equal(await stack.count(), 0, "no duplicate alerts after reload");
        console.log("Three consecutive 3m contacts yield two signals, 55 and 144, in alerts and list");
        return;
      }
      if (catchUp) {
        const key = "trade-web.chartAlerts.readThrough.1." + (equity ? "equityChart" : "chart");
        const read = () => page.evaluate(key => Number(localStorage.getItem(key)), key);
        const hide = hidden => page.evaluate(hidden => {
          window.testHidden = hidden;
          document.dispatchEvent(new Event("visibilitychange"));
        }, hidden);
        if (equity) {
          await hide(true);
          await closeBar(boundary);
          await closeBar(boundary + width);
          await page.waitForTimeout(500);
          assert.equal(await read(), 0);
          assert.equal(await page.evaluate(() => window.peaks.length), 0);
          await hide(false);
          await total.filter({ hasText: "3 次通知" }).waitFor();
          await total.click();
          const hits = await cards.allInnerTexts();
          assert(hits.every(text => text.includes(symbol)) && hits.some(text => text.includes("3m"))
            && hits.some(text => text.includes("5m")), "equity catch-up covers multiple intervals");
          assert.equal(await read(), boundary + width - 1);
          assert.equal(await page.evaluate(() => localStorage.getItem("trade-web.chartAlerts.readThrough.1.chart")), null);
          if (reduced) {
            await total.click();
            await cards.first().getByRole("button", { name: /关闭/ }).click();
            await total.filter({ hasText: "2 次通知" }).waitFor();
            await page.waitForTimeout(200);
            assert.deepEqual(await page.evaluate(() => window.alertAnimations), [], "reduced motion switches cards directly");
          }
          await clear.click();
          await hide(true);
          await page.waitForTimeout(100);
          await hide(false);
          await page.waitForTimeout(500);
          assert.equal(await cards.count(), 0, "equity read signals do not repeat");
          console.log("Equity background, multi-period catch-up and independent read time passed");
          return;
        }
        await total.filter({ hasText: "3 次通知" }).waitFor();
        await total.click();
        assert.deepEqual(await cards.locator("time").evaluateAll(nodes => nodes.map(n => Date.parse(n.dateTime))),
          [boundary - quarter - 1, boundary - quarter - 1, boundary - 2 * quarter - 1],
          "include the exact half-hour boundary and simultaneous signals, exclude stale, future and unmonitored hits");
        assert.equal(await read(), boundary - quarter - 1, "visible delivery acknowledges the latest trigger before dismissal");
        await page.reload();
        await stage.locator(".kline-symbol").waitFor();
        await page.waitForTimeout(600);
        assert.equal(await cards.count(), 0, "refresh does not replay read signals");
        await page.locator(".brand-lockup").click();
        await hide(true);
        await page.waitForTimeout(100);
        feed.push(hit("ETHUSDT", boundary));
        await closeBar(boundary);
        await page.waitForTimeout(550);
        assert.equal(await read(), boundary - quarter - 1, "background activity does not mark read");
        assert.equal(await page.evaluate(() => window.peaks.length), 0);
        await hide(false);
        await total.filter({ hasText: "2 次通知" }).waitFor();
        await total.click();
        assert.deepEqual((await cards.locator("strong").allInnerTexts()).sort(), ["BTCUSDT", "ETHUSDT"]);
        assert.equal(await read(), boundary - 1, "same-time chart and monitored hits both reach the user");
        await clear.click();
        const nav = page.getByRole("navigation", { name: "主导航" });
        await nav.getByRole("button", { name: "美股", exact: true }).click();
        await page.locator(".equity-workspace .kline-stage").waitFor();
        now = boundary + quarter + 250;
        await page.evaluate(stamp => { window.marketNow = stamp; }, now);
        await page.waitForTimeout(450);
        assert.equal(await read(), boundary - 1, "viewing equities does not update digital read time");
        await nav.getByRole("button", { name: "数字", exact: true }).click();
        await cards.first().filter({ hasText: "ETHUSDT" }).waitFor();
        await verifySingle();
        assert.equal(await read(), boundary + quarter - 1);
        await page.evaluate(() => { window.alertAnimations = []; });
        await hide(true);
        await stack.waitFor({ state: "hidden" });
        await hide(false);
        await stack.waitFor();
        await page.waitForTimeout(600);
        await verifySingle();
        assert.deepEqual(await page.evaluate(() => window.alertAnimations), [], "restoration is not a new arrival");
        assert.equal(await page.evaluate(() => window.peaks.length), 2, "returning restores an open card silently");
        await cards.first().getByRole("button", { name: /关闭/ }).click();
        await closeBar(boundary + 2 * quarter);
        await cards.first().filter({ hasText: "BTCUSDT" }).waitFor();
        await closeBar(boundary + 3 * quarter);
        await total.filter({ hasText: "2 次通知" }).waitFor();
        const latest = boundary + 3 * quarter - 1;
        assert.equal(await read(), latest);
        feed.push(hit("ETHUSDT", boundary + 2 * quarter), hit("BTCUSDT", boundary + 3 * quarter));
        await total.filter({ hasText: "3 次通知" }).waitFor();
        assert.equal(await read(), latest, "a late poll cannot move the read time backward");
        assert.equal(await cards.first().locator("time").getAttribute("datetime"), new Date(latest).toISOString());
        console.log("Thirty-minute catch-up, read time, simultaneous and delayed arrivals, tab visibility, market and account isolation passed");
        return;
      }
      assert.equal(await cards.count(), 0, "no alert outside the catch-up window");
      assert(!equity ? polls > 0 : polls === 0, "market-scoped polling");
      async function closeBar(end, forEquity = equity) {
        now = end + 250;
        await page.evaluate(({ end, symbol, channel }) => {
          window.marketNow = end + 250;
          const socket = window.testSockets.find(s => s.readyState === 1 && s.subscription?.channel === channel);
          socket.onmessage({ data: JSON.stringify({ type: "event", channel, data: {
            symbol, interval: "1m", openTime: end - 60000, closed: true, eventTime: end,
            openPrice: 195, closePrice: 210, highPrice: 211, lowPrice: 194, volume: 2,
          } }) });
        }, { end, symbol: forEquity ? "TSLAUSDT" : symbol, channel: (forEquity ? "equity" : "market") + ".kline" });
      }
      async function verifySingle() {
        assert.equal(await cards.count(), 1);
        assert.equal(await stack.locator(".chart-alert-tools").count(), 0);
        assert.equal(await total.count(), 0);
        assert.equal(await clear.count(), 0);
        assert.equal(await peek.count(), 0);
        assert(await cards.first().getByRole("button", { name: /关闭/ }).isVisible());
        assert.equal((await cards.first().boundingBox()).width, (await stack.boundingBox()).width);
      }
      async function verify(count, sounds) {
        await cards.first().waitFor();
        if (count > 1) await total.filter({ hasText: count + " 次通知" }).waitFor();
        await page.waitForFunction(n => window.peaks.length === n && window.peaks.every(v => v > 0.03), sounds).catch(async cause => {
          console.log(await page.evaluate(() => ({ peaks: window.peaks, active: navigator.userActivation?.hasBeenActive,
            action: document.querySelector(".chart-alert button")?.title })));
          throw cause;
        });
        if (sounds === 1) {
          assert.equal(await page.evaluate(() => window.clips[0].ended), false);
          await cards.first().getByRole("button", { name: "试听信号提示音" }).click();
        }
        await page.waitForFunction(() => window.clips.every(clip => clip.ended));
        const { peaks, clips } = await page.evaluate(() => ({ peaks: window.peaks, clips: window.clips }));
        assert.equal(peaks.length, sounds, "an active clip cannot be layered or restarted");
        assert(clips.every(clip => clip.duration >= 1.95 && clip.duration <= 2.08));
        console.log(symbol, "cards", count, "clips", sounds, "seconds", clips.at(-1).duration.toFixed(3), "peak", peaks.at(-1).toFixed(3));
        assert.equal(await notificationCount(), count);
        assert.equal(await cards.count(), 1, "only the top card is interactive");
        assert.equal(await peek.count(), Math.min(2, count - 1));
        if (count === 1) await verifySingle();
        else assert(await total.isEnabled() && await clear.isVisible());
      }
      const count = equity ? 2 : 4;
      for (let round = 0; round < count; round++) {
        const end = boundary + round * width;
        await closeBar(end);
        if (round === 0 && process.env.NO_GESTURE) {
          const enable = stage.getByRole("button", { name: "点击开启并试听提示音" });
          await enable.waitFor();
          assert.equal(await page.evaluate(() => window.peaks.length), 0);
          await enable.click();
          await page.evaluate(() => { navigator.userActivation.hasBeenActive = true; });
        }
        // The second five-minute equity update closes a pending 3m match in the same batch.
        const expected = equity && round === 1 ? 3 : round + 1;
        await verify(expected, round + 1);
        const card = await cards.first().innerText();
        assert(card.includes(symbol) && card.includes(equity ? "5m" : "15m") && card.includes("做多")
          && card.includes("EMA 双线穿越") && card.includes("210.00"));
        if (process.env.SHOTS && round === 0) await stage.screenshot({ path: process.env.SHOTS + "/single.png" });
        if (!equity && round === 0) feed.push(hit(symbol, end), hit("UNWATCHEDUSDT", end));
        await closeBar(end);
        await page.waitForTimeout(420);
        assert.equal(await notificationCount(), expected, "repeated candle or scan");
        assert.equal(await page.evaluate(() => window.peaks.length), round + 1);
      }
      if (!equity) {
        now = boundary + count * width + 250;
        await page.evaluate(time => { window.marketNow = time; }, now);
        feed.push({ ...hit("ETHUSDT", boundary + count * width), direction: "short", ema21: 199, ema144: 201,
          price: 195, ohlc: { open: 210, close: 195, high: 211, low: 194 } });
        await verify(5, 5);
        assert.match(await cards.first().innerText(), /ETHUSDT[\s\S]*做空[\s\S]*195.00/);
      }
      async function checkAnchor() {
        const box = await stack.boundingBox();
        const pane = await stage.locator(".kline-container canvas").first().boundingBox();
        const removed = await stack.getAttribute("data-promoted") === "true" && !await total.count() ? 94 : 0;
        assert(Math.abs(pane.x + pane.width - box.x - box.width - 10 - removed) <= 2 &&
          Math.abs(pane.y + pane.height - box.y - box.height - 22) < 2,
          "alerts stay in the lower right of the price pane, clear of the lower indicators");
        assert(box.y >= pane.y && box.x + box.width <= pane.x + pane.width);
      }
      const initial = await notificationCount();
      assert((await page.evaluate(() => window.alertAnimations)).includes("chart-alert-enter"),
        "a new signal enters the stack");
      assert.equal((await total.innerText()).trim(), initial + " 次通知");
      const top = await cards.first().boundingBox();
      for (let i = 0; i < 2; i++) {
        const edge = await peek.nth(i).boundingBox();
        assert(Math.abs(edge.y + edge.height - top.y - top.height - (i + 1) * 6) < 1);
        assert(edge.width < top.width);
      }
      if (process.env.SHOTS) await stage.screenshot({ path: process.env.SHOTS + "/collapsed.png" });
      await total.click();
      assert.equal(await cards.count(), initial);
      assert.equal(await peek.count(), 0);
      if (equity) assert.match(await cards.nth(1).innerText(), /3m/);
      const directions = await cards.evaluateAll(items => items.map(el => ({
        label: el.querySelector(".chart-alert-top b").textContent,
        background: getComputedStyle(el).backgroundColor,
        badge: getComputedStyle(el.querySelector(".chart-alert-top b")).color,
      })));
      for (const { label, background, badge } of directions) {
        const [red, green] = background.match(/\d+/g).map(Number);
        assert(label === "做多" ? green > red : red > green, "green for long and red for short");
        assert.equal(badge, background, "direction label matches the card");
      }
      await checkAnchor();
      if (process.env.SHOTS) await stage.screenshot({ path: process.env.SHOTS + "/signal-alerts.png" });
      await total.click();
      assert.equal(await cards.count(), 1);
      await checkAnchor();
      const rect = await stack.boundingBox(), overview = await stage.locator(".stoch-overview").boundingBox();
      assert(rect.y >= overview.y + overview.height, "cards leave overview visible at desktop width");
      let sounds = equity ? count : initial;
      if (!equity) {
        const nav = page.getByRole("navigation", { name: "主导航" });
        await nav.getByRole("button", { name: "美股", exact: true }).click();
        await page.locator(".equity-workspace .kline-stage").waitFor();
        assert.equal(await cards.count(), 0, "digital alerts stay out of equity charts");
        await stage.locator(".kline-loading").waitFor({ state: "hidden" });
        await page.waitForFunction(() => window.testSockets.some(s => s.readyState === 1 && s.subscription?.channel === "equity.kline"));
        await page.waitForTimeout(500);
        await closeBar(boundary + count * width + 300_000, true);
        await verify(1, ++sounds);
        await cards.first().getByRole("button", { name: /关闭/ }).click();
        await stack.waitFor({ state: "hidden" });
        await nav.getByRole("button", { name: "数字", exact: true }).click();
        await stack.waitFor();
        assert.equal(await notificationCount(), initial, "clearing equities preserves digital alerts");
        assert.equal(await page.evaluate(() => window.peaks.length), sounds, "restoring the stack is silent");
      }
      const current = stage.locator(".kline-symbol");
      const period = page.locator(".timeframe.active");
      if (equity) {
        await page.locator(".equity-workspace .market-row").filter({ hasText: "NVDA" }).click();
        await current.filter({ hasText: "NVDA" }).waitFor();
        if (settings.theme === "light") {
          await page.locator(".equity-workspace .market-rail").getByText("添加自选").click();
          await page.getByLabel("取消自选 TSLAUSDT").click();
          await page.getByLabel("关闭添加自选").click();
        }
      }
      await page.locator(".timeframe").filter({ hasText: /^1h$/i }).click();
      await period.filter({ hasText: /^1h$/i }).waitFor();
      await page.setViewportSize({ width: 1050, height: 660 });
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      await checkAnchor();
      const compact = await stack.boundingBox(), readings = await stage.locator(".stoch-overview").boundingBox();
      assert(compact.y >= readings.y + readings.height || compact.x + compact.width <= readings.x, "the collapsed stack leaves compact indicator readings visible");
      if (process.env.SHOTS) await stage.screenshot({ path: process.env.SHOTS + "/compact.png" });
      await total.click();
      assert(await stack.locator(".chart-alert-list").evaluate(el => el.scrollHeight > el.clientHeight));
      const withPreview = sounds + 1;
      await cards.last().getByRole("button", { name: /关闭/ }).click();
      assert.equal(await cards.count(), initial - 1);
      await total.click();
      await cards.first().getByRole("button", { name: "试听信号提示音" }).click();
      await verify(initial - 1, withPreview);
      assert.match(await current.innerText(), equity ? /NVDA/ : /BTC/, "close and preview preserve the current chart");
      assert.match(await period.innerText(), /^1h$/i);
      if (equity && settings.theme === "light") await page.setViewportSize({ width: 1720, height: 850 });
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      const beforeFocus = await cards.first().boundingBox();
      await page.evaluate(() => { window.triangles = []; window.alertAnimations = []; });
      // Hold the target candles until we verify the alert is still available during loading.
      let release;
      const pending = new Promise(resolve => { release = resolve; });
      if (!equity) await page.route(/\/api\/market\/klines\?symbol=ETHUSDT&interval=15m&/, async route => {
        await pending;
        await route.fallback();
      });
      await cards.first().locator(".chart-alert-rule").click();
      await current.filter({ hasText: equity ? "TSLA" : "ETH" }).waitFor();
      await period.filter({ hasText: equity ? /^5m$/i : /^15m$/i }).waitFor();
      if (!equity) {
        await stage.locator(".kline-loading").waitFor();
        assert.equal(await notificationCount(), initial - 1, "pending navigation keeps its alert");
        assert.match(await cards.first().innerText(), /ETHUSDT/);
      }
      release();
      await page.waitForFunction(() => window.triangles.some(t => t.color === "#385bc6"));
      await stage.locator(".chart-widget-notice").waitFor({ state: "hidden" });
      await page.waitForFunction(() => window.alertAnimations.length > 0);
      await stack.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
      const animations = await page.evaluate(() => window.alertAnimations);
      assert(!animations.includes("chart-alert-enter"), "promoting an existing notification must not replay the arrival animation");
      assert(animations.includes("chart-alert-fade") && animations.includes("chart-alert-rise"), "fade in place and lift the next card");
      assert.equal(await notificationCount(), initial - 2, "focus dismisses only the selected alert");
      await checkAnchor();
      const afterFocus = await cards.first().boundingBox();
      assert(Math.abs(afterFocus.x - beforeFocus.x) < 1 && Math.abs(afterFocus.y - beforeFocus.y) < 1
        && Math.abs(afterFocus.width - beforeFocus.width) < 1, "the next card occupies the same slot even from two to one");
      await page.evaluate(() => { window.alertAnimations = []; });
      assert.match(await cards.first().innerText(), equity ? /3m/ : /BTCUSDT/);
      if (equity && settings.theme === "light") {
        assert.equal(await page.locator(".equity-workspace .market-row").filter({ hasText: "TSLA" }).count(), 0,
          "previewing an old alert does not add its symbol back to favorites");
      }
      if (equity) await verifySingle();
      else await total.click();
      const firstTime = await cards.first().locator("time").getAttribute("datetime");
      await cards.nth(equity ? 0 : 1).getByRole("button", { name: /信号 K 线/ }).press("Enter");
      await current.filter({ hasText: equity ? "TSLA" : "BTC" }).waitFor();
      await period.filter({ hasText: equity ? /^3m$/i : /^15m$/i }).waitFor();
      await stage.locator(".chart-widget-notice").waitFor({ state: "hidden" });
      assert.equal(await page.evaluate(() => window.peaks.length), withPreview, "navigation is silent");
      if (equity) {
        await stack.waitFor({ state: "hidden" });
      } else {
        await total.filter({ hasText: "2 次通知" }).waitFor();
        assert.equal(await cards.first().locator("time").getAttribute("datetime"), firstTime,
          "opening an older signal preserves the latest one");
        if (settings.theme === "light") await clear.click();
        else {
          await cards.first().getByRole("button", { name: /关闭/ }).click();
          await verifySingle();
          await cards.first().locator(".chart-alert-data").click();
          await stack.waitFor({ state: "hidden" });
        }
      }
      await page.waitForTimeout(800);
      assert.equal(await stack.count(), 0, "dismissed alerts stay dismissed");
      const repeated = await page.evaluate(() => window.alertAnimations);
      assert(!repeated.includes("chart-alert-enter"), "closing, expanding and keyboard selection do not replay arrival");
      if (equity) assert.deepEqual(repeated, ["chart-alert-fade"], "the final card only fades out");
      assert.equal(await page.evaluate(() => window.peaks.length), withPreview);
      const downloads = await page.evaluate(() => performance.getEntriesByType("resource")
        .filter(entry => /\/sms-tritone-[\w-]+\.m4a$/.test(entry.name)).length);
      assert.equal(downloads, 1, "one cached audio asset for all alerts and previews");
      console.log("Signal alert navigation, scope, tri-tone SMS audio, no overlap, caching, scroll and dismissal passed");
    },
  };
};
