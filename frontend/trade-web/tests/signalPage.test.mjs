import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/SignalPage.tsx", import.meta.url)), "utf8");
const styles = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

assert(source.includes('<div className="signal-layout">') && source.includes('<aside className="signal-rail">') && source.includes('<main className="signal-main"'), "Signal page must retain the left rail and right main structure");
assert(/: preview \? \(\s*<KlineChart\b/.test(source) && source.includes("theme={theme} showTradeLevels={false}"), "Verification must render the themed market chart directly without live trade overlays");
assert(styles.includes(".signal-page .signal-layout") && styles.includes(".signal-page .signal-rail") && styles.includes(".signal-page .signal-main"), "Signal page styles must be scoped to avoid insight-panel collisions");
assert(styles.includes(".signal-page .signal-row { display: grid") && styles.includes(".signal-page .signal-row { display: grid") && styles.includes("margin-top: 0"), "Signal list rows must use the compact unified grid style");
assert(styles.includes(".signal-page .signal-chip") && styles.includes("font: 500 11px/1 var(--font-ui)") && styles.includes(".signal-page .signal-chip.active"), "Signal controls must use the shared compact type scale and green active state");
assert(source.includes('<div className="signal-verify-signal">') && source.includes('className="signal-verify-dropdown-trigger" aria-haspopup="listbox" aria-expanded={open} aria-label="验证信号"'),
  "The verification signal caption and field padding must not activate the named listbox button");
assert(!source.includes("row.direction") && !source.includes("row.name") && !source.includes("signal-price"), "Signal rows and chart markers must omit direction, description and displayed price");

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const rail = readFileSync(new URL("../src/SignalMarketRail.tsx", import.meta.url), "utf8");
assert(!app.includes("<SignalNotificationButtons") && rail.includes("<SignalNotificationButtons {...notificationActions}"),
  "notification and rule controls must appear only in the market signal rail");

const archive = readFileSync(new URL("../src/SignalArchive.tsx", import.meta.url), "utf8");
const notifier = readFileSync(new URL("../src/useSignalNotifier.ts", import.meta.url), "utf8");
assert(source.includes('["verify", "单币验证"]') && source.includes('["archive", "全市场历史"]') && source.includes('v1Path("/signal/history")'),
  "the single-symbol verification and all-market archive must remain distinct destinations");
assert(!rail.includes("signal-archive-shortcut") && !rail.includes("最近/观察列表") && app.includes('setSignalView("archive")') && archive.includes("showTradeLevels={false}"),
  "the market rail omits the archive shortcut and watch tab while the isolated archive page keeps trade tools hidden");
assert(!/usePreference|useSignalNotifier|tradeApi|fetchRecentSignals|signalWatchlist/.test(archive) && !notifier.includes("fetchSignalArchive"),
  "archive results cannot enter live alerts, watchlists, or trade actions");

const detector = readFileSync(new URL("../../../server/signal_engine/ema_cross.py", import.meta.url), "utf8");
const signalReader = readFileSync(new URL("../src/lib/signals.ts", import.meta.url), "utf8");
const emittedVersion = detector.match(/^RULE_VERSION = "(\d+)"$/m)?.[1];
const displayedVersion = signalReader.match(/^export const EMA_CROSS_VERSION = "(\d+)";$/m)?.[1];
assert(emittedVersion !== undefined && emittedVersion === displayedVersion,
  "The Web validator must accept the current rule version emitted by the signal API");

const tradeApi = readFileSync(new URL("../src/lib/tradeApi.ts", import.meta.url), "utf8");
assert(!/ExternalSignals|EXTERNAL_TYPE|外部信号|source=external/.test(rail + app + tradeApi),
  "Web must not offer or request external signals");
assert(rail.includes("<SignalLayerButton") && !source.includes("<SignalLayerButton"),
  "only the market signal rail offers chart toggles, configuration rows select a rule");

assert(!source.includes("日本行情探测机"), "Japan probe notice must be removed from signal page rail");
const configSrc = readFileSync(new URL("../src/SignalConfiguration.tsx", import.meta.url), "utf8");
const groupsDialogSrc = readFileSync(new URL("../src/SignalSymbolGroupsDialog.tsx", import.meta.url), "utf8");
assert(configSrc.includes("SignalSymbolGroupsDialog") && configSrc.includes("币种分组") && groupsDialogSrc.includes("默认分组") && groupsDialogSrc.includes("新建分组名称"),
  "Signal configuration must expose symbol group management with default group and custom group creation");

console.log("signal page: scoped structure and unified visual contract passed");
