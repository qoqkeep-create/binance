import { isUsdtMarketSymbol } from "./marketSymbol.js";
import type { ReviewResult, ReviewTrade } from "./tradeReview.js";

const cacheKey = (owner: string) => `trade-web.review.v1.${owner}`;
const decimal = (n: unknown) => typeof n === "string" && /^[+-]?\d{1,18}(?:\.\d{1,24})?$/.test(n);

// Whitelist the normalized settlement fields. Neither image data nor presentation
// state belongs in the cache. Treat local storage as untrusted on every read.
export function reviewRecords(value: unknown): ReviewResult | undefined {
  const result = value as Partial<ReviewResult> | null;
  if (!Array.isArray(result?.trades) || !result.trades.length || result.trades.length > 40) return;
  const trades: ReviewTrade[] = [];
  for (const row of result.trades) {
    if (!row || !isUsdtMarketSymbol(row.symbol)) return;
    const { symbol, side, openTime, closeTime, openPrice, closePrice, leverage, quantity, pnl, roi } = row;
    if ((side !== "long" && side !== "short") || !Number.isSafeInteger(openTime) || !Number.isSafeInteger(closeTime)
      || openTime <= 0 || openTime > closeTime || closeTime > 253402271999
      || !decimal(openPrice) || !decimal(closePrice) || Number(openPrice) <= 0 || Number(closePrice) <= 0
      || ![leverage, quantity, pnl, roi].every((n) => n == null || decimal(n))) return;
    trades.push({ symbol, side, openTime, closeTime, openPrice, closePrice, leverage, quantity, pnl, roi });
  }
  const skipped = result.skipped;
  return { trades, skipped: typeof skipped === "number" && Number.isInteger(skipped) && skipped >= 0 ? skipped : 0 };
}

export function loadReview(owner?: string) {
  if (!owner) return;
  try {
    return reviewRecords(JSON.parse(localStorage.getItem(cacheKey(owner)) ?? "null"));
  } catch { return undefined; }
}

export function saveReview(owner: string | undefined, result: ReviewResult) {
  if (!owner) return false;
  try {
    localStorage.setItem(cacheKey(owner), JSON.stringify(result));
    return true;
  } catch { return false; }
}
