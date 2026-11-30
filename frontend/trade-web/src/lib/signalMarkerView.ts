import {
  customSeriesDefaultOptions,
  type CustomData, type CustomSeriesOptions, type CustomSeriesWhitespaceData,
  type ICustomSeriesPaneRenderer, type ICustomSeriesPaneView, type PaneRendererCustomData, type Time,
} from "lightweight-charts";

/** K 线信号标记：验证出的历史信号在触发 K 线处画圆点。time 为秒时间戳。 */
export interface SignalMarker {
  time: number;
  price: number;
}

export interface SignalMarkerViewConfig {
  visibleRange?: () => { from: number; to: number } | null;
}

const DOT_RADIUS = 4;

/** 用统一的中性色圆点标记信号触发位置。 */
export function createSignalMarkerView(config: SignalMarkerViewConfig) {
  let markers: SignalMarker[] = [];
  let barSpacing = 6;
  let times: number[] = [];
  let xs: number[] = [];
  let range: { from: number; to: number } | null = null;

  const setMarkers = (next: SignalMarker[]) => { markers = next; };

  const visibleTimeRange = () => {
    const vr = (config.visibleRange ? config.visibleRange() : null) || range;
    if (!vr || times.length < 2) return null;
    const from = Math.max(0, Math.min(times.length - 1, Math.round(vr.from)));
    const to = Math.max(0, Math.min(times.length - 1, Math.round(vr.to)));
    return { from, to };
  };

  const visiblePriceRange = () => {
    const vr = visibleTimeRange();
    if (!vr) return null;
    let min = Infinity;
    let max = -Infinity;
    const tMin = times[vr.from];
    const tMax = times[vr.to];
    for (const marker of markers) {
      if (marker.time < tMin || marker.time > tMax) continue;
      min = Math.min(min, marker.price);
      max = Math.max(max, marker.price);
    }
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
  };

  const renderer: ICustomSeriesPaneRenderer = {
    draw(target, priceConverter) {
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        const vr = visibleTimeRange();
        if (!vr || xs.length < 2 || !markers.length) return;
        const i0 = Math.max(0, Math.min(xs.length - 1, vr.from));
        const i1 = Math.max(0, Math.min(xs.length - 1, vr.to));
        const x0 = xs[i0];
        const t0 = times[i0];
        const x1 = xs[i1];
        const t1 = times[i1];
        const width = mediaSize.width;
        const half = DOT_RADIUS;
        const xAt = (t: number) => (t1 === t0 ? x0 : x0 + (t - t0) * (x1 - x0) / (t1 - t0));
        const tMin = t0 < t1 ? t0 : t1;
        const tMax = t0 < t1 ? t1 : t0;
        for (const marker of markers) {
          if (marker.time < tMin || marker.time > tMax) continue;
          const xa = xAt(marker.time);
          if (xa < -half * 2 || xa > width + half * 2) continue;
          const ya = priceConverter(marker.price);
          if (ya === null) continue;
          context.fillStyle = "#8191aa";
          context.beginPath();
          context.arc(xa, ya, DOT_RADIUS, 0, Math.PI * 2);
          context.fill();
        }
      });
    },
  };

  const view: ICustomSeriesPaneView<Time, CustomSeriesWhitespaceData<Time>, CustomSeriesOptions> = {
    renderer: () => renderer,
    update(data: PaneRendererCustomData<Time, CustomSeriesWhitespaceData<Time>>) {
      barSpacing = data.barSpacing;
      if (data.visibleRange && data.bars.length) {
        const fromItem = data.bars[Math.max(0, Math.min(data.bars.length - 1, data.visibleRange.from))];
        const toItem = data.bars[Math.max(0, Math.min(data.bars.length - 1, data.visibleRange.to - 1))];
        range = { from: fromItem.time as number, to: toItem.time as number };
      } else {
        range = null;
      }
      times = [];
      xs = [];
      for (const bar of data.bars) {
        times.push(bar.time as number);
        xs.push(bar.x);
      }
    },
    priceValueBuilder: () => [] as number[],
    isWhitespace: (data): data is CustomSeriesWhitespaceData<Time> => (data as CustomData<Time> & { value?: unknown }).value === undefined,
    defaultOptions: () => ({ ...customSeriesDefaultOptions }),
  };
  return { view, visiblePriceRange, setMarkers };
}
