import type { IChartApi, IPrimitivePaneRenderer, ISeriesApi, ISeriesPrimitive, Logical, Time } from "lightweight-charts";
import { intervalSeconds, type ChartInterval, type KnownInterval } from "./analysisIndicators";
import { priceScaleFormatter as price } from "./priceFormat";
import { confirmationOnChart, type ZoneLevels } from "./priceZones";

export const zoneSides = ["support", "resistance"] as const;
export const zoneNames = { support: "支撑", resistance: "压力" };
export const zoneColors = {
  dark: { support: "#69b9ff", resistance: "#f7bb60" },
  light: { support: "#1463a8", resistance: "#a65b06" },
};
const zoneStyle = {
  current: { maxHeight: 3, fill: "1c", dash: [5, 3] },
  upper: { maxHeight: 5, fill: "38", dash: [] },
};

interface Layer {
  type: keyof typeof zoneStyle;
  interval: KnownInterval;
  levels: ZoneLevels | undefined;
}
const labelFont = "600 11px system-ui, sans-serif";
const gap = 21;
interface Tag { type: Layer["type"]; y: number; label: string; width: number; color: string }

// Pack adjacent labels in price order and connect displaced tags to the
// center line in the empty right margin.
function drawTags(ctx: CanvasRenderingContext2D, tags: Tag[], right: number, top: number, bottom: number,
  quote: number | null, theme: keyof typeof zoneColors) {
  const room = Math.max(0, 1 + Math.floor((bottom - top) / gap));
  const distance = (tag: Tag) => Math.abs(tag.y - (quote ?? (top + bottom) / 2));
  const shown = tags.sort((a, b) => distance(a) - distance(b)).slice(0, room).sort((a, b) => a.y - b.y);
  if (!shown.length) return;
  const left = right - Math.max(...shown.map(t => t.width));
  let previous = top - gap;
  ctx.save();
  ctx.font = labelFont;
  ctx.textBaseline = "middle";
  for (const [i, tag] of shown.entries()) {
    const y = Math.min(bottom - (shown.length - 1 - i) * gap, Math.max(previous + gap, tag.y));
    previous = y;
    if (Math.abs(y - tag.y) > 1) {
      ctx.beginPath();
      ctx.moveTo(left - 15, tag.y);
      ctx.lineTo(left - 2, y);
      ctx.strokeStyle = tag.color + "ac";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(left, y - 9.5, right - left, 19, 4);
    ctx.fillStyle = theme === "dark" ? "#191d25" : "#fff";
    ctx.fill();
    ctx.fillStyle = tag.color;
    ctx.fillText(tag.label, left + 7, y);
  }
  ctx.restore();
}

export function priceZoneView(chart: IChartApi, series: ISeriesApi<"Candlestick">, interval: ChartInterval,
  theme: keyof typeof zoneColors, lastTime: number, read: () => Layer[]): ISeriesPrimitive<Time> {
  const scale = chart.timeScale();
  const stage = chart.chartElement().closest(".kline-stage");
  const overview = stage?.querySelector<HTMLElement>(".stoch-overview");
  const plan = stage?.querySelector<HTMLElement>(".analysis-records-overlay");
  const renderer: IPrimitivePaneRenderer = {
    draw(target) {
      const layers = read();
      const last = scale.timeToCoordinate(lastTime as Time);
      const quote = series.lastValueData(true);
      const current = quote.noData ? null : series.priceToCoordinate(quote.price);
      target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
        const tags: Tag[] = [];
        const right = mediaSize.width - 10;
        // Align the edges of the thin stroke to physical pixels at any zoom.
        const ratio = ctx.getTransform().d;
        const stroke = Math.max(1, Math.round(ratio));
        ctx.save();
        ctx.font = labelFont;
        ctx.lineWidth = stroke / ratio;
        for (const { type, interval: source, levels } of layers) {
          if (!levels) continue;
          const style = zoneStyle[type];
          ctx.setLineDash(style.dash);
          for (const side of zoneSides) {
            const color = zoneColors[theme][side];
            for (const z of levels[side]) {
              if (z.confirmedAt === null) continue;
              const top = series.priceToCoordinate(z.center + z.radius);
              const bottom = series.priceToCoordinate(z.center - z.radius);
              const center = series.priceToCoordinate(z.center);
              if (top === null || bottom === null || center === null || center < 0 || center > mediaSize.height) continue;
              const mid = (Math.round(center * ratio - stroke / 2) + stroke / 2) / ratio;
              // Only cap the visual highlight. The full ATR range still governs tests and breaks.
              const height = Math.min(style.maxHeight, Math.abs(bottom - top));
              const start = confirmationOnChart(z.confirmedAt, intervalSeconds[source], intervalSeconds[interval]);
              // A parent may close in a chart gap. Start at the first available bar after it.
              const index = scale.timeToIndex(start as Time, true);
              if (index === null) continue;
              const x = Math.max(0, scale.logicalToCoordinate(Number(index) as Logical) ?? 0);
              ctx.fillStyle = color + style.fill;
              ctx.fillRect(x, mid - height / 2, mediaSize.width - x, height);
              ctx.strokeStyle = color;
              ctx.beginPath();
              ctx.moveTo(x, mid);
              ctx.lineTo(mediaSize.width, mid);
              ctx.stroke();
              const label = source + " " + zoneNames[side] + " " + price(z.center) + " · " + z.tests + "次";
              const width = Math.ceil(ctx.measureText(label).width) + 14;
              if (last !== null && right - width > last + 25) {
                tags.push({ type, y: mid, label, color, width });
              }
            }
          }
        }
        ctx.restore();
        const top = (overview?.offsetHeight ?? 0) + 22;
        const bottom = mediaSize.height - (plan?.offsetHeight ?? 0) - 22;
        if (last !== null && (tags.length - 1) * gap > bottom - top) {
          // If one column would drop visible levels, give each period its own column.
          const local = tags.filter(t => t.type === "current");
          const upper = tags.filter(t => t.type === "upper");
          const split = right - Math.max(0, ...upper.map(t => t.width)) - 18;
          if (split - Math.max(0, ...local.map(t => t.width)) >= last + 21) {
            drawTags(ctx, local, split, top, bottom, current, theme);
            drawTags(ctx, upper, right, top, bottom, current, theme);
            return;
          }
        }
        drawTags(ctx, tags, right, top, bottom, current, theme);
      });
    },
  };
  // A bottom primitive has no hit targets and doesn't expand the price scale.
  return { paneViews: () => [{ zOrder: () => "bottom", renderer: () => renderer }] };
}
