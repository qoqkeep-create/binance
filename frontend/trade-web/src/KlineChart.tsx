import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeftRight, Maximize2, Minus, MoveVertical, SlidersHorizontal, TrendingDown, TrendingUp } from "lucide-react";
import {
  createChart, ColorType, CrosshairMode, LineStyle,
  CandlestickSeries, LineSeries,
  type IChartApi, type ISeriesApi, type IPriceLine, type Logical, type Time as ChartTime,
  type CandlestickData, type LineData, type WhitespaceData, type CustomSeriesWhitespaceData,
} from "lightweight-charts";
import { useAccount, usePreference } from "./AccountProvider";
import { getKlines, type Candle } from "./lib/binance";
import { tradeApi, isLongSide, type OrderRow, type PositionRow } from "./lib/tradeApi";
import { setCopiedPrice } from "./lib/priceClipboard";
import { priceScaleFormatter, minMoveFor } from "./lib/priceFormat";
import { intervalSeconds, isChartInterval, type ChartInterval } from "./lib/analysisIndicators";
import { marketRealtime } from "./lib/realtime";
import { buildChartIndicators, type ChartIndicatorSeries } from "./lib/chartIndicators";
import { mergeCandle, mergeTicker, mergeBucketKline, sourceClosesBucket } from "./lib/candleMerge";
import { getCachedKlines, putCachedKlines } from "./lib/klineCache";
import { DEFAULT_INDICATORS, mergeIndicatorSettings, type IndicatorSettings } from "./lib/indicatorSettings";
import { createSupertrendBandView, type BandPoint, type BandFillConfig } from "./lib/supertrendBand";
import { createSupertrendLineView, type SupertrendLinePoint, type SupertrendLineConfig } from "./lib/supertrendLine";
import { createMacdHistogramView, type MacdBarPoint, type MacdHistogramConfig } from "./lib/macdHistogram";
import { buildChanlun, EMPTY_CHANLUN } from "./lib/chanlun";
import { createChanlunView } from "./lib/chanlunView";
import { createSignalMarkerView } from "./lib/signalMarkerView";
import IndicatorSettingsPanel from "./IndicatorSettingsPanel";
import PositionToolOverlay, { type ChartLineOrientation } from "./PositionToolOverlay";
import type { PositionDirection } from "./lib/positionTools";
import "./kline-chart.css";

const INTERVALS: readonly ChartInterval[] = ["3m", "5m", "15m", "1h", "4h", "1d"];
const HISTORY_LIMIT = 300;
// 缠论上层结构（走势/中枢/买卖点/背驰）需要更长数据窗：300 根真实行情只够笔与线段，
// 1500 根（后端 limit 上限）才能稳定产出走势与中枢，用于缠论模式的首次/切换/切币加载。
const CHANLUN_LIMIT = 1500;
// 自适应高度比例：主图 70%，两个副图各 15%。
const PANE_STRETCH = { main: 70, sub: 15 };
const RIGHT_OFFSET = 5;

interface ChartPreference { interval: ChartInterval; indicators?: unknown; chanlun?: boolean }
const defaultChartPreference: ChartPreference = { interval: "15m", indicators: DEFAULT_INDICATORS, chanlun: false };
function validChartPreference(value: unknown): value is ChartPreference {
  return !!value && typeof value === "object" && isChartInterval((value as ChartPreference).interval);
}

const THEMES = {
  dark: { bg: "#212731", text: "#F0F0F4", grid: "rgba(240, 244, 250, 0.045)", zero: "#333B47", sep: "#5C6675", up: "#28A473", down: "#F63C55" },
  light: { bg: "#FFFFFF", text: "#181A20", grid: "rgba(24, 26, 32, 0.045)", zero: "#EAECEF", sep: "#B8BFC9", up: "#2EBD85", down: "#F6465D" },
};

// 十字线只在各序列上保留竖横参考线，不显示小圆点标记。
const NO_CROSSHAIR_MARKER = { crosshairMarkerVisible: false } as const;

type Time = ChartTime;
type LinePoint = LineData<Time> | WhitespaceData<Time>;
type CandlePoint = CandlestickData<Time> | WhitespaceData<Time>;
type BandDataPoint = BandPoint | WhitespaceData<Time>;
type MacdDataPoint = MacdBarPoint | WhitespaceData<Time>;
type StLineDataPoint = SupertrendLinePoint | WhitespaceData<Time>;
// 缠论/信号标记自定义系列需带 value 才被库纳入渲染管线（纯 whitespace 系列 update/draw 从不被调用）；
// 类型上与 addCustomSeries 返回的 TData 保持一致，value 属性运行时保留、类型层多余。
type ChanlunSeriesData = CustomSeriesWhitespaceData<Time> | WhitespaceData<Time>;

// 右轴价格标尺分档：<1 四位、1–99 三位、100–9999 两位、≥10000 一位。
// 右轴价格分档与 minMove 见 lib/priceFormat（tiny 价格需足小数位，否则刻度抹平）。
// 主图右轴为共享 scale，须所有主图系列统一 priceFormat，否则被默认 precision 覆盖。
const MAIN_PRICE_FORMAT = { type: "custom", formatter: priceScaleFormatter, minMove: 0.0001 } as const;
// 自定义系列默认按全量数据 autoscale 会把屏外极值算进价格域（跨周期出现大片空白）；
// 仅按可见范围参与主图价格域。
function visiblePriceScale(range: { min: number; max: number } | null) {
  return range ? { priceRange: { minValue: range.min, maxValue: range.max } } : null;
}
// iOS 式自动视图：按 bar 间距定可见根数（而非固定根数），跨周期蜡烛疏密一致。
const AUTO_BAR_SPACING = 7.6;
const AUTO_MIN_BARS = 10;
const AUTO_MAX_BARS = 164;

function linePoint(time: number, value: number | null): LinePoint {
  return value === null ? { time: time as Time } : { time: time as Time, value };
}

function lineData(times: number[], values: Array<number | null>): LinePoint[] {
  return times.map((time, index) => values[index] === null
    ? { time: time as Time }
    : { time: time as Time, value: values[index]! });
}

function applyPaneLayout(chart: IChartApi, settings: IndicatorSettings) {
  const panes = chart.panes();
  if (panes.length < 3) return;
  const enabledSubs = (settings.macd.enabled ? 1 : 0) + (settings.stoch.enabled ? 1 : 0);
  panes[0].setStretchFactor(100 - PANE_STRETCH.sub * enabledSubs);
  panes[1].setStretchFactor(settings.macd.enabled ? PANE_STRETCH.sub : 0);
  panes[2].setStretchFactor(settings.stoch.enabled ? PANE_STRETCH.sub : 0);
}

const crosshairWeekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const formatCrosshairTime = (seconds: number) => {
  const d = new Date(seconds * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${crosshairWeekdays[d.getDay()]} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function KlineChart({ symbol, insightToggle, tradeToggle, tradeDrawer, theme = "dark", onStopPrice, markers = [], intervalOverride }: {
  symbol: string;
  insightToggle?: ReactNode;
  tradeToggle?: ReactNode;
  tradeDrawer?: ReactNode;
  theme?: "dark" | "light";
  onSymbolChange?: (symbol: string) => void;
  onStopPrice?: (price: number) => void;
  markers?: import("./lib/signalMarkerView").SignalMarker[];
  /** 信号验证弹层等外部宿主固定周期：覆盖偏好设置，且隐藏周期切换按钮。 */
  intervalOverride?: string;
}) {
  const { hydrating, user } = useAccount();
  const [preference, setPreference] = usePreference("chart", defaultChartPreference, validChartPreference);
  const selectedInterval = (intervalOverride ?? preference.interval) as ChartInterval;
  const chanlunOn = preference.chanlun === true;
  const settings = useMemo(() => mergeIndicatorSettings(preference.indicators), [preference.indicators]);
  const [showSettings, setShowSettings] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const bandRef = useRef<ISeriesApi<"Custom", Time, BandPoint | WhitespaceData<Time>> | null>(null);
  const bandConfigRef = useRef<BandFillConfig>({ fillUpColor: "#28A473", fillDownColor: "#F63C55", fillOpacity: 0.16 });
  const candleRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const emaRefs = useRef<Array<ISeriesApi<"Line"> | null>>([null, null, null]);
  const bollUpRef = useRef<ISeriesApi<"Line"> | null>(null);
  const bollMidRef = useRef<ISeriesApi<"Line"> | null>(null);
  const bollLowRef = useRef<ISeriesApi<"Line"> | null>(null);
  const stLineRef = useRef<ISeriesApi<"Custom", Time, StLineDataPoint> | null>(null);
  const stLineConfigRef = useRef<SupertrendLineConfig>({ upColor: "#28A473", downColor: "#F63C55", lineWidth: 1.3 });
  const macdHistRef = useRef<ISeriesApi<"Custom", Time, MacdDataPoint> | null>(null);
  const macdConfigRef = useRef<MacdHistogramConfig>({ upColor: "#28A473", downColor: "#F63C55", zeroColor: "#333B47" });
  const macdDifRef = useRef<ISeriesApi<"Line"> | null>(null);
  const macdDeaRef = useRef<ISeriesApi<"Line"> | null>(null);
  const stochKRef = useRef<ISeriesApi<"Line"> | null>(null);
  const stochDRef = useRef<ISeriesApi<"Line"> | null>(null);
  const chanlunRef = useRef<ISeriesApi<"Custom", Time, ChanlunSeriesData> | null>(null);
  const chanlunViewRef = useRef<ReturnType<typeof createChanlunView> | null>(null);
  const chanlunOnRef = useRef(false);
  const signalViewRef = useRef<ReturnType<typeof createSignalMarkerView> | null>(null);
  const signalSeriesRef = useRef<ISeriesApi<"Custom", Time, ChanlunSeriesData> | null>(null);
  const markersRef = useRef(markers);
  const candlesLoadingRef = useRef(false);
  const candlesRef = useRef<Candle[]>([]);
  const paneLegendRefs = useRef<Array<HTMLDivElement | null>>([null, null]);
  const indicatorsRef = useRef<ChartIndicatorSeries | null>(null);
  const crosshairActiveRef = useRef(false);
  const symbolRef = useRef<string | null>(null);
  const intervalRef = useRef<ChartInterval>("15m");
  const loadingOlderRef = useRef(false);
  const hasMoreRef = useRef(true);
  const loadGenRef = useRef(0);
  const closedThroughRef = useRef(0);
  const positionRef = useRef<PositionRow | null>(null);
  const posLineRefs = useRef<Map<string, IPriceLine>>(new Map());
  const posLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const labelPriceRefs = useRef<Map<string, number>>(new Map());
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const tpOrdersRef = useRef<Array<{ key: string; price: number }>>([]);
  const tickDirRef = useRef<1 | -1>(1);
  const loadOlderRef = useRef<() => Promise<void>>(async () => {});
  // 当前 candlesRef 归属的币种；切币未加载完成前置 null，禁止新币 tick 合并进旧币尾根。
  const candlesSymbolRef = useRef<string | null>(null);
  const themeRef = useRef(theme);
  const settingsRef = useRef(settings);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");  const [crosshair, setCrosshair] = useState<{ x: number; y: number; price: number; pane: number; time: number } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<"auto" | "manual">("auto");
  const [clickMenu, setClickMenu] = useState<{ x: number; y: number; price: number | null } | null>(null);
  const [, setChartTick] = useState(0);
  const [mainPaneHeight, setMainPaneHeight] = useState(0);
  const [axisW, setAxisW] = useState(0);
  const [activePositionTool, setActivePositionTool] = useState<PositionDirection | null>(null);
  const [activeLineTool, setActiveLineTool] = useState<ChartLineOrientation | null>(null);
  const [clearToolsTick, setClearToolsTick] = useState(0);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const viewModeRef = useRef<"auto" | "manual">("auto");
  const viewModeApplyRef = useRef<(mode: "auto" | "manual") => void>(() => {});
  const chartTickPendingRef = useRef(false);
  const gapReloadAtRef = useRef(0);

  useEffect(() => {
    setActivePositionTool(null);
    setActiveLineTool(null);
  }, [symbol, selectedInterval]);

  const autoVisibleBars = () => {
    const width = containerRef.current?.clientWidth ?? 800;
    const plot = Math.max(120, width - 60);
    return Math.min(AUTO_MAX_BARS, Math.max(AUTO_MIN_BARS, Math.round(plot / AUTO_BAR_SPACING)));
  };

  // 自动视图：最新根落在视口 80% 处，右侧留 1/5 空白；跨度不变保持蜡烛密度。
  const autoRange = (length: number) => {
    const bars = autoVisibleBars();
    const last = length - 1;
    return { from: Math.max(0, last - bars * 0.8 + 0.5), to: last + bars * 0.2 - 0.5 };
  };

  // 持仓线：开仓／止损／现价浮盈亏／已挂止盈单；横线＋方框，方框定位左 1/6 处。
  const layoutPosLabels = useCallback(() => {
    const series = candleRef.current;
    const layer = labelLayerRef.current;
    const container = containerRef.current;
    if (!series || !layer || !container) return;
    const leftEdge = 8;
    const leftSixth = Math.round(container.clientWidth / 6);
    const strip = posLabelRefs.current.get("entry")?.offsetWidth || posLabelRefs.current.get("stop")?.offsetWidth || 64;
    // 开仓/止损整体左移一条宽（用户要求更靠左）；浮盈亏仍在其右一条宽错开。
    const base = leftEdge + strip;
    const height = container.clientHeight;
    posLabelRefs.current.forEach((el, key) => {
      const price = labelPriceRefs.current.get(key);
      const y = price !== undefined ? series.priceToCoordinate(price) : null;
      if (y === null || y < 0 || y > height) { el.style.display = "none"; return; }
      el.style.display = "";
      el.style.left = key === "entry" || key === "stop" ? `${base}px` : key === "pnl" ? `${base + strip + 8}px` : `${leftSixth}px`;
      el.style.top = `${y}px`;
    });
  }, []);

  const syncPositionLines = useCallback((row: PositionRow | null, liveClose?: number) => {
    const series = candleRef.current;
    if (!series) return;
    const lines = posLineRefs.current;
    const labels = posLabelRefs.current;
    const layer = labelLayerRef.current;
    const desired = new Map<string, { price: number; text: string; color: string; labelColor?: string; style: LineStyle }>();
    if (row) {
      const entry = Number(row.open_price);
      const stop = Number(row.market_stop_price);
      const notional = Number(row.position_amount);
      if (Number.isFinite(entry) && entry > 0 && Number.isFinite(notional)) {
        const long = isLongSide(row.side);
        const loss = Number.isFinite(stop) && stop > 0 ? notional * Math.abs(entry - stop) / entry : 0;
        const close = liveClose !== undefined && Number.isFinite(liveClose) ? liveClose : entry;
        const pnl = (close - entry) / entry * notional * (long ? 1 : -1);
        // 价格线方向用「相对前一根收盘」的稳定参照：逐 tick 比较会红绿闪色。
        const cs = candlesRef.current;
        const refClose = cs.length > 1 ? cs[cs.length - 2].close : close;
        tickDirRef.current = close >= refClose ? 1 : -1;
        const dirColor = tickDirRef.current === 1 ? "#28A473" : "#F63C55";
        const pnlColor = pnl >= 0 ? "#28A473" : "#F63C55";
        desired.set("entry", { price: entry, text: `开仓 ${priceScaleFormatter(entry)}`, color: "#3179F5", style: LineStyle.Dashed });
        if (Number.isFinite(stop) && stop > 0) desired.set("stop", { price: stop, text: `止损 -${loss.toFixed(2)}U`, color: "#F63C55", style: LineStyle.Dashed });
        desired.set("pnl", { price: close, text: `${pnl >= 0 ? "浮盈" : "浮亏"} ${pnl >= 0 ? "+" : "-"}${Math.abs(pnl).toFixed(2)}U`, color: dirColor, labelColor: pnlColor, style: LineStyle.Dotted });
        tpOrdersRef.current.forEach((tp, index) => {
          if (Number.isFinite(tp.price) && tp.price > 0) desired.set(tp.key, { price: tp.price, text: `止盈${tpOrdersRef.current.length > 1 ? ` L${index + 1}` : ""} ${priceScaleFormatter(tp.price)}`, color: "#28A473", style: LineStyle.Dashed });
        });
      }
    }
    for (const [key, line] of [...lines.entries()]) {
      if (!desired.has(key)) { series.removePriceLine(line); lines.delete(key); }
    }
    for (const [key, el] of [...labels.entries()]) {
      if (!desired.has(key)) { el.remove(); labels.delete(key); labelPriceRefs.current.delete(key); }
    }
    desired.forEach((spec, key) => {
      labelPriceRefs.current.set(key, spec.price);
      const existing = lines.get(key);
      if (existing) existing.applyOptions({ price: spec.price, color: spec.color, lineStyle: spec.style, axisLabelVisible: false });
      else lines.set(key, series.createPriceLine({ price: spec.price, color: spec.color, lineWidth: 1, lineStyle: spec.style, axisLabelVisible: false, lineVisible: true }));
      let el = labels.get(key);
      if (!el && layer) {
        el = document.createElement("div");
        el.className = "pos-label";
        layer.appendChild(el);
        labels.set(key, el);
      }
      if (el) {
        el.textContent = spec.text;
        el.style.background = spec.labelColor ?? spec.color;
      }
    });
    layoutPosLabels();
  }, [layoutPosLabels]);

  useEffect(() => {
    let active = true;
    const loadPos = () => Promise.all([
      tradeApi.positions(),
      tradeApi.orders(1).catch(() => ({ items: [] as OrderRow[] })),
    ]).then(([rows, orders]) => {
      if (!active) return;
      const row = rows.find((item) => item.symbol === symbol) ?? null;
      positionRef.current = row;
      tpOrdersRef.current = (orders.items ?? [])
        .filter((order) => order.symbol === symbol && order.order_kind.endsWith("take_profit") && order.can_cancel)
        .map((order) => ({ key: `tp-${order.id}`, price: Number(order.limit_price) }));
      syncPositionLines(row, candlesRef.current[candlesRef.current.length - 1]?.close);
    }).catch(() => undefined);
    void loadPos();
    const timer = window.setInterval(loadPos, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
      positionRef.current = null;
      syncPositionLines(null);
    };
  }, [symbol, syncPositionLines]);

  // 附图图例数值：无十字线时显示最新一根，十字线移动时显示所在 K 线的指标值。
  const refreshLegends = (barIndex: number) => {
    const indicators = indicatorsRef.current;
    if (!indicators || !indicators.times.length) return;
    const config = settingsRef.current;
    const index = Math.max(0, Math.min(barIndex, indicators.times.length - 1));
    const fmt4 = (value: number | null) => (value === null ? "--" : value.toFixed(4));
    const fmt2 = (value: number | null) => (value === null ? "--" : value.toFixed(2));
    const macdLegend = paneLegendRefs.current[0];
    if (macdLegend) {
      const point = indicators.macd[index];
      const histogram = point.histogram;
      const histColor = histogram === null ? "" : histogram >= 0 ? config.macd.upColor : config.macd.downColor;
      macdLegend.innerHTML = `${macdLegend.dataset.name ?? ""}`
        + `<span style="color:${config.macd.difColor}">DIF ${fmt4(point.dif)}</span>`
        + `<span style="color:${config.macd.deaColor}">DEA ${fmt4(point.dea)}</span>`
        + `<span style="color:${histColor}">MACD ${fmt4(histogram)}</span>`;
    }
    const stochLegend = paneLegendRefs.current[1];
    if (stochLegend) {
      const point = indicators.stoch[index];
      stochLegend.innerHTML = `${stochLegend.dataset.name ?? ""}`
        + `<span style="color:${config.stoch.kColor}">%K ${fmt2(point.k)}</span>`
        + `<span style="color:${config.stoch.dColor}">%D ${fmt2(point.d)}</span>`;
    }
  };
  const clearCrosshair = () => {
    crosshairActiveRef.current = false;
    const indicators = indicatorsRef.current;
    refreshLegends(indicators && indicators.times.length ? indicators.times.length - 1 : 0);
    setCrosshair(null);
  };

  const renderData = useCallback((candles: Candle[], resetView: boolean, tail = false, preserveView = false) => {
    const chart = chartRef.current;
    if (!chart || !candleRef.current || !candles.length) return;
    const t = THEMES[themeRef.current];
    const config = settingsRef.current;
    const indicators = buildChartIndicators(candles, config);
    indicatorsRef.current = indicators;
    const times = indicators.times;
    const last = candles.length - 1;
    const emaValues = [indicators.ema21, indicators.ema55, indicators.ema144];
    const stLinePoint = (index: number): StLineDataPoint => {
      const point = indicators.supertrend[index];
      return point.value === null ? { time: times[index] as Time } : { time: times[index] as Time, value: point.value, direction: point.direction ?? 1 };
    };
    const bandPoint = (index: number): BandDataPoint => {
      const point = indicators.supertrend[index];
      // 对齐用户 Pine：fill(趋势线, src=hl2)，填充锚为 hl2 中价而非 close。
      const mid = (candles[index].high + candles[index].low) / 2;
      return point.value === null ? { time: times[index] as Time } : { time: times[index] as Time, close: mid, st: point.value, direction: point.direction ?? 1 };
    };
    const macdPoint = (index: number): MacdDataPoint => {
      const histogram = indicators.macd[index].histogram;
      return histogram === null ? { time: times[index] as Time } : { time: times[index] as Time, value: histogram };
    };
    if (!tail) {
      // tiny 价格（如 0.0000123）须按量级放宽 minMove，否则右轴刻度全舍入为 0＝无价格。
      const mainFormat = { ...MAIN_PRICE_FORMAT, minMove: minMoveFor(candles[last].close) };
      candleRef.current.applyOptions({ priceFormat: mainFormat });
      emaRefs.current.forEach((series) => series?.applyOptions({ priceFormat: mainFormat }));
      bollUpRef.current?.applyOptions({ priceFormat: mainFormat });
      bollMidRef.current?.applyOptions({ priceFormat: mainFormat });
      bollLowRef.current?.applyOptions({ priceFormat: mainFormat });
      stLineRef.current?.applyOptions({ priceFormat: mainFormat });
      bandRef.current?.applyOptions({ priceFormat: mainFormat });
    }
    if (tail) {
      // 实时 tick 只更新尾根，避免每 tick 全量 setData 重建全部系列。
      const candle = candles[last];
      candleRef.current.update({ time: candle.time as Time, open: candle.open, high: candle.high, low: candle.low, close: candle.close });
      emaRefs.current.forEach((series, index) => series?.update(linePoint(times[last], emaValues[index][last])));
      bollUpRef.current?.update(linePoint(times[last], indicators.boll[last].upper));
      bollMidRef.current?.update(linePoint(times[last], indicators.boll[last].mid));
      bollLowRef.current?.update(linePoint(times[last], indicators.boll[last].lower));
      stLineRef.current?.update(stLinePoint(last));
      bandRef.current?.update(bandPoint(last));
      macdHistRef.current?.update(macdPoint(last));
      macdDifRef.current?.update(linePoint(times[last], indicators.macd[last].dif));
      macdDeaRef.current?.update(linePoint(times[last], indicators.macd[last].dea));
      stochKRef.current?.update(linePoint(times[last], indicators.stoch[last].k));
      stochDRef.current?.update(linePoint(times[last], indicators.stoch[last].d));
      if (!crosshairActiveRef.current) refreshLegends(last);
      if (chanlunOnRef.current && chanlunViewRef.current) {
        chanlunViewRef.current.setModel(buildChanlun(candles), times);
        const point = { time: times[last] as Time, value: 0 };
        chanlunRef.current?.update(point);
      }
      syncPositionLines(positionRef.current, candle.close);
      if (!chartTickPendingRef.current) {
        chartTickPendingRef.current = true;
        requestAnimationFrame(() => {
          chartTickPendingRef.current = false;
          setChartTick((t) => t + 1);
        });
      }
      return;
    }
    candleRef.current.setData(candles.map((candle): CandlePoint => ({
      time: candle.time as Time, open: candle.open, high: candle.high, low: candle.low, close: candle.close,
    })));
    emaRefs.current.forEach((series, index) => {
      series?.setData(lineData(times, emaValues[index]));
      series?.applyOptions({ color: config.ema.colors[index], visible: config.ema.enabled && !chanlunOnRef.current });
    });
    bollUpRef.current?.setData(lineData(times, indicators.boll.map((point) => point.upper)));
    bollMidRef.current?.setData(lineData(times, indicators.boll.map((point) => point.mid)));
    bollLowRef.current?.setData(lineData(times, indicators.boll.map((point) => point.lower)));
    bollUpRef.current?.applyOptions({ color: config.boll.upColor, visible: config.boll.enabled && !chanlunOnRef.current });
    bollMidRef.current?.applyOptions({ color: config.boll.midColor, visible: config.boll.enabled && !chanlunOnRef.current });
    bollLowRef.current?.applyOptions({ color: config.boll.lowColor, visible: config.boll.enabled && !chanlunOnRef.current });
    stLineConfigRef.current.upColor = config.supertrend.upColor;
    stLineConfigRef.current.downColor = config.supertrend.downColor;
    stLineRef.current?.setData(times.map((_, index) => stLinePoint(index)));
    stLineRef.current?.applyOptions({ visible: config.supertrend.enabled && !chanlunOnRef.current });
    bandConfigRef.current.fillUpColor = config.supertrend.fillUpColor;
    bandConfigRef.current.fillDownColor = config.supertrend.fillDownColor;
    bandConfigRef.current.fillOpacity = config.supertrend.fillOpacity;
    bandRef.current?.setData(times.map((_, index) => bandPoint(index)));
    bandRef.current?.applyOptions({ visible: config.supertrend.enabled && !chanlunOnRef.current });
    if (chanlunViewRef.current) {
      if (chanlunOnRef.current) {
        chanlunViewRef.current.setModel(buildChanlun(candles), times);
        chanlunRef.current?.setData(times.map((time) => ({ time: time as Time, value: 0 })));
      } else {
        // 关闭时清空模型与数据：系列恒可见（visible 翻转会冻结后续 setData 的库行为），内容为空＝视觉隐藏。
        chanlunViewRef.current.setModel(EMPTY_CHANLUN, []);
        chanlunRef.current?.setData([]);
      }
    }
    if (signalViewRef.current) {
      signalViewRef.current.setMarkers(markersRef.current);
      signalSeriesRef.current?.setData(times.map((time) => ({ time: time as Time, value: 0 })));
      signalSeriesRef.current?.applyOptions({ visible: markersRef.current.length > 0 });
    }
    // 信号定位：数据加载后若尚未定位到信号触发位置，自动回填历史并居中。
    revealMarkersRef.current?.();
    macdConfigRef.current.upColor = config.macd.upColor;
    macdConfigRef.current.downColor = config.macd.downColor;
    macdConfigRef.current.zeroColor = t.zero;
    macdHistRef.current?.setData(times.map((_, index) => macdPoint(index)));
    macdDifRef.current?.setData(lineData(times, indicators.macd.map((point) => point.dif)));
    macdDeaRef.current?.setData(lineData(times, indicators.macd.map((point) => point.dea)));
    macdDifRef.current?.applyOptions({ color: config.macd.difColor, visible: config.macd.enabled });
    macdDeaRef.current?.applyOptions({ color: config.macd.deaColor, visible: config.macd.enabled });
    macdHistRef.current?.applyOptions({ visible: config.macd.enabled });
    stochKRef.current?.setData(lineData(times, indicators.stoch.map((point) => point.k)));
    stochDRef.current?.setData(lineData(times, indicators.stoch.map((point) => point.d)));
    stochKRef.current?.applyOptions({ color: config.stoch.kColor, visible: config.stoch.enabled });
    stochDRef.current?.applyOptions({ color: config.stoch.dColor, visible: config.stoch.enabled });
    syncPositionLines(positionRef.current, candles[last].close);
    applyPaneLayout(chart, config);
    setMainPaneHeight(chart.panes()[0]?.getHeight() ?? 0);
    setAxisW(chart.priceScale("right", 0).width());
    requestAnimationFrame(() => { if (chartRef.current === chart) setMainPaneHeight(chart.panes()[0]?.getHeight() ?? 0); });
    // TradingView 式附图图例：名称＋参数固定 pane 左上角，禁用时隐藏。
    const panes = chart.panes();
    const legendSpecs = [
      { pane: panes[1], enabled: config.macd.enabled, text: `MACD(${config.macd.fast},${config.macd.slow},${config.macd.signal})` },
      { pane: panes[2], enabled: config.stoch.enabled, text: `StochRSI(${config.stoch.rsi},${config.stoch.stoch},${config.stoch.k},${config.stoch.d})` },
    ];
    legendSpecs.forEach((spec, index) => {
      // getHTMLElement 返回 tr，不能挂绝对定位子节点；取 pane 画布的 relative 容器。
      const host = spec.pane?.getHTMLElement()?.querySelector("canvas")?.parentElement ?? null;
      if (!host) return;
      let legend = paneLegendRefs.current[index];
      if (!legend || legend.parentElement !== host) {
        legend = document.createElement("div");
        legend.className = "pane-legend";
        host.appendChild(legend);
        paneLegendRefs.current[index] = legend;
      }
      legend.dataset.name = spec.text;
      legend.style.display = spec.enabled ? "" : "none";
    });
    refreshLegends(last);
    if (resetView || (viewModeRef.current === "auto" && !preserveView)) {
      chart.timeScale().setVisibleLogicalRange(autoRange(candles.length));
    }
  }, []);

  // 信号定位：把信号触发位置居中显示。数据不足时先分页回填到触发点（上限 3000 根），
  // 回填途中不重定位，完成后一次居中；同一组 markers 只定位一次，不干扰用户手动平移。
  const markerRevealDoneRef = useRef(-1);
  const markerBackfillRef = useRef(false);
  const revealMarkers = useCallback(() => {
    const chart = chartRef.current;
    const markers = markersRef.current;
    const candles = candlesRef.current;
    if (!chart || !markers.length || !candles.length) return;
    const earliest = Math.min(...markers.map((marker) => marker.time));
    if (markerRevealDoneRef.current === earliest) return;
    const centerOn = () => {
      const candlesNow = candlesRef.current;
      let index = candlesNow.length - 1;
      for (let i = 0; i < candlesNow.length; i += 1) {
        if (candlesNow[i].time >= earliest) { index = i; break; }
      }
      const range = chart.timeScale().getVisibleLogicalRange();
      const count = Math.max(60, Math.round((range ? range.to - range.from : 120) / 2));
      const from = Math.max(0, index - count);
      chart.timeScale().setVisibleLogicalRange({ from, to: Math.min(candlesNow.length - 1, from + count * 2) });
      markerRevealDoneRef.current = earliest;
    };
    if (earliest >= candles[0].time) { centerOn(); return; }
    const symbol = symbolRef.current;
    const interval = intervalRef.current;
    if (!symbol || markerBackfillRef.current) return;
    markerBackfillRef.current = true;
    (async () => {
      try {
        while (candlesRef.current.length < 3000 && candlesRef.current[0].time > earliest) {
          const older = await getKlines(symbol, interval, 300, undefined, candlesRef.current[0].time * 1000);
          const fresh = older.filter((candle) => candle.time < candlesRef.current[0].time);
          if (!fresh.length) break;
          candlesRef.current = [...fresh, ...candlesRef.current];
          putCachedKlines(symbol, interval, candlesRef.current);
          renderData(candlesRef.current, false, false, true);
        }
      } catch { /* 回填失败保留现有数据 */ }
      finally { markerBackfillRef.current = false; }
      centerOn();
    })();
  }, [renderData]);
  const revealMarkersRef = useRef(revealMarkers);
  revealMarkersRef.current = revealMarkers;

  useEffect(() => {
    markersRef.current = markers;
    if (signalViewRef.current) signalViewRef.current.setMarkers(markers);
    const series = signalSeriesRef.current;
    series?.applyOptions({ visible: markers.length > 0 });
    // markers 变化不经过 renderData：用尾根 update 触发一次重绘。
    const candles = candlesRef.current;
    if (series && candles.length) { const point = { time: candles[candles.length - 1].time as Time, value: 0 }; series.update(point); }
    revealMarkersRef.current?.();
  }, [markers]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const t = THEMES[theme];
    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: t.bg },
        textColor: t.text,
        panes: { separatorColor: t.sep, separatorHoverColor: "rgba(155,155,170,0.35)", enableResize: true },
      },
      grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: RIGHT_OFFSET, minBarSpacing: 0.5 },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { visible: false, labelVisible: false }, horzLine: { visible: false, labelVisible: false } },
      localization: { locale: "zh-CN" },
    });
    chartRef.current = chart;
    if (import.meta.env.DEV) (window as unknown as { __chart?: IChartApi }).__chart = chart;
    const labelLayer = document.createElement("div");
    labelLayer.className = "pos-label-layer";
    container.appendChild(labelLayer);
    labelLayerRef.current = labelLayer;
    // 自定义系列绘制时读实时可见范围，避免陈旧 visibleRange 造成左拖堆积／右侧缺柱。
    const liveRange = () => chartRef.current?.timeScale().getVisibleLogicalRange() ?? null;
    bandConfigRef.current.visibleRange = liveRange;
    macdConfigRef.current.visibleRange = liveRange;
    stLineConfigRef.current.visibleRange = liveRange;
    const bandView = createSupertrendBandView(bandConfigRef.current);
    bandRef.current = chart.addCustomSeries(bandView.view, { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: () => visiblePriceScale(bandView.visiblePriceRange()) }, 0);
    candleRef.current = chart.addSeries(CandlestickSeries, {
      upColor: t.up, downColor: t.down, borderVisible: false, wickUpColor: t.up, wickDownColor: t.down, ...NO_CROSSHAIR_MARKER,
      priceFormat: MAIN_PRICE_FORMAT,
    });
    emaRefs.current = [0, 1, 2].map(() => chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT }));
    // 布林带：下轨先加、上轨后加，上轨绘制在最上层；中轨在中间。
    bollLowRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT });
    bollMidRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT });
    bollUpRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT });
    const stLineView = createSupertrendLineView(stLineConfigRef.current);
    stLineRef.current = chart.addCustomSeries(stLineView.view, { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: () => visiblePriceScale(stLineView.visiblePriceRange()) }, 0);
    const chanlunView = createChanlunView({ visibleRange: liveRange });
    chanlunViewRef.current = chanlunView;
    // 缠论系列恒可见：显示与否由模型内容决定（关闭时 renderData 清空模型＝画 0 条）。
    // 不能用 visible 翻转控制——库对 visible:false 创建的系列在首次 applyOptions(true) 后冻结后续 setData 的重绘。
    chanlunRef.current = chart.addCustomSeries(chanlunView.view, { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: () => visiblePriceScale(chanlunView.visiblePriceRange()) }, 0);
    // 诊断钩子：线上定位缠论系列是否被库调度（update/draw 计数）与数据状态；定位后移除。
    if (import.meta.env.PROD) {
      const clDebug = window as unknown as Record<string, unknown>;
      clDebug.__clDebug = {
        view: chanlunView,
        counters: chanlunView.counters,
        on: () => chanlunOnRef.current,
        probe: () => {
          const s = chanlunRef.current;
          if (!s) return { err: "no series" };
          const safe = <T,>(fn: () => T) => { try { return fn(); } catch (e) { return { err: String(e) }; } };
          return {
            len: safe(() => s.data().length),
            vis: safe(() => s.options().visible),
            lastValue: safe(() => s.lastValueData(true)),
            dataAt0: safe(() => s.dataByIndex(0)),
            paneIndex: safe(() => s.getPane().paneIndex()),
            order: safe(() => s.seriesOrder()),
          };
        },
        poke: (kind: string) => {
          const s = chanlunRef.current;
          if (!s) return { err: "no series" };
          try {
            if (kind === "applyOptions") { s.applyOptions({}); return { done: true, kind }; }
            if (kind === "update") { const d = s.data(); const last = d[d.length - 1]; s.update({ time: last.time as Time, value: 0 } as unknown as ChanlunSeriesData); return { done: true, kind, last }; }
            if (kind === "setData") { const d = s.data(); s.setData([...d]); return { done: true, kind, n: d.length }; }
            if (kind === "visible") { s.applyOptions({ visible: false }); s.applyOptions({ visible: true }); return { done: true, kind }; }
            return { err: "unknown kind", kind };
          } catch (e) { return { err: String(e) }; }
        },
      };
    }
    const signalView = createSignalMarkerView({ visibleRange: liveRange });
    signalViewRef.current = signalView;
    signalSeriesRef.current = chart.addCustomSeries(signalView.view, { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: () => visiblePriceScale(signalView.visiblePriceRange()), visible: markersRef.current.length > 0 }, 0);
    macdHistRef.current = chart.addCustomSeries(createMacdHistogramView(macdConfigRef.current), { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER }, 1);
    // 慢线先加、快线后加：DIF 压在 DEA 之上（后加者绘制在上）。
    macdDeaRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER }, 1);
    macdDifRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER }, 1);
    const fixedRange = { autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) };
    // D 先加、K 后加：绿 K 压在紫 D 之上。
    stochDRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...fixedRange, ...NO_CROSSHAIR_MARKER }, 2);
    stochKRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...fixedRange, ...NO_CROSSHAIR_MARKER }, 2);
    const resizeObserver = new ResizeObserver(() => {
      if (!chartRef.current) return;
      applyPaneLayout(chartRef.current, settingsRef.current);
      setMainPaneHeight(chartRef.current.panes()[0]?.getHeight() ?? 0);
      setAxisW(chartRef.current.priceScale("right", 0).width());
      if (viewModeRef.current === "auto" && candlesRef.current.length) {
        chartRef.current.timeScale().setVisibleLogicalRange(autoRange(candlesRef.current.length));
      }
      layoutPosLabels();
      setChartTick((t) => t + 1);
    });
    resizeObserver.observe(container);
    // 自动：左右拖动＋滚轮缩放可用，上下（价格轴／触摸竖向）锁定；手动：全向。
    const applyViewMode = (mode: "auto" | "manual") => {
      chart.applyOptions({
        handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: mode === "manual" },
        handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true, axisDoubleClickReset: true },
      });
    };
    applyViewMode("auto");
    viewModeApplyRef.current = applyViewMode;
    // 手动模式左键拖图面＝全向平移不缩放；右侧价格标尺区域留给轴拖拽缩放。
    let vdrag: { startY: number; from: number; to: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      if ((event.target as HTMLElement).closest(".kline-click-menu")) return;
      setClickMenu(null);
      const rect = container.getBoundingClientRect();
      const axisWidth = chart.priceScale("right", 0).width();
      if (viewModeRef.current !== "manual" || event.button !== 0) return;
      if (event.clientX - rect.left > rect.width - axisWidth) return;
      const scale = chart.priceScale("right", 0);
      const range = scale.getVisibleRange();
      if (!range) return;
      scale.setAutoScale(false);
      vdrag = { startY: event.clientY, from: range.from, to: range.to };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!vdrag) return;
      const height = chart.panes()[0]?.getHeight() ?? 1;
      const perPixel = (vdrag.to - vdrag.from) / Math.max(1, height);
      const shift = (event.clientY - vdrag.startY) * perPixel;
      chart.priceScale("right", 0).setVisibleRange({ from: vdrag.from + shift, to: vdrag.to + shift });
    };
    const onPointerUp = () => {
      // auto 模式拖拽价格条拉伸＝价格轴被用户手动接管（autoScale 关闭）。
      // 松手时若离开自动缩放即降级为 manual，右下角自动按钮同步取消选中。
      if (viewModeRef.current === "auto" && !chart.priceScale("right", 0).options().autoScale) {
        viewModeRef.current = "manual";
        setViewMode("manual");
        viewModeApplyRef.current("manual");
      }
      vdrag = null;
    };
    // 右键自定义菜单（屏蔽浏览器原生"图片另存为/检查"）；左键不触发。
    const onContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      const rect = container.getBoundingClientRect();
      // 复制语义＝鼠标所处横线价格，非最新市价。
      const pRaw = candleRef.current?.coordinateToPrice(event.clientY - rect.top) ?? null;
      setClickMenu({
        x: Math.min(Math.max(8, event.clientX - rect.left), Math.max(8, rect.width - 130)),
        y: Math.min(Math.max(8, event.clientY - rect.top), Math.max(8, rect.height - 76)),
        price: pRaw === null ? null : Number(pRaw),
      });
    };
    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("pointerup", onPointerUp);
    const onRange = (range: { from: number; to: number } | null) => {
      if (range && range.from < 24) void loadOlderRef.current();
      layoutPosLabels();
      setChartTick((t) => t + 1);
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(onRange);
    // 自绘十字线：round 取整＝越过两根中轴线中点即跳下一根（库 ceil 需到中心才跳）。
    const onCrosshairMove = (event: MouseEvent) => {
      const api = chartRef.current;
      const candle = candleRef.current;
      if (!api || !candle) return;
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      // 十字线穿透全部 pane（含 MACD/StochRSI）：竖线全高，横线/价签取鼠标所在 pane 的价格轴。
      if (y < 0 || y > rect.height || x < 0 || x > rect.width) { clearCrosshair(); return; }
      // 鼠标位于右侧价格标尺上时不显示十字线（价格轴区域由库独占呈现价格标签）。
      const axisWidth = api.priceScale("right", 0).width();
      if (x > rect.width - axisWidth) { clearCrosshair(); return; }
      const ts = api.timeScale();
      const logical = ts.coordinateToLogical(x);
      if (logical === null) { clearCrosshair(); return; }
      const barX = ts.logicalToCoordinate(Math.round(logical) as Logical);
      if (barX === null) { clearCrosshair(); return; }
      const gridData = candle.data();
      const idx = Math.round(logical);
      let time = 0;
      if (gridData.length) {
        if (idx >= 0 && idx < gridData.length) time = Number(gridData[idx].time);
        else {
          const lastIdx = gridData.length - 1;
          const lastTime = Number(gridData[lastIdx].time);
          const interval = gridData.length > 1 ? Number(gridData[1].time) - Number(gridData[0].time) : 60;
          time = lastTime + (idx - lastIdx) * interval;
        }
      }
      const panes = api.panes();
      let pane = 0;
      let price: number | null = null;
      for (let i = 0; i < panes.length; i += 1) {
        const paneApi = panes[i];
        if (!paneApi) continue;
        const paneEl = paneApi.getHTMLElement();
        if (!paneEl) continue;
        const paneRect = paneEl.getBoundingClientRect();
        if (event.clientY >= paneRect.top && event.clientY <= paneRect.bottom) {
          pane = i;
          const series = paneApi.getSeries()[0];
          price = series ? series.coordinateToPrice(event.clientY - paneRect.top) : null;
          break;
        }
      }
      if (price === null) { clearCrosshair(); return; }
      crosshairActiveRef.current = true;
      refreshLegends(idx);
      setCrosshair({ x: barX, y, price, pane, time });
    };
    const onCrosshairLeave = () => clearCrosshair();
    // pointermove 不受 pointerdown preventDefault 抑制（兼容 mousemove 会停发），拖拽柄/工具期间十字线仍跟随鼠标。
    window.addEventListener("pointermove", onCrosshairMove);
    document.addEventListener("mouseleave", onCrosshairLeave);
    return () => {
      window.removeEventListener("pointermove", onCrosshairMove);
      document.removeEventListener("mouseleave", onCrosshairLeave);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("pointerup", onPointerUp);
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRange);
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      bandRef.current = null;
      candleRef.current = null;
      emaRefs.current = [null, null, null];
      bollUpRef.current = bollMidRef.current = bollLowRef.current = null;
      stLineRef.current = null;
      chanlunRef.current = null;
      chanlunViewRef.current = null;
      chanlunOnRef.current = false;
      paneLegendRefs.current = [null, null];
      posLineRefs.current = new Map();
      posLabelRefs.current.forEach((el) => el.remove());
      posLabelRefs.current = new Map();
      labelPriceRefs.current = new Map();
      labelLayerRef.current?.remove();
      labelLayerRef.current = null;
      macdHistRef.current = macdDifRef.current = macdDeaRef.current = null;
      stochKRef.current = stochDRef.current = null;
    };
  }, []);

  useEffect(() => {
    themeRef.current = theme;
    const chart = chartRef.current;
    if (!chart) return;
    const t = THEMES[theme];
    chart.applyOptions({
      layout: { background: { type: ColorType.Solid, color: t.bg }, textColor: t.text, panes: { separatorColor: t.sep } },
      grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
    });
    candleRef.current?.applyOptions({ upColor: t.up, downColor: t.down, wickUpColor: t.up, wickDownColor: t.down });
    if (candlesRef.current.length) renderData(candlesRef.current, false);
  }, [theme, renderData]);

  useEffect(() => {
    settingsRef.current = settings;
    if (candlesRef.current.length) renderData(candlesRef.current, false);
  }, [settings, renderData]);

  // 缠论模式：开启隐藏主图 EMA／超级趋势（副图保留），关闭恢复；开启时补算当前数据模型。
  // 缠论系列恒可见，开启/关闭均通过 setData 驱动重绘（模型内容为空＝视觉隐藏），避免 visible 翻转冻结后续 setData。
  useEffect(() => {
    const on = preference.chanlun === true;
    chanlunOnRef.current = on;
    if (!chartRef.current) return;
    emaRefs.current.forEach((series) => series?.applyOptions({ visible: on ? false : settingsRef.current.ema.enabled }));
    bollUpRef.current?.applyOptions({ visible: on ? false : settingsRef.current.boll.enabled });
    bollMidRef.current?.applyOptions({ visible: on ? false : settingsRef.current.boll.enabled });
    bollLowRef.current?.applyOptions({ visible: on ? false : settingsRef.current.boll.enabled });
    stLineRef.current?.applyOptions({ visible: on ? false : settingsRef.current.supertrend.enabled });
    bandRef.current?.applyOptions({ visible: on ? false : settingsRef.current.supertrend.enabled });
    if (on) {
      // 开启时数据窗不足（如从普通 300 根切换）：重新拉取缠论所需根数，触发切币 effect 的 fetchHistory 走 CHANLUN_LIMIT。
      if (candlesRef.current.length < CHANLUN_LIMIT && !candlesLoadingRef.current) {
        candlesLoadingRef.current = true;
        setAttempt((value) => value + 1);
        return;
      }
      if (chanlunViewRef.current && candlesRef.current.length) {
        chanlunViewRef.current.setModel(buildChanlun(candlesRef.current), candlesRef.current.map((candle) => candle.time));
        chanlunRef.current?.setData(candlesRef.current.map((candle) => ({ time: candle.time as Time, value: 0 })));
        chartRef.current.priceScale("right", 0).applyOptions({ autoScale: true });
      }
    } else {
      // 关闭：立即清空缠论结构；数据窗缩回普通 300 根（缠论加载的 1500 根缓存不用于普通模式展示）。
      chanlunViewRef.current?.setModel(EMPTY_CHANLUN, []);
      chanlunRef.current?.setData([]);
      if (candlesRef.current.length > HISTORY_LIMIT && !candlesLoadingRef.current) {
        candlesLoadingRef.current = true;
        setAttempt((value) => value + 1);
        return;
      }
    }
    setChartTick((t) => t + 1);
  }, [preference.chanlun]);

  useEffect(() => {
    if (hydrating || !chartRef.current) return;
    let active = true;
    symbolRef.current = symbol;
    intervalRef.current = selectedInterval;
    hasMoreRef.current = true;
    loadingOlderRef.current = false;
    candlesLoadingRef.current = false;
    loadGenRef.current += 1;
    closedThroughRef.current = 0;
    tickDirRef.current = 1;
    // 切币必须恢复价格轴 autoScale：手动竖向拖动/轴缩放会冻结旧币价格窗，
    // 不恢复则新币蜡烛落在窗外＝"切换后空白"，点自动才出来。
    chartRef.current.panes().forEach((_, index) => chartRef.current?.priceScale("right", index).applyOptions({ autoScale: true }));
    const controller = new AbortController();
    const cached = getCachedKlines(symbol, selectedInterval);
    candlesSymbolRef.current = null;
    // 缠论模式需要更长数据窗：缓存不足 CHANLUN_LIMIT 时不能直接用它渲染（否则走势/中枢缺失），走 fetchHistory。
    const cacheOk = cached && cached.length >= (chanlunOnRef.current ? CHANLUN_LIMIT : HISTORY_LIMIT);
    if (cacheOk) {
      candlesRef.current = cached;
      candlesSymbolRef.current = symbol;
      viewModeRef.current = "auto";
      setViewMode("auto");
      renderData(cached, true);
      setStatus("ready");
    } else {
      setStatus("loading");
    }
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const fetchHistory = (attemptNo: number) => {
      // 后端同步线程队列可能挂起请求：每 attempt 12s 超时，超时/瞬断均退避重试保留蒙层。
      let guardTimer: ReturnType<typeof setTimeout> | undefined;
      const guard = new Promise<never>((_, reject) => { guardTimer = setTimeout(() => reject(new Error("kline-attempt-timeout")), 12000); });
      Promise.race([getKlines(symbol, selectedInterval, chanlunOnRef.current ? CHANLUN_LIMIT : HISTORY_LIMIT, controller.signal), guard]).then((candles) => {
        if (guardTimer) clearTimeout(guardTimer);
        if (!active) return;
        if (!candles.length) {
          // 冷币首请求后端可能先回空表＋historyPending（异步修复）：保留蒙层退避重试，不渲染空、不缓存空。
          if (attemptNo < 6) retryTimer = setTimeout(() => fetchHistory(attemptNo + 1), 1200 * (attemptNo + 1));
          else setStatus("error");
          return;
        }
        putCachedKlines(symbol, selectedInterval, candles);
        candlesRef.current = candles;
        candlesSymbolRef.current = symbol;
        candlesLoadingRef.current = false;
        if (!cached) {
          viewModeRef.current = "auto";
          setViewMode("auto");
        }
        renderData(candles, !cached);
        setStatus("ready");
        // 首屏 autoSize／面板比例稳定后强制重绘一次，消除自定义系列首屏残影。
        requestAnimationFrame(() => { if (active) renderData(candlesRef.current, false); });
      }).catch((error: unknown) => {
        if (guardTimer) clearTimeout(guardTimer);
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (attemptNo < 6) retryTimer = setTimeout(() => fetchHistory(attemptNo + 1), 1200 * (attemptNo + 1));
        else { candlesLoadingRef.current = false; setStatus("error"); }
      });
    };
    fetchHistory(0);
    let tickPending = false;
    const scheduleTail = () => {
      if (tickPending) return;
      tickPending = true;
      window.setTimeout(() => {
        tickPending = false;
        if (active && candlesSymbolRef.current === symbol && candlesRef.current.length) renderData(candlesRef.current, false, true);
      }, 120);
    };
    const unsubscribe = marketRealtime.subscribe({ symbol, interval: selectedInterval, handler: (event) => {
      if (!active || candlesSymbolRef.current !== symbol) return;
      if (event.type === "gap") {
        if (event.symbol === symbol && event.interval === "1m" && Date.now() - gapReloadAtRef.current > 1000) {
          gapReloadAtRef.current = Date.now();
          setAttempt((value) => value + 1);
        }
        return;
      }
      if (event.type === "kline") {
        // 桶宽一律取自 intervalSeconds（对 ChartInterval 全覆盖，无静默回退）。
        const width = intervalSeconds[selectedInterval];
        const incoming = event.candle;
        const bucket = selectedInterval === "1m" ? incoming.time : Math.floor(incoming.time / width) * width;
        const bucketClosed = selectedInterval === "1m"
          ? event.closed
          : sourceClosesBucket(bucket, width, incoming.time, 60, event.closed);
        // 收盘水位：已收盘的桶拒绝迟到的 forming/ticker 改写，否则收盘后实体被拉长＝与交易所原生K线不一致。
        if (bucketClosed) closedThroughRef.current = Math.max(closedThroughRef.current, bucket);
        else if (bucket <= closedThroughRef.current) return;
        if (selectedInterval === "1m") {
          candlesRef.current = mergeCandle(candlesRef.current, incoming);
        } else {
          // 后端仅推 1m 实时 K 线；大周期客户端聚合到对应桶，保证尾根实时且带影线。
          candlesRef.current = mergeBucketKline(candlesRef.current, incoming, bucket, bucketClosed);
        }
        scheduleTail();
      } else if (event.type === "ticker") {
        const width = intervalSeconds[selectedInterval];
        const ts = event.eventTime && event.eventTime > 0 ? event.eventTime : Date.now();
        const bucket = Math.floor(ts / 1000 / width) * width;
        if (bucket <= closedThroughRef.current) return;
        const next = mergeTicker(candlesRef.current, event.price, bucket);
        if (next !== candlesRef.current) {
          candlesRef.current = next;
          scheduleTail();
        }
      }
    } });
    return () => { active = false; controller.abort(); unsubscribe(); if (retryTimer) clearTimeout(retryTimer); };
  }, [hydrating, symbol, selectedInterval, attempt, renderData]);

  // 向左滚到历史边缘时补载更早 K 线（beforeOpenTime 分页），视口保持不跳。
  const loadOlder = useCallback(async () => {
    const chart = chartRef.current;
    const symbol = symbolRef.current;
    if (!chart || !symbol || loadingOlderRef.current || !hasMoreRef.current) return;
    const current = candlesRef.current;
    if (!current.length || current.length >= 3000) { hasMoreRef.current = false; return; }
    const gen = loadGenRef.current;
    loadingOlderRef.current = true;
    try {
      const older = await getKlines(symbol, intervalRef.current, 300, undefined, current[0].time * 1000);
      // 切币/切周期/刷新会推进世代：跨世代补载必须丢弃，否则旧币历史混入新币并污染缓存。
      if (gen !== loadGenRef.current || symbolRef.current !== symbol) return;
      const fresh = older.filter((candle) => candle.time < current[0].time);
      if (older.length < 300) hasMoreRef.current = false;
      if (!fresh.length) return;
      const prev = chart.timeScale().getVisibleLogicalRange();
      const merged = [...fresh, ...candlesRef.current];
      candlesRef.current = merged;
      putCachedKlines(symbol, intervalRef.current, merged);
      renderData(merged, false, false, true);
      if (prev) chart.timeScale().setVisibleLogicalRange({ from: prev.from + fresh.length, to: prev.to + fresh.length });
    } catch { /* 保留现有历史，下次滚动再试 */ }
    finally { loadingOlderRef.current = false; }
  }, [renderData]);
  loadOlderRef.current = loadOlder;

  function resetView() {
    viewModeRef.current = "auto";
    setViewMode("auto");
    const chart = chartRef.current;
    const length = candlesRef.current.length;
    if (!chart || !length) return;
    // 手动期的价格轴缩放一并复位：恢复各 pane 自动价格域。
    chart.panes().forEach((_, index) => chart.priceScale("right", index).applyOptions({ autoScale: true }));
    chart.timeScale().setVisibleLogicalRange(autoRange(length));
  }

  async function copyCurrentPrice() {
    const price = clickMenu?.price ?? candlesRef.current[candlesRef.current.length - 1]?.close;
    if (price === undefined || price === null) return;
    const text = priceScaleFormatter(price);
    setCopiedPrice(text);
    let ok = false;
    if (navigator.clipboard) {
      try { await navigator.clipboard.writeText(text); ok = true; } catch { /* fall through to legacy copy */ }
    }
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand("copy");
      ta.remove();
    }
  }

  async function refreshChart() {
    if (refreshing) return;
    setRefreshing(true);
    loadGenRef.current += 1;
    closedThroughRef.current = 0;
    try {
      const candles = await getKlines(symbol, selectedInterval, chanlunOnRef.current ? CHANLUN_LIMIT : HISTORY_LIMIT);
      if (!candles.length) { candlesLoadingRef.current = false; setStatus("error"); return; }
      putCachedKlines(symbol, selectedInterval, candles);
      candlesRef.current = candles;
      candlesSymbolRef.current = symbol;
      candlesLoadingRef.current = false;
      renderData(candles, true);
      // 刷新＝完整重置：模式回自动、价格轴 autoScale、视口回自动留白。
      resetView();
      setStatus("ready");
    } catch {
      candlesLoadingRef.current = false;
      setStatus("error");
    } finally {
      setRefreshing(false);
    }
  }

  const setIndicators = (next: IndicatorSettings) => setPreference({ ...preference, indicators: next });
  const toggleIndicator = (patch: Partial<IndicatorSettings>) => setIndicators({ ...settings, ...patch });

  return (
    <>
      <div className="chart-toolbar">
        <div className="toolbar-left">
          {intervalOverride ? (
            <span className="timeframe timeframe-static">{intervalOverride === "1d" ? "1D" : intervalOverride.toUpperCase()}</span>
          ) : (
            INTERVALS.map((interval) => (
              <button key={interval} type="button" className={`timeframe ${selectedInterval === interval ? "active" : ""}`} onClick={() => setPreference({ ...preference, interval })}>
                {interval === "1d" ? "1D" : interval.toUpperCase()}
              </button>
            ))
          )}
          <span className="divider" aria-hidden="true" />
          <div className="chart-tool-group" role="group" aria-label="划线工具">
            <button type="button" className={`position-tool-trigger long ${activePositionTool === "long" ? "is-active" : ""}`} aria-label="多头测量" title="多头测量" aria-pressed={activePositionTool === "long"} disabled={status !== "ready"} onClick={() => { setActiveLineTool(null); setActivePositionTool((current) => current === "long" ? null : "long"); }}><TrendingUp size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className={`position-tool-trigger short ${activePositionTool === "short" ? "is-active" : ""}`} aria-label="空头测量" title="空头测量" aria-pressed={activePositionTool === "short"} disabled={status !== "ready"} onClick={() => { setActiveLineTool(null); setActivePositionTool((current) => current === "short" ? null : "short"); }}><TrendingDown size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className={`position-tool-trigger guide-line ${activeLineTool === "horizontal" ? "is-active" : ""}`} aria-label="横线工具" title="横线工具" aria-pressed={activeLineTool === "horizontal"} disabled={status !== "ready"} onClick={() => { setActivePositionTool(null); setActiveLineTool((current) => current === "horizontal" ? null : "horizontal"); }}><Minus size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className={`position-tool-trigger guide-line ${activeLineTool === "vertical" ? "is-active" : ""}`} aria-label="竖线工具" title="竖线工具" aria-pressed={activeLineTool === "vertical"} disabled={status !== "ready"} onClick={() => { setActivePositionTool(null); setActiveLineTool((current) => current === "vertical" ? null : "vertical"); }}><MoveVertical size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className="chart-tool-clear" aria-label="一键清除所有划线工具" title="一键清除所有划线工具" disabled={status !== "ready"} onClick={() => setClearConfirmOpen(true)}><svg width="16" height="16" viewBox="0 0 1024 1024" aria-hidden="true"><path d="M448 448H224a32 32 0 0 0-32 32v64a32 32 0 0 0 32 32h576a32 32 0 0 0 32-32v-64a32 32 0 0 0-32-32h-224V160a32 32 0 0 0-32-32h-64a32 32 0 0 0-32 32v288z m-64-64V128a64 64 0 0 1 64-64h128a64 64 0 0 1 64 64v256h192a64 64 0 0 1 64 64v128a64 64 0 0 1-64 64v256a64 64 0 0 1-64 64H256a64 64 0 0 1-64-64v-256a64 64 0 0 1-64-64v-128a64 64 0 0 1 64-64h192z m384 256H256v224a32 32 0 0 0 32 32h448a32 32 0 0 0 32-32v-224z m-96 64a32 32 0 0 1 32 32v160h-64v-160a32 32 0 0 1 32-32z m-128 64a32 32 0 0 1 32 32v96h-64v-96a32 32 0 0 1 32-32z m-128 64a32 32 0 0 1 32 32v32h-64v-32a32 32 0 0 1 32-32z" fill="currentColor" /></svg></button>
          </div>
        </div>
        <div className="toolbar-right">
          {tradeToggle}
          <button type="button" className={`chanlun-master ${chanlunOn ? "active" : ""}`} aria-label="缠论" title="缠论：笔/线段/走势/大走势、中枢、买卖点与背驰（开启后隐藏主图 EMA、布林带与超级趋势）" aria-pressed={chanlunOn} onClick={() => setPreference({ ...preference, chanlun: !chanlunOn })}>缠论</button>
          <span className="toolbar-sep" aria-hidden="true" />
          <button type="button" className={`indicator-toggle ${settings.supertrend.enabled ? "active" : ""}`} aria-label="超级趋势" title="超级趋势开关" aria-pressed={settings.supertrend.enabled} onClick={() => toggleIndicator({ supertrend: { ...settings.supertrend, enabled: !settings.supertrend.enabled } })}>ST</button>
          <button type="button" className={`indicator-toggle ${settings.ema.enabled ? "active" : ""}`} aria-label="EMA 均线" title="EMA 均线开关" aria-pressed={settings.ema.enabled} onClick={() => toggleIndicator({ ema: { ...settings.ema, enabled: !settings.ema.enabled } })}>EMA</button>
          <button type="button" className={`indicator-toggle ${settings.boll.enabled ? "active" : ""}`} aria-label="布林带" title="布林带开关" aria-pressed={settings.boll.enabled} onClick={() => toggleIndicator({ boll: { ...settings.boll, enabled: !settings.boll.enabled } })}>BOLL</button>
          <button type="button" className={`indicator-toggle ${settings.macd.enabled ? "active" : ""}`} aria-label="MACD" title="MACD 开关" aria-pressed={settings.macd.enabled} onClick={() => toggleIndicator({ macd: { ...settings.macd, enabled: !settings.macd.enabled } })}>MACD</button>
          <button type="button" className={`indicator-toggle ${settings.stoch.enabled ? "active" : ""}`} aria-label="StochRSI" title="StochRSI 开关" aria-pressed={settings.stoch.enabled} onClick={() => toggleIndicator({ stoch: { ...settings.stoch, enabled: !settings.stoch.enabled } })}>RSI</button>
          <button type="button" className="indicator-master" aria-label="指标设置" title="指标设置" aria-expanded={showSettings} onClick={() => setShowSettings(true)}>
            <SlidersHorizontal size={13} /> 指标
          </button>
          {insightToggle}
        </div>
        {clearConfirmOpen && <div className="chart-clear-confirm" role="dialog" aria-label="确认清除所有划线工具">
          <span>清除全部横线、竖线与测量工具？</span>
          <button type="button" className="is-danger" onClick={() => { setClearToolsTick((tick) => tick + 1); setClearConfirmOpen(false); }}>确认</button>
          <button type="button" onClick={() => setClearConfirmOpen(false)}>取消</button>
        </div>}
      </div>
      {tradeDrawer}
      <div className="kline-stage" data-chart-theme={theme} style={{ "--position-tool-main-height": mainPaneHeight > 0 ? `${mainPaneHeight}px` : "100%" } as CSSProperties}>
        {status === "loading" && <div className="kline-loading" role="status" aria-label="K 线加载中"><span className="kline-bars" aria-hidden="true"><i /><i /><i /><i /></span></div>}
        {status === "error" && <div className="chart-widget-notice chart-widget-error"><p role="status">K 线加载失败</p><button className="chart-restore" type="button" onClick={() => setAttempt((previous) => previous + 1)}>重试</button></div>}
        <div ref={containerRef} className="kline-container">
          {clickMenu && <div className="kline-click-menu" style={{ left: clickMenu.x, top: clickMenu.y }}>
            <button type="button" onClick={() => { setClickMenu(null); void refreshChart(); }}>刷新</button>
            <button type="button" onClick={() => { if (clickMenu.price !== null) onStopPrice?.(clickMenu.price); setClickMenu(null); }}>设为止损价</button>
            <button type="button" onClick={() => { void copyCurrentPrice(); setClickMenu(null); }}>复制当前价格</button>
          </div>}
        </div>
        <button type="button" className={`view-mode ${viewMode === "auto" ? "active" : ""}`} aria-pressed={viewMode === "auto"} title={viewMode === "auto" ? "自动缩放已开启，点击切为手动" : "当前手动缩放，点击切为自动"} style={axisW > 6 ? { width: axisW - 6 } : undefined} onClick={() => { if (viewMode === "auto") { viewModeRef.current = "manual"; setViewMode("manual"); viewModeApplyRef.current("manual"); } else { viewModeApplyRef.current("auto"); resetView(); } }}><Maximize2 size={12} aria-hidden="true" />自动</button>
        {status === "ready" && <PositionToolOverlay currentPrice={candlesRef.current[candlesRef.current.length - 1]?.close ?? 0} readOnly={false} activeTool={activePositionTool} onActiveToolChange={setActivePositionTool} activeLineTool={activeLineTool} onActiveLineToolChange={setActiveLineTool} api={chartRef.current} clearSignal={clearToolsTick} />}
        {crosshair && (() => {
          const base = candlesRef.current[candlesRef.current.length - 1]?.close ?? crosshair.price;
          const pct = base > 0 ? (crosshair.price - base) / base * 100 : 0;
          const up = pct >= 0;
          return <>
            <div className="kline-crosshair-v" style={{ left: crosshair.x }} />
            <div className="kline-crosshair-time" style={{ left: Math.min(Math.max(crosshair.x, 78), (containerRef.current?.clientWidth ?? 0) - 78) }}>{formatCrosshairTime(crosshair.time)}</div>
            <div className="kline-crosshair-h" style={{ top: crosshair.y }} />
            <div className="kline-crosshair-tag" style={{ top: crosshair.y }}>
              <span>{crosshair.pane === 0 ? priceScaleFormatter(crosshair.price) : crosshair.pane === 1 ? crosshair.price.toFixed(4) : crosshair.price.toFixed(2)}</span>
              {crosshair.pane === 0 && <span className={up ? "up" : "down"}>{up ? "+" : "-"}{Math.abs(pct).toFixed(2)}%</span>}
            </div>
          </>;
        })()}
      </div>
      {showSettings && <IndicatorSettingsPanel settings={settings} onChange={(next) => setPreference({ ...preference, indicators: next })} onClose={() => setShowSettings(false)} />}
    </>
  );
}
