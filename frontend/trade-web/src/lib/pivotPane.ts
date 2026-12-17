import type { IChartApi, IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesApi, ISeriesPrimitive, Time } from "lightweight-charts";
import type { Pivot } from "./analysisTypes.js";
import type { Candle } from "./binance.js";
import type { ChartPivotSeries } from "./contractAnalysis.js";

export interface PivotPaneState {
  series: ChartPivotSeries | null;
  candles: Candle[];
  intervalSeconds: number;
  livePrice: number | null;
  quoteStale: boolean;
  theme: "dark" | "light";
}

export interface PivotPaneController {
  update(next: PivotPaneState): void;
  autoscaleRange(): { minValue: number; maxValue: number } | null;
}

const PALETTES = {
  dark: {
    cyan: "#54c6bc",
    green: "#00A88F",
    red: "#F63C55",
    gold: "#d4ad53",
    text: "#d5dde8",
    muted: "#7d8898",
    bg: "#212731",
  },
  light: {
    cyan: "#087f80",
    green: "#008f78",
    red: "#d02039",
    gold: "#9b6b12",
    text: "#18202c",
    muted: "#5f6b7c",
    bg: "#ffffff",
  },
} as const;

function priceText(value: number) {
  const absolute = Math.abs(value);
  const digits = absolute >= 100 ? 2 : absolute >= 1 ? 4 : absolute >= 0.001 ? 5 : 8;
  return value.toLocaleString("en-US", { minimumFractionDigits: Math.min(2, digits), maximumFractionDigits: digits });
}

function drawOutlinedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  outline: string,
) {
  context.lineWidth = 3;
  context.lineJoin = "round";
  context.strokeStyle = outline;
  context.strokeText(text, x, y);
  context.fillStyle = fill;
  context.fillText(text, x, y);
}

/**
 * Attach the contract-analysis pivot/structure renderer to a sub-pane LineSeries.
 * Coordinates map directly through the chart's shared timeScale so every pivot
 * aligns 1:1 with the main K-line candles above it.
 */
export function attachPivotPane(chart: IChartApi, series: ISeriesApi<"Line">): PivotPaneController {
  const state: PivotPaneState = {
    series: null,
    candles: [],
    intervalSeconds: 900,
    livePrice: null,
    quoteStale: false,
    theme: "dark",
  };

  function resolveX(time: number, mediaWidth: number): number | null {
    const ts = typeof chart.timeScale === "function" ? chart.timeScale() : null;
    if (!ts) return null;
    const direct = ts.timeToCoordinate?.(time as Time) ?? null;
    if (direct !== null && Number.isFinite(direct)) return direct;
    const candles = state.candles;
    if (!candles.length) return null;
    const first = candles[0].time;
    const last = candles[candles.length - 1].time;
    const step = Math.max(1, state.intervalSeconds);
    if (time > last) {
      const lastX = ts.timeToCoordinate?.(last as Time) ?? null;
      if (lastX === null || !Number.isFinite(lastX)) return null;
      const prevX = candles.length > 1 ? ts.timeToCoordinate?.(candles[candles.length - 2].time as Time) ?? null : null;
      const barW = prevX !== null && Number.isFinite(prevX) ? Math.max(2, lastX - prevX) : 8;
      return Math.min(mediaWidth - 4, lastX + ((time - last) / step) * barW);
    }
    if (time < first) {
      const firstX = ts.timeToCoordinate?.(first as Time) ?? null;
      if (firstX === null || !Number.isFinite(firstX)) return null;
      const nextX = candles.length > 1 ? ts.timeToCoordinate?.(candles[1].time as Time) ?? null : null;
      const barW = nextX !== null && Number.isFinite(nextX) ? Math.max(2, nextX - firstX) : 8;
      return firstX - ((first - time) / step) * barW;
    }
    return null;
  }

  function visibleTimeBounds(): { fromTime: number; toTime: number } | null {
    const ts = typeof chart.timeScale === "function" ? chart.timeScale() : null;
    const candles = state.candles;
    if (!ts || !candles.length) return null;
    const logical = ts.getVisibleLogicalRange?.();
    if (!logical) return { fromTime: candles[0].time, toTime: candles[candles.length - 1].time };
    const fromIdx = Math.max(0, Math.min(candles.length - 1, Math.floor(logical.from)));
    const toIdx = Math.max(0, Math.min(candles.length - 1, Math.ceil(logical.to)));
    return {
      fromTime: candles[fromIdx].time,
      toTime: candles[toIdx].time + (logical.to > candles.length - 1 ? (logical.to - (candles.length - 1)) * state.intervalSeconds : 0),
    };
  }

  function autoscaleRange(): { minValue: number; maxValue: number } | null {
    const data = state.series;
    const candles = state.candles;
    if (!candles.length) return null;
    const bounds = visibleTimeBounds();
    const fromTime = bounds?.fromTime ?? candles[0].time;
    const toTime = bounds?.toTime ?? candles[candles.length - 1].time;
    const values: number[] = [];

    if (data) {
      const pts = data.contextPoints;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const nextIn = i + 1 < pts.length && pts[i + 1].time >= fromTime;
        const prevIn = i > 0 && pts[i - 1].time <= toTime;
        if ((pt.time >= fromTime && pt.time <= toTime) || nextIn || prevIn) {
          values.push(pt.price);
        }
      }
      if (data.candidate && data.candidate.time >= fromTime) values.push(data.candidate.price);
      if (state.livePrice !== null && !state.quoteStale && data.status === "ready" && toTime >= candles[candles.length - 1].time) {
        values.push(state.livePrice);
      }
      if (data.range && data.range.endTime >= fromTime && data.range.startTime <= toTime) {
        values.push(data.range.high, data.range.low);
      }
      if (data.box && data.box.endTime >= fromTime && data.box.startTime <= toTime) {
        values.push(data.box.high, data.box.low);
      }
      if (data.boll && toTime >= candles[Math.max(0, candles.length - 30)].time) {
        values.push(data.boll.upper, data.boll.middle, data.boll.lower);
      }
    }

    if (values.length < 2) {
      for (const c of candles) {
        if (c.time >= fromTime && c.time <= toTime) values.push(c.high, c.low);
      }
    }
    if (!values.length) return null;
    const low = Math.min(...values);
    const high = Math.max(...values);
    const span = Math.max(high - low, Math.abs(high) * 0.002, 1e-8);
    return { minValue: low - span * 0.16, maxValue: high + span * 0.2 };
  }

  const renderer: IPrimitivePaneRenderer = {
    draw(target) {
      const data = state.series;
      const candles = state.candles;
      if (!data || !candles.length) return;
      const palette = PALETTES[state.theme];

      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        const { width, height } = mediaSize;
        if (width <= 0 || height <= 0) return;

        const points = data.contextPoints;
        const yOf = (price: number) => series.priceToCoordinate(price);
        context.save();
        context.font = "500 10px 'PingFang SC', 'Microsoft YaHei', sans-serif";

        if (!points.length) {
          context.fillStyle = palette.muted;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillText("等待连续 K 线与已确认拐点", width / 2, height / 2);
          context.restore();
          return;
        }

        // 1. Swing range box
        const range = data.range;
        if (range) {
          const rx1 = resolveX(range.startTime, width);
          const rx2 = resolveX(range.endTime, width);
          const ry1 = yOf(range.high);
          const ry2 = yOf(range.low);
          if (rx1 !== null && rx2 !== null && ry1 !== null && ry2 !== null && rx2 > 0 && rx1 < width) {
            const left = Math.max(0, rx1);
            const right = Math.min(width, rx2);
            const top = Math.min(ry1, ry2);
            const boxH = Math.max(1, Math.abs(ry2 - ry1));
            context.save();
            context.fillStyle = state.theme === "dark" ? "rgba(125, 136, 152, 0.05)" : "rgba(95, 107, 124, 0.05)";
            context.fillRect(left, top, Math.max(1, right - left), boxH);
            context.strokeStyle = palette.muted;
            context.globalAlpha = range.historical ? 0.4 : 0.65;
            context.lineWidth = 1;
            context.setLineDash([2, 4]);
            context.strokeRect(left, top, Math.max(1, right - left), boxH);
            context.setLineDash([]);
            context.globalAlpha = 0.9;
            context.fillStyle = palette.muted;
            context.font = "500 9px 'PingFang SC', 'Microsoft YaHei', sans-serif";
            context.textAlign = "left";
            context.textBaseline = "top";
            const label = `${data.interval.toUpperCase()} ${range.historical ? "历史震荡区" : range.breakout ? "震荡区越界观察" : "往返震荡"} · ${range.rounds} 轮`;
            if (right - left > 40) context.fillText(label, left + 6, Math.max(4, top + 4));
            context.restore();
          }
        }

        // 2. 2m Box (if present)
        const box = data.box;
        if (box) {
          const bx1 = resolveX(box.startTime, width);
          const bx2 = resolveX(box.endTime, width);
          const by1 = yOf(box.high);
          const by2 = yOf(box.low);
          if (bx1 !== null && bx2 !== null && by1 !== null && by2 !== null && bx2 > 0 && bx1 < width) {
            const left = Math.max(0, bx1);
            const right = Math.min(width, bx2);
            const top = Math.min(by1, by2);
            const boxH = Math.max(1, Math.abs(by2 - by1));
            context.save();
            context.fillStyle = state.theme === "dark" ? "rgba(212, 173, 83, 0.06)" : "rgba(155, 107, 18, 0.06)";
            context.fillRect(left, top, Math.max(1, right - left), boxH);
            context.strokeStyle = palette.gold;
            context.globalAlpha = box.historical ? 0.4 : 0.65;
            context.setLineDash(box.breakout ? [6, 3] : [4, 3]);
            context.strokeRect(left, top, Math.max(1, right - left), boxH);
            context.setLineDash([2, 4]);
            for (const [val, tag] of [[box.upperBoundary, "80%"], [box.lowerBoundary, "20%"]] as const) {
              const ly = yOf(val);
              if (ly === null) continue;
              context.beginPath();
              context.moveTo(left, ly);
              context.lineTo(right, ly);
              context.stroke();
              if (right - left > 34) {
                context.fillStyle = palette.gold;
                context.font = "500 9px 'PingFang SC', 'Microsoft YaHei', sans-serif";
                context.textAlign = "left";
                context.textBaseline = "bottom";
                context.fillText(tag, left + 4, ly - 2);
              }
            }
            context.restore();
          }
        }

        // 3. BOLL reference levels on the right
        if (data.boll) {
          const bollX = Math.round(width * 0.55);
          const levels = [
            { val: data.boll.upper, tag: "上", color: palette.red },
            { val: data.boll.middle, tag: "中", color: palette.gold },
            { val: data.boll.lower, tag: "下", color: palette.green },
          ];
          context.save();
          context.font = "500 9px 'PingFang SC', 'Microsoft YaHei', sans-serif";
          context.textAlign = "right";
          context.textBaseline = "bottom";
          for (const lv of levels) {
            const ly = yOf(lv.val);
            if (ly === null || ly < 4 || ly > height - 4) continue;
            context.strokeStyle = lv.color;
            context.globalAlpha = 0.55;
            context.lineWidth = 0.8;
            context.beginPath();
            context.moveTo(bollX, Math.round(ly) + 0.5);
            context.lineTo(width, Math.round(ly) + 0.5);
            context.stroke();
            context.globalAlpha = 0.85;
            drawOutlinedText(context, `${data.boll.label} BOLL${lv.tag} ${priceText(lv.val)}`, bollX - 4, ly - 2, lv.color, palette.bg);
          }
          context.restore();
        }

        // 4. Map confirmed pivot coordinates
        const coords: Array<{ point: Pivot; x: number; y: number; index: number }> = [];
        for (let i = 0; i < points.length; i++) {
          const pt = points[i];
          const px = resolveX(pt.time, width);
          const py = yOf(pt.price);
          if (px !== null && py !== null && Number.isFinite(px) && Number.isFinite(py)) {
            coords.push({ point: pt, x: px, y: py, index: i });
          }
        }

        // Confirmed cyan polyline
        if (coords.length > 1) {
          context.save();
          context.strokeStyle = palette.cyan;
          context.lineWidth = 1.65;
          context.lineCap = "round";
          context.lineJoin = "round";
          context.beginPath();
          coords.forEach((c, idx) => {
            if (idx === 0) context.moveTo(c.x, c.y);
            else context.lineTo(c.x, c.y);
          });
          context.stroke();
          context.restore();
        }

        // 5. Candidate & live price forecast dashed yellow polyline
        const lastCoord = coords[coords.length - 1];
        const validLive = !state.quoteStale && data.status === "ready" && state.livePrice !== null && Number.isFinite(state.livePrice) && state.livePrice > 0
          ? state.livePrice : null;
        const candX = data.candidate ? resolveX(data.candidate.time, width) : null;
        const candY = data.candidate ? yOf(data.candidate.price) : null;
        const lastBarX = resolveX(candles[candles.length - 1].time, width);
        const liveX = validLive !== null && lastBarX !== null
          ? Math.min(width - 28, Math.max(candX ?? lastBarX, lastBarX) + 12)
          : null;
        const liveY = validLive !== null ? yOf(validLive) : null;

        const forecastPts: Array<{ x: number; y: number }> = [];
        if (lastCoord) forecastPts.push({ x: lastCoord.x, y: lastCoord.y });
        if (candX !== null && candY !== null) forecastPts.push({ x: candX, y: candY });
        if (liveX !== null && liveY !== null) forecastPts.push({ x: liveX, y: liveY });

        if (forecastPts.length > 1) {
          context.save();
          context.strokeStyle = palette.gold;
          context.lineWidth = 1.5;
          context.setLineDash([4, 4]);
          if (state.quoteStale) context.globalAlpha = 0.55;
          context.beginPath();
          forecastPts.forEach((p, idx) => {
            if (idx === 0) context.moveTo(p.x, p.y);
            else context.lineTo(p.x, p.y);
          });
          context.stroke();
          context.restore();
        }

        // 6. Pivot dots and collision-aware labels
        let lastHighLabelX = -Infinity;
        let lastLowLabelX = -Infinity;
        for (const item of coords) {
          if (item.x < -30 || item.x > width + 30) continue;
          const { point, x, y, index } = item;
          const color = point.trend === "up" ? palette.green
            : point.trend === "down" ? palette.red
            : point.trend === "pending" ? palette.muted
            : palette.cyan;

          context.beginPath();
          context.fillStyle = color;
          context.arc(x, y, point.trend ? 3.7 : 2.5, 0, Math.PI * 2);
          context.fill();

          const isLow = point.kind === "low";
          const lastLabelX = isLow ? lastLowLabelX : lastHighLabelX;
          const forced = Boolean(point.trend) || index === points.length - 1;
          const label = priceText(point.price);
          const minGap = Math.max(44, label.length * 6.2 + 8);
          if (forced || x - lastLabelX >= minGap) {
            if (isLow) lastLowLabelX = x;
            else lastHighLabelX = x;
            context.textAlign = "center";
            context.textBaseline = isLow ? "top" : "bottom";
            context.font = "500 10px 'PingFang SC', 'Microsoft YaHei', sans-serif";
            const labelY = Math.max(12, Math.min(height - 14, y + (isLow ? 6 : -6)));
            const textColor = point.trend ? color : palette.text;
            drawOutlinedText(context, label, x, labelY, textColor, palette.bg);
            if (point.trend) {
              context.font = "500 8.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
              const capY = isLow ? Math.min(height - 3, labelY + 11) : Math.max(3, labelY - 11);
              drawOutlinedText(context, point.trend === "pending" ? "趋势待定" : "趋势拐点", x, capY, color, palette.bg);
            }
          }
        }

        // 7. Candidate dot & label
        if (data.candidate && candX !== null && candY !== null && candX >= -20 && candX <= width + 20) {
          context.beginPath();
          context.fillStyle = palette.gold;
          context.arc(candX, candY, 3.2, 0, Math.PI * 2);
          context.fill();
          const isLow = data.candidate.kind === "low";
          context.textAlign = "center";
          context.textBaseline = isLow ? "top" : "bottom";
          context.font = "500 10px 'PingFang SC', 'Microsoft YaHei', sans-serif";
          const cy = Math.max(12, Math.min(height - 12, candY + (isLow ? 6 : -6)));
          drawOutlinedText(context, `${priceText(data.candidate.price)} *`, candX, cy, palette.gold, palette.bg);
        }

        // 8. Live price dot & label
        if (validLive !== null && liveX !== null && liveY !== null && liveX <= width + 20) {
          context.save();
          if (state.quoteStale) context.globalAlpha = 0.55;
          context.beginPath();
          context.fillStyle = palette.gold;
          context.arc(liveX, liveY, 3.4, 0, Math.PI * 2);
          context.fill();
          context.textAlign = "center";
          context.textBaseline = "bottom";
          context.font = "600 9.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
          const ly = Math.max(24, Math.min(height - 6, liveY - 6));
          drawOutlinedText(context, priceText(validLive), liveX, ly, palette.gold, palette.bg);
          drawOutlinedText(context, "现价", liveX, ly - 11, palette.gold, palette.bg);
          context.restore();
        }

        context.restore();
      });
    },
  };

  const view: IPrimitivePaneView = {
    zOrder: () => "top",
    renderer: () => renderer,
  };

  (series as Partial<ISeriesApi<"Line">>).attachPrimitive?.({
    paneViews: () => [view],
  } as ISeriesPrimitive<Time>);

  return {
    update(next) {
      state.series = next.series;
      state.candles = next.candles;
      state.intervalSeconds = next.intervalSeconds;
      state.livePrice = next.livePrice;
      state.quoteStale = next.quoteStale;
      state.theme = next.theme;
    },
    autoscaleRange,
  };
}
