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

function attachStochBand(series: Line) {
  const renderer: IPrimitivePaneRenderer = {
    draw(target) {
      const y80 = series.priceToCoordinate(80);
      const y20 = series.priceToCoordinate(20);
      if (y80 === null || y20 === null) return;
      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        const top = Math.min(y80, y20);
        const bottom = Math.max(y80, y20);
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
  const view: IPrimitivePaneView = {
    zOrder: () => "bottom",
    renderer: () => renderer,
  };
  (series as Partial<Line>).attachPrimitive?.({ paneViews: () => [view] } as ISeriesPrimitive<Time>);
}

function attachStochLevels(chart: IChartApi, kSeries: Line) {
  const renderer: IPrimitivePaneRenderer = {
    draw(target) {
      const rawK = typeof kSeries.data === "function" ? kSeries.data() : [];
      if (!rawK.length) return;
      const timeScale = typeof chart.timeScale === "function" ? chart.timeScale() : null;
      const levels = computeStochLevels(
        rawK as ReadonlyArray<{ time: Time; value?: number | null }>,
      );
      if (!levels.current) return;
      const isLightTheme =
        typeof document !== "undefined" && document.documentElement?.dataset?.theme === "light";
      const specs = [
        {
          point: levels.current,
          label: `现 ${levels.current.value.toFixed(1)}`,
          lineColor: BRAND_GREEN,
          borderColor: BRAND_GREEN,
          bgColor: isLightTheme ? "rgba(0, 168, 143, 0.14)" : "rgba(0, 168, 143, 0.18)",
          textColor: isLightTheme ? "#007A68" : BRAND_GREEN,
        },
      ];

      target.useMediaCoordinateSpace(({ context, mediaSize }) => {
        if (mediaSize.width <= 0 || mediaSize.height <= 0) return;
        const boxHeight = 16;
        const paddingX = 6;
        const rightMargin = 4;
        const positioned = specs
          .map((spec) => {
            const y = kSeries.priceToCoordinate(spec.point.value);
            if (y === null || !Number.isFinite(y)) return null;
            const rawX = timeScale?.timeToCoordinate?.(spec.point.time) ?? null;
            return { ...spec, targetY: y, rawX };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);
        if (!positioned.length) return;

        context.save();
        context.font = "600 10px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        context.textBaseline = "middle";
        context.textAlign = "center";

        const minTop = mediaSize.height >= 78 ? 26 : 2;
        const laidOut = layoutStochLabels(positioned, mediaSize.height, boxHeight, 2, minTop);
        const boxRight = mediaSize.width - rightMargin;
        const maxTextWidth = Math.max(
          context.measureText("现 100.0").width,
          ...laidOut.map((item) => context.measureText(item.label).width),
        );
        const uniformBoxWidth = Math.ceil(maxTextWidth + paddingX * 2);
        // 所有文字框统一等宽，并始终被拦在右侧数据标尺左侧，不超出视窗。
        const boxX = Math.max(2, boxRight - uniformBoxWidth);

        for (const item of laidOut) {
          const crispY = Math.round(item.targetY) + 0.5;
          const startX =
            item.rawX === null
              ? 0
              : Math.max(0, Math.min(item.rawX, boxX));

          if (startX < boxX) {
            context.save();
            context.strokeStyle = item.lineColor;
            context.lineWidth = 1;
            context.setLineDash([4, 3]);
            context.beginPath();
            context.moveTo(startX, crispY);
            context.lineTo(boxX, crispY);
            context.stroke();
            context.restore();
          }

          if (item.rawX !== null && item.rawX >= 0 && item.rawX <= boxX) {
            context.beginPath();
            context.fillStyle = item.lineColor;
            context.arc(item.rawX, crispY, 2.5, 0, Math.PI * 2);
            context.fill();
          }

          drawRoundedRect(context, boxX + 0.5, item.top + 0.5, uniformBoxWidth - 1, boxHeight - 1, 4);
          context.fillStyle = item.bgColor;
          context.fill();
          context.strokeStyle = item.borderColor;
          context.lineWidth = 1;
          context.stroke();

          context.fillStyle = item.textColor;
          context.fillText(item.label, boxX + uniformBoxWidth / 2, item.top + boxHeight / 2 + 0.5);
        }
        context.restore();
      });
    },
  };
  const view: IPrimitivePaneView = {
    zOrder: () => "top",
    renderer: () => renderer,
  };
  (kSeries as Partial<Line>).attachPrimitive?.({ paneViews: () => [view] } as ISeriesPrimitive<Time>);
}

export function syncIndicatorPanes(chart: IChartApi, panes: IndicatorPanes, settings: IndicatorSettings, macdConfig: MacdHistogramConfig) {
  if (PANE_ORDER.every((key) => Boolean(panes[key]) === settings[key].enabled)) return false;
  for (const key of PANE_ORDER) {
    const series = panes[key];
    if (series && !settings[key].enabled) {
      // Removing the last series also removes its pane and draggable separator.
      for (const member of Object.values(series)) chart.removeSeries(member);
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
