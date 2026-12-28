import { v1Path } from "./runtime.js";
import { isUsdtMarketSymbol } from "./marketSymbol.js";
import type { SignalDetails, SignalMarker } from "./signalMarkerView.js";

export interface SignalRow {
  symbol: string;
  interval: string;
  direction: "long" | "short";
  signal_type: string;
  name: string;
  level: number;
  touch_levels?: number[];
  price: number;
  trigger_time: number;
  score: number;
  rule_version?: string;
  trigger_open_time?: number;
  ohlc?: { open: number; high: number; low: number; close: number };
  ema21?: number;
  ema55?: number;
  ema144?: number;
  parameters?: Record<string, number>;
  grade?: "good" | "excellent";
  grade_label?: "良" | "优";
  grade_labels?: Array<"良" | "优">;
  ema155?: number;
  supertrend_flip_time?: number;
  supertrend_direction?: "up" | "down";
  ema_cross_time?: number;
  bars_since_ema_cross?: number;
  stoch_k?: number;
  previous_dif?: number;
  previous_dea?: number;
  macd_dif?: number;
  macd_dea?: number;
  macd_histogram?: number;
}

export const ST_EMA_WICK_TYPE = "st-ema-wick-pullback";
export const MACD_REVERSAL_TYPE = "st-macd-reversal";
export const ALIGN_MOMENTUM_TYPE = "ema-stoch10-macd";
export const ALIGN_MOMENTUM_VERSION = "3";
export const ALIGN_MOMENTUM_NAME = "1H 排列回调";
export const ALIGN_MOMENTUM_COLOR = "#D4A017";
export const ALIGN_MOMENTUM_INTERVALS = ["1h"] as const;
export const EMA144_NEAR_RATIO = 0.005;
export const EMA_MAX_SPREAD_RATIO = 0.05;
export const EMA_CROSS_TYPE = "ema-dual-cross";
export const EMA_CROSS_VERSION = "1";
export const EMA_CROSS_NAME = "EMA 双线穿越";
export const MULTIFRAME_TYPE = "st-15m-3m-reversal";
export const EMA55_TOUCH_TYPE = "ema55-stoch-macd";
export const EMA55_TOUCH_VERSION = "3";
export const TOUCH_GAP_BARS = 10;
export const EMA55_COLOR = "#A855F7";
export const DAILY_TOUCH_TYPE = "ema-daily-dual-touch";
export const DAILY_TOUCH_COLOR = "#E47B19";
export const ST_FLIP_TYPE = "st-flip-ema55";
export const ST_FLIP_COLOR = "#089DB5";
export const ST_FLIP_INTERVALS = ["3m", "5m"] as const;
export const ST_FLIP_PARAMS = { supertrendPeriod: 10, supertrendMultiplier: 6 } as const;
export const ST_FLIP_DUAL_TYPE = "st6-flip-ema55-144";
export const ST_FLIP_DUAL_VERSION = "9";
export const ST_FLIP_DUAL_NAME = "ST6 翻转双触";
export const ST_FLIP_DUAL_COLOR = "#A855F7";
export const ST_FLIP_DUAL_FAST_BARS = 30;
export const ST_FLIP_DUAL_PRE_FLIP_BARS = 10;
export const ST_FLIP_DUAL_INTERVALS = ["3m", "5m", "15m", "1h", "4h", "1d"] as const;
export const ST_FLIP_DUAL_EMA144_NEAR_RATIO = 0.003;
export const SIGNAL_TYPES = [
  {
    id: ALIGN_MOMENTUM_TYPE, name: ALIGN_MOMENTUM_NAME, version: ALIGN_MOMENTUM_VERSION, color: ALIGN_MOMENTUM_COLOR,
    trigger: "仅在 1 小时（1h）K 线收盘时确认，须同时满足均线排列且发散度可控、EMA144 触线或极值接近、StochRSI 极限位与 MACD 零轴侧交叉状态。",
    long: "EMA21 > EMA55 > EMA144 且 (EMA21 - EMA144) / EMA144 ≤ 5%，K 线触及 EMA144（或最低价距 EMA144 ≤ 0.5%），StochRSI %K < 10，MACD 在 0 轴上方处于死叉状态（0 < DIF < DEA）。",
    short: "EMA21 < EMA55 < EMA144 且 (EMA144 - EMA21) / EMA144 ≤ 5%，K 线触及 EMA144（或最高价距 EMA144 ≤ 0.5%），StochRSI %K > 90，MACD 在 0 轴下方处于金叉状态（DEA < DIF < 0）。",
    note: "固定使用 EMA (21, 55, 144)、StochRSI (14, 14, 3, 3) 与 MACD (12, 26, 9)，不受主图指标参数影响。",
  },
  {
    id: ST_FLIP_DUAL_TYPE, name: ST_FLIP_DUAL_NAME, version: ST_FLIP_DUAL_VERSION, color: ST_FLIP_DUAL_COLOR,
    trigger: "在 3m / 5m / 15m / 1h / 4h / 1d K 线收盘时确认，追踪 Supertrend (10, 6) 每次方向翻转后，EMA21 穿越 EMA144（允许在翻转前 10 根 K 线内或翻转后形成）后的首次触线信号。",
    long: "ST6 由空头切换为多头，且 EMA21 上穿形成 EMA21 > EMA144（允许在切换前 10 根内或切换后形成），在切换当根或切换后首次出现 K 线接触 EMA144，或接触 EMA55 且距 EMA144 ≤ 0.3%。",
    short: "ST6 由多头切换为空头，且 EMA21 下穿形成 EMA21 < EMA144（允许在切换前 10 根内或切换后形成），在切换当根或切换后首次出现 K 线接触 EMA144，或接触 EMA55 且距 EMA144 ≤ 0.3%。",
    note: "仅识别 EMA21 穿越 EMA144 后 ≤ 30 根 K 线内的触线；若先单独触及 EMA144 触发一次后，同轮继续出现同时触及 EMA55 与 EMA144（或触及 EMA55 且距 EMA144 ≤ 0.3%）仍会再次提醒；固定使用 Supertrend (10, 6) 与 EMA (21, 55, 144)。",
  },
].map(rule => ({
  ...rule,
  description: `${rule.trigger}做多要求 ${rule.long}做空要求 ${rule.short}${rule.note}`,
}));
export const signalRule = (id: string) => SIGNAL_TYPES.find((type) => type.id === id) ?? SIGNAL_TYPES[0];
export const EMA_CROSS_DESCRIPTION = signalRule(ALIGN_MOMENTUM_TYPE).description;

// Use the same predicates for on-chart detection and validation of received signals.
export function touchesOrNearEma144(low: number, high: number, ema144: number, direction: "long" | "short") {
  if (low <= ema144 && ema144 <= high) return true;
  const extreme = direction === "long" ? low : high;
  return Math.abs(extreme - ema144) <= ema144 * EMA144_NEAR_RATIO;
}

export function emaSpreadOk(ema21: number, ema144: number) {
  return ema144 > 0 && Math.abs(ema21 - ema144) <= ema144 * EMA_MAX_SPREAD_RATIO;
}

export function alignMomentumDirection(low: number, high: number, fast: number, mid: number, slow: number, k: number, dif: number, dea: number) {
  if (!emaSpreadOk(fast, slow)) return null;
  if (fast > mid && mid > slow && k < 10 && dif > 0 && dif < dea) {
    return touchesOrNearEma144(low, high, slow, "long") ? "long" : null;
  }
  if (fast < mid && mid < slow && k > 90 && dif < 0 && dif > dea) {
    return touchesOrNearEma144(low, high, slow, "short") ? "short" : null;
  }
  return null;
}

export function stFlipDualTouches55And144(low: number, high: number, mid: number, slow: number): boolean {
  if (!(low <= mid && mid <= high)) return false;
  if (low <= slow && slow <= high) return true;
  return slow > 0 && Math.min(Math.abs(low - slow), Math.abs(high - slow)) <= slow * ST_FLIP_DUAL_EMA144_NEAR_RATIO;
}

export function stFlipDualDirection(
  low: number,
  high: number,
  fast: number,
  mid: number,
  slow: number,
  trendDirection: "up" | "down",
): "long" | "short" | null {
  const touches144 = low <= slow && slow <= high;
  if (!(touches144 || stFlipDualTouches55And144(low, high, mid, slow))) return null;
  if (trendDirection === "down" && (fast < slow || (fast < mid && mid < slow))) return "short";
  if (trendDirection === "up" && (fast > slow || (fast > mid && mid > slow))) return "long";
  return null;
}

export function crossDirection(open: number, close: number, fast: number, mid: number, slow: number) {
  if (fast > slow && open < Math.min(mid, slow) && close > Math.max(mid, slow)) return "long";
  if (fast < slow && open > Math.max(mid, slow) && close < Math.min(mid, slow)) return "short";
  return null;
}

export function dailyTouchDirection(interval: string, low: number, high: number, fast: number, mid: number, slow: number) {
  if (interval !== "1d" || !(low <= mid && mid <= high && low <= slow && slow <= high)) return null;
  return fast < slow ? "short" : fast > slow ? "long" : null;
}

export function touchLevels(low: number, high: number, mid: number, slow: number) {
  const levels: number[] = [];
  if (low <= mid && mid <= high) levels.push(55);
  if (low <= slow && slow <= high) levels.push(144);
  return levels;
}

// Strict three-line alignment is a subset of the 21/144 condition, not a second hit.
export function touchAlignment(fast: number, mid: number, slow: number) {
  if (fast > mid && mid > slow) return "long";
  if (fast < mid && mid < slow) return "short";
  return null;
}

export function touchDirection(fast: number, slow: number, k: number, dif: number, dea: number) {
  if (fast > slow && k < 20 && dif > 0 && dif < dea) return "long";
  if (fast < slow && k > 80 && dif < 0 && dif > dea) return "short";
  return null;
}

export const EMA_INTERVALS = ["15m", "1h", "4h", "1d"] as const;
export const SIGNAL_INTERVALS = [...ST_FLIP_INTERVALS, ...EMA_INTERVALS] as const;
export const signalIntervals = (kind: string): readonly (typeof SIGNAL_INTERVALS)[number][] =>
  kind === ALIGN_MOMENTUM_TYPE ? ALIGN_MOMENTUM_INTERVALS
    : kind === ST_FLIP_DUAL_TYPE ? ST_FLIP_DUAL_INTERVALS
    : kind === DAILY_TOUCH_TYPE ? ["1d"]
    : kind === ST_FLIP_TYPE ? ST_FLIP_INTERVALS
    : EMA_INTERVALS;

// Only matching source intervals project each fixed-interval rule.
export function chartSupportsRule(kind: string | undefined, interval: string, sourceInterval?: string) {
  if (kind === ALIGN_MOMENTUM_TYPE) return interval === "1h" && (sourceInterval === undefined || sourceInterval === "1h");
  if (kind === ST_FLIP_DUAL_TYPE) return ST_FLIP_DUAL_INTERVALS.some(period => period === interval)
    && (sourceInterval === undefined || sourceInterval === interval);
  if (kind === DAILY_TOUCH_TYPE) return interval === "1d";
  if (kind === ST_FLIP_TYPE) return ST_FLIP_INTERVALS.some(period => period === interval)
    && (sourceInterval === undefined || sourceInterval === interval);
  return true;
}
const intervalMs: Record<string, number> = { "3m": 180_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000, "4h": 14_400_000, "1d": 86_400_000 };
export const SIGNAL_INTERVAL_LABEL: Record<string, string> = { "3m": "3 分钟", "5m": "5 分钟", "15m": "15 分钟", "1h": "1 小时", "4h": "4 小时", "1d": "1 日" };
// 信号列表保留窗口：与后端一致，条目自触发起保留 3 天。
export const RECENT_SIGNAL_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15_000;
const validInterval = (value: string) => (SIGNAL_INTERVALS as readonly string[]).includes(value);
const visibleText = (value: unknown, max: number): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= max && !/\p{C}/u.test(value);
const finiteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const aborted = () => new DOMException("请求已取消", "AbortError");
const invalidResponse = () => new Error("信号数据返回异常，请重试。");

export function signalPeriodLabel(row: SignalRow): string {
  return row.interval === "1d" ? "1D" : row.interval;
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
  const stamp = row.trigger_open_time;
  const ohlc = row.ohlc as Record<string, unknown> | undefined;
  const params = row.parameters as Record<string, unknown> | undefined;
  const { ema21, ema55, ema144 } = row;
  if (!finiteNumber(stamp) || !Number.isSafeInteger(stamp) || stamp <= 0 || stamp % intervalMs[interval] !== 0
      || stamp + intervalMs[interval] - 1 !== row.trigger_time
      || !ohlc || !finiteNumber(ohlc.open) || !finiteNumber(ohlc.high) || !finiteNumber(ohlc.low) || !finiteNumber(ohlc.close)
      || ohlc.low <= 0 || ohlc.low > Math.min(ohlc.open, ohlc.close) || ohlc.high < Math.max(ohlc.open, ohlc.close)
      || row.price !== ohlc.close
      || !signalIntervals(row.signal_type).some(period => period === interval)
      || !finiteNumber(ema21) || !finiteNumber(ema55) || Math.min(ema21, ema55) <= 0
      || params?.emaFast !== 21 || params.emaMid !== 55 || params.emaSlow !== 144) throw invalidResponse();
  const result: SignalRow = { symbol: row.symbol, interval, direction: row.direction, signal_type: row.signal_type, name: row.name,
    level: row.level, price: row.price, trigger_time: row.trigger_time, score: row.score, rule_version: signalRule(row.signal_type).version,
    trigger_open_time: stamp, ohlc: { open: ohlc.open, high: ohlc.high, low: ohlc.low, close: ohlc.close },
    ema21, ema55, parameters: { emaFast: 21, emaMid: 55, emaSlow: 144 } };
  if (row.signal_type === ST_FLIP_TYPE) {
    const { supertrend_flip_time: flip, supertrend_direction: trend } = row;
    if (row.level !== 55 || ohlc.low > ema55 || ohlc.high < ema55
        || !finiteNumber(flip) || !Number.isSafeInteger(flip) || flip < 0 || flip >= stamp || flip % intervalMs[interval] !== 0
        || (trend !== "up" && trend !== "down") || (trend === "up") !== (row.direction === "long")
        || params.supertrendPeriod !== ST_FLIP_PARAMS.supertrendPeriod
        || params.supertrendMultiplier !== ST_FLIP_PARAMS.supertrendMultiplier) throw invalidResponse();
    return { ...result, supertrend_flip_time: flip, supertrend_direction: trend,
      parameters: { ...result.parameters, ...ST_FLIP_PARAMS } };
  }
  if (!finiteNumber(ema144) || ema144 <= 0) throw invalidResponse();
  result.ema144 = ema144;
  if (row.signal_type === ST_FLIP_DUAL_TYPE) {
    const { supertrend_flip_time: flip, supertrend_direction: trend } = row;
    if (row.level !== 144 || !ST_FLIP_DUAL_INTERVALS.some(period => period === interval)
        || !finiteNumber(flip) || !Number.isSafeInteger(flip) || flip < 0 || flip > stamp || flip % intervalMs[interval] !== 0
        || (trend !== "up" && trend !== "down")
        || stFlipDualDirection(ohlc.low, ohlc.high, ema21, ema55, ema144, trend) !== row.direction
        || params.supertrendPeriod !== ST_FLIP_PARAMS.supertrendPeriod
        || params.supertrendMultiplier !== ST_FLIP_PARAMS.supertrendMultiplier) throw invalidResponse();
    const emaCrossTime = finiteNumber(row.ema_cross_time) && row.ema_cross_time >= 0 ? row.ema_cross_time : undefined;
    const barsSinceCross = finiteNumber(row.bars_since_ema_cross) && row.bars_since_ema_cross >= 0 ? row.bars_since_ema_cross : undefined;
    if (barsSinceCross !== undefined && barsSinceCross > ST_FLIP_DUAL_FAST_BARS) throw invalidResponse();
    const levels = Array.isArray(row.touch_levels) && row.touch_levels.every((v) => v === 55 || v === 144) && row.touch_levels.length > 0
      ? row.touch_levels
      : (stFlipDualTouches55And144(ohlc.low, ohlc.high, ema55, ema144) ? [55, 144] : [144]);
    return { ...result, touch_levels: levels, supertrend_flip_time: flip, supertrend_direction: trend,
      ...(emaCrossTime !== undefined ? { ema_cross_time: emaCrossTime } : {}),
      ...(barsSinceCross !== undefined ? { bars_since_ema_cross: barsSinceCross } : {}),
      parameters: { ...result.parameters, ...ST_FLIP_PARAMS } };
  }
  if (row.signal_type === ALIGN_MOMENTUM_TYPE) {
    const { stoch_k, previous_dif, previous_dea, macd_dif, macd_dea } = row;
    if (row.level !== 144 || interval !== "1h"
        || !finiteNumber(stoch_k) || stoch_k < 0 || stoch_k > 100
        || !finiteNumber(previous_dif) || !finiteNumber(previous_dea) || !finiteNumber(macd_dif) || !finiteNumber(macd_dea)
        || params.rsi !== 14 || params.stoch !== 14 || params.k !== 3
        || params.macdFast !== 12 || params.macdSlow !== 26 || params.macdSignal !== 9) throw invalidResponse();
    if (alignMomentumDirection(ohlc.low, ohlc.high, ema21, ema55, ema144, stoch_k, macd_dif, macd_dea) !== row.direction) throw invalidResponse();
    return { ...result, stoch_k, previous_dif, previous_dea, macd_dif, macd_dea,
      parameters: { ...result.parameters, rsi: 14, stoch: 14, k: 3, macdFast: 12, macdSlow: 26, macdSignal: 9 } };
  }
  if (row.signal_type === DAILY_TOUCH_TYPE) {
    if (row.level !== 144 || dailyTouchDirection(interval, ohlc.low, ohlc.high, ema21, ema55, ema144) !== row.direction) {
      throw invalidResponse();
    }
    return result;
  }
  if (row.signal_type === EMA55_TOUCH_TYPE) {
    const { stoch_k, previous_dif, previous_dea, macd_dif, macd_dea } = row;
    // A physical dual touch may have only one eligible line in this rule version.
    const touched = touchLevels(ohlc.low, ohlc.high, ema55, ema144);
    const levels = row.touch_levels;
    if (!Array.isArray(levels) || row.level !== levels[0] || levels.length > 2
        || levels.some((level, index) => !touched.includes(level) || (index > 0 && level <= levels[index - 1]))
        || !finiteNumber(stoch_k) || stoch_k < 0 || stoch_k > 100
        || !finiteNumber(previous_dif) || !finiteNumber(previous_dea) || !finiteNumber(macd_dif) || !finiteNumber(macd_dea)
        || params.rsi !== 14 || params.stoch !== 14 || params.k !== 3
        || params.macdFast !== 12 || params.macdSlow !== 26 || params.macdSignal !== 9) throw invalidResponse();
    if (touchDirection(ema21, ema144, stoch_k, macd_dif, macd_dea) !== row.direction) throw invalidResponse();
    return { ...result, touch_levels: levels, stoch_k, previous_dif, previous_dea, macd_dif, macd_dea,
      parameters: { ...result.parameters, rsi: 14, stoch: 14, k: 3, macdFast: 12, macdSlow: 26, macdSignal: 9 } };
  }
  if (row.level !== 144 || crossDirection(ohlc.open, ohlc.close, ema21, ema55, ema144) !== row.direction) throw invalidResponse();
  return result;
}

export function validateSignalRows(items: unknown, interval: string): SignalRow[] {
  if (!validInterval(interval) || !Array.isArray(items)) throw invalidResponse();
  const active = items.filter((row) => {
    if (!row || typeof row !== "object" || typeof row.signal_type !== "string") throw invalidResponse();
    return SIGNAL_TYPES.some(({ id, version }) => row.signal_type === id && row.rule_version === version);
  });
  return active.map((row) => validateRow(row, interval));
}

export function readNotificationSignal(value: unknown): SignalRow | undefined {
  if (!value || typeof value !== "object") return;
  const row = value as Record<string, unknown>;
  if (typeof row.interval !== "string" || !validInterval(row.interval)) return;
  return validateSignalRows([row], row.interval)[0];
}

export function candleSignalMarker(details: SignalDetails): SignalMarker {
  const { time, high, low, direction } = details;
  const style = details.signalType === ST_FLIP_DUAL_TYPE ? { color: ST_FLIP_DUAL_COLOR }
    : details.signalType === ALIGN_MOMENTUM_TYPE ? { color: ALIGN_MOMENTUM_COLOR }
    : details.signalType === ST_FLIP_TYPE ? { color: ST_FLIP_COLOR }
    : details.signalType === DAILY_TOUCH_TYPE ? { color: DAILY_TOUCH_COLOR }
    : details.momentum ? { color: EMA55_COLOR } : {};
  return direction === "short"
    ? { ...style, time, price: high, position: "above-candle", shape: "triangle-down", details }
    : { ...style, time, price: low, position: "below-candle", shape: "triangle-up", details };
}

export function signalRowToMarker(row: SignalRow): SignalMarker {
  const { trigger_open_time, ohlc, ema21, ema55, ema144, stoch_k, macd_dif, macd_dea } = row;
  const touch = row.signal_type === EMA55_TOUCH_TYPE || row.signal_type === ALIGN_MOMENTUM_TYPE;
  if ((row.signal_type === ST_FLIP_TYPE || row.signal_type === ST_FLIP_DUAL_TYPE) && trigger_open_time !== undefined && ohlc && finiteNumber(ema21)
      && finiteNumber(ema55) && finiteNumber(row.supertrend_flip_time)) {
    const crossBars = finiteNumber(row.bars_since_ema_cross)
      ? row.bars_since_ema_cross
      : finiteNumber(row.ema_cross_time)
        ? Math.max(0, Math.floor((trigger_open_time - row.ema_cross_time) / intervalMs[row.interval]))
        : undefined;
    return candleSignalMarker({ signalType: row.signal_type, time: trigger_open_time / 1000, direction: row.direction,
      ...ohlc, ema21, ema55, ...(finiteNumber(ema144) ? { ema144 } : {}), touchLevels: row.touch_levels,
      flipBars: (trigger_open_time - row.supertrend_flip_time) / intervalMs[row.interval],
      ...(crossBars !== undefined ? { crossBars } : {}) });
  }
  const momentum = touch && finiteNumber(stoch_k) && finiteNumber(macd_dif) && finiteNumber(macd_dea)
    ? { k: stoch_k, dif: macd_dif, dea: macd_dea } : undefined;
  if (trigger_open_time !== undefined && ohlc && finiteNumber(ema21) && finiteNumber(ema55) && finiteNumber(ema144)
      && (!touch || momentum)) {
    return candleSignalMarker({ signalType: row.signal_type, time: trigger_open_time / 1000, direction: row.direction, ...ohlc, ema21, ema55, ema144, momentum, touchLevels: row.touch_levels });
  }
  const style = row.signal_type === EMA_CROSS_TYPE ? {} : { color: signalRule(row.signal_type).color };
  return { ...style, time: Math.floor(row.trigger_time / 1000), price: row.price };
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
  const type = row.rule_version ? `${row.signal_type}@${row.rule_version}` : row.signal_type;
  return `${row.symbol}|${row.interval}|${type}|${row.direction}|${row.level}|${row.trigger_time}`;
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
    groups.flat().forEach((row) => { if (!unique.has(signalIdentity(row))) unique.set(signalIdentity(row), row); });
    return [...unique.values()].sort((a, b) => b.trigger_time - a.trigger_time || signalIdentity(a).localeCompare(signalIdentity(b)));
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
    watched.has(signalIdentity(row)) || isMonitored(row));
}

export function signalAge(triggerTime: number, now: number): string {
  const minutes = Math.max(0, Math.floor((now - triggerTime) / 60_000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 时前`;
  return `${Math.floor(minutes / 1440)} 天前`;
}
