import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftRight, Camera, Check, Eye, FileSpreadsheet, Info, Minus, MoveVertical, SlidersHorizontal, TrendingDown, TrendingUp, X } from "lucide-react";
import {
  createChart, ColorType, CrosshairMode,
  CandlestickSeries, LineSeries,
  type IChartApi, type ISeriesApi, type ISeriesPrimitive, type Logical, type Time as ChartTime,
  type AutoscaleInfoProvider, type CandlestickData, type LineData, type WhitespaceData,
} from "lightweight-charts";
import { useAccount, usePreference } from "./AccountProvider";
import { listenChartPointer } from "./lib/chartPointer";
import type { Candle } from "./lib/binance";
import { useMarketData } from "./MarketData";
import { isLongSide, type OrderRow, type PositionRow } from "./lib/tradeApi";
import { useTradeApi } from "./TradeModeContext";
import { frequencyText, usePriceAlerts, type PriceAlert, type PriceAlertMarket } from "./PriceAlerts";
import { chartPnlLabel, projectedPositionPnl } from "./lib/positionPnl";
import { ENTRY_SIZE, entryCandle, entryTop, positionEntries, type EntryObstacle, type PositionEntry } from "./lib/positionEntryMarkers";
import { findOverlayCandleIndex, historyOverlayVisibleRange, type HistoryTradeOverlay } from "./lib/tradeHistoryOverlay";
import { setCopiedPrice } from "./lib/priceClipboard";
import { priceScaleFormatter, minMoveFor } from "./lib/priceFormat";
import { formatCandleCountdown, intervalSeconds, isChartInterval, type ChartInterval } from "./lib/analysisIndicators";
import { buildChartIndicators, type ChartIndicatorSeries } from "./lib/chartIndicators";
import { mergeCandle, mergeTicker, mergeBucketKline, sourceClosesBucket } from "./lib/candleMerge";
import { getCachedKlines, getPersistedKlines, isCacheFreshForInstantPaint, putCachedKlines } from "./lib/klineCache";
import { BRAND_GREEN, DEFAULT_INDICATORS, SUPERTREND_PROFILES, mergeIndicatorSettings, selectedSupertrend, supertrendKey, type IndicatorSettings, type SupertrendFactor } from "./lib/indicatorSettings";
import { paneLegendTextColor } from "./lib/colorFormat";
import { copyChartScreenshotToClipboard, type ChartScreenshotSummary } from "./lib/chartScreenshot";
import { DEFAULT_AI_GEM_URL, normalizeGeminiGemUrl, readAiGemUrl, writeAiGemUrl } from "./lib/aiAnalyze";
import { copyTextToClipboard, formatKlineAiDataPack } from "./lib/klineDataExport";
import { createSupertrendBandView, type BandPoint, type BandFillConfig } from "./lib/supertrendBand";
import { createSupertrendLineView, type SupertrendLinePoint, type SupertrendLineConfig } from "./lib/supertrendLine";
import { attachPaneSeparatorResize, syncIndicatorPanes, type IndicatorPanes } from "./lib/indicatorPanes";
import type { MacdBarPoint, MacdHistogramConfig } from "./lib/macdHistogram";
import { createSignalMarkerView, signalMarkerPoint, type SignalHover, type SignalMarker, type SignalMarkerPoint } from "./lib/signalMarkerView";
import { fetchSignalWindow, signalCandleIndex, signalCandleTime, signalFocusRange } from "./lib/signalFocus";
import StochOverview from "./StochOverview";
import SignalTooltip from "./SignalTooltip";
import { ChartSignalLegend, type MainChartSignalControls } from "./ChartSignals";
import { chartSupportsRule, signalRule } from "./lib/signals";
import IndicatorSettingsPanel from "./IndicatorSettingsPanel";
import { DEFAULT_FAVORITE_INTERVALS, isFixedChartInterval } from "./lib/intervalPreferences";
import { PaneInfoPopover, type InfoPaneKey } from "./IndicatorInfoPopover";
import PositionToolOverlay, { type ChartLineOrientation } from "./PositionToolOverlay";
import type { PositionDirection } from "./lib/positionTools";
import "./kline-chart.css";

const HISTORY_LIMIT = 600;
const OLDER_PAGE_LIMIT = 500;
const PRELOAD_BARS_THRESHOLD = 200;
const RIGHT_OFFSET = 5;
const NO_SIGNAL_MARKERS: SignalMarker[] = [];
const PANE_LABELS = { macd: "MACD", stoch: "StochRSI", kdj: "KDJ" } as const;
type PaneControlHost = { key: keyof IndicatorPanes; element: HTMLElement };

interface ChartPreference { interval: ChartInterval; indicators?: unknown }
const defaultChartPreference: ChartPreference = { interval: "15m", indicators: DEFAULT_INDICATORS };
function validChartPreference(value: unknown): value is ChartPreference {
  return !!value && typeof value === "object" && isChartInterval((value as ChartPreference).interval);
}

const THEMES = {
  dark: { bg: "#212731", text: "#F0F0F4", grid: "rgba(240, 244, 250, 0.045)", zero: "#333B47", sep: "#5C6675", up: BRAND_GREEN, down: "#F63C55" },
  light: { bg: "#FFFFFF", text: "#181A20", grid: "rgba(24, 26, 32, 0.045)", zero: "#EAECEF", sep: "#B8BFC9", up: BRAND_GREEN, down: "#F6465D" },
};

// 与 lightweight-charts generateContrastColors 同规则：NTSC 灰度 >160 用黑字，否则白字。
const tradeAxisTextColor = (background: string): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(background);
  if (!m) return "#ffffff";
  const r = parseInt(m[1].slice(0, 2), 16);
  const g = parseInt(m[1].slice(2, 4), 16);
  const b = parseInt(m[1].slice(4, 6), 16);
  return 0.199 * r + 0.687 * g + 0.114 * b > 160 ? "#000000" : "#ffffff";
};

const manualTpPriceStep = (price: number): number => {
  const text = priceScaleFormatter(price);
  const decimals = text.includes(".") ? text.split(".")[1].length : 0;
  return 10 ** -Math.max(decimals, 0);
};

// 十字线只在各序列上保留竖横参考线，不显示小圆点标记。
const NO_CROSSHAIR_MARKER = { crosshairMarkerVisible: false } as const;

type Time = ChartTime;
type LinePoint = LineData<Time> | WhitespaceData<Time>;
type CandlePoint = CandlestickData<Time> | WhitespaceData<Time>;
type BandDataPoint = BandPoint | WhitespaceData<Time>;
type MacdDataPoint = MacdBarPoint | WhitespaceData<Time>;
type StLineDataPoint = SupertrendLinePoint | WhitespaceData<Time>;
// 信号系列需带 value 才被库纳入渲染；另带 candleTime，避免保留字段 time 被 originalData 剥离。
type MarkerSeriesData = SignalMarkerPoint | WhitespaceData<Time>;

// 右轴价格标尺分档：<1 四位、1–99 三位、100–9999 两位、≥10000 一位。
// 右轴价格分档与 minMove 见 lib/priceFormat（tiny 价格需足小数位，否则刻度抹平）。
// 主图右轴为共享 scale，须所有主图系列统一 priceFormat，否则被默认 precision 覆盖。
const MAIN_PRICE_FORMAT = { type: "custom", formatter: priceScaleFormatter, minMove: 0.0001 } as const;
// 自定义系列默认按全量数据 autoscale 会把屏外极值算进价格域（跨周期出现大片空白）；
// 仅按可见范围参与主图价格域。
function visiblePriceScale(range: { min: number; max: number } | null) {
  return range ? { priceRange: { minValue: range.min, maxValue: range.max } } : null;
}

function pendingLimitLevels(items: OrderRow[], symbol: string) {
  return items.flatMap((order) => {
    if (order.order_kind !== "limit" || order.symbol !== symbol || String(order.status) !== "0") return [];
    const entry = Number(order.limit_price);
    const stop = Number(order.stop_loss_price);
    const amount = Number(order.position_amount);
    const risk = Number(order.stop_loss_amount);
    const valid = (value: number) => Number.isFinite(value) && value > 0;
    const fmt = (value: number) => String(Number(value.toFixed(2)));
    return [
      { key: `limit-entry:${order.id}`, price: entry, color: "#3179F5", text: `限价委托：${valid(amount) ? fmt(amount) + " U" : "—"}` },
      { key: `limit-stop:${order.id}`, price: stop, color: "#F63C55", text: `止损：${valid(risk) ? "-" + fmt(risk) : "—"}` },
    ].filter(({ price }) => valid(price));
  });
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

const crosshairWeekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const formatCrosshairTime = (seconds: number) => {
  const d = new Date(seconds * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${crosshairWeekdays[d.getDay()]} ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function KlineChart({ symbol, symbolQuote, toolbarNote, showStochOverview = false, overviewTarget, insightToggle: _insightToggle, tradeToggle, tradeDrawer, showTradeLevels = true, tradeContextVisible = true, tradeRevision = 0, theme = "dark", onStopPrice, onEditManualTakeProfit, markPrice, markers = NO_SIGNAL_MARKERS, signalControls, signalAlerts, replayControls, signalInterval, focusTime, focusKey, onSignalFocused, historyOverlay = null, onClearHistoryOverlay, replayCandles, replayKey, replayLoading = false, replayError = null, onReplayRetry, replayPosition = null, externalPositions, externalPendingLimits, onIntervalChange, alertMarket }: {
  symbol: string;
  symbolQuote?: ReactNode;
  toolbarNote?: ReactNode;
  insightToggle?: ReactNode;
  tradeToggle?: ReactNode;
  tradeDrawer?: ReactNode;
  showTradeLevels?: boolean;
  tradeContextVisible?: boolean;
  tradeRevision?: number;
  theme?: "dark" | "light";
  showStochOverview?: boolean;
  overviewTarget?: HTMLElement | null;
  onStopPrice?: (price: number) => void;
  onEditManualTakeProfit?: (row: PositionRow, price: number) => void;
  markPrice?: number;
  markers?: SignalMarker[];
  signalControls?: MainChartSignalControls;
  signalAlerts?: ReactNode;
  replayControls?: ReactNode;
  /** 信号触发秒时间戳（开盘／收盘均可），按当前周期精确定位。 */
  focusTime?: number;
  /** 同一条信号再次点击时更新此值，重新定位。 */
  focusKey?: string | number;
  /** 仅在目标 K 线已定位后消费提醒，加载失败或切换目标时保留。 */
  onSignalFocused?: () => void;
  /** 一次性历史成交复盘标记（刷新页面即清除，不落库）。 */
  historyOverlay?: HistoryTradeOverlay | null;
  onClearHistoryOverlay?: () => void;
  /** 验证图以信号来源周期打开，切换周期只影响本次查看。 */
  signalInterval?: ChartInterval;
  /** 练习模式回放 K 线序列；传入后跳过实时拉取与 WS，由外部推进显示。 */
  replayCandles?: readonly Candle[];
  replayKey?: string;
  replayLoading?: boolean;
  replayError?: string | null;
  onReplayRetry?: () => void;
  replayPosition?: PositionRow | null;
  /** Optional external positions/pending-limits (e.g. Bitget Gold CFD) bypassing Binance tradeApi polling. */
  externalPositions?: PositionRow[];
  externalPendingLimits?: OrderRow[];
  onIntervalChange?: (interval: ChartInterval) => void;
  alertMarket?: PriceAlertMarket;
}) {
  const isReplay = replayCandles !== undefined || replayLoading || Boolean(replayError);
  const isReplayRef = useRef(isReplay);
  isReplayRef.current = isReplay;
  const { hydrating, user } = useAccount();
  const tradeApi = useTradeApi();
  const {
    alerts: allPriceAlerts,
    draft: priceAlertDraft,
    openCreateModal: openPriceAlertCreate,
    openEditModal: openPriceAlertEdit,
    updateDraftPrice,
    updateAlertPrice,
  } = usePriceAlerts();
  const resolvedAlertMarket: PriceAlertMarket = alertMarket ?? "binance_crypto";
  const symbolPriceAlerts = useMemo(() => {
    const matchesCurrent = (m: PriceAlertMarket, s: string) =>
      m === resolvedAlertMarket && (resolvedAlertMarket === "bitget_gold" ? s.toUpperCase().startsWith("XAU") : s === symbol);
    const saved = allPriceAlerts
      .filter((item) => matchesCurrent(item.market, item.symbol))
      .map((item) =>
        priceAlertDraft?.mode === "edit" && priceAlertDraft.alertId === item.id
          ? { ...item, price: priceAlertDraft.price, frequency: priceAlertDraft.frequency, note: priceAlertDraft.note, active: true, _isDraft: true }
          : { ...item, _isDraft: false },
      );
    if (priceAlertDraft?.mode === "create" && matchesCurrent(priceAlertDraft.market, priceAlertDraft.symbol)) {
      saved.unshift({
        id: "__draft__",
        symbol: priceAlertDraft.symbol,
        market: priceAlertDraft.market,
        price: priceAlertDraft.price,
        frequency: priceAlertDraft.frequency,
        note: priceAlertDraft.note,
        direction: priceAlertDraft.price >= priceAlertDraft.currentPrice ? "above" : "below",
        active: true,
        triggeredCount: 0,
        createdAt: 0,
        _isDraft: true,
      });
    }
    return saved;
  }, [allPriceAlerts, priceAlertDraft, resolvedAlertMarket, symbol]);
  const symbolPriceAlertsRef = useRef(symbolPriceAlerts);
  symbolPriceAlertsRef.current = symbolPriceAlerts;
  const alertLayerRef = useRef<HTMLDivElement | null>(null);

  const beginAlertTagDrag = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, alert: PriceAlert & { _isDraft?: boolean }) => {
      if (!event.isPrimary || event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      const chart = chartRef.current;
      const series = candleRef.current;
      const container = containerRef.current;
      const alertLayer = alertLayerRef.current;
      if (!chart || !series || !container || !alertLayer) return;

      const row = alertLayer.querySelector<HTMLElement>(`[data-price-alert-id="${alert.id}"]`);
      const lineEl = row?.querySelector<HTMLElement>(".chart-alert-line");
      const tagEl = row?.querySelector<HTMLElement>(".chart-alert-tag");
      const axisEl = row?.querySelector<HTMLElement>(".chart-alert-axis-tag");
      const startY = event.clientY;
      let moved = false;
      let latestPrice = alert.price;
      const isEditingDraft =
        alert._isDraft ||
        (priceAlertDraft?.mode === "edit" && priceAlertDraft.alertId === alert.id);

      const handleMove = (moveEv: PointerEvent) => {
        if (Math.abs(moveEv.clientY - startY) >= 4) moved = true;
        if (!moved) return;
        const rect = container.getBoundingClientRect();
        const paneHeight = chart.panes()[0]?.getHeight() ?? rect.height;
        const localY = Math.max(4, Math.min(paneHeight - 4, moveEv.clientY - rect.top));
        const rawPrice = series.coordinateToPrice(localY);
        if (rawPrice === null || !Number.isFinite(rawPrice) || rawPrice <= 0) return;
        const formatted = Number(priceScaleFormatter(rawPrice).replace(/,/g, ""));
        latestPrice = Number.isFinite(formatted) && formatted > 0 ? formatted : rawPrice;
        if (lineEl) lineEl.style.top = `${localY}px`;
        if (tagEl) {
          tagEl.style.top = `${localY}px`;
          tagEl.classList.add("is-dragging");
        }
        if (axisEl) {
          axisEl.style.top = `${localY}px`;
          axisEl.textContent = priceScaleFormatter(latestPrice);
        }
        if (isEditingDraft) {
          updateDraftPrice(latestPrice);
        }
      };

      const handleUp = (upEv: PointerEvent) => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        window.removeEventListener("pointercancel", handleUp);
        tagEl?.classList.remove("is-dragging");
        const cur = markPriceRef.current ?? candlesRef.current[candlesRef.current.length - 1]?.close ?? 0;
        if (moved) {
          if (isEditingDraft) {
            updateDraftPrice(latestPrice);
          } else if (alert.id !== "__draft__") {
            updateAlertPrice(alert.id, latestPrice, cur);
          }
        } else if (alert.id !== "__draft__") {
          openPriceAlertEdit(alert, cur, { x: upEv.clientX, y: upEv.clientY });
        }
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
      window.addEventListener("pointercancel", handleUp);
    },
    [openPriceAlertEdit, priceAlertDraft, updateAlertPrice, updateDraftPrice],
  );
  const { getKlines, marketRealtime, chartKey } = useMarketData();
  const cacheSymbol = chartKey === "chart" ? symbol : `${chartKey}:${symbol}`;
  const [preference, setPreference] = usePreference(chartKey, defaultChartPreference, validChartPreference);
  const [inspectionInterval, setInspectionInterval] = useState<ChartInterval | null>(null);
  const normalizedPreferenceInterval: ChartInterval = isFixedChartInterval(preference.interval) ? preference.interval : "15m";
  const selectedInterval = signalInterval ? inspectionInterval ?? signalInterval : normalizedPreferenceInterval;
  function selectInterval(interval: ChartInterval) {
    if (signalInterval) setInspectionInterval(interval);
    else setPreference({ ...preference, interval });
    onIntervalChange?.(interval);
  }
  const settings = useMemo(() => mergeIndicatorSettings(preference.indicators), [preference.indicators]);
  const activeTrend = selectedSupertrend(settings);
  const displayedTrend = useMemo(() => ({
    ...settings[supertrendKey(activeTrend ?? 6)], enabled: activeTrend !== null,
  }), [settings, activeTrend]);
  const [showSettings, setShowSettings] = useState(false);
  const favoriteIntervals = DEFAULT_FAVORITE_INTERVALS;
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const bandRef = useRef<ISeriesApi<"Custom", Time, BandPoint | WhitespaceData<Time>> | null>(null);
  const bandConfigRef = useRef<BandFillConfig>({ fillUpColor: BRAND_GREEN, fillDownColor: "#F63C55", fillOpacity: 0.16 });
  const candleRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const emaRefs = useRef<Array<ISeriesApi<"Line"> | null>>([null, null, null]);
  const bollUpRef = useRef<ISeriesApi<"Line"> | null>(null);
  const bollMidRef = useRef<ISeriesApi<"Line"> | null>(null);
  const bollLowRef = useRef<ISeriesApi<"Line"> | null>(null);
  const stLineRef = useRef<ISeriesApi<"Custom", Time, StLineDataPoint> | null>(null);
  const stLineConfigRef = useRef<SupertrendLineConfig>({ upColor: BRAND_GREEN, downColor: "#F63C55", lineWidth: 1.3 });
  const indicatorPanesRef = useRef<IndicatorPanes>({});
  const macdConfigRef = useRef<MacdHistogramConfig>({ upColor: BRAND_GREEN, downColor: "#F63C55", zeroColor: "#333B47" });
  const [signalHover, setSignalHover] = useState<SignalHover | null>(null);
  const signalViewRef = useRef<ReturnType<typeof createSignalMarkerView> | null>(null);
  const signalSeriesRef = useRef<ISeriesApi<"Custom", Time, MarkerSeriesData> | null>(null);
  const layers = signalControls?.layers;
  const collect = signalControls?.collect;
  const alignedMarkers = useMemo(() => markers
    .filter((marker) => chartSupportsRule(marker.details?.signalType, selectedInterval, signalInterval)
      && Number.isFinite(marker.time) && Number.isFinite(marker.price))
    .map((marker) => ({
      ...marker,
      time: signalCandleTime(marker.time, intervalSeconds[selectedInterval]),
      useDisplayWick: signalInterval !== undefined && signalInterval !== selectedInterval,
    })), [markers, selectedInterval, signalInterval]);
  const markersRef = useRef(alignedMarkers);
  const [statsSignalType, setStatsSignalType] = useState<string | null>(null);
  const [localFocus, setLocalFocus] = useState<{ time: number; key: number } | null>(null);
  const externalFocusSigRef = useRef<string>("");
  const externalFocusSig = `${symbol}:${selectedInterval}:${focusTime ?? ""}:${focusKey ?? ""}`;
  useEffect(() => {
    if (externalFocusSigRef.current && externalFocusSigRef.current !== externalFocusSig) {
      setLocalFocus(null);
    }
    externalFocusSigRef.current = externalFocusSig;
  }, [externalFocusSig]);
  useEffect(() => {
    if (statsSignalType && !chartSupportsRule(statsSignalType, selectedInterval)) {
      setStatsSignalType(null);
    }
  }, [statsSignalType, selectedInterval]);
  const statsItems = useMemo(() => {
    if (!statsSignalType) return [];
    return alignedMarkers
      .filter((marker) => marker.details?.signalType === statsSignalType)
      .sort((a, b) => b.time - a.time);
  }, [alignedMarkers, statsSignalType]);
  // Automatic layers never request a pan. Only explicit navigation and the verification preview can focus.
  const effectiveFocusTime = localFocus ? localFocus.time : focusTime;
  const effectiveFocusKey = localFocus ? `stats:${localFocus.key}` : (focusKey ?? "");
  const targetTime = Number.isFinite(effectiveFocusTime) ? effectiveFocusTime! : !layers && alignedMarkers.length ? Math.max(...alignedMarkers.map((marker) => marker.time)) : null;
  const focusIdentity = targetTime === null ? null : `${symbol}:${selectedInterval}:${targetTime}:${effectiveFocusKey}`;
  const focusRequest = { identity: focusIdentity, symbol, interval: selectedInterval, time: targetTime, onSignalFocused };
  const focusRequestRef = useRef(focusRequest);
  focusRequestRef.current = focusRequest;
  const focusControllerRef = useRef<AbortController | null>(null);
  const historicalWindowRef = useRef(false);
  const [signalFocusStatus, setSignalFocusStatus] = useState<"idle" | "loading" | "missing" | "error">("idle");
  const candlesLoadingRef = useRef(false);
  const candlesRef = useRef<Candle[]>([]);
  const paneLegendRefs = useRef<Array<HTMLDivElement | null>>([null, null, null]);
  const [paneControls, setPaneControls] = useState<PaneControlHost[]>([]);
  const [paneInfo, setPaneInfo] = useState<{ key: InfoPaneKey; rect: DOMRect } | null>(null);
  const paneInfoTimerRef = useRef<number | null>(null);
  const cancelClosePaneInfo = useCallback(() => {
    if (paneInfoTimerRef.current !== null) {
      window.clearTimeout(paneInfoTimerRef.current);
      paneInfoTimerRef.current = null;
    }
  }, []);
  const openPaneInfo = useCallback((key: InfoPaneKey, target: HTMLElement) => {
    cancelClosePaneInfo();
    setPaneInfo({ key, rect: target.getBoundingClientRect() });
  }, [cancelClosePaneInfo]);
  const scheduleClosePaneInfo = useCallback(() => {
    cancelClosePaneInfo();
    paneInfoTimerRef.current = window.setTimeout(() => {
      setPaneInfo(null);
      paneInfoTimerRef.current = null;
    }, 120);
  }, [cancelClosePaneInfo]);
  useEffect(() => () => cancelClosePaneInfo(), [cancelClosePaneInfo]);
  useEffect(() => {
    if (paneInfo && !settings[paneInfo.key].enabled) setPaneInfo(null);
  }, [paneInfo, settings]);
  const indicatorsRef = useRef<ChartIndicatorSeries | null>(null);
  const crosshairActiveRef = useRef(false);
  const symbolRef = useRef<string | null>(null);
  const intervalRef = useRef<ChartInterval>("15m");
  const pagingGenerationRef = useRef<number | null>(null);
  const hasMoreRef = useRef(true);
  const loadGenRef = useRef(0);
  const closedThroughRef = useRef(0);
  const positionRef = useRef<PositionRow | null>(null);
  const entriesRef = useRef<(PositionEntry & { node: HTMLSpanElement })[]>([]);
  const labelSizesRef = useRef(new Map<string, { width: number; height: number }>());
  const posLineRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const posAxisRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const posLabelRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const labelPriceRefs = useRef<Map<string, number>>(new Map());
  const tradeLayerRef = useRef<HTMLDivElement | null>(null);
  const tradeLayerNodeRef = useRef<HTMLDivElement | null>(null);
  const historyOverlayRef = useRef<HistoryTradeOverlay | null>(historyOverlay);
  historyOverlayRef.current = historyOverlay;
  const historySvgRef = useRef<SVGSVGElement | null>(null);
  const layoutPosLabelsRef = useRef<() => void>(() => {});
  const liveTagRef = useRef<HTMLDivElement>(null);
  const liveTagPriceRef = useRef<HTMLSpanElement>(null);
  const liveTagTimerRef = useRef<HTMLSpanElement>(null);
  const tradeContainerWidthRef = useRef(0);
  const tradeStripWidthRef = useRef(0);
  const manualTpPreviewRef = useRef<number | null>(null);
  const manualTpDragCleanupRef = useRef<(() => void) | null>(null);
  const markPriceRef = useRef(markPrice);
  markPriceRef.current = markPrice;
  const onEditManualTpRef = useRef(onEditManualTakeProfit);
  onEditManualTpRef.current = onEditManualTakeProfit;
  const tpOrdersRef = useRef<Array<{ key: string; price: number }>>([]);
  const makerOrdersRef = useRef<Array<{ key: string; price: number; long: boolean; amount: number }>>([]);
  const pendingLimitsRef = useRef<ReturnType<typeof pendingLimitLevels>>([]);
  const limitAutoscale = useCallback<AutoscaleInfoProvider>((base) => {
    const info = base();
    if (!info?.priceRange || !pendingLimitsRef.current.length) return info;
    const prices = pendingLimitsRef.current.map(({ price }) => price);
    return { ...info, priceRange: { minValue: Math.min(info.priceRange.minValue, ...prices), maxValue: Math.max(info.priceRange.maxValue, ...prices) } };
  }, []);
  const tickDirRef = useRef<1 | -1>(1);
  const loadOlderRef = useRef<() => Promise<void>>(async () => {});
  // 当前 candlesRef 归属的币种；切币未加载完成前置 null，禁止新币 tick 合并进旧币尾根。
  const candlesSymbolRef = useRef<string | null>(null);
  const themeRef = useRef(theme);
  const settingsRef = useRef(settings);
  const trendRef = useRef(displayedTrend);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "stale">("idle");
  const [crosshair, setCrosshair] = useState<{ x: number; y: number; price: number; pane: "main" | "macd" | "oscillator"; time: number } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<"auto" | "manual">("auto");
  const [clickMenu, setClickMenu] = useState<{ x: number; y: number; price: number | null } | null>(null);
  const clickMenuRef = useRef<HTMLDivElement>(null);
  const axisTextContextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [, setChartTick] = useState(0);
  const [mainPaneHeight, setMainPaneHeight] = useState(0);
  const [axisW, setAxisW] = useState(0);
  const [activePositionTool, setActivePositionTool] = useState<PositionDirection | null>(null);
  const [activeLineTool, setActiveLineTool] = useState<ChartLineOrientation | null>(null);
  const [activeFibTool, setActiveFibTool] = useState(false);
  const [clearToolsTick, setClearToolsTick] = useState(0);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [screenshotState, setScreenshotState] = useState<"idle" | "copied" | "error">("idle");
  const screenshotTimerRef = useRef<number | null>(null);
  const [dataCopyState, setDataCopyState] = useState<"idle" | "copied" | "error">("idle");
  const dataCopyTimerRef = useRef<number | null>(null);
  const [aiGemUrl, setAiGemUrl] = useState<string>(() => readAiGemUrl());
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [aiGemDraft, setAiGemDraft] = useState("");
  const [aiGemError, setAiGemError] = useState("");
  const [aiStatus, setAiStatus] = useState<"idle" | "ready" | "blocked" | "error">("idle");
  const aiTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (screenshotTimerRef.current !== null) window.clearTimeout(screenshotTimerRef.current);
    if (dataCopyTimerRef.current !== null) window.clearTimeout(dataCopyTimerRef.current);
    if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
  }, []);
  const clearBtnRef = useRef<HTMLButtonElement>(null);
  const clearConfirmRef = useRef<HTMLDivElement>(null);
  const [clearConfirmPos, setClearConfirmPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!clearConfirmOpen) {
      setClearConfirmPos(null);
      return;
    }
    const updatePosition = () => {
      const rect = clearBtnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = clearConfirmRef.current?.offsetWidth ?? 280;
      const left = Math.max(8, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 8));
      setClearConfirmPos({ top: rect.bottom + 6, left });
    };
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (clearConfirmRef.current?.contains(target) || clearBtnRef.current?.contains(target))) return;
      setClearConfirmOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setClearConfirmOpen(false);
    };
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [clearConfirmOpen]);
  const viewModeRef = useRef<"auto" | "manual">("auto");
  const viewModeApplyRef = useRef<(mode: "auto" | "manual") => void>(() => {});
  const chartTickPendingRef = useRef(false);
  const gapReloadAtRef = useRef(0);

  useLayoutEffect(() => {
    const menu = clickMenuRef.current;
    const chart = chartRef.current;
    const container = containerRef.current;
    if (!menu || !clickMenu || !chart || !container) return;
    const height = chart.panes()[0]?.getHeight() ?? 0;
    const width = container.clientWidth - chart.priceScale("right", 0).width();
    menu.style.maxHeight = `${height}px`;
    menu.style.left = `${Math.max(0, Math.min(clickMenu.x, width - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(0, Math.min(clickMenu.y, height - menu.offsetHeight))}px`;
    // 菜单独立于图表容器，显示前截断原生事件和绘图工具的 window 监听。
    // click 留给 React 的按钮回调处理，再由菜单的 onClick 截断。
    const stopChartInput = (event: Event) => {
      event.stopPropagation();
      if (event.type === "wheel" || event.type === "contextmenu" || event.type === "auxclick") event.preventDefault();
    };
    const events = ["pointerdown", "pointermove", "pointerup", "pointercancel", "mousedown", "mousemove", "mouseup", "touchstart", "touchmove", "touchend", "touchcancel", "dblclick", "auxclick", "contextmenu", "wheel"];
    events.forEach((name) => menu.addEventListener(name, stopChartInput, { passive: false }));
    return () => events.forEach((name) => menu.removeEventListener(name, stopChartInput));
  }, [clickMenu, mainPaneHeight, axisW]);

  useEffect(() => {
    setActivePositionTool(null);
    setActiveLineTool(null);
    setActiveFibTool(false);
  }, [symbol, selectedInterval]);

  const autoVisibleBars = () => {
    const width = containerRef.current?.clientWidth ?? 800;
    const plot = Math.max(120, width - 60);
    return Math.min(AUTO_MAX_BARS, Math.max(AUTO_MIN_BARS, Math.round(plot / AUTO_BAR_SPACING)));
  };

  // 自动视图在完整 K 线区域内显示（保留标准 20% 右侧留白，不为左上指标与右上 StochRSI 概览腾空）。
  const autoRange = (length: number) => {
    const bars = autoVisibleBars();
    const last = length - 1;
    return { from: Math.max(0, last - bars * 0.8 + 0.5), to: last + bars * 0.2 - 0.5 };
  };

  // 持仓线：开仓／止损／现价浮盈亏／已挂止盈单；横线＋方框，方框定位左 1/6 处。
  const layoutPosLabels = useCallback(() => {
    const chart = chartRef.current;
    const series = candleRef.current;
    const layer = tradeLayerRef.current;
    const container = containerRef.current;
    if (!chart || !series || !container) return;
    const height = chart.panes()[0]?.getHeight() ?? 0;
    const axisWidth = chart.priceScale("right", 0).width();
    const alertLayer = alertLayerRef.current;
    if (alertLayer) {
      alertLayer.style.height = `${height}px`;
      for (const alert of symbolPriceAlertsRef.current) {
        const y = series.priceToCoordinate(alert.price);
        const hidden = y === null || y < 0 || y > height;
        const row = alertLayer.querySelector<HTMLElement>(`[data-price-alert-id="${alert.id}"]`);
        if (!row) continue;
        row.style.display = hidden ? "none" : "";
        if (hidden) continue;
        const line = row.querySelector<HTMLElement>(".chart-alert-line");
        const tag = row.querySelector<HTMLElement>(".chart-alert-tag");
        const axisTag = row.querySelector<HTMLElement>(".chart-alert-axis-tag");
        if (line) {
          line.style.top = `${y}px`;
          line.style.right = `${axisWidth}px`;
        }
        if (tag) {
          tag.style.top = `${y}px`;
          tag.style.right = `${axisWidth + 8}px`;
        }
        if (axisTag) {
          axisTag.style.top = `${y}px`;
          axisTag.style.width = `${Math.max(48, axisWidth)}px`;
        }
      }
    }
    if (!layer) return;
    if (!tradeContainerWidthRef.current) tradeContainerWidthRef.current = container.clientWidth;
    const leftEdge = 8;
    const leftSixth = Math.round(tradeContainerWidthRef.current / 6);
    const strip = tradeStripWidthRef.current || 64;
    // 开仓/止损整体左移一条宽（用户要求更靠左）；浮盈亏仍在其右一条宽错开。
    const base = leftEdge + strip;
    const width = chart.timeScale().width();
    const obstacles: EntryObstacle[] = [];
    // Price coordinates belong to the main pane, including when panned outside
    // its viewport. Clip the whole card, not just its centre, before subcharts.
    layer.style.height = `${height}px`;
    for (const [key, price] of labelPriceRefs.current) {
      const y = series.priceToCoordinate(price);
      const hidden = y === null || y < 0 || y > height;
      const label = posLabelRefs.current.get(key);
      const line = posLineRefs.current.get(key);
      const axis = posAxisRefs.current.get(key);
      if (label) label.style.display = hidden ? "none" : "";
      if (line) line.style.display = hidden ? "none" : "";
      if (axis) axis.style.display = hidden ? "none" : "";
      if (hidden) continue;
      if (label) {
        const pending = key.startsWith("limit-");
        const left = key === "entry" || key === "stop" ? base : key === "pnl" ? base + strip + 8 : leftSixth;
        label.style.left = pending ? "" : `${left}px`;
        label.style.right = pending ? `${axisWidth + 8}px` : "";
        label.style.top = `${y}px`;
        if (entriesRef.current.length) {
          let size = labelSizesRef.current.get(key);
          if (!size) {
            size = { width: label.offsetWidth, height: label.offsetHeight };
            labelSizesRef.current.set(key, size);
          }
          const start = pending ? width - 8 - size.width : left;
          obstacles.push({ left: start, right: start + size.width, top: y - size.height / 2, bottom: y + size.height / 2 });
        }
      }
      if (line) {
        line.style.top = `${y}px`;
        line.style.right = `${axisWidth}px`;
      }
      if (axis) axis.style.top = `${y}px`;
    }
    for (const { time, text, node } of entriesRef.current) {
      const candle = entryCandle(candlesRef.current, time, intervalSeconds[intervalRef.current]);
      const below = text === "B";
      const x = candle && chart.timeScale().timeToCoordinate(candle.time as Time);
      const wick = candle && series.priceToCoordinate(below ? candle.low : candle.high);
      if (!candle || x === null || wick === null || x < 0 || x > width) {
        node.remove();
        continue;
      }
      const offset = signalViewRef.current?.markerExtent(candle.time, below ? "below-candle" : "above-candle") ?? 0;
      const top = entryTop(x, below ? wick + offset : wick - offset, below, obstacles);
      if (top + ENTRY_SIZE <= 0 || top >= height) { node.remove(); continue; }
      const left = x - ENTRY_SIZE / 2;
      node.style.left = `${left}px`;
      node.style.top = `${top}px`;
      node.style.clipPath = `inset(0 ${Math.max(0, left + ENTRY_SIZE - width)}px 0 0)`;
      if (node.parentNode !== layer) layer.appendChild(node);
      obstacles.push({ left, right: left + ENTRY_SIZE, top, bottom: top + ENTRY_SIZE });
    }
    const overlay = historyOverlayRef.current;
    const activeOverlay = overlay && overlay.symbol === symbolRef.current ? overlay : null;
    if (!activeOverlay) {
      historySvgRef.current?.remove();
    } else {
      const candles = candlesRef.current;
      const intervalSec = intervalSeconds[intervalRef.current];
      const entryIdx = findOverlayCandleIndex(candles, activeOverlay.entryTime, intervalSec);
      const exitIdx = findOverlayCandleIndex(candles, activeOverlay.exitTime, intervalSec);
      const entryCandleItem = entryIdx >= 0 ? candles[entryIdx] : null;
      const exitCandleItem = exitIdx >= 0 ? candles[exitIdx] : null;
      const entryX = entryCandleItem ? chart.timeScale().timeToCoordinate(entryCandleItem.time as Time) : null;
      const exitX = exitCandleItem ? chart.timeScale().timeToCoordinate(exitCandleItem.time as Time) : null;
      const entryY = series.priceToCoordinate(activeOverlay.entryPrice);
      const exitY = series.priceToCoordinate(activeOverlay.exitPrice);
      const hasEntry = entryX !== null && entryY !== null;
      const hasExit = exitX !== null && exitY !== null;
      if (!hasEntry && !hasExit) {
        historySvgRef.current?.remove();
      } else {
        const SVG_NS = "http://www.w3.org/2000/svg";
        let svg = historySvgRef.current;
        if (!svg) {
          svg = document.createElementNS(SVG_NS, "svg");
          svg.setAttribute("class", "kline-history-overlay-svg");
          svg.setAttribute("aria-hidden", "true");
          historySvgRef.current = svg;
        }
        svg.setAttribute("width", String(Math.max(0, width)));
        svg.setAttribute("height", String(Math.max(0, height)));
        svg.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
        svg.style.width = `${Math.max(0, width)}px`;
        svg.style.height = `${Math.max(0, height)}px`;
        svg.replaceChildren();
        const isLight = themeRef.current === "light";
        const longGreen = isLight ? "#16A34A" : "#22C55E";
        const shortRed = isLight ? "#E11D48" : "#F43F5E";
        const dotFill = isLight ? "#FFFFFF" : "#111827";
        const casing = isLight ? "rgba(255, 255, 255, 0.85)" : "rgba(15, 23, 42, 0.88)";
        const isProfit = activeOverlay.pnl !== null
          ? activeOverlay.pnl >= 0
          : activeOverlay.side === "long"
            ? activeOverlay.exitPrice >= activeOverlay.entryPrice
            : activeOverlay.exitPrice <= activeOverlay.entryPrice;
        const lineColor = isProfit ? longGreen : shortRed;
        if (hasEntry && hasExit) {
          const lineBg = document.createElementNS(SVG_NS, "line");
          lineBg.setAttribute("x1", String(entryX));
          lineBg.setAttribute("y1", String(entryY));
          lineBg.setAttribute("x2", String(exitX));
          lineBg.setAttribute("y2", String(exitY));
          lineBg.setAttribute("stroke", casing);
          lineBg.setAttribute("stroke-width", "4");
          lineBg.setAttribute("stroke-linecap", "round");
          svg.appendChild(lineBg);

          const line = document.createElementNS(SVG_NS, "line");
          line.setAttribute("x1", String(entryX));
          line.setAttribute("y1", String(entryY));
          line.setAttribute("x2", String(exitX));
          line.setAttribute("y2", String(exitY));
          line.setAttribute("stroke", lineColor);
          line.setAttribute("stroke-width", "2");
          line.setAttribute("stroke-linecap", "round");
          svg.appendChild(line);
        }
        const addMarker = (x: number, y: number, direction: "up" | "down") => {
          if (x < -16 || x > width + 16 || y < -16 || y > height + 16) return;
          const color = direction === "up" ? longGreen : shortRed;
          const halo = document.createElementNS(SVG_NS, "circle");
          halo.setAttribute("cx", String(x));
          halo.setAttribute("cy", String(y));
          halo.setAttribute("r", "11.5");
          halo.setAttribute("fill", direction === "up" ? "rgba(34, 197, 94, 0.2)" : "rgba(244, 63, 94, 0.2)");
          svg.appendChild(halo);

          const dot = document.createElementNS(SVG_NS, "circle");
          dot.setAttribute("cx", String(x));
          dot.setAttribute("cy", String(y));
          dot.setAttribute("r", "8.5");
          dot.setAttribute("fill", dotFill);
          dot.setAttribute("stroke", color);
          dot.setAttribute("stroke-width", "2");
          svg.appendChild(dot);

          const tri = document.createElementNS(SVG_NS, "polygon");
          const points = direction === "up"
            ? `${x},${y - 4.2} ${x + 4.1},${y + 3.0} ${x - 4.1},${y + 3.0}`
            : `${x},${y + 4.2} ${x + 4.1},${y - 3.0} ${x - 4.1},${y - 3.0}`;
          tri.setAttribute("points", points);
          tri.setAttribute("fill", color);
          svg.appendChild(tri);
        };
        const entryDir: "up" | "down" = activeOverlay.side === "long" ? "up" : "down";
        const exitDir: "up" | "down" = activeOverlay.side === "long" ? "down" : "up";
        if (hasEntry) addMarker(entryX, entryY, entryDir);
        if (hasExit) addMarker(exitX, exitY, exitDir);
        if (svg.parentNode !== layer) layer.appendChild(svg);
      }
    }
    const liveTag = liveTagRef.current;
    if (liveTag) {
      const last = candlesRef.current[candlesRef.current.length - 1];
      const y = !isReplayRef.current && last ? series.priceToCoordinate(last.close) : null;
      if (isReplayRef.current || !last || y === null || y < 0 || y > height) {
        liveTag.style.display = "none";
      } else {
        const palette = THEMES[themeRef.current];
        const layout = chart.options().layout;
        const fontSize = layout?.fontSize ?? 12;
        const padding = fontSize / 12 * 5;
        liveTag.style.display = "flex";
        liveTag.style.top = `${y}px`;
        liveTag.style.left = `calc(100% - ${axisWidth}px)`;
        liveTag.style.width = `${axisWidth}px`;
        liveTag.style.paddingLeft = `${5 + padding}px`;
        liveTag.style.paddingRight = `${padding + 1}px`;
        liveTag.style.backgroundColor = last.close >= last.open ? palette.up : palette.down;
        if (liveTagPriceRef.current) liveTagPriceRef.current.textContent = priceScaleFormatter(last.close);
        if (liveTagTimerRef.current) liveTagTimerRef.current.textContent = formatCandleCountdown(last.time, intervalSeconds[intervalRef.current]);
      }
    }
  }, []);
  layoutPosLabelsRef.current = layoutPosLabels;

  useEffect(() => {
    if (isReplay) {
      if (liveTagRef.current) liveTagRef.current.style.display = "none";
      candleRef.current?.applyOptions({ lastValueVisible: true });
      return;
    }
    candleRef.current?.applyOptions({ lastValueVisible: false });
    const updateCountdown = () => {
      const last = candlesRef.current[candlesRef.current.length - 1];
      if (!last || !liveTagTimerRef.current) return;
      liveTagTimerRef.current.textContent = formatCandleCountdown(last.time, intervalSeconds[intervalRef.current]);
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [isReplay]);

  const tradeLayoutPendingRef = useRef(false);
  const scheduleLayoutPosLabels = useCallback(() => {
    if (tradeLayoutPendingRef.current) return;
    tradeLayoutPendingRef.current = true;
    // 图表库在价格刻度重算完成前派发范围变化事件；微任务要等本轮重算结束、
    // 画布绘制完成后再读坐标，否则标签会用上一帧刻度来回跳。
    queueMicrotask(() => {
      tradeLayoutPendingRef.current = false;
      layoutPosLabels();
    });
  }, [layoutPosLabels]);

  useEffect(() => {
    scheduleLayoutPosLabels();
  }, [historyOverlay, symbol, selectedInterval, symbolPriceAlerts, status, scheduleLayoutPosLabels]);

  const syncPositionLines = useCallback((row: PositionRow | null, liveClose?: number) => {
    const layer = tradeLayerRef.current;
    if (!layer) return;
    if (layer !== tradeLayerNodeRef.current) {
      tradeLayerNodeRef.current = layer;
      posLineRefs.current.clear();
      posAxisRefs.current.clear();
      posLabelRefs.current.clear();
      labelPriceRefs.current.clear();
    }
    const lines = posLineRefs.current;
    const axes = posAxisRefs.current;
    const labels = posLabelRefs.current;
    const desired = new Map<string, { price: number; text: string; color: string; labelColor?: string; style: "solid" | "dashed" | "dotted"; axisLabel?: boolean }>();
    if (row) {
      const entry = Number(row.open_price);
      const stop = Number(row.market_stop_price);
      if (Number.isFinite(entry) && entry > 0) {
        const long = isLongSide(row.side);
        const close = liveClose !== undefined && Number.isFinite(liveClose) && liveClose > 0 ? liveClose : Number(row.current_price);
        // 价格线方向用「相对前一根收盘」的稳定参照：逐 tick 比较会红绿闪色。
        const cs = candlesRef.current;
        const refClose = cs.length > 1 ? cs[cs.length - 2].close : close;
        tickDirRef.current = close >= refClose ? 1 : -1;
        const dirColor = tickDirRef.current === 1 ? BRAND_GREEN : "#F63C55";
        desired.set("entry", { price: entry, text: `开仓 ${priceScaleFormatter(entry)}`, color: "#3179F5", style: "dashed" });
        if (Number.isFinite(stop) && stop > 0) {
          desired.set("stop", { price: stop, ...chartPnlLabel("stop", projectedPositionPnl(row, stop)), color: "#F63C55", style: "dashed" });
        }
        if (Number.isFinite(close) && close > 0) {
          desired.set("pnl", { price: close, ...chartPnlLabel("live", projectedPositionPnl(row, close)), color: dirColor, style: "dotted" });
        }
        tpOrdersRef.current.forEach((tp, index) => {
          if (Number.isFinite(tp.price) && tp.price > 0) desired.set(tp.key, { price: tp.price, text: `止盈${tpOrdersRef.current.length > 1 ? ` L${index + 1}` : ""} ${priceScaleFormatter(tp.price)}`, color: BRAND_GREEN, style: "dashed" });
        });
        // 手动止盈：暗橙线，左端信息条显示止盈盈亏，右侧价格轴显示止盈价。
        const manualTpPreview = manualTpPreviewRef.current;
        const manualTp = manualTpPreview ?? Number(row.manual_take_profit_price);
        if (Number.isFinite(manualTp) && manualTp > 0) {
          const rawPnl = row.manual_take_profit_pnl;
          const pnlParsed = rawPnl === null || rawPnl === undefined || String(rawPnl).trim() === "" ? null : Number(rawPnl);
          const tpPnl = manualTpPreview === null && pnlParsed !== null && Number.isFinite(pnlParsed) ? pnlParsed : projectedPositionPnl(row, manualTp);
          const estimate = tpPnl === null ? "" : `（${tpPnl >= 0 ? "+" : "-"}${Math.abs(tpPnl).toFixed(2)}U）`;
          desired.set("manual-tp", { price: manualTp, text: `止盈 ${priceScaleFormatter(manualTp)}${estimate}`, color: "#D97706", style: "dashed", axisLabel: true });
        }
        // 策略减仓层级：开仓时已预挂 reduce-only 止盈算法单，按层级价格与原始减仓数量画线。
        if (row.strategy_status === 1 && row.strategy_config?.length) {
          const initialStop = Number(row.initial_stop_price);
          const baseR = Math.abs(entry - initialStop);
          const originalSize = Number(row.size);
          const currentSize = Number(row.exchange_size);
          const executedPercent = originalSize > 0 && Number.isFinite(currentSize)
            ? Math.max(0, Math.min(100, (1 - currentSize / originalSize) * 100))
            : 0;
          let cumulativePercent = 0;
          row.strategy_config.forEach((level, index) => {
            const reducePercent = Number(level.reducePosition);
            if (!Number.isFinite(reducePercent) || reducePercent <= 0) return;
            cumulativePercent += reducePercent;
            if (executedPercent >= cumulativePercent - 1) return;
            if (!Number.isFinite(baseR) || baseR <= 0 || !Number.isFinite(originalSize) || originalSize <= 0) return;
            const trigger = long ? entry + Number(level.profitRR) * baseR : entry - Number(level.profitRR) * baseR;
            if (!Number.isFinite(trigger) || trigger <= 0) return;
            const quantity = originalSize * reducePercent / 100;
            const pnl = (trigger - entry) * quantity * (long ? 1 : -1);
            const percentText = Number.isInteger(reducePercent) ? String(reducePercent) : reducePercent.toFixed(2);
            desired.set(`strategy-tp-${index}`, {
              price: trigger,
              text: `减仓 ${percentText}%浮盈 ${pnl.toFixed(2)}U`,
              color: BRAND_GREEN,
              style: "dashed",
            });
          });
        }
      }
    }
    // Maker 挂单：未成交前按委托金额画在 K 线上，多绿空红，价格轴同步显示委托价。
    makerOrdersRef.current.forEach((order) => {
      if (!Number.isFinite(order.price) || order.price <= 0) return;
      const amount = Number.isFinite(order.amount) && order.amount > 0 ? parseFloat(order.amount.toFixed(2)) : null;
      desired.set(order.key, {
        price: order.price,
        text: `maker ${order.long ? "做多" : "做空"}${amount === null ? "" : ` ${amount}`}`,
        color: order.long ? BRAND_GREEN : "#F63C55",
        style: "dashed",
        axisLabel: true,
      });
    });
    for (const { key, ...level } of pendingLimitsRef.current) {
      desired.set(key, { ...level, style: "dotted", axisLabel: true });
    }
    for (const [key, el] of [...lines.entries()]) {
      if (!desired.has(key)) { el.remove(); lines.delete(key); }
    }
    for (const [key, el] of [...axes.entries()]) {
      if (!desired.has(key)) { el.remove(); axes.delete(key); }
    }
    for (const [key, el] of [...labels.entries()]) {
      if (!desired.has(key)) {
        el.remove();
        labels.delete(key);
        labelPriceRefs.current.delete(key);
        labelSizesRef.current.delete(key);
      }
    }
    desired.forEach((spec, key) => {
      labelPriceRefs.current.set(key, spec.price);
      let lineEl = lines.get(key);
      if (!lineEl) {
        lineEl = document.createElement("div");
        lineEl.className = "chart-trade-line";
        lineEl.dataset.tradeLine = key;
        layer.appendChild(lineEl);
        lines.set(key, lineEl);
      }
      lineEl.style.borderTopColor = spec.color;
      lineEl.style.borderTopStyle = spec.style;
      let axisEl = axes.get(key);
      if (spec.axisLabel) {
        if (!axisEl) {
          axisEl = document.createElement("div");
          axisEl.className = "chart-trade-axis-tag";
          layer.appendChild(axisEl);
          axes.set(key, axisEl);
        }
        axisEl.textContent = priceScaleFormatter(spec.price);
        axisEl.style.background = spec.color;
        axisEl.style.color = tradeAxisTextColor(spec.color);
      } else if (axisEl) {
        axisEl.remove();
        axes.delete(key);
      }
      let el = labels.get(key);
      if (!el) {
        el = document.createElement("div");
        el.className = key === "manual-tp" ? "pos-label is-manual-tp" : "pos-label";
        el.dataset.tradeLabel = key;
        if (key === "manual-tp") el.title = "上下拖动调整止盈价";
        layer.appendChild(el);
        labels.set(key, el);
      }
      if (el.textContent !== spec.text) {
        el.textContent = spec.text;
        labelSizesRef.current.delete(key);
      }
      el.style.background = spec.labelColor ?? spec.color;
    });
    if (manualTpPreviewRef.current === null) {
      tradeStripWidthRef.current = posLabelRefs.current.get("entry")?.offsetWidth || posLabelRefs.current.get("stop")?.offsetWidth || 64;
    }
    scheduleLayoutPosLabels();
  }, [scheduleLayoutPosLabels]);

  function beginManualTpDrag(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    if (!(event.target as HTMLElement).closest(".pos-label.is-manual-tp")) return;
    const row = positionRef.current;
    const chart = chartRef.current;
    const series = candleRef.current;
    const container = containerRef.current;
    if (!row || !chart || !series || !container) return;
    const positionRow = row;
    const savedPrice = Number(row.manual_take_profit_price);
    const markedPrice = Number(markPriceRef.current);
    const current = markedPrice > 0 ? markedPrice : candlesRef.current[candlesRef.current.length - 1]?.close ?? Number(row.current_price);
    const currentY = series.priceToCoordinate(current);
    const height = chart.panes()[0]?.getHeight() ?? 0;
    if (!(savedPrice > 0) || !Number.isFinite(current) || current <= 0 || currentY === null || currentY < 0 || currentY > height || height <= 0) return;
    event.preventDefault();
    event.stopPropagation();
    const pointerId = event.pointerId;
    const long = isLongSide(row.side);
    const step = manualTpPriceStep(current);
    let proposed: number | null = null;
    const clampY = (y: number) => long
      ? Math.max(0, Math.min(currentY - 1, y))
      : Math.max(currentY + 1, Math.min(height, y));
    const move = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      const rect = container.getBoundingClientRect();
      const price = series.coordinateToPrice(clampY(moveEvent.clientY - rect.top));
      if (price === null || !Number.isFinite(price)) return;
      const rawNext = long ? Math.max(price, current + step) : Math.min(price, current - step);
      const next = Number(priceScaleFormatter(rawNext));
      proposed = next;
      manualTpPreviewRef.current = next;
      syncPositionLines(positionRow, current);
    };
    function detach() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      manualTpDragCleanupRef.current = null;
    }
    function finish(finishEvent?: PointerEvent) {
      if (finishEvent && finishEvent.pointerId !== pointerId) return;
      detach();
      const price = proposed;
      manualTpPreviewRef.current = null;
      syncPositionLines(positionRow, current);
      if (price !== null && Number.isFinite(price)) onEditManualTpRef.current?.(positionRow, price);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    manualTpDragCleanupRef.current = () => {
      detach();
      manualTpPreviewRef.current = null;
    };
  }

  useEffect(() => {
    const layer = tradeLayerRef.current;
    if (!layer) return;
    const down = (event: PointerEvent) => beginManualTpDrag(event);
    layer.addEventListener("pointerdown", down);
    return () => layer.removeEventListener("pointerdown", down);
  }, [status, showTradeLevels]);

  useEffect(() => () => {
    manualTpDragCleanupRef.current?.();
    manualTpDragCleanupRef.current = null;
  }, []);

  useEffect(() => {
    if (status !== "ready" || !tradeLayerRef.current) return;
    syncPositionLines(positionRef.current, candlesRef.current[candlesRef.current.length - 1]?.close);
  }, [status, syncPositionLines]);

  const syncEntryMarkers = useCallback((rows: PositionRow[], targetSymbol: string) => {
    const next = positionEntries(rows, targetSymbol);
    const previous = entriesRef.current;
    entriesRef.current = next.map((entry, index) => {
      const existing = previous[index];
      if (existing?.text === entry.text && existing.time === entry.time) return existing;
      existing?.node.remove();
      const node = document.createElement("span");
      node.className = "position-entry-marker";
      node.dataset.positionEntry = entry.text;
      node.textContent = entry.text;
      node.setAttribute("role", "img");
      node.setAttribute("aria-label", entry.text === "B" ? "当前多仓开仓标记" : "当前空仓开仓标记");
      node.style.width = node.style.height = `${ENTRY_SIZE}px`;
      node.style.backgroundColor = entry.text === "B" ? BRAND_GREEN : "#F63C55";
      return { ...entry, node };
    });
    for (const stale of previous.slice(next.length)) stale.node.remove();
  }, []);

  const hasExternalPositions = externalPositions !== undefined;
  const hasExternalPendingLimits = externalPendingLimits !== undefined;
  const refreshHoldingsRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    if (isReplay || hasExternalPositions || !showTradeLevels || !tradeContextVisible || !user?.id) return;
    let request: AbortController | undefined;
    let timer = 0;
    manualTpPreviewRef.current = null;
    const clearEntries = () => {
      for (const entry of entriesRef.current) entry.node.remove();
      entriesRef.current = [];
      labelSizesRef.current.clear();
    };
    const loadPos = async () => {
      window.clearTimeout(timer);
      request?.abort();
      const current = new AbortController();
      request = current;
      const signal = AbortSignal.any([current.signal, AbortSignal.timeout(15_000)]);
      try {
        // A slow order history must not delay showing or clearing a filled position.
        const pendingOrders = tradeApi.orders(1, signal).catch(() => ({ items: [] as OrderRow[] }));
        const rows = await tradeApi.positions(signal);
        if (signal.aborted) return;
        const row = rows.find((item) => item.symbol === symbol) ?? null;
        positionRef.current = row;
        syncEntryMarkers(rows, symbol);
        syncPositionLines(row, candlesRef.current[candlesRef.current.length - 1]?.close);
        const orders = await pendingOrders;
        if (signal.aborted) return;
        tpOrdersRef.current = (orders.items ?? [])
          .filter((order) => order.symbol === symbol && order.order_kind.endsWith("take_profit") && order.can_cancel)
          .map((order) => ({ key: `tp-${order.id}`, price: Number(order.limit_price) }));
        makerOrdersRef.current = (orders.items ?? [])
          .filter((order) => order.symbol === symbol && order.order_kind === "maker" && String(order.status) === "0" && Number(order.limit_price) > 0)
          .map((order) => ({ key: `maker-${order.id}`, price: Number(order.limit_price), long: isLongSide(order.side), amount: Number(order.position_amount) }));
        syncPositionLines(row, candlesRef.current[candlesRef.current.length - 1]?.close);
      } catch { /* Keep the last good snapshot through a failed read. */ }
      finally {
        if (!current.signal.aborted) timer = window.setTimeout(loadPos, 5000);
      }
    };
    refreshHoldingsRef.current = loadPos;
    loadPos();
    return () => {
      refreshHoldingsRef.current = () => {};
      window.clearTimeout(timer);
      request?.abort();
      clearEntries();
      positionRef.current = null;
      tpOrdersRef.current = [];
      makerOrdersRef.current = [];
      syncPositionLines(null);
    };
  }, [isReplay, hasExternalPositions, symbol, showTradeLevels, tradeContextVisible, user?.id, syncPositionLines, syncEntryMarkers]);

  useLayoutEffect(() => {
    if (!hasExternalPositions || !showTradeLevels) return;
    const rows = externalPositions ?? [];
    const row = rows.find((item) => item.symbol === symbol) ?? null;
    positionRef.current = row;
    tpOrdersRef.current = [];
    makerOrdersRef.current = [];
    syncEntryMarkers(rows, symbol);
    syncPositionLines(row, candlesRef.current[candlesRef.current.length - 1]?.close);
  }, [hasExternalPositions, showTradeLevels, externalPositions, symbol, syncEntryMarkers, syncPositionLines]);

  useLayoutEffect(() => {
    if (!isReplay || !showTradeLevels) return;
    const row = replayPosition && replayPosition.symbol === symbol ? replayPosition : null;
    positionRef.current = row;
    syncEntryMarkers(row ? [row] : [], symbol);
    syncPositionLines(row, candlesRef.current[candlesRef.current.length - 1]?.close);
  }, [isReplay, showTradeLevels, replayPosition, symbol, syncEntryMarkers, syncPositionLines]);

  const refreshPendingLimitsRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    if (isReplay || hasExternalPendingLimits || !showTradeLevels || !tradeContextVisible || !user?.id) return;
    const controller = new AbortController();
    let timer = 0;
    let request: AbortController | undefined;
    function apply(levels: ReturnType<typeof pendingLimitLevels>) {
      if (JSON.stringify(pendingLimitsRef.current) === JSON.stringify(levels)) return;
      pendingLimitsRef.current = levels;
      candleRef.current?.applyOptions({ autoscaleInfoProvider: limitAutoscale });
      const candles = candlesRef.current;
      syncPositionLines(positionRef.current, candles[candles.length - 1]?.close);
    }
    const load = async () => {
      window.clearTimeout(timer);
      request?.abort();
      const current = new AbortController();
      request = current;
      const signal = AbortSignal.any([controller.signal, current.signal, AbortSignal.timeout(10_000)]);
      try {
        const data = await tradeApi.pendingLimits(symbol, signal);
        if (!signal.aborted && Array.isArray(data.items)) apply(pendingLimitLevels(data.items, symbol));
      } catch { /* Keep the last valid snapshot until the next read. */ }
      finally {
        if (!controller.signal.aborted && request === current) timer = window.setTimeout(load, 5000);
      }
    };
    refreshPendingLimitsRef.current = () => { void load(); };
    void load();
    return () => {
      refreshPendingLimitsRef.current = () => {};
      controller.abort();
      window.clearTimeout(timer);
      apply([]);
    };
  }, [isReplay, hasExternalPendingLimits, symbol, showTradeLevels, tradeContextVisible, user?.id, limitAutoscale, syncPositionLines]);

  useLayoutEffect(() => {
    if (!hasExternalPendingLimits || !showTradeLevels) return;
    const levels = pendingLimitLevels(externalPendingLimits ?? [], symbol);
    if (JSON.stringify(pendingLimitsRef.current) === JSON.stringify(levels)) return;
    pendingLimitsRef.current = levels;
    candleRef.current?.applyOptions({ autoscaleInfoProvider: limitAutoscale });
    const candles = candlesRef.current;
    syncPositionLines(positionRef.current, candles[candles.length - 1]?.close);
  }, [hasExternalPendingLimits, showTradeLevels, externalPendingLimits, symbol, limitAutoscale, syncPositionLines]);
  useEffect(() => {
    if (tradeRevision > 0) {
      refreshPendingLimitsRef.current();
      refreshHoldingsRef.current();
    }
  }, [tradeRevision]);

  // 附图图例数值：无十字线时显示最新一根，十字线移动时显示所在 K 线的指标值。
  const refreshLegends = (barIndex: number) => {
    const indicators = indicatorsRef.current;
    if (!indicators || !indicators.times.length) return;
    const config = settingsRef.current;
    const index = Math.max(0, Math.min(barIndex, indicators.times.length - 1));
    const currentTheme = themeRef.current;
    const legendColor = (color: string) => paneLegendTextColor(color, currentTheme);
    const fmt4 = (value: number | null) => (value === null ? "--" : value.toFixed(4));
    const fmt2 = (value: number | null) => (value === null ? "--" : value.toFixed(2));
    const macdLegend = paneLegendRefs.current[0];
    if (macdLegend) {
      const point = indicators.macd[index];
      const histogram = point.histogram;
      const histColor = histogram === null ? "" : legendColor(histogram >= 0 ? config.macd.upColor : config.macd.downColor);
      macdLegend.innerHTML = `${macdLegend.dataset.name ?? ""}`
        + `<span style="color:${legendColor(config.macd.difColor)}">DIF ${fmt4(point.dif)}</span>`
        + `<span style="color:${legendColor(config.macd.deaColor)}">DEA ${fmt4(point.dea)}</span>`
        + `<span${histColor ? ` style="color:${histColor}"` : ""}>MACD ${fmt4(histogram)}</span>`;
    }
    const stochLegend = paneLegendRefs.current[1];
    if (stochLegend) {
      const point = indicators.stoch[index];
      stochLegend.innerHTML = `${stochLegend.dataset.name ?? ""}`
        + `<span style="color:${legendColor(config.stoch.kColor)}">%K ${fmt2(point.k)}</span>`
        + `<span style="color:${legendColor(config.stoch.dColor)}">%D ${fmt2(point.d)}</span>`;
    }
    const kdjLegend = paneLegendRefs.current[2];
    if (kdjLegend) {
      const point = indicators.kdj[index];
      kdjLegend.innerHTML = `${kdjLegend.dataset.name ?? ""}`
        + `<span style="color:${legendColor(config.kdj.kColor)}">K ${fmt2(point.k)}</span>`
        + `<span style="color:${legendColor(config.kdj.dColor)}">D ${fmt2(point.d)}</span>`
        + `<span style="color:${legendColor(config.kdj.jColor)}">J ${fmt2(point.j)}</span>`;
    }
  };
  const clearCrosshair = () => {
    signalViewRef.current?.setPointer(null);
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
    const trend = trendRef.current;
    const { macd, stoch, kdj } = indicatorPanesRef.current;
    if (symbolRef.current) collect?.(symbolRef.current, intervalRef.current, candles, closedThroughRef.current, tail);
    const indicators = buildChartIndicators(candles, config, trend);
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
      if (markersRef.current.length) signalSeriesRef.current?.update(signalMarkerPoint(candle));
      emaRefs.current.forEach((series, index) => series?.update(linePoint(times[last], emaValues[index][last])));
      bollUpRef.current?.update(linePoint(times[last], indicators.boll[last].upper));
      bollMidRef.current?.update(linePoint(times[last], indicators.boll[last].mid));
      bollLowRef.current?.update(linePoint(times[last], indicators.boll[last].lower));
      stLineRef.current?.update(stLinePoint(last));
      bandRef.current?.update(bandPoint(last));
      macd?.hist.update(macdPoint(last));
      macd?.dif.update(linePoint(times[last], indicators.macd[last].dif));
      macd?.dea.update(linePoint(times[last], indicators.macd[last].dea));
      stoch?.k.update(linePoint(times[last], indicators.stoch[last].k));
      stoch?.d.update(linePoint(times[last], indicators.stoch[last].d));
      kdj?.k.update(linePoint(times[last], indicators.kdj[last].k));
      kdj?.d.update(linePoint(times[last], indicators.kdj[last].d));
      kdj?.j.update(linePoint(times[last], indicators.kdj[last].j));
      if (!crosshairActiveRef.current) refreshLegends(last);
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
      series?.applyOptions({ color: config.ema.colors[index], visible: config.ema.enabled });
    });
    bollUpRef.current?.setData(lineData(times, indicators.boll.map((point) => point.upper)));
    bollMidRef.current?.setData(lineData(times, indicators.boll.map((point) => point.mid)));
    bollLowRef.current?.setData(lineData(times, indicators.boll.map((point) => point.lower)));
    bollUpRef.current?.applyOptions({ color: config.boll.upColor, visible: config.boll.enabled });
    bollMidRef.current?.applyOptions({ color: config.boll.midColor, visible: config.boll.enabled });
    bollLowRef.current?.applyOptions({ color: config.boll.lowColor, visible: config.boll.enabled });
    stLineConfigRef.current.upColor = trend.upColor;
    stLineConfigRef.current.downColor = trend.downColor;
    stLineRef.current?.setData(times.map((_, index) => stLinePoint(index)));
    stLineRef.current?.applyOptions({ visible: trend.enabled });
    bandConfigRef.current.fillUpColor = trend.fillUpColor;
    bandConfigRef.current.fillDownColor = trend.fillDownColor;
    bandConfigRef.current.fillOpacity = trend.fillOpacity;
    bandRef.current?.setData(times.map((_, index) => bandPoint(index)));
    bandRef.current?.applyOptions({ visible: trend.enabled });
    if (signalViewRef.current) {
      signalViewRef.current.setMarkers(markersRef.current);
      signalSeriesRef.current?.setData(candles.map(signalMarkerPoint));
      signalSeriesRef.current?.applyOptions({ visible: markersRef.current.length > 0 });
    }
    macdConfigRef.current.upColor = config.macd.upColor;
    macdConfigRef.current.downColor = config.macd.downColor;
    macdConfigRef.current.zeroColor = t.zero;
    macd?.hist.setData(times.map((_, index) => macdPoint(index)));
    macd?.dif.setData(lineData(times, indicators.macd.map((point) => point.dif)));
    macd?.dea.setData(lineData(times, indicators.macd.map((point) => point.dea)));
    macd?.dif.applyOptions({ color: config.macd.difColor });
    macd?.dea.applyOptions({ color: config.macd.deaColor });
    stoch?.k.setData(lineData(times, indicators.stoch.map((point) => point.k)));
    stoch?.d.setData(lineData(times, indicators.stoch.map((point) => point.d)));
    stoch?.k.applyOptions({ color: config.stoch.kColor });
    stoch?.d.applyOptions({ color: config.stoch.dColor });
    kdj?.j.setData(lineData(times, indicators.kdj.map((point) => point.j)));
    kdj?.d.setData(lineData(times, indicators.kdj.map((point) => point.d)));
    kdj?.k.setData(lineData(times, indicators.kdj.map((point) => point.k)));
    kdj?.k.applyOptions({ color: config.kdj.kColor });
    kdj?.d.applyOptions({ color: config.kdj.dColor });
    kdj?.j.applyOptions({ color: config.kdj.jColor });
    syncPositionLines(positionRef.current, candles[last].close);
    setAxisW(chart.priceScale("right", 0).width());
    refreshLegends(last);
    if (resetView || (viewModeRef.current === "auto" && !preserveView)) {
      chart.timeScale().setVisibleLogicalRange(autoRange(candles.length));
    }
    // 最后执行信号定位，避免上面的默认视口把目标 K 线覆盖回最新。
    revealMarkersRef.current?.();
  }, [collect]);

  // 每次点击只定位一次；异步请求由币种／周期世代与点击身份共同隔离。
  const markerRevealDoneRef = useRef<string | null>(null);
  const markerRevealFailedRef = useRef<string | null>(null);
  const markerBackfillRef = useRef<string | null>(null);
  const revealMarkers = useCallback(() => {
    const chart = chartRef.current;
    const request = focusRequestRef.current;
    const candles = candlesRef.current;
    if (!chart || !request.identity || request.time === null || !candles.length || candlesLoadingRef.current
      || candlesSymbolRef.current !== request.symbol || intervalRef.current !== request.interval
      || markerRevealDoneRef.current === request.identity || markerRevealFailedRef.current === request.identity
      || markerBackfillRef.current === request.identity) return;
    const width = intervalSeconds[request.interval];
    const activeHistory = historyOverlayRef.current;
    const isHistoryFocus = !!activeHistory && activeHistory.symbol === request.symbol
      && request.identity.endsWith(`:${activeHistory.focusKey}`);
    const rangeFor = (items: Candle[]) => {
      if (isHistoryFocus && activeHistory) {
        const spanRange = historyOverlayVisibleRange(items, activeHistory, width, autoVisibleBars());
        if (spanRange) return spanRange;
      }
      const index = signalCandleIndex(items, request.time!, width);
      return index < 0 ? null : signalFocusRange(index, autoVisibleBars());
    };
    const centerOn = (range: { from: number; to: number }) => {
      if (chartRef.current !== chart || focusRequestRef.current.identity !== request.identity) return;
      viewModeRef.current = "manual";
      setViewMode("manual");
      viewModeApplyRef.current("manual");
      chart.priceScale("right", 0).applyOptions({ autoScale: true });
      chart.timeScale().setVisibleLogicalRange(range);
      markerRevealDoneRef.current = request.identity;
      setSignalFocusStatus("idle");
      request.onSignalFocused?.();
    };
    const range = rangeFor(candles);
    if (range) { centerOn(range); return; }
    const gen = loadGenRef.current;
    focusControllerRef.current?.abort();
    const controller = new AbortController();
    focusControllerRef.current = controller;
    markerBackfillRef.current = request.identity;
    // 定位在途也属于手动查看；“自动”可随时取消定位并留在最新行情。
    viewModeRef.current = "manual";
    setViewMode("manual");
    viewModeApplyRef.current("manual");
    setSignalFocusStatus("loading");
    const isCurrent = () => !controller.signal.aborted && chartRef.current === chart && gen === loadGenRef.current
      && focusRequestRef.current.identity === request.identity;
    void (async () => {
      try {
        const load = (limit: number, before: number) => getKlines(request.symbol, request.interval, limit,
          AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]), before);
        const history = await fetchSignalWindow(request.time!, width, load, controller.signal);
        if (!isCurrent()) return;
        const range = rangeFor(history);
        if (!range) { markerRevealFailedRef.current = request.identity; setSignalFocusStatus("missing"); return; }
        // 历史定位窗口独立于最新行情缓存；实时行情不能把历史视口拉回当前。
        historicalWindowRef.current = true;
        hasMoreRef.current = history.length >= HISTORY_LIMIT;
        loadGenRef.current += 1;
        candlesRef.current = history;
        renderData(history, false, false, true);
        centerOn(range);
      } catch {
        if (isCurrent()) { markerRevealFailedRef.current = request.identity; setSignalFocusStatus("error"); }
      } finally {
        if (markerBackfillRef.current === request.identity) markerBackfillRef.current = null;
        if (focusControllerRef.current === controller) focusControllerRef.current = null;
      }
    })();
  }, [isReplay, renderData]);
  const revealMarkersRef = useRef(revealMarkers);
  revealMarkersRef.current = revealMarkers;

  useEffect(() => {
    focusControllerRef.current?.abort();
    focusControllerRef.current = null;
    markerBackfillRef.current = null;
    markerRevealDoneRef.current = null;
    markerRevealFailedRef.current = null;
    setSignalFocusStatus("idle");
    return () => { focusControllerRef.current?.abort(); };
  }, [focusIdentity]);

  useEffect(() => {
    markersRef.current = alignedMarkers;
    signalViewRef.current?.setMarkers(alignedMarkers);
    const series = signalSeriesRef.current;
    series?.applyOptions({ visible: alignedMarkers.length > 0 });
    const candles = candlesRef.current;
    if (series && alignedMarkers.length) series.setData(candles.map(signalMarkerPoint));
    revealMarkersRef.current?.();
  }, [alignedMarkers, focusIdentity]);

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
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.06, bottom: 0.06 } },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: RIGHT_OFFSET, minBarSpacing: 0.5 },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { visible: false, labelVisible: false }, horzLine: { visible: false, labelVisible: false } },
      localization: { locale: "zh-CN" },
    });
    chartRef.current = chart;
    if (import.meta.env.DEV) (window as unknown as { __chart?: IChartApi }).__chart = chart;

    // 自定义系列绘制时读实时可见范围，避免陈旧 visibleRange 造成左拖堆积／右侧缺柱。
    const liveRange = () => chartRef.current?.timeScale().getVisibleLogicalRange() ?? null;
    bandConfigRef.current.visibleRange = liveRange;
    macdConfigRef.current.visibleRange = liveRange;
    stLineConfigRef.current.visibleRange = liveRange;
    const bandView = createSupertrendBandView(bandConfigRef.current);
    bandRef.current = chart.addCustomSeries(bandView.view, { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: () => visiblePriceScale(bandView.visiblePriceRange()) }, 0);
    candleRef.current = chart.addSeries(CandlestickSeries, {
      upColor: t.up, downColor: t.down, borderVisible: false, wickUpColor: t.up, wickDownColor: t.down, ...NO_CROSSHAIR_MARKER,
      lastValueVisible: isReplayRef.current,
      priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: limitAutoscale,
    });
    // 每次画布绘制都是最终价格刻度；借此同步 DOM 交易线，覆盖范围事件之外的重算。
    const tradeSyncRenderer = { draw: () => layoutPosLabelsRef.current() };
    const tradeSyncView = { renderer: () => tradeSyncRenderer };
    candleRef.current.attachPrimitive({ paneViews: () => [tradeSyncView] } as ISeriesPrimitive<ChartTime>);
    emaRefs.current = [0, 1, 2].map(() => chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT }));
    // 布林带：下轨先加、上轨后加，上轨绘制在最上层；中轨在中间。
    bollLowRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT });
    bollMidRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT });
    bollUpRef.current = chart.addSeries(LineSeries, { lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT });
    const stLineView = createSupertrendLineView(stLineConfigRef.current);
    stLineRef.current = chart.addCustomSeries(stLineView.view, { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: () => visiblePriceScale(stLineView.visiblePriceRange()) }, 0);
    const signalView = createSignalMarkerView({ visibleRange: liveRange, onHover: setSignalHover });
    signalViewRef.current = signalView;
    // Fit stacked triangles at both extremes, accounting for the chart's existing margins.
    const signalScale: AutoscaleInfoProvider = () => {
      const range = signalView.visiblePriceRange();
      const info = visiblePriceScale(range);
      if (!info || !range) return info;
      const height = chart.panes()[0].getHeight();
      const { top, bottom } = chart.priceScale("right", 0).options().scaleMargins;
      const extra = (extent: number, margin: number) => Math.min(height * .25, Math.max(0, extent + 5 - margin * height));
      return { ...info, margins: {
        above: range.above ? extra(range.above, top) : 0,
        below: range.below ? extra(range.below, bottom) : 0,
      } };
    };
    signalSeriesRef.current = chart.addCustomSeries(signalView.view, { priceLineVisible: false, lastValueVisible: false, ...NO_CROSSHAIR_MARKER, priceFormat: MAIN_PRICE_FORMAT, autoscaleInfoProvider: signalScale, visible: markersRef.current.length > 0 }, 0);
    // Pane separator drags do not resize the chart container. Keep every main
    // pane overlay clipped to the actual pane after those drags.
    const mainPaneObserver = new ResizeObserver(() => {
      if (chartRef.current !== chart) return;
      setMainPaneHeight(chart.panes()[0]?.getHeight() ?? 0);
      scheduleLayoutPosLabels();
      setChartTick((t) => t + 1);
    });
    const mainPaneElement = chart.panes()[0]?.getHTMLElement();
    if (mainPaneElement) mainPaneObserver.observe(mainPaneElement);
    const resizeObserver = new ResizeObserver(() => {
      if (!chartRef.current) return;
      tradeContainerWidthRef.current = container.clientWidth;
      setMainPaneHeight(chartRef.current.panes()[0]?.getHeight() ?? 0);
      setAxisW(chartRef.current.priceScale("right", 0).width());
      if (viewModeRef.current === "auto" && candlesRef.current.length) {
        chartRef.current.timeScale().setVisibleLogicalRange(autoRange(candlesRef.current.length));
      }
      scheduleLayoutPosLabels();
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
      signalView.setPointer(null);
      if ((event.target as HTMLElement).closest(".kline-click-menu")) return;
      setClickMenu(null);
      const rect = container.getBoundingClientRect();
      const axisWidth = chart.priceScale("right", 0).width();
      if (event.defaultPrevented || viewModeRef.current !== "manual" || event.button !== 0) return;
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
      scheduleLayoutPosLabels();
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
      if ((event.target as HTMLElement).closest(".kline-click-menu")) return;
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const height = chart.panes()[0]?.getHeight() ?? 0;
      const width = rect.width - chart.priceScale("right", 0).width();
      // 附图、时间轴和价格标尺不属于主图绘图区。
      if (x < 0 || x >= width || y < 0 || y >= height) { setClickMenu(null); return; }
      // 复制语义＝鼠标所处横线价格，非最新市价。
      const pRaw = candleRef.current?.coordinateToPrice(y) ?? null;
      setClickMenu({
        x,
        y,
        price: pRaw === null ? null : Number(pRaw),
      });
    };
    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("pointerup", onPointerUp);
    let pageCheckFrame = 0;
    const checkPageEdge = () => {
      pageCheckFrame = 0;
      const visible = chart.timeScale().getVisibleLogicalRange();
      if (visible && visible.from < PRELOAD_BARS_THRESHOLD) void loadOlderRef.current();
    };
    const onRange = (range: { from: number; to: number } | null) => {
      // setData 会先报告旧视口，定位和缩放在下一帧才生效。绘制后再按实际左边界决定是否翻页。
      if (range && range.from < PRELOAD_BARS_THRESHOLD && !pageCheckFrame) {
        pageCheckFrame = requestAnimationFrame(() => {
          pageCheckFrame = requestAnimationFrame(checkPageEdge);
        });
      }
      scheduleLayoutPosLabels();
      setChartTick((t) => t + 1);
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(onRange);
    // 自绘十字线：round 取整＝越过两根中轴线中点即跳下一根（库 ceil 需到中心才跳）。
    const onCrosshairMove = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest(".kline-click-menu")) return;
      if (event.target instanceof Element && event.target.closest(".chart-signal-row")) {
        if (crosshairActiveRef.current) clearCrosshair();
        return;
      }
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
      const gridData = candlesRef.current;
      const idx = Math.round(logical);
      let time = 0;
      if (gridData.length) {
        if (idx >= 0 && idx < gridData.length) time = Number(gridData[idx].time);
        else {
          const lastIdx = gridData.length - 1;
          const lastTime = Number(gridData[lastIdx].time);
          const interval = intervalSeconds[intervalRef.current];
          time = lastTime + (idx - lastIdx) * interval;
        }
      }
      const panes = api.panes();
      let pane: "main" | "macd" | "oscillator" = "main";
      let price: number | null = null;
      for (let i = 0; i < panes.length; i += 1) {
        const paneApi = panes[i];
        if (!paneApi) continue;
        const paneEl = paneApi.getHTMLElement();
        if (!paneEl) continue;
        const paneRect = paneEl.getBoundingClientRect();
        if (event.clientY >= paneRect.top && event.clientY <= paneRect.bottom) {
          pane = i === 0 ? "main" : paneApi === indicatorPanesRef.current.macd?.hist.getPane() ? "macd" : "oscillator";
          const series = i === 0 ? candle : paneApi.getSeries()[0];
          price = series ? series.coordinateToPrice(event.clientY - paneRect.top) : null;
          break;
        }
      }
      if (price === null) { clearCrosshair(); return; }
      signalView.setPointer(pane === "main" && !event.buttons && event.target instanceof Node && container.contains(event.target)
        ? { x, y } : null);
      crosshairActiveRef.current = true;
      refreshLegends(idx);
      setCrosshair({ x: barX, y, price, pane, time });
    };
    const onCrosshairLeave = () => clearCrosshair();
    const stopCrosshairInput = listenChartPointer("move", onCrosshairMove);
    const stopSeparatorResize = attachPaneSeparatorResize(container, chart, () => {
      setMainPaneHeight(chart.panes()[0]?.getHeight() ?? 0);
      scheduleLayoutPosLabels();
    });
    document.addEventListener("mouseleave", onCrosshairLeave);
    window.addEventListener("blur", onCrosshairLeave);
    return () => {
      stopCrosshairInput();
      stopSeparatorResize();
      document.removeEventListener("mouseleave", onCrosshairLeave);
      window.removeEventListener("blur", onCrosshairLeave);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("pointerup", onPointerUp);
      cancelAnimationFrame(pageCheckFrame);
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRange);
      resizeObserver.disconnect();
      mainPaneObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      bandRef.current = null;
      candleRef.current = null;
      emaRefs.current = [null, null, null];
      bollUpRef.current = bollMidRef.current = bollLowRef.current = null;
      stLineRef.current = null;
      paneLegendRefs.current = [null, null, null];
      posLineRefs.current.clear();
      posAxisRefs.current.clear();
      posLabelRefs.current.clear();
      labelPriceRefs.current.clear();
      tradeLayerNodeRef.current = null;
      indicatorPanesRef.current = {};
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
    trendRef.current = displayedTrend;
    const chart = chartRef.current;
    if (!chart) return;
    const changed = syncIndicatorPanes(chart, indicatorPanesRef.current, settings, macdConfigRef.current);
    if (changed) {
      signalViewRef.current?.setPointer(null);
      crosshairActiveRef.current = false;
      setCrosshair(null);
    }
    if (candlesRef.current.length) renderData(candlesRef.current, false, false, true);
    // Chart widgets are reconciled on the next frame and may reuse an old pane's DOM row.
    const frame = requestAnimationFrame(() => {
      const { macd, stoch, kdj } = indicatorPanesRef.current;
      const legendSpecs = [
        { key: "macd", pane: macd?.hist.getPane(), text: `MACD(${settings.macd.fast},${settings.macd.slow},${settings.macd.signal})` },
        { key: "stoch", pane: stoch?.k.getPane(), text: `StochRSI(${settings.stoch.rsi},${settings.stoch.stoch},${settings.stoch.k},${settings.stoch.d})` },
        { key: "kdj", pane: kdj?.k.getPane(), text: `KDJ(${settings.kdj.period},${settings.kdj.k},${settings.kdj.d})` },
      ] as const;
      const controls: PaneControlHost[] = [];
      legendSpecs.forEach((spec, index) => {
        // getHTMLElement 返回 tr，不能挂绝对定位子节点；取 pane 画布的 relative 容器。
        const host = spec.pane?.getHTMLElement()?.querySelector("canvas")?.parentElement ?? null;
        const previous = paneLegendRefs.current[index];
        if (!host) {
          previous?.remove();
          paneLegendRefs.current[index] = null;
          return;
        }
        const legend = previous ?? document.createElement("div");
        if (legend.parentElement !== host) {
          legend.className = "pane-legend";
          host.appendChild(legend);
          paneLegendRefs.current[index] = legend;
        }
        legend.dataset.name = spec.text;
        controls.push({ key: spec.key, element: host });
      });
      setPaneControls(controls);
      refreshLegends(candlesRef.current.length - 1);
      setAxisW(chart.priceScale("right", 0).width());
      setMainPaneHeight(chart.panes()[0]?.getHeight() ?? 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [settings, displayedTrend, renderData]);

  useEffect(() => {
    if (isReplayRef.current || hydrating || !chartRef.current) return;
    let active = true;
    symbolRef.current = symbol;
    intervalRef.current = selectedInterval;
    hasMoreRef.current = true;
    candlesLoadingRef.current = true;
    focusControllerRef.current?.abort();
    focusControllerRef.current = null;
    markerBackfillRef.current = null;
    historicalWindowRef.current = false;
    if (markerRevealFailedRef.current !== focusRequestRef.current.identity) setSignalFocusStatus("idle");
    loadGenRef.current += 1;
    closedThroughRef.current = 0;
    tickDirRef.current = 1;
    // 切币必须恢复价格轴 autoScale：手动竖向拖动/轴缩放会冻结旧币价格窗，
    // 不恢复则新币蜡烛落在窗外＝"切换后空白"，点自动才出来。
    chartRef.current.panes().forEach((_, index) => chartRef.current?.priceScale("right", index).applyOptions({ autoScale: true }));
    const controller = new AbortController();
    const cached = getCachedKlines(cacheSymbol, selectedInterval);
    candlesSymbolRef.current = null;
    const nowSec = Date.now() / 1000;
    const cacheOk = isCacheFreshForInstantPaint(cached, selectedInterval, nowSec, HISTORY_LIMIT);
    let hydratedFromCache = Boolean(cacheOk);
    let syncBadgeTimer: ReturnType<typeof setTimeout> | undefined;
    const armSyncBadge = () => {
      if (syncBadgeTimer) clearTimeout(syncBadgeTimer);
      syncBadgeTimer = setTimeout(() => {
        if (active && candlesLoadingRef.current) setSyncState("syncing");
      }, 300);
    };
    setSyncState("idle");
    if (cacheOk && cached) {
      const initial = cached.slice(-HISTORY_LIMIT);
      candlesRef.current = initial;
      candlesSymbolRef.current = symbol;
      viewModeRef.current = "auto";
      setViewMode("auto");
      renderData(initial, true);
      setStatus("ready");
      armSyncBadge();
    } else {
      setStatus("loading");
      void getPersistedKlines(cacheSymbol, selectedInterval).then((disk) => {
        if (!active || !candlesLoadingRef.current || !disk) return;
        if (!isCacheFreshForInstantPaint(disk, selectedInterval, Date.now() / 1000, HISTORY_LIMIT)) return;
        const initial = disk.slice(-HISTORY_LIMIT);
        hydratedFromCache = true;
        candlesRef.current = initial;
        candlesSymbolRef.current = symbol;
        viewModeRef.current = "auto";
        setViewMode("auto");
        renderData(initial, true);
        setStatus("ready");
        armSyncBadge();
      });
    }
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const fetchHistory = (attemptNo: number) => {
      // 后端同步线程队列可能挂起请求：每 attempt 12s 超时，超时/瞬断均退避重试保留蒙层。
      let guardTimer: ReturnType<typeof setTimeout> | undefined;
      const guard = new Promise<never>((_, reject) => { guardTimer = setTimeout(() => reject(new Error("kline-attempt-timeout")), 12000); });
      Promise.race([getKlines(symbol, selectedInterval, HISTORY_LIMIT, controller.signal), guard]).then((candles) => {
        if (guardTimer) clearTimeout(guardTimer);
        if (!active) return;
        if (!candles.length) {
          // 冷币首请求后端可能先回空表＋historyPending（异步修复）：保留蒙层退避重试，不渲染空、不缓存空。
          if (attemptNo < 6) retryTimer = setTimeout(() => fetchHistory(attemptNo + 1), 1200 * (attemptNo + 1));
          else if (hydratedFromCache) { candlesLoadingRef.current = false; setSyncState("stale"); }
          else setStatus("error");
          return;
        }
        if (syncBadgeTimer) { clearTimeout(syncBadgeTimer); syncBadgeTimer = undefined; }
        putCachedKlines(cacheSymbol, selectedInterval, candles);
        candlesRef.current = candles;
        candlesSymbolRef.current = symbol;
        candlesLoadingRef.current = false;
        setSyncState("idle");
        if (!hydratedFromCache) {
          viewModeRef.current = "auto";
          setViewMode("auto");
        }
        renderData(candles, !hydratedFromCache);
        setStatus("ready");
        // 首屏 autoSize／面板比例稳定后强制重绘一次，消除自定义系列首屏残影。
        requestAnimationFrame(() => { if (active) renderData(candlesRef.current, false); });
      }).catch((error: unknown) => {
        if (guardTimer) clearTimeout(guardTimer);
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (attemptNo < 6) retryTimer = setTimeout(() => fetchHistory(attemptNo + 1), 1200 * (attemptNo + 1));
        else {
          if (syncBadgeTimer) { clearTimeout(syncBadgeTimer); syncBadgeTimer = undefined; }
          candlesLoadingRef.current = false;
          if (hydratedFromCache) setSyncState("stale");
          else setStatus("error");
        }
      });
    };
    fetchHistory(0);
    let tickPending = false;
    const scheduleTail = () => {
      if (tickPending) return;
      tickPending = true;
      window.setTimeout(() => {
        tickPending = false;
        if (active && !historicalWindowRef.current && candlesSymbolRef.current === symbol && candlesRef.current.length) renderData(candlesRef.current, false, true);
      }, 120);
    };
    let needsRecovery = false;
    const unsubscribe = marketRealtime.subscribe({ symbol, interval: selectedInterval, handler: (event) => {
      if (!active || historicalWindowRef.current || candlesSymbolRef.current !== symbol) return;
      if (chartKey === "equityChart" && event.type === "disconnected") needsRecovery = true;
      if (needsRecovery && (event.type === "kline" || event.type === "ticker")) {
        needsRecovery = false;
        setAttempt(value => value + 1);
        return;
      }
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
    return () => { active = false; controller.abort(); unsubscribe(); if (retryTimer) clearTimeout(retryTimer); if (syncBadgeTimer) clearTimeout(syncBadgeTimer); };
  }, [hydrating, symbol, selectedInterval, attempt, renderData]);

  const replayStateRef = useRef<{ key: string; count: number }>({ key: "", count: 0 });
  useEffect(() => {
    if (!isReplay || !chartRef.current) return;
    symbolRef.current = symbol;
    intervalRef.current = selectedInterval;
    hasMoreRef.current = false;
    if (replayLoading) {
      candlesLoadingRef.current = true;
      setStatus("loading");
      return;
    }
    if (replayError) {
      candlesLoadingRef.current = false;
      setStatus("error");
      return;
    }
    const list = replayCandles ? [...replayCandles] : [];
    if (!list.length) {
      candlesLoadingRef.current = false;
      setStatus("loading");
      return;
    }
    const nextKey = replayKey ?? `${symbol}|${selectedInterval}`;
    const sameSegment = replayStateRef.current.key === nextKey;
    const stepForward = sameSegment && list.length === replayStateRef.current.count + 1 && candlesRef.current.length > 0;
    replayStateRef.current = { key: nextKey, count: list.length };
    candlesSymbolRef.current = symbol;
    candlesLoadingRef.current = false;
    candlesRef.current = list;
    closedThroughRef.current = list[list.length - 1]?.time ?? 0;
    if (!sameSegment) {
      chartRef.current.panes().forEach((_, index) => chartRef.current?.priceScale("right", index).applyOptions({ autoScale: true }));
      viewModeRef.current = "auto";
      setViewMode("auto");
      renderData(list, true);
    } else if (stepForward) {
      renderData(list, false, true);
      if (viewModeRef.current === "auto") {
        chartRef.current.timeScale().setVisibleLogicalRange(autoRange(list.length));
      }
    } else {
      renderData(list, false, false, true);
    }
    setStatus("ready");
  }, [isReplay, symbol, selectedInterval, replayCandles, replayKey, replayLoading, replayError, renderData]);

  // 向左滚到历史边缘时补载更早 K 线（beforeOpenTime 分页），视口保持不跳。
  const loadOlder = useCallback(async () => {
    if (isReplay) return;
    const chart = chartRef.current;
    const symbol = symbolRef.current;
    const gen = loadGenRef.current;
    const focusIdentity = focusRequestRef.current.identity;
    if (!chart || !symbol || candlesLoadingRef.current || candlesSymbolRef.current !== symbol
      || pagingGenerationRef.current === gen || !hasMoreRef.current) return;
    if (focusIdentity && markerRevealDoneRef.current !== focusIdentity && markerRevealFailedRef.current !== focusIdentity) return;
    const current = candlesRef.current;
    if (!current.length || current.length >= 3000) { hasMoreRef.current = false; return; }
    pagingGenerationRef.current = gen;
    try {
      const older = await getKlines(symbol, intervalRef.current, OLDER_PAGE_LIMIT, undefined, current[0].time * 1000);
      // 切币/切周期/刷新会推进世代：跨世代补载必须丢弃，否则旧币历史混入新币并污染缓存。
      if (gen !== loadGenRef.current || symbolRef.current !== symbol || chartRef.current !== chart
        || focusRequestRef.current.identity !== focusIdentity || candlesRef.current[0]?.time !== current[0].time) return;
      const fresh = older.filter((candle) => candle.time < current[0].time);
      if (older.length < OLDER_PAGE_LIMIT) hasMoreRef.current = false;
      if (!fresh.length) return;
      const prev = chart.timeScale().getVisibleLogicalRange();
      const merged = [...fresh, ...candlesRef.current];
      candlesRef.current = merged;
      const targetCacheSymbol = chartKey === "chart" ? symbol : `${chartKey}:${symbol}`;
      if (!historicalWindowRef.current) putCachedKlines(targetCacheSymbol, intervalRef.current, merged);
      renderData(merged, false, false, true);
      if (prev) chart.timeScale().setVisibleLogicalRange({ from: prev.from + fresh.length, to: prev.to + fresh.length });
    } catch { /* 保留现有历史，下次滚动再试 */ }
    finally { if (pagingGenerationRef.current === gen) pagingGenerationRef.current = null; }
  }, [chartKey, isReplay, renderData]);
  loadOlderRef.current = loadOlder;

  function resetView() {
    focusControllerRef.current?.abort();
    focusControllerRef.current = null;
    markerBackfillRef.current = null;
    markerRevealFailedRef.current = null;
    markerRevealDoneRef.current = focusRequestRef.current.identity;
    setSignalFocusStatus("idle");
    if (historicalWindowRef.current) {
      historicalWindowRef.current = false;
      setAttempt((value) => value + 1);
    }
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
    if (isReplay) { onReplayRetry?.(); return; }
    if (refreshing) return;
    setRefreshing(true);
    focusControllerRef.current?.abort();
    focusControllerRef.current = null;
    markerBackfillRef.current = null;
    markerRevealDoneRef.current = focusRequestRef.current.identity;
    historicalWindowRef.current = false;
    setSignalFocusStatus("idle");
    loadGenRef.current += 1;
    const gen = loadGenRef.current;
    const isCurrent = () => gen === loadGenRef.current && symbolRef.current === symbol && intervalRef.current === selectedInterval;
    closedThroughRef.current = 0;
    try {
      const candles = await getKlines(symbol, selectedInterval, HISTORY_LIMIT);
      if (!isCurrent()) return;
      if (!candles.length) { candlesLoadingRef.current = false; setStatus("error"); return; }
      putCachedKlines(cacheSymbol, selectedInterval, candles);
      candlesRef.current = candles;
      candlesSymbolRef.current = symbol;
      candlesLoadingRef.current = false;
      renderData(candles, true);
      // 刷新＝完整重置：模式回自动、价格轴 autoScale、视口回自动留白。
      resetView();
      setStatus("ready");
    } catch {
      if (isCurrent()) { candlesLoadingRef.current = false; setStatus("error"); }
    } finally {
      setRefreshing(false);
    }
  }

  const toggleViewMode = () => {
    if (viewMode === "auto") {
      viewModeRef.current = "manual";
      setViewMode("manual");
      viewModeApplyRef.current("manual");
    } else {
      viewModeApplyRef.current("auto");
      resetView();
    }
  };

  const openAiGemConfig = () => {
    setAiGemDraft(aiGemUrl);
    setAiGemError("");
    setAiDialogOpen(true);
  };

  const buildScreenshotPayload = (): { lastPriceText?: string; summary?: ChartScreenshotSummary } => {
    const candles = candlesRef.current;
    const lastCandle = candles[candles.length - 1];
    const lastPriceText = lastCandle ? priceScaleFormatter(lastCandle.close) : undefined;
    const ind = indicatorsRef.current;
    const idx = ind && ind.times.length ? ind.times.length - 1 : -1;
    if (!lastCandle || !ind || idx < 0) return { lastPriceText };
    const fmtP = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "--" : priceScaleFormatter(v));
    const fmt4 = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "--" : v.toFixed(4));
    const fmt2 = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "--" : v.toFixed(2));
    const e21 = ind.ema21[idx];
    const e55 = ind.ema55[idx];
    const e144 = ind.ema144[idx];
    const emaSpreadPct = e21 != null && e144 != null && e144 > 0
      ? `${(Math.abs(e21 - e144) / e144 * 100).toFixed(2)}%`
      : undefined;
    const stPoint = ind.supertrend[idx];
    const st6 = stPoint?.direction != null && stPoint.value != null
      ? `${stPoint.direction === 1 ? "多" : "空"} ${fmtP(stPoint.value)}`
      : undefined;
    const bollPt = ind.boll[idx];
    const boll = bollPt && (bollPt.upper != null || bollPt.mid != null || bollPt.lower != null)
      ? `${fmtP(bollPt.upper)} / ${fmtP(bollPt.mid)} / ${fmtP(bollPt.lower)}`
      : undefined;
    const macdPt = ind.macd[idx];
    const macdText = macdPt
      ? `DIF ${fmt4(macdPt.dif)} DEA ${fmt4(macdPt.dea)} 柱 ${fmt4(macdPt.histogram)}`
      : undefined;
    const stochPt = ind.stoch[idx];
    const stochText = stochPt ? `%K ${fmt2(stochPt.k)} %D ${fmt2(stochPt.d)}` : undefined;
    const latestMarker = markersRef.current.reduce<(typeof markersRef.current)[number] | null>(
      (best, cur) => (!best || cur.time > best.time ? cur : best),
      null,
    );
    const latestSignal = latestMarker?.details?.signalType
      ? `${signalRule(latestMarker.details.signalType).name}(${latestMarker.details.direction === "long" ? "多" : "空"})`
      : undefined;
    return {
      lastPriceText,
      summary: {
        ohlc: {
          open: fmtP(lastCandle.open),
          high: fmtP(lastCandle.high),
          low: fmtP(lastCandle.low),
          close: fmtP(lastCandle.close),
        },
        ema21: fmtP(e21),
        ema55: fmtP(e55),
        ema144: fmtP(e144),
        emaSpreadPct,
        st6,
        boll,
        macd: macdText,
        stoch: stochText,
        latestSignal,
      },
    };
  };

  const runAiAnalyze = async (targetUrl?: string) => {
    const resolved = normalizeGeminiGemUrl(targetUrl ?? aiGemUrl);
    if (!resolved) {
      openAiGemConfig();
      return;
    }
    const chart = chartRef.current;
    const container = containerRef.current;
    if (!chart || !container) return;
    if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    try {
      const { lastPriceText, summary } = buildScreenshotPayload();
      await copyChartScreenshotToClipboard({
        chart,
        container,
        symbol,
        interval: selectedInterval,
        intervals: favoriteIntervals,
        theme,
        lastPriceText,
        summary,
      });
      const opened = window.open(resolved, "tradetools-gemini-ai");
      if (opened) opened.focus();
      setAiStatus(opened ? "ready" : "blocked");
    } catch {
      setAiStatus("error");
    }
    aiTimerRef.current = window.setTimeout(() => {
      setAiStatus("idle");
      aiTimerRef.current = null;
    }, 3200);
  };

  const saveAiGemConfig = (launchAfter: boolean) => {
    const trimmed = aiGemDraft.trim();
    if (!trimmed) {
      writeAiGemUrl("");
      setAiGemUrl(DEFAULT_AI_GEM_URL);
      setAiGemError("");
      setAiDialogOpen(false);
      return;
    }
    const normalized = normalizeGeminiGemUrl(trimmed);
    if (!normalized) {
      setAiGemError("请输入有效的 Gemini 链接（https://gemini.google.com/...）");
      return;
    }
    writeAiGemUrl(normalized);
    setAiGemUrl(normalized);
    setAiGemError("");
    setAiDialogOpen(false);
    if (launchAfter) void runAiAnalyze(normalized);
  };

  const copyKlineDataPack = async () => {
    if (!candlesRef.current.length) return;
    if (dataCopyTimerRef.current !== null) window.clearTimeout(dataCopyTimerRef.current);
    try {
      const text = formatKlineAiDataPack({
        symbol,
        interval: selectedInterval,
        candles: candlesRef.current,
        indicators: indicatorsRef.current,
        markers: markersRef.current,
        limit: 100,
      });
      await copyTextToClipboard(text);
      setDataCopyState("copied");
    } catch {
      setDataCopyState("error");
    }
    dataCopyTimerRef.current = window.setTimeout(() => {
      setDataCopyState("idle");
      dataCopyTimerRef.current = null;
    }, 1800);
  };

  const captureChartScreenshot = async () => {
    const chart = chartRef.current;
    const container = containerRef.current;
    if (!chart || !container) return;
    if (screenshotTimerRef.current !== null) window.clearTimeout(screenshotTimerRef.current);
    try {
      const { lastPriceText, summary } = buildScreenshotPayload();
      await copyChartScreenshotToClipboard({
        chart,
        container,
        symbol,
        interval: selectedInterval,
        intervals: favoriteIntervals,
        theme,
        lastPriceText,
        summary,
      });
      setScreenshotState("copied");
    } catch {
      setScreenshotState("error");
    }
    screenshotTimerRef.current = window.setTimeout(() => {
      setScreenshotState("idle");
      screenshotTimerRef.current = null;
    }, 1800);
  };

  const setIndicators = (next: IndicatorSettings) => setPreference((previous) => ({ ...previous, indicators: next }));
  const toggleIndicator = (patch: Partial<IndicatorSettings>) => setIndicators({ ...settings, ...patch });
  function selectTrend(factor: SupertrendFactor | null) {
    setPreference((previous) => {
      const indicators = mergeIndicatorSettings(previous.indicators);
      return { ...previous, indicators: {
        ...indicators,
        supertrend: { ...indicators.supertrend, enabled: factor === 6 },
        supertrend3: { ...indicators.supertrend3, enabled: factor === 3 },
      } };
    });
  }

  return (
    <>
      <div className="chart-toolbar">
        <div className="toolbar-left">
          <div className="timeframe-group" role="group" aria-label="时间周期">
            {favoriteIntervals.map((interval) => (
              <button key={interval} type="button" className={`timeframe ${selectedInterval === interval ? "active" : ""}`} aria-pressed={selectedInterval === interval} onClick={() => selectInterval(interval)}>
                {interval.toUpperCase()}
              </button>
            ))}
          </div>
          <span className="divider" aria-hidden="true" />
          <div className="chart-tool-group" role="group" aria-label="划线工具">
            <button type="button" className={`position-tool-trigger long ${activePositionTool === "long" ? "is-active" : ""}`} aria-label="多头测量" title="多头测量" aria-pressed={activePositionTool === "long"} disabled={status !== "ready"} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); setActiveLineTool(null); setActiveFibTool(false); setActivePositionTool((current) => current === "long" ? null : "long"); }}><TrendingUp size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className={`position-tool-trigger short ${activePositionTool === "short" ? "is-active" : ""}`} aria-label="空头测量" title="空头测量" aria-pressed={activePositionTool === "short"} disabled={status !== "ready"} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); setActiveLineTool(null); setActiveFibTool(false); setActivePositionTool((current) => current === "short" ? null : "short"); }}><TrendingDown size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className={`position-tool-trigger guide-line ${activeLineTool === "horizontal" ? "is-active" : ""}`} aria-label="横线工具" title="横线工具" aria-pressed={activeLineTool === "horizontal"} disabled={status !== "ready"} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); setActivePositionTool(null); setActiveFibTool(false); setActiveLineTool((current) => current === "horizontal" ? null : "horizontal"); }}><Minus size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className={`position-tool-trigger guide-line ${activeLineTool === "vertical" ? "is-active" : ""}`} aria-label="竖线工具" title="竖线工具" aria-pressed={activeLineTool === "vertical"} disabled={status !== "ready"} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); setActivePositionTool(null); setActiveFibTool(false); setActiveLineTool((current) => current === "vertical" ? null : "vertical"); }}><MoveVertical size={16} /></button>
            <span className="tool-sep" aria-hidden="true" />
            <button type="button" className={`position-tool-trigger fib ${activeFibTool ? "is-active" : ""}`} aria-label="斐波那契回撤" title="斐波那契回撤" aria-pressed={activeFibTool} disabled={status !== "ready"} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); setActivePositionTool(null); setActiveLineTool(null); setActiveFibTool((current) => !current); }}>
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <line x1="2" y1="3.5" x2="16" y2="3.5" />
                <line x1="2" y1="7.2" x2="16" y2="7.2" />
                <line x1="2" y1="10.8" x2="16" y2="10.8" />
                <line x1="2" y1="14.5" x2="16" y2="14.5" />
                <circle cx="5.2" cy="3.5" r="1.4" fill="currentColor" />
                <circle cx="12.8" cy="14.5" r="1.4" fill="currentColor" />
              </svg>
            </button>
            <span className="tool-sep" aria-hidden="true" />
            <button ref={clearBtnRef} type="button" className="chart-tool-clear" aria-label="一键清除所有划线工具" title="一键清除所有划线工具" disabled={status !== "ready"} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); if (clearConfirmOpen) setClearConfirmOpen(false); else setClearConfirmOpen(true); }}><svg width="16" height="16" viewBox="0 0 1024 1024" aria-hidden="true"><path d="M448 448H224a32 32 0 0 0-32 32v64a32 32 0 0 0 32 32h576a32 32 0 0 0 32-32v-64a32 32 0 0 0-32-32h-224V160a32 32 0 0 0-32-32h-64a32 32 0 0 0-32 32v288z m-64-64V128a64 64 0 0 1 64-64h128a64 64 0 0 1 64 64v256h192a64 64 0 0 1 64 64v128a64 64 0 0 1-64 64v256a64 64 0 0 1-64 64H256a64 64 0 0 1-64-64v-256a64 64 0 0 1-64-64v-128a64 64 0 0 1 64-64h192z m384 256H256v224a32 32 0 0 0 32 32h448a32 32 0 0 0 32-32v-224z m-96 64a32 32 0 0 1 32 32v160h-64v-160a32 32 0 0 1 32-32z m-128 64a32 32 0 0 1 32 32v96h-64v-96a32 32 0 0 1 32-32z m-128 64a32 32 0 0 1 32 32v32h-64v-32a32 32 0 0 1 32-32z" fill="currentColor" /></svg></button>
          </div>
        </div>
        {toolbarNote}
        <div className="toolbar-right">
          {tradeToggle}
          <div className="indicator-group" role="group" aria-label="指标开关">
            <button type="button" className="indicator-master" aria-label="指标设置" title="指标设置" aria-expanded={showSettings} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); setShowSettings(true); }}>
              <SlidersHorizontal size={13} /> 指标
            </button>
            {SUPERTREND_PROFILES.map(({ factor, key, label }) => {
              const active = activeTrend === factor;
              const { period, multiplier } = active ? displayedTrend : settings[key];
              return <button key={factor} type="button" className={`indicator-toggle ${active ? "active" : ""}`}
                title={`超级趋势 ${label} · ATR ${period} × ${multiplier}`} aria-pressed={active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => { e.currentTarget.blur(); selectTrend(active ? null : factor); }}>{label}</button>;
            })}
            <button type="button" className={`indicator-toggle ${settings.ema.enabled ? "active" : ""}`} aria-label="EMA 均线" title="EMA 均线开关" aria-pressed={settings.ema.enabled} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); toggleIndicator({ ema: { ...settings.ema, enabled: !settings.ema.enabled } }); }}>EMA</button>
            <button type="button" className={`indicator-toggle ${settings.boll.enabled ? "active" : ""}`} aria-label="布林带" title="布林带开关" aria-pressed={settings.boll.enabled} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); toggleIndicator({ boll: { ...settings.boll, enabled: !settings.boll.enabled } }); }}>BOLL</button>
            <button type="button" className={`indicator-toggle ${settings.macd.enabled ? "active" : ""}`} aria-label="MACD" title="MACD 开关" aria-pressed={settings.macd.enabled} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); toggleIndicator({ macd: { ...settings.macd, enabled: !settings.macd.enabled } }); }}>MACD</button>
            <button type="button" className={`indicator-toggle ${settings.stoch.enabled ? "active" : ""}`} aria-label="StochRSI" title="StochRSI 开关" aria-pressed={settings.stoch.enabled} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); toggleIndicator({ stoch: { ...settings.stoch, enabled: !settings.stoch.enabled } }); }}>RSI</button>
            <button type="button" className={`indicator-toggle ${settings.kdj.enabled ? "active" : ""}`} aria-label="KDJ" title="KDJ 开关" aria-pressed={settings.kdj.enabled} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.blur(); toggleIndicator({ kdj: { ...settings.kdj, enabled: !settings.kdj.enabled } }); }}>KDJ</button>
          </div>
          <button
            type="button"
            className={`insight-toggle kline-screenshot-btn kline-data-copy-btn${dataCopyState === "copied" ? " is-copied" : dataCopyState === "error" ? " is-error" : ""}`}
            aria-label={dataCopyState === "copied" ? "最近 100 根 K 线数据已存入剪贴板" : dataCopyState === "error" ? "数据写入剪贴板失败" : "复制最近 100 根 K 线与指标数据"}
            title={dataCopyState === "copied" ? "最近 100 根 K 线与指标数据已存入剪贴板，可直接粘贴" : dataCopyState === "error" ? "写入剪贴板失败，请检查权限" : "复制最近 100 根 K 线与指标数据到剪贴板"}
            disabled={status !== "ready"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => { e.currentTarget.blur(); void copyKlineDataPack(); }}
          >
            {dataCopyState === "copied" ? <Check size={15} aria-hidden="true" /> : <FileSpreadsheet size={15} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`insight-toggle kline-screenshot-btn${screenshotState === "copied" ? " is-copied" : screenshotState === "error" ? " is-error" : ""}`}
            aria-label={screenshotState === "copied" ? "截图已存入剪贴板" : screenshotState === "error" ? "截图失败" : "截图到剪贴板"}
            title={screenshotState === "copied" ? "截图已存入剪贴板，可直接粘贴" : screenshotState === "error" ? "截图失败，请检查剪贴板权限" : "截取 K 线、副图与时间周期到剪贴板"}
            disabled={status !== "ready"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => { e.currentTarget.blur(); void captureChartScreenshot(); }}
          >
            {screenshotState === "copied" ? <Check size={15} aria-hidden="true" /> : <Camera size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {tradeDrawer}
      <div className={`kline-stage${activePositionTool || activeLineTool || activeFibTool ? " is-drawing" : ""}`} data-chart-theme={theme} style={{ "--position-tool-main-height": mainPaneHeight > 0 ? `${mainPaneHeight}px` : "100%", "--kline-axis-width": `${axisW || 70}px` } as CSSProperties}>
        {clearConfirmOpen && createPortal(
          <div
            ref={clearConfirmRef}
            className="chart-clear-confirm"
            role="dialog"
            aria-label="确认清除所有划线工具"
            style={clearConfirmPos ? { top: `${clearConfirmPos.top}px`, left: `${clearConfirmPos.left}px` } : { visibility: "hidden" }}
          >
            <span>清除全部横线、竖线与测量工具？</span>
            <button type="button" className="is-danger" onClick={() => { setClearToolsTick((tick) => tick + 1); setClearConfirmOpen(false); }}>确认</button>
            <button type="button" onClick={() => setClearConfirmOpen(false)}>取消</button>
          </div>,
          document.body,
        )}
        {signalAlerts}
        {replayControls}
        <div className="kline-main-overlays">
          <div className="kline-studies">
            <div className="kline-summary">
              <div className="kline-symbol">
                <strong>{symbol.endsWith("USDT") ? <>{symbol.replace(/USDT$/, "")}<span>/USDT</span></> : symbol}</strong>
                {symbolQuote}
                {!isReplay && syncState === "syncing" && (
                  <span className="kline-sync-badge" role="status">
                    <span className="kline-sync-dot" aria-hidden="true" />
                    同步最新中…
                  </span>
                )}
                {!isReplay && syncState === "stale" && (
                  <button
                    type="button"
                    className="kline-sync-badge is-stale"
                    onClick={() => setAttempt((previous) => previous + 1)}
                  >
                    同步失败（非最新）· 重试
                  </button>
                )}
              </div>
              {signalControls && (
                <ChartSignalLegend
                  {...signalControls}
                  interval={selectedInterval}
                  onOpenStats={(id) => setStatsSignalType(id)}
                  onSwitchInterval={selectInterval}
                />
              )}
            </div>
          </div>
        </div>
        {showStochOverview && (() => {
          const dailyBars = selectedInterval === "1d" && intervalRef.current === "1d" && candlesSymbolRef.current === symbol
            && !historicalWindowRef.current ? candlesRef.current : undefined;
          const node = <StochOverview settings={settings} interval={selectedInterval} dailyBars={dailyBars} inPanel={Boolean(overviewTarget)} />;
          return overviewTarget ? createPortal(node, overviewTarget) : node;
        })()}
        {status === "loading" && <div className="kline-loading" role="status" aria-label="K 线加载中"><span className="kline-bars" aria-hidden="true"><i /><i /><i /><i /></span></div>}
        {status === "ready" && signalFocusStatus !== "idle" && <div className="chart-widget-notice" role="status">
          <p>{signalFocusStatus === "loading" ? "正在定位信号 K 线…" : signalFocusStatus === "missing" ? "暂未取得信号对应的 K 线" : "信号 K 线加载失败"}</p>
          {signalFocusStatus !== "loading" && <button className="chart-restore" type="button" onClick={() => { markerRevealFailedRef.current = null; revealMarkersRef.current?.(); }}>重试定位</button>}
        </div>}
        {status === "error" && <div className="chart-widget-notice chart-widget-error"><p role="status">{replayError || "K 线加载失败"}</p><button className="chart-restore" type="button" onClick={() => isReplay ? onReplayRetry?.() : setAttempt((previous) => previous + 1)}>重试</button></div>}
        <div ref={containerRef} className="kline-container" />
        {status === "ready" && statsSignalType && (
          <aside
            className="chart-signal-stats-panel"
            aria-label={`${signalRule(statsSignalType).name} 统计`}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
            onWheel={(event) => event.stopPropagation()}
          >
            <header className="chart-signal-stats-head">
              <strong>{signalRule(statsSignalType).name} · 统计</strong>
              <span className="chart-signal-stats-total">{statsItems.length}</span>
              <button
                type="button"
                className="chart-signal-stats-close"
                aria-label="关闭信号统计"
                onClick={() => setStatsSignalType(null)}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </header>
            <div className="chart-signal-stats-list">
              {statsItems.length === 0 ? (
                <p className="chart-signal-stats-empty">当前图表暂无匹配信号</p>
              ) : (
                statsItems.map((marker) => {
                  const dir = marker.details?.direction ?? "long";
                  const crossBars = marker.details?.crossBars;
                  const dt = new Date(marker.time * 1000);
                  const pad = (n: number) => String(n).padStart(2, "0");
                  const stamp = `${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
                  const active = localFocus?.time === marker.time;
                  return (
                    <button
                      key={`${marker.time}:${dir}`}
                      type="button"
                      className={`chart-signal-stats-row${active ? " is-active" : ""}`}
                      onClick={() => setLocalFocus({ time: marker.time, key: Date.now() })}
                    >
                      <span className={`chart-signal-stats-side ${dir === "long" ? "is-long" : "is-short"}`}>
                        {dir === "long" ? "多" : "空"}
                      </span>
                      <span className="chart-signal-stats-time">{stamp}</span>
                      {crossBars !== undefined && (
                        <span className="chart-signal-stats-bars is-fast">
                          {crossBars} 根
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}
        {status === "ready" && signalHover && !clickMenu && <SignalTooltip hit={signalHover} symbol={symbol} interval={signalInterval ?? selectedInterval} />}
        {paneControls.map(({ key, element }) => settings[key].enabled && createPortal(
          <>
            {(key === "macd" || key === "stoch") && (
              <button
                type="button"
                className={`pane-info-indicator${paneInfo?.key === key ? " is-open" : ""}`}
                aria-label={`${PANE_LABELS[key]} 指标说明`}
                onPointerDown={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => event.stopPropagation()}
                onMouseEnter={(event) => openPaneInfo(key, event.currentTarget)}
                onMouseLeave={scheduleClosePaneInfo}
                onFocus={(event) => openPaneInfo(key, event.currentTarget)}
                onBlur={scheduleClosePaneInfo}
              >
                <Info size={14} aria-hidden="true" />
              </button>
            )}
            <button type="button" className="pane-hide-indicator" aria-label={`隐藏 ${PANE_LABELS[key]}`} title={`隐藏 ${PANE_LABELS[key]}`}
              onPointerDown={(event) => event.stopPropagation()} onMouseDown={(event) => event.stopPropagation()}
              onClick={(event) => { event.stopPropagation(); toggleIndicator({ [key]: { ...settings[key], enabled: false } }); }}>
              <Eye size={15} aria-hidden="true" />
            </button>
          </>, element, key,
        ))}
        {paneInfo && settings[paneInfo.key].enabled && (
          <PaneInfoPopover
            paneKey={paneInfo.key}
            settings={settings}
            anchorRect={paneInfo.rect}
            onMouseEnter={cancelClosePaneInfo}
            onMouseLeave={scheduleClosePaneInfo}
          />
        )}
        {clickMenu && <div ref={clickMenuRef} className="kline-click-menu" role="menu" aria-label="K 线右键菜单" style={{ left: clickMenu.x, top: clickMenu.y }} onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={viewMode === "auto"}
              className={`kline-click-menu-auto${viewMode === "auto" ? " is-active" : ""}`}
              onClick={() => { toggleViewMode(); setClickMenu(null); }}
            >
              <span>自动布局</span>
              {viewMode === "auto" && <Check size={13} strokeWidth={2.4} aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => { setClickMenu(null); void refreshChart(); }}>刷新界面</button>
            <button
              type="button"
              onClick={(event) => {
                const currentPrice = markPriceRef.current ?? candlesRef.current[candlesRef.current.length - 1]?.close ?? 0;
                const targetPrice = clickMenu.price ?? currentPrice;
                if (targetPrice > 0) {
                  openPriceAlertCreate({
                    symbol,
                    market: resolvedAlertMarket,
                    price: targetPrice,
                    currentPrice,
                    anchor: { x: event.clientX, y: event.clientY },
                  });
                }
                setClickMenu(null);
              }}
            >
              设置价格提醒
            </button>
            {onStopPrice && <button type="button" onClick={() => { if (clickMenu.price !== null) onStopPrice(clickMenu.price); setClickMenu(null); }}>设为止损价</button>}
            <button type="button" onClick={() => { void copyCurrentPrice(); setClickMenu(null); }}>复制当前价格</button>
        </div>}
        <button
          type="button"
          className={`ai-analyze-btn${aiStatus === "ready" ? " is-ready" : aiStatus === "error" ? " is-error" : ""}`}
          style={{ "--view-mode-axis-width": `${axisW || 70}px` } as CSSProperties}
          disabled={status !== "ready"}
          title={aiGemUrl ? "截图存入剪贴板并打开 Gemini（右键修改链接）" : "配置专属 Gemini Gem 链接并一键分析"}
          aria-label="AI 分析"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => { void runAiAnalyze(); }}
          onContextMenu={(event) => {
            event.preventDefault();
            event.stopPropagation();
            openAiGemConfig();
          }}
        >
          AI 分析
        </button>
        {aiStatus === "blocked" && aiGemUrl && (
          <div className="ai-analyze-toast" role="status">
            <span>截图已入剪贴板，浏览器拦截了新标签页：</span>
            <a href={aiGemUrl} target="_blank" rel="noopener noreferrer" onClick={() => setAiStatus("idle")}>打开 Gemini</a>
          </div>
        )}
        {historyOverlay && historyOverlay.symbol === symbol && (
          <div className={`history-overlay-badge ${historyOverlay.side === "long" ? "is-long" : "is-short"}`} role="status">
            <span className="history-overlay-dot" aria-hidden="true" />
            <span>
              历史成交：{historyOverlay.side === "long" ? "多" : "空"} · 开 {priceScaleFormatter(historyOverlay.entryPrice)} → 平 {priceScaleFormatter(historyOverlay.exitPrice)}
              {historyOverlay.pnl !== null ? ` (${historyOverlay.pnl >= 0 ? "+" : ""}${historyOverlay.pnl.toFixed(2)}U)` : ""}
            </span>
            {onClearHistoryOverlay && (
              <button type="button" className="history-overlay-close" aria-label="清除历史成交标记" title="清除历史成交标记" onClick={onClearHistoryOverlay}>×</button>
            )}
          </div>
        )}
        {status === "ready" && <PositionToolOverlay currentPrice={candlesRef.current[candlesRef.current.length - 1]?.close ?? 0} readOnly={false} activeTool={activePositionTool} onActiveToolChange={setActivePositionTool} activeLineTool={activeLineTool} onActiveLineToolChange={setActiveLineTool} activeFibTool={activeFibTool} onActiveFibToolChange={setActiveFibTool} api={chartRef.current} clearSignal={clearToolsTick} tradeLayerRef={showTradeLevels ? tradeLayerRef : undefined} />}
        <div ref={alertLayerRef} className="chart-alert-layer" aria-label="价格提醒线">
          {symbolPriceAlerts.map((alert) => {
            const onceDone = alert.frequency === "once" && !alert.active;
            return (
            <div
              key={alert.id}
              data-price-alert-id={alert.id}
              className={`chart-alert-item${onceDone ? " is-triggered" : ""}`}
              style={{ display: "none" }}
            >
              <div className="chart-alert-line" />
              <button
                type="button"
                className={`chart-alert-tag${alert._isDraft ? " is-draft" : ""}${alert.note ? " has-note" : ""}`}
                onMouseDown={(event) => event.stopPropagation()}
                onPointerDown={(event) => beginAlertTagDrag(event, alert)}
                onClick={(event) => event.stopPropagation()}
              >
                <span>价格提醒，{frequencyText(alert.frequency)}{onceDone ? " · 已提醒" : ""}</span>
                {alert.note && <span className="chart-alert-tooltip" role="tooltip">{alert.note}</span>}
              </button>
              <div className="chart-alert-axis-tag">{priceScaleFormatter(alert.price)}</div>
            </div>
            );
          })}
        </div>
        <div ref={liveTagRef} className="kline-live-tag" aria-hidden="true">
          <span ref={liveTagPriceRef} />
          <span ref={liveTagTimerRef} className="kline-live-countdown" />
        </div>
        {crosshair && (() => {
          const { x, y, time, price } = crosshair;
          const base = candlesRef.current[candlesRef.current.length - 1]?.close ?? price;
          const pct = base > 0 ? (price - base) / base * 100 : 0;
          const up = pct >= 0;
          const priceText = crosshair.pane === "main" ? priceScaleFormatter(price) : crosshair.pane === "macd" ? price.toFixed(4) : price.toFixed(2);
          const layout = chartRef.current?.options().layout;
          const fontSize = layout?.fontSize ?? 12;
          const fontFamily = layout?.fontFamily ?? "sans-serif";
          const context = axisTextContextRef.current ??= document.createElement("canvas").getContext("2d");
          if (context) context.font = `${fontSize}px ${fontFamily}`;
          // 与库的当前价签共用字体、5px tick、字号比例内外边距及1px边界。
          const padding = fontSize / 12 * 5;
          const referenceText = crosshair.pane === "main" ? priceScaleFormatter(base) : priceText;
          const width = Math.ceil(context?.measureText(referenceText).width ?? 48) + 1 + 5 + padding * 2;
          const labelStyle = { top: y, left: `calc(100% - ${axisW}px)`, width, paddingLeft: 5 + padding, paddingRight: padding + 1, fontSize, fontFamily };
          return <>
            <div className="kline-crosshair-v" style={{ left: x }} />
            <div className="kline-crosshair-time" style={{ left: Math.min(Math.max(x, 78), (containerRef.current?.clientWidth ?? 0) - 78) }}>{formatCrosshairTime(time)}</div>
            <div className="kline-crosshair-h" style={{ top: y }} />
            <div className="kline-crosshair-tag" style={labelStyle}>
              <span>{priceText}</span>
              {crosshair.pane === "main" && <span className={up ? "up" : "down"}>{up ? "+" : "-"}{Math.abs(pct).toFixed(2)}%</span>}
            </div>
          </>;
        })()}
      </div>
      {showSettings && <IndicatorSettingsPanel settings={settings} selectedSupertrend={activeTrend} onSelectSupertrend={selectTrend} onChange={setIndicators} onClose={() => setShowSettings(false)} />}
      {aiDialogOpen && createPortal(
        <div className="ind-backdrop" onClick={() => setAiDialogOpen(false)}>
          <div className="ai-gem-dialog" role="dialog" aria-modal="true" aria-label="配置 Gemini AI 分析" onClick={(event) => event.stopPropagation()}>
            <header className="ai-gem-dialog-head">
              <h3>配置 Gemini AI 分析</h3>
              <button type="button" aria-label="关闭" onClick={() => setAiDialogOpen(false)}><X size={15} /></button>
            </header>
            <div className="ai-gem-dialog-body">
              <label htmlFor="ai-gem-url-input">Gemini 专属对话 / Skill 链接</label>
              <input
                id="ai-gem-url-input"
                type="url"
                value={aiGemDraft}
                placeholder={DEFAULT_AI_GEM_URL}
                autoFocus
                onChange={(event) => { setAiGemDraft(event.target.value); setAiGemError(""); }}
                onKeyDown={(event) => { if (event.key === "Enter") saveAiGemConfig(true); }}
              />
              {aiGemError && <p className="ai-gem-dialog-error" role="alert">{aiGemError}</p>}
              <p className="ai-gem-dialog-hint">点击「AI 分析」时自动截取 K 线、副图、时间周期与现价时间存入剪贴板并跳转该页面，直接粘贴即可分析。清空保存将恢复默认链接；右键点击「AI 分析」可随时修改。</p>
            </div>
            <footer className="ai-gem-dialog-foot">
              <button type="button" onClick={() => setAiDialogOpen(false)}>取消</button>
              <button type="button" onClick={() => saveAiGemConfig(false)}>保存</button>
              <button type="button" className="is-primary" onClick={() => saveAiGemConfig(true)}>保存并分析</button>
            </footer>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
