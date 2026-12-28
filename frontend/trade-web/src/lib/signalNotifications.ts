import { fetchRecentSignals, signalIdentity, signalsWithinRetentionWindow, type SignalRow } from "./signals.js";
import { getSignalDetectionConfig, getSignalNotificationConfig, selectConfiguredSignalTargets, type SignalSymbolGroup, type SignalTargetGroup } from "./signalConfig.js";
import type { MarketRow } from "./binance.js";

export interface SignalNotifyScope {
  intervals: string[];
  symbols: Set<string>;
  targetGroups: SignalTargetGroup[];
  webNotify?: boolean;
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

export function buildSignalScopes(
  configs: unknown,
  markets: { all: MarketRow[]; top20: MarketRow[] },
  watchlistSymbols: readonly string[],
  types: readonly string[],
  symbolGroups: readonly SignalSymbolGroup[] = [],
): Map<string, SignalNotifyScope> {
  const scopes = new Map<string, SignalNotifyScope>();
  for (const type of types) {
    const config = getSignalDetectionConfig(configs, type);
    if (!config.targetGroups.length) continue;
    const notifications = getSignalNotificationConfig(configs, type);
    scopes.set(type, {
      intervals: config.intervals,
      targetGroups: config.targetGroups,
      symbols: new Set(selectConfiguredSignalTargets(markets, watchlistSymbols, config.targetGroups, symbolGroups).map((row) => row.symbol)),
      webNotify: notifications.web,
    });
  }
  return scopes;
}

export function notifyIntervalKey(scopes: ReadonlyMap<string, SignalNotifyScope>): string {
  return [...new Set([...scopes.values()].flatMap((scope) => scope.intervals))].join(",");
}

/** Only explicit configuration changes restart polling. Ticker membership can change mid-request. */
export function notifyScopeKey(scopes: ReadonlyMap<string, SignalNotifyScope>): string {
  return [...scopes.entries()].map(([type, scope]) => `${type}:${scope.intervals.join(",")}:${[...scope.targetGroups].sort().join(",")}`).join("|");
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
  if (row.grade_label) parts.splice(1, 0, `评级 ${row.grade_label}`);
  return parts.join(" · ");
}

let sessionPreference: boolean | undefined;
let memorySeen: Record<string, number> = {};

export function readNotifyEnabled(): boolean {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  try {
    return sessionPreference ?? (localStorage.getItem(PREF_KEY) === "on");
  } catch {
    return sessionPreference ?? false;
  }
}

export function writeNotifyEnabled(on: boolean): void {
  try {
    localStorage.setItem(PREF_KEY, on ? "on" : "off");
    sessionPreference = undefined;
  } catch {
    sessionPreference = on;
  }
  window.dispatchEvent(new Event(NOTIFY_PREF_EVENT));
}

export function subscribeNotifyEnabled(sync: () => void): () => void {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  window.addEventListener(NOTIFY_PREF_EVENT, sync, options);
  window.addEventListener("storage", (event) => { if (!event.key || event.key === PREF_KEY) sync(); }, options);
  window.addEventListener("focus", sync, options);
  document.addEventListener("visibilitychange", sync, options);
  navigator.permissions?.query({ name: "notifications" }).then((permission) => {
    permission.addEventListener("change", sync, options);
    if (!controller.signal.aborted) sync();
  }).catch(() => {});
  return () => controller.abort();
}

function loadSeen(now: number): Record<string, number> {
  try {
    const value = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}");
    return pruneSeen({ ...value, ...memorySeen }, now);
  } catch {
    return pruneSeen(memorySeen, now);
  }
}

function saveSeen(entries: Record<string, number>, now: number): void {
  memorySeen = pruneSeen(entries, now);
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(memorySeen)); } catch { /* Session-only deduplication. */ }
}

export async function deliverNotifyRows(rows: SignalRow[], bootstrap: boolean, now: number,
  deliver: (row: SignalRow) => Promise<void>, active: () => boolean): Promise<void> {
  const entries = loadSeen(now);
  const seen = new Set(Object.keys(entries));
  const pending = computeNotifyRows(rows, seen, now, bootstrap);
  if (bootstrap) {
    for (const row of rows) {
      if (now - row.trigger_time > BOOTSTRAP_FRESH_MS) entries[signalIdentity(row)] ??= now;
    }
    saveSeen(entries, now);
  }
  let failed = false;
  let failureDetail = "";
  for (const row of pending) {
    const id = signalIdentity(row);
    if (!active()) break;
    if (entries[id] !== undefined) continue;
    try {
      await deliver(row);
      entries[id] = now;
      saveSeen(entries, now);
    } catch (error) {
      failed = true;
      if (!failureDetail && error instanceof Error && error.message) failureDetail = error.message;
    }
  }
  if (failed) {
    const suffix = failureDetail && failureDetail !== "系统通知发送失败" ? `（${failureDetail}）` : "";
    throw new Error(`系统通知发送失败，将自动重试。请检查浏览器和系统的通知设置。${suffix}`);
  }
}

/** Tabs race at identical poll instants; only the one holding the lock diffs and notifies. */
export async function withNotifyTabLock<T>(run: () => Promise<T>): Promise<T | undefined> {
  if (typeof navigator === "undefined" || !("locks" in navigator)) return run();
  return navigator.locks.request(TAB_LOCK, { ifAvailable: true }, (lock) => (lock ? run() : undefined));
}

export async function fetchScopedSignals(scopes: ReadonlyMap<string, SignalNotifyScope>, signal: AbortSignal): Promise<SignalRow[]> {
  const intervals = notifyIntervalKey(scopes);
  if (!intervals) return [];
  const rows = await fetchRecentSignals(signal, intervals.split(","));
  const now = Date.now();
  return signalsWithinRetentionWindow(rows, now, NOTIFY_FRESH_WINDOW_MS).filter((row) => inNotifyScope(row, scopes));
}

let workerReady: Promise<ServiceWorkerRegistration> | undefined;
function notificationWorker(): Promise<ServiceWorkerRegistration> {
  if (!workerReady) {
    const ready = navigator.serviceWorker.register(new URL("./signal-notifications.js", document.baseURI))
      .then((registration) => registration.active ? registration : navigator.serviceWorker.ready);
    // A failed installation can leave serviceWorker.ready pending indefinitely.
    workerReady = new Promise<ServiceWorkerRegistration>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("通知服务启动超时")), 10_000);
      ready.then(resolve, reject).finally(() => window.clearTimeout(timer));
    }).catch((error) => { workerReady = undefined; throw error; });
  }
  return workerReady;
}

export async function showSignalNotification(row: SignalRow, onOpen: (row: SignalRow) => void, active: () => boolean): Promise<void> {
  const title = formatNotifyTitle(row);
  const options = { body: formatNotifyBody(row, Date.now()), tag: signalIdentity(row), data: row };
  const worker = navigator.serviceWorker ? await notificationWorker().catch(() => null) : null;
  if (!active()) throw new Error("通知已关闭");
  if (worker) {
    await worker.showNotification(title, options);
    return;
  }
  const notification = new Notification(title, options);
  notification.onclick = () => { window.focus(); onOpen(row); notification.close(); };
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => { notification.close(); reject(new Error("系统通知超时")); }, 10_000);
    notification.onshow = () => { window.clearTimeout(timer); resolve(); };
    notification.onerror = () => { window.clearTimeout(timer); reject(new Error("系统通知发送失败")); };
  });
}
