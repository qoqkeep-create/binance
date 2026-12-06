import type { MarketRow } from "../src/lib/binance.js";
import { getSignalDetectionConfig, isSignalConfigurations, normalizeSignalIntervals, normalizeSignalTargetGroups, selectConfiguredSignalTargets, selectSignalTargets } from "../src/lib/signalConfig.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}

equal(normalizeSignalIntervals(["1d", "15m", "4h", "1h", "4h", "15m"]), ["15m", "1h", "4h", "1d"], "periods must be deduplicated and sorted by duration");
equal(normalizeSignalIntervals(["1d", "5m", null, 60, "1h"]), ["5m", "1h", "1d"], "the new period is sorted before hourly and daily");
for (const intervals of [undefined, null, [], "1h", ["3m"], {}]) {
  equal(normalizeSignalIntervals(intervals), ["15m"], "normalization must retain at least one supported period");
}
equal(normalizeSignalTargetGroups(["losers", "watchlist", "losers", null, "all", "top20", "gainers", "watchlist"]), ["losers", "watchlist", "top20", "gainers"], "group normalization must filter unknown values and deduplicate in selected order");
for (const groups of [undefined, null, [], "watchlist", ["all"], {}]) {
  equal(normalizeSignalTargetGroups(groups), [], "group normalization must never choose an unconfigured target");
}

assert(isSignalConfigurations({}), "missing saved signal types must remain valid and use defaults");
const independentTypes = { "ema-pullback": { intervals: ["1h"], targetGroups: ["watchlist"] }, "st-ema-wick-pullback": { intervals: ["4h"], targetGroups: ["gainers"] } };
assert(isSignalConfigurations(independentTypes), "both signal rules must be valid saved preference keys");
equal(getSignalDetectionConfig(independentTypes, "st-ema-wick-pullback"), { intervals: ["4h"], targetGroups: ["gainers"] }, "second-rule settings must be isolated from the original signal rule");
for (const targetGroup of ["watchlist", "top20", "gainers", "losers"]) {
  assert(isSignalConfigurations({ "ema-pullback": { intervals: ["4h", "15m", "4h"], targetGroups: [targetGroup] } }), "each existing market group and unordered supported periods must be accepted");
  assert(isSignalConfigurations({ "ema-pullback": { intervals: ["4h", "15m"], targetGroup } }), "existing single-group settings must remain readable");
}
assert(isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroups: [] } }), "zero selected target groups must be a valid explicit configuration");
assert(isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroups: ["watchlist", "top20", "gainers", "losers"] } }), "all four target groups must be supported together");
const validConfig = { intervals: ["1h"], targetGroups: ["watchlist"] };
for (const configs of [undefined, null, [], true, "settings", { unknown: validConfig }, { "ema-pullback": null }, { "ema-pullback": [] }, { "ema-pullback": {} }]) {
  assert(!isSignalConfigurations(configs), "malformed containers and unknown signal types must be rejected");
}
for (const intervals of [undefined, [], ["3m"], ["15m", "3m"], [null], [15], new Array(1), "15m"]) {
  assert(!isSignalConfigurations({ "ema-pullback": { intervals, targetGroups: ["watchlist"] } }), "saved periods must be a nonempty supported array");
}
for (const targetGroups of [undefined, "watchlist", ["all"], ["volume"], [""], [null], [20], new Array(1), ["watchlist", "top20", "gainers", "losers", "watchlist"]]) {
  assert(!isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroups } }), "target groups must be an array of zero to four known entries");
}
for (const targetGroup of [undefined, "all", "volume", "", null, 20]) {
  assert(!isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroup } }), "invalid legacy market groups must be rejected");
}

const saved = { "ema-pullback": { intervals: ["1d", "1h", "1h"], targetGroups: ["gainers", "watchlist", "gainers", "top20"] } };
const firstAccount = getSignalDetectionConfig(saved, "ema-pullback");
equal(firstAccount, { intervals: ["1h", "1d"], targetGroups: ["gainers", "watchlist", "top20"] }, "saved groups must be deduplicated in their selected order");
firstAccount.intervals.push("15m");
firstAccount.targetGroups.push("losers");
equal(getSignalDetectionConfig(saved, "ema-pullback"), { intervals: ["1h", "1d"], targetGroups: ["gainers", "watchlist", "top20"] }, "editing either draft array must not mutate saved settings");
const firstDefaults = getSignalDetectionConfig({}, "ema-pullback");
firstDefaults.intervals.push("4h");
firstDefaults.targetGroups.push("top20");
equal(getSignalDetectionConfig({}, "ema-pullback"), { intervals: ["15m"], targetGroups: [] }, "another account must start with no targets selected");
for (const configs of [undefined, { "ema-pullback": { intervals: [], targetGroups: ["gainers"] } }, { "ema-pullback": { intervals: ["15m"], targetGroups: ["volume"] } }]) {
  equal(getSignalDetectionConfig(configs, "ema-pullback"), { intervals: ["15m"], targetGroups: [] }, "invalid saved settings must not select any scan group");
}
equal(getSignalDetectionConfig({ unknown: validConfig }, "unknown"), { intervals: ["15m"], targetGroups: [] }, "unknown signal types cannot enable unsupported saved settings");
equal(getSignalDetectionConfig({}, "st-ema144-touch"), { intervals: ["5m", "15m", "1h", "4h", "1d"], targetGroups: [] }, "the current rule enables its five fixed periods without selecting any target");
equal(getSignalDetectionConfig({ "st-ema144-touch": validConfig }, "st-ema144-touch"), { intervals: ["5m", "15m", "1h", "4h", "1d"], targetGroups: ["watchlist"] }, "saved subsets cannot narrow a fixed rule");
for (const targetGroup of ["watchlist", "top20", "gainers", "losers"]) {
  equal(getSignalDetectionConfig({ "ema-pullback": { intervals: ["1d", "1h", "1h"], targetGroup } }, "ema-pullback"), { intervals: ["1h", "1d"], targetGroups: [] }, "legacy settings must retain periods without automatically selecting their old target group");
}
equal(getSignalDetectionConfig({ "ema-pullback": { intervals: ["4h"], targetGroup: "watchlist", targetGroups: [] } }, "ema-pullback"), { intervals: ["4h"], targetGroups: [] }, "clearing the new selection must take precedence over any legacy group field");
assert(!isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroup: "watchlist", targetGroups: ["volume"] } }), "a legacy field must not conceal an invalid new group selection");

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
equal(gainers.map((row) => row.symbol), originalAll.slice(0, 12), "use only rising contracts in the gainers scan");
equal(losers.map((row) => row.symbol), originalAll.slice(13).reverse(), "use only falling contracts in the losers scan");
equal(all.map((row) => row.symbol), originalAll, "sorting detection targets must not mutate the shared market list");
const tied = { all: [{ ...all[0], priceChangePercent: -1 }, { ...all[1], priceChangePercent: -1 }], top20: [] };
equal(selectSignalTargets(tied, [], "losers").map((row) => row.symbol), ["COIN0USDT", "COIN1USDT"], "equal changes must keep the market list's stable order");

const watchlist = ["COIN24USDT", "COIN2USDT"];
equal(selectConfiguredSignalTargets(markets, watchlist, []), [], "no selected group must produce no scan targets");
equal(selectConfiguredSignalTargets(markets, watchlist, ["watchlist", "top20"]).map((row) => row.symbol), ["COIN24USDT", "COIN2USDT", "COIN6USDT", "COIN0USDT"], "group union must preserve selection order and deduplicate overlapping contracts");
equal(selectConfiguredSignalTargets(markets, watchlist, ["top20", "watchlist"]).map((row) => row.symbol), ["COIN6USDT", "COIN2USDT", "COIN0USDT", "COIN24USDT"], "changing the selected group order must change union order consistently");
equal(selectConfiguredSignalTargets(markets, watchlist, ["watchlist", "watchlist", "top20"]).map((row) => row.symbol), ["COIN24USDT", "COIN2USDT", "COIN6USDT", "COIN0USDT"], "repeated groups must not duplicate scan targets");
const combined = selectConfiguredSignalTargets(markets, watchlist, ["watchlist", "top20", "gainers", "losers"]);
equal(combined.map((row) => row.symbol), ["COIN24USDT", "COIN2USDT", "COIN6USDT", "COIN0USDT", ...originalAll.slice(0, 12).filter((symbol) => !["COIN2USDT", "COIN6USDT", "COIN0USDT"].includes(symbol)), ...originalAll.slice(13, 24).reverse()], "rising and falling groups combine without duplicates and omit an unselected flat contract");
const capVersion = { ...all[2], lastPrice: 999 };
assert(selectConfiguredSignalTargets({ all, top20: [capVersion] }, ["COIN2USDT"], ["top20", "watchlist"])[0] === capVersion, "overlap must retain the first selected group's market row");
equal(selectConfiguredSignalTargets(markets, watchlist, []), [], "clearing a previous selection must leave no retained scan targets");
equal(all.map((row) => row.symbol), originalAll, "merging selected groups must not mutate the shared market list");

console.log("signal configurations: explicit empty defaults, legacy compatibility, multiple group unions, validation, normalization and account isolation passed");
