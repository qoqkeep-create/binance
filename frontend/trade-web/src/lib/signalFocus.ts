import type { Candle } from "./binance";

/** 信号返回收盘毫秒时间减 1；秒时间戳须归回所属周期的开盘时间。 */
export const signalCandleTime = (seconds: number, intervalSeconds: number) => Math.floor(seconds / intervalSeconds) * intervalSeconds;
export function signalCandleIndex(candles: readonly Candle[], seconds: number, intervalSeconds: number): number {
  const time = signalCandleTime(seconds, intervalSeconds);
  return candles.findIndex((candle) => candle.time === time);
}
export function signalFocusRange(index: number, visibleBars: number) {
  const half = Math.max(5, visibleBars / 2);
  return { from: index - half, to: index + half };
}

/** 直接读取目标周围的连续窗口，不以“从最新往前最多 3000 根”限制历史信号。 */
export async function fetchSignalWindow(
  seconds: number,
  intervalSeconds: number,
  load: (limit: number, beforeOpenTime: number, signal: AbortSignal) => Promise<Candle[]>,
  signal: AbortSignal,
): Promise<Candle[]> {
  signal.throwIfAborted();
  const time = signalCandleTime(seconds, intervalSeconds);
  const candles = await load(300, (time + 151 * intervalSeconds) * 1000, signal);
  signal.throwIfAborted();
  return [...new Map(candles.map((candle) => [candle.time, candle])).values()].sort((a, b) => a.time - b.time);
}
