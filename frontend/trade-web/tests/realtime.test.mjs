import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = readFileSync(join(root, "src/lib/realtime.ts"), "utf8");

if (!source.includes('type SocketKind = "ticker" | "kline"')) {
  throw new Error("realtime client must model separate ticker and kline sockets");
}
if (!source.includes('private sockets: Record<SocketKind, SocketState>')) {
  throw new Error("realtime client must own independent socket state");
}
if (!source.includes('channel: `${this.scope}.ticker.batch`') || !source.includes('channel: `${this.scope}.kline`')
  || !source.includes('scope: "market" | "equity" = "market"')) {
  throw new Error("ticker and kline subscriptions must remain explicit");
}
if (!source.includes('this.klineSequences.clear()')) {
  throw new Error("reconnect must reset kline sequence state");
}
if (!source.includes('type: "gap"')) {
  throw new Error("closed kline sequence gaps must be surfaced to the chart");
}
if (!source.includes("closedKlineSequences") || !source.includes("closedSequence")) {
  throw new Error("closed kline sequence gaps must use a separate closedSequence field while preserving global ordering");
}
if (!source.includes("accountApi.wsTicket()") || !source.includes("forceRefreshAuth")) {
  throw new Error("realtime client must prefer single-use WS ticket auth and force-refresh after handshake rejection");
}
if (!source.includes("ACTIVITY_TIMEOUT_MS") || !source.includes("visibilitychange")) {
  throw new Error("realtime client must include half-open watchdog timeout and online/visibility recovery");
}
if (!source.includes("scheduleRestFallback") || !source.includes('source: "rest"')) {
  throw new Error("realtime client must degrade to REST polling when WS stays disconnected");
}

console.log("realtime transport contract checks passed");

