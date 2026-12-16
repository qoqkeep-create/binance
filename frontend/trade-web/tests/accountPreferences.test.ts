import { acknowledgePreferencePatch, mergePreferenceSettings, preferencePatch, sanitizeSettings } from "../src/lib/account.js";

function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} != ${JSON.stringify(expected)}`);
}

const equity = preferencePatch("equityChart", { interval: "15m", studies: [] }, { interval: "5m", studies: [] });
equal(equity, { equityChart: { interval: "5m" } }, "equity interval patch is isolated");
equal(mergePreferenceSettings({ chart: { interval: "3m" }, equityChart: { studies: [] } }, equity),
  { chart: { interval: "3m" }, equityChart: { studies: [], interval: "5m" } }, "separate chart settings");
equal(acknowledgePreferencePatch({ chart: { interval: "3m" }, equityChart: { interval: "5m", studies: [] } }, equity),
  { chart: { interval: "3m" }, equityChart: { studies: [] } }, "equity save acknowledges only its own fields");
const local = preferencePatch("chart", { interval: "15", timeFrame: "2d" }, { interval: "240", timeFrame: "2d" });
equal(local, { chart: { interval: "240" } }, "changing interval does not dirty unchanged chart fields");
equal(preferencePatch("chart", { interval: "15" }, { interval: "15" }), {}, "unchanged defaults produce no patch");
equal(mergePreferenceSettings({ theme: "light", chart: { interval: "15", timeFrame: "1y" } }, local),
  { theme: "light", chart: { interval: "240", timeFrame: "1y" } }, "conflict retry preserves remote timeFrame and unrelated keys");
equal(mergePreferenceSettings({ chart: { interval: "240" } }, { chart: { timeFrame: "6M" } }),
  { chart: { interval: "240", timeFrame: "6M" } }, "pending chart changes coalesce without replacing previous fields");
equal(acknowledgePreferencePatch({ theme: "dark", chart: { interval: "60", timeFrame: "6M" } }, { theme: "dark", chart: { interval: "240" } }),
  { chart: { interval: "60", timeFrame: "6M" } }, "an in-flight acknowledgment retains newer chart values");
equal(acknowledgePreferencePatch({ chart: { interval: "240", timeFrame: "6M" } }, { chart: { interval: "240" } }),
  { chart: { timeFrame: "6M" } }, "acknowledgment clears only fields sent by the request");
equal(acknowledgePreferencePatch({ marketQuery: "SOL", chart: { interval: "60" } }, { marketQuery: "SOL", chart: { interval: "60" } }), {}, "successful write drains matching pending fields");
equal(sanitizeSettings({ theme: "dark", userId: "other", session: "secret", password: "private" }), { theme: "dark" }, "only preference keys are accepted");
equal(sanitizeSettings({ skipCloseConfirmation: false }), { skipCloseConfirmation: false }, "an explicit uncheck survives reading settings");
equal(acknowledgePreferencePatch({ skipCloseConfirmation: false }, { skipCloseConfirmation: true }), { skipCloseConfirmation: false },
  "an older save cannot clear a newer uncheck");
const signalPatch = preferencePatch("signalConfigs", { "ema-pullback": { intervals: ["15m"], targetGroup: "watchlist" } }, { "ema-pullback": { intervals: ["15m", "4h"], targetGroup: "watchlist" } });
equal(signalPatch, { signalConfigs: { "ema-pullback": { intervals: ["15m", "4h"] } } }, "period changes do not overwrite another device's selected targets");
equal(mergePreferenceSettings({ signalConfigs: { "ema-pullback": { intervals: ["15m"], targetGroup: "top20" } } }, signalPatch), { signalConfigs: { "ema-pullback": { intervals: ["15m", "4h"], targetGroup: "top20" } } }, "retry merges remote targets with local periods");
equal(acknowledgePreferencePatch({ signalConfigs: { "ema-pullback": { intervals: ["1h"], targetGroup: "gainers" } } }, { signalConfigs: { "ema-pullback": { intervals: ["15m"], targetGroup: "gainers" } } }), { signalConfigs: { "ema-pullback": { intervals: ["1h"] } } }, "an older signal save cannot clear newer period edits");
equal(acknowledgePreferencePatch(signalPatch, signalPatch), {}, "successful signal save drains matching dirty fields");
equal(preferencePatch("signalConfigs", { "ema-pullback": { intervals: ["15m"], targetGroups: ["watchlist"] } }, { "ema-pullback": { intervals: ["15m"], targetGroups: [] } }), { signalConfigs: { "ema-pullback": { targetGroups: [] } } }, "clearing every manual scan group must send an explicit empty list");
equal(mergePreferenceSettings({ signalConfigs: { "ema-pullback": { intervals: ["4h"], targetGroups: ["top20"] } } }, { signalConfigs: { "ema-pullback": { targetGroups: [] } } }), { signalConfigs: { "ema-pullback": { intervals: ["4h"], targetGroups: [] } } }, "a remote period edit survives clearing target groups");
equal(acknowledgePreferencePatch({ signalConfigs: { "ema-pullback": { targetGroups: ["watchlist", "top20"] } } }, { signalConfigs: { "ema-pullback": { targetGroups: ["watchlist"] } } }), { signalConfigs: { "ema-pullback": { targetGroups: ["watchlist", "top20"] } } }, "an old acknowledgment cannot drop a newly added group");
const note = { text: "先看计划", color: "#00A88F", weight: 600 };
const notePatch = preferencePatch("chartNote", undefined, note);
equal(sanitizeSettings({ ...notePatch, userId: "other" }), { chartNote: note }, "private note survives preference loading");
equal(mergePreferenceSettings(notePatch, { chart: { interval: "3m" } }).chartNote, note, "interval changes preserve the note");
const edited = { chartNote: { ...note, additional: ["再做决定", "耐心等待"] } };
equal(mergePreferenceSettings(notePatch, edited), edited, "private lines and style sync as one preference");
equal(mergePreferenceSettings(edited, notePatch), notePatch, "saving one line removes previous additional lines");
equal(acknowledgePreferencePatch(edited, notePatch), edited, "an old save cannot clear a newer note");
equal(acknowledgePreferencePatch(notePatch, notePatch), {}, "a confirmed note clears its pending write");
console.log("Account preference merge tests passed");
