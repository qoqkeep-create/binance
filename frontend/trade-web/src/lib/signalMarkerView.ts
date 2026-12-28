import {
  customSeriesDefaultOptions,
  type CustomData, type CustomSeriesOptions, type CustomSeriesWhitespaceData,
  type ICustomSeriesPaneRenderer, type ICustomSeriesPaneView, type PaneRendererCustomData, type Time,
} from "lightweight-charts";
import type { Candle } from "./binance";

/** Keep the original signal snapshot even when a preview remaps the marker to another timeframe. */
export interface SignalDetails {
  signalType?: string;
  time: number;
  direction: "short" | "long";
  open: number;
  close: number;
  low: number;
  high: number;
  ema21: number;
  ema55: number;
  ema144?: number;
  flipBars?: number;
  crossBars?: number;
  touchLevels?: number[];
  momentum?: { k: number; dif: number; dea: number };
}

export interface SignalHover {
  details: SignalDetails;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** K 线信号标记。time 是实际触发 K 线的开盘秒时间戳。 */
export interface SignalMarker {
  time: number;
  price: number;
  color?: string;
  details?: SignalDetails;
  position?: "below-candle" | "above-candle";
  shape?: "triangle-up" | "triangle-down";
  /** 跨周期查看时，将三角贴在显示周期的对应影线处。 */
  useDisplayWick?: boolean;
}

export interface SignalMarkerPoint extends CustomData<Time> {
  value: number;
  /** time 会被图表库从 originalData 剥离，另带非保留字段保存 candle 时间。 */
  candleTime: number;
  high: number;
  low: number;
}

export function signalMarkerPoint({ time, high, low }: Candle): SignalMarkerPoint {
  return { time: time as Time, candleTime: time, high, low, value: 0 };
}

export interface SignalMarkerViewConfig {
  onHover?: (hit: SignalHover | null) => void;
  visibleRange?: () => { from: number; to: number } | null;
}

interface MarkerBar { index: number; x: number; high: number; low: number }
const TRIANGLE_HALF_WIDTH = 6.5;
const TRIANGLE_HEIGHT = 11.7;

function markerPrice(marker: SignalMarker, bar: MarkerBar) {
  if (marker.useDisplayWick && marker.position === "above-candle") return bar.high;
  if (marker.useDisplayWick && marker.position === "below-candle") return bar.low;
  return marker.price;
}

/** 信号三角与显示周期的实际 K 线横向对齐。 */
export function createSignalMarkerView(config: SignalMarkerViewConfig) {
  let markers: (SignalMarker & { offset: number })[] = [];
  const counts = new Map<string, number>();
  const markerExtent = (time: number, position: SignalMarker["position"]) => {
    const count = counts.get(`${time}:${position}`) ?? 0;
    return count ? 6 + TRIANGLE_HEIGHT + (count - 1) * (TRIANGLE_HEIGHT + 2) : 0;
  };
  let bars = new Map<number, MarkerBar>();
  let range: { from: number; to: number } | null = null;
  // Canvas and pointer positions share the pane's CSS-pixel coordinate system.
  let triangles: SignalHover[] = [];
  let pointer: { x: number; y: number } | null = null;
  let hovered: SignalHover | null = null;
  const resolveHover = () => {
    let hit: SignalHover | null = null;
    let nearest = Infinity;
    if (pointer) {
      for (const triangle of triangles) {
        const dx = Math.abs(pointer.x - triangle.x);
        const dy = pointer.y - triangle.y;
        const fromTip = TRIANGLE_HEIGHT / 2 + (triangle.details.direction === "long" ? dy : -dy);
        if (fromTip < -1 || fromTip > TRIANGLE_HEIGHT + 1 || dx > TRIANGLE_HALF_WIDTH * fromTip / TRIANGLE_HEIGHT + 1) continue;
        const distance = dx * dx + dy * dy;
        if (distance < nearest) { hit = triangle; nearest = distance; }
      }
    }
    if (hovered?.details === hit?.details && hovered?.x === hit?.x && hovered?.y === hit?.y
        && hovered?.width === hit?.width && hovered?.height === hit?.height) return;
    hovered = hit;
    config.onHover?.(hit);
  };
  const setPointer = (next: typeof pointer) => {
    pointer = next;
    resolveHover();
  };
  const setMarkers = (next: SignalMarker[]) => {
    triangles = [];
    if (!next.length) resolveHover();
    counts.clear();
    markers = next.map(marker => {
      const key = `${marker.time}:${marker.position}`;
      const count = counts.get(key) ?? 0;
      counts.set(key, count + 1);
      return { ...marker, offset: count * (TRIANGLE_HEIGHT + 2) };
    });
  };
  const visibleBar = (time: number) => {
    const bar = bars.get(time);
    const vr = config.visibleRange?.() ?? range;
    return bar && (!vr || (bar.index >= vr.from - 1 && bar.index <= vr.to + 1)) ? bar : null;
  };
  const visiblePriceRange = () => {
    let min = Infinity;
    let max = -Infinity;
    let above = 0, below = 0;
    for (const marker of markers) {
      const bar = visibleBar(marker.time);
      if (!bar) continue;
      const price = markerPrice(marker, bar);
      const hasTopCount = marker.details?.signalType === "st6-flip-ema55-144"
        && typeof marker.details.crossBars === "number" && marker.details.crossBars > 30;
      const extraTop = hasTopCount ? 14 : 0;
      if (marker.position === "above-candle") above = Math.max(above, 6 + marker.offset + TRIANGLE_HEIGHT + extraTop);
      if (marker.position === "below-candle") below = Math.max(below, 6 + marker.offset + TRIANGLE_HEIGHT);
      min = Math.min(min, price);
      max = Math.max(max, price);
    }
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max, above, below } : null;
  };
  const renderer: ICustomSeriesPaneRenderer = {
    draw(target, priceConverter) {
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        triangles = [];
        for (const marker of markers) {
          const bar = visibleBar(marker.time);
          if (!bar || bar.x < -TRIANGLE_HALF_WIDTH || bar.x > mediaSize.width + TRIANGLE_HALF_WIDTH) continue;
          const y = priceConverter(markerPrice(marker, bar));
          if (y === null) continue;
          context.fillStyle = marker.color ?? "#385BC6";
          context.beginPath();
          const distance = 6 + marker.offset;
          const tipY = marker.position === "below-candle" ? y + distance : marker.position === "above-candle" ? y - distance : y;
          const baseY = marker.shape === "triangle-up" ? tipY + TRIANGLE_HEIGHT : tipY - TRIANGLE_HEIGHT;
          context.moveTo(bar.x, tipY);
          context.lineTo(bar.x - TRIANGLE_HALF_WIDTH, baseY);
          context.lineTo(bar.x + TRIANGLE_HALF_WIDTH, baseY);
          context.closePath();
          context.fill();
          if (marker.details?.signalType === "st6-flip-ema55-144"
              && typeof marker.details.crossBars === "number"
              && marker.details.crossBars > 30) {
            const label = String(marker.details.crossBars);
            const topY = Math.min(tipY, baseY);
            context.save();
            context.font = "700 10px -apple-system, BlinkMacSystemFont, sans-serif";
            context.textAlign = "center";
            context.textBaseline = "bottom";
            context.lineWidth = 2.5;
            context.strokeStyle = "rgba(15, 17, 21, 0.85)";
            context.strokeText(label, bar.x, topY - 2);
            context.fillStyle = marker.color ?? "#D4A017";
            context.fillText(label, bar.x, topY - 2);
            context.restore();
          }
          if (marker.details) {
            triangles.push({ details: marker.details, x: bar.x, y: (tipY + baseY) / 2,
              width: mediaSize.width, height: mediaSize.height });
          }
        }
        if (pointer) resolveHover();
      });
    },
  };
  const view: ICustomSeriesPaneView<Time, SignalMarkerPoint, CustomSeriesOptions> = {
    renderer: () => renderer,
    update(data: PaneRendererCustomData<Time, SignalMarkerPoint>) {
      if (data.visibleRange && data.bars.length) {
        const from = data.bars[Math.max(0, Math.min(data.bars.length - 1, data.visibleRange.from))];
        const to = data.bars[Math.max(0, Math.min(data.bars.length - 1, data.visibleRange.to - 1))];
        range = { from: from.time, to: to.time };
      } else range = null;
      bars = new Map();
      for (const bar of data.bars) {
        // bar.time 是库的逻辑序号；保留字段 time 不会出现在 originalData。
        // 使用实际 bar.x，缺 K 线时绝不按墙上时间插值到别的蜡烛。
        const { candleTime, high, low } = bar.originalData;
        if (typeof candleTime === "number") bars.set(candleTime, { index: bar.time, x: bar.x, high, low });
      }
    },
    // 库即使隐藏 lastValue 也会读取此值；空数组会把 undefined 传给价格格式化。
    // 价格域由 visiblePriceRange 的 autoscale provider 接管，0 仅用于有效的数据点。
    priceValueBuilder: (data) => [data.value],
    isWhitespace: (data): data is CustomSeriesWhitespaceData<Time> => (data as SignalMarkerPoint).value === undefined,
    defaultOptions: () => ({ ...customSeriesDefaultOptions }),
  };
  return { view, visiblePriceRange, setMarkers, setPointer, markerExtent };
}
