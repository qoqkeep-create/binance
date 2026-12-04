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
assert(!source.includes("row.direction") && !source.includes("row.name") && !source.includes("signal-price"), "Signal rows and chart markers must omit direction, description and displayed price");

const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
const rail = readFileSync(new URL("../src/SignalMarketRail.tsx", import.meta.url), "utf8");
assert(!app.includes("<SignalNotificationButtons") && rail.includes("<SignalNotificationButtons {...notificationActions}"),
  "notification and rule controls must appear only in the market signal rail");

console.log("signal page: scoped structure and unified visual contract passed");
