import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Search,
  Sun,
  Wifi,
  X,
} from "lucide-react";
import {
  getEquityQuotes,
  getMarketGroups,
  type MarketRow,
  type StreamEvent,
} from "./lib/binance";
import { bitgetCfdApi, type GoldSummary, type GoldTicker } from "./lib/bitgetCfdApi";
import type { BitgetConnDiag } from "./BitgetGoldWorkspace";
import { marketRealtime } from "./lib/realtime";
import KlineChart from "./KlineChart";
import ChartSignalAlerts, { SignalAlertProvider } from "./ChartSignalAlerts";
import ContractQuote from "./ContractQuote";
import ChartNote from "./ChartNote";
import TradePanel from "./TradePanel";
import { IndicatorCandles } from "./IndicatorCandles";
import { equityTradeApi, ordinaryTradeApi, isLongSide, type HistoryRow, type PositionRow } from "./lib/tradeApi";
import { TradeModeContext } from "./TradeModeContext";
import { historyOverlayFocusTime, historyRowToOverlay, type HistoryTradeOverlay } from "./lib/tradeHistoryOverlay";
import { HistoryPage, AccountPage } from "./Pages";
import { PositionsDock } from "./PositionsDock";
import { prefetchKlines } from "./lib/klineCache";
import { priceScaleFormatter } from "./lib/priceFormat";
import { v1Path } from "./lib/runtime";
import "./styles.css";
import { equityMarket } from "./MarketData";
import { AccountProvider, useAccount, usePreference } from "./AccountProvider";
import { AccountControl, AccountGate } from "./AccountDialog";
import { ErrorBoundary } from "./ErrorBoundary";
import type { SignalView } from "./SignalPage";

const EquityPerpsPage = lazy(() => import("./EquityPerpsPage"));
const MarketSignalPage = lazy(() => import("./MarketSignalPage"));
const ContractAnalysisAssistant = lazy(() => import("./ContractAnalysisAssistant"));
const PracticePage = lazy(() => import("./PracticePage"));
const SignalPage = lazy(() => import("./SignalPage"));
const BitgetGoldWorkspace = lazy(() => import("./BitgetGoldWorkspace"));
const BitgetPositionsDock = lazy(() => import("./BitgetPositionsDock").then((m) => ({ default: m.BitgetPositionsDock })));
import SignalMarketRail from "./SignalMarketRail";
import { useSignalConfigurations, useSignalSymbolGroups } from "./useSignalDetection";
import { useSignalNotifier } from "./useSignalNotifier";
import { useSignalPageVisible } from "./useSignalClock";
import { readNotifyEnabled, subscribeNotifyEnabled, writeNotifyEnabled } from "./lib/signalNotifications";
import { MarketRailSwitch } from "./MarketRailSwitch";
import MarketWatchlistDialog from "./MarketWatchlistDialog";
import { useMarketWatchlist } from "./useMarketWatchlist";
import { isUsdtMarketSymbol } from "./lib/marketSymbol";
import type { MarketGroups } from "./lib/marketGroups";
import { SignalLayerNotice, useChartSignals, type SignalFocusTarget } from "./ChartSignals";
import { PriceAlertProvider, TopbarMonitorBell, usePriceAlerts, type PriceAlert } from "./PriceAlerts";
import { signalCandleKey } from "./lib/chartSignals";
import { SIGNAL_TYPES, signalRule, signalRowToMarker, type SignalRow } from "./lib/signals";
import { isBitgetSite } from "./lib/siteBrand";

type NavItem = "行情" | "历史" | "账户" | "信号";
type AssetMarket = "binance_crypto" | "binance_equity" | "bitget_gold";
type MarketFilter = "all" | AssetMarket;
const isAssetMarket = (value: unknown): value is AssetMarket =>
  value === "binance_crypto" || value === "binance_equity" || value === "bitget_gold";
const isMarketFilter = (value: unknown): value is MarketFilter =>
  value === "all" || isAssetMarket(value);

function AssetSubTabs({ value, onChange, label }: { value: AssetMarket; onChange: (next: AssetMarket) => void; label: string }) {
  return (
    <div className="asset-subtabs" role="tablist" aria-label={label}>
      <button type="button" role="tab" aria-selected={value === "binance_crypto"} className={`asset-subtab is-crypto ${value === "binance_crypto" ? "active" : ""}`} onClick={() => onChange("binance_crypto")}>
        币安数字
      </button>
      {!isBitgetSite() && (
        <button type="button" role="tab" aria-selected={value === "binance_equity"} className={`asset-subtab is-equity ${value === "binance_equity" ? "active" : ""}`} onClick={() => onChange("binance_equity")}>
          币安美股
        </button>
      )}
      <button type="button" role="tab" aria-selected={value === "bitget_gold"} className={`asset-subtab is-gold ${value === "bitget_gold" ? "active" : ""}`} onClick={() => onChange("bitget_gold")}>
        Bitget 黄金
      </button>
    </div>
  );
}

const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

function formatPrice(price?: number) {
  if (price === undefined) return "—";
  if (price >= 1000) return money.format(price);
  if (price >= 1) return price.toFixed(2);
  return price.toFixed(5);
}

function formatDelta(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

const isTheme = (value: unknown): value is "dark" | "light" => value === "dark" || value === "light";
const isNav = (value: unknown): value is NavItem => value === "行情" || value === "历史" || value === "账户" || value === "信号";
const isPracticeSession = () => new URLSearchParams(window.location.search).get("practice") === "1";
function practicePageHref(): string {
  const target = new URL(window.location.href);
  target.searchParams.set("practice", "1");
  target.hash = "";
  return target.toString();
}
const EMPTY_EXCLUSIONS: string[] = [];
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";
const validEquityWatchlist = (value: unknown): value is string[] | null =>
  value === null || (Array.isArray(value) && value.every((item) => typeof item === "string" && isUsdtMarketSymbol(item)));

function PriceAlertEvaluator({ crypto, equity, gold }: { crypto: Record<string, number>; equity: Record<string, number>; gold: number | null | undefined }) {
  const { evaluatePrices } = usePriceAlerts();
  useEffect(() => {
    evaluatePrices({ crypto, equity, gold });
  }, [crypto, equity, gold, evaluatePrices]);
  return null;
}

function TerminalApp({ initialFilter, onFilterPersist }: { initialFilter: MarketFilter; onFilterPersist: (next: MarketFilter) => void }) {
  const { hydrating, user } = useAccount();
  const [theme, setTheme] = usePreference<"dark" | "light">("theme", document.documentElement.dataset.theme === "light" ? "light" : "dark", isTheme);
  const [activeNav, setActiveNav] = usePreference<NavItem>("activeNav", "行情", isNav);
  const [marketFilter, setMarketFilterState] = useState<MarketFilter>(initialFilter);
  const initialMarket: AssetMarket = initialFilter === "all" ? "binance_crypto" : initialFilter;
  const [activeMarket, setActiveMarketState] = useState<AssetMarket>(initialMarket);
  const [dockMarket, setDockMarket] = useState<AssetMarket>(initialMarket);
  const [mountedEquity, setMountedEquity] = useState(initialMarket === "binance_equity");
  const [mountedGold, setMountedGold] = useState(initialMarket === "bitget_gold");
  const setActiveMarket = useCallback((next: AssetMarket) => {
    setActiveMarketState(next);
    setDockMarket(next);
    if (next === "binance_equity") setMountedEquity(true);
    if (next === "bitget_gold") setMountedGold(true);
  }, []);
  const [subTab, setSubTab] = useState<AssetMarket>(initialMarket);
  const [equitySymbol, setEquitySymbol] = usePreference("equitySymbol", "TSLAUSDT");
  const [, setEquityChart] = usePreference<{ interval: string }>("equityChart", { interval: "15m" });
  const [equityWatchlist] = usePreference<string[] | null>("equityWatchlist", null, validEquityWatchlist);
  const [equityQuotes, setEquityQuotes] = useState<MarketRow[]>([]);
  const [equityStatus, setEquityStatus] = useState<"loading" | "ready" | "error">("loading");
  const [equityWatchlistTick, setEquityWatchlistTick] = useState(0);
  const [equityAccountFocus, setEquityAccountFocus] = useState<{ kind: "stop-loss" | "strategy"; at: number } | null>(null);
  const [equityHistoryOverlay, setEquityHistoryOverlay] = useState<HistoryTradeOverlay | null>(null);
  const [equityDockPositions, setEquityDockPositions] = useState<PositionRow[]>([]);
  const [equityTradeRevision, setEquityTradeRevision] = useState(0);
  const [goldTicker, setGoldTicker] = useState<GoldTicker | null>(null);
  const [goldSummary, setGoldSummary] = useState<GoldSummary | null>(null);
  const [goldRefreshTick, setGoldRefreshTick] = useState(0);
  const [goldConn, setGoldConn] = useState<BitgetConnDiag>({
    status: "connecting", latencyMs: null, tickerOk: null, tickerDetail: "连接中",
    klineOk: null, klineDetail: "同步中", accountOk: null, accountDetail: "同步中",
  });
  const setMarketFilter = useCallback((next: MarketFilter) => {
    setMarketFilterState(next);
    onFilterPersist(next);
    if (next !== "all") {
      setActiveMarket(next);
      setSubTab(next);
    }
  }, [onFilterPersist, setActiveMarket]);
  const handleEquityQuotesChange = useCallback((quotes: MarketRow[], _saved: string[]) => {
    setEquityQuotes(quotes);
  }, []);
  const notifyEnabled = useSyncExternalStore(subscribeNotifyEnabled, readNotifyEnabled);
  const watchlist = useMarketWatchlist(user?.id ?? null);
  const [watchlistDialogOpen, setWatchlistDialogOpen] = useState(false);
  const [railMode, setRailMode] = useState<"markets" | "signals">("markets");
  const [signalKind, setSignalKind] = useState(SIGNAL_TYPES[0].id);
  const [signalView, setSignalView] = useState<SignalView>("types");
  const [notifyPending, setNotifyPending] = useState(false);
  const [notifyMessage, setNotifyMessage] = useState("");
  const [notifyErrorDismissed, setNotifyErrorDismissed] = useState(false);
  const signalRuleDialog = useRef<HTMLDialogElement>(null);
  const [explainedRules, setExplainedRules] = useState<typeof SIGNAL_TYPES | null>(null);
  useEffect(() => {
    if (explainedRules) signalRuleDialog.current?.showModal();
  }, [explainedRules]);
  useEffect(() => {
    if (!notifyMessage) return;
    const timer = window.setTimeout(() => setNotifyMessage(""), 8000);
    return () => window.clearTimeout(timer);
  }, [notifyMessage]);
  const [marketCatalog, setMarketCatalog] = useState<MarketGroups>({ top20: [], all: [] });
  const markets = marketCatalog;
  const [preferredSymbol, saveSelectedSymbol] = usePreference("selectedSymbol", "BTCUSDT", isUsdtMarketSymbol);
  // The account preference seeds a new terminal. Another tab's settings
  // response must never retarget this tab's chart or order ticket.
  const [selectedSymbol, selectLocally] = useState(preferredSymbol);
  const initialSelection = useRef(true);
  const setSelectedSymbol = useCallback((symbol: string) => {
    if (!isUsdtMarketSymbol(symbol)) return;
    initialSelection.current = false;
    selectLocally(symbol);
    saveSelectedSymbol(symbol);
  }, [saveSelectedSymbol]);
  const [chartPreference, setChartPreference] = usePreference<{ interval: string }>("chart", { interval: "15m" });
  const chartSignals = useChartSignals(selectedSymbol, chartPreference.interval);
  const [signalTarget, setSignalTarget] = useState<SignalFocusTarget | null>(null);
  const chartSignal = signalTarget?.row.symbol === selectedSymbol && signalTarget.row.interval === chartPreference.interval ? signalTarget : null;
  const signalTime = chartSignal ? signalRowToMarker(chartSignal.row).time : undefined;
  useEffect(() => {
    if (signalTarget && (!chartSignal || !chartSignals.visible.has(signalCandleKey(signalTarget.row)))) setSignalTarget(null);
  }, [signalTarget, chartSignal, chartSignals.visible]);
  const [showInsightPanel, setShowInsightPanel] = usePreference("showInsightPanel", true, isBoolean);
  const [marketStatus, setMarketStatus] = useState<"loading" | "ready" | "error">("loading");
  const [marketAttempt, setMarketAttempt] = useState(0);
  const reloadWatchlist = () => {
    void watchlist.reload();
    setMarketAttempt((attempt) => attempt + 1);
  };
  const [connection, setConnection] = useState<"connecting" | "live" | "disconnected">("connecting");
  const [disconnectReason, setDisconnectReason] = useState<"auth" | "network" | "timeout" | null>(null);
  const [restFallback, setRestFallback] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  const [dockOpen, setDockOpen] = useState(false);
  const [dockTab, setDockTab] = useState<"positions" | "orders" | "history">("positions");
  const [manualTpEdit, setManualTpEdit] = useState<{ row: PositionRow; price: number; at: number } | null>(null);
  const [historyOverlay, setHistoryOverlay] = useState<HistoryTradeOverlay | null>(null);
  const wsRef = useRef<HTMLElement | null>(null);
  const [dockPositions, setDockPositions] = useState<PositionRow[]>([]);
  const [tradeRevision, setTradeRevision] = useState(0);
  const [diagOpen, setDiagOpen] = useState(false);
  const [tlsProbe, setTlsProbe] = useState<{ ok: boolean; ms: number } | null>(null);
  const [tickerOk, setTickerOk] = useState(false);
  const [klineOk, setKlineOk] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [accountFocus, setAccountFocus] = useState<{ kind: "stop-loss" | "strategy"; at: number } | null>(null);
  const [stopPriceRequest, setStopPriceRequest] = useState<{ value: string; at: number } | null>(null);
  const pendingTickersRef = useRef(new Map<string, Extract<StreamEvent, { type: "ticker" }>>());
  const tickerSymbolsRef = useRef<readonly string[]>([]);
  const selectedSymbolRef = useRef(selectedSymbol);
  const tickerSymbolsKey = useMemo(() => marketCatalog.all.map((row) => row.symbol).join(","), [marketCatalog.all]);
  useEffect(() => { tickerSymbolsRef.current = tickerSymbolsKey ? tickerSymbolsKey.split(",") : []; }, [tickerSymbolsKey]);
  useEffect(() => { selectedSymbolRef.current = selectedSymbol; }, [selectedSymbol]);
  const [structuresContainer, setStructuresContainer] = useState<HTMLElement | null>(null);
  const [overviewContainer, setOverviewContainer] = useState<HTMLElement | null>(null);
  const assistantOpener = useRef<HTMLElement | null>(null);

  function openAssistant() {
    assistantOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setShowAssistant(true);
  }

  function openSignal(row: SignalRow, onFocused?: () => void) {
    setHistoryOverlay(null);
    chartSignals.setRowVisible(row, true);
    setSelectedSymbol(row.symbol);
    setChartPreference((previous) => ({ ...previous, interval: row.interval }));
    setSignalTarget((previous) => ({ row, onFocused, key: (previous?.key ?? 0) + 1 }));
    setShowAssistant(false);
  }

  const [notifyConfigs] = useSignalConfigurations();
  const [notifySymbolGroups] = useSignalSymbolGroups();
  const [excluded] = usePreference<string[]>("excludedSymbols", EMPTY_EXCLUSIONS, (value): value is string[] =>
    Array.isArray(value) && value.every(symbol => typeof symbol === "string"));
  // Remount the collector and poll immediately on foreground entry, independently of OS permissions.
  const pageVisible = useSignalPageVisible();
  const chartActive = pageVisible && activeNav === "行情" && !showAssistant;
  const { error: notifyError, monitored } = useSignalNotifier({ enabled: notifyEnabled, chartActive, markets, watchlistSymbols: watchlist.symbols, configs: notifyConfigs, symbolGroups: notifySymbolGroups, onOpen: (row) => {
    setActiveNav("行情");
    setRailMode("signals");
    openSignal(row);
  } });
  useEffect(() => {
    setNotifyErrorDismissed(false);
  }, [notifyError]);
  const visibleNotifyFeedback = notifyMessage || (!notifyErrorDismissed ? notifyError : "");

  async function toggleSignalNotifications() {
    if (notifyEnabled) {
      writeNotifyEnabled(false);
      setNotifyMessage("新信号通知已关闭。");
      return;
    }
    if (typeof Notification === "undefined") {
      setNotifyMessage("此页面无法使用系统通知。请用支持通知的浏览器打开 HTTPS 站点。");
      return;
    }
    setNotifyPending(true);
    try {
      const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
      if (permission === "granted") {
        writeNotifyEnabled(true);
        setNotifyMessage("新信号通知已开启。保持页面打开即可接收已配置范围和周期的新信号。");
      } else {
        setNotifyMessage(permission === "denied" ? "通知权限被阻止。请在浏览器的网站设置中允许通知，再点击铃铛。" : "尚未授权通知。点击铃铛并选择允许即可开启。");
      }
    } catch {
      setNotifyMessage("无法申请通知权限。请检查浏览器的网站通知设置。");
    } finally {
      setNotifyPending(false);
    }
  }
  const notificationActions = {
    enabled: notifyEnabled, pending: notifyPending,
    toggle: toggleSignalNotifications, showRule: () => setExplainedRules(SIGNAL_TYPES),
  };

  function toggleTheme() {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "light" ? "#ffffff" : "#111214");
    try {
      // Cache only signed-out/personal theme for first paint. Guest browsing
      // must not persist a preference locally or to the shared account.
      localStorage.setItem("market-theme", theme);
    } catch {
      // Keep the active theme even if the browser blocks saving preferences.
    }
  }, [theme, user]);

  useEffect(() => {
    if (!user) {
      setMarketStatus("loading");
      setMarketCatalog({ top20: [], all: [] });
      return;
    }
    let cancelled = false;
    getMarketGroups().then((data) => {
      if (cancelled) return;
      setMarketCatalog(data);
      setMarketStatus("ready");
    }).catch(() => { if (!cancelled) setMarketStatus("error"); });
    return () => { cancelled = true; };
  }, [marketAttempt, user]);

  const activeMarkets = useMemo(() => {
    const bySymbol = new Map(markets.all.map((row) => [row.symbol, row]));
    return watchlist.symbols.flatMap((symbol) => {
      const row = bySymbol.get(symbol);
      return row ? [row] : [];
    });
  }, [markets.all, watchlist.symbols]);

  useEffect(() => {
    if (!user || hydrating || marketStatus !== "ready" || !watchlist.ready) return;
    if (!initialSelection.current || !markets.all.length) return;
    initialSelection.current = false;
    if (activeMarkets.length && !markets.all.some((row) => row.symbol === selectedSymbol)) {
      setSelectedSymbol(activeMarkets[0].symbol);
    }
  }, [activeMarkets, hydrating, marketStatus, markets.all, selectedSymbol, setSelectedSymbol, user, watchlist.ready]);

  const selected = markets.all.find((row) => row.symbol === selectedSymbol);
  const priceMap = useMemo(() => Object.fromEntries(marketCatalog.all.filter((row) => row.lastPrice > 0).map((row) => [row.symbol, row.lastPrice])), [marketCatalog.all]);
  const selectedPrice = priceMap[selectedSymbol];
  const selectedPercent = selectedPrice !== undefined && Number.isFinite(selected?.priceChangePercent) ? selected?.priceChangePercent : undefined;
  const priceText = formatPrice(selectedPrice);
  const changeText = selectedPercent === undefined ? "—" : formatDelta(selectedPercent);
  const changeTone = selectedPercent === undefined ? "" : selectedPercent >= 0 ? "positive" : "negative";
  const symbolQuote = <>
    <span className="kline-price">{priceText}</span>
    <span className="kline-change"><small>24h</small><span className={changeTone}>{changeText}</span></span>
  </>;
  const panelVisible = !!selectedSymbol;
  useEffect(() => { if (!selectedSymbol) setShowAssistant(false); }, [selectedSymbol]);
  const connectionLabel = connection === "disconnected" && restFallback
    ? "REST 兜底"
    : { connecting: "连接中", live: "实时连接", disconnected: "连接中断" }[connection];
  const latencyInfo = (() => {
    if (connection === "disconnected") return { text: "-- ms", tone: "bad" };
    if (latency === null) return { text: "-- ms", tone: "fair" };
    const ms = Math.min(999, Math.max(0, Math.round(latency)));
    return { text: `${ms} ms`, tone: ms < 200 ? "good" : ms < 500 ? "fair" : "bad" };
  })();
  const refreshPositions = useCallback(() => ordinaryTradeApi.positions().then((rows) => { setDockPositions(rows); }).catch(() => undefined), []);
  const refreshChartTrading = useCallback(() => {
    setTradeRevision((revision) => revision + 1);
    void refreshPositions();
  }, [refreshPositions]);
  const handleOpenSuccess = refreshChartTrading;
  const handleViewPosition = useCallback((openedSymbol: string) => {
    setSelectedSymbol(openedSymbol);
    setActiveNav("行情");
    setDockOpen(true);
    void refreshPositions();
  }, [refreshPositions, setActiveNav, setSelectedSymbol]);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const loadCount = () => { if (!cancelled) void refreshPositions(); };
    void loadCount();
    const timer = window.setInterval(loadCount, 10_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [user, refreshPositions]);

  async function probeTls() {
    const started = performance.now();
    try {
      const response = await fetch(v1Path("/health"), { cache: "no-store", signal: AbortSignal.timeout(8000) });
      setTlsProbe({ ok: response.ok, ms: Math.round(performance.now() - started) });
    } catch {
      setTlsProbe({ ok: false, ms: Math.round(performance.now() - started) });
    }
  }
  useEffect(() => { if (diagOpen) void probeTls(); }, [diagOpen]);

  const wsDisconnectDetail = disconnectReason === "auth"
    ? "鉴权刷新重连中"
    : disconnectReason === "timeout"
      ? "心跳超时重连中"
      : "线路断开重连中";
  const catalogStatus = marketStatus;
  const connStages = [
    { name: "域名 / TLS / 证书", ok: tlsProbe?.ok ?? null, detail: tlsProbe ? (tlsProbe.ok ? `握手 ${tlsProbe.ms}ms` : "握手失败/超时") : "待检测" },
    { name: "REST 行情目录", ok: catalogStatus === "ready" ? true : catalogStatus === "error" ? false : null, detail: catalogStatus === "ready" ? "已同步" : catalogStatus === "error" ? "同步失败" : "同步中" },
    { name: "WS 握手 / 鉴权", ok: connection === "live" ? true : connection === "disconnected" ? false : null, detail: connection === "live" ? "已连接" : connection === "disconnected" ? wsDisconnectDetail : "连接中" },
    { name: "WS ticker 推送", ok: tickerOk ? true : restFallback ? null : connection === "disconnected" ? false : null, detail: tickerOk ? "收到报价" : restFallback ? "REST 兜底更新中" : "未收到" },
    { name: "WS kline 推送", ok: klineOk ? true : restFallback ? null : connection === "disconnected" ? false : null, detail: klineOk ? "收到K线" : restFallback ? "REST 兜底更新中" : "未收到" },
  ];
  useEffect(() => {
    if (!user) {
      setConnection("connecting");
      setDisconnectReason(null);
      setRestFallback(false);
      return;
    }
    setConnection("connecting");
    setDisconnectReason(null);
    setRestFallback(false);
    setLatency(null);
    setTickerOk(false);
    setKlineOk(false);
    // ticker 过滤走 ref 动态列表、kline 用通配，
    // 列表/切币变化不再触发重订阅（活连接重发订阅帧，无断档）。
    const unsubscribe = marketRealtime.subscribe({ symbol: "*", interval: "15m", tickerSymbols: () => (tickerSymbolsRef.current.length ? tickerSymbolsRef.current : [selectedSymbolRef.current].filter(Boolean)), handler: (event: StreamEvent) => {
      if (event.type === "disconnected") {
        setConnection("disconnected");
        setDisconnectReason(event.reason ?? "network");
        if (event.fallbackActive) setRestFallback(true);
        setLatency(null);
        setTickerOk(false);
        setKlineOk(false);
      }
      if (event.type === "error") {
        setConnection("disconnected");
        setDisconnectReason("network");
        setLatency(null);
        setTickerOk(false);
        setKlineOk(false);
      }
      if (event.type === "latency") {
        setLatency(event.ms);
        setConnection("live");
        setDisconnectReason(null);
        setRestFallback(false);
      }
      if (event.type === "kline") {
        if (event.source === "rest") setRestFallback(true);
        else setKlineOk(true);
      }
      if (event.type === "ticker") {
        if (event.source === "rest") {
          setRestFallback(true);
        } else {
          setConnection("live");
          setDisconnectReason(null);
          setRestFallback(false);
          setTickerOk(true);
        }
        pendingTickersRef.current.set(event.symbol, event);
      }
    } });
    // 后端单条 !ticker@arr 已采集全合约，此处订阅不新增币安负载；UI 500ms 聚合避免逐消息渲染。
    const flush = window.setInterval(() => {
      const pending = pendingTickersRef.current;
      if (!pending.size) return;
      const batch = new Map(pending);
      pending.clear();
      setMarketCatalog((current) => {
        const update = (rows: MarketRow[]) => rows.map((row) => {
          const tick = batch.get(row.symbol);
          if (!tick || (tick.eventTime ?? 0) < (row.eventTime ?? 0)) return row;
          return { ...row, lastPrice: tick.price, priceChangePercent: tick.changePercent, eventTime: tick.eventTime,
            highPrice: tick.highPrice ?? row.highPrice, lowPrice: tick.lowPrice ?? row.lowPrice,
            quoteVolume: tick.quoteVolume ?? row.quoteVolume };
        });
        return { top20: update(current.top20), all: update(current.all) };
      });
    }, 500);
    return () => { window.clearInterval(flush); unsubscribe(); pendingTickersRef.current.clear(); };
  }, [user]);

  const handleToggleDock = useCallback(() => setDockOpen((open) => !open), []);
  const handleCloseManualTpEdit = useCallback(() => setManualTpEdit(null), []);
  const handleStopPrice = useCallback((p: number) => setStopPriceRequest({ value: priceScaleFormatter(p), at: Date.now() }), []);
  const handleEditManualTakeProfit = useCallback((row: PositionRow, price: number) => setManualTpEdit({ row, price, at: Date.now() }), []);
  const handleTradeNavigate = useCallback((kind: "stop-loss" | "strategy") => {
    setAccountFocus({ kind, at: Date.now() });
    setActiveNav("账户");
  }, [setActiveNav]);
  const handleSelectHistory = useCallback((row: HistoryRow) => {
    const overlay = historyRowToOverlay(row);
    setSelectedSymbol(row.symbol);
    setActiveNav("行情");
    setShowAssistant(false);
    setHistoryOverlay(overlay);
  }, [setActiveNav, setSelectedSymbol]);
  const handleClearHistoryOverlay = useCallback(() => setHistoryOverlay(null), []);

  useEffect(() => {
    if (!user || isBitgetSite()) return;
    let cancelled = false;
    const controller = new AbortController();
    void getEquityQuotes(controller.signal)
      .then((rows) => {
        if (cancelled) return;
        setEquityQuotes(rows);
        setEquityStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setEquityStatus("error");
      });
    const unsubscribe = equityMarket.marketRealtime.subscribe({
      symbol: "*",
      interval: "1m",
      handler(event) {
        if (event.type !== "ticker") return;
        setEquityQuotes((current) => current.map((row) => row.symbol === event.symbol
          ? { ...row, lastPrice: event.price, priceChangePercent: event.changePercent, highPrice: event.highPrice ?? row.highPrice, lowPrice: event.lowPrice ?? row.lowPrice, quoteVolume: event.quoteVolume ?? row.quoteVolume }
          : row));
      },
    });
    return () => { cancelled = true; controller.abort(); unsubscribe(); };
  }, [user]);

  useEffect(() => {
    if (!user || activeMarket === "bitget_gold") return;
    let cancelled = false;
    const loadGold = () => {
      void bitgetCfdApi.ticker()
        .then((t) => { if (!cancelled) setGoldTicker(t); })
        .catch(() => undefined);
    };
    loadGold();
    const timer = window.setInterval(loadGold, 5000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [user, activeMarket]);

  const activeEquityMarkets = useMemo(() => {
    if (isBitgetSite()) return [];
    if (equityWatchlist !== null) {
      const savedSet = new Set(equityWatchlist);
      return equityQuotes.filter((row) => savedSet.has(row.symbol));
    }
    return equityQuotes.filter((row) => row.rank && row.rank <= 20);
  }, [equityQuotes, equityWatchlist]);

  const equitySignalSymbols = useMemo(
    () => (activeEquityMarkets.length ? activeEquityMarkets.map((row) => row.symbol) : ["TSLAUSDT", "NVDAUSDT", "AAPLUSDT", "MSFTUSDT", "AMZNUSDT", "METAUSDT", "GOOGLUSDT", "QQQUSDT"]),
    [activeEquityMarkets],
  );

  const handleSelectEquityHistory = useCallback((row: HistoryRow) => {
    setEquitySymbol(row.symbol);
    setEquityHistoryOverlay(historyRowToOverlay(row));
    setActiveMarket("binance_equity");
    setActiveNav("行情");
  }, [setActiveNav, setEquitySymbol]);

  const handleSelectCryptoHistory = useCallback((row: HistoryRow) => {
    setActiveMarket("binance_crypto");
    handleSelectHistory(row);
  }, [handleSelectHistory]);

  useEffect(() => {
    if (!user || isBitgetSite() || activeNav !== "行情" || !dockOpen || dockMarket !== "binance_equity") return;
    let alive = true;
    let timer: number | undefined;
    const poll = async () => {
      try {
        const list = await equityTradeApi.positions();
        if (alive) setEquityDockPositions(list);
      } catch {
        /* ignore transient polling failures */
      }
      if (alive) timer = window.setTimeout(poll, 8000);
    };
    void poll();
    return () => { alive = false; if (timer !== undefined) window.clearTimeout(timer); };
  }, [user, activeNav, dockOpen, dockMarket, equityTradeRevision]);

  useEffect(() => {
    if (!user || activeNav !== "行情" || !dockOpen || dockMarket !== "bitget_gold") return;
    let alive = true;
    const poll = () => {
      void bitgetCfdApi.summary(false)
        .then((data) => {
          if (!alive) return;
          setGoldSummary(data);
          if (data.ticker) setGoldTicker(data.ticker);
        })
        .catch(() => undefined);
    };
    poll();
    const timer = window.setInterval(poll, 8000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [user, activeNav, dockOpen, dockMarket, goldRefreshTick]);

  const equityPriceMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const row of equityQuotes) {
      if (row.lastPrice > 0) map[row.symbol] = row.lastPrice;
    }
    return map;
  }, [equityQuotes]);

  const refreshEquityTrading = useCallback(() => setEquityTradeRevision((n) => n + 1), []);
  const refreshGoldTrading = useCallback(() => setGoldRefreshTick((n) => n + 1), []);

  if (hydrating || !user) return <AccountGate loading={hydrating} />;

  const dockMarketSwitch = (
    <div className="positions-dock-markets" role="group" aria-label="交易抽屉资产类型">
      <button type="button" className={`positions-dock-market is-crypto${dockMarket === "binance_crypto" ? " active" : ""}`} aria-pressed={dockMarket === "binance_crypto"} onClick={() => { setDockMarket("binance_crypto"); setDockOpen(true); }}>数字</button>
      {!isBitgetSite() && <button type="button" className={`positions-dock-market is-equity${dockMarket === "binance_equity" ? " active" : ""}`} aria-pressed={dockMarket === "binance_equity"} onClick={() => { setDockMarket("binance_equity"); setDockOpen(true); }}>美股</button>}
      <button type="button" className={`positions-dock-market is-gold${dockMarket === "bitget_gold" ? " active" : ""}`} aria-pressed={dockMarket === "bitget_gold"} onClick={() => { setDockMarket("bitget_gold"); setDockOpen(true); }}>黄金</button>
    </div>
  );
  const tradeToggle = <button type="button" className={`chart-trade-toggle ${dockOpen ? "active" : ""}`} aria-label={dockOpen ? "收起交易抽屉" : "打开交易抽屉"} aria-expanded={dockOpen} title={dockOpen ? "收起交易抽屉" : "打开交易抽屉"} onClick={handleToggleDock}><ArrowLeftRight size={12} aria-hidden="true" />交易 {dockOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}</button>;
  const tradeDrawer = <PositionsDock key={user?.id} active={activeNav === "行情" && dockOpen && dockMarket === "binance_crypto" && !showAssistant} tradeRevision={tradeRevision} rows={dockPositions} prices={priceMap} open={dockOpen} onToggle={handleToggleDock} onOpenSymbol={(sym) => { setActiveMarket("binance_crypto"); setSelectedSymbol(sym); }} onSelectHistory={handleSelectCryptoHistory} onChanged={refreshChartTrading} selectedSymbol={activeMarket === "binance_crypto" ? selectedSymbol : ""} manualTpEdit={manualTpEdit} onManualTpEditClose={handleCloseManualTpEdit} marketSwitch={dockMarketSwitch} activeTab={dockTab} onTabChange={setDockTab} />;
  const equityTradeDrawer = (
    <TradeModeContext.Provider value="equity">
      <PositionsDock
        key={`${user?.id}:equity-dock`}
        active={activeNav === "行情" && dockOpen && dockMarket === "binance_equity"}
        tradeRevision={equityTradeRevision}
        rows={equityDockPositions}
        prices={equityPriceMap}
        open={dockOpen}
        onToggle={handleToggleDock}
        onOpenSymbol={(sym) => { setActiveMarket("binance_equity"); setEquitySymbol(sym); }}
        onSelectHistory={handleSelectEquityHistory}
        onChanged={refreshEquityTrading}
        selectedSymbol={activeMarket === "binance_equity" ? equitySymbol : ""}
        marketSwitch={dockMarketSwitch}
        activeTab={dockTab}
        onTabChange={setDockTab}
      />
    </TradeModeContext.Provider>
  );
  const goldInstrument = goldSummary?.binding.instrument;
  const goldTradeDrawer = (
    <Suspense fallback={null}>
      <BitgetPositionsDock
        open={dockOpen}
        bound={Boolean(goldSummary?.binding.bound)}
        positions={goldSummary?.positions ?? []}
        orders={goldSummary?.orders ?? []}
        exposure={goldSummary?.exposure ?? null}
        ticker={goldTicker}
        strategies={goldSummary?.strategies?.items ?? []}
        contractSize={Math.max(1, Number(goldInstrument?.contractSize ?? 100) || 100)}
        pricePrecision={goldInstrument?.pricePrecision || 2}
        minQty={Math.max(0.001, Number(goldInstrument?.minQty ?? 0.01) || 0.01)}
        qtyStep={Math.max(0.001, Number(goldInstrument?.qtyStep ?? 0.01) || 0.01)}
        onChanged={refreshGoldTrading}
        marketSwitch={dockMarketSwitch}
        activeTab={dockTab}
        onTabChange={setDockTab}
      />
    </Suspense>
  );
  const unifiedTradeDrawer = dockMarket === "binance_crypto"
    ? <TradeModeContext.Provider value="ordinary">{tradeDrawer}</TradeModeContext.Provider>
    : dockMarket === "binance_equity" && !isBitgetSite()
      ? equityTradeDrawer
      : goldTradeDrawer;
  const showCryptoInRail = marketFilter === "all" || marketFilter === "binance_crypto";
  const showEquityInRail = !isBitgetSite() && (marketFilter === "all" || marketFilter === "binance_equity");
  const showGoldInRail = marketFilter === "all" || marketFilter === "bitget_gold";
  const visibleRailCount = (showCryptoInRail ? activeMarkets.length : 0)
    + (showEquityInRail ? activeEquityMarkets.length : 0)
    + (showGoldInRail ? 1 : 0);
  const goldPrice = goldTicker?.mid ?? goldTicker?.bid ?? goldTicker?.ask;
  const goldDelta = goldTicker?.changePercent ?? null;

  const unifiedMarketRail = (
    <aside className="market-rail" aria-label="多资产行情与信号">
      <MarketRailSwitch railMode={railMode} setRailMode={setRailMode} />
      {railMode === "signals" ? <SignalMarketRail notificationActions={notificationActions} markets={markets} watchlistSymbols={watchlist.symbols} active={activeNav === "行情"} selectedSymbol={selectedSymbol} selectedInterval={chartPreference.interval} chartRows={chartSignals.recent} visibleSignals={chartSignals.visible} signalControls={chartSignals.controls}
        onOpenSignal={(row) => { setActiveMarket("binance_crypto"); openSignal(row); }} onCancelSignal={row => chartSignals.setRowVisible(row, false)} onOpenArchive={(kind) => { setSignalKind(signalRule(kind).id); setSignalView("archive"); setSubTab("binance_crypto"); setActiveNav("信号"); }} /> : <>
      <div className="rail-asset-filter" role="tablist" aria-label="标的分类筛选">
        <button type="button" role="tab" aria-selected={marketFilter === "all"} className={marketFilter === "all" ? "active" : ""} onClick={() => setMarketFilter("all")}>全部</button>
        <button type="button" role="tab" aria-selected={marketFilter === "binance_crypto"} className={marketFilter === "binance_crypto" ? "active" : ""} onClick={() => setMarketFilter("binance_crypto")}>数字</button>
        {!isBitgetSite() && <button type="button" role="tab" aria-selected={marketFilter === "binance_equity"} className={marketFilter === "binance_equity" ? "active" : ""} onClick={() => setMarketFilter("binance_equity")}>美股</button>}
        <button type="button" role="tab" aria-selected={marketFilter === "bitget_gold"} className={marketFilter === "bitget_gold" ? "active" : ""} onClick={() => setMarketFilter("bitget_gold")}>黄金</button>
      </div>
      {marketFilter !== "bitget_gold" && (
        <button
          type="button"
          className="search-box search-trigger"
          aria-haspopup="dialog"
          onClick={() => {
            if (marketFilter === "binance_equity") {
              setActiveMarket("binance_equity");
              setEquityWatchlistTick((t) => t + 1);
            } else {
              setWatchlistDialogOpen(true);
            }
          }}
        >
          <Search size={15} aria-hidden="true" />
          <span>添加自选</span>
        </button>
      )}
      <div className="rail-label-row"><span>标的</span><span>最新价 / 24H</span></div>
      {showCryptoInRail && watchlist.error && <div className="watchlist-error" role="alert"><span>{watchlist.error}</span><button type="button" onClick={watchlist.retry} disabled={watchlist.loading || watchlist.saving}>重试</button><button type="button" onClick={reloadWatchlist} disabled={watchlist.loading || watchlist.saving}>重新读取</button></div>}
      <div className="market-list">
        {showCryptoInRail && marketStatus === "loading" && <div className="loading-row" role="status"><RefreshCw size={14} className="spin" /> {isBitgetSite() ? "正在同步 Bitget 合约…" : "正在同步币安合约…"}</div>}
        {showCryptoInRail && marketStatus === "error" && (
          <div className="loading-row">
            <span role="status">{isBitgetSite() ? "Bitget 行情同步失败" : "币安行情同步失败"}</span>
            <button className="market-retry" type="button" onClick={() => {
              setMarketStatus("loading");
              setMarketAttempt((previous) => previous + 1);
            }}>重试</button>
          </div>
        )}
        {showCryptoInRail && marketStatus === "ready" && watchlist.loading && <div className="loading-row" role="status"><RefreshCw size={14} className="spin" />正在读取自选…</div>}
        {showCryptoInRail && marketStatus === "ready" && !watchlist.loading && !watchlist.error && activeMarkets.length === 0 && marketFilter === "binance_crypto" && <div className="watchlist-empty" role="status">暂无自选</div>}
        {showEquityInRail && equityStatus === "ready" && activeEquityMarkets.length === 0 && marketFilter === "binance_equity" && <div className="watchlist-empty" role="status">暂无自选</div>}
        {showCryptoInRail && activeMarkets.map((row) => (
          <button
            key={`crypto:${row.symbol}`}
            className={`market-row ${activeMarket === "binance_crypto" && selectedSymbol === row.symbol ? "selected" : ""}`}
            onClick={() => { setActiveMarket("binance_crypto"); setSelectedSymbol(row.symbol); }}
            onMouseEnter={() => prefetchKlines(row.symbol, chartPreference.interval)}
          >
            <div className="market-name">
              <strong>{row.baseAsset}<span>/USDT</span>{marketFilter === "all" && <em className="asset-tag is-crypto">数字</em>}</strong>
              <small>{row.marketCap !== undefined && row.marketCap > 0 ? `市值 ${compact.format(row.marketCap)} · ` : ""}{compact.format(row.quoteVolume)} vol</small>
            </div>
            <div className="market-quote">
              <strong>{formatPrice(row.lastPrice || undefined)}</strong>
              <small className={row.lastPrice ? (row.priceChangePercent >= 0 ? "positive" : "negative") : undefined}>{row.lastPrice ? formatDelta(row.priceChangePercent) : "—"}</small>
            </div>
          </button>
        ))}
        {showEquityInRail && activeEquityMarkets.map((row) => (
          <button
            key={`equity:${row.symbol}`}
            className={`market-row ${activeMarket === "binance_equity" && equitySymbol === row.symbol ? "selected" : ""}`}
            onClick={() => { setActiveMarket("binance_equity"); setEquitySymbol(row.symbol); }}
          >
            <div className="market-name">
              <strong>{row.baseAsset}<span>/USDT</span>{marketFilter === "all" && <em className="asset-tag is-equity">美股</em>}</strong>
              <small>{row.profile?.name ?? "币安美股永续"}</small>
            </div>
            <div className="market-quote">
              <strong>{formatPrice(row.lastPrice || undefined)}</strong>
              <small className={row.lastPrice ? (row.priceChangePercent >= 0 ? "positive" : "negative") : undefined}>{row.lastPrice ? formatDelta(row.priceChangePercent) : "—"}</small>
            </div>
          </button>
        ))}
        {showGoldInRail && (
          <button
            key="gold:XAUUSD"
            className={`market-row ${activeMarket === "bitget_gold" ? "selected" : ""}`}
            onClick={() => setActiveMarket("bitget_gold")}
          >
            <div className="market-name">
              <strong>XAU<span>/USD</span>{marketFilter === "all" && <em className="asset-tag is-gold">黄金</em>}</strong>
              <small>{goldTicker?.marketClosed ? "休市中 · Bitget TradFi" : "Bitget 黄金 CFD"}</small>
            </div>
            <div className="market-quote">
              <strong>{goldPrice != null && goldPrice > 0 ? priceScaleFormatter(goldPrice) : "—"}</strong>
              <small className={goldDelta !== null ? (goldDelta >= 0 ? "positive" : "negative") : undefined}>{goldDelta !== null ? formatDelta(goldDelta) : "—"}</small>
            </div>
          </button>
        )}
      </div>
      <div className="rail-footer"><div><span className={`status-light ${marketStatus === "ready" ? "is-live" : ""}`} /> {marketFilter === "all" ? "多资产统一终端" : marketFilter === "binance_equity" ? "Binance Equities" : marketFilter === "bitget_gold" ? "Bitget TradFi" : isBitgetSite() ? "Bitget Futures" : "Binance Futures"}</div><span>{visibleRailCount} 个标的</span></div>
      </>}
    </aside>
  );

  const handleJumpToAlert = useCallback((alert: PriceAlert) => {
    setActiveNav("行情");
    if (alert.market === "binance_equity") {
      setActiveMarket("binance_equity");
      setEquitySymbol(alert.symbol);
    } else if (alert.market === "bitget_gold") {
      setActiveMarket("bitget_gold");
    } else {
      setActiveMarket("binance_crypto");
      setSelectedSymbol(alert.symbol);
    }
  }, [setActiveMarket, setActiveNav, setEquitySymbol, setSelectedSymbol]);

  return (
    <PriceAlertProvider userId={user?.id} onJumpToAlert={handleJumpToAlert}>
    <PriceAlertEvaluator crypto={priceMap} equity={equityPriceMap} gold={goldPrice} />
    <div className={`terminal-shell${activeMarket === "binance_equity" ? " is-equity-shell" : activeMarket === "bitget_gold" ? " is-gold-shell" : ""}`}>
      <header className="topbar">
        <div className="brand-lockup"><img className="brand-logo" src={`${import.meta.env.BASE_URL}favicon.png`} alt={isBitgetSite() ? "Bitget" : "ORBITAL"} /><div><div className="brand-name">ORBITAL</div><div className="brand-sub">{activeMarket === "binance_equity" ? "BINANCE EQUITIES" : activeMarket === "bitget_gold" ? "BITGET GOLD CFD" : isBitgetSite() ? "BITGET FUTURES" : "MULTI-ASSET TERMINAL"}</div></div></div>
        <nav className="main-nav" aria-label="主导航">
          {(["行情", "信号", "历史", "账户"] as NavItem[]).map((item) => (
            <button key={item} className={`nav-item ${activeNav === item ? "active" : ""}`} onClick={() => setActiveNav(item)}>
              {item === "历史" ? "订单" : item}
            </button>
          ))}
          <a className="nav-item" href={practicePageHref()} target="_blank" rel="noopener noreferrer">练习</a>
        </nav>
        <div className="top-actions">
          <TopbarMonitorBell onJumpToAlert={handleJumpToAlert} />
          <div className={`connection-status is-${latencyInfo.tone}`} role="button" tabIndex={0} title="点击查看连接分层诊断" onClick={() => setDiagOpen((open) => !open)} onKeyDown={(event) => { if (event.key === "Enter") setDiagOpen((open) => !open); }}><span className={`status-light ${connection === "live" ? "is-live" : ""}`} /> {connectionLabel}<span className="conn-latency">{latencyInfo.text}</span></div>
          {diagOpen && <div className="conn-diag" role="dialog" aria-label="连接分层诊断">
            <header><strong>连接分层诊断</strong><button type="button" onClick={() => void probeTls()}>重新检测</button><button type="button" aria-label="关闭" onClick={() => setDiagOpen(false)}><X size={13} /></button></header>
            {connStages.map((stage) => <div key={stage.name} className="conn-diag-row">
              <span className={`conn-dot ${stage.ok === true ? "ok" : stage.ok === false ? "bad" : "idle"}`} />
              <span className="conn-diag-name">{stage.name}</span>
              <span className={`conn-diag-detail ${stage.ok === false ? "bad" : ""}`}>{stage.detail}</span>
            </div>)}
          </div>}
          <button
            className="theme-toggle"
            type="button"
            aria-label={theme === "dark" ? "切换为白色主题" : "切换为黑色主题"}
            title={theme === "dark" ? "切换为白色主题" : "切换为黑色主题"}
            onClick={toggleTheme}
          >
            {theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
          <AccountControl />
        </div>
      </header>

      <dialog ref={signalRuleDialog} className="signal-grade-dialog" aria-labelledby="signal-rule-title" onClose={() => setExplainedRules(null)} onClick={(event) => {
        if (event.target === signalRuleDialog.current) signalRuleDialog.current?.close();
      }}>
        <section>
          <header><h2 id="signal-rule-title">信号规则说明</h2><form method="dialog"><button type="submit" className="icon-btn" aria-label="关闭规则说明"><X size={16} /></button></form></header>
          {explainedRules?.map((rule) => <div key={rule.id} className="signal-rule-summary">
            <strong><span aria-hidden="true" style={{ color: rule.color }}>▲</span> {rule.name}</strong>
            <p>{rule.trigger}</p>
            <dl>
              <dt className="is-long">做多</dt><dd>{rule.long}</dd>
              <dt className="is-short">做空</dt><dd>{rule.short}</dd>
            </dl>
            <p>{rule.note}</p>
          </div>)}
        </section>
      </dialog>
      {chartSignals.notice && <SignalLayerNotice added={chartSignals.notice.added} />}
      {visibleNotifyFeedback && (
        <div className="signal-notify-feedback" role="status">
          <span>{visibleNotifyFeedback}</span>
          <button
            type="button"
            className="signal-notify-feedback-close"
            aria-label="关闭通知提示"
            onClick={() => {
              if (notifyMessage) setNotifyMessage("");
              else setNotifyErrorDismissed(true);
            }}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="market-stage" hidden={activeNav !== "行情"}>
        {unifiedMarketRail}
        <div className="market-stage-pane" hidden={activeMarket !== "binance_crypto"}>
          <TradeModeContext.Provider value="ordinary">
          <IndicatorCandles symbol={selectedSymbol} active={activeNav === "行情" && activeMarket === "binance_crypto"}>
          <div className={`workspace no-rail${panelVisible ? "" : " without-insight"}`}>
            <main className="chart-workspace" ref={wsRef}>
              <div className="chart-underlay" inert={showAssistant || undefined}><ErrorBoundary label="K 线图表"><KlineChart symbol={selectedSymbol} symbolQuote={symbolQuote} toolbarNote={<ChartNote />} showStochOverview overviewTarget={overviewContainer} tradeContextVisible={activeNav === "行情" && activeMarket === "binance_crypto"} tradeRevision={tradeRevision}
                signalAlerts={chartActive && activeMarket === "binance_crypto" && <ChartSignalAlerts source={selectedSymbol + "/" + chartPreference.interval}
                  onOpen={openSignal} detected={chartSignals.detected} monitored={monitored} excluded={excluded} />}
                signalControls={{ ...chartSignals.controls, onShowRule: id => setExplainedRules([signalRule(id)]) }}
                markers={chartSignals.markers}
                focusTime={historyOverlay && historyOverlay.symbol === selectedSymbol ? historyOverlayFocusTime(historyOverlay) : signalTime}
                focusKey={historyOverlay && historyOverlay.symbol === selectedSymbol ? historyOverlay.focusKey : chartSignal?.key}
                onSignalFocused={historyOverlay && historyOverlay.symbol === selectedSymbol ? undefined : chartSignal?.onFocused}
                historyOverlay={historyOverlay}
                onClearHistoryOverlay={handleClearHistoryOverlay}
                tradeToggle={tradeToggle} tradeDrawer={activeMarket === "binance_crypto" ? unifiedTradeDrawer : null} insightToggle={!showAssistant && <button className="insight-toggle" type="button" aria-label={showInsightPanel ? "收起盘面速览" : "显示盘面速览"} title={showInsightPanel ? "收起盘面速览" : "显示盘面速览"} aria-pressed={showInsightPanel} onClick={() => setShowInsightPanel((show) => !show)}>{showInsightPanel ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}</button>} theme={theme} onStopPrice={handleStopPrice} onEditManualTakeProfit={handleEditManualTakeProfit} markPrice={priceMap[selectedSymbol]} /></ErrorBoundary></div>
              {selectedSymbol && showAssistant && <ErrorBoundary label="合约分析助手"><Suspense fallback={<div className="loading-row" role="status">正在加载合约分析助手…</div>}><ContractAnalysisAssistant key={selectedSymbol} symbol={selectedSymbol} baseAsset={selected?.baseAsset ?? selectedSymbol.replace(/USDT$/, "")} structuresContainer={structuresContainer} returnFocusTo={assistantOpener.current} onClose={() => setShowAssistant(false)} /></Suspense></ErrorBoundary>}
            </main>
            {panelVisible && <aside className="insight-panel digital-insight" ref={setStructuresContainer} aria-label={showAssistant ? undefined : "盘面面板"} aria-labelledby={showAssistant ? "assistant-structures-title" : undefined}>
              <div hidden={showAssistant}>
                <div className="trade-account-banner is-crypto">币安数字 · 永续合约账户</div>
                <ContractQuote symbol={selectedSymbol} ticker={selected} />
                <div className="trade-controls">
                  <div className="insight-card trade-card"><ErrorBoundary label="下单面板"><TradePanel symbol={selectedSymbol} price={selectedPrice} visible={activeNav === "行情"} stopPriceRequest={stopPriceRequest} onOpenSuccess={handleOpenSuccess} onViewPosition={handleViewPosition} onLimitSubmitted={refreshChartTrading} onNavigate={handleTradeNavigate} /></ErrorBoundary></div>
                  <div className="insight-overview-slot" ref={setOverviewContainer} />
                  {false && <button className="assistant-entry panel-more" type="button" onClick={openAssistant} aria-expanded={showAssistant} aria-controls="contract-analysis-assistant">
                    合约分析助手 <ArrowUpRight size={16} aria-hidden="true" />
                  </button>}
                </div>
              </div>
            </aside>}
          </div>
          </IndicatorCandles>
          </TradeModeContext.Provider>
        </div>
        {mountedEquity && !isBitgetSite() && (
          <div className="market-stage-pane" hidden={activeMarket !== "binance_equity"}>
            <ErrorBoundary label="币安美股永续">
              <Suspense fallback={<div className="loading-row" role="status">正在加载币安美股…</div>}>
                <EquityPerpsPage
                  theme={theme}
                  expanded={showInsightPanel}
                  active={activeNav === "行情" && activeMarket === "binance_equity"}
                  hideRail
                  externalSymbol={equitySymbol}
                  externalHistoryOverlay={equityHistoryOverlay}
                  onClearExternalHistoryOverlay={() => setEquityHistoryOverlay(null)}
                  openWatchlistRequest={equityWatchlistTick}
                  onQuotesChange={handleEquityQuotesChange}
                  onToggle={() => setShowInsightPanel((show) => !show)}
                  onStatus={setEquityStatus}
                  onRule={(id) => setExplainedRules(id ? [signalRule(id)] : SIGNAL_TYPES)}
                  onNavigateAccount={(kind) => { setEquityAccountFocus({ kind, at: Date.now() }); setSubTab("binance_equity"); setActiveNav("账户"); }}
                  externalDockOpen={dockOpen}
                  onDockOpenChange={setDockOpen}
                  dockTab={dockTab}
                  onDockTabChange={setDockTab}
                  dockMarketSwitch={dockMarketSwitch}
                  externalTradeDrawer={activeMarket === "binance_equity" ? unifiedTradeDrawer : null}
                  externalTradeRevision={equityTradeRevision}
                  onTradeChanged={refreshEquityTrading}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
        {mountedGold && (
          <div className="market-stage-pane" hidden={activeMarket !== "bitget_gold"}>
            <ErrorBoundary label="Bitget 黄金 TradFi">
              <Suspense fallback={<div className="loading-row" role="status">正在加载 Bitget 黄金工作区…</div>}>
                <BitgetGoldWorkspace
                  theme={theme}
                  activeView="market"
                  active={activeNav === "行情" && activeMarket === "bitget_gold"}
                  hideRail
                  onTickerChange={setGoldTicker}
                  onSummaryChange={setGoldSummary}
                  onConnChange={setGoldConn}
                  externalDockOpen={dockOpen}
                  onDockOpenChange={setDockOpen}
                  dockTab={dockTab}
                  onDockTabChange={setDockTab}
                  dockMarketSwitch={dockMarketSwitch}
                  externalTradeDrawer={activeMarket === "bitget_gold" ? unifiedTradeDrawer : null}
                  externalRefreshTick={goldRefreshTick}
                  onViewChange={(view) => {
                    setSubTab("bitget_gold");
                    setActiveNav(view === "signal" ? "信号" : view === "orders" ? "历史" : view === "account" ? "账户" : "行情");
                  }}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}
      </div>
      {activeNav === "历史" && (
        <div className="pg-scroll">
          <AssetSubTabs value={subTab} onChange={setSubTab} label="订单板块切换" />
          {subTab === "binance_crypto" && (
            <TradeModeContext.Provider value="ordinary">
              <ErrorBoundary label="币安数字订单"><HistoryPage onOpenSymbol={(symbol) => { setActiveMarket("binance_crypto"); setSelectedSymbol(symbol); setActiveNav("行情"); }} onSelectHistory={handleSelectCryptoHistory} /></ErrorBoundary>
            </TradeModeContext.Provider>
          )}
          {subTab === "binance_equity" && !isBitgetSite() && (
            <TradeModeContext.Provider value="equity">
              <ErrorBoundary label="币安美股订单"><HistoryPage mode="equity" onOpenSymbol={(symbol) => { setActiveMarket("binance_equity"); setEquitySymbol(symbol); setActiveNav("行情"); }} onSelectHistory={handleSelectEquityHistory} /></ErrorBoundary>
            </TradeModeContext.Provider>
          )}
          {subTab === "bitget_gold" && (
            <ErrorBoundary label="Bitget 黄金订单">
              <Suspense fallback={<div className="loading-row" role="status">正在加载黄金订单…</div>}>
                <BitgetGoldWorkspace theme={theme} activeView="orders" onTickerChange={setGoldTicker} onConnChange={setGoldConn} onViewChange={(view) => { setActiveMarket("bitget_gold"); setActiveNav(view === "account" ? "账户" : view === "signal" ? "信号" : "行情"); }} />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
      )}
      {activeNav === "账户" && (
        <div className="pg-scroll">
          <AssetSubTabs value={subTab} onChange={setSubTab} label="账户板块切换" />
          {subTab === "binance_crypto" && (
            <TradeModeContext.Provider value="ordinary">
              <ErrorBoundary label="币安数字账户"><AccountPage focus={accountFocus} /></ErrorBoundary>
            </TradeModeContext.Provider>
          )}
          {subTab === "binance_equity" && !isBitgetSite() && (
            <TradeModeContext.Provider value="equity">
              <ErrorBoundary label="币安美股账户"><AccountPage mode="equity" focus={equityAccountFocus} /></ErrorBoundary>
            </TradeModeContext.Provider>
          )}
          {subTab === "bitget_gold" && (
            <ErrorBoundary label="Bitget 黄金账户">
              <Suspense fallback={<div className="loading-row" role="status">正在加载黄金账户…</div>}>
                <BitgetGoldWorkspace theme={theme} activeView="account" onTickerChange={setGoldTicker} onConnChange={setGoldConn} onViewChange={(view) => { setActiveMarket("bitget_gold"); setActiveNav(view === "orders" ? "历史" : view === "signal" ? "信号" : "行情"); }} />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
      )}
      {activeNav === "信号" && (
        <div className="unified-signal-page">
          <AssetSubTabs value={subTab} onChange={setSubTab} label="信号板块切换" />
          {subTab === "binance_crypto" && (
            <ErrorBoundary label="币安数字信号"><Suspense fallback={<div className="loading-row" role="status">正在加载信号中心…</div>}><SignalPage initialType={signalKind} theme={theme} view={signalView} onViewChange={setSignalView} onOpenSymbol={(symbol, interval) => { setActiveMarket("binance_crypto"); setSelectedSymbol(symbol); setChartPreference((previous) => ({ ...previous, interval })); setActiveNav("行情"); }} /></Suspense></ErrorBoundary>
          )}
          {subTab === "binance_equity" && !isBitgetSite() && (
            <ErrorBoundary label="币安美股信号"><Suspense fallback={<div className="loading-row" role="status">正在加载美股信号…</div>}><MarketSignalPage title="币安美股信号" badge="币安美股 · 独立信号" source={equityMarket} symbols={equitySignalSymbols} intervals={["5m", "15m", "1h", "4h", "1d"]} theme={theme} onOpenSymbol={(symbol, interval) => { setActiveMarket("binance_equity"); setEquitySymbol(symbol); setEquityChart((prev) => ({ ...prev, interval })); setActiveNav("行情"); }} /></Suspense></ErrorBoundary>
          )}
          {subTab === "bitget_gold" && (
            <ErrorBoundary label="Bitget 黄金信号"><Suspense fallback={<div className="loading-row" role="status">正在加载黄金信号…</div>}><BitgetGoldWorkspace theme={theme} activeView="signal" onTickerChange={setGoldTicker} onConnChange={setGoldConn} onViewChange={() => { setActiveMarket("bitget_gold"); setActiveNav("行情"); }} /></Suspense></ErrorBoundary>
          )}
        </div>
      )}
      {watchlistDialogOpen && <MarketWatchlistDialog markets={markets.all} symbols={watchlist.symbols} loading={watchlist.loading || marketStatus === "loading"} saving={watchlist.saving} error={watchlist.error} onToggle={(symbol) => { void watchlist.toggle(symbol); }} onSelect={(symbol) => { setActiveMarket("binance_crypto"); setSelectedSymbol(symbol); setWatchlistDialogOpen(false); }} onRetry={watchlist.retry} onReload={reloadWatchlist} onClose={() => setWatchlistDialogOpen(false)} />}
      <footer className="statusbar"><span><Wifi size={13} /> {activeMarket === "binance_equity" ? "币安美股 API" : activeMarket === "bitget_gold" ? "Bitget 黄金 API" : isBitgetSite() ? "Bitget API" : "币安数字 API"} <strong>{activeMarket === "binance_equity" ? (equityStatus === "ready" ? "已同步" : equityStatus === "loading" ? "同步中" : "同步失败") : activeMarket === "bitget_gold" ? (goldConn.tickerOk === true ? "已同步" : goldConn.tickerOk === false ? "同步失败" : "同步中") : (catalogStatus === "ready" ? "已同步" : catalogStatus === "loading" ? "同步中" : "同步失败")}</strong></span><span><Activity size={13} /> WebSocket <strong className={connection === "live" ? "positive" : ""}>{connectionLabel}</strong></span><span className="statusbar-right">ORBITAL TERMINAL <b>v0.1.0</b></span></footer>
    </div>
    </PriceAlertProvider>
  );
}

export default function App() {
  return <AccountProvider><AuthenticatedApp /></AccountProvider>;
}

const WORKSPACE_STORAGE_KEY = "integrated.marketWorkspace";
const LEGACY_EXCHANGE_STORAGE_KEY = "integrated.exchangeWorkspace";

function normalizeWorkspace(raw: string | null): MarketFilter | null {
  if (!raw) return null;
  if (isMarketFilter(raw)) return raw === "binance_equity" && isBitgetSite() ? "binance_crypto" : raw;
  if (raw === "binance") return "binance_crypto";
  if (raw === "equity") return isBitgetSite() ? "binance_crypto" : "binance_equity";
  return null;
}

function readInitialWorkspace(): MarketFilter {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = normalizeWorkspace(params.get("workspace") ?? params.get("exchange"));
    if (fromUrl) return fromUrl;
    const saved = normalizeWorkspace(window.localStorage.getItem(WORKSPACE_STORAGE_KEY));
    if (saved) return saved;
    const legacy = normalizeWorkspace(window.localStorage.getItem(LEGACY_EXCHANGE_STORAGE_KEY));
    if (legacy) return legacy;
  } catch {
    /* ignore storage errors */
  }
  return "all";
}

function AuthenticatedApp() {
  const { user, hydrating } = useAccount();
  const [initialFilter] = useState<MarketFilter>(readInitialWorkspace);
  const persistFilter = useCallback((next: MarketFilter) => {
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, next);
      window.localStorage.removeItem(LEGACY_EXCHANGE_STORAGE_KEY);
    } catch {
      /* ignore storage errors */
    }
  }, []);
  if (hydrating || !user) return <AccountGate loading={hydrating} />;
  if (isPracticeSession()) {
    return <ErrorBoundary label="模拟合约交易"><Suspense fallback={<div className="loading-row" role="status">正在加载练习模式…</div>}><PracticePage /></Suspense></ErrorBoundary>;
  }
  return <SignalAlertProvider key={user.id}><TerminalApp initialFilter={initialFilter} onFilterPersist={persistFilter} /></SignalAlertProvider>;
}
