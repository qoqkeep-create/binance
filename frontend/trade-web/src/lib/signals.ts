import { v1Path } from "./runtime.js";
import { isUsdtMarketSymbol } from "./marketSymbol.js";
import type { SupertrendFactor } from "./indicatorSettings.js";
import type { SignalMarker } from "./signalMarkerView.js";

export interface SignalRow {
  symbol: string;
  interval: string;
  direction: "long" | "short";
  signal_type: string;
  name: string;
  level: number;
  touch_levels?: Array<55 | 144>;
  price: number;
  trigger_time: number;
  score: number;
  rule_version?: string;
  bars_since_flip?: number;
  supertrend_flip_time?: number;
  trigger_open_time?: number;
  ohlc?: { open: number; high: number; low: number; close: number };
  ema21?: number;
  ema55?: number;
  ema144?: number;
  ema_spread?: number;
  lower_wick_range_ratio?: number;
  parameters?: Record<string, number>;
  supertrend_matches?: SupertrendMatch[];
  grade?: "good" | "excellent";
  grade_label?: "良" | "优";
  grade_labels?: Array<"良" | "优">;
  ema155?: number;
  macd_dif?: number;
  macd_dea?: number;
  macd_histogram?: number;
  reasons?: Array<"ema_alignment" | "ema55_retest">;
}

interface SupertrendMatch {
  multiplier: 3 | 6;
  flip_open_time: number;
  bars_since_flip: number;
  touch_levels: Array<55 | 144>;
}

export const ST_EMA_WICK_TYPE = "st-ema-wick-pullback";
export const MACD_REVERSAL_TYPE = "st-macd-reversal";
export const EMA144_TOUCH_TYPE = "st-ema144-touch";
export const EMA144_TOUCH_VERSION = "13";
const DISPLAY_RULE_VERSIONS = new Set(["9", "10", "11", "12", EMA144_TOUCH_VERSION]);
export const FIRST_TOUCH_NAME = "趋势翻转首次回踩";
export const MULTIFRAME_TYPE = "st-15m-3m-reversal";
const MULTIFRAME_VERSION = "2";
export const MULTIFRAME_NAME = "双周期逆势回踩";
export const SIGNAL_TYPES = [{ id: EMA144_TOUCH_TYPE, name: FIRST_TOUCH_NAME }, { id: MULTIFRAME_TYPE, name: MULTIFRAME_NAME }];
export const FIRST_TOUCH_DESCRIPTION = "5 分钟和 15 分钟只检查 Supertrend 周期 10、倍数 6（ST6）。1 小时、4 小时和日线同时检查 ST6 和倍数 3（ST3）。翻转当根不计，市值前 10 名检查之后第 1～100 根已收盘 K 线，其余检查第 1～30 根。翻多要求 EMA21 > EMA55，翻空要求 EMA21 < EMA55。EMA55 首次触及可提醒。EMA144 首次触及还要求翻多时 EMA21 > EMA144、翻空时 EMA21 < EMA144。两条均线分别取首次有效触及，影线或实体触及均有效。同根双触或两套参数同时命中时合并提醒。";
export const MULTIFRAME_DESCRIPTION = "15 分钟 ST6 为多时，3 分钟 ST6 翻空或 EMA21 < EMA55 < EMA144 首次成立后，等待后续第一根触及 3 分钟 EMA55 的已收盘 K 线。15 分钟 ST6 为空时反向判断。影线触及有效，同根命中合为一条。";
export const FIRST_TOUCH_INTERVALS = ["5m", "15m", "1h", "4h", "1d"] as const;
export const SIGNAL_INTERVALS = ["3m", ...FIRST_TOUCH_INTERVALS] as const;
export const SIGNAL_INTERVAL_LABEL: Record<string, string> = { "3m": "3 分钟", "5m": "5 分钟", "15m": "15 分钟", "1h": "1 小时", "4h": "4 小时", "1d": "1 日" };
// 信号列表保留窗口：与后端一致，条目自触发起保留 3 天。
export const RECENT_SIGNAL_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const WATCH_RECENT_WINDOW_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15_000;
const validInterval = (value: string) => (SIGNAL_INTERVALS as readonly string[]).includes(value);
const visibleText = (value: unknown, max: number): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= max && !/\p{C}/u.test(value);
const finiteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const aborted = () => new DOMException("请求已取消", "AbortError");
const invalidResponse = () => new Error("信号数据返回异常，请重试。");

function validTouchLevels(levels: unknown, level: number): levels is Array<55 | 144> {
  if (!Array.isArray(levels)) return false;
  if (levels.length === 1 && levels[0] === level) return level === 144 || level === 55;
  return level === 144 && levels.length === 2 && levels[0] === 55 && levels[1] === 144;
}

function validSupertrendMatch(value: unknown, lookback: number): value is SupertrendMatch {
  if (!value || typeof value !== "object") return false;
  const match = value as Record<string, unknown>;
  return (match.multiplier === 3 || match.multiplier === 6)
    && finiteNumber(match.flip_open_time) && Number.isSafeInteger(match.flip_open_time) && match.flip_open_time > 0
    && finiteNumber(match.bars_since_flip) && Number.isInteger(match.bars_since_flip) && match.bars_since_flip >= 1 && match.bars_since_flip <= lookback
    && Array.isArray(match.touch_levels) && validTouchLevels(match.touch_levels, match.touch_levels[match.touch_levels.length - 1]);
}

export function signalSupertrendFactors(row: SignalRow): SupertrendFactor[] {
  if (row.signal_type === MULTIFRAME_TYPE) return [6];
  if (row.signal_type !== EMA144_TOUCH_TYPE) return [];
  const multipliers = new Set(row.supertrend_matches?.map(({ multiplier }) => multiplier));
  if (!multipliers.size) {
    const multiplier = row.parameters?.supertrendMultiplier;
    if (multiplier === 3 || multiplier === 6) multipliers.add(multiplier);
  }
  return ([6, 3] as const).filter((multiplier) => multipliers.has(multiplier));
}

export function signalPeriodLabel(row: SignalRow): string {
  if (row.signal_type === MULTIFRAME_TYPE) return "3m·ST6";
  const period = row.interval === "1d" ? "1D" : row.interval;
  const label = signalSupertrendFactors(row).map((multiplier) => `ST${multiplier}`).join("/");
  return label ? `${period}·${label}` : period;
}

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
  if (row.signal_type === MULTIFRAME_TYPE) {
    const stamp = row.trigger_open_time;
    const ohlc = row.ohlc as Record<string, unknown> | undefined;
    const reasons = row.reasons as SignalRow["reasons"];
    if (interval !== "3m" || !finiteNumber(stamp) || !Number.isSafeInteger(stamp) || stamp <= 0 || stamp % 180_000 !== 0 || stamp + 179_999 !== row.trigger_time
      || !ohlc || !finiteNumber(ohlc.open) || !finiteNumber(ohlc.high) || !finiteNumber(ohlc.low) || !finiteNumber(ohlc.close)
      || ohlc.low <= 0 || ohlc.low > Math.min(ohlc.open, ohlc.close) || ohlc.high < Math.max(ohlc.open, ohlc.close)
      || row.level !== 55 || !finiteNumber(row.ema55) || row.ema55 < ohlc.low || row.ema55 > ohlc.high
      || !Array.isArray(reasons) || !reasons.length || reasons.length > 2 || new Set(reasons).size !== reasons.length
      || !reasons.every((reason) => reason === "ema_alignment" || reason === "ema55_retest")) throw invalidResponse();
    return { ...result, trigger_open_time: stamp, rule_version: MULTIFRAME_VERSION, reasons, ema55: row.ema55, touch_levels: [55],
      ohlc: { open: ohlc.open, high: ohlc.high, low: ohlc.low, close: ohlc.close },
      parameters: { supertrendPeriod: 10, supertrendMultiplier: 6 } };
  }
  if (row.signal_type === EMA144_TOUCH_TYPE) {
    const ohlc = row.ohlc as Record<string, unknown> | null;
    const parameters = row.parameters as Record<string, unknown> | null;
    const lookback = row.rule_version === EMA144_TOUCH_VERSION && parameters?.supertrendLookback === 100 ? 100 : 30;
    const parameterKeys = ["emaFast", "emaSlow", "supertrendPeriod", "supertrendMultiplier", "supertrendLookback"];
    if (!validTouchLevels(row.touch_levels, row.level)
        || !finiteNumber(row.bars_since_flip) || !Number.isInteger(row.bars_since_flip) || row.bars_since_flip < 1 || row.bars_since_flip > lookback
        || !finiteNumber(row.supertrend_flip_time) || !Number.isSafeInteger(row.supertrend_flip_time) || row.supertrend_flip_time <= 0
        || !finiteNumber(row.trigger_open_time) || !Number.isSafeInteger(row.trigger_open_time) || row.trigger_open_time <= row.supertrend_flip_time || row.trigger_open_time > row.trigger_time
        || !ohlc || typeof ohlc !== "object" || Array.isArray(ohlc) || !["open", "high", "low", "close"].every((key) => finiteNumber(ohlc[key]) && ohlc[key] > 0)
        || !finiteNumber(row.ema21) || !finiteNumber(row.ema55) || !finiteNumber(row.ema144)
        || !finiteNumber(row.ema_spread) || row.ema_spread < 0
        || !parameters || typeof parameters !== "object" || Array.isArray(parameters) || !parameterKeys.every((key) => finiteNumber(parameters[key]))) throw invalidResponse();
    Object.assign(result, {
      rule_version: row.rule_version, touch_levels: [...row.touch_levels], bars_since_flip: row.bars_since_flip, supertrend_flip_time: row.supertrend_flip_time, trigger_open_time: row.trigger_open_time,
      ohlc: { open: ohlc.open, high: ohlc.high, low: ohlc.low, close: ohlc.close },
      ema21: row.ema21, ema55: row.ema55, ema144: row.ema144, ema_spread: row.ema_spread, parameters: { ...parameters },
    });
    if (row.supertrend_matches !== undefined) {
      if (!Array.isArray(row.supertrend_matches) || !row.supertrend_matches.every((match: unknown) => validSupertrendMatch(match, lookback))) throw invalidResponse();
      result.supertrend_matches = row.supertrend_matches;
    }
  }
  return result;
}

export function validateSignalRows(items: unknown, interval: string): SignalRow[] {
  if (!validInterval(interval) || !Array.isArray(items)) throw invalidResponse();
  const active = items.filter((row) => {
    if (!row || typeof row !== "object" || typeof row.signal_type !== "string") throw invalidResponse();
    return (row.signal_type === EMA144_TOUCH_TYPE && DISPLAY_RULE_VERSIONS.has(row.rule_version))
      || (row.signal_type === MULTIFRAME_TYPE && row.rule_version === MULTIFRAME_VERSION);
  });
  return active.map((row) => validateRow(row, interval));
}

/** A browser notification delivered before an upgrade can still open its original candle. */
export function readNotificationSignal(value: unknown): SignalRow | undefined {
  if (!value || typeof value !== "object") return;
  const row = value as Record<string, unknown>;
  if (typeof row.interval !== "string") return;
  const legacy = row.signal_type === EMA144_TOUCH_TYPE && row.rule_version === "5" && row.level === (row.direction === "long" ? 144 : 55);
  const data = legacy ? { ...row, rule_version: EMA144_TOUCH_VERSION, touch_levels: [row.level] } : row;
  const current = data.signal_type === EMA144_TOUCH_TYPE && (data.rule_version === "6" || data.rule_version === "7" || data.rule_version === "8")
    ? { ...data, rule_version: EMA144_TOUCH_VERSION } : data;
  return validateSignalRows([current], row.interval)[0];
}

/** New-rule markers use the recorded candle extreme and exact open time; legacy markers retain their price placement. */
export function signalRowToMarker(row: SignalRow): SignalMarker {
  if (row.trigger_open_time !== undefined && row.ohlc) {
    if (row.direction === "short") {
      return { time: row.trigger_open_time / 1000, price: row.ohlc.high, position: "above-candle", shape: "triangle-down" };
    }
    return { time: row.trigger_open_time / 1000, price: row.ohlc.low, position: "below-candle", shape: "triangle-up" };
  }
  return { time: Math.floor(row.trigger_time / 1000), price: row.price };
}

/** The public signal service accepts one interval; every request has a bounded lifetime. */
export async function fetchSignalList(interval: string, signal?: AbortSignal, { includeHistory = false } = {}): Promise<SignalRow[]> {
  if (!validInterval(interval)) throw new Error("信号周期不正确。");
  if (signal?.aborted) throw aborted();
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT_MS);
  try {
    const query = new URLSearchParams({ interval });
    if (includeHistory) query.set("include_history", "1");
    const response = await fetch(`${v1Path("/signal/list")}?${query}`, {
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
  let { rule_version: version, level } = row;
  let levels = row.touch_levels;
  if (row.signal_type === EMA144_TOUCH_TYPE && version && version !== "9" && DISPLAY_RULE_VERSIONS.has(version)) {
    version = "9";
    // Keep stars and notification receipts attached to existing intraday ST6 signals when ST3 adds another EMA.
    const primary = row.interval !== "1d" && row.supertrend_matches?.find(({ multiplier }) => multiplier === 6);
    if (primary) {
      levels = primary.touch_levels;
      level = Math.max(...levels);
    }
  }
  if (row.signal_type === EMA144_TOUCH_TYPE && version === "9") version = "8";
  // Preserve stored stars and delivery receipts for the original long/144 and short/55 candle,
  // including a short/55 candle now carrying a simultaneous first touch of EMA144.
  if (row.signal_type === EMA144_TOUCH_TYPE && (version === "6" || version === "7" || (version === "8" && (row.direction === "short" || level === 144)))) {
    version = "6";
    if (row.direction === "long" || levels?.includes(55)) {
      version = "5";
      level = row.direction === "long" ? 144 : 55;
    }
  }
  const type = version ? `${row.signal_type}@${version}` : row.signal_type;
  return `${row.symbol}|${row.interval}|${type}|${row.direction}|${level}|${row.trigger_time}`;
}

function identity(row: SignalRow) {
  return signalIdentity(row);
}

/** Recent hits across the selected intervals, ordered globally before any UI limit. */
export async function fetchRecentSignals(signal?: AbortSignal, intervals: readonly string[] = SIGNAL_INTERVALS, options?: { includeHistory?: boolean }): Promise<SignalRow[]> {
  if (signal?.aborted) throw aborted();
  const requested = [...new Set(intervals)];
  if (!requested.length || !requested.every(validInterval)) throw new Error("信号周期不正确。");
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  try {
    const groups = await Promise.all(requested.map((interval) => fetchSignalList(interval, controller.signal, options)));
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

/** The list is a view over signals, and only an explicit star changes saved preferences. */
export function recentOrWatchedSignals(rows: readonly SignalRow[], watched: ReadonlySet<string>, now: number,
  isMonitored: (row: SignalRow) => boolean): SignalRow[] {
  return signalsWithinRetentionWindow(rows, now).filter((row) =>
    watched.has(signalIdentity(row)) || (row.trigger_time >= now - WATCH_RECENT_WINDOW_MS && isMonitored(row)));
}

export function signalAge(triggerTime: number, now: number): string {
  const minutes = Math.max(0, Math.floor((now - triggerTime) / 60_000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 时前`;
  return `${Math.floor(minutes / 1440)} 天前`;
}
