import {
  customSeriesDefaultOptions,
  type CustomData, type CustomSeriesOptions, type CustomSeriesWhitespaceData,
  type ICustomSeriesPaneRenderer, type ICustomSeriesPaneView, type PaneRendererCustomData, type Time,
  type WhitespaceData,
} from "lightweight-charts";
import type { ChanlunModel } from "./chanlun";

export interface ChanlunViewConfig {
  visibleRange?: () => { from: number; to: number } | null;
}

// 颜色/宽度对齐 Pine 默认（与 chanlun.ts 一致）
const LINE_STYLES: Record<string, { color: string; width: number }> = {
  bi: { color: "rgba(138,148,166,0.88)", width: 1 },
  xd: { color: "#22A7F0", width: 2 },
  zs: { color: "#D8A31A", width: 2 },
  dz: { color: "#B15CFF", width: 3 },
};
const BOX_STYLES: Record<string, { fill: string; border: string }> = {
  zhsu: { fill: "rgba(47,128,237,0.10)", border: "rgba(47,128,237,0.54)" },
  zhsuD: { fill: "rgba(177,92,255,0.09)", border: "rgba(177,92,255,0.50)" },
};

/** 缠论自定义系列：整幅结构（笔/线段/走势/大走势折线＋中枢方框＋买卖点/背驰标签）直接绘制。 */
export function createChanlunView(config: ChanlunViewConfig) {
  let model: ChanlunModel = { lines: [], boxes: [], labels: [] };
  let barSpacing = 6;
  let times: number[] = [];
  let xs: number[] = [];
  let range: { from: number; to: number } | null = null;
  const counters = { update: 0, draw: 0, setModel: 0, barsLast: 0, xsLast: 0, modelLinesLast: 0 };

  // 模型时间（unix 秒）与渲染器 bars[].time（逻辑序号）单位不同：timeList 是该系列
  // setData 的 unix 时间序列（与蜡烛一致），位置即逻辑序号，把模型时间换算成序号后
  // 窗口过滤／坐标插值才与 getVisibleLogicalRange 处于同一空间。
  const setModel = (next: ChanlunModel, timeList: number[]) => {
    counters.setModel++;
    counters.modelLinesLast = next.lines.length;
    const indexOf = new Map<number, number>();
    timeList.forEach((time, index) => { if (!indexOf.has(time)) indexOf.set(time, index); });
    const toIndex = (unix: number) => indexOf.get(unix) ?? -1;
    model = {
      lines: next.lines.map((line) => ({ ...line, fromTime: toIndex(line.fromTime), toTime: toIndex(line.toTime) })),
      boxes: next.boxes.map((box) => ({ ...box, fromTime: toIndex(box.fromTime), toTime: toIndex(box.toTime) })),
      labels: next.labels.map((label) => ({ ...label, time: toIndex(label.time) })),
    };
  };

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
    for (const line of model.lines) {
      if (line.toTime < tMin || line.fromTime > tMax) continue;
      min = Math.min(min, line.y1, line.y2);
      max = Math.max(max, line.y1, line.y2);
    }
    for (const box of model.boxes) {
      if (box.toTime < tMin || box.fromTime > tMax) continue;
      min = Math.min(min, box.up, box.lo);
      max = Math.max(max, box.up, box.lo);
    }
    for (const label of model.labels) {
      if (label.time < tMin || label.time > tMax) continue;
      min = Math.min(min, label.price);
      max = Math.max(max, label.price);
    }
    return Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null;
  };

  const renderer: ICustomSeriesPaneRenderer = {
    draw(target, priceConverter) {
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        counters.draw++;
        counters.xsLast = xs.length;
        const vr = visibleTimeRange();
        if (!vr || xs.length < 2) return;
        const i0 = Math.max(0, Math.min(xs.length - 1, vr.from));
        const i1 = Math.max(0, Math.min(xs.length - 1, vr.to));
        const x0 = xs[i0];
        const t0 = times[i0];
        const x1 = xs[i1];
        const t1 = times[i1];
        const width = mediaSize.width;
        const half = Math.max(1, barSpacing / 2);
        const xAt = (t: number) => (t1 === t0 ? x0 : x0 + (t - t0) * (x1 - x0) / (t1 - t0));
        const onScreen = (a: number, b: number) => !((a < -half && b < -half) || (a > width + half && b > width + half));
        const tMin = t0 < t1 ? t0 : t1;
        const tMax = t0 < t1 ? t1 : t0;
        // 1) 中枢方框
        for (const box of model.boxes) {
          if (box.toTime < tMin || box.fromTime > tMax) continue;
          const xa = xAt(box.fromTime);
          const xb = xAt(box.toTime);
          if (!onScreen(xa, xb)) continue;
          const ya = priceConverter(box.up);
          const yb = priceConverter(box.lo);
          if (ya === null || yb === null) continue;
          const style = BOX_STYLES[box.kind];
          if (!style) continue;
          context.fillStyle = style.fill;
          context.strokeStyle = style.border;
          context.lineWidth = 1;
          context.fillRect(xa, ya, xb - xa, yb - ya);
          context.strokeRect(xa, ya, xb - xa, yb - ya);
        }
        // 2) 折线（笔/线段/走势/大走势）
        for (const kind of ["bi", "xd", "zs", "dz"] as const) {
          const style = LINE_STYLES[kind];
          context.strokeStyle = style.color;
          context.lineWidth = style.width;
          context.lineJoin = "round";
          context.lineCap = "round";
          for (const line of model.lines) {
            if (line.kind !== kind) continue;
            if (line.toTime < tMin || line.fromTime > tMax) continue;
            const xa = xAt(line.fromTime);
            const xb = xAt(line.toTime);
            if (!onScreen(xa, xb)) continue;
            const ya = priceConverter(line.y1);
            const yb = priceConverter(line.y2);
            if (ya === null || yb === null) continue;
            context.beginPath();
            context.moveTo(xa, ya);
            context.lineTo(xb, yb);
            context.stroke();
          }
        }
        // 3) 买卖点/背驰标签
        context.textAlign = "center";
        context.textBaseline = "middle";
        for (const label of model.labels) {
          if (label.time < tMin || label.time > tMax) continue;
          const xa = xAt(label.time);
          if (xa < -40 || xa > width + 40) continue;
          const ya = priceConverter(label.price);
          if (ya === null) continue;
          const font = label.size === "normal" ? "600 12px system-ui, -apple-system, sans-serif" : "600 10px system-ui, -apple-system, sans-serif";
          context.font = font;
          const pad = 3;
          const tw = context.measureText(label.text).width;
          const bw = tw + pad * 2;
          const bh = label.size === "normal" ? 18 : 15;
          const cy = label.place === "above" ? ya - bh - 3 : ya + 3;
          context.fillStyle = label.bg;
          context.beginPath();
          context.roundRect(xa - bw / 2, cy - bh / 2, bw, bh, 3);
          context.fill();
          context.fillStyle = label.color;
          context.fillText(label.text, xa, cy);
        }
      });
    },
  };

  const view: ICustomSeriesPaneView<Time, WhitespaceData<Time>, CustomSeriesOptions> = {
    renderer: () => renderer,
    update(data: PaneRendererCustomData<Time, WhitespaceData<Time>>) {
      counters.update++;
      counters.barsLast = data.bars.length;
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
  return { view, visiblePriceRange, setModel, counters };
}
