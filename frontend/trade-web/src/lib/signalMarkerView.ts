import {
  customSeriesDefaultOptions,
  type CustomData, type CustomSeriesOptions, type CustomSeriesWhitespaceData,
  type ICustomSeriesPaneRenderer, type ICustomSeriesPaneView, type PaneRendererCustomData, type Time,
} from "lightweight-charts";

/** K 线信号标记。time 是实际触发 K 线的开盘秒时间戳。 */
export interface SignalMarker {
  time: number;
  price: number;
  position?: "below-candle" | "above-candle";
  shape?: "triangle-up" | "triangle-down";
}

export interface SignalMarkerPoint extends CustomData<Time> {
  value: number;
  /** time 会被图表库从 originalData 剥离，另带非保留字段保存 candle 时间。 */
  candleTime: number;
}

export interface SignalMarkerViewConfig {
  visibleRange?: () => { from: number; to: number } | null;
}

interface MarkerBar { time: number; index: number; x: number }
const TRIANGLE_HALF_WIDTH = 5;
const TRIANGLE_HEIGHT = 9;

/** 黄色三角的尖端精确落在触发 K 线的横坐标和信号价格上。 */
export function createSignalMarkerView(config: SignalMarkerViewConfig) {
  let markers: SignalMarker[] = [];
  let bars = new Map<number, MarkerBar>();
  let range: { from: number; to: number } | null = null;
  const setMarkers = (next: SignalMarker[]) => { markers = next; };
  const visibleBar = (time: number) => {
    const bar = bars.get(time);
    const vr = config.visibleRange?.() ?? range;
    return bar && (!vr || (bar.index >= vr.from - 1 && bar.index <= vr.to + 1)) ? bar : null;
  };
  const visiblePriceRange = () => {
    let min = Infinity;
    let max = -Infinity;
    for (const marker of markers) {
      if (!visibleBar(marker.time)) continue;
      min = Math.min(min, marker.price);
      max = Math.max(max, marker.price);
    }
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
  };
  const renderer: ICustomSeriesPaneRenderer = {
    draw(target, priceConverter) {
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        for (const marker of markers) {
          const bar = visibleBar(marker.time);
          if (!bar || bar.x < -TRIANGLE_HALF_WIDTH || bar.x > mediaSize.width + TRIANGLE_HALF_WIDTH) continue;
          const y = priceConverter(marker.price);
          if (y === null) continue;
          context.fillStyle = "#F0B90B";
          context.beginPath();
          const tipY = marker.position === "below-candle" ? y + 6 : marker.position === "above-candle" ? y - 6 : y;
          const baseY = marker.shape === "triangle-up" ? tipY + TRIANGLE_HEIGHT : tipY - TRIANGLE_HEIGHT;
          context.moveTo(bar.x, tipY);
          context.lineTo(bar.x - TRIANGLE_HALF_WIDTH, baseY);
          context.lineTo(bar.x + TRIANGLE_HALF_WIDTH, baseY);
          context.closePath();
          context.fill();
        }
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
        const time = bar.originalData.candleTime;
        if (typeof time === "number") bars.set(time, { time, index: bar.time, x: bar.x });
      }
    },
    // 库即使隐藏 lastValue 也会读取此值；空数组会把 undefined 传给价格格式化。
    // 价格域由 visiblePriceRange 的 autoscale provider 接管，0 仅用于有效的数据点。
    priceValueBuilder: (data) => [data.value],
    isWhitespace: (data): data is CustomSeriesWhitespaceData<Time> => (data as SignalMarkerPoint).value === undefined,
    defaultOptions: () => ({ ...customSeriesDefaultOptions }),
  };
  return { view, visiblePriceRange, setMarkers };
}
