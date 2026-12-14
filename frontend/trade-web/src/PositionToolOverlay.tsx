import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { ArrowUpDown, ChevronDown, Settings, Trash2 } from "lucide-react";
import type { IChartApi, ISeriesApi, Logical } from "lightweight-charts";
import {
  calculatePositionMetrics,
  defaultPositionToolDefaults,
  isPositionTool,
  isPositionToolDefaults,
  type PositionDirection,
  type PositionTool,
  type PositionToolDefaults,
} from "./lib/positionTools";
import {
  cloneFibStyle,
  computeFibBands,
  computeFibLevels,
  createDefaultFibStyle,
  formatFibLevelValue,
  hexToRgba,
  normalizeFibStyle,
  sanitizeFibTool,
  type FibStyleSettings,
  type FibTool,
} from "./lib/fibTools";
import FibSettingsDialog from "./FibSettingsDialog";
import { listenChartPointer } from "./lib/chartPointer";
import { priceScaleFormatter } from "./lib/priceFormat";
import { BRAND_GREEN } from "./lib/indicatorSettings";
import "./position-tools.css";
import "./fib-tools.css";

interface PositionToolOverlayProps {
  currentPrice: number;
  readOnly?: boolean;
  activeTool: PositionDirection | null;
  onActiveToolChange: (tool: PositionDirection | null) => void;
  activeLineTool: ChartLineOrientation | null;
  onActiveLineToolChange: (tool: ChartLineOrientation | null) => void;
  activeFibTool?: boolean;
  onActiveFibToolChange?: (active: boolean) => void;
  api: IChartApi | null;
  clearSignal?: number;
  tradeLayerRef?: MutableRefObject<HTMLDivElement | null>;
}

export type ChartLineOrientation = "horizontal" | "vertical";
type ChartLineStyle = "solid" | "dashed" | "dotted";
type ChartLine = { id: string; orientation: ChartLineOrientation; time?: number; price?: number; color: string; lineWidth: number; lineStyle: ChartLineStyle; createdAt: number };
type Draft = Omit<PositionTool, "id" | "createdAt">;
type PositionToolState = { defaults: PositionToolDefaults; positions: PositionTool[] };
type ResizeHandle = "entryY" | "targetY" | "stopY" | "leftX" | "rightX" | "leftFree";
type MoveDrag = { id: string; startTime: number; startPrice: number; origin: PositionTool };
const toolsPreferenceFallback: PositionToolState = { defaults: defaultPositionToolDefaults, positions: [] };
const LOCAL_STORAGE_KEY = "trade-web-position-tools-v2";
const LINE_STORAGE_KEY = "trade-web-chart-lines-v1";
const FIB_STORAGE_KEY = "trade-web-fib-tools-v1";
const FIB_STYLE_KEY = "trade-web-fib-style-v1";
type FibDraft = Omit<FibTool, "id" | "createdAt">;
type FibHandle = "start" | "end";
type FibMoveDrag = { id: string; startTime: number; startPrice: number; origin: FibTool };
const LINE_COLORS = [BRAND_GREEN, "#F6465D", "#2D7FF9", "#F5B942", "#FFFFFF", "#A78BFA", "#F06292"];
const LINE_COLOR_NAMES: Record<string, string> = { [BRAND_GREEN]: "绿", "#F6465D": "红", "#2D7FF9": "蓝", "#F5B942": "金", "#FFFFFF": "白", "#A78BFA": "紫", "#F06292": "粉" };
const normalizeLineColor = (color: string) => color.toUpperCase() === "#2EBD85" ? BRAND_GREEN : color;
const LINE_WIDTHS = [1, 2, 3, 4, 5, 6];
const LINE_STYLES: { value: ChartLineStyle; label: string }[] = [{ value: "solid", label: "实线" }, { value: "dashed", label: "虚线" }, { value: "dotted", label: "点线" }];
const formatPrice = (value: number) => value >= 1000 ? value.toLocaleString("en-US", { maximumFractionDigits: 2 }) : value >= 1 ? value.toFixed(4) : value.toFixed(6);
const formatMoney = (value: number) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}`;
const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));
// 与 lightweight-charts generateContrastColors 同规则：NTSC 灰度 >160 用黑字，否则白字。
const axisTagForeground = (background: string): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(background);
  if (!m) return "#ffffff";
  const r = parseInt(m[1].slice(0, 2), 16);
  const g = parseInt(m[1].slice(2, 4), 16);
  const b = parseInt(m[1].slice(4, 6), 16);
  return 0.199 * r + 0.687 * g + 0.114 * b > 160 ? "#000000" : "#ffffff";
};

function validToolState(value: unknown): value is PositionToolState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const state = value as { defaults?: unknown; positions?: unknown };
  return isPositionToolDefaults(state.defaults) && Array.isArray(state.positions) && state.positions.length <= 12 && state.positions.every(isPositionTool);
}
function readLocalToolState(): PositionToolState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return toolsPreferenceFallback;
    const parsed: unknown = JSON.parse(raw);
    return validToolState(parsed) ? parsed : toolsPreferenceFallback;
  } catch {
    return toolsPreferenceFallback;
  }
}
function isChartLine(value: unknown): value is ChartLine {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const line = value as Partial<ChartLine>;
  return typeof line.id === "string" && line.id.length > 0 && line.id.length <= 80
    && (line.orientation === "horizontal" || line.orientation === "vertical")
    && (line.orientation === "horizontal" ? typeof line.price === "number" && Number.isFinite(line.price) && line.price > 0 : typeof line.time === "number" && Number.isFinite(line.time))
    && typeof line.color === "string" && (LINE_COLORS.includes(line.color) || line.color.toUpperCase() === "#2EBD85")
    && typeof line.lineWidth === "number" && [1, 2, 3, 4, 5, 6].includes(line.lineWidth)
    && (line.lineStyle === "solid" || line.lineStyle === "dashed" || line.lineStyle === "dotted")
    && typeof line.createdAt === "number" && Number.isFinite(line.createdAt);
}
function readLocalChartLines(): ChartLine[] {
  try {
    const raw = window.localStorage.getItem(LINE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length <= 48 && parsed.every(isChartLine)
      ? (parsed as ChartLine[]).map((line) => ({ ...line, color: normalizeLineColor(line.color) }))
      : [];
  } catch {
    return [];
  }
}
const LINE_DEFAULTS_KEY = "trade-web-chart-line-defaults";
type LineDefaults = { color: string; lineWidth: number; lineStyle: ChartLineStyle };
function readLineDefaults(): LineDefaults {
  const fallback: LineDefaults = { color: LINE_COLORS[0], lineWidth: 1, lineStyle: "solid" };
  try {
    const raw = window.localStorage.getItem(LINE_DEFAULTS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LineDefaults>;
    return {
      color: typeof parsed.color === "string" && (LINE_COLORS.includes(parsed.color) || parsed.color.toUpperCase() === "#2EBD85") ? normalizeLineColor(parsed.color) : fallback.color,
      lineWidth: [1, 2, 3, 4, 5, 6].includes(parsed.lineWidth as number) ? parsed.lineWidth as number : 1,
      lineStyle: parsed.lineStyle === "dashed" || parsed.lineStyle === "dotted" ? parsed.lineStyle : "solid",
    };
  } catch { return fallback; }
}
function saveLineDefaults(next: LineDefaults) { try { window.localStorage.setItem(LINE_DEFAULTS_KEY, JSON.stringify(next)); } catch { /* keep session value */ } }
function readLocalFibTools(): FibTool[] {
  try {
    const raw = window.localStorage.getItem(FIB_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(-24).map(sanitizeFibTool).filter((item): item is FibTool => item !== null);
  } catch {
    return [];
  }
}
function readFibDefaultStyle(): FibStyleSettings {
  try {
    const raw = window.localStorage.getItem(FIB_STYLE_KEY);
    if (!raw) return createDefaultFibStyle();
    return normalizeFibStyle(JSON.parse(raw));
  } catch {
    return createDefaultFibStyle();
  }
}
function saveFibDefaultStyle(style: FibStyleSettings) {
  try { window.localStorage.setItem(FIB_STYLE_KEY, JSON.stringify(style)); } catch { /* ignore storage errors */ }
}
function newFibId() { return `fib-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }

// Preventing the primary pointer press suppresses its compatibility mousedown.
function toolPress(start: (event: React.MouseEvent) => void) {
  return {
    onPointerDown: (event: React.PointerEvent) => { if (event.isPrimary && event.button === 0) start(event); },
    onMouseDown: (event: React.MouseEvent) => { if (event.button === 0) start(event); },
  };
}

function newId() { return `position-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
// 中线不得越过止盈/止损两条边线：距两边各 5% 区间边缘即锁死。
function clampEntryToEdges(position: PositionTool, price: number): number {
  const span = Math.abs(position.targetPrice - position.stopPrice);
  const lo = Math.min(position.targetPrice, position.stopPrice) + span * 0.05;
  const hi = Math.max(position.targetPrice, position.stopPrice) - span * 0.05;
  return Math.min(hi, Math.max(lo, price));
}
function sanitizeDraft(draft: Draft, minSpan = 60, minDistanceOverride?: number): PositionTool {
  const minDistance = minDistanceOverride ?? Math.max(0.00000001, draft.entryPrice * 0.002);
  const distance = Math.max(minDistance, Math.abs(draft.targetPrice - draft.entryPrice));
  const targetPrice = draft.direction === "long" ? draft.entryPrice + distance : draft.entryPrice - distance;
  const stopPrice = draft.direction === "long" ? draft.entryPrice - distance : draft.entryPrice + distance;
  const startTime = Math.min(draft.startTime, draft.endTime);
  const endTime = Math.max(draft.startTime, draft.endTime);
  return { id: newId(), direction: draft.direction, startTime, endTime: endTime >= startTime + minSpan ? endTime : startTime + minSpan, entryPrice: draft.entryPrice, targetPrice, stopPrice, createdAt: Date.now() };
}

interface CandleWindowEstimate { avgRange: number; visibleHigh: number; visibleLow: number; paneHigh?: number; paneLow?: number }
// 用当前周期可视 K 线高低差的中间值当"个子"，避免个别巨量 K 线把平均值带偏。
function estimateCandleRange(data: ReadonlyArray<{ high: number; low: number }>, from: number | null, to: number | null): CandleWindowEstimate | null {
  if (!data.length) return null;
  const start = from !== null && Number.isFinite(from) ? Math.max(0, Math.floor(from)) : 0;
  const end = to !== null && Number.isFinite(to) ? Math.min(data.length - 1, Math.ceil(to)) : data.length - 1;
  const window = data.slice(start, end + 1).slice(-80);
  if (window.length < 2) return null;
  let visibleHigh = -Infinity;
  let visibleLow = Infinity;
  const ranges: number[] = [];
  for (const candle of window) {
    if (!(candle.high > 0) || !(candle.low > 0) || candle.high < candle.low) continue;
    if (candle.high > visibleHigh) visibleHigh = candle.high;
    if (candle.low < visibleLow) visibleLow = candle.low;
    const spread = candle.high - candle.low;
    if (spread > 0) ranges.push(spread);
  }
  if (!ranges.length || !Number.isFinite(visibleHigh) || !Number.isFinite(visibleLow) || visibleHigh <= visibleLow) return null;
  const sorted = [...ranges].sort((a, b) => a - b);
  const avgRange = sorted[Math.floor(sorted.length / 2)];
  return avgRange > 0 ? { avgRange, visibleHigh, visibleLow } : null;
}
// 初始止盈/止损距离：工具整体高度＝当前视窗高度的 1/3（止盈、止损各占一半，
// 即单向距离＝整窗价格跨度 / 6），并收进主图窗口边界；缩放时价格锚定，随 K 线区域缩放。
function initialToolDistance(entryPrice: number, window: CandleWindowEstimate | null): number {
  if (!window) return Math.max(0.00000001, entryPrice * 0.002);
  const paneHigh = window.paneHigh ?? window.visibleHigh;
  const paneLow = window.paneLow ?? window.visibleLow;
  const span = paneHigh - paneLow;
  if (!Number.isFinite(span) || span <= 0) return Math.max(0.00000001, entryPrice * 0.002);
  const desired = span / 6;
  const maxAllowed = Math.min(paneHigh - entryPrice, entryPrice - paneLow);
  return Math.max(0.00000001, Math.min(desired, maxAllowed));
}
// 拖拽落点与预览的最小距离守卫：约 1 根个子，且不超过可视跨度的 8%。
function toolMinDistance(window: CandleWindowEstimate | null): number | undefined {
  if (!window) return undefined;
  return Math.max(0.00000001, Math.min(window.avgRange, (window.visibleHigh - window.visibleLow) * 0.08));
}

export default function PositionToolOverlay({ currentPrice, readOnly = false, activeTool, onActiveToolChange, activeLineTool, onActiveLineToolChange, activeFibTool = false, onActiveFibToolChange, api, clearSignal = 0, tradeLayerRef }: PositionToolOverlayProps) {
  const [toolState, setToolState] = useState<PositionToolState>(() => readLocalToolState());
  const [chartLines, setChartLines] = useState<ChartLine[]>(() => readLocalChartLines());
  const [fibTools, setFibTools] = useState<FibTool[]>(() => readLocalFibTools());
  const [fibDefaultStyle, setFibDefaultStyle] = useState<FibStyleSettings>(() => readFibDefaultStyle());
  const [fibDraft, setFibDraft] = useState<FibDraft | null>(null);
  const [fibHandleDrag, setFibHandleDrag] = useState<{ id: string; handle: FibHandle } | null>(null);
  const [fibMoveDrag, setFibMoveDrag] = useState<FibMoveDrag | null>(null);
  const [selectedFibId, setSelectedFibId] = useState<string | null>(null);
  const [hoveredFibId, setHoveredFibId] = useState<string | null>(null);
  const [fibSettings, setFibSettings] = useState<{ id: string; originalStyle: FibStyleSettings } | null>(null);
  const fibDefaultStyleRef = useRef(fibDefaultStyle);
  fibDefaultStyleRef.current = fibDefaultStyle;
  const fibPressPxRef = useRef<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dragHandle, setDragHandle] = useState<{ id: string; handle: ResizeHandle } | null>(null);
  const [moveDrag, setMoveDrag] = useState<MoveDrag | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredPositionId, setHoveredPositionId] = useState<string | null>(null);
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [lineMenu, setLineMenu] = useState<{ id: string; kind: "width" | "lineStyle" | "color" } | null>(null);
  const [lineDefaults, setLineDefaults] = useState<LineDefaults>(readLineDefaults);
  const [lineDrag, setLineDrag] = useState<{ id: string; orientation: ChartLineOrientation } | null>(null);
  const lineDefaultsRef = useRef(lineDefaults);
  lineDefaultsRef.current = lineDefaults;
  const layerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  // 按下时的视口像素：松开位移 ≤4px 仍视为单击，避免鼠标抖动落成一两根K线的小框。
  const pressPxRef = useRef<{ x: number; y: number } | null>(null);
  const liveRef = useRef<{
    draft: Draft | null;
    dragHandle: { id: string; handle: ResizeHandle } | null;
    moveDrag: MoveDrag | null;
    lineDrag: { id: string; orientation: ChartLineOrientation } | null;
    fibDraft: FibDraft | null;
    fibHandleDrag: { id: string; handle: FibHandle } | null;
    fibMoveDrag: FibMoveDrag | null;
    activeTool: PositionDirection | null;
    activeLineTool: ChartLineOrientation | null;
    activeFibTool: boolean;
    readOnly: boolean;
    positions: PositionTool[];
    fibTools: FibTool[];
  }>({ draft: null, dragHandle: null, moveDrag: null, lineDrag: null, fibDraft: null, fibHandleDrag: null, fibMoveDrag: null, activeTool: null, activeLineTool: null, activeFibTool: false, readOnly: false, positions: [], fibTools: [] });
  liveRef.current = { draft, dragHandle, moveDrag, lineDrag, fibDraft, fibHandleDrag, fibMoveDrag, activeTool, activeLineTool, activeFibTool, readOnly, positions: toolState.positions, fibTools };
  const defaults = toolState.defaults;
  const selectedPosition = toolState.positions.find((position) => position.id === selectedId) ?? null;
  const selectedMetrics = selectedPosition ? calculatePositionMetrics(selectedPosition, currentPrice, defaults) : null;
  const selectedFib = fibTools.find((item) => item.id === selectedFibId) ?? null;

  const candleSeries: ISeriesApi<"Candlestick"> | undefined = api?.panes()[0]?.getSeries().find((s): s is ISeriesApi<"Candlestick"> => s.seriesType() === "Candlestick");
  const timeScale = api?.timeScale();
  // 每次调用实时读 data()：指针监听只注册一次，捕获旧快照会在切周期后用错末根时间/周期差。
  const readCandleWindow = (): CandleWindowEstimate | null => {
    const data = candleSeries?.data() ?? [];
    if (!data.length) return null;
    const vr = timeScale?.getVisibleLogicalRange();
    const bars = data.filter((d) => "high" in d) as ReadonlyArray<{ high: number; low: number }>;
    const estimate = estimateCandleRange(bars, vr?.from ?? null, vr?.to ?? null);
    if (!estimate) return null;
    const pr = candleSeries?.priceScale().getVisibleRange();
    if (pr && Number.isFinite(pr.from) && Number.isFinite(pr.to) && pr.to > pr.from) {
      estimate.paneHigh = pr.to;
      estimate.paneLow = pr.from;
      // 价格轴自带上下边距（默认上 20%、下 10%），可视价格区间只对应中间区域；
      // 整窗价格跨度必须按主轴像素反算，初始尺寸才是窗口高度的 1/3。
      const paneHeight = api?.panes()[0]?.getHeight() ?? 0;
      const topPrice = paneHeight > 1 ? candleSeries?.coordinateToPrice(0) : null;
      const bottomPrice = paneHeight > 1 ? candleSeries?.coordinateToPrice(paneHeight - 1) : null;
      if (topPrice !== null && topPrice !== undefined && bottomPrice !== null && bottomPrice !== undefined && Number.isFinite(topPrice) && Number.isFinite(bottomPrice) && Math.abs(topPrice - bottomPrice) > 0) {
        estimate.paneHigh = Math.max(topPrice, bottomPrice);
        estimate.paneLow = Math.min(topPrice, bottomPrice);
      }
    }
    return estimate;
  };
  // 换算必须每次调用实时读 data()：指针监听只注册一次，捕获旧快照会在切周期后
  // 用错末根时间/周期差（中间区命中失效、拖不动、工具飞出屏幕）。
  const timeGrid = () => {
    const data = candleSeries?.data() ?? [];
    if (!data.length) return null;
    const lastIdx = data.length - 1;
    const lastTime = Number(data[lastIdx].time);
    const interval = data.length > 1 ? Number(data[1].time) - Number(data[0].time) : 60;
    return { lastIdx, lastTime, interval };
  };
  // 右侧空白区同属 K 线显示区：库 coordinateToTime/timeToIndex 只认有数据的根，
  // 按周期等差外推逻辑坐标，空白区可绘制可移动。
  const xToTime = (x: number): number | null => {
    const grid = timeGrid();
    if (!grid || !timeScale) return null;
    const logical = timeScale.coordinateToLogical(x);
    if (logical === null || logical === undefined) return null;
    return grid.lastTime + (Math.round(logical) - grid.lastIdx) * grid.interval;
  };
  const yToPrice = (y: number): number | null => candleSeries?.coordinateToPrice(y) ?? null;
  const timeToX = (t: number): number | null => {
    const grid = timeGrid();
    if (!grid || !timeScale) return null;
    // logicalToCoordinate 对非整数逻辑坐标返回 0：低周期工具切到高周期时时间不落网格，
    // 必须取整到最近根（与 xToTime 的 round 对称），否则 x 被打成 0＝贴左缘细条。
    const logical = Math.round(grid.lastIdx + (t - grid.lastTime) / grid.interval);
    return timeScale.logicalToCoordinate(logical as unknown as Logical);
  };
  const priceToY = (p: number): number | null => candleSeries?.priceToCoordinate(p) ?? null;

  const [, setViewTick] = useState(0);
  useEffect(() => {
    if (!api || !candleSeries) return;
    let raf = 0;
    let lastKey = "";
    const sync = () => {
      const vr = api.timeScale().getVisibleLogicalRange();
      const pr = candleSeries.priceScale().getVisibleRange();
      const data = candleSeries.data();
      const last = data.length ? Number(data[data.length - 1].time) : 0;
      const first = data.length ? Number(data[0].time) : 0;
      const key = `${vr?.from},${vr?.to},${pr?.from},${pr?.to},${data.length},${first},${last},${api.timeScale().height()},${api.priceScale("right").width()}`;
      if (key !== lastKey) { lastKey = key; setViewTick((tick) => tick + 1); }
      raf = requestAnimationFrame(sync);
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
  }, [api, candleSeries]);

  useEffect(() => {
    if (!clearSignal) return;
    setToolState((state) => ({ ...state, positions: [] }));
    setChartLines([]);
    setFibTools([]);
    setSelectedId(null);
    setHoveredPositionId(null);
    setSelectedLineId(null);
    setSelectedFibId(null);
    setHoveredFibId(null);
    setFibSettings(null);
    setFibDraft(null);
    setLineMenu(null);
    setDraft(null);
  }, [clearSignal]);

  // Let the chart receive each anchor, even over existing lines, handles and Fib bands.
  const drawing = !!(activeTool || activeLineTool || activeFibTool);
  useEffect(() => {
    if (!drawing) return;
    setSelectedId(null);
    setSelectedFibId(null);
    clearLineSelection();
  }, [drawing]);

  useEffect(() => {
    try { window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(toolState)); } catch { /* storage can be unavailable in private contexts */ }
  }, [toolState]);
  useEffect(() => {
    try { window.localStorage.setItem(LINE_STORAGE_KEY, JSON.stringify(chartLines)); } catch { /* storage can be unavailable in private contexts */ }
  }, [chartLines]);
  useEffect(() => {
    try { window.localStorage.setItem(FIB_STORAGE_KEY, JSON.stringify(fibTools)); } catch { /* storage can be unavailable in private contexts */ }
  }, [fibTools]);

  useEffect(() => {
    if (!activeTool && !activeLineTool && !activeFibTool && !selectedFibId && !selectedLineId && !selectedId) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onActiveToolChange(null);
        onActiveLineToolChange(null);
        onActiveFibToolChange?.(false);
        setDraft(null);
        setFibDraft(null);
        fibPressPxRef.current = null;
        setLineMenu(null);
        if (!fibSettings) {
          setSelectedFibId(null);
          setSelectedLineId(null);
          setSelectedId(null);
        }
      } else if ((event.key === "Delete" || event.key === "Backspace") && !fibSettings && (selectedFibId || selectedLineId || selectedId)) {
        const target = event.target;
        if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
        event.preventDefault();
        if (selectedFibId) {
          setFibTools((items) => items.filter((item) => item.id !== selectedFibId));
          setSelectedFibId(null);
          setHoveredFibId((id) => (id === selectedFibId ? null : id));
        }
        if (selectedLineId) {
          setChartLines((lines) => lines.filter((line) => line.id !== selectedLineId));
          setSelectedLineId(null);
          setLineMenu((menu) => (menu?.id === selectedLineId ? null : menu));
        }
        if (selectedId) {
          setToolState((state) => ({ ...state, positions: state.positions.filter((item) => item.id !== selectedId) }));
          setSelectedId(null);
          setHoveredPositionId((id) => (id === selectedId ? null : id));
        }
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [activeTool, activeLineTool, activeFibTool, selectedFibId, selectedLineId, selectedId, fibSettings, onActiveToolChange, onActiveLineToolChange, onActiveFibToolChange]);

  function pixelPoint(event: { clientX: number; clientY: number }) {
    const rect = surfaceRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  // 表面层 pointer-events:none，命中判定只能按 K 线主图矩形的几何包含做。
  function inSurface(event: { clientX: number; clientY: number }) {
    const rect = surfaceRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
  }
  function inVerticalPlot(event: { clientX: number; clientY: number }) {
    const layerRect = layerRef.current?.getBoundingClientRect();
    if (!layerRect) return inSurface(event);
    const axisH = Math.max(0, api?.timeScale().height() ?? 0);
    const axisW = Math.max(0, api?.priceScale("right").width() ?? 0);
    return event.clientX >= layerRect.left && event.clientX <= layerRect.right - axisW
      && event.clientY >= layerRect.top && event.clientY <= layerRect.bottom - axisH;
  }
  function dataPoint(event: { clientX: number; clientY: number }) {
    const point = pixelPoint(event);
    if (!point) return null;
    const t = xToTime(point.x);
    const p = yToPrice(point.y);
    if (t === null || p === null) return null;
    return { t, p };
  }
  function positionAtPointer(event: MouseEvent, padding = 0) {
    const point = pixelPoint(event);
    if (!point) return undefined;
    // Later drawings paint above earlier ones.
    const positions = liveRef.current.positions;
    for (let index = positions.length - 1; index >= 0; index -= 1) {
      const position = positions[index];
      const x1 = timeToX(position.startTime);
      const x2 = timeToX(position.endTime);
      const yTop = priceToY(Math.max(position.entryPrice, position.targetPrice, position.stopPrice));
      const yBottom = priceToY(Math.min(position.entryPrice, position.targetPrice, position.stopPrice));
      if (x1 === null || x2 === null || yTop === null || yBottom === null) continue;
      if (point.x >= x1 - padding && point.x <= Math.max(x2, x1 + 8) + padding
          && point.y >= yTop - padding && point.y <= yBottom + padding) return position;
    }
    return undefined;
  }
  useEffect(() => {
    const down = (event: MouseEvent) => {
      const target = event.target;
      if (event.button !== 0 || !(target instanceof Element)) return;
      // These controls own their press, including ones that stop propagation at the target.
      if (target.closest(".position-tool-trigger")) return;
      if (target.closest(".pane-hide-indicator, .pane-info-indicator, .pane-info-popover, .kline-click-menu, .position-tool-resize-handle, .position-tool-edge, .position-tool-line, .position-tool-detail, .chart-line-tool, .chart-line-editor, .fib-tool-handle, .fib-tool-band, .fib-tool-level, .fib-settings-backdrop, .pos-label.is-manual-tp")) return;
      const live = liveRef.current;
      const stage = surfaceRef.current?.closest(".kline-stage");
      const withinPlot = live.activeLineTool === "vertical" ? inVerticalPlot(event) : inSurface(event);
      if (!stage?.contains(target) || !withinPlot) {
        if (live.activeTool || live.activeLineTool || live.activeFibTool) {
          onActiveToolChange(null);
          onActiveLineToolChange(null);
          onActiveFibToolChange?.(false);
          setDraft(null);
          setFibDraft(null);
          fibPressPxRef.current = null;
        }
        setSelectedId(null);
        setSelectedFibId(null);
        clearLineSelection();
        return;
      }
      if (target.closest("button, input, select, textarea, a")) return;
      if (live.activeLineTool === "vertical") {
        const px = pixelPoint(event);
        const t = px ? xToTime(px.x) : null;
        if (t === null) return;
        event.preventDefault();
        const preset = lineDefaultsRef.current;
        const line: ChartLine = { id: newId(), orientation: "vertical", time: t, color: preset.color, lineWidth: preset.lineWidth, lineStyle: preset.lineStyle, createdAt: Date.now() };
        setChartLines((current) => [...current.slice(-47), line]);
        setSelectedLineId(line.id);
        setSelectedId(null);
        setSelectedFibId(null);
        onActiveLineToolChange(null);
        return;
      }
      const point = dataPoint(event);
      if (!point) return;
      if (live.activeFibTool) {
        event.preventDefault();
        setSelectedId(null);
        clearLineSelection();
        if (!live.fibDraft) {
          fibPressPxRef.current = { x: event.clientX, y: event.clientY };
          setFibDraft({
            startTime: point.t,
            startPrice: point.p,
            endTime: point.t,
            endPrice: point.p,
            style: cloneFibStyle(fibDefaultStyleRef.current),
          });
        } else {
          // 两次点击完成绘制：第 2 次点击落点 2（level 0）。
          const minSpan = timeGrid()?.interval ?? 60;
          const endTime = point.t === live.fibDraft.startTime ? live.fibDraft.startTime + minSpan : point.t;
          const completed: FibTool = {
            id: newFibId(),
            startTime: live.fibDraft.startTime,
            startPrice: live.fibDraft.startPrice,
            endTime,
            endPrice: point.p,
            style: cloneFibStyle(live.fibDraft.style),
            createdAt: Date.now(),
          };
          setFibTools((items) => [...items.slice(-23), completed]);
          setSelectedFibId(completed.id);
          setFibDraft(null);
          fibPressPxRef.current = null;
          onActiveFibToolChange?.(false);
        }
        return;
      }
      if (live.activeLineTool) {
        event.preventDefault();
        const preset = lineDefaultsRef.current;
        const line: ChartLine = live.activeLineTool === "horizontal"
          ? { id: newId(), orientation: "horizontal", price: point.p, color: preset.color, lineWidth: preset.lineWidth, lineStyle: preset.lineStyle, createdAt: Date.now() }
          : { id: newId(), orientation: "vertical", time: point.t, color: preset.color, lineWidth: preset.lineWidth, lineStyle: preset.lineStyle, createdAt: Date.now() };
        setChartLines((current) => [...current.slice(-47), line]);
        setSelectedLineId(line.id);
        onActiveLineToolChange(null);
        return;
      }
      if (live.activeTool) {
        event.preventDefault();
        // 按下即建完整初始框：宽＝可见根数 18%、高＝窗口高度 1/3；越过 4px 位移才转为跟手拖拽。
        const direction = live.activeTool;
        const interval = timeGrid()?.interval ?? 60;
        const vr = timeScale?.getVisibleLogicalRange();
        const bars = Math.max(2, Math.round((vr ? vr.to - vr.from : 80) * 0.18));
        const distance = initialToolDistance(point.p, readCandleWindow());
        pressPxRef.current = { x: event.clientX, y: event.clientY };
        setDraft({ direction, startTime: point.t, endTime: point.t + bars * interval, entryPrice: point.p, targetPrice: direction === "long" ? point.p + distance : point.p - distance, stopPrice: direction === "long" ? point.p - distance : point.p + distance });
        return;
      }
      if (live.readOnly) return;
      const hit = positionAtPointer(event);
      if (hit) {
        event.preventDefault();
        setSelectedId(hit.id);
        setSelectedFibId(null);
        clearLineSelection();
        setMoveDrag({ id: hit.id, startTime: point.t, startPrice: point.p, origin: hit });
      } else {
        setSelectedId(null);
        setSelectedFibId(null);
        setSelectedLineId(null);
        setLineMenu(null);
      }
    };
    const stopDown = listenChartPointer("down", down);
    const stopMove = listenChartPointer("move", handlePointerMove);
    const stopUp = listenChartPointer("up", handlePointerUp);
    const clearHover = () => setHoveredPositionId(null);
    const leaveWindow = (event: PointerEvent) => {
      if (!event.relatedTarget) clearHover();
    };
    window.addEventListener("blur", clearHover);
    window.addEventListener("pointerout", leaveWindow);
    return () => {
      stopDown();
      stopMove();
      stopUp();
      window.removeEventListener("blur", clearHover);
      window.removeEventListener("pointerout", leaveWindow);
    };
  }, []);

  function handlePointerMove(event: MouseEvent) {
    const live = liveRef.current;
    if (!live.dragHandle && !live.moveDrag && !live.lineDrag && !live.draft && !live.fibDraft && !live.fibHandleDrag && !live.fibMoveDrag) {
      const touch = "pointerType" in event && event.pointerType === "touch";
      const target = event.target;
      const stage = surfaceRef.current?.closest(".kline-stage");
      const canHover = !touch && !live.activeTool && !live.activeLineTool && !live.activeFibTool
        && target instanceof Element && stage?.contains(target) && inSurface(event)
        && !target.closest(".position-tool-detail, .chart-line-editor, .kline-click-menu, .pane-hide-indicator, .pane-info-indicator, .pane-info-popover");
      // The handles and edge hit areas extend six pixels outside the box.
      const hovered = canHover ? positionAtPointer(event, 6) : undefined;
      setHoveredPositionId(hovered?.id ?? null);
      return;
    }
    setHoveredPositionId(null);
    const point = dataPoint(event);
    if (live.fibHandleDrag) {
      if (!point) return;
      const drag = live.fibHandleDrag;
      setFibTools((items) => items.map((item) => item.id === drag.id
        ? (drag.handle === "start" ? { ...item, startTime: point.t, startPrice: point.p } : { ...item, endTime: point.t, endPrice: point.p })
        : item));
      return;
    }
    if (live.fibMoveDrag) {
      if (!point) return;
      const origin = live.fibMoveDrag.origin;
      const dt = point.t - live.fibMoveDrag.startTime;
      const dp = point.p - live.fibMoveDrag.startPrice;
      setFibTools((items) => items.map((item) => item.id === live.fibMoveDrag!.id
        ? {
          ...origin,
          startTime: origin.startTime + dt,
          endTime: origin.endTime + dt,
          startPrice: Math.max(0.00000001, origin.startPrice + dp),
          endPrice: Math.max(0.00000001, origin.endPrice + dp),
        }
        : item));
      return;
    }
    if (live.fibDraft) {
      const press = fibPressPxRef.current;
      if (press && (Math.abs(event.clientX - press.x) > 6 || Math.abs(event.clientY - press.y) > 6)) {
        fibPressPxRef.current = null;
      }
      if (point) {
        setFibDraft((prev) => prev ? { ...prev, endTime: point.t, endPrice: point.p } : prev);
      }
      return;
    }
    if (live.dragHandle) {
      if (!point) return;
      const minSpan = timeGrid()?.interval ?? 60;
      updatePosition(live.dragHandle.id, (position) => {
        switch (live.dragHandle!.handle) {
          case "leftX": return { ...position, startTime: Math.min(point.t, position.endTime - minSpan) };
          case "rightX": return { ...position, endTime: Math.max(point.t, position.startTime + minSpan) };
          case "leftFree": return { ...position, startTime: Math.min(point.t, position.endTime - minSpan), entryPrice: clampEntryToEdges(position, point.p) };
          case "entryY": return { ...position, entryPrice: clampEntryToEdges(position, point.p) };
          case "targetY": return { ...position, targetPrice: point.p };
          default: return { ...position, stopPrice: point.p };
        }
      });
      return;
    }
    if (live.lineDrag) {
      const drag = live.lineDrag;
      if (drag.orientation === "vertical") {
        const px = pixelPoint(event);
        const t = px ? xToTime(px.x) : null;
        if (t === null) return;
        setChartLines((lines) => lines.map((line) => line.id === drag.id ? { ...line, time: t } : line));
        return;
      }
      if (!point) return;
      setChartLines((lines) => lines.map((line) => line.id === drag.id ? { ...line, price: point.p } : line));
      return;
    }
    if (live.moveDrag) {
      if (!point) return;
      const origin = live.moveDrag.origin;
      const dt = point.t - live.moveDrag.startTime;
      const dp = point.p - live.moveDrag.startPrice;
      setToolState((state) => ({
        ...state,
        positions: state.positions.map((position) => position.id === live.moveDrag!.id
          ? { ...origin, startTime: origin.startTime + dt, endTime: origin.endTime + dt, entryPrice: Math.max(0.00000001, origin.entryPrice + dp), targetPrice: Math.max(0.00000001, origin.targetPrice + dp), stopPrice: Math.max(0.00000001, origin.stopPrice + dp) }
          : position),
      }));
      return;
    }
    if (!live.draft) return;
    const press = pressPxRef.current;
    // 4px 内的抖动不改草稿，保持按下时生成的 1/3 窗高初始框；越过容差才开始跟手。
    if (press && Math.abs(event.clientX - press.x) <= 4 && Math.abs(event.clientY - press.y) <= 4) return;
    if (press) pressPxRef.current = null;
    if (point) setDraft((previous) => previous ? { ...previous, endTime: point.t, targetPrice: point.p, stopPrice: point.p } : previous);
  }
  function handlePointerUp(event: { clientX: number; clientY: number }) {
    const live = liveRef.current;
    if (live.dragHandle) { setDragHandle(null); return; }
    if (live.lineDrag) { setLineDrag(null); document.body.style.cursor = ""; return; }
    if (live.moveDrag) { setMoveDrag(null); return; }
    if (live.fibHandleDrag) { setFibHandleDrag(null); return; }
    if (live.fibMoveDrag) { setFibMoveDrag(null); return; }
    if (live.fibDraft) {
      const press = fibPressPxRef.current;
      if (press) {
        // 第 1 次点击松开且未明显拖动：保留草稿，等待第 2 次点击落终点。
        fibPressPxRef.current = null;
        return;
      }
      // 拖动超过 6px 后松开：按拖拽终点完成绘制。
      const point = dataPoint(event);
      const endTimeRaw = point ? point.t : live.fibDraft.endTime;
      const endPrice = point ? point.p : live.fibDraft.endPrice;
      if (endTimeRaw === live.fibDraft.startTime && endPrice === live.fibDraft.startPrice) return;
      const minSpan = timeGrid()?.interval ?? 60;
      const endTime = endTimeRaw === live.fibDraft.startTime ? live.fibDraft.startTime + minSpan : endTimeRaw;
      const completed: FibTool = {
        id: newFibId(),
        startTime: live.fibDraft.startTime,
        startPrice: live.fibDraft.startPrice,
        endTime,
        endPrice,
        style: cloneFibStyle(live.fibDraft.style),
        createdAt: Date.now(),
      };
      setFibTools((items) => [...items.slice(-23), completed]);
      setSelectedFibId(completed.id);
      setFibDraft(null);
      onActiveFibToolChange?.(false);
      return;
    }
    if (!live.draft) return;
    if (!inSurface(event)) { pressPxRef.current = null; setDraft(null); onActiveToolChange(null); return; }
    const press = pressPxRef.current;
    pressPxRef.current = null;
    const point = dataPoint(event);
    // 按下到松开位移 ≤4px 视为单击：直接采用按下时按窗口高度 1/3 预建的初始框（价格锚定，随 K 线缩放）。
    const isClick = !!press && Math.abs(event.clientX - press.x) <= 4 && Math.abs(event.clientY - press.y) <= 4;
    const finished = isClick ? live.draft : point ? { ...live.draft, endTime: point.t, targetPrice: point.p, stopPrice: point.p } : null;
    const completed = finished ? sanitizeDraft(finished, timeGrid()?.interval ?? 60, isClick ? 0 : toolMinDistance(readCandleWindow())) : null;
    if (completed) {
      setToolState((state) => ({ ...state, positions: [...state.positions.slice(-11), completed] }));
      setSelectedId(completed.id);
      clearLineSelection();
    }
    setDraft(null);
    onActiveToolChange(null);
  }
  function updatePosition(id: string, update: (position: PositionTool) => PositionTool) { setToolState((state) => ({ ...state, positions: state.positions.map((position) => position.id === id ? update(position) : position) })); }
  function updateChartLine(id: string, update: (line: ChartLine) => ChartLine) { setChartLines((lines) => lines.map((line) => line.id === id ? update(line) : line)); }
  function changeLineStyle(id: string, patch: Partial<LineDefaults>) {
    setChartLines((lines) => lines.map((line) => line.id === id ? { ...line, ...patch } : line));
    setLineDefaults((current) => { const next = { ...current, ...patch }; saveLineDefaults(next); return next; });
    setLineMenu(null);
  }
  function deleteChartLine(id: string) {
    setChartLines((lines) => lines.filter((line) => line.id !== id));
    if (selectedLineId === id) setSelectedLineId(null);
    setLineMenu(null);
  }
  function beginHandle(event: React.MouseEvent, id: string, handle: ResizeHandle) {
    if (draft) return;
    event.stopPropagation();
    event.preventDefault();
    setSelectedId(id);
    setSelectedFibId(null);
    clearLineSelection();
    setDragHandle({ id, handle });
  }
  function clearLineSelection() { setSelectedLineId(null); setLineMenu(null); }
  const previewPosition = draft ? sanitizeDraft(draft, timeGrid()?.interval ?? 60, toolMinDistance(readCandleWindow())) : null;
  const renderedPositions = previewPosition ? [...toolState.positions, previewPosition] : toolState.positions;
  const selectedLine = chartLines.find((line) => line.id === selectedLineId) ?? null;

  function openFibSettings(fib: FibTool) {
    setSelectedFibId(fib.id);
    setSelectedId(null);
    clearLineSelection();
    setFibSettings({ id: fib.id, originalStyle: cloneFibStyle(fib.style) });
  }
  function updateFibStyle(id: string, style: FibStyleSettings) {
    setFibTools((items) => items.map((item) => (item.id === id ? { ...item, style: cloneFibStyle(style) } : item)));
  }
  function toggleFibReverse(fib: FibTool) {
    const nextStyle: FibStyleSettings = { ...cloneFibStyle(fib.style), reverse: !fib.style.reverse };
    updateFibStyle(fib.id, nextStyle);
  }
  function deleteFib(id: string) {
    setFibTools((items) => items.filter((item) => item.id !== id));
    if (selectedFibId === id) setSelectedFibId(null);
    if (fibSettings?.id === id) setFibSettings(null);
  }
  function beginFibMove(event: React.MouseEvent, fib: FibTool) {
    if (liveRef.current.activeFibTool || liveRef.current.activeTool || liveRef.current.activeLineTool) return;
    event.stopPropagation();
    event.preventDefault();
    setSelectedFibId(fib.id);
    setSelectedId(null);
    clearLineSelection();
    if (readOnly) return;
    const point = dataPoint(event);
    if (!point) return;
    setFibMoveDrag({ id: fib.id, startTime: point.t, startPrice: point.p, origin: fib });
  }
  function beginFibHandle(event: React.MouseEvent, id: string, handle: FibHandle) {
    if (liveRef.current.fibDraft) return;
    event.stopPropagation();
    event.preventDefault();
    setSelectedFibId(id);
    setSelectedId(null);
    clearLineSelection();
    setFibHandleDrag({ id, handle });
  }
  const previewFib: FibTool | null = fibDraft ? { ...fibDraft, id: "__fib_draft__", createdAt: 0 } : null;
  const renderedFibs = previewFib ? [...fibTools, previewFib] : fibTools;
  const surfaceWidth = surfaceRef.current?.clientWidth ?? 0;
  const timeAxisHeight = Math.max(0, api?.timeScale().height() ?? 0);
  const priceAxisWidth = Math.max(0, api?.priceScale("right").width() ?? 0);
  const horizontalLines = chartLines.filter((line) => line.orientation === "horizontal");
  const verticalLines = chartLines.filter((line) => line.orientation === "vertical");

  return <div className="position-tool-layer" ref={layerRef}>
    <div className="chart-vertical-line-layer" style={{ bottom: `${timeAxisHeight}px`, right: `${priceAxisWidth}px` }}>
      {verticalLines.map((line) => {
        const coordinate = line.time !== undefined ? timeToX(line.time) : null;
        if (coordinate === null) return null;
        const selected = selectedLineId === line.id;
        return <div key={line.id} inert={drawing} className={`chart-line-tool vertical ${selected ? "is-selected" : ""}`} style={{ left: coordinate, borderLeft: `${line.lineWidth}px ${line.lineStyle} ${line.color}` }} {...toolPress((event) => {
          event.preventDefault();
          event.stopPropagation();
          setSelectedLineId(line.id);
          setSelectedId(null);
          setSelectedFibId(null);
          if (readOnly) return;
          setLineDrag({ id: line.id, orientation: "vertical" });
          document.body.style.cursor = "grabbing";
        })} />;
      })}
    </div>
    <div className={`position-tool-surface ${drawing ? "is-drawing" : ""}`} ref={surfaceRef}>
      {tradeLayerRef && <div className="chart-trade-layer" ref={tradeLayerRef} />}
      {renderedFibs.map((fib) => {
        const x1 = timeToX(fib.startTime);
        const x2 = timeToX(fib.endTime);
        const y1 = priceToY(fib.startPrice);
        const y2 = priceToY(fib.endPrice);
        if (x1 === null || x2 === null || y1 === null || y2 === null) return null;
        const isDraft = fib.id === "__fib_draft__";
        const selected = fib.id === selectedFibId;
        const showHandles = !isDraft && !readOnly && (selected || hoveredFibId === fib.id);
        const leftRaw = Math.min(x1, x2);
        const rightRaw = Math.max(x1, x2);
        const extend = fib.style.extendMode;
        const lineLeft = extend === "left" || extend === "both" ? 0 : leftRaw;
        const lineRight = extend === "right" || extend === "both" ? Math.max(surfaceWidth, rightRaw) : Math.max(rightRaw, leftRaw + 12);
        const lineWidthPx = Math.max(12, lineRight - lineLeft);
        const labelInsideLeft = extend === "left" || extend === "both" || lineLeft < 115;
        const computedLevels = computeFibLevels(fib);
        const computedBands = fib.style.showBackground ? computeFibBands(computedLevels) : [];
        const borderStyle = fib.style.levelLineStyle;
        const trendDash = fib.style.trendLineStyle === "dashed" ? "5 5" : fib.style.trendLineStyle === "dotted" ? "2 4" : undefined;

        return (
          <div
            key={fib.id}
            inert={drawing}
            className={`fib-tool-drawing ${selected ? "is-selected" : ""}`}
            onMouseEnter={() => { if (!isDraft) setHoveredFibId(fib.id); }}
            onMouseLeave={() => { if (!isDraft) setHoveredFibId((cur) => cur === fib.id ? null : cur); }}
          >
            {computedBands.map((band) => {
              const by1 = priceToY(band.fromPrice);
              const by2 = priceToY(band.toPrice);
              if (by1 === null || by2 === null) return null;
              const top = Math.min(by1, by2);
              const height = Math.abs(by2 - by1);
              if (height < 0.5) return null;
              return (
                <div
                  key={`${band.fromValue}-${band.toValue}`}
                  className="fib-tool-band"
                  style={{
                    left: `${lineLeft}px`,
                    width: `${lineWidthPx}px`,
                    top: `${top}px`,
                    height: `${height}px`,
                    background: hexToRgba(band.color, fib.style.backgroundOpacity),
                    pointerEvents: isDraft ? "none" : "auto",
                  }}
                  {...(isDraft ? {} : toolPress((event) => beginFibMove(event, fib)))}
                  onDoubleClick={(event) => {
                    if (isDraft || readOnly) return;
                    event.stopPropagation();
                    openFibSettings(fib);
                  }}
                />
              );
            })}
            {fib.style.showTrendLine && (
              <svg className="fib-tool-trend-svg" aria-hidden="true">
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={fib.style.trendLineColor}
                  strokeWidth={fib.style.trendLineWidth}
                  strokeDasharray={trendDash}
                />
              </svg>
            )}
            {computedLevels.map((level) => {
              const ly = priceToY(level.price);
              if (ly === null) return null;
              const levelText = formatFibLevelValue(level.value);
              const labelText = fib.style.showPrices ? `${levelText} (${priceScaleFormatter(level.price)})` : levelText;
              return (
                <div
                  key={level.id}
                  className="fib-tool-level"
                  style={{
                    left: `${lineLeft}px`,
                    width: `${lineWidthPx}px`,
                    top: `${ly}px`,
                    borderTop: `${fib.style.levelLineWidth}px ${borderStyle} ${level.color}`,
                    pointerEvents: isDraft ? "none" : "auto",
                  }}
                  {...(isDraft ? {} : toolPress((event) => beginFibMove(event, fib)))}
                  onDoubleClick={(event) => {
                    if (isDraft || readOnly) return;
                    event.stopPropagation();
                    openFibSettings(fib);
                  }}
                >
                  <span className={`fib-tool-label ${labelInsideLeft ? "is-inside-left" : "is-outside-left"}`} style={{ color: level.color }}>
                    {labelText}
                  </span>
                </div>
              );
            })}
            {showHandles && <>
              <button type="button" className="fib-tool-handle" style={{ left: `${x1}px`, top: `${y1}px` }} aria-label="调整斐波那契起点" {...toolPress((event) => beginFibHandle(event, fib.id, "start"))} />
              <button type="button" className="fib-tool-handle" style={{ left: `${x2}px`, top: `${y2}px` }} aria-label="调整斐波那契终点" {...toolPress((event) => beginFibHandle(event, fib.id, "end"))} />
            </>}
          </div>
        );
      })}
      {horizontalLines.map((line) => {
        const coordinate = line.price !== undefined ? priceToY(line.price) : null;
        if (coordinate === null) return null;
        const selected = selectedLineId === line.id;
        const lineStyle = { top: coordinate, borderTop: `${line.lineWidth}px ${line.lineStyle} ${line.color}` };
        return <div key={line.id} inert={drawing} className={`chart-line-tool horizontal ${selected ? "is-selected" : ""}`} style={lineStyle} {...toolPress((event) => {
          event.preventDefault();
          event.stopPropagation();
          setSelectedLineId(line.id);
          setSelectedId(null);
          setSelectedFibId(null);
          if (readOnly) return;
          const point = dataPoint(event);
          if (!point) return;
          setLineDrag({ id: line.id, orientation: "horizontal" });
          document.body.style.cursor = "grabbing";
        })} />;
      })}
      {renderedPositions.map((position) => {
        const metrics = calculatePositionMetrics(position, currentPrice, defaults);
        const selected = position.id === selectedId;
        const x1 = timeToX(position.startTime);
        const x2 = timeToX(position.endTime);
        const yEntry = priceToY(position.entryPrice);
        const yTarget = priceToY(position.targetPrice);
        const yStop = priceToY(position.stopPrice);
        if (x1 === null || x2 === null || yEntry === null || yTarget === null || yStop === null) return null;
        const left = `${x1}px`;
        const width = `${Math.max(8, x2 - x1)}px`;
        const targetTop = `${Math.min(yTarget, yEntry)}px`;
        const targetHeight = `${Math.abs(yTarget - yEntry)}px`;
        const stopTop = `${Math.min(yStop, yEntry)}px`;
        const stopHeight = `${Math.abs(yStop - yEntry)}px`;
        const boxTop = `${Math.min(yTarget, yStop, yEntry)}px`;
        const boxHeight = `${Math.max(yTarget, yStop, yEntry) - Math.min(yTarget, yStop, yEntry)}px`;
        const topHandle: "targetY" | "stopY" = yTarget < yStop ? "targetY" : "stopY";
        const bottomHandle: "targetY" | "stopY" = topHandle === "targetY" ? "stopY" : "targetY";
        const topHandleY = Math.min(yTarget, yStop);
        const bottomHandleY = Math.max(yTarget, yStop);
        const showDetails = selected || (!drawing && position.id === hoveredPositionId);
        return <div key={position.id} inert={drawing} className={`position-tool-drawing ${position.direction} ${selected ? "is-selected" : ""}`} style={{ left, width }}>
          <div className="position-tool-zone target" style={{ top: targetTop, height: targetHeight }} /><div className="position-tool-zone stop" style={{ top: stopTop, height: stopHeight }} />
          <div className="position-tool-edge left-edge" style={{ top: boxTop, height: boxHeight }} {...toolPress((event) => beginHandle(event, position.id, "leftX"))} />
          <div className="position-tool-edge right-edge" style={{ top: boxTop, height: boxHeight }} {...toolPress((event) => beginHandle(event, position.id, "rightX"))} />
          <div className="position-tool-line entry" style={{ top: `${yEntry}px` }} {...toolPress((event) => beginHandle(event, position.id, "entryY"))} />
          <div className={`position-tool-line target-line ${topHandle === "targetY" ? "label-above" : "label-below"}`} style={{ top: `${yTarget}px` }} {...toolPress((event) => beginHandle(event, position.id, "targetY"))}>
            {showDetails && <span>止盈 {formatPrice(metrics.targetPrice)}</span>}
          </div>
          <div className={`position-tool-line stop-line ${topHandle === "stopY" ? "label-above" : "label-below"}`} style={{ top: `${yStop}px` }} {...toolPress((event) => beginHandle(event, position.id, "stopY"))}>
            {showDetails && <span>止损 {formatPrice(metrics.stopPrice)}</span>}
          </div>
          {(showDetails || position === previewPosition) && <div className="position-tool-stats" style={{ top: `${yEntry}px` }}>入场 {formatPrice(metrics.entryPrice)} · RR {metrics.riskReward.toFixed(2)} · {formatMoney(metrics.openPnl)}</div>}
          {showDetails && !readOnly && !previewPosition && <div className="position-tool-handles">
            <button type="button" className="position-tool-resize-handle top-left" style={{ top: `${topHandleY}px` }} aria-label="调整上方高度" {...toolPress((event) => beginHandle(event, position.id, topHandle))} />
            <button type="button" className="position-tool-resize-handle bottom-left" style={{ top: `${bottomHandleY}px` }} aria-label="调整下方高度" {...toolPress((event) => beginHandle(event, position.id, bottomHandle))} />
            <button type="button" className="position-tool-resize-handle middle-left" style={{ top: `${yEntry}px` }} aria-label="自由移动左点" {...toolPress((event) => beginHandle(event, position.id, "leftFree"))} />
            <button type="button" className="position-tool-resize-handle middle-right" style={{ top: `${yEntry}px` }} aria-label="左右调整宽度" {...toolPress((event) => beginHandle(event, position.id, "rightX"))} />
          </div>}
        </div>;
      })}
      {selectedLine && <div className="chart-line-editor chart-line-editor-center" onPointerDown={(event) => event.stopPropagation()}>
        <button type="button" aria-label="线条粗细" onClick={() => setLineMenu((current) => current?.id === selectedLine.id && current.kind === "width" ? null : { id: selectedLine.id, kind: "width" })}><span className="pd-line-sample" style={{ borderTopWidth: `${selectedLine.lineWidth}px`, borderTopStyle: selectedLine.lineStyle === "dashed" ? "dashed" : "solid", borderTopColor: selectedLine.color }} />{selectedLine.lineWidth}px <ChevronDown size={12} /></button>
        <button type="button" aria-label="线型实虚" onClick={() => setLineMenu((current) => current?.id === selectedLine.id && current.kind === "lineStyle" ? null : { id: selectedLine.id, kind: "lineStyle" })}><span className="pd-line-sample" style={{ borderTopStyle: selectedLine.lineStyle === "dashed" ? "dashed" : selectedLine.lineStyle === "dotted" ? "dotted" : "solid" }} /> <ChevronDown size={12} /></button>
        <button type="button" aria-label="线条颜色" onClick={() => setLineMenu((current) => current?.id === selectedLine.id && current.kind === "color" ? null : { id: selectedLine.id, kind: "color" })}><span className="pd-color-swatch" style={{ background: selectedLine.color }} /> <ChevronDown size={12} /></button>
        <button type="button" className="chart-line-delete" aria-label="删除线条" onClick={() => deleteChartLine(selectedLine.id)}><Trash2 size={13} /></button>
        {lineMenu?.id === selectedLine.id && lineMenu.kind === "width" && <div className="chart-line-menu">
          <span>粗细</span><div className="chart-line-options">{LINE_WIDTHS.map((width) => <button key={width} type="button" className={selectedLine.lineWidth === width ? "is-active" : ""} onClick={() => changeLineStyle(selectedLine.id, { lineWidth: width })}><span className="pd-line-sample pd-line-sample-lg" style={{ borderTopWidth: `${width}px`, borderTopStyle: selectedLine.lineStyle === "dashed" ? "dashed" : selectedLine.lineStyle === "dotted" ? "dotted" : "solid", borderTopColor: selectedLine.color }} />{width}px</button>)}</div>
        </div>}
        {lineMenu?.id === selectedLine.id && lineMenu.kind === "lineStyle" && <div className="chart-line-menu">
          <span>线型</span><div className="chart-line-options">{LINE_STYLES.map((style) => <button key={style.value} type="button" className={selectedLine.lineStyle === style.value ? "is-active" : ""} onClick={() => changeLineStyle(selectedLine.id, { lineStyle: style.value })}><span className="pd-line-sample pd-line-sample-lg" style={{ borderTopWidth: `${selectedLine.lineWidth}px`, borderTopStyle: style.value === "dashed" ? "dashed" : style.value === "dotted" ? "dotted" : "solid", borderTopColor: selectedLine.color }} />{style.label}</button>)}</div>
        </div>}
        {lineMenu?.id === selectedLine.id && lineMenu.kind === "color" && <div className="chart-line-menu chart-line-color-menu"><span>颜色</span><div className="chart-line-options">{LINE_COLORS.map((color) => <button key={color} type="button" className={selectedLine.color === color ? "is-active" : ""} aria-label={`选择颜色 ${color}`} onClick={() => changeLineStyle(selectedLine.id, { color })}><span className="pd-line-sample pd-line-sample-lg" style={{ borderTopWidth: `${selectedLine.lineWidth}px`, borderTopStyle: selectedLine.lineStyle === "dashed" ? "dashed" : selectedLine.lineStyle === "dotted" ? "dotted" : "solid", borderTopColor: color }} />{LINE_COLOR_NAMES[color]}</button>)}</div></div>}
      </div>}
      {selectedPosition && selectedMetrics && <div className="chart-line-editor position-tool-detail"><span className="chart-line-editor-item is-title">{selectedPosition.direction === "long" ? "多头计划" : "空头计划"}</span><span className="chart-line-editor-item">入场 {formatPrice(selectedMetrics.entryPrice)}</span><span className="chart-line-editor-item">止盈 {formatPrice(selectedMetrics.targetPrice)}</span><span className="chart-line-editor-item">止损 {formatPrice(selectedMetrics.stopPrice)}</span><span className="chart-line-editor-item">RR {selectedMetrics.riskReward.toFixed(2)}</span><button type="button" aria-label="删除测量工具" onClick={() => { setToolState((state) => ({ ...state, positions: state.positions.filter((item) => item.id !== selectedPosition.id) })); setSelectedId(null); }}><Trash2 size={13} /></button></div>}
      {selectedFib && !readOnly && <div className="chart-line-editor chart-line-editor-center" onPointerDown={(event) => event.stopPropagation()}>
        <span className="chart-line-editor-item is-title">斐波那契回撤</span>
        <button type="button" aria-label="斐波那契样式设置" title="样式设置" onClick={() => openFibSettings(selectedFib)}><Settings size={14} />样式</button>
        <button type="button" aria-label="翻转斐波那契方向" title="翻转方向" onClick={() => toggleFibReverse(selectedFib)}><ArrowUpDown size={14} />翻转</button>
        <button type="button" className="chart-line-delete" aria-label="删除斐波那契" title="删除" onClick={() => deleteFib(selectedFib.id)}><Trash2 size={14} /></button>
      </div>}
    </div>
    {fibSettings && (() => {
      const targetFib = fibTools.find((item) => item.id === fibSettings.id);
      if (!targetFib) return null;
      return (
        <FibSettingsDialog
          initialStyle={targetFib.style}
          onPreview={(nextStyle) => updateFibStyle(fibSettings.id, nextStyle)}
          onConfirm={(nextStyle) => {
            updateFibStyle(fibSettings.id, nextStyle);
            setFibDefaultStyle(nextStyle);
            saveFibDefaultStyle(nextStyle);
            setFibSettings(null);
          }}
          onCancel={() => {
            updateFibStyle(fibSettings.id, fibSettings.originalStyle);
            setFibSettings(null);
          }}
        />
      );
    })()}
    <div className="chart-line-axis-layer">{chartLines.map((line) => {
      if (line.orientation !== "horizontal" || line.price === undefined) return null;
      const y = priceToY(line.price);
      const mainHeight = surfaceRef.current?.clientHeight ?? 0;
      if (y === null || y < 0 || y > mainHeight) return null;
      return <div key={`axis-${line.id}`} className="chart-line-axis-tag" style={{ top: y, background: line.color, color: axisTagForeground(line.color) }}>{priceScaleFormatter(line.price)}</div>;
    })}</div>
  </div>;
}
