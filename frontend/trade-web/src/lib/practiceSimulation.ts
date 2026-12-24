import type { Candle } from "./binance.js";
import type { PositionRow, PositionStrategyLevel } from "./tradeApi.js";

export type ReplaySpeedSeconds = 0.3 | 0.5 | 1;
export const REPLAY_SPEED_OPTIONS: readonly ReplaySpeedSeconds[] = [0.3, 0.5, 1];

export interface PracticeStrategy {
  id: string;
  name: string;
  levels: PositionStrategyLevel[];
}

export interface PracticeTradeEvent {
  time: number;
  price: number;
  label: string;
  realizedPnl: number;
}

export interface PracticeOrder {
  id: string;
  symbol: string;
  interval: string;
  side: "long" | "short";
  entryPrice: number;
  entryTime: number;
  entryIndex: number;
  initialStopPrice: number;
  currentStopPrice: number;
  trailingDistance: number | null;
  bestPrice: number;
  riskAmount: number;
  includeFee: boolean;
  initialNotional: number;
  remainingNotional: number;
  remainingRatio: number;
  entryFee: number;
  exitFee: number;
  hasTakeProfitRule: boolean;
  strategyName: string | null;
  strategyLevels: PositionStrategyLevel[];
  triggeredLevels: number;
  realizedPnl: number;
  status: "open" | "closed";
  closePrice: number | null;
  closeTime: number | null;
  closeIndex: number | null;
  closeReason: string | null;
  barsHeld: number;
  events: PracticeTradeEvent[];
}

export interface PracticeStats {
  totalOpened: number;
  openCount: number;
  closedCount: number;
  wins: number;
  losses: number;
  winRate: number | null;
  realizedPnl: number;
  unrealizedPnl: number;
}

const ENTRY_FEE_RATE = 0.0005;
const EXIT_FEE_RATE = 0.0005;
const COMBINED_FEE_RATE = ENTRY_FEE_RATE + EXIT_FEE_RATE;
const MIN_PREFIX_BARS = 300;
const MIN_FUTURE_BARS = 100;

export function pickRandomReplaySegment(
  candles: readonly Candle[],
  rng: () => number = Math.random,
): { startIndex: number; cursorIndex: number } {
  const total = candles.length;
  if (total <= 2) return { startIndex: Math.max(0, total - 1), cursorIndex: Math.max(0, total - 1) };
  let minStart = Math.min(MIN_PREFIX_BARS, Math.floor(total * 0.65));
  let maxStart = total - Math.min(MIN_FUTURE_BARS, Math.max(20, Math.floor(total * 0.2)));
  if (maxStart <= minStart) {
    minStart = Math.max(1, Math.floor(total * 0.5));
    maxStart = Math.max(minStart, total - 2);
  }
  const span = Math.max(1, maxStart - minStart + 1);
  const offset = Math.min(span - 1, Math.max(0, Math.floor(rng() * span)));
  const startIndex = minStart + offset;
  return { startIndex, cursorIndex: startIndex };
}

export function formatReplayDateTimeInput(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return "";
  const date = new Date(seconds * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function parseReplayDateTimeInput(value: string): number | null {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    date.getFullYear() !== year
    || date.getMonth() !== month - 1
    || date.getDate() !== day
    || date.getHours() !== hour
    || date.getMinutes() !== minute
  ) {
    return null;
  }
  return Math.floor(date.getTime() / 1000);
}

export function alignReplayTimeForInterval(
  currentTimeSeconds: number,
  fromSeconds: number,
  toSeconds: number,
): number {
  if (!Number.isFinite(currentTimeSeconds) || fromSeconds <= 0 || toSeconds <= 0) return currentTimeSeconds;
  if (fromSeconds === toSeconds) return currentTimeSeconds;
  const closeEnd = currentTimeSeconds + fromSeconds - 1;
  const bucketStart = Math.floor(closeEnd / toSeconds) * toSeconds;
  const bucketEnd = bucketStart + toSeconds - 1;
  return closeEnd >= bucketEnd ? bucketStart : bucketStart - toSeconds;
}

export function findReplayIndexByTime(candles: readonly Candle[], targetSeconds: number): number {
  if (!candles.length) return -1;
  if (targetSeconds <= candles[0].time) return 0;
  if (targetSeconds >= candles[candles.length - 1].time) return candles.length - 1;
  let low = 0;
  let high = candles.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (candles[mid].time <= targetSeconds) low = mid;
    else high = mid - 1;
  }
  return low;
}

export function mergeReplayCandles(older: readonly Candle[], existing: readonly Candle[]): Candle[] {
  const byTime = new Map<number, Candle>();
  for (const candle of older) byTime.set(candle.time, candle);
  for (const candle of existing) byTime.set(candle.time, candle);
  return [...byTime.values()].sort((a, b) => a.time - b.time);
}

export function openPracticeOrder(input: {
  id: string;
  symbol: string;
  interval: string;
  candle: Candle;
  candleIndex: number;
  stopPrice: number;
  riskAmount: number;
  includeFee: boolean;
  strategy: PracticeStrategy | null;
}): PracticeOrder | null {
  const entryPrice = input.candle.close;
  const stopPrice = input.stopPrice;
  const riskAmount = input.riskAmount;
  if (!Number.isFinite(entryPrice) || entryPrice <= 0 || !Number.isFinite(stopPrice) || stopPrice <= 0 || stopPrice === entryPrice || !Number.isFinite(riskAmount) || riskAmount <= 0) {
    return null;
  }
  const side: "long" | "short" = stopPrice < entryPrice ? "long" : "short";
  const stopRatio = Math.abs(entryPrice - stopPrice) / entryPrice;
  const initialNotional = riskAmount / (stopRatio + (input.includeFee ? COMBINED_FEE_RATE : 0));
  const entryFee = initialNotional * ENTRY_FEE_RATE;
  const levels = input.strategy?.levels
    ? [...input.strategy.levels].sort((a, b) => Number(a.profitRR) - Number(b.profitRR))
    : [];
  const hasTakeProfitRule = input.strategy !== null && levels.length > 0;
  return {
    id: input.id,
    symbol: input.symbol.toUpperCase(),
    interval: input.interval,
    side,
    entryPrice,
    entryTime: input.candle.time,
    entryIndex: input.candleIndex,
    initialStopPrice: stopPrice,
    currentStopPrice: stopPrice,
    trailingDistance: null,
    bestPrice: entryPrice,
    riskAmount,
    includeFee: input.includeFee,
    initialNotional,
    remainingNotional: initialNotional,
    remainingRatio: 1,
    entryFee,
    exitFee: 0,
    hasTakeProfitRule,
    strategyName: hasTakeProfitRule ? input.strategy?.name ?? null : null,
    strategyLevels: levels,
    triggeredLevels: 0,
    realizedPnl: -entryFee,
    status: "open",
    closePrice: null,
    closeTime: null,
    closeIndex: null,
    closeReason: null,
    barsHeld: 0,
    events: [{ time: input.candle.time, price: entryPrice, label: side === "long" ? "模拟开多" : "模拟开空", realizedPnl: -entryFee }],
  };
}

function legGrossPnl(order: PracticeOrder, exitPrice: number, ratio: number): number {
  const notional = order.initialNotional * ratio;
  const move = (exitPrice - order.entryPrice) / order.entryPrice;
  return notional * (order.side === "long" ? move : -move);
}

function tightenStop(order: PracticeOrder, candidate: number): number {
  if (!Number.isFinite(candidate) || candidate <= 0) return order.currentStopPrice;
  return order.side === "long"
    ? Math.max(order.currentStopPrice, candidate)
    : Math.min(order.currentStopPrice, candidate);
}

export function stepPracticeOrder(order: PracticeOrder, candle: Candle, candleIndex: number): PracticeOrder {
  if (order.status !== "open" || candleIndex <= order.entryIndex) return order;
  let next: PracticeOrder = {
    ...order,
    barsHeld: candleIndex - order.entryIndex,
    events: [...order.events],
  };

  const stopHit = next.side === "long"
    ? candle.low <= next.currentStopPrice
    : candle.high >= next.currentStopPrice;

  if (stopHit) {
    const exitPrice = next.currentStopPrice;
    const gross = legGrossPnl(next, exitPrice, next.remainingRatio);
    const closeNotional = next.initialNotional * next.remainingRatio * (exitPrice / next.entryPrice);
    const fee = closeNotional * EXIT_FEE_RATE;
    const netLeg = gross - fee;
    const atOrBetterThanEntry = next.side === "long"
      ? exitPrice >= next.entryPrice
      : exitPrice <= next.entryPrice;
    const reason = next.trailingDistance !== null
      ? "移动止损平仓"
      : atOrBetterThanEntry
        ? "保本止损平仓"
        : "触发止损平仓";
    next.realizedPnl += netLeg;
    next.exitFee += fee;
    next.remainingRatio = 0;
    next.remainingNotional = 0;
    next.status = "closed";
    next.closePrice = exitPrice;
    next.closeTime = candle.time;
    next.closeIndex = candleIndex;
    next.closeReason = reason;
    next.events.push({ time: candle.time, price: exitPrice, label: reason, realizedPnl: netLeg });
    return next;
  }

  const riskDist = Math.abs(next.entryPrice - next.initialStopPrice);

  if (next.hasTakeProfitRule && riskDist > 0) {
    while (next.triggeredLevels < next.strategyLevels.length && next.remainingRatio > 1e-6) {
      const level = next.strategyLevels[next.triggeredLevels];
      const profitRR = Number(level.profitRR);
      if (!Number.isFinite(profitRR) || profitRR <= 0) {
        next.triggeredLevels += 1;
        continue;
      }
      const targetPrice = next.side === "long"
        ? next.entryPrice + profitRR * riskDist
        : next.entryPrice - profitRR * riskDist;
      const tpHit = next.side === "long" ? candle.high >= targetPrice : candle.low <= targetPrice;
      if (!tpHit) break;

      const reducePct = Math.max(0, Math.min(100, Number(level.reducePosition) || 0)) / 100;
      const legRatio = Math.min(next.remainingRatio, reducePct);
      let netLeg = 0;
      if (legRatio > 1e-6) {
        const gross = legGrossPnl(next, targetPrice, legRatio);
        const closeNotional = next.initialNotional * legRatio * (targetPrice / next.entryPrice);
        const fee = closeNotional * EXIT_FEE_RATE;
        netLeg = gross - fee;
        next.realizedPnl += netLeg;
        next.exitFee += fee;
        next.remainingRatio = Math.max(0, next.remainingRatio - legRatio);
        next.remainingNotional = next.initialNotional * next.remainingRatio;
      }
      if (level.stopLossType === "absoluteRR" && level.stopLossAbsoluteRR !== null && level.stopLossAbsoluteRR !== undefined) {
        const absRR = Number(level.stopLossAbsoluteRR);
        if (Number.isFinite(absRR)) {
          const candidate = next.side === "long"
            ? next.entryPrice + absRR * riskDist
            : next.entryPrice - absRR * riskDist;
          next.currentStopPrice = tightenStop(next, candidate);
        }
      } else if (level.stopLossType === "fixedRR" && level.stopLossRR !== null && level.stopLossRR !== undefined) {
        const trailRR = Number(level.stopLossRR);
        if (Number.isFinite(trailRR) && trailRR > 0) {
          next.trailingDistance = trailRR * riskDist;
        }
      }
      next.triggeredLevels += 1;
      next.events.push({
        time: candle.time,
        price: targetPrice,
        label: legRatio > 1e-6
          ? `止盈 L${next.triggeredLevels}（减仓 ${Math.round(legRatio * 100)}%）`
          : `止盈 L${next.triggeredLevels}（移动止损）`,
        realizedPnl: netLeg,
      });

      if (next.remainingRatio <= 1e-6) {
        next.remainingRatio = 0;
        next.remainingNotional = 0;
        next.status = "closed";
        next.closePrice = targetPrice;
        next.closeTime = candle.time;
        next.closeIndex = candleIndex;
        next.closeReason = "止盈全部平仓";
        return next;
      }
    }
  }

  next.bestPrice = next.side === "long"
    ? Math.max(next.bestPrice, candle.high)
    : Math.min(next.bestPrice, candle.low);
  if (next.trailingDistance !== null) {
    const trailCandidate = next.side === "long"
      ? next.bestPrice - next.trailingDistance
      : next.bestPrice + next.trailingDistance;
    next.currentStopPrice = tightenStop(next, trailCandidate);
  }

  return next;
}

export function closePracticeOrderManually(
  order: PracticeOrder,
  candle: Candle,
  candleIndex: number,
  reason = "手动平仓",
): PracticeOrder {
  if (order.status !== "open") return order;
  const exitPrice = candle.close;
  const gross = legGrossPnl(order, exitPrice, order.remainingRatio);
  const closeNotional = order.initialNotional * order.remainingRatio * (exitPrice / order.entryPrice);
  const fee = closeNotional * EXIT_FEE_RATE;
  const netLeg = gross - fee;
  return {
    ...order,
    barsHeld: Math.max(order.barsHeld, candleIndex - order.entryIndex),
    realizedPnl: order.realizedPnl + netLeg,
    exitFee: order.exitFee + fee,
    remainingRatio: 0,
    remainingNotional: 0,
    status: "closed",
    closePrice: exitPrice,
    closeTime: candle.time,
    closeIndex: candleIndex,
    closeReason: reason,
    events: [...order.events, { time: candle.time, price: exitPrice, label: reason, realizedPnl: netLeg }],
  };
}

/** Resolve a simulated position that has a take-profit rule to its final closed outcome across future bars. */
export function resolvePracticeOrderWithRule(
  order: PracticeOrder,
  candles: readonly Candle[],
  fromIndex: number,
): PracticeOrder {
  if (order.status === "closed" || !order.hasTakeProfitRule) return order;
  let current = order;
  const start = Math.max(fromIndex + 1, order.entryIndex + 1);
  for (let i = start; i < candles.length; i += 1) {
    current = stepPracticeOrder(current, candles[i], i);
    if (current.status === "closed") return current;
  }
  const lastIndex = candles.length - 1;
  if (lastIndex >= 0 && current.status === "open") {
    return closePracticeOrderManually(current, candles[lastIndex], lastIndex, "样本段结束平仓");
  }
  return current;
}

export function setPracticeOrderBreakEven(order: PracticeOrder, markPrice: number): PracticeOrder | null {
  if (order.status !== "open") return null;
  const favorable = order.side === "long" ? markPrice > order.entryPrice : markPrice < order.entryPrice;
  if (!favorable) return null;
  const nextStop = tightenStop(order, order.entryPrice);
  return {
    ...order,
    currentStopPrice: nextStop,
    events: [...order.events, { time: order.entryTime, price: nextStop, label: "一键保本", realizedPnl: 0 }],
  };
}

export function unrealizedPracticePnl(order: PracticeOrder, markPrice: number): number {
  if (order.status !== "open" || !Number.isFinite(markPrice) || markPrice <= 0) return 0;
  return legGrossPnl(order, markPrice, order.remainingRatio);
}

export function computePracticeStats(
  orders: readonly PracticeOrder[],
  priceMap: Record<string, number>,
): PracticeStats {
  let openCount = 0;
  let closedCount = 0;
  let wins = 0;
  let losses = 0;
  let realizedPnl = 0;
  let unrealizedPnl = 0;
  for (const order of orders) {
    if (order.status === "open") {
      openCount += 1;
      realizedPnl += order.realizedPnl;
      const mark = priceMap[order.symbol] ?? order.entryPrice;
      unrealizedPnl += unrealizedPracticePnl(order, mark);
    } else {
      closedCount += 1;
      realizedPnl += order.realizedPnl;
      if (order.realizedPnl > 0) wins += 1;
      else if (order.realizedPnl < 0) losses += 1;
    }
  }
  return {
    totalOpened: orders.length,
    openCount,
    closedCount,
    wins,
    losses,
    winRate: closedCount > 0 ? (wins / closedCount) * 100 : null,
    realizedPnl,
    unrealizedPnl,
  };
}

/** Convert an open PracticeOrder into the PositionRow shape consumed by KlineChart trade lines. */
export function practiceOrderToPositionRow(order: PracticeOrder, markPrice: number): PositionRow {
  const pnl = unrealizedPracticePnl(order, markPrice);
  const ratio = order.entryPrice > 0
    ? ((markPrice - order.entryPrice) / order.entryPrice) * (order.side === "long" ? 1 : -1)
    : 0;
  const riskDist = Math.abs(order.entryPrice - order.initialStopPrice);
  const firstTpLevel = order.hasTakeProfitRule && order.triggeredLevels < order.strategyLevels.length
    ? order.strategyLevels[order.triggeredLevels]
    : null;
  const firstTpPrice = firstTpLevel && riskDist > 0
    ? order.entryPrice + (order.side === "long" ? 1 : -1) * Number(firstTpLevel.profitRR) * riskDist
    : null;
  const tpPnl = firstTpPrice !== null ? legGrossPnl(order, firstTpPrice, order.remainingRatio) : null;
  const breakEvenSet = order.side === "long"
    ? order.currentStopPrice >= order.entryPrice
    : order.currentStopPrice <= order.entryPrice;
  const numericId = Math.abs(order.id.split("").reduce((acc, ch) => ((acc * 31) + ch.charCodeAt(0)) | 0, 7)) || 1;
  return {
    id: numericId,
    symbol: order.symbol,
    side: order.side === "long" ? 0 : 1,
    leverage: 10,
    position_amount: order.remainingNotional,
    margin: order.remainingNotional / 10,
    pnl,
    pnl_ratio: ratio,
    open_price: order.entryPrice,
    current_price: markPrice,
    stop_loss_price: order.currentStopPrice,
    stop_loss_pnl: -Math.abs(legGrossPnl(order, order.currentStopPrice, order.remainingRatio)),
    market_stop_price: order.currentStopPrice,
    manual_take_profit_price: firstTpPrice,
    manual_take_profit_pnl: tpPnl,
    break_even_set: breakEvenSet,
    initial_stop_price: order.initialStopPrice,
    estimated_total_fee: order.entryFee * 2,
    entry_realized_fee: order.entryFee,
    entry_fee_status: "confirmed",
    entry_fee_asset: "USDT",
    position_origin: "practice",
    opened_at: order.entryTime * 1000,
    created_at: order.entryTime * 1000,
    strategy_status: order.hasTakeProfitRule ? 1 : 0,
    strategy_name: order.strategyName ?? undefined,
    strategy_config: order.hasTakeProfitRule ? order.strategyLevels : null,
  };
}
