import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Cpu,
  LayoutDashboard,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Radio,
  Search,
  Star,
  Sun,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import {
  getMarketDailyRanges,
  getMarketGroups,
  type MarketRow,
  type StreamEvent,
} from "./lib/binance";
import { marketRealtime } from "./lib/realtime";
import KlineChart from "./KlineChart";
import TradePanel from "./TradePanel";
import { tradeApi, isLongSide, type PositionRow } from "./lib/tradeApi";
import { HistoryPage, AccountPage } from "./Pages";
import { PositionsDock } from "./PositionsDock";
import { prefetchKlines } from "./lib/klineCache";
import { priceScaleFormatter } from "./lib/priceFormat";
import { v1Path } from "./lib/runtime";
import "./styles.css";
import ContractAnalysisAssistant from "./ContractAnalysisAssistant";
import { AccountProvider, useAccount, usePreference } from "./AccountProvider";
import { AccountControl, AccountGate } from "./AccountDialog";
import NotesPage from "./Notes";
import SignalPage, { type SignalView } from "./SignalPage";
import SignalMarketRail from "./SignalMarketRail";
import { useSignalConfigurations } from "./useSignalDetection";
import { useSignalNotifier } from "./useSignalNotifier";
import { readNotifyEnabled, subscribeNotifyEnabled, writeNotifyEnabled } from "./lib/signalNotifications";
import MarketWatchlistDialog from "./MarketWatchlistDialog";
import AnalysisRecordsButton from "./analysisNotes/AnalysisRecordsButton";
import AnalysisChartOverlay from "./analysisNotes/AnalysisChartOverlay";
import { useMarketWatchlist } from "./useMarketWatchlist";
import { EMPTY_EXCLUDED_SYMBOLS, MAX_EXCLUDED_SYMBOLS, isExcludedSymbolList, isUsdtMarketSymbol } from "./lib/marketSymbol";
import { MARKET_GROUPS, filterExcludedMarkets, isMarketGroup, rankNearDailyExtreme, type DailyRanges, type MarketGroup, type MarketGroups, type RankedMarketRow } from "./lib/marketGroups";
import { FIRST_TOUCH_NAME, FIRST_TOUCH_DESCRIPTION, signalRowToMarker, type SignalRow } from "./lib/signals";
import { isBitgetSite } from "./lib/siteBrand";

type NavItem = "行情" | "历史" | "账户" | "信号" | "引擎" | "记事";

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

function formatPointChange(value?: number) {
  if (value === undefined || !Number.isFinite(value)) return "—";
  const absolute = Math.abs(value);
  const digits = absolute >= 100 ? 2 : absolute >= 1 ? 4 : 6;
  return `${value >= 0 ? "+" : "−"}${absolute.toFixed(digits)}`;
}

const isTheme = (value: unknown): value is "dark" | "light" => value === "dark" || value === "light";
const isNav = (value: unknown): value is NavItem => value === "行情" || value === "历史" || value === "账户" || value === "信号" || value === "引擎" || value === "记事";
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

function TerminalApp() {
  const { hydrating, user, syncStatus, error: settingsError, retrySync } = useAccount();
  const [theme, setTheme] = usePreference<"dark" | "light">("theme", document.documentElement.dataset.theme === "light" ? "light" : "dark", isTheme);
  const [activeNav, setActiveNav] = usePreference<NavItem>("activeNav", "行情", isNav);
  const [group, setGroup] = usePreference<MarketGroup>("marketGroup", "top20", isMarketGroup);
  const watchlist = useMarketWatchlist(user?.id ?? null);
  const [watchlistDialogOpen, setWatchlistDialogOpen] = useState(false);
  const [exclusionDialogOpen, setExclusionDialogOpen] = useState(false);
  const [excludedSymbols, setExcludedSymbols] = usePreference("excludedSymbols", EMPTY_EXCLUDED_SYMBOLS, isExcludedSymbolList);
  const excluded = useMemo(() => new Set(excludedSymbols), [excludedSymbols]);
  const [railMode, setRailMode] = useState<"markets" | "signals">("markets");
  const [signalView, setSignalView] = useState<SignalView>("types");
  const notifyEnabled = useSyncExternalStore(subscribeNotifyEnabled, readNotifyEnabled);
  const [notifyPending, setNotifyPending] = useState(false);
  const [notifyMessage, setNotifyMessage] = useState("");
  const [notifyErrorDismissed, setNotifyErrorDismissed] = useState(false);
  const signalRuleDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!notifyMessage) return;
    const timer = window.setTimeout(() => setNotifyMessage(""), 8000);
    return () => window.clearTimeout(timer);
  }, [notifyMessage]);
  const [marketCatalog, setMarketCatalog] = useState<MarketGroups>({ top20: [], all: [] });
  const markets = useMemo(() => filterExcludedMarkets(marketCatalog, excluded), [marketCatalog, excluded]);
  const [dailyRanges, setDailyRanges] = useState<DailyRanges>({});
  const [dailyRangesStatus, setDailyRangesStatus] = useState<"loading" | "ready" | "error">("loading");
  const extremeGroup = group === "nearHigh" || group === "nearLow";
  const [preferredSymbol, saveSelectedSymbol] = usePreference("selectedSymbol", "BTCUSDT", isUsdtMarketSymbol);
  const selectedSymbol = excluded.has(preferredSymbol) ? (markets.top20[0] ?? markets.all[0])?.symbol ?? "" : preferredSymbol;
  const setSelectedSymbol = useCallback((symbol: string) => {
    if (!excluded.has(symbol)) saveSelectedSymbol(symbol);
  }, [excluded, saveSelectedSymbol]);
  const [chartPreference, setChartPreference] = usePreference<{ interval: string }>("chart", { interval: "15m" });
  const [signalTarget, setSignalTarget] = useState<{ row: SignalRow; key: number } | null>(null);
  const chartSignal = signalTarget?.row.symbol === selectedSymbol && signalTarget.row.interval === chartPreference.interval ? signalTarget : null;
  const signalMarkers = useMemo(() => chartSignal ? [signalRowToMarker(chartSignal.row)] : [], [chartSignal]);
  useEffect(() => {
    if (signalTarget && !chartSignal) setSignalTarget(null);
  }, [signalTarget, chartSignal]);
  const [showInsightPanel, setShowInsightPanel] = usePreference("showInsightPanel", true, isBoolean);
  const [marketStatus, setMarketStatus] = useState<"loading" | "ready" | "error">("loading");
  const [marketAttempt, setMarketAttempt] = useState(0);
  const reloadWatchlist = () => {
    void watchlist.reload();
    setMarketAttempt((attempt) => attempt + 1);
  };
  const [connection, setConnection] = useState<"connecting" | "live" | "disconnected">("connecting");
  const [latency, setLatency] = useState<number | null>(null);
  const [dockOpen, setDockOpen] = useState(false);
  const [manualTpEdit, setManualTpEdit] = useState<{ row: PositionRow; price: number; at: number } | null>(null);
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
  const pendingTickersRef = useRef(new Map<string, { price: number; change: number }>());
  const tickerSymbolsRef = useRef<readonly string[]>([]);
  const selectedSymbolRef = useRef(selectedSymbol);
  const tickerSymbolsKey = useMemo(() => marketCatalog.all.map((row) => row.symbol).join(","), [marketCatalog.all]);
  useEffect(() => { tickerSymbolsRef.current = tickerSymbolsKey ? tickerSymbolsKey.split(",") : []; }, [tickerSymbolsKey]);
  useEffect(() => { selectedSymbolRef.current = selectedSymbol; }, [selectedSymbol]);
  const navRef = useRef<HTMLElement | null>(null);
  const [structuresContainer, setStructuresContainer] = useState<HTMLElement | null>(null);
  const assistantOpener = useRef<HTMLElement | null>(null);

  function openAssistant() {
    assistantOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setShowAssistant(true);
  }

  function openSignal(row: SignalRow) {
    if (excluded.has(row.symbol)) return;
    setSelectedSymbol(row.symbol);
    setChartPreference((previous) => ({ ...previous, interval: row.interval }));
    setSignalTarget((previous) => ({ row, key: (previous?.key ?? 0) + 1 }));
    setShowAssistant(false);
  }

  const [notifyConfigs] = useSignalConfigurations();
  const notifyError = useSignalNotifier({ enabled: notifyEnabled, markets, watchlistSymbols: watchlist.symbols, configs: notifyConfigs, onOpen: (row) => {
    if (excluded.has(row.symbol)) return;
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
    toggle: toggleSignalNotifications, showRule: () => signalRuleDialog.current?.showModal(),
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

  useEffect(() => {
    if (!user || hydrating || marketStatus !== "ready" || !markets.all.length) return;
    if (markets.all.some((row) => row.symbol === preferredSymbol)) return;
    setSelectedSymbol((markets.top20[0] ?? markets.all[0]).symbol);
  }, [hydrating, marketStatus, markets.all, markets.top20, preferredSymbol, setSelectedSymbol, user]);

  useEffect(() => {
    if (marketStatus !== "ready") return;
    const timers = markets.top20.slice(0, 5).map((row, index) =>
      window.setTimeout(() => prefetchKlines(row.symbol, chartPreference.interval), 400 + index * 250));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [marketStatus, chartPreference.interval, excluded]);

  useEffect(() => {
    if (!user || activeNav !== "行情" || railMode !== "markets" || !extremeGroup) return;
    const controller = new AbortController();
    let timer: number;
    const refresh = async () => {
      try {
        const snapshot = await getMarketDailyRanges(controller.signal);
        if (controller.signal.aborted) return;
        setDailyRanges(snapshot.ranges);
        setDailyRangesStatus("ready");
      } catch {
        if (!controller.signal.aborted) setDailyRangesStatus("error");
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, 60_000);
      }
    };
    void refresh();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [activeNav, extremeGroup, railMode, user]);

  const activeMarkets = useMemo(() => {
    let rows: RankedMarketRow[];
    if (group === "watchlist") {
      const bySymbol = new Map(markets.all.map((row) => [row.symbol, row]));
      rows = watchlist.symbols.flatMap((symbol) => {
        const row = bySymbol.get(symbol);
        return row ? [row] : [];
      });
    } else if (group === "top20") {
      rows = markets.top20;
    } else if (group === "nearHigh" || group === "nearLow") {
      rows = rankNearDailyExtreme(markets.all, dailyRanges, group);
    } else {
      rows = [...markets.all].sort((a, b) => group === "gainers" ? b.priceChangePercent - a.priceChangePercent : a.priceChangePercent - b.priceChangePercent);
    }
    return rows;
  }, [dailyRanges, group, markets, watchlist.symbols]);
  const needsDailyRanges = extremeGroup && Object.keys(dailyRanges).length === 0;
  const emptyMarketMessage = needsDailyRanges
    ? { loading: "正在读取日线区间…", error: "日线区间读取失败，稍后自动重试", ready: "两年日线正在补齐" }[dailyRangesStatus]
    : group === "watchlist" ? "暂无自选，点击搜索交易对添加"
        : group === "top20" ? "市值排名暂未就绪，请稍后重试"
          : extremeGroup ? "暂无符合 5% 条件的合约" : "暂无行情";
  const selectedIsFavorite = watchlist.symbols.includes(selectedSymbol);
  const selected = markets.all.find((row) => row.symbol === selectedSymbol);
  const priceMap = useMemo(() => Object.fromEntries(marketCatalog.all.map((row) => [row.symbol, row.lastPrice])), [marketCatalog.all]);
  const selectedPrice = selected?.lastPrice;
  const selectedPercent = selected?.priceChangePercent;
  const selectedPointChange = selectedPrice !== undefined && selectedPercent !== undefined && selectedPercent > -100
    ? selectedPrice * selectedPercent / (100 + selectedPercent) : undefined;
  const panelVisible = !!selectedSymbol && (showInsightPanel || showAssistant);
  useEffect(() => { if (!selectedSymbol) setShowAssistant(false); }, [selectedSymbol]);
  const connectionLabel = { connecting: "连接中", live: "实时连接", disconnected: "连接中断" }[connection];
  const latencyInfo = (() => {
    if (connection === "disconnected") return { text: "-- ms", tone: "bad" };
    if (latency === null) return { text: "-- ms", tone: "fair" };
    const ms = Math.min(999, Math.max(0, Math.round(latency)));
    return { text: `${ms} ms`, tone: ms < 200 ? "good" : ms < 500 ? "fair" : "bad" };
  })();
  const refreshPositions = useCallback(() => tradeApi.positions().then((rows) => { setDockPositions(rows); }).catch(() => undefined), []);
  const refreshChartTrading = useCallback(() => {
    setTradeRevision((revision) => revision + 1);
    void refreshPositions();
  }, [refreshPositions]);
  const handleOpenSuccess = useCallback((openedSymbol: string) => {
    setSelectedSymbol(openedSymbol);
    void refreshPositions();
  }, [refreshPositions, setSelectedSymbol]);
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
  }, [user]);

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

  const connStages = [
    { name: "域名 / TLS / 证书", ok: tlsProbe?.ok ?? null, detail: tlsProbe ? (tlsProbe.ok ? `握手 ${tlsProbe.ms}ms` : "握手失败/超时") : "待检测" },
    { name: "REST 行情目录", ok: marketStatus === "ready" ? true : marketStatus === "error" ? false : null, detail: marketStatus === "ready" ? "已同步" : marketStatus === "error" ? "同步失败" : "同步中" },
    { name: "WS 握手 / 鉴权", ok: connection === "live" ? true : connection === "disconnected" ? false : null, detail: connection === "live" ? "已连接" : connection === "disconnected" ? "被拒/断开" : "连接中" },
    { name: "WS ticker 推送", ok: tickerOk ? true : connection === "disconnected" ? false : null, detail: tickerOk ? "收到报价" : "未收到" },
    { name: "WS kline 推送", ok: klineOk ? true : connection === "disconnected" ? false : null, detail: klineOk ? "收到K线" : "未收到" },
  ];
  useEffect(() => {
    if (!user) {
      setConnection("connecting");
      return;
    }
    setConnection("connecting");
    // 订阅只随登录建立一次：ticker 过滤走 ref 动态列表、kline 用通配，
    // 列表/切币变化不再触发重订阅（活连接重发订阅帧，无断档）。
    const unsubscribe = marketRealtime.subscribe({ symbol: "*", interval: "15m", tickerSymbols: () => (tickerSymbolsRef.current.length ? tickerSymbolsRef.current : [selectedSymbolRef.current].filter(Boolean)), handler: (event: StreamEvent) => {
      if (event.type === "disconnected" || event.type === "error") { setConnection("disconnected"); setLatency(null); setTickerOk(false); setKlineOk(false); }
      if (event.type === "latency") { setLatency(event.ms); setConnection("live"); }
      if (event.type === "kline") setKlineOk(true);
      if (event.type === "ticker") {
        setConnection("live");
        setTickerOk(true);
        pendingTickersRef.current.set(event.symbol, { price: event.price, change: event.changePercent });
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
          return tick ? { ...row, lastPrice: tick.price, priceChangePercent: tick.change } : row;
        });
        return { top20: update(current.top20), all: update(current.all) };
      });
    }, 500);
    return () => { window.clearInterval(flush); unsubscribe(); };
  }, [user]);

  // 主导航首项与 K 线区左缘竖直对齐：按实测差值补 margin，随布局变化重算。
  useLayoutEffect(() => {
    const align = () => {
      const nav = navRef.current;
      const chart = document.querySelector(".chart-workspace");
      if (!nav || !chart || window.innerWidth < 920) { if (nav) nav.style.marginLeft = "0px"; return; }
      const chartRect = chart.getBoundingClientRect();
      if (!chartRect.width) return;
      nav.style.marginLeft = "0px";
      const delta = chartRect.left - nav.getBoundingClientRect().left;
      nav.style.marginLeft = `${Math.round(delta)}px`;
    };
    align();
    const chart = document.querySelector(".chart-workspace");
    const observer = new ResizeObserver(align);
    if (chart) observer.observe(chart);
    window.addEventListener("resize", align);
    return () => { observer.disconnect(); window.removeEventListener("resize", align); };
  }, [activeNav, panelVisible, showAssistant]);

  if (hydrating || !user) return <AccountGate loading={hydrating} />;

  const analysisSymbolList = markets.all.map((row) => row.symbol);
  const tradeToggle = <>
    <AnalysisRecordsButton symbols={analysisSymbolList} defaultSymbol={selectedSymbol} defaultInterval={chartPreference.interval} storageScope={user?.id} />
    <button type="button" className={`chart-trade-toggle ${dockOpen ? "active" : ""}`} aria-label={dockOpen ? "收起交易抽屉" : "打开交易抽屉"} aria-expanded={dockOpen} title={dockOpen ? "收起交易抽屉" : "打开交易抽屉"} onClick={() => setDockOpen((open) => !open)}><ArrowLeftRight size={12} aria-hidden="true" />交易 {dockOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}</button>
  </>;
  const tradeDrawer = <PositionsDock key={user?.id} active={activeNav === "行情" && !showAssistant} tradeRevision={tradeRevision} rows={dockPositions} prices={priceMap} open={dockOpen} onToggle={() => setDockOpen((open) => !open)} onOpenSymbol={setSelectedSymbol} onChanged={refreshChartTrading} selectedSymbol={selectedSymbol} manualTpEdit={manualTpEdit} onManualTpEditClose={() => setManualTpEdit(null)} />;
  return (
    <div className="terminal-shell">
      <header className="topbar">
        <div className="brand-lockup"><img className="brand-logo" src={`${import.meta.env.BASE_URL}favicon.png`} alt={isBitgetSite() ? "Bitget" : "ORBITAL"} /><div><div className="brand-name">ORBITAL</div><div className="brand-sub">MARKET INTELLIGENCE</div></div></div>
        <nav className="main-nav" aria-label="主导航" ref={navRef}>
          {(["行情", "信号", "引擎", "历史", "账户", "记事"] as NavItem[]).map((item) => <button key={item} className={`nav-item ${activeNav === item ? "active" : ""}`} onClick={() => setActiveNav(item)}>{item}{item === "信号" && (activeNav !== "信号" || signalView === "types") && <span className="nav-badge">LIVE</span>}</button>)}
        </nav>
        <div className="top-actions">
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
          <button className="icon-btn" aria-label="帮助"><CircleHelp size={16} /></button>
          <AccountControl />
        </div>
      </header>

      <dialog ref={signalRuleDialog} className="signal-grade-dialog" aria-labelledby="signal-rule-title" onClick={(event) => {
        if (event.target === signalRuleDialog.current) signalRuleDialog.current?.close();
      }}>
        <section>
          <header><h2 id="signal-rule-title">{FIRST_TOUCH_NAME}</h2><form method="dialog"><button type="submit" className="icon-btn" aria-label="关闭规则说明"><X size={16} /></button></form></header>
          <p>{FIRST_TOUCH_DESCRIPTION}</p>
          <p>翻转当根不计。触线时若均线条件尚未满足，后续 K 线仍可触发。</p>
        </section>
      </dialog>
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

      <div className={`workspace${panelVisible ? "" : " without-insight"}`} hidden={activeNav !== "行情"}>
        <aside className="market-rail">
          <div className="market-rail-top">
            <div className="market-rail-switch" data-mode={railMode} role="group" aria-label="左侧列表">
              <button type="button" aria-pressed={railMode === "markets"} onClick={() => setRailMode("markets")}><Activity size={14} aria-hidden="true" />行情</button>
              <button type="button" aria-pressed={railMode === "signals"} onClick={() => setRailMode("signals")}><Radio size={14} aria-hidden="true" />信号</button>
            </div>
          </div>
          {railMode === "signals" ? <SignalMarketRail notificationActions={notificationActions} excluded={excluded} markets={markets} watchlistSymbols={watchlist.symbols} active={activeNav === "行情"} selectedSymbol={selectedSymbol} selectedInterval={chartPreference.interval} onOpenSignal={openSignal} onOpenExternal={(symbol) => { if (excluded.has(symbol)) return; setSignalTarget(null); setSelectedSymbol(symbol); setShowAssistant(false); }} onOpenArchive={() => { setSignalView("archive"); setActiveNav("信号"); }} /> : <>
          <div className="market-tabs" role="group" aria-label="行情分类">
            {MARKET_GROUPS.map(([key, label]) => (
              <button key={key} type="button" className={group === key ? "active" : ""} aria-pressed={group === key} onClick={() => setGroup(key)}>{label}</button>
            ))}
          </div>
          <button type="button" className="search-box search-trigger" aria-haspopup="dialog" onClick={() => setWatchlistDialogOpen(true)}><Search size={15} aria-hidden="true" /><span>搜索交易对</span></button>
          <div className="rail-label-row"><span>交易对</span><span>最新价 / {group === "nearHigh" ? "距两年高点" : group === "nearLow" ? "距两年低点" : "24H"}</span></div>
          {group === "watchlist" && watchlist.error && <div className="watchlist-error" role="alert"><span>{watchlist.error}</span><button type="button" onClick={watchlist.retry} disabled={watchlist.loading || watchlist.saving}>重试</button><button type="button" onClick={reloadWatchlist} disabled={watchlist.loading || watchlist.saving}>重新读取</button></div>}
          <div className="market-list">
            {marketStatus === "loading" && <div className="loading-row" role="status"><RefreshCw size={14} className="spin" /> {isBitgetSite() ? "正在同步 Bitget 合约…" : "正在同步币安合约…"}</div>}
            {marketStatus === "error" && (
              <div className="loading-row">
                <span role="status">{isBitgetSite() ? "Bitget 行情同步失败" : "币安行情同步失败"}</span>
                <button className="market-retry" type="button" onClick={() => {
                  setMarketStatus("loading");
                  setMarketAttempt((previous) => previous + 1);
                }}>重试</button>
              </div>
            )}
            {marketStatus === "ready" && group === "watchlist" && watchlist.loading && <div className="loading-row" role="status"><RefreshCw size={14} className="spin" />正在读取自选…</div>}
            {marketStatus === "ready" && !(group === "watchlist" && (watchlist.loading || watchlist.error)) && activeMarkets.length === 0 && <div className="watchlist-empty" role="status">{emptyMarketMessage}</div>}
            {activeMarkets.map((row) => (
              <button key={row.symbol} className={`market-row ${selectedSymbol === row.symbol ? "selected" : ""}`} onClick={() => setSelectedSymbol(row.symbol)} onMouseEnter={() => prefetchKlines(row.symbol, chartPreference.interval)}>
                <div className="market-name"><strong>{row.baseAsset}<span>/USDT</span></strong><small>{compact.format(row.quoteVolume)} vol</small></div>
                <div className="market-quote"><strong>{formatPrice(row.lastPrice)}</strong>
                  {row.rangeDistance === undefined
                    ? <small className={row.priceChangePercent >= 0 ? "positive" : "negative"}>{formatDelta(row.priceChangePercent)}</small>
                    : <small>{(row.rangeDistance * 100).toFixed(2)}%</small>}
                </div>
              </button>
            ))}
          </div>
          <div className="rail-footer"><div><span className={`status-light ${marketStatus === "ready" ? "is-live" : ""}`} /> {isBitgetSite() ? "Bitget Futures" : "Binance Futures"}</div><span>{activeMarkets.length} 个合约</span></div>
          </>}
        </aside>
        <main className="chart-workspace" ref={wsRef}>
          <div className="chart-underlay" inert={showAssistant || undefined}>{selectedSymbol ? <KlineChart symbol={selectedSymbol} tradeContextVisible={activeNav === "行情"} tradeRevision={tradeRevision} markers={signalMarkers} signal={chartSignal?.row} focusTime={signalMarkers[0]?.time} focusKey={chartSignal?.key} tradeToggle={tradeToggle} tradeDrawer={tradeDrawer} chartOverlay={<AnalysisChartOverlay symbol={selectedSymbol} symbols={analysisSymbolList} defaultInterval={chartPreference.interval} storageScope={user?.id} />} insightToggle={!showAssistant && <button className="insight-toggle" type="button" aria-label={showInsightPanel ? "收起盘面速览" : "显示盘面速览"} title={showInsightPanel ? "收起盘面速览" : "显示盘面速览"} aria-pressed={showInsightPanel} onClick={() => setShowInsightPanel((show) => !show)}>{showInsightPanel ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}</button>} theme={theme} onSymbolChange={setSelectedSymbol} onStopPrice={(p) => setStopPriceRequest({ value: priceScaleFormatter(p), at: Date.now() })} onEditManualTakeProfit={(row, price) => setManualTpEdit({ row, price, at: Date.now() })} markPrice={priceMap[selectedSymbol]} /> : <>
            {tradeDrawer}
            <div className="excluded-market-empty">
              <p>{marketStatus === "loading" ? "正在同步行情…" : "暂无可显示的币种"}</p>
              <button type="button" className="chart-trade-toggle" onClick={() => setExclusionDialogOpen(true)}>管理排除币种</button>
              {tradeToggle}
            </div>
          </>}</div>
          {selectedSymbol && showAssistant && <ContractAnalysisAssistant key={selectedSymbol} symbol={selectedSymbol} baseAsset={selected?.baseAsset ?? selectedSymbol.replace(/USDT$/, "")} structuresContainer={structuresContainer} returnFocusTo={assistantOpener.current} onClose={() => setShowAssistant(false)} />}
        </main>
        {panelVisible && <aside className="insight-panel" ref={setStructuresContainer} aria-label={showAssistant ? undefined : "盘面面板"} aria-labelledby={showAssistant ? "assistant-structures-title" : undefined}>
          <div hidden={showAssistant}>
          <div className="price-card" aria-label="当前价格与涨跌">
            <div className="price-card-heading">
              <div className="price-card-coin">{selected?.baseAsset ?? selectedSymbol.replace(/USDT$/, "")}</div>
              <button type="button" className="icon-btn price-card-favorite" aria-label={`${selectedIsFavorite ? "取消自选" : "添加自选"} ${selectedSymbol}`} title={selectedIsFavorite ? "取消自选" : "添加自选"} aria-pressed={selectedIsFavorite} disabled={watchlist.loading || watchlist.saving || !!watchlist.error || !selected} onClick={() => void watchlist.toggle(selectedSymbol)}><Star size={17} fill={selectedIsFavorite ? "currentColor" : "none"} aria-hidden="true" /></button>
            </div>
            <div className="price-card-top">
              <div className="price-card-quote">
                <strong className="price-card-number" aria-label="当前价格">{formatPrice(selectedPrice)}</strong>
              </div>
              <div className={`price-card-change ${selectedPercent !== undefined && selectedPercent >= 0 ? "positive" : "negative"}`}>
                <span>{formatPointChange(selectedPointChange)}</span>
                <span>{selectedPercent === undefined ? "—" : formatDelta(selectedPercent)}</span>
              </div>
            </div>
            {watchlist.error && <div className="watchlist-error" role="alert"><span>{watchlist.error}</span><button type="button" onClick={watchlist.retry} disabled={watchlist.loading || watchlist.saving}>重试</button><button type="button" onClick={reloadWatchlist} disabled={watchlist.loading || watchlist.saving}>重新读取</button></div>}
          </div>
          <div className="insight-card trade-card"><TradePanel symbol={selectedSymbol} price={selectedPrice} visible={activeNav === "行情"} stopPriceRequest={stopPriceRequest} onOpenSuccess={handleOpenSuccess} onViewPosition={handleViewPosition} onLimitSubmitted={refreshChartTrading} onNavigate={(kind) => { setAccountFocus({ kind, at: Date.now() }); setActiveNav("账户"); }} /></div>
          <div className="insight-card pulse-card">
          <div className="sentiment-card">
            <div className="sentiment-top"><span>短线情绪</span><span className="sentiment-status">偏多</span></div>
            <div className="sentiment-meter"><div className="meter-fill" /><div className="meter-notch" /></div>
            <div className="meter-labels"><span>恐惧</span><strong>68 / 100</strong><span>贪婪</span></div>
          </div>
          <div className="insight-block">
            <div className="insight-label"><Zap size={14} /> 动能状态</div>
            <div className="insight-value">上涨动能 <span>强</span></div>
            <div className="mini-bars">
              {[24, 40, 38, 58, 46, 65, 72, 61, 84, 76, 91, 87].map((height, i) => <i key={i} style={{ height: `${height}%` }} className={i > 7 ? "hot" : ""} />)}
            </div>
          </div>
          <div className="insight-block">
            <div className="insight-label"><Activity size={14} /> 关键位置</div>
            <div className="key-level"><span>阻力</span><strong>{formatPrice(selectedPrice === undefined ? undefined : selectedPrice * 1.021)}</strong><span className="negative">+2.1%</span></div>
            <div className="key-level"><span>现价</span><strong className="gold-text">{formatPrice(selectedPrice)}</strong><span className="positive">—</span></div>
            <div className="key-level"><span>支撑</span><strong>{formatPrice(selectedPrice === undefined ? undefined : selectedPrice * .976)}</strong><span className="positive">−2.4%</span></div>
          </div>
          </div>
          <button className="assistant-entry panel-more" type="button" onClick={openAssistant} aria-expanded={showAssistant} aria-controls="contract-analysis-assistant">
            合约分析助手 <ArrowUpRight size={16} aria-hidden="true" />
          </button>
          </div>
        </aside>}
      </div>
      {activeNav === "历史" && <div className="pg-scroll"><HistoryPage /></div>}
      {activeNav === "账户" && <div className="pg-scroll"><AccountPage focus={accountFocus} excludedCount={excludedSymbols.length} onOpenExcluded={() => setExclusionDialogOpen(true)} /></div>}
      {activeNav === "记事" && <div className="pg-scroll"><NotesPage /></div>}
      {activeNav === "信号" && <SignalPage key={excludedSymbols.join(",")} excluded={excluded} theme={theme} view={signalView} onViewChange={setSignalView} onOpenSymbol={(symbol, interval) => { if (excluded.has(symbol)) return; setSelectedSymbol(symbol); setChartPreference((previous) => ({ ...previous, interval })); setActiveNav("行情"); }} />}
      {activeNav === "引擎" && <section className="empty-state"><div className="empty-orbit"><Cpu size={34} /></div><h1>引擎模块即将上线</h1><p>信号引擎将在这里管理扫描规则与自定义配置。切换回行情查看实时盘面。</p><button onClick={() => setActiveNav("行情")}><LayoutDashboard size={15} /> 返回行情</button></section>}
      {watchlistDialogOpen && <MarketWatchlistDialog markets={markets.all} symbols={watchlist.symbols} loading={watchlist.loading} saving={watchlist.saving} error={watchlist.error} onToggle={(symbol) => { void watchlist.toggle(symbol); }} onSelect={(symbol) => { setSelectedSymbol(symbol); setWatchlistDialogOpen(false); }} onRetry={watchlist.retry} onReload={reloadWatchlist} onClose={() => setWatchlistDialogOpen(false)} />}
      {exclusionDialogOpen && <MarketWatchlistDialog mode="exclude" markets={marketCatalog.all} symbols={excludedSymbols}
        loading={syncStatus === "loading"} saving={syncStatus === "syncing"} error={syncStatus === "error" ? settingsError : null}
        onToggle={(symbol) => setExcludedSymbols((current) => current.includes(symbol)
          ? current.filter((entry) => entry !== symbol)
          : current.length < MAX_EXCLUDED_SYMBOLS ? [...current, symbol] : current)}
        onRetry={retrySync} onClose={() => setExclusionDialogOpen(false)} />}
      <footer className="statusbar"><span><Wifi size={13} /> {isBitgetSite() ? "Bitget API" : "币安 API"} <strong>{marketStatus === "ready" ? "已同步" : marketStatus === "loading" ? "同步中" : "同步失败"}</strong></span><span><Activity size={13} /> WebSocket <strong className={connection === "live" ? "positive" : ""}>{connectionLabel}</strong></span><span className="statusbar-right">ORBITAL TERMINAL <b>v0.1.0</b></span></footer>
    </div>
  );
}

export default function App() {
  return <AccountProvider><AuthenticatedApp /></AccountProvider>;
}

function AuthenticatedApp() {
  const { user, hydrating } = useAccount();
  if (hydrating || !user) return <AccountGate loading={hydrating} />;
  return <TerminalApp key={user.id} />;
}
