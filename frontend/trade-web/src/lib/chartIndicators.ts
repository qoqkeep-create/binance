import type { Candle } from "./binance";
import { DEFAULT_INDICATORS, selectedSupertrend, supertrendKey, type IndicatorSettings } from "./indicatorSettings.js";

export interface SupertrendPoint { value: number | null; direction: 1 | -1 | null }
export interface MacdPoint { dif: number | null; dea: number | null; histogram: number | null }
export interface StochPoint { k: number | null; d: number | null }
export interface KdjPoint { k: number | null; d: number | null; j: number | null }
export interface BollPoint { upper: number | null; mid: number | null; lower: number | null }

export interface ChartIndicatorSeries {
  times: number[];
  ema21: Array<number | null>;
  ema55: Array<number | null>;
  ema144: Array<number | null>;
  supertrend: SupertrendPoint[];
  boll: BollPoint[];
  macd: MacdPoint[];
  stoch: StochPoint[];
  kdj: KdjPoint[];
}

export function ema(values: Array<number | null>, length: number): Array<number | null> {
  const result = values.map(() => null as number | null);
  let count = 0;
  let sum = 0;
  let current: number | null = null;
  const alpha = 2 / (length + 1);
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value === null) { count = 0; sum = 0; current = null; continue; }
    if (current === null) {
      count += 1;
      sum += value;
      if (count === length) { current = sum / length; result[index] = current; }
      continue;
    }
    current += alpha * (value - current);
    result[index] = current;
  }
  return result;
}

export function wilderAtr(candles: Candle[], length: number): Array<number | null> {
  const result = candles.map(() => null as number | null);
  const trs: number[] = [];
  let atr: number | null = null;
  for (let index = 0; index < candles.length; index += 1) {
    const candle = candles[index];
    const previousClose = index > 0 ? candles[index - 1].close : candle.close;
    const tr = Math.max(candle.high - candle.low, Math.abs(candle.high - previousClose), Math.abs(candle.low - previousClose));
    if (atr === null) {
      trs.push(tr);
      if (trs.length === length) { atr = trs.reduce((sum, value) => sum + value, 0) / length; result[index] = atr; }
      continue;
    }
    atr = (atr * (length - 1) + tr) / length;
    result[index] = atr;
  }
  return result;
}

export function supertrend(candles: Candle[], length = 10, multiplier = 6): SupertrendPoint[] {
  const atr = wilderAtr(candles, length);
  const result: SupertrendPoint[] = candles.map(() => ({ value: null, direction: null }));
  let upper: number | null = null;
  let lower: number | null = null;
  let direction: 1 | -1 = 1;
  for (let index = 0; index < candles.length; index += 1) {
    const candle = candles[index];
    const atrValue = atr[index];
    if (atrValue === null) continue;
    const mid = (candle.high + candle.low) / 2;
    const basicUpper = mid + multiplier * atrValue;
    const basicLower = mid - multiplier * atrValue;
    const previousClose = index > 0 ? candles[index - 1].close : candle.close;
    const prevUpper = upper;
    const prevLower = lower;
    upper = upper === null || basicUpper < upper || previousClose > upper ? basicUpper : upper;
    lower = lower === null || basicLower > lower || previousClose < lower ? basicLower : lower;
    // 对齐 TradingView ta.supertrend：翻转用「前一根」最终轨判断，而非当根更新后的轨。
    if (prevUpper !== null && candle.close > prevUpper) direction = 1;
    else if (prevLower !== null && candle.close < prevLower) direction = -1;
    result[index] = { value: direction === 1 ? lower : upper, direction };
  }
  return result;
}

export function macd(closes: Array<number | null>, fast = 12, slow = 26, signal = 9): MacdPoint[] {
  const fastEma = ema(closes, fast);
  const slowEma = ema(closes, slow);
  const dif = closes.map((_, index) => fastEma[index] !== null && slowEma[index] !== null ? fastEma[index]! - slowEma[index]! : null);
  const dea = ema(dif, signal);
  return closes.map((_, index) => ({
    dif: dif[index],
    dea: dea[index],
    // iOS/中国惯例 MACD 柱为 2×(DIF−DEA)。
    histogram: dif[index] !== null && dea[index] !== null ? 2 * (dif[index]! - dea[index]!) : null,
  }));
}

function rsi(closes: number[], length = 14): Array<number | null> {
  const result = closes.map(() => null as number | null);
  if (closes.length <= length) return result;
  let gain = 0;
  let loss = 0;
  for (let index = 1; index <= length; index += 1) {
    const delta = closes[index] - closes[index - 1];
    gain += Math.max(0, delta);
    loss += Math.max(0, -delta);
  }
  const value = () => gain === 0 && loss === 0 ? 50 : loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  result[length] = value();
  for (let index = length + 1; index < closes.length; index += 1) {
    const delta = closes[index] - closes[index - 1];
    gain = (gain * (length - 1) + Math.max(0, delta)) / length;
    loss = (loss * (length - 1) + Math.max(0, -delta)) / length;
    result[index] = value();
  }
  return result;
}

function rollingAverage(values: Array<number | null>, index: number, length: number) {
  const window = values.slice(Math.max(0, index - length + 1), index + 1);
  return window.length === length && window.every((value) => value !== null)
    ? (window as number[]).reduce((sum, value) => sum + value, 0) / length
    : null;
}

export function stochRsi(closes: number[], rsiLength = 14, stochLength = 14, kLength = 3, dLength = 3): StochPoint[] {
  const rsiValues = rsi(closes, rsiLength);
  const stochastic = rsiValues.map((value, index) => {
    if (value === null) return null;
    const window = rsiValues.slice(Math.max(0, index - stochLength + 1), index + 1);
    if (window.length !== stochLength || window.some((item) => item === null)) return null;
    const low = Math.min(...(window as number[]));
    const high = Math.max(...(window as number[]));
    return high === low ? 50 : (value - low) / (high - low) * 100;
  });
  const k = stochastic.map((_, index) => rollingAverage(stochastic, index, kLength));
  const d = k.map((_, index) => rollingAverage(k, index, dLength));
  return closes.map((_, index) => ({ k: k[index], d: d[index] }));
}

/** KDJ：对齐 iOS advanceKDJ——窗口 period 内高低算 RSV（平盘取 0），K/D 以 50 起步平滑，J=3K−2D。 */
function kdj(candles: Candle[], period = 9, kSmoothing = 3, dSmoothing = 3): KdjPoint[] {
  const result: KdjPoint[] = candles.map(() => ({ k: null, d: null, j: null }));
  let kValue = 50;
  let dValue = 50;
  for (let index = period - 1; index < candles.length; index += 1) {
    let highest = -Infinity;
    let lowest = Infinity;
    for (let win = index - period + 1; win <= index; win += 1) {
      highest = Math.max(highest, candles[win].high);
      lowest = Math.min(lowest, candles[win].low);
    }
    const range = highest - lowest;
    const rsv = range > 0 ? (100 * (candles[index].close - lowest)) / range : 0;
    const nextK = (kValue * (kSmoothing - 1) + rsv) / kSmoothing;
    const nextD = (dValue * (dSmoothing - 1) + nextK) / dSmoothing;
    const nextJ = 3 * nextK - 2 * nextD;
    if (!Number.isFinite(nextK) || !Number.isFinite(nextD) || !Number.isFinite(nextJ)) continue;
    kValue = nextK;
    dValue = nextD;
    result[index] = { k: nextK, d: nextD, j: nextJ };
  }
  return result;
}

/** 布林带：SMA 中轨 ± 倍数×总体标准差（对齐 TradingView BOLL 口径，除 N 不除 N−1）。 */
function boll(closes: number[], period = 20, multiplier = 2): BollPoint[] {
  const result: BollPoint[] = closes.map(() => ({ upper: null, mid: null, lower: null }));
  for (let index = 0; index < closes.length; index += 1) {
    if (index + 1 < period) continue;
    const window = closes.slice(index - period + 1, index + 1);
    const mid = window.reduce((sum, value) => sum + value, 0) / period;
    const variance = window.reduce((sum, value) => sum + (value - mid) * (value - mid), 0) / period;
    const deviation = Math.sqrt(variance);
    result[index] = { upper: mid + multiplier * deviation, mid, lower: mid - multiplier * deviation };
  }
  return result;
}

/** Aligned EMA/Supertrend/BOLL/MACD/StochRSI series mirroring the iOS chart parameters. */
export function buildChartIndicators(candles: Candle[], settings: IndicatorSettings = DEFAULT_INDICATORS,
  trend = settings[supertrendKey(selectedSupertrend(settings) ?? 6)]): ChartIndicatorSeries {
  const ordered = [...candles].sort((a, b) => a.time - b.time);
  const closes = ordered.map((candle) => candle.close);
  const macdPoints = macd(closes, settings.macd.fast, settings.macd.slow, settings.macd.signal);
  const stochPoints = stochRsi(closes, settings.stoch.rsi, settings.stoch.stoch, settings.stoch.k, settings.stoch.d);
  const kdjPoints = kdj(ordered, settings.kdj.period, settings.kdj.k, settings.kdj.d);
  const supertrendPoints = supertrend(ordered, trend.period, trend.multiplier);
  return {
    times: ordered.map((candle) => candle.time),
    ema21: ema(closes, settings.ema.periods[0]),
    ema55: ema(closes, settings.ema.periods[1]),
    ema144: ema(closes, settings.ema.periods[2]),
    supertrend: supertrendPoints,
    boll: boll(closes, settings.boll.period, settings.boll.multiplier),
    macd: macdPoints,
    stoch: stochPoints,
    kdj: kdjPoints,
  };
}
