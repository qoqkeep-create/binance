import { LineSeries, type IChartApi, type IPrimitivePaneRenderer, type IPrimitivePaneView, type ISeriesApi, type ISeriesPrimitive, type Time, type WhitespaceData } from "lightweight-charts";
import { BRAND_GREEN, type IndicatorSettings } from "./indicatorSettings.js";
import { createMacdHistogramView, type MacdBarPoint, type MacdHistogramConfig } from "./macdHistogram.js";
import { attachPivotPane, type PivotPaneController } from "./pivotPane.js";

type Line = ISeriesApi<"Line">;
export interface IndicatorPanes {
  macd?: { hist: ISeriesApi<"Custom", Time, MacdBarPoint | WhitespaceData<Time>>; dea: Line; dif: Line };
  stoch?: { d: Line; k: Line };
  kdj?: { j: Line; d: Line; k: Line };
  pivots?: { line: Line; controller: PivotPaneController };
}

const PANE_ORDER = ["macd", "stoch", "kdj", "pivots"] as const;
const SUB_PANE_STRETCH = 11;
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

export const STOCH_BAND_LEVELS = [80, 20] as const;

export function stochBandLabelPositions(
  y80: number,
  y20: number,
  paneWidth: number,
  paneHeight: number,
): Array<{ text: string; x: number; y: number }> {
  const x = Math.max(4, paneWidth - 4);
  const clampY = (y: number) => Math.max(6, Math.min(Math.max(6, paneHeight - 6), y));
  return [
    { text: "80", x, y: clampY(y80) },
    { text: "20", x, y: clampY(y20) },
  ];
}

function attachStochBand(series: Line) {
  const labelReserveWidth = 22;
  const bandRenderer: IPrimitivePaneRenderer = {
    draw(target) {
      const y80 = series.priceToCoordinate(80);
      const y20 = series.priceToCoordinate(20);
      if (y80 === null || y20 === null) return;
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        const top = Math.min(y80, y20);
        const bottom = Math.max(y80, y20);
        const height = bottom - top;
        if (height <= 0 || mediaSize.width <= 0) return;
        const lineEndX = Math.max(0, mediaSize.width - labelReserveWidth);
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
          context.lineTo(lineEndX, crisp);
          context.stroke();
        }
        context.restore();
      });
    },
  };
  const labelRenderer: IPrimitivePaneRenderer = {
    draw(target) {
      const y80 = series.priceToCoordinate(80);
      const y20 = series.priceToCoordinate(20);
      if (y80 === null || y20 === null) return;
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        if (mediaSize.width <= 0 || mediaSize.height <= 0) return;
        const labels = stochBandLabelPositions(y80, y20, mediaSize.width, mediaSize.height);
        context.save();
        context.font = "500 9px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        context.fillStyle = "rgba(167, 139, 250, 0.68)";
        context.textBaseline = "middle";
        context.textAlign = "right";
        for (const item of labels) {
          context.fillText(item.text, item.x, item.y);
        }
        context.restore();
      });
    },
  };
  const bandView: IPrimitivePaneView = {
    zOrder: () => "bottom",
    renderer: () => bandRenderer,
  };
  const labelView: IPrimitivePaneView = {
    zOrder: () => "top",
    renderer: () => labelRenderer,
  };
  (series as Partial<Line>).attachPrimitive?.({ paneViews: () => [bandView, labelView] } as ISeriesPrimitive<Time>);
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

  const axisRenderer: IPrimitivePaneRenderer = {
    draw(target) {
      const current = getCurrentPoint();
      if (!current) return;
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        if (mediaSize.width <= 0 || mediaSize.height <= 0) return;
        const y = kSeries.priceToCoordinate(current.value);
        if (y === null || !Number.isFinite(y)) return;

        const boxHeight = 18;
        const marginX = 3;
        const boxWidth = Math.max(24, mediaSize.width - marginX * 2);
        const boxTop = Math.max(1, Math.min(mediaSize.height - boxHeight - 1, Math.round(y - boxHeight / 2)));

        context.save();
        drawRoundedRect(context, marginX + 0.5, boxTop + 0.5, boxWidth - 1, boxHeight - 1, 3);
        context.fillStyle = "#EDE9FE";
        context.fill();
        context.strokeStyle = "#8B5CF6";
        context.lineWidth = 1;
        context.stroke();

        context.font = "600 11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        context.fillStyle = "#4C1D95";
        context.textBaseline = "middle";
        context.textAlign = "center";
        context.fillText(current.value.toFixed(2), marginX + boxWidth / 2, boxTop + boxHeight / 2 + 0.5);
        context.restore();
      });
    },
  };

  const paneView: IPrimitivePaneView = {
    zOrder: () => "top",
    renderer: () => paneRenderer,
  };
  const axisView: IPrimitivePaneView = {
    zOrder: () => "top",
    renderer: () => axisRenderer,
  };
  (kSeries as Partial<Line>).attachPrimitive?.({
    paneViews: () => [paneView],
    priceAxisPaneViews: () => [axisView],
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
    const k = chart.addSeries(LineSeries, oscillatorOptions, index);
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
  if (settings.pivots.enabled && !panes.pivots) {
    const index = addIndicatorPane(chart);
    let controller: PivotPaneController | null = null;
    const line = chart.addSeries(LineSeries, {
      ...seriesOptions,
      color: "transparent",
      lineVisible: false,
      pointMarkersVisible: false,
      autoscaleInfoProvider: () => {
        const range = controller?.autoscaleRange();
        return range ? { priceRange: range } : null;
      },
    }, index);
    controller = attachPivotPane(chart, line);
    panes.pivots = { line, controller };
  }
  const visible = [panes.macd?.hist, panes.stoch?.k, panes.kdj?.k, panes.pivots?.line].filter((series) => series !== undefined);
  chart.panes()[0].setStretchFactor(100 - SUB_PANE_STRETCH * visible.length);
  visible.forEach((series, index) => {
    const pane = series.getPane();
    const target = index + 1;
    if (pane.paneIndex() !== target) chart.swapPanes(pane.paneIndex(), target);
    pane.setStretchFactor(SUB_PANE_STRETCH);
  });
  return true;
}
