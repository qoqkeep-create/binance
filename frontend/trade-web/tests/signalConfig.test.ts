import type { MarketRow } from "../src/lib/binance.js";
import { getSignalDetectionConfig, isSignalConfigurations, normalizeSignalIntervals, selectSignalTargets } from "../src/lib/signalConfig.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}

equal(normalizeSignalIntervals(["1d", "15m", "4h", "1h", "4h", "15m"]), ["15m", "1h", "4h", "1d"], "periods must be deduplicated and sorted by duration");
equal(normalizeSignalIntervals(["1d", "5m", null, 60, "1h"]), ["1h", "1d"], "only existing signal periods can be selected");
for (const intervals of [undefined, null, [], "1h", ["5m"], {}]) {
  equal(normalizeSignalIntervals(intervals), ["15m"], "normalization must retain at least one supported period");
}

assert(isSignalConfigurations({}), "missing saved signal types must remain valid and use defaults");
for (const targetGroup of ["watchlist", "top20", "gainers", "losers"]) {
  assert(isSignalConfigurations({ "ema-pullback": { intervals: ["4h", "15m", "4h"], targetGroup } }), "each existing market group and unordered supported periods must be accepted");
}
const validConfig = { intervals: ["1h"], targetGroup: "watchlist" };
for (const configs of [undefined, null, [], true, "settings", { unknown: validConfig }, { "ema-pullback": null }, { "ema-pullback": [] }, { "ema-pullback": {} }]) {
  assert(!isSignalConfigurations(configs), "malformed containers and unknown signal types must be rejected");
}
for (const intervals of [undefined, [], ["5m"], ["15m", "5m"], [null], [15], "15m"]) {
  assert(!isSignalConfigurations({ "ema-pullback": { intervals, targetGroup: "watchlist" } }), "saved periods must be a nonempty supported array");
}
for (const targetGroup of [undefined, "all", "volume", "", null, 20]) {
  assert(!isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroup } }), "unknown market groups must be rejected");
}

const saved = { "ema-pullback": { intervals: ["1d", "1h", "1h"], targetGroup: "gainers" } };
const firstAccount = getSignalDetectionConfig(saved, "ema-pullback");
equal(firstAccount, { intervals: ["1h", "1d"], targetGroup: "gainers" }, "saved detection settings must normalize without losing the selected group");
firstAccount.intervals.push("15m");
firstAccount.targetGroup = "losers";
equal(getSignalDetectionConfig(saved, "ema-pullback"), { intervals: ["1h", "1d"], targetGroup: "gainers" }, "editing a draft must not mutate saved settings");
const firstDefaults = getSignalDetectionConfig({}, "ema-pullback");
firstDefaults.intervals.push("4h");
firstDefaults.targetGroup = "top20";
equal(getSignalDetectionConfig({}, "ema-pullback"), { intervals: ["15m"], targetGroup: "watchlist" }, "another account's defaults must not inherit an earlier draft");
for (const configs of [undefined, { "ema-pullback": { intervals: [], targetGroup: "gainers" } }, { "ema-pullback": { intervals: ["15m"], targetGroup: "volume" } }]) {
  equal(getSignalDetectionConfig(configs, "ema-pullback"), { intervals: ["15m"], targetGroup: "watchlist" }, "invalid saved settings must have deterministic defaults");
}
equal(getSignalDetectionConfig({ unknown: validConfig }, "unknown"), { intervals: ["15m"], targetGroup: "watchlist" }, "unknown signal types cannot enable unsupported saved settings");

const all: MarketRow[] = Array.from({ length: 25 }, (_, index) => ({
  symbol: `COIN${index}USDT`, baseAsset: `COIN${index}`, lastPrice: index + 1,
  priceChangePercent: 12 - index, quoteVolume: (index + 1) * 1000,
  highPrice: index + 2, lowPrice: index + 0.5, volume: index + 100,
}));
const markets = { all, top20: [all[6], all[2], all[0]] };
const originalAll = all.map((row) => row.symbol);
equal(selectSignalTargets(markets, ["COIN24USDT", "DELISTEDUSDT", "COIN2USDT", "COIN0USDT"], "watchlist").map((row) => row.symbol), ["COIN24USDT", "COIN2USDT", "COIN0USDT"], "watchlist targets must follow saved order and omit unavailable contracts");
equal(selectSignalTargets(markets, [], "watchlist"), [], "an empty watchlist must not scan another market group");
assert(selectSignalTargets(markets, [], "top20") === markets.top20, "capitalization targets must directly reuse the supplied cap list regardless of volume");
equal(selectSignalTargets({ all, top20: [] }, [], "top20"), [], "missing capitalization data must never fall back to volume");
const gainers = selectSignalTargets({ all: [...all].reverse(), top20: [] }, [], "gainers");
const losers = selectSignalTargets(markets, [], "losers");
equal(gainers.map((row) => row.symbol), originalAll, "gainers must sort the complete market list by descending price change");
equal(losers.map((row) => row.symbol), [...originalAll].reverse(), "losers must sort the complete market list by ascending price change");
assert(gainers.length === 25 && losers.length === 25, "change rankings must preserve the market screen's complete list beyond twenty contracts");
equal(all.map((row) => row.symbol), originalAll, "sorting detection targets must not mutate the shared market list");
const tied = { all: [{ ...all[0], priceChangePercent: 0 }, { ...all[1], priceChangePercent: 0 }], top20: [] };
equal(selectSignalTargets(tied, [], "losers").map((row) => row.symbol), ["COIN0USDT", "COIN1USDT"], "equal changes must keep the market list's stable order");

console.log("signal configurations: defaults, validation, period normalization, account isolation and market target semantics passed");
