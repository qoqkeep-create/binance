import type { MarketRow } from "../src/lib/binance.js";
import {
  DEFAULT_SYMBOL_GROUP_ID,
  getSignalDetectionConfig,
  getSignalNotificationConfig,
  isSignalConfigurations,
  isSignalSymbolGroups,
  isValidEchobellUrl,
  normalizeSignalIntervals,
  normalizeSignalSymbolGroups,
  normalizeSignalTargetGroups,
  selectConfiguredSignalTargets,
  selectSignalTargets,
} from "../src/lib/signalConfig.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}

equal(normalizeSignalIntervals(["1d", "15m", "4h", "1h", "4h", "15m"]), ["15m", "1h", "4h", "1d"], "periods must be deduplicated and sorted by duration");
equal(normalizeSignalIntervals(["1d", "5m", null, 60, "1h"]), ["1h", "1d"], "retired 5m is stripped while hourly and daily remain sorted");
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
for (const targetGroups of [undefined, "watchlist", ["all"], ["volume"], [""], [null], [20], new Array(1), Array.from({ length: 25 }, (_, index) => `custom:g${index}`)]) {
  assert(!isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroups } }), "target groups must be an array of up to 24 known entries");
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
equal(getSignalDetectionConfig({}, "ema-pullback"), { intervals: ["15m"], targetGroups: [DEFAULT_SYMBOL_GROUP_ID] }, "another account must start with the default group selected");
for (const configs of [undefined, { "ema-pullback": { intervals: [], targetGroups: ["gainers"] } }, { "ema-pullback": { intervals: ["15m"], targetGroups: ["volume"] } }]) {
  equal(getSignalDetectionConfig(configs, "ema-pullback"), { intervals: ["15m"], targetGroups: [DEFAULT_SYMBOL_GROUP_ID] }, "invalid saved settings must fall back to the default scan group");
}
equal(getSignalDetectionConfig({ unknown: validConfig }, "unknown"), { intervals: ["15m"], targetGroups: [DEFAULT_SYMBOL_GROUP_ID] }, "unknown signal types cannot enable unsupported saved settings");
equal(getSignalDetectionConfig({ "ema-dual-cross": validConfig }, "ema55-stoch-macd"),
  { intervals: ["15m", "1h", "4h", "1d"], targetGroups: ["watchlist"] }, "legacy rules preserve intervals while inheriting saved groups");
equal(getSignalDetectionConfig({ "ema-dual-cross": validConfig, "ema55-stoch-macd": { intervals: ["1h"], targetGroups: [] } }, "ema55-stoch-macd"),
  { intervals: ["1h"], targetGroups: [] }, "an explicit empty selection disables only the legacy signal");
equal(getSignalDetectionConfig({}, "ema-stoch10-macd"), { intervals: ["1h"], targetGroups: [DEFAULT_SYMBOL_GROUP_ID] }, "the active 1H rule defaults to 1h and the default group");
equal(getSignalDetectionConfig({ "ema-dual-cross": validConfig }, "ema-stoch10-macd"), { intervals: ["1h"], targetGroups: ["watchlist"] }, "the active 1H rule inherits saved EMA monitoring groups");
equal(getSignalDetectionConfig({ "ema-stoch10-macd": { intervals: ["15m", "4h"], targetGroups: ["watchlist"] } }, "ema-stoch10-macd"), { intervals: ["1h"], targetGroups: ["watchlist"] }, "saved subsets cannot override the fixed 1h period");
equal(getSignalDetectionConfig({}, "st6-flip-ema55-144"), { intervals: ["3m", "5m", "15m", "1h", "4h", "1d"], targetGroups: [DEFAULT_SYMBOL_GROUP_ID] }, "the active ST6 dual-touch rule defaults to 3m-1d and the default group");
equal(getSignalDetectionConfig({ "ema-dual-cross": validConfig }, "st6-flip-ema55-144"), { intervals: ["3m", "5m", "15m", "1h", "4h", "1d"], targetGroups: ["watchlist"] }, "the active ST6 dual-touch rule inherits saved EMA monitoring groups");
equal(getSignalDetectionConfig({ "st6-flip-ema55-144": { intervals: ["15m", "1h"], targetGroups: ["watchlist"] } }, "st6-flip-ema55-144"), { intervals: ["3m", "5m", "15m", "1h", "4h", "1d"], targetGroups: ["watchlist"] }, "saved subsets cannot override the fixed 3m-1d periods");
equal(getSignalDetectionConfig({ "ema-pullback": { intervals: ["15m"], targetGroups: [] } }, "ema-pullback"), { intervals: ["15m"], targetGroups: [] }, "explicitly unchecking default group must preserve empty selection");
for (const targetGroup of ["watchlist", "top20", "gainers", "losers"]) {
  equal(getSignalDetectionConfig({ "ema-pullback": { intervals: ["1d", "1h", "1h"], targetGroup } }, "ema-pullback"), { intervals: ["1h", "1d"], targetGroups: [] }, "legacy settings must retain periods without automatically selecting their old target group");
}
equal(getSignalDetectionConfig({ "ema-pullback": { intervals: ["4h"], targetGroup: "watchlist", targetGroups: [] } }, "ema-pullback"), { intervals: ["4h"], targetGroups: [] }, "clearing the new selection must take precedence over any legacy group field");
assert(!isSignalConfigurations({ "ema-pullback": { intervals: ["15m"], targetGroup: "watchlist", targetGroups: ["volume"] } }), "a legacy field must not conceal an invalid new group selection");

const all: MarketRow[] = Array.from({ length: 25 }, (_, index) => ({
  symbol: `COIN${index}USDT`, baseAsset: `COIN${index}`, lastPrice: index + 1,
  priceChangePercent: 12 - index, quoteVolume: (index + 1) * 1000,
  highPrice: index + 2, lowPrice: index + 0.5, volume: index + 100, rank: index + 1,
}));
const markets = { all, top20: [all[6], all[2], all[0]] };
const originalAll = all.map((row) => row.symbol);
equal(selectSignalTargets(markets, ["COIN24USDT", "DELISTEDUSDT", "COIN2USDT", "COIN0USDT"], "watchlist").map((row) => row.symbol), ["COIN24USDT", "COIN2USDT", "COIN0USDT"], "watchlist targets must follow saved order and omit unavailable contracts");
equal(selectSignalTargets(markets, [], "watchlist"), [], "an empty watchlist must not scan another market group");
equal(selectSignalTargets(markets, [], "top20"), [], "rankings must stay empty when there are no watchlist entries");
equal(selectSignalTargets({ all: all.map(({ rank, ...row }) => row), top20: [] }, ["COIN2USDT"], "top20"), [], "missing capitalization data must never fall back to volume");
const gainers = selectSignalTargets({ all: [...all].reverse(), top20: [] }, ["COIN2USDT", "COIN0USDT", "COIN24USDT"], "gainers");
const losers = selectSignalTargets(markets, ["COIN2USDT", "COIN13USDT", "COIN24USDT"], "losers");
equal(gainers.map((row) => row.symbol), ["COIN0USDT", "COIN2USDT"], "use only rising watched contracts in the gainers scan");
equal(losers.map((row) => row.symbol), ["COIN24USDT", "COIN13USDT"], "use only falling watched contracts in the losers scan");
equal(all.map((row) => row.symbol), originalAll, "sorting detection targets must not mutate the shared market list");
const tied = { all: [{ ...all[0], priceChangePercent: -1 }, { ...all[1], priceChangePercent: -1 }], top20: [] };
equal(selectSignalTargets(tied, ["COIN0USDT", "COIN1USDT"], "losers").map((row) => row.symbol), ["COIN0USDT", "COIN1USDT"], "equal changes must keep the watchlist order");

const watchlist = ["COIN24USDT", "COIN2USDT"];
equal(selectConfiguredSignalTargets(markets, watchlist, []), [], "no selected group must produce no scan targets");
equal(selectConfiguredSignalTargets(markets, watchlist, ["watchlist", "top20"]).map((row) => row.symbol), watchlist, "group union must preserve selection order and deduplicate overlapping contracts");
equal(selectConfiguredSignalTargets(markets, watchlist, ["top20", "watchlist"]).map((row) => row.symbol), [...watchlist].reverse(), "changing the selected group order must change union order consistently");
equal(selectConfiguredSignalTargets(markets, watchlist, ["watchlist", "watchlist", "top20"]).map((row) => row.symbol), watchlist, "repeated groups must not duplicate scan targets");
const combined = selectConfiguredSignalTargets(markets, watchlist, ["watchlist", "top20", "gainers", "losers"]);
equal(combined.map((row) => row.symbol), watchlist, "automatic ranks cannot collect outside the watchlist");
equal(selectConfiguredSignalTargets(markets, watchlist, []), [], "clearing a previous selection must leave no retained scan targets");
equal(all.map((row) => row.symbol), originalAll, "merging selected groups must not mutate the shared market list");

const normalizedGroups = normalizeSignalSymbolGroups([
  { id: "custom:majors", name: " 主流币 ", symbols: ["COIN1USDT", "INVALID", "COIN1USDT", "COIN3USDT"] },
  { id: "default", name: "改名无效", symbols: ["COIN0USDT"] },
]);
equal(normalizedGroups, [
  { id: "default", name: "默认分组", symbols: ["COIN0USDT"] },
  { id: "custom:majors", name: "主流币", symbols: ["COIN1USDT", "COIN3USDT"] },
], "default group must always stay first with fixed name while custom groups normalize symbols");
equal(normalizeSignalSymbolGroups(undefined), [{ id: "default", name: "默认分组", symbols: [] }], "missing groups must initialize default group");
assert(isSignalSymbolGroups(normalizedGroups), "normalized symbol groups must pass validation");
assert(!isSignalSymbolGroups([{ id: "watchlist", name: "自选", symbols: [] }]), "reserved market IDs cannot be saved as symbol groups");
equal(selectSignalTargets(markets, [], "default", normalizedGroups).map((row) => row.symbol), ["COIN0USDT"], "default group resolves its saved symbols");
equal(selectConfiguredSignalTargets(markets, watchlist, ["default", "custom:majors"], normalizedGroups).map((row) => row.symbol), ["COIN0USDT", "COIN1USDT", "COIN3USDT"], "default and custom groups union in selection order");

console.log("signal configurations: explicit empty defaults, legacy compatibility, multiple group unions, validation, normalization and account isolation passed");

equal(getSignalDetectionConfig({ "ema-dual-cross": validConfig }, "ema-daily-dual-touch"),
  { intervals: ["1d"], targetGroups: ["watchlist"] }, "legacy daily signal preserves group inheritance");
equal(getSignalDetectionConfig({ "ema-daily-dual-touch": { intervals: ["15m"], targetGroups: [] } }, "ema-daily-dual-touch"),
  { intervals: ["15m"], targetGroups: [] }, "explicit empty legacy daily scope");
equal(getSignalDetectionConfig({ "ema-dual-cross": validConfig }, "st-flip-ema55"),
  { intervals: ["3m", "5m"], targetGroups: ["watchlist"] }, "legacy ST6 preserves group inheritance");
const flipConfig = { "st-flip-ema55": { intervals: ["3m", "5m"], targetGroups: [] } };
equal(isSignalConfigurations(flipConfig), true, "ST6 legacy config still tolerated");
equal(getSignalDetectionConfig(flipConfig, "st-flip-ema55"), { intervals: ["15m"], targetGroups: [] }, "ST6 legacy empty opt-out preserved");

equal(getSignalNotificationConfig({}, "ema-stoch10-macd"), {
  app: true,
  web: true,
  echobellMessageEnabled: false,
  echobellMessageUrl: "",
  echobellCallEnabled: false,
  echobellCallUrl: "",
}, "notification channels default to app & web enabled and echobell disabled");
assert(isValidEchobellUrl("https://hook.echobell.one/t/abc_123-XYZ"), "valid EchoBell webhook URL accepted");
assert(!isValidEchobellUrl("https://example.com/t/abc"), "non-EchoBell webhook URL rejected");
assert(!isValidEchobellUrl("https://hook.echobell.one/t/abc?x=1"), "EchoBell URL with query rejected");
assert(isSignalConfigurations({
  "ema-stoch10-macd": {
    intervals: ["1h"],
    targetGroups: ["default"],
    notifications: {
      app: true,
      web: false,
      echobellMessageEnabled: true,
      echobellMessageUrl: "https://hook.echobell.one/t/msg123",
      echobellCallEnabled: false,
      echobellCallUrl: "",
    },
  },
}), "signal config with valid notification settings accepted");
assert(!isSignalConfigurations({
  "ema-stoch10-macd": {
    intervals: ["1h"],
    targetGroups: ["default"],
    notifications: {
      app: true,
      web: true,
      echobellMessageEnabled: true,
      echobellMessageUrl: "https://evil.example/t/msg123",
      echobellCallEnabled: false,
      echobellCallUrl: "",
    },
  },
}), "signal config with invalid EchoBell URL rejected");
