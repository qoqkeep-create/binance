import { v1Path } from "./runtime.js";
import { isUsdtMarketSymbol } from "./marketSymbol.js";

export interface SignalRow {
  symbol: string;
  interval: string;
  direction: "long" | "short";
  signal_type: string;
  name: string;
  level: number;
  price: number;
  trigger_time: number;
  score: number;
}

export const SIGNAL_TYPES = [{ id: "ema-pullback", name: "EMA 多头回踩" }];
export const SIGNAL_INTERVALS = ["15m", "1h", "4h", "1d"] as const;
export const SIGNAL_INTERVAL_LABEL: Record<string, string> = { "15m": "15 分钟", "1h": "1 小时", "4h": "4 小时", "1d": "1 日" };
export const RECENT_SIGNAL_WINDOW_MS = 4 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15_000;
const validInterval = (value: string) => (SIGNAL_INTERVALS as readonly string[]).includes(value);
const visibleText = (value: unknown, max: number): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= max && !/\p{C}/u.test(value);
const finiteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const aborted = () => new DOMException("请求已取消", "AbortError");
const invalidResponse = () => new Error("信号数据返回异常，请重试。");

function validateRow(value: unknown, interval: string): SignalRow {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw invalidResponse();
  const row = value as Record<string, unknown>;
  if (!isUsdtMarketSymbol(row.symbol)
      || row.interval !== interval || (row.direction !== "long" && row.direction !== "short")
      || !visibleText(row.signal_type, 80) || !visibleText(row.name, 120)
      || !finiteNumber(row.level) || !Number.isInteger(row.level) || row.level <= 0
      || !finiteNumber(row.price) || row.price <= 0
      || !finiteNumber(row.trigger_time) || !Number.isSafeInteger(row.trigger_time) || row.trigger_time <= 0 || row.trigger_time > 8_640_000_000_000_000
      || !finiteNumber(row.score) || row.score < 0 || row.score > 100) throw invalidResponse();
  return { symbol: row.symbol, interval, direction: row.direction, signal_type: row.signal_type, name: row.name,
    level: row.level, price: row.price, trigger_time: row.trigger_time, score: row.score };
}

/** The public signal service accepts one interval; every request has a bounded lifetime. */
export async function fetchSignalList(interval: string, signal?: AbortSignal): Promise<SignalRow[]> {
  if (!validInterval(interval)) throw new Error("信号周期不正确。");
  if (signal?.aborted) throw aborted();
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${v1Path("/signal/list")}?interval=${encodeURIComponent(interval)}`, {
      signal: controller.signal, headers: { accept: "application/json" },
    });
    const payload: unknown = await response.json().catch(() => null);
    if (controller.signal.aborted) throw signal?.aborted ? aborted() : new Error("信号读取超时，请重试。");
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw invalidResponse();
    const envelope = payload as Record<string, unknown>;
    if (!response.ok || envelope.code !== 200) {
      throw new Error(visibleText(envelope.message, 240) ? envelope.message : `信号服务 ${response.status}`);
    }
    const data = envelope.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) throw invalidResponse();
    const result = data as Record<string, unknown>;
    if (result.interval !== interval || !Array.isArray(result.items)) throw invalidResponse();
    return result.items.map((row) => validateRow(row, interval));
  } catch (error) {
    if (signal?.aborted) throw aborted();
    if (timedOut) throw new Error("信号读取超时，请重试。");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

function identity(row: SignalRow) {
  return `${row.symbol}|${row.interval}|${row.signal_type}|${row.direction}|${row.level}|${row.trigger_time}`;
}

/** Latest hit per symbol/interval from all four scans, ordered globally before any UI limit. */
export async function fetchRecentSignals(signal?: AbortSignal, intervals: readonly string[] = SIGNAL_INTERVALS): Promise<SignalRow[]> {
  if (signal?.aborted) throw aborted();
  const requested = [...new Set(intervals)];
  if (!requested.length || !requested.every(validInterval)) throw new Error("信号周期不正确。");
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  try {
    const groups = await Promise.all(requested.map((interval) => fetchSignalList(interval, controller.signal)));
    if (signal?.aborted) throw aborted();
    const unique = new Map<string, SignalRow>();
    groups.flat().forEach((row) => { if (!unique.has(identity(row))) unique.set(identity(row), row); });
    return [...unique.values()].sort((a, b) => b.trigger_time - a.trigger_time || identity(a).localeCompare(identity(b)));
  } catch (error) {
    controller.abort();
    if (signal?.aborted) throw aborted();
    throw error;
  } finally { signal?.removeEventListener("abort", abort); }
}

export function filterRecentSignals(rows: readonly SignalRow[], type = "all", interval = "all"): SignalRow[] {
  return rows.filter((row) => (type === "all" || row.signal_type === type) && (interval === "all" || row.interval === interval));
}

export function signalsWithinFourHours(rows: readonly SignalRow[], now: number): SignalRow[] {
  return rows.filter(({ trigger_time }) => trigger_time >= now - RECENT_SIGNAL_WINDOW_MS && trigger_time <= now);
}

export function signalAge(triggerTime: number, now: number): string {
  const minutes = Math.max(0, Math.floor((now - triggerTime) / 60_000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 小时前`;
  return `${Math.floor(minutes / 1440)} 天前`;
}
