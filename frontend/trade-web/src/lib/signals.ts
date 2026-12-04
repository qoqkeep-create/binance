import { v1Path } from "./runtime.js";
import { isUsdtMarketSymbol } from "./marketSymbol.js";
import type { SignalMarker } from "./signalMarkerView.js";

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
  rule_version?: string;
  supertrend_flip_time?: number;
  trigger_open_time?: number;
  ohlc?: { open: number; high: number; low: number; close: number };
  ema21?: number;
  ema55?: number;
  ema144?: number;
  ema_spread?: number;
  lower_wick_range_ratio?: number;
  parameters?: Record<string, number>;
  grade?: "good" | "excellent";
  grade_label?: "良" | "优";
  grade_labels?: Array<"良" | "优">;
  ema155?: number;
  macd_dif?: number;
  macd_dea?: number;
  macd_histogram?: number;
}

export const ST_EMA_WICK_TYPE = "st-ema-wick-pullback";
export const MACD_REVERSAL_TYPE = "st-macd-reversal";
export const EMA144_TOUCH_TYPE = "st-ema144-touch";
export const SIGNAL_TYPES = [{ id: "ema-pullback", name: "EMA 多头回踩" }, { id: ST_EMA_WICK_TYPE, name: "翻多回踩EMA144" }, { id: MACD_REVERSAL_TYPE, name: "翻多 MACD 反转" }, { id: EMA144_TOUCH_TYPE, name: "翻转后 EMA144 接触" }];
export const SIGNAL_INTERVALS = ["15m", "1h", "4h", "1d"] as const;
export const SIGNAL_INTERVAL_LABEL: Record<string, string> = { "15m": "15 分钟", "1h": "1 小时", "4h": "4 小时", "1d": "1 日" };
// 信号列表保留窗口：与后端一致，条目自触发起保留 3 天。
export const RECENT_SIGNAL_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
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
  const result: SignalRow = { symbol: row.symbol, interval, direction: row.direction, signal_type: row.signal_type, name: row.name,
    level: row.level, price: row.price, trigger_time: row.trigger_time, score: row.score };
  if (row.signal_type === ST_EMA_WICK_TYPE) {
    const ohlc = row.ohlc as Record<string, unknown> | null;
    const parameters = row.parameters as Record<string, unknown> | null;
    const parameterKeys = ["supertrendLookback", "emaCrossLookback", "emaSlopeLookback", "maxEmaSpreadRangeRatio"];
    if (!visibleText(row.rule_version, 80)
        || !finiteNumber(row.supertrend_flip_time) || !Number.isSafeInteger(row.supertrend_flip_time) || row.supertrend_flip_time <= 0
        || !finiteNumber(row.trigger_open_time) || !Number.isSafeInteger(row.trigger_open_time) || row.trigger_open_time <= row.supertrend_flip_time || row.trigger_open_time > row.trigger_time
        || !ohlc || typeof ohlc !== "object" || Array.isArray(ohlc) || !["open", "high", "low", "close"].every((key) => finiteNumber(ohlc[key]) && ohlc[key] > 0)
        || !finiteNumber(row.ema21) || !finiteNumber(row.ema55) || !finiteNumber(row.ema144)
        || !finiteNumber(row.ema_spread) || row.ema_spread < 0
        || !finiteNumber(row.lower_wick_range_ratio) || row.lower_wick_range_ratio < 0 || row.lower_wick_range_ratio > 1
        || !parameters || typeof parameters !== "object" || Array.isArray(parameters) || !parameterKeys.every((key) => finiteNumber(parameters[key]))) throw invalidResponse();
    Object.assign(result, { rule_version: row.rule_version, supertrend_flip_time: row.supertrend_flip_time, trigger_open_time: row.trigger_open_time,
      ohlc: { open: ohlc.open, high: ohlc.high, low: ohlc.low, close: ohlc.close }, ema21: row.ema21, ema55: row.ema55, ema144: row.ema144,
      ema_spread: row.ema_spread, lower_wick_range_ratio: row.lower_wick_range_ratio, parameters: { ...parameters } });
  }
  if (row.signal_type === MACD_REVERSAL_TYPE) {
    const gradeLabels = row.grade_labels as unknown;
    if ((row.grade !== "good" && row.grade !== "excellent")
        || (row.grade_label !== "良" && row.grade_label !== "优")
        || !Array.isArray(gradeLabels) || gradeLabels.length < 1 || gradeLabels.some((label) => label !== "良" && label !== "优")
        || !finiteNumber(row.ema155) || !finiteNumber(row.macd_dif) || !finiteNumber(row.macd_dea)
        || !finiteNumber(row.macd_histogram)) throw invalidResponse();
    Object.assign(result, {
      grade: row.grade, grade_label: row.grade_label, grade_labels: [row.grade_label], ema155: row.ema155,
      macd_dif: row.macd_dif, macd_dea: row.macd_dea, macd_histogram: row.macd_histogram,
    });
  }
  if (row.signal_type === EMA144_TOUCH_TYPE) {
    const ohlc = row.ohlc as Record<string, unknown> | null;
    const parameters = row.parameters as Record<string, unknown> | null;
    const parameterKeys = ["emaFast", "emaMid", "emaSlow", "supertrendPeriod", "supertrendMultiplier"];
    if (!visibleText(row.rule_version, 80)
        || !finiteNumber(row.supertrend_flip_time) || !Number.isSafeInteger(row.supertrend_flip_time) || row.supertrend_flip_time <= 0
        || !finiteNumber(row.trigger_open_time) || !Number.isSafeInteger(row.trigger_open_time) || row.trigger_open_time <= row.supertrend_flip_time || row.trigger_open_time > row.trigger_time
        || !ohlc || typeof ohlc !== "object" || Array.isArray(ohlc) || !["open", "high", "low", "close"].every((key) => finiteNumber(ohlc[key]) && ohlc[key] > 0)
        || !finiteNumber(row.ema21) || !finiteNumber(row.ema55) || !finiteNumber(row.ema144)
        || !finiteNumber(row.ema_spread) || row.ema_spread < 0
        || !parameters || typeof parameters !== "object" || Array.isArray(parameters) || !parameterKeys.every((key) => finiteNumber(parameters[key]))) throw invalidResponse();
    Object.assign(result, {
      rule_version: row.rule_version, supertrend_flip_time: row.supertrend_flip_time, trigger_open_time: row.trigger_open_time,
      ohlc: { open: ohlc.open, high: ohlc.high, low: ohlc.low, close: ohlc.close },
      ema21: row.ema21, ema55: row.ema55, ema144: row.ema144, ema_spread: row.ema_spread, parameters: { ...parameters },
    });
  }
  return result;
}

export function validateSignalRows(items: unknown, interval: string): SignalRow[] {
  if (!validInterval(interval) || !Array.isArray(items)) throw invalidResponse();
  return items.map((row) => validateRow(row, interval));
}

/** New-rule markers use the recorded candle low and exact open time; legacy markers retain their price placement. */
export function signalRowToMarker(row: SignalRow): SignalMarker {
  if (row.signal_type === ST_EMA_WICK_TYPE && row.trigger_open_time !== undefined && row.ohlc) {
    return { time: row.trigger_open_time / 1000, price: row.ohlc.low, position: "below-candle", shape: "triangle-up" };
  }
  return { time: Math.floor(row.trigger_time / 1000), price: row.price };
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
    return validateSignalRows(result.items, interval);
  } catch (error) {
    if (signal?.aborted) throw aborted();
    if (timedOut) throw new Error("信号读取超时，请重试。");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export function signalIdentity(row: SignalRow) {
  return `${row.symbol}|${row.interval}|${row.signal_type}|${row.direction}|${row.level}|${row.trigger_time}`;
}

/** 观察列表自动收录：带「良」或「优」评级、无论信号类型，都返回其身份。 */
export function premiumSignalIdentities(rows: readonly SignalRow[]): string[] {
  return rows
    .filter((row) => row.grade_labels?.some((label) => label === "良" || label === "优"))
    .map(signalIdentity);
}

function identity(row: SignalRow) {
  return signalIdentity(row);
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

export function signalsWithinRetentionWindow(rows: readonly SignalRow[], now: number, windowMs = RECENT_SIGNAL_WINDOW_MS): SignalRow[] {
  return rows.filter(({ trigger_time }) => trigger_time >= now - windowMs && trigger_time <= now);
}

export function signalAge(triggerTime: number, now: number): string {
  const minutes = Math.max(0, Math.floor((now - triggerTime) / 60_000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 小时前`;
  return `${Math.floor(minutes / 1440)} 天前`;
}
