import { fetchRecentSignals, signalIdentity, signalsWithinRetentionWindow, type SignalRow } from "./signals.js";
import { getSignalDetectionConfig, selectConfiguredSignalTargets } from "./signalConfig.js";
import type { MarketRow } from "./binance.js";

export interface SignalNotifyScope {
  intervals: string[];
  symbols: Set<string>;
}

export const NOTIFY_PREF_EVENT = "trade-web-signal-notify-pref";
export const NOTIFY_POLL_MS = 30_000;
/** Rows first seen on a fresh page load only notify when they fired within this window. */
export const BOOTSTRAP_FRESH_MS = 30 * 60 * 1000;
/** 通知候选预过滤窗口保持 4 小时，独立于列表 3 天保留，避免放宽后对旧信号刷屏。 */
const NOTIFY_FRESH_WINDOW_MS = 4 * 60 * 60 * 1000;
const PREF_KEY = "trade-web.signalNotify.enabled";
const SEEN_KEY = "trade-web.signalNotify.seen";
const SEEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SEEN_LIMIT = 2000;
const TAB_LOCK = "trade-web-signal-notify";

export function buildSignalScopes(configs: unknown, markets: { all: MarketRow[]; top20: MarketRow[] }, watchlistSymbols: readonly string[], types: readonly string[]): Map<string, SignalNotifyScope> {
  const scopes = new Map<string, SignalNotifyScope>();
  for (const type of types) {
    const config = getSignalDetectionConfig(configs, type);
    if (!config.targetGroups.length) continue;
    scopes.set(type, { intervals: config.intervals, symbols: new Set(selectConfiguredSignalTargets(markets, watchlistSymbols, config.targetGroups).map((row) => row.symbol)) });
  }
  return scopes;
}

export function notifyIntervalKey(scopes: ReadonlyMap<string, SignalNotifyScope>): string {
  return [...new Set([...scopes.values()].flatMap((scope) => scope.intervals))].join(",");
}

/** Stable across ticker price flushes so the polling effect does not restart every 500ms. */
export function notifyScopeKey(scopes: ReadonlyMap<string, SignalNotifyScope>): string {
  return [...scopes.entries()].map(([type, scope]) => `${type}:${scope.intervals.join(",")}:${[...scope.symbols].sort().join(",")}`).join("|");
}

export function inNotifyScope(row: SignalRow, scopes: ReadonlyMap<string, SignalNotifyScope>): boolean {
  const scope = scopes.get(row.signal_type);
  return !!scope && scope.intervals.includes(row.interval) && scope.symbols.has(row.symbol);
}

export function computeNotifyRows(rows: readonly SignalRow[], seen: ReadonlySet<string>, now: number, bootstrap: boolean, freshWindowMs = BOOTSTRAP_FRESH_MS): SignalRow[] {
  return rows
    .filter((row) => !seen.has(signalIdentity(row)) && (!bootstrap || now - row.trigger_time <= freshWindowMs))
    .sort((a, b) => a.trigger_time - b.trigger_time || signalIdentity(a).localeCompare(signalIdentity(b)));
}

export function pruneSeen(entries: Readonly<Record<string, number>>, now: number, ttlMs = SEEN_TTL_MS, limit = SEEN_LIMIT): Record<string, number> {
  const kept = Object.entries(entries).filter(([, seenAt]) => typeof seenAt === "number" && now - seenAt <= ttlMs);
  return Object.fromEntries(kept.sort((a, b) => a[1] - b[1]).slice(-limit));
}

export function formatNotifyTitle(row: SignalRow): string {
  const interval = row.interval === "1d" ? "1D" : row.interval;
  return `新信号 · ${row.symbol} ${interval} ${row.name}`;
}

export function formatNotifyBody(row: SignalRow, now: number): string {
  const time = new Date(row.trigger_time).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const parts = [row.direction === "short" ? "做空" : "做多", `触发价 ${row.price}`, time];
  const grades = row.grade_labels?.length ? row.grade_labels.join("/") : row.grade_label;
  if (grades) parts.splice(1, 0, `评级 ${grades}`);
  return parts.join(" · ");
}

const hasStorage = () => typeof localStorage !== "undefined";

export function readNotifyEnabled(): boolean {
  try {
    return hasStorage() && localStorage.getItem(PREF_KEY) === "on";
  } catch {
    return false;
  }
}

export function writeNotifyEnabled(on: boolean): void {
  try {
    if (hasStorage()) localStorage.setItem(PREF_KEY, on ? "on" : "off");
  } catch {
    // The in-memory state still flips even if the browser blocks storage.
  }
  window.dispatchEvent(new Event(NOTIFY_PREF_EVENT));
}

export function loadSeen(now: number): Set<string> {
  try {
    const raw = hasStorage() ? localStorage.getItem(SEEN_KEY) : null;
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    const record: Record<string, number> = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, number> : {};
    return new Set(Object.keys(pruneSeen(record, now)));
  } catch {
    return new Set();
  }
}

export function saveSeen(seen: ReadonlySet<string>, now: number): void {
  try {
    if (!hasStorage()) return;
    const record: Record<string, number> = {};
    seen.forEach((id) => { record[id] = now; });
    localStorage.setItem(SEEN_KEY, JSON.stringify(pruneSeen(record, now)));
  } catch {
    // Losing the seen list only risks one re-notification round.
  }
}

/** Tabs race at identical poll instants; only the one holding the lock diffs and notifies. */
export async function withNotifyTabLock<T>(run: () => T): Promise<T | undefined> {
  if (typeof navigator === "undefined" || !("locks" in navigator)) return run();
  return navigator.locks.request(TAB_LOCK, { ifAvailable: true }, (lock) => (lock ? run() : undefined));
}

export async function fetchScopedSignals(scopes: ReadonlyMap<string, SignalNotifyScope>): Promise<SignalRow[]> {
  const intervals = notifyIntervalKey(scopes);
  if (!intervals) return [];
  const rows = await fetchRecentSignals(undefined, intervals.split(","));
  const now = Date.now();
  return signalsWithinRetentionWindow(rows, now, NOTIFY_FRESH_WINDOW_MS).filter((row) => inNotifyScope(row, scopes));
}

export function showSignalNotification(row: SignalRow, onOpen: (row: SignalRow) => void): void {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const notification = new Notification(formatNotifyTitle(row), { body: formatNotifyBody(row, Date.now()), tag: signalIdentity(row) });
  notification.onclick = () => {
    window.focus();
    onOpen(row);
  };
}
