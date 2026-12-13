import type { IChartApi, IPrimitivePaneRenderer, ISeriesApi, ISeriesPrimitive, Logical, Time } from "lightweight-charts";
import type { Candle } from "./binance";
import { signalCandleTime } from "./signalFocus.js";

export interface ReviewTrade {
  symbol: string;
  side: "long" | "short";
  openTime: number;
  closeTime: number;
  openPrice: string;
  closePrice: string;
  leverage: string | null;
  quantity: string | null;
  pnl: string | null;
  roi: string | null;
}
export interface ReviewHit {
  x: number;
  y: number;
  row: ReviewTrade;
  entry: boolean;
}
export interface ReviewResult { trades: ReviewTrade[]; skipped: number }

// The review endpoint emits up to 18 integral and 24 fractional digits.
// Compare magnitudes without rounding to floating point. Missing PnL sorts last.
function magnitude(pnl: string | null) {
  if (!pnl) return "";
  const [whole, fraction = ""] = pnl.replace(/^[+-]/, "").split(".");
  return whole.padStart(18, "0") + fraction.padEnd(24, "0");
}

export function rankReviewTrades(trades: readonly ReviewTrade[]) {
  return [...trades].sort((a, b) => {
    const left = magnitude(a.pnl);
    const right = magnitude(b.pnl);
    return left === right ? 0 : left > right ? -1 : 1;
  });
}

export const REVIEW_SHARES = [100, 50, 30, 10] as const;
export type ReviewShare = typeof REVIEW_SHARES[number];

export function excludedByShare(ranked: ReviewTrade[], share: ReviewShare) {
  return new Set(ranked.slice(Math.ceil(ranked.length * share / 100)));
}

export function reviewTime(time: number) {
  const text = new Date((time + 8 * 3600) * 1000).toISOString();
  return text.slice(0, time % 60 ? 19 : 16).replace("T", " ");
}

export function reviewWindow(rows: ReviewTrade[], width: number) {
  const first = signalCandleTime(Math.min(...rows.map((row) => row.openTime)), width);
  const last = signalCandleTime(Math.max(...rows.map((row) => row.closeTime)), width);
  const span = (last - first) / width;
  // Leave history on both sides for indicators and panning. Never clip an endpoint to fit a page.
  const padding = Math.min(150, Math.max(0, Math.floor((1499 - span) / 2)));
  return { first, last, span, limit: span + 1 + 2 * padding, before: (last + (padding + 1) * width) * 1000 };
}

export function reviewRange(candles: readonly Candle[], rows: ReviewTrade[], width: number, visibleBars: number) {
  const indices = new Map(candles.map(({ time }, index) => [time, index]));
  const points: number[] = [];
  for (const row of rows) {
    for (const time of [row.openTime, row.closeTime]) {
      const bucket = signalCandleTime(time, width);
      const index = indices.get(bucket);
      if (index === undefined) return null;
      points.push(index + (time - bucket) / width);
    }
  }
  if (!points.length) return null;
  const start = Math.min(...points);
  const end = Math.max(...points);
  const pad = Math.max(4, (end - start) * 0.09, (visibleBars - (end - start)) / 2);
  return { from: start - pad, to: end + pad };
}

export async function fetchReviewWindow(rows: ReviewTrade[], width: number, latest: Candle[],
  load: (limit: number, before: number) => Promise<Candle[]>) {
  const { limit, before, first } = reviewWindow(rows, width);
  if (limit > 1500) return [];
  const history = await load(limit, before);
  // A paged query only returns closed candles. Include the forming bar if the review ends now.
  const byTime = new Map(history.map((item) => [item.time, item]));
  for (const item of latest) {
    if (item.time >= first && item.time * 1000 < before && !byTime.has(item.time)) byTime.set(item.time, item);
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time);
}

interface ReviewPoint { index: number; fraction: number; price: number }
export function reviewPoints(rows: ReviewTrade[], width: number, indexOf: (bucket: number) => number | null) {
  function point(time: number, price: string) {
    const bucket = signalCandleTime(time, width);
    const index = indexOf(bucket);
    return index === null ? null : { index, fraction: (time - bucket) / width, price: Number(price) };
  }
  return rows.flatMap((row) => {
    const open = point(row.openTime, row.openPrice);
    const close = point(row.closeTime, row.closePrice);
    return open && close ? [{ open, close, row }] : [];
  });
}

// Lightweight Charts only accepts integer logical indices. Interpolate within the
// actual candle spacing without inserting artificial bars or rounding trade times.
export function reviewPrimitive(chart: IChartApi, series: ISeriesApi<"Candlestick">,
  rows: ReviewTrade[], width: number, isCurrent: () => boolean) {
  const hits: ReviewHit[] = [];
  const scale = chart.timeScale();
  const pairs = () => isCurrent() ? reviewPoints(rows, width, (time) => scale.timeToIndex(time as Time, false)) : [];
  const project = (point: ReviewPoint, spacing: number) => {
    const x = scale.logicalToCoordinate(point.index as Logical);
    const y = series.priceToCoordinate(point.price);
    if (x === null || y === null) return null;
    return { x: x + point.fraction * spacing, y };
  };
  const renderer: IPrimitivePaneRenderer = {
    draw(target) {
      hits.length = 0;
      target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
        ctx.save();
        ctx.lineCap = "round";
        const { barSpacing } = scale.options();
        for (const { open, close, row } of pairs()) {
          const a = project(open, barSpacing), b = project(close, barSpacing);
          if (!a || !b || b.x < -8 || a.x > mediaSize.width + 8) continue;
          hits.push({ ...a, row, entry: true }, { ...b, row, entry: false });
          const color = row.side === "long" ? "#00B89C" : "#F63C55";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = "rgba(9,18,32,.6)";
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.stroke();
          for (const p of [a, b]) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 5.5, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            if (p === b) {
              ctx.beginPath();
              ctx.arc(p.x, p.y, 2.8, 0, 2 * Math.PI);
              ctx.fillStyle = "#fff";
              ctx.fill();
            }
          }
        }
        ctx.restore();
      });
    },
  };
  const view = { zOrder: () => "top" as const, renderer: () => renderer };
  const primitive: ISeriesPrimitive<Time> = {
    paneViews: () => [view],
    autoscaleInfo(from, to) {
      const prices = pairs().flatMap(({ open, close }) => [open, close])
        .filter(({ index }) => index >= from - 1 && index <= to).map(({ price }) => price);
      return prices.length ? { priceRange: { minValue: Math.min(...prices), maxValue: Math.max(...prices) } } : null;
    },
  };
  return {
    primitive,
    nearest(x: number, y: number) {
      let result: ReviewHit | undefined;
      let distance = 10;
      for (const hit of hits) {
        const d = Math.hypot(hit.x - x, hit.y - y);
        if (d <= distance) { distance = d; result = hit; }
      }
      return result;
    },
  };
}
