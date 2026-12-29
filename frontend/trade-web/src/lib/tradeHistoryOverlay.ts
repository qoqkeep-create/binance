import type { Candle } from "./binance.js";
import { isLongSide, type HistoryRow } from "./tradeApi.js";

export interface HistoryTradeOverlay {
  id: number;
  symbol: string;
  side: "long" | "short";
  entryTime: number;
  entryPrice: number;
  exitTime: number;
  exitPrice: number;
  pnl: number | null;
  focusKey: string;
}

export function parseHistoryTimestamp(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return null;
    return value > 1e11 ? Math.floor(value / 1000) : Math.floor(value);
  }
  const text = String(value).trim();
  if (!text) return null;
  if (/^\d+(\.\d+)?$/.test(text)) {
    const num = Number(text);
    if (!Number.isFinite(num) || num <= 0) return null;
    return num > 1e11 ? Math.floor(num / 1000) : Math.floor(num);
  }
  const normalized = text.includes("T") ? text : text.replace(" ", "T");
  const ms = Date.parse(normalized);
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return Math.floor(ms / 1000);
}

export function historyRowToOverlay(row: HistoryRow, nonce = Date.now()): HistoryTradeOverlay | null {
  const symbol = String(row.symbol || "").trim().toUpperCase();
  const entryPrice = Number(row.open_price);
  const exitPrice = Number(row.close_price);
  if (!symbol || !Number.isFinite(entryPrice) || entryPrice <= 0 || !Number.isFinite(exitPrice) || exitPrice <= 0) {
    return null;
  }
  const opened = parseHistoryTimestamp(row.opened_at);
  const closed = parseHistoryTimestamp(row.closed_at);
  const entryTime = opened ?? closed;
  const rawExit = closed ?? opened;
  if (entryTime === null || rawExit === null) return null;
  const exitTime = rawExit >= entryTime ? rawExit : entryTime;
  const rawPnl = row.pnl === null || row.pnl === undefined || row.pnl === "" ? null : Number(row.pnl);
  const pnl = rawPnl !== null && Number.isFinite(rawPnl) ? rawPnl : null;
  return {
    id: row.id,
    symbol,
    side: isLongSide(row.side) ? "long" : "short",
    entryTime,
    entryPrice,
    exitTime,
    exitPrice,
    pnl,
    focusKey: `history:${row.id}:${nonce}`,
  };
}

export function historyOverlayFocusTime(overlay: HistoryTradeOverlay): number {
  return Math.floor((overlay.entryTime + overlay.exitTime) / 2);
}

export function findOverlayCandleIndex(candles: readonly Candle[], timestampSec: number, intervalSec: number): number {
  if (!candles.length || !Number.isFinite(timestampSec) || intervalSec <= 0) return -1;
  const first = candles[0];
  const last = candles[candles.length - 1];
  if (timestampSec < first.time || timestampSec >= last.time + intervalSec) return -1;
  let lo = 0;
  let hi = candles.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const t = candles[mid].time;
    if (timestampSec < t) {
      hi = mid - 1;
    } else if (timestampSec >= t + intervalSec) {
      lo = mid + 1;
    } else {
      return mid;
    }
  }
  // If there's a small candle gap, snap to the nearest loaded bar inside bounds.
  if (hi >= 0 && lo < candles.length) {
    return Math.abs(timestampSec - candles[hi].time) <= Math.abs(candles[lo].time - timestampSec) ? hi : lo;
  }
  return hi >= 0 ? hi : lo < candles.length ? lo : -1;
}

export function historyOverlayVisibleRange(
  candles: readonly Candle[],
  overlay: HistoryTradeOverlay,
  intervalSec: number,
  minBars: number,
): { from: number; to: number } | null {
  const entryIdx = findOverlayCandleIndex(candles, overlay.entryTime, intervalSec);
  const exitIdx = findOverlayCandleIndex(candles, overlay.exitTime, intervalSec);
  if (entryIdx < 0 && exitIdx < 0) return null;
  const left = entryIdx >= 0 && exitIdx >= 0 ? Math.min(entryIdx, exitIdx) : Math.max(entryIdx, exitIdx);
  const right = entryIdx >= 0 && exitIdx >= 0 ? Math.max(entryIdx, exitIdx) : left;
  const span = Math.max(1, right - left + 1);
  const targetWidth = Math.max(minBars, Math.ceil(span * 1.8));
  const center = (left + right) / 2;
  const half = targetWidth / 2;
  const from = Math.max(-4, center - half);
  return {
    from,
    to: Math.max(center + half, from + targetWidth),
  };
}
