import type { Candle } from "./binance";
import type { BollingerLevels, IndicatorRow } from "./analysisTypes";

// 前端认识的周期全集：任何"按周期取桶宽"的代码只能查这张表。
// 缺条目是编译错误，不再是静默按 60 秒聚合（那会把 1m 根追加进大周期图＝蜡烛挤成一片）。
export const knownIntervals = ["1m", "2m", "3m", "5m", "10m", "15m", "30m", "1h", "2h", "4h", "8h", "12h", "16h", "1d", "3d", "1w"] as const;
export type KnownInterval = typeof knownIntervals[number];

export const intervalSeconds: Record<KnownInterval, number> = {
  "1m": 60, "2m": 120, "3m": 180, "5m": 300, "10m": 600, "15m": 900,
  "30m": 1800, "1h": 3600, "2h": 7200, "4h": 14400, "8h": 28800,
  "12h": 43200, "16h": 57600, "1d": 86400, "3d": 259200, "1w": 604800,
};

/** 后端 MarketCandle 实际存在的全部周期；工具条快捷周期从此处选取。 */
export const chartIntervals = ["1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "8h", "12h", "16h", "1d", "3d", "1w"] as const satisfies readonly KnownInterval[];
export type ChartInterval = typeof chartIntervals[number];

export const chartIntervalLabels: Record<ChartInterval, string> = {
  "1m": "1分",
  "3m": "3分",
  "5m": "5分",
  "15m": "15分",
  "30m": "30分",
  "1h": "1小时",
  "2h": "2小时",
  "4h": "4小时",
  "8h": "8小时",
  "12h": "12小时",
  "16h": "16小时",
  "1d": "1天",
  "3d": "3天",
  "1w": "1周",
};

export function isChartInterval(value: unknown): value is ChartInterval {
  return typeof value === "string" && (chartIntervals as readonly string[]).includes(value);
}

/** 距当前周期 K 线收盘的倒计时文本：<1h 显示 MM:SS，>=1h 显示 HH:MM:SS。 */
export function formatCandleCountdown(candleOpenTimeSeconds: number, periodSeconds: number, nowMs = Date.now()): string {
  if (!Number.isFinite(candleOpenTimeSeconds) || !Number.isFinite(periodSeconds) || periodSeconds <= 0) return "";
  const remaining = Math.max(0, Math.floor(candleOpenTimeSeconds + periodSeconds - nowMs / 1000));
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

// Match market_stream.core.bucket_open_time: weeks begin on Monday at 00:00 UTC.
export function bucketStart(time: number, seconds: number) {
  const offset = seconds === intervalSeconds["1w"] ? 4 * intervalSeconds["1d"] : 0;
  return Math.floor((time - offset) / seconds) * seconds + offset;
}

/** A gap starts a new observation history; unfinished candles cannot confirm indicators. */
export function continuousClosedCandles(candles: Candle[], seconds: number, now: number): Candle[] {
  const ordered = [...new Map(candles.filter((candle) =>
    candle.time + seconds <= now &&
    candle.time === bucketStart(candle.time, seconds) &&
    [candle.time, candle.open, candle.high, candle.low, candle.close, candle.volume].every(Number.isFinite) &&
    candle.low > 0 && candle.high >= candle.low &&
    candle.open >= candle.low && candle.open <= candle.high &&
    candle.close >= candle.low && candle.close <= candle.high,
  ).map((candle) => [candle.time, candle])).values()].sort((a, b) => a.time - b.time);
  let start = 0;
  for (let index = 1; index < ordered.length; index++) {
    if (ordered[index].time - ordered[index - 1].time !== seconds) start = index;
  }
  return ordered.slice(start);
}

function ema(values: number[], length: number): Array<number | null> {
  const result: Array<number | null> = values.map(() => null);
  if (values.length < length) return result;
  let current = values.slice(0, length).reduce((sum, value) => sum + value, 0) / length;
  result[length - 1] = current;
  const alpha = 2 / (length + 1);
  for (let index = length; index < values.length; index++) {
    current += alpha * (values[index] - current);
    result[index] = current;
  }
  return result;
}

function last<T>(values: T[]): T | null {
  return values.length ? values[values.length - 1] : null;
}

export function bollingerLevels(candles: Candle[], label: string): BollingerLevels | null {
  if (candles.length < 20) return null;
  const closes = candles.slice(-20).map((candle) => candle.close);
  const middle = closes.reduce((sum, close) => sum + close, 0) / closes.length;
  const deviation = Math.sqrt(closes.reduce((sum, close) => sum + (close - middle) ** 2, 0) / closes.length);
  return { upper: middle + 2 * deviation, middle, lower: middle - 2 * deviation, label };
}

function stochRsi(closes: number[]): { k: number | null; d: number | null } {
  if (closes.length < 32) return { k: null, d: null };
  const rsi: number[] = [];
  let gain = 0;
  let loss = 0;
  for (let index = 1; index <= 14; index++) {
    const delta = closes[index] - closes[index - 1];
    gain += Math.max(0, delta) / 14;
    loss += Math.max(0, -delta) / 14;
  }
  const value = () => gain === 0 && loss === 0 ? 50 : loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  rsi.push(value());
  for (let index = 15; index < closes.length; index++) {
    const delta = closes[index] - closes[index - 1];
    gain = (gain * 13 + Math.max(0, delta)) / 14;
    loss = (loss * 13 + Math.max(0, -delta)) / 14;
    rsi.push(value());
  }
  const stochastic: number[] = [];
  for (let index = 13; index < rsi.length; index++) {
    const window = rsi.slice(index - 13, index + 1);
    const low = Math.min(...window);
    const high = Math.max(...window);
    stochastic.push(high === low ? 50 : (rsi[index] - low) / (high - low) * 100);
  }
  const kValues: number[] = [];
  for (let index = 2; index < stochastic.length; index++) {
    kValues.push((stochastic[index - 2] + stochastic[index - 1] + stochastic[index]) / 3);
  }
  return { k: last(kValues), d: kValues.length >= 3 ? kValues.slice(-3).reduce((sum, number) => sum + number, 0) / 3 : null };
}

export function buildIndicatorRow(interval: KnownInterval, candles: Candle[], now: number): IndicatorRow {
  const seconds = intervalSeconds[interval];
  const closed = continuousClosedCandles(candles, seconds, now);
  const closes = closed.map((candle) => candle.close);
  const current = last(closes);
  const previous = closes.length > 1 ? closes[closes.length - 2] : null;
  const ema21 = last(ema(closes, 21));
  const ema55 = last(ema(closes, 55));
  const ema144 = last(ema(closes, 144));
  const fast = ema(closes, 12);
  const slow = ema(closes, 26);
  const differences = closes.flatMap((_, index) => {
    const a = fast[index];
    const b = slow[index];
    return a !== null && b !== null ? [a - b] : [];
  });
  const signal = last(ema(differences, 9));
  const difference = last(differences);
  const stochastic = stochRsi(closes);
  const latestClose = closed.length ? closed[closed.length - 1].time + seconds : null;
  const stale = latestClose !== null && latestClose < bucketStart(now, seconds);
  const sufficient = ema144 !== null && signal !== null && stochastic.d !== null;
  return {
    interval,
    label: interval === "1d" ? "24H" : interval.toUpperCase(),
    price: current,
    change: current !== null && previous !== null && previous > 0 ? (current / previous - 1) * 100 : null,
    ema21, ema55, ema144,
    macd: difference !== null && signal !== null ? difference - signal : null,
    stochK: stochastic.k,
    stochD: stochastic.d,
    boll: bollingerLevels(closed, interval === "1d" ? "24H" : interval.toUpperCase()),
    trend: ema21 !== null && ema55 !== null && ema144 !== null
      ? ema21 > ema55 && ema55 > ema144 ? "up" : ema21 < ema55 && ema55 < ema144 ? "down" : "neutral"
      : "neutral",
    status: !sufficient ? "waiting" : stale ? "stale" : "ready",
  };
}
