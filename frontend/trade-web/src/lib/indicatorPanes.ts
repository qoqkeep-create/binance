import { LineSeries, type IChartApi, type IPrimitivePaneRenderer, type IPrimitivePaneView, type ISeriesApi, type ISeriesPrimitive, type Time, type WhitespaceData } from "lightweight-charts";
import { BRAND_GREEN, type IndicatorSettings } from "./indicatorSettings.js";
import { createMacdHistogramView, type MacdBarPoint, type MacdHistogramConfig } from "./macdHistogram.js";

type Line = ISeriesApi<"Line">;
export interface IndicatorPanes {
  macd?: { hist: ISeriesApi<"Custom", Time, MacdBarPoint | WhitespaceData<Time>>; dea: Line; dif: Line };
  stoch?: { d: Line; k: Line };
  kdj?: { j: Line; d: Line; k: Line };
}

const PANE_ORDER = ["macd", "stoch", "kdj"] as const;
const SUB_PANE_STRETCH = 12;
const seriesOptions = { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false };
const lineOptions = { ...seriesOptions, lineWidth: 1 } as const;
const oscillatorOptions = { ...lineOptions, autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) };

function addIndicatorPane(chart: IChartApi) {
  const pane = chart.addPane();
  // A manual main-chart drag can leave the chart's default right axis frozen.
  pane.priceScale("right").setAutoScale(true);
  return pane.paneIndex();
}

export interface StochLevelPoint {
  time: Time;
  value: number;
}

export interface StochLevels {
  current: StochLevelPoint | null;
}

export function computeStochLevels(
  kData: ReadonlyArray<{ time: Time; value?: number | null }>,
): StochLevels {
  for (let i = kData.length - 1; i >= 0; i--) {
    const val = kData[i]?.value;
    if (typeof val === "number" && Number.isFinite(val)) {
      return { current: { time: kData[i].time, value: val } };
    }
  }
  return { current: null };
}

export function layoutStochLabels<T extends { targetY: number }>(
  items: ReadonlyArray<T>,
  paneHeight: number,
  boxHeight = 16,
  gap = 2,
  minTop = 2,
): Array<T & { top: number }> {
  const safeMinTop = Math.min(minTop, Math.max(2, paneHeight - boxHeight - 2));
  const maxTop = Math.max(safeMinTop, paneHeight - boxHeight - 2);
  const clamp = (y: number) => Math.max(safeMinTop, Math.min(maxTop, y));
  const sorted = items
    .map((item, idx) => ({ item, idx, top: clamp(item.targetY - boxHeight / 2) }))
    .sort((a, b) => a.item.targetY - b.item.targetY || a.idx - b.idx);
  for (let i = 1; i < sorted.length; i++) {
    const needed = sorted[i - 1].top + boxHeight + gap;
    if (sorted[i].top < needed) sorted[i].top = needed;
  }
  if (sorted.length > 0 && sorted[sorted.length - 1].top > maxTop) {
    sorted[sorted.length - 1].top = maxTop;
    for (let i = sorted.length - 2; i >= 0; i--) {
      const limit = sorted[i + 1].top - boxHeight - gap;
      if (sorted[i].top > limit) sorted[i].top = limit;
    }
  }
  return sorted.map((entry) => ({ ...entry.item, top: clamp(entry.top) }));
}

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

export const STOCH_BAND_LEVELS = [90, 10] as const;

export const STOCH_BAND_AXIS_COLORS = {
  upper: { text: "#E11D48", background: "#FFE4E6" },
  lower: { text: "#7C3AED", background: "#EDE9FE" },
} as const;

export function stochBandLabelPositions(
  y90: number,
  y10: number,
  axisWidth: number,
  axisHeight: number,
): Array<{ text: string; x: number; y: number; color: string; background: string }> {
  const x = Math.max(4, axisWidth / 2);
  const clampY = (y: number) => Math.max(8, Math.min(Math.max(8, axisHeight - 8), y));
  return [
    { text: "90", x, y: clampY(y90), color: STOCH_BAND_AXIS_COLORS.upper.text, background: STOCH_BAND_AXIS_COLORS.upper.background },
    { text: "10", x, y: clampY(y10), color: STOCH_BAND_AXIS_COLORS.lower.text, background: STOCH_BAND_AXIS_COLORS.lower.background },
  ];
}

function attachStochBand(series: Line) {
  const [upperLevel, lowerLevel] = STOCH_BAND_LEVELS;
  const bandRenderer: IPrimitivePaneRenderer = {
    draw(target) {
      const yUpper = series.priceToCoordinate(upperLevel);
      const yLower = series.priceToCoordinate(lowerLevel);
      if (yUpper === null || yLower === null) return;
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        const top = Math.min(yUpper, yLower);
        const bottom = Math.max(yUpper, yLower);
        const height = bottom - top;
        if (height <= 0 || mediaSize.width <= 0) return;
        context.save();
        context.fillStyle = "rgba(167, 139, 250, 0.14)";
        context.fillRect(0, top, mediaSize.width, height);
        context.strokeStyle = "rgba(167, 139, 250, 0.72)";
        context.lineWidth = 1;
        context.setLineDash([4, 4]);
        for (const y of [top, bottom]) {
          const crisp = Math.round(y) + 0.5;
          context.beginPath();
          context.moveTo(0, crisp);
          context.lineTo(mediaSize.width, crisp);
          context.stroke();
        }
        context.restore();
      });
    },
  };
  const axisLabelRenderer: IPrimitivePaneRenderer = {
    draw(target) {
      const yUpper = series.priceToCoordinate(upperLevel);
      const yLower = series.priceToCoordinate(lowerLevel);
      if (yUpper === null || yLower === null) return;
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        if (mediaSize.width <= 0 || mediaSize.height <= 0) return;
        const labels = stochBandLabelPositions(yUpper, yLower, mediaSize.width, mediaSize.height);
        const pillHeight = 14;
        const pillWidth = Math.max(20, Math.min(mediaSize.width - 6, 30));
        context.save();
        context.font = "600 10px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        context.textBaseline = "middle";
        context.textAlign = "center";
        for (const item of labels) {
          const left = item.x - pillWidth / 2;
          const top = item.y - pillHeight / 2;
          drawRoundedRect(context, left, top, pillWidth, pillHeight, 3);
          context.fillStyle = item.background;
          context.fill();
          context.fillStyle = item.color;
          context.fillText(item.text, item.x, item.y + 0.5);
        }
        context.restore();
      });
    },
  };
  const bandView: IPrimitivePaneView = {
    zOrder: () => "bottom",
    renderer: () => bandRenderer,
  };
  const axisView: IPrimitivePaneView = {
    zOrder: () => "bottom",
    renderer: () => axisLabelRenderer,
  };
  (series as Partial<Line>).attachPrimitive?.({
    paneViews: () => [bandView],
    priceAxisPaneViews: () => [axisView],
  } as ISeriesPrimitive<Time>);
}

function attachStochLevels(chart: IChartApi, kSeries: Line) {
  const getCurrentPoint = () => {
    const rawK = typeof kSeries.data === "function" ? kSeries.data() : [];
    if (!rawK.length) return null;
    return computeStochLevels(rawK as ReadonlyArray<{ time: Time; value?: number | null }>).current;
  };

  const paneRenderer: IPrimitivePaneRenderer = {
    draw(target) {
      const current = getCurrentPoint();
      if (!current) return;
      const timeScale = typeof chart.timeScale === "function" ? chart.timeScale() : null;

      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        if (mediaSize.width <= 0 || mediaSize.height <= 0) return;
        const y = kSeries.priceToCoordinate(current.value);
        if (y === null || !Number.isFinite(y)) return;
        const rawX = timeScale?.timeToCoordinate?.(current.time) ?? null;
        const crispY = Math.round(y) + 0.5;
        const startX =
          rawX === null
            ? 0
            : Math.max(0, Math.min(rawX, mediaSize.width));

        context.save();
        if (startX < mediaSize.width) {
          context.strokeStyle = BRAND_GREEN;
          context.lineWidth = 1;
          context.setLineDash([4, 3]);
          context.beginPath();
          context.moveTo(startX, crispY);
          context.lineTo(mediaSize.width, crispY);
          context.stroke();
        }

        if (rawX !== null && rawX >= 0 && rawX <= mediaSize.width) {
          context.beginPath();
          context.fillStyle = BRAND_GREEN;
          context.arc(rawX, crispY, 2.5, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
      });
    },
  };

  const paneView: IPrimitivePaneView = {
    zOrder: () => "top",
    renderer: () => paneRenderer,
  };
  (kSeries as Partial<Line>).attachPrimitive?.({
    paneViews: () => [paneView],
  } as ISeriesPrimitive<Time>);
}

export function syncIndicatorPanes(chart: IChartApi, panes: IndicatorPanes, settings: IndicatorSettings, macdConfig: MacdHistogramConfig) {
  if (PANE_ORDER.every((key) => Boolean(panes[key]) === settings[key].enabled)) return false;
  for (const key of PANE_ORDER) {
    const series = panes[key];
    if (series && !settings[key].enabled) {
      // Removing the last series also removes its pane and draggable separator.
      for (const member of Object.values(series)) {
        if (member && typeof (member as Line).getPane === "function") chart.removeSeries(member as Line);
      }
      delete panes[key];
    }
  }
  if (settings.macd.enabled && !panes.macd) {
    const index = addIndicatorPane(chart);
    panes.macd = {
      hist: chart.addCustomSeries(createMacdHistogramView(macdConfig), seriesOptions, index),
      dea: chart.addSeries(LineSeries, lineOptions, index),
      dif: chart.addSeries(LineSeries, lineOptions, index),
    };
  }
  if (settings.stoch.enabled && !panes.stoch) {
    const index = addIndicatorPane(chart);
    const d = chart.addSeries(LineSeries, oscillatorOptions, index);
    const k = chart.addSeries(LineSeries, { ...oscillatorOptions, lastValueVisible: true }, index);
    attachStochBand(d);
    attachStochLevels(chart, k);
    panes.stoch = { d, k };
  }
  if (settings.kdj.enabled && !panes.kdj) {
    const index = addIndicatorPane(chart);
    panes.kdj = {
      j: chart.addSeries(LineSeries, oscillatorOptions, index),
      d: chart.addSeries(LineSeries, oscillatorOptions, index),
      k: chart.addSeries(LineSeries, oscillatorOptions, index),
    };
  }
  const visible = [panes.macd?.hist, panes.stoch?.k, panes.kdj?.k].filter((series) => series !== undefined);
  chart.panes()[0].setStretchFactor(100 - SUB_PANE_STRETCH * visible.length);
  visible.forEach((series, index) => {
    const pane = series.getPane();
    const target = index + 1;
    if (pane.paneIndex() !== target) chart.swapPanes(pane.paneIndex(), target);
    pane.setStretchFactor(SUB_PANE_STRETCH);
  });
  return true;
}

/**
 * Intercept sub-pane separator drags (k >= 2) so resizing a sub-pane adjusts the
 * main K-line pane height rather than compressing neighboring sub-panes.
 */
export function attachPaneSeparatorResize(
  container: HTMLElement,
  chart: IChartApi,
  onResize: () => void,
): () => void {
  let dragCleanup: (() => void) | null = null;

  const startDrag = (startY: number, paneIndex: number) => {
    dragCleanup?.();
    const panes = chart.panes();
    if (paneIndex < 2 || paneIndex >= panes.length) return;
    const startHeights = panes.map((pane) => pane.getHeight());
    const minSub = 30;
    const minMain = 120;
    const maxGrow = Math.max(0, startHeights[0] - minMain);
    const maxShrink = Math.max(0, startHeights[paneIndex] - minSub);
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = "row-resize";

    const applyY = (clientY: number) => {
      const delta = Math.max(-maxShrink, Math.min(maxGrow, startY - clientY));
      panes.forEach((pane, idx) => {
        const next = idx === 0 ? startHeights[0] - delta
          : idx === paneIndex ? startHeights[paneIndex] + delta
          : startHeights[idx];
        pane.setStretchFactor(Math.max(1, next));
      });
      chart.swapPanes(0, 0);
      onResize();
    };

    const onMouseMove = (event: MouseEvent) => applyY(event.clientY);
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      event.preventDefault();
      applyY(event.touches[0].clientY);
    };
    const endDrag = () => {
      document.body.style.cursor = prevCursor;
      window.removeEventListener("mousemove", onMouseMove, true);
      window.removeEventListener("mouseup", endDrag, true);
      window.removeEventListener("touchmove", onTouchMove, true);
      window.removeEventListener("touchend", endDrag, true);
      window.removeEventListener("touchcancel", endDrag, true);
      dragCleanup = null;
    };

    window.addEventListener("mousemove", onMouseMove, true);
    window.addEventListener("mouseup", endDrag, true);
    window.addEventListener("touchmove", onTouchMove, { capture: true, passive: false });
    window.addEventListener("touchend", endDrag, true);
    window.addEventListener("touchcancel", endDrag, true);
    dragCleanup = endDrag;
  };

  const findSubPaneIndex = (target: EventTarget | null): number => {
    if (!(target instanceof HTMLElement) || target.style.cursor !== "row-resize") return -1;
    const row = target.closest("tr");
    const nextRow = row?.nextElementSibling;
    if (!nextRow) return -1;
    const panes = chart.panes();
    for (let i = 2; i < panes.length; i++) {
      if (panes[i]?.getHTMLElement() === nextRow) return i;
    }
    return -1;
  };

  const onMouseDown = (event: MouseEvent) => {
    const index = findSubPaneIndex(event.target);
    if (index < 2) return;
    event.stopPropagation();
    event.preventDefault();
    startDrag(event.clientY, index);
  };

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1) return;
    const index = findSubPaneIndex(event.target);
    if (index < 2) return;
    event.stopPropagation();
    event.preventDefault();
    startDrag(event.touches[0].clientY, index);
  };

  container.addEventListener("mousedown", onMouseDown, true);
  container.addEventListener("touchstart", onTouchStart, { capture: true, passive: false });

  return () => {
    dragCleanup?.();
    container.removeEventListener("mousedown", onMouseDown, true);
    container.removeEventListener("touchstart", onTouchStart, true);
  };
}
