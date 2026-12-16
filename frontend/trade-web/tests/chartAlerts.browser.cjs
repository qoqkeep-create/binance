// Drive the actual chart collector and Web Audio graph. No live accounts or OS notifications.
const assert = require("node:assert/strict");
const quarter = 900_000;

exports.setup = async function setup(page, settings, equity) {
  const boundary = Math.floor(Date.now() / quarter) * quarter + (equity ? 300_000 : quarter);
  let now = boundary - 10_000;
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
  feed.push(hit("ETHUSDT", boundary - quarter));
  return {
    get now() { return now; },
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
      await page.waitForFunction(channel => window.testSockets.some(s => s.subscription?.channel === channel),
        (equity ? "equity" : "market") + ".kline");
      if (!process.env.NO_GESTURE) await page.locator(".brand-lockup").click();
      await page.waitForTimeout(500);
      assert.equal(await cards.count(), 0, "no alert on startup");
      assert(!equity ? polls > 0 : polls === 0, "market-scoped polling");
      async function closeBar(end) {
        now = end + 250;
        await page.evaluate(({ end, symbol, channel }) => {
          window.marketNow = end + 250;
          const socket = window.testSockets.find(s => s.readyState === 1 && s.subscription?.channel === channel);
          socket.onmessage({ data: JSON.stringify({ type: "event", channel, data: {
            symbol, interval: "1m", openTime: end - 60000, closed: true, eventTime: end,
            openPrice: 195, closePrice: 210, highPrice: 211, lowPrice: 194, volume: 2,
          } }) });
        }, { end, symbol, channel: (equity ? "equity" : "market") + ".kline" });
      }
      async function verify(count, sounds) {
        await page.waitForFunction(n => document.querySelectorAll(".chart-alert").length === n, count).catch(async cause => {
          console.log(await cards.allInnerTexts());
          throw cause;
        });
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
        assert.equal(await cards.count(), count);
      }
      const count = equity ? 2 : 3;
      for (let round = 0; round < count; round++) {
        const end = boundary + round * width;
        await closeBar(end);
        if (round === 0 && process.env.NO_GESTURE) {
          const enable = stage.getByRole("button", { name: "点击开启并试听提示音" });
          await enable.waitFor();
          assert.equal(await page.evaluate(() => window.peaks.length), 0);
          await enable.click();
        }
        // The second five-minute equity update closes a pending 3m match in the same batch.
        const expected = equity && round === 1 ? 3 : round + 1;
        await verify(expected, round + 1);
        if (expected === 3 && equity) assert.match(await cards.nth(1).innerText(), /3m/);
        const card = await cards.first().innerText();
        assert(card.includes(symbol) && card.includes(equity ? "5m" : "15m") && card.includes("做多")
          && card.includes("EMA 双线穿越") && card.includes("210.00"));
        if (!equity && round === 0) feed.push(hit(symbol, end), hit("UNWATCHEDUSDT", end));
        await closeBar(end);
        await page.waitForTimeout(420);
        assert.equal(await cards.count(), expected, "repeated candle or scan");
        assert.equal(await page.evaluate(() => window.peaks.length), round + 1);
      }
      if (!equity) {
        now = boundary + 3 * width + 250;
        await page.evaluate(time => { window.marketNow = time; }, now);
        feed.push({ ...hit("ETHUSDT", boundary + 3 * width), direction: "short", ema21: 199, ema144: 201,
          price: 195, ohlc: { open: 210, close: 195, high: 211, low: 194 } });
        await verify(4, 4);
        assert.match(await cards.first().innerText(), /ETHUSDT[\s\S]*做空[\s\S]*195.00/);
      }
      assert(await stack.evaluate(el => Math.abs(el.getBoundingClientRect().y - el.closest(".kline-stage").getBoundingClientRect().y) < 1));
      if (process.env.SHOTS) await stage.screenshot({ path: process.env.SHOTS + "/signal-alerts.png" });
      const rect = await stack.boundingBox(), overview = await stage.locator(".stoch-overview").boundingBox();
      assert(rect.x + rect.width <= overview.x, "cards leave overview visible at desktop width");
      if (!equity) {
        const nav = page.getByRole("navigation", { name: "主导航" });
        await nav.getByRole("button", { name: "美股", exact: true }).click();
        await page.locator(".equity-workspace .kline-stage").waitFor();
        assert.equal(await cards.count(), 0, "digital alerts stay out of equity charts");
        await nav.getByRole("button", { name: "数字", exact: true }).click();
        await stack.waitFor();
        assert.equal(await cards.count(), 4, "pending alerts survive navigation");
        assert.equal(await page.evaluate(() => window.peaks.length), 4, "restoring the stack is silent");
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
      if (!equity) assert(await stack.evaluate(el => el.scrollHeight > el.clientHeight));
      const initial = await cards.count();
      const withPreview = (equity ? count : initial) + 1;
      await cards.last().getByRole("button", { name: /关闭/ }).click();
      assert.equal(await cards.count(), initial - 1);
      await cards.first().getByRole("button", { name: "试听信号提示音" }).click();
      await verify(initial - 1, withPreview);
      assert.match(await current.innerText(), equity ? /NVDA/ : /BTC/, "close and preview preserve the current chart");
      assert.match(await period.innerText(), /^1h$/i);
      await page.evaluate(() => { window.triangles = []; });
      await cards.first().locator(".chart-alert-rule").click();
      await current.filter({ hasText: equity ? "TSLA" : "ETH" }).waitFor();
      await period.filter({ hasText: equity ? /^5m$/i : /^15m$/i }).waitFor();
      await page.waitForFunction(() => window.triangles.some(t => t.color === "#385bc6"));
      await stage.locator(".chart-widget-notice").waitFor({ state: "hidden" });
      assert.equal(await cards.count(), initial - 1, "opening a signal leaves it in the stack");
      if (equity && settings.theme === "light") {
        assert.equal(await page.locator(".equity-workspace .market-row").filter({ hasText: "TSLA" }).count(), 0,
          "previewing an old alert does not add its symbol back to favorites");
      }
      await cards.nth(1).getByRole("button", { name: /信号 K 线/ }).press("Enter");
      await current.filter({ hasText: equity ? "TSLA" : "BTC" }).waitFor();
      await period.filter({ hasText: equity ? /^3m$/i : /^15m$/i }).waitFor();
      await stage.locator(".chart-widget-notice").waitFor({ state: "hidden" });
      assert.equal(await page.evaluate(() => window.peaks.length), withPreview, "navigation is silent");
      for (let i = 1; i < initial; i++) await cards.first().getByRole("button", { name: /关闭/ }).click();
      await page.waitForTimeout(800);
      assert.equal(await stack.count(), 0, "dismissed alerts stay dismissed");
      assert.equal(await page.evaluate(() => window.peaks.length), withPreview);
      const downloads = await page.evaluate(() => performance.getEntriesByType("resource")
        .filter(entry => /\/heaven-[\w-]+\.mp3$/.test(entry.name)).length);
      assert.equal(downloads, 1, "one cached audio asset for all alerts and previews");
      console.log("Signal alert navigation, scope, Heaven audio, no overlap, caching, scroll and dismissal passed");
    },
  };
};
