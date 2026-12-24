import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RefreshCw,
  Search,
  Shuffle,
  SkipForward,
  Sun,
  X,
} from "lucide-react";
import { getKlines, getMarketGroups, type Candle, type MarketRow } from "./lib/binance";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import type { MarketGroups } from "./lib/marketGroups";
import { isUsdtMarketSymbol } from "./lib/marketSymbol";
import { priceScaleFormatter } from "./lib/priceFormat";
import { isBitgetSite } from "./lib/siteBrand";
import {
  alignReplayTimeForInterval,
  closePracticeOrderManually,
  computePracticeStats,
  findReplayIndexByTime,
  formatReplayDateTimeInput,
  mergeReplayCandles,
  openPracticeOrder,
  parseReplayDateTimeInput,
  pickRandomReplaySegment,
  practiceOrderToPositionRow,
  REPLAY_SPEED_OPTIONS,
  resolvePracticeOrderWithRule,
  setPracticeOrderBreakEven,
  stepPracticeOrder,
  type PracticeOrder,
  type PracticeStrategy,
  type ReplaySpeedSeconds,
} from "./lib/practiceSimulation";
import { useAccount, usePreference } from "./AccountProvider";
import { AccountControl } from "./AccountDialog";
import ContractQuote from "./ContractQuote";
import { ErrorBoundary } from "./ErrorBoundary";
import KlineChart from "./KlineChart";
import MarketWatchlistDialog from "./MarketWatchlistDialog";
import { useMarketWatchlist } from "./useMarketWatchlist";
import PracticeTradePanel from "./PracticeTradePanel";
import { PracticePositionsDock } from "./PracticePositionsDock";
import "./styles.css";
import "./practice.css";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function formatPrice(price?: number) {
  if (price === undefined) return "—";
  if (price >= 1000) return money.format(price);
  if (price >= 1) return price.toFixed(2);
  return price.toFixed(5);
}

function formatDelta(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function formatBarTime(seconds?: number) {
  if (!seconds) return "—";
  const d = new Date(seconds * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function formatSignedPnl(value: number) {
  const abs = Math.abs(value).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return value > 0 ? `+${abs} U` : value < 0 ? `-${abs} U` : "0.00 U";
}

const isTheme = (value: unknown): value is "dark" | "light" => value === "dark" || value === "light";
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

export default function PracticePage() {
  const { user } = useAccount();
  const [theme, setTheme] = usePreference<"dark" | "light">("theme", document.documentElement.dataset.theme === "light" ? "light" : "dark", isTheme);
  const [chartPreference] = usePreference<{ interval: ChartInterval }>("chart", { interval: "15m" });
  const [selectedInterval, setSelectedInterval] = useState<ChartInterval>(chartPreference.interval ?? "15m");
  const [preferredSymbol] = usePreference("selectedSymbol", "BTCUSDT", isUsdtMarketSymbol);
  const [selectedSymbol, setSelectedSymbol] = useState(preferredSymbol);
  const [showInsightPanel, setShowInsightPanel] = usePreference("showInsightPanel", true, isBoolean);
  const [dockOpen, setDockOpen] = useState(false);

  const watchlist = useMarketWatchlist(user?.id ?? null);
  const [watchlistDialogOpen, setWatchlistDialogOpen] = useState(false);
  const [marketCatalog, setMarketCatalog] = useState<MarketGroups>({ top20: [], all: [] });
  const [marketStatus, setMarketStatus] = useState<"loading" | "ready" | "error">("loading");
  const [marketAttempt, setMarketAttempt] = useState(0);

  const [allCandles, setAllCandles] = useState<Candle[]>([]);
  const [segmentStart, setSegmentStart] = useState(0);
  const [cursorIndex, setCursorIndex] = useState(0);
  const [segmentNonce, setSegmentNonce] = useState(0);
  const [replayLoading, setReplayLoading] = useState(true);
  const [replayError, setReplayError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speedSeconds, setSpeedSeconds] = useState<ReplaySpeedSeconds>(0.5);
  const [timeInputDraft, setTimeInputDraft] = useState<string | null>(null);
  const [timePickerBusy, setTimePickerBusy] = useState(false);
  const [timePickerError, setTimePickerError] = useState<string | null>(null);

  const [orders, setOrders] = useState<PracticeOrder[]>([]);
  const [lastOpenedOrderId, setLastOpenedOrderId] = useState<string | null>(null);
  const [inspectedOrderId, setInspectedOrderId] = useState<string | null>(null);
  const [stopPriceRequest, setStopPriceRequest] = useState<{ value: string; at: number } | null>(null);
  const cursorRef = useRef(cursorIndex);
  cursorRef.current = cursorIndex;
  const currentTimeRef = useRef<number | null>(null);
  const lastLoadedRef = useRef<{ symbol: string; interval: ChartInterval } | null>(null);
  const orderCandlesRef = useRef(new Map<string, Candle[]>());
  const jumpAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.title = "模拟合约交易 · ORBITAL";
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    let active = true;
    setMarketStatus("loading");
    getMarketGroups().then((groups) => {
      if (!active) return;
      setMarketCatalog(groups);
      setMarketStatus("ready");
    }).catch(() => {
      if (active) setMarketStatus("error");
    });
    return () => { active = false; };
  }, [marketAttempt]);

  const activeMarkets = useMemo(() => {
    if (!watchlist.symbols.length) return marketCatalog.top20;
    const bySymbol = new Map(marketCatalog.all.map((row) => [row.symbol, row]));
    return watchlist.symbols.map((sym) => bySymbol.get(sym)).filter((row): row is MarketRow => Boolean(row));
  }, [marketCatalog, watchlist.symbols]);

  const loadSegment = useCallback(async (
    sym: string,
    interval: ChartInterval,
    signal?: AbortSignal,
    anchor?: { timeSeconds: number; fromInterval: ChartInterval },
  ) => {
    jumpAbortRef.current?.abort();
    setTimeInputDraft(null);
    setTimePickerBusy(false);
    setTimePickerError(null);
    setPlaying(false);
    setReplayLoading(true);
    setReplayError(null);
    try {
      if (anchor) {
        const fromSeconds = intervalSeconds[anchor.fromInterval];
        const toSeconds = intervalSeconds[interval];
        const targetSeconds = alignReplayTimeForInterval(anchor.timeSeconds, fromSeconds, toSeconds);
        const endTimeMs = (targetSeconds + toSeconds * 200) * 1000;
        let working = await getKlines(sym, interval, 1500, signal, endTimeMs);
        if (signal?.aborted) return;
        if (!working.length || working[working.length - 1].time < targetSeconds) {
          const latest = await getKlines(sym, interval, 1500, signal);
          if (signal?.aborted) return;
          working = working.length ? mergeReplayCandles(working, latest) : latest;
        }
        if (!working.length) {
          setAllCandles([]);
          setReplayError("暂无可用历史 K 线");
          setReplayLoading(false);
          return;
        }
        for (let page = 0; page < 4; page += 1) {
          if (working[0].time <= targetSeconds && findReplayIndexByTime(working, targetSeconds) >= 300) break;
          const older = await getKlines(sym, interval, 1500, signal, working[0].time * 1000);
          if (signal?.aborted) return;
          const merged = mergeReplayCandles(older, working);
          if (merged.length === working.length || merged[0].time >= working[0].time) break;
          working = merged;
        }
        const targetIndex = findReplayIndexByTime(working, targetSeconds);
        setAllCandles(working);
        setSegmentStart(targetIndex);
        cursorRef.current = targetIndex;
        currentTimeRef.current = working[targetIndex]?.time ?? null;
        setCursorIndex(targetIndex);
        setSegmentNonce((n) => n + 1);
        setReplayLoading(false);
        return;
      }
      const candles = await getKlines(sym, interval, 1500, signal);
      if (signal?.aborted) return;
      if (!candles.length) {
        setAllCandles([]);
        setReplayError("暂无可用历史 K 线");
        setReplayLoading(false);
        return;
      }
      const picked = pickRandomReplaySegment(candles);
      setAllCandles(candles);
      setSegmentStart(picked.startIndex);
      cursorRef.current = picked.cursorIndex;
      currentTimeRef.current = candles[picked.cursorIndex]?.time ?? null;
      setCursorIndex(picked.cursorIndex);
      setSegmentNonce((n) => n + 1);
      setReplayLoading(false);
    } catch (error) {
      if (signal?.aborted) return;
      setReplayError(error instanceof Error ? error.message : "历史 K 线读取失败");
      setReplayLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const prev = lastLoadedRef.current;
    const anchor = prev
      && prev.symbol === selectedSymbol
      && prev.interval !== selectedInterval
      && currentTimeRef.current !== null
      ? { timeSeconds: currentTimeRef.current, fromInterval: prev.interval }
      : undefined;
    lastLoadedRef.current = { symbol: selectedSymbol, interval: selectedInterval };
    void loadSegment(selectedSymbol, selectedInterval, controller.signal, anchor);
    return () => controller.abort();
  }, [selectedSymbol, selectedInterval, loadSegment]);

  const visibleCandles = useMemo(
    () => (allCandles.length ? allCandles.slice(0, cursorIndex + 1) : []),
    [allCandles, cursorIndex],
  );
  const currentCandle = visibleCandles[visibleCandles.length - 1];
  currentTimeRef.current = currentCandle?.time ?? null;
  const atSegmentEnd = allCandles.length > 0 && cursorIndex >= allCandles.length - 1;
  const remainingBars = Math.max(0, allCandles.length - 1 - cursorIndex);

  const stepForward = useCallback(() => {
    const next = cursorRef.current + 1;
    if (!allCandles.length || next >= allCandles.length) {
      setPlaying(false);
      return;
    }
    setTimeInputDraft(null);
    setTimePickerError(null);
    cursorRef.current = next;
    setCursorIndex(next);
    const nextCandle = allCandles[next];
    setOrders((currentOrders) =>
      currentOrders.map((order) =>
        order.status === "open" && order.symbol === selectedSymbol && order.interval === selectedInterval
          ? stepPracticeOrder(order, nextCandle, next)
          : order,
      ),
    );
    if (next >= allCandles.length - 1) setPlaying(false);
  }, [allCandles, selectedSymbol, selectedInterval]);

  useEffect(() => {
    if (!playing || atSegmentEnd || replayLoading) return;
    const timer = window.setInterval(() => {
      stepForward();
    }, Math.round(speedSeconds * 1000));
    return () => window.clearInterval(timer);
  }, [playing, atSegmentEnd, replayLoading, speedSeconds, stepForward]);

  const displayedTimeValue = timeInputDraft ?? formatReplayDateTimeInput(currentCandle?.time ?? allCandles[0]?.time);

  const handleOpenNativePicker = useCallback((input: HTMLInputElement) => {
    if (replayLoading || !allCandles.length || timePickerBusy) return;
    setPlaying(false);
    setTimePickerError(null);
    if (timeInputDraft === null) {
      setTimeInputDraft(formatReplayDateTimeInput(currentCandle?.time ?? allCandles[0]?.time));
    }
    try {
      (input as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
    } catch {
      // Fall back to the browser's built-in input focus/picker handling.
    }
  }, [replayLoading, allCandles, timePickerBusy, timeInputDraft, currentCandle?.time]);

  const handleJumpToTime = useCallback(async (event?: FormEvent) => {
    event?.preventDefault();
    if (!allCandles.length || timePickerBusy) return;
    const targetSeconds = parseReplayDateTimeInput(displayedTimeValue);
    if (targetSeconds === null) {
      setTimePickerError("请选择有效的日期、小时和分钟");
      return;
    }
    setPlaying(false);
    setTimePickerError(null);
    let working = allCandles;
    let targetIndex = findReplayIndexByTime(working, targetSeconds);
    const needsPrefix = targetSeconds < working[0].time || targetIndex < 300;
    if (needsPrefix) {
      jumpAbortRef.current?.abort();
      const controller = new AbortController();
      jumpAbortRef.current = controller;
      setTimePickerBusy(true);
      try {
        for (let page = 0; page < 4; page += 1) {
          if (working[0].time <= targetSeconds && findReplayIndexByTime(working, targetSeconds) >= 300) break;
          const older = await getKlines(selectedSymbol, selectedInterval, 1500, controller.signal, working[0].time * 1000);
          if (controller.signal.aborted) return;
          const merged = mergeReplayCandles(older, working);
          if (merged.length === working.length || merged[0].time >= working[0].time) break;
          working = merged;
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setTimePickerError(error instanceof Error ? error.message : "历史 K 线加载失败");
        setTimePickerBusy(false);
        return;
      } finally {
        if (jumpAbortRef.current === controller) jumpAbortRef.current = null;
      }
      setTimePickerBusy(false);
      targetIndex = findReplayIndexByTime(working, targetSeconds);
    }
    if (working !== allCandles) setAllCandles(working);
    if (targetIndex < 0) {
      setTimePickerError("暂无可用历史 K 线");
      return;
    }
    setSegmentStart(targetIndex);
    cursorRef.current = targetIndex;
    setCursorIndex(targetIndex);
    setSegmentNonce((n) => n + 1);
    setTimeInputDraft(null);
  }, [allCandles, timePickerBusy, displayedTimeValue, selectedSymbol, selectedInterval]);

  function rerollSegment() {
    setTimeInputDraft(null);
    setTimePickerError(null);
    if (!allCandles.length) {
      void loadSegment(selectedSymbol, selectedInterval);
      return;
    }
    setPlaying(false);
    const picked = pickRandomReplaySegment(allCandles);
    setSegmentStart(picked.startIndex);
    cursorRef.current = picked.cursorIndex;
    setCursorIndex(picked.cursorIndex);
    setSegmentNonce((n) => n + 1);
  }

  const priceMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const row of marketCatalog.all) {
      if (row.lastPrice > 0) map[row.symbol] = row.lastPrice;
    }
    if (currentCandle) map[selectedSymbol] = currentCandle.close;
    return map;
  }, [marketCatalog.all, currentCandle, selectedSymbol]);

  const stats = useMemo(() => computePracticeStats(orders, priceMap), [orders, priceMap]);

  const activeSymbolOrder = useMemo(
    () => orders.find((order) => order.status === "open" && order.symbol === selectedSymbol) ?? null,
    [orders, selectedSymbol],
  );
  const replayPosition = useMemo(
    () => (activeSymbolOrder && currentCandle ? practiceOrderToPositionRow(activeSymbolOrder, currentCandle.close) : null),
    [activeSymbolOrder, currentCandle],
  );

  const selectedTicker = useMemo(() => {
    const base = marketCatalog.all.find((row) => row.symbol === selectedSymbol);
    if (!base) return undefined;
    if (!currentCandle) return base;
    const anchor = allCandles[segmentStart]?.open ?? currentCandle.open;
    const changePct = anchor > 0 ? ((currentCandle.close - anchor) / anchor) * 100 : 0;
    const windowBars = visibleCandles.slice(-24);
    const lowPrice = windowBars.reduce((min, b) => Math.min(min, b.low), currentCandle.low);
    const highPrice = windowBars.reduce((max, b) => Math.max(max, b.high), currentCandle.high);
    return {
      ...base,
      lastPrice: currentCandle.close,
      lowPrice,
      highPrice,
      priceChangePercent: changePct,
    };
  }, [marketCatalog.all, selectedSymbol, currentCandle, allCandles, segmentStart, visibleCandles]);

  const handleOpenOrder = useCallback((input: {
    stopPrice: number;
    riskAmount: number;
    includeFee: boolean;
    strategy: PracticeStrategy | null;
  }) => {
    if (!currentCandle) return;
    const id = `sim-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const order = openPracticeOrder({
      id,
      symbol: selectedSymbol,
      interval: selectedInterval,
      candle: currentCandle,
      candleIndex: cursorIndex,
      stopPrice: input.stopPrice,
      riskAmount: input.riskAmount,
      includeFee: input.includeFee,
      strategy: input.strategy,
    });
    if (!order) return;
    orderCandlesRef.current.set(order.id, allCandles);
    setOrders((current) => [order, ...current]);
    setLastOpenedOrderId(order.id);
  }, [currentCandle, selectedSymbol, selectedInterval, cursorIndex, allCandles]);

  const handleInspectOrder = useCallback((orderId: string) => {
    setOrders((current) => current.map((order) => {
      if (order.id !== orderId || order.status === "closed") return order;
      if (!order.hasTakeProfitRule) return order;
      const candles = orderCandlesRef.current.get(orderId) ?? allCandles;
      const startIndex = order.symbol === selectedSymbol && order.interval === selectedInterval
        ? cursorRef.current
        : order.entryIndex;
      return resolvePracticeOrderWithRule(order, candles, startIndex);
    }));
    setInspectedOrderId(orderId);
  }, [allCandles, selectedSymbol, selectedInterval]);

  const handleCloseOrder = useCallback((orderId: string) => {
    if (!currentCandle) return;
    setOrders((current) => current.map((order) =>
      order.id === orderId ? closePracticeOrderManually(order, currentCandle, cursorIndex) : order,
    ));
  }, [currentCandle, cursorIndex]);

  const handleBatchClose = useCallback((orderIds: string[]) => {
    if (!currentCandle || !orderIds.length) return;
    const targets = new Set(orderIds);
    setOrders((current) => current.map((order) =>
      targets.has(order.id) ? closePracticeOrderManually(order, currentCandle, cursorIndex, "一键平仓") : order,
    ));
  }, [currentCandle, cursorIndex]);

  const handleBreakEven = useCallback((orderId: string) => {
    setOrders((current) => current.map((order) => {
      if (order.id !== orderId) return order;
      const mark = priceMap[order.symbol] ?? order.entryPrice;
      return setPracticeOrderBreakEven(order, mark) ?? order;
    }));
  }, [priceMap]);

  const lastOpenedOrder = useMemo(
    () => orders.find((order) => order.id === lastOpenedOrderId) ?? null,
    [orders, lastOpenedOrderId],
  );
  const inspectedOrder = useMemo(
    () => orders.find((order) => order.id === inspectedOrderId) ?? null,
    [orders, inspectedOrderId],
  );

  const replayKey = `${selectedSymbol}|${selectedInterval}|${segmentNonce}`;

  const tradeToggle = (
    <button
      type="button"
      className={`chart-trade-toggle ${dockOpen ? "active" : ""}`}
      aria-label={dockOpen ? "收起模拟订单列表" : "打开模拟订单列表"}
      aria-expanded={dockOpen}
      onClick={() => setDockOpen((open) => !open)}
    >
      <ArrowLeftRight size={12} aria-hidden="true" />
      交易{stats.openCount > 0 ? ` ${stats.openCount}` : ""} {dockOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
    </button>
  );

  const tradeDrawer = (
    <PracticePositionsDock
      orders={orders}
      prices={priceMap}
      open={dockOpen}
      selectedSymbol={selectedSymbol}
      onOpenSymbol={(sym) => setSelectedSymbol(sym)}
      onCloseOrder={handleCloseOrder}
      onBreakEven={handleBreakEven}
      onBatchClose={handleBatchClose}
      onInspectOrder={handleInspectOrder}
    />
  );

  const replayControls = (
    <div
      className="practice-playback-bar"
      role="region"
      aria-label="K 线回放控制"
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <div className="practice-playback-controls">
        <button
          type="button"
          className={`practice-play-btn${playing ? " is-playing" : ""}`}
          disabled={replayLoading || !allCandles.length || atSegmentEnd}
          onClick={() => {
            setTimeInputDraft(null);
            setTimePickerError(null);
            setPlaying((p) => !p);
          }}
        >
          {playing ? <><Pause size={13} aria-hidden="true" />暂停</> : <><Play size={13} aria-hidden="true" />自动播放</>}
        </button>
        <button
          type="button"
          className="practice-step-btn"
          disabled={replayLoading || !allCandles.length || atSegmentEnd}
          onClick={() => { setPlaying(false); stepForward(); }}
        >
          <SkipForward size={13} aria-hidden="true" />单根推进
        </button>
        <div className="practice-speed-group" role="group" aria-label="自动播放速度">
          {REPLAY_SPEED_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`practice-speed-btn${speedSeconds === opt ? " active" : ""}`}
              aria-pressed={speedSeconds === opt}
              onClick={() => setSpeedSeconds(opt)}
            >
              {opt}s
            </button>
          ))}
        </div>
        <button
          type="button"
          className="practice-step-btn"
          disabled={replayLoading}
          onClick={rerollSegment}
        >
          <Shuffle size={13} aria-hidden="true" />随机一段
        </button>
      </div>
      <form className="practice-playback-meta" onSubmit={handleJumpToTime}>
        <input
          type="datetime-local"
          step={60}
          className="practice-time-input practice-time-inline"
          aria-label="选择回放日期时间（精确到小时分钟）"
          title="点击直接选择日期、小时和分钟"
          value={displayedTimeValue}
          max={formatReplayDateTimeInput(allCandles[allCandles.length - 1]?.time)}
          disabled={replayLoading || !allCandles.length || timePickerBusy}
          onClick={(event) => handleOpenNativePicker(event.currentTarget)}
          onChange={(event) => {
            setTimeInputDraft(event.target.value);
            if (timePickerError) setTimePickerError(null);
          }}
        />
        <button
          type="submit"
          className="practice-step-btn practice-jump-btn"
          disabled={replayLoading || !allCandles.length || timePickerBusy || !displayedTimeValue}
        >
          {timePickerBusy ? "加载中..." : "跳转到此时间"}
        </button>
        <span className="practice-remaining-bars">{atSegmentEnd ? "已到末尾" : `余 ${remainingBars} 根`}</span>
        {timePickerError && <span className="practice-time-inline-error" role="alert">{timePickerError}</span>}
      </form>
    </div>
  );

  return (
    <div className="terminal-shell practice-shell">
      <header className="topbar practice-topbar">
        <div className="practice-brand">
          <div className="brand-lockup">
            <img className="brand-logo" src={`${import.meta.env.BASE_URL}favicon.png`} alt="ORBITAL" />
          </div>
          <div className="practice-title-block">
            <h1>模拟合约交易</h1>
            <span className="practice-mode-badge">PRACTICE</span>
          </div>
        </div>

        <div className="practice-stats-bar" aria-label="模拟交易统计">
          <div className="practice-stat-item"><span>总开仓</span><strong>{stats.totalOpened}</strong></div>
          <div className="practice-stat-item"><span>持仓中</span><strong>{stats.openCount}</strong></div>
          <div className="practice-stat-item"><span>已平仓</span><strong>{stats.closedCount}</strong></div>
          <div className="practice-stat-item"><span>胜率</span><strong>{stats.winRate === null ? "—" : `${stats.winRate.toFixed(1)}%`}</strong></div>
          <div className="practice-stat-item">
            <span>累计盈亏</span>
            <strong className={stats.realizedPnl > 0 ? "positive" : stats.realizedPnl < 0 ? "negative" : ""}>
              {formatSignedPnl(stats.realizedPnl)}
            </strong>
          </div>
          <div className="practice-stat-item">
            <span>持仓浮盈</span>
            <strong className={stats.unrealizedPnl > 0 ? "positive" : stats.unrealizedPnl < 0 ? "negative" : ""}>
              {formatSignedPnl(stats.unrealizedPnl)}
            </strong>
          </div>
          <button
            type="button"
            className="practice-stats-reset"
            disabled={!orders.length}
            onClick={() => {
              orderCandlesRef.current.clear();
              setOrders([]);
              setLastOpenedOrderId(null);
              setInspectedOrderId(null);
            }}
          >
            重置统计
          </button>
        </div>

        <div className="top-actions">
          <button
            className="theme-toggle"
            type="button"
            aria-label={theme === "dark" ? "切换为白色主题" : "切换为黑色主题"}
            title={theme === "dark" ? "切换为白色主题" : "切换为黑色主题"}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
          <AccountControl />
        </div>
      </header>

      <div className={`workspace${showInsightPanel ? "" : " without-insight"}`}>
        <aside className="market-rail">
          <button type="button" className="search-box search-trigger" aria-haspopup="dialog" onClick={() => setWatchlistDialogOpen(true)}>
            <Search size={15} aria-hidden="true" /><span>添加自选</span>
          </button>
          <div className="rail-label-row"><span>交易对</span><span>最新价 / 24H</span></div>
          <div className="market-list">
            {marketStatus === "loading" && <div className="loading-row" role="status"><RefreshCw size={14} className="spin" /> {isBitgetSite() ? "正在同步 Bitget 合约…" : "正在同步币安合约…"}</div>}
            {marketStatus === "error" && (
              <div className="loading-row">
                <span role="status">行情同步失败</span>
                <button className="market-retry" type="button" onClick={() => setMarketAttempt((n) => n + 1)}>重试</button>
              </div>
            )}
            {marketStatus === "ready" && activeMarkets.length === 0 && <div className="watchlist-empty" role="status">暂无自选</div>}
            {activeMarkets.map((row) => (
              <button
                key={row.symbol}
                className={`market-row ${selectedSymbol === row.symbol ? "selected" : ""}`}
                onClick={() => setSelectedSymbol(row.symbol)}
              >
                <div className="market-name">
                  <strong>{row.baseAsset}<span>/USDT</span></strong>
                  <small>{row.marketCap !== undefined && row.marketCap > 0 ? `市值 ${compact.format(row.marketCap)} · ` : ""}{compact.format(row.quoteVolume)} vol</small>
                </div>
                <div className="market-quote">
                  <strong>{formatPrice(row.lastPrice || undefined)}</strong>
                  <small className={row.lastPrice ? (row.priceChangePercent >= 0 ? "positive" : "negative") : undefined}>{row.lastPrice ? formatDelta(row.priceChangePercent) : "—"}</small>
                </div>
              </button>
            ))}
          </div>
          <div className="rail-footer"><div><span className={`status-light ${marketStatus === "ready" ? "is-live" : ""}`} /> {isBitgetSite() ? "Bitget Futures" : "Binance Futures"}</div><span>{activeMarkets.length} 个合约</span></div>
        </aside>

        <main className="chart-workspace">
          <div className="practice-chart-watermark" aria-hidden="true">模拟交易</div>
          <ErrorBoundary label="模拟 K 线图表">
            <KlineChart
              symbol={selectedSymbol}
              symbolQuote={currentCandle ? <>
                <span className="kline-price">{priceScaleFormatter(currentCandle.close)}</span>
                {selectedTicker && (
                  <span className="kline-change">
                    <small>本段</small>
                    <span className={selectedTicker.priceChangePercent >= 0 ? "positive" : "negative"}>
                      {formatDelta(selectedTicker.priceChangePercent)}
                    </span>
                  </span>
                )}
              </> : undefined}
              showStochOverview
              tradeToggle={tradeToggle}
              tradeDrawer={tradeDrawer}
              tradeContextVisible={false}
              insightToggle={
                <button
                  className="insight-toggle"
                  type="button"
                  aria-label={showInsightPanel ? "收起模拟交易面板" : "显示模拟交易面板"}
                  aria-pressed={showInsightPanel}
                  onClick={() => setShowInsightPanel((show) => !show)}
                >
                  {showInsightPanel ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
                </button>
              }
              theme={theme}
              onStopPrice={(p) => setStopPriceRequest({ value: priceScaleFormatter(p), at: Date.now() })}
              replayCandles={visibleCandles}
              replayKey={replayKey}
              replayLoading={replayLoading}
              replayError={replayError}
              onReplayRetry={() => void loadSegment(selectedSymbol, selectedInterval)}
              replayPosition={replayPosition}
              replayControls={replayControls}
              onIntervalChange={(interval) => setSelectedInterval(interval)}
            />
          </ErrorBoundary>
        </main>

        {showInsightPanel && (
          <aside className="insight-panel digital-insight" aria-label="模拟下单面板">
            <ContractQuote symbol={selectedSymbol} ticker={selectedTicker} />
            <div className="trade-controls">
              <div className="insight-card trade-card">
                <ErrorBoundary label="模拟下单">
                  <PracticeTradePanel
                    symbol={selectedSymbol}
                    price={currentCandle?.close}
                    stopPriceRequest={stopPriceRequest}
                    lastOpenedOrder={lastOpenedOrder}
                    onOpenOrder={handleOpenOrder}
                    onInspectOrder={handleInspectOrder}
                  />
                </ErrorBoundary>
              </div>
            </div>
          </aside>
        )}
      </div>

      {watchlistDialogOpen && (
        <MarketWatchlistDialog
          markets={marketCatalog.all}
          symbols={watchlist.symbols}
          loading={watchlist.loading || marketStatus === "loading"}
          saving={watchlist.saving}
          error={watchlist.error}
          onToggle={(sym) => { void watchlist.toggle(sym); }}
          onSelect={(sym) => { setSelectedSymbol(sym); setWatchlistDialogOpen(false); }}
          onRetry={watchlist.retry}
          onReload={() => { void watchlist.reload(); setMarketAttempt((n) => n + 1); }}
          onClose={() => setWatchlistDialogOpen(false)}
        />
      )}

      {inspectedOrder && (
        <div className="pg-confirm-backdrop" onClick={() => setInspectedOrderId(null)}>
          <div className="pg-confirm practice-order-modal" role="dialog" aria-modal="true" aria-label="模拟开仓详情" onClick={(event) => event.stopPropagation()}>
            <header>
              <strong>
                {inspectedOrder.symbol.replace(/USDT$/, "")}/USDT {inspectedOrder.side === "long" ? "模拟开多" : "模拟开空"}
              </strong>
              <button type="button" aria-label="关闭" onClick={() => setInspectedOrderId(null)}><X size={15} /></button>
            </header>
            <div className="practice-result-grid">
              <div className="practice-result-cell">
                <span>订单状态</span>
                <strong>
                  <em className={`practice-status-pill ${inspectedOrder.status === "open" ? "is-open" : "is-closed"}`}>
                    {inspectedOrder.status === "open" ? "未平仓" : (inspectedOrder.closeReason ?? "已平仓")}
                  </em>
                </strong>
              </div>
              <div className="practice-result-cell">
                <span>止盈规则</span>
                <strong>{inspectedOrder.hasTakeProfitRule ? inspectedOrder.strategyName : "不设止盈（手动）"}</strong>
              </div>
              <div className="practice-result-cell">
                <span>开仓价格</span>
                <strong>{priceScaleFormatter(inspectedOrder.entryPrice)}</strong>
              </div>
              <div className="practice-result-cell">
                <span>初始止损</span>
                <strong>{priceScaleFormatter(inspectedOrder.initialStopPrice)}</strong>
              </div>
              <div className="practice-result-cell">
                <span>模拟仓位 / 风险</span>
                <strong>{priceScaleFormatter(inspectedOrder.initialNotional)} U / {inspectedOrder.riskAmount} U</strong>
              </div>
              <div className="practice-result-cell">
                <span>开仓时间</span>
                <strong>{formatBarTime(inspectedOrder.entryTime)}</strong>
              </div>
              {inspectedOrder.status === "closed" && (
                <>
                  <div className="practice-result-cell">
                    <span>平仓价格</span>
                    <strong>{inspectedOrder.closePrice ? priceScaleFormatter(inspectedOrder.closePrice) : "—"}</strong>
                  </div>
                  <div className="practice-result-cell">
                    <span>平仓盈亏</span>
                    <strong className={inspectedOrder.realizedPnl >= 0 ? "positive" : "negative"}>
                      {formatSignedPnl(inspectedOrder.realizedPnl)}（{inspectedOrder.riskAmount > 0 ? `${(inspectedOrder.realizedPnl / inspectedOrder.riskAmount).toFixed(2)}R` : "—"}）
                    </strong>
                  </div>
                  <div className="practice-result-cell">
                    <span>平仓时间</span>
                    <strong>{formatBarTime(inspectedOrder.closeTime ?? undefined)}</strong>
                  </div>
                  <div className="practice-result-cell">
                    <span>持仓 K 线数</span>
                    <strong>{inspectedOrder.barsHeld} 根</strong>
                  </div>
                </>
              )}
            </div>
            {(inspectedOrder.hasTakeProfitRule || inspectedOrder.status === "closed") && inspectedOrder.events.length > 0 && (
              <div className="practice-events-list" aria-label="平仓过程记录">
                {inspectedOrder.events.map((ev, idx) => (
                  <div className="practice-event-row" key={`${ev.time}-${idx}`}>
                    <span>{formatBarTime(ev.time)} · {ev.label} @ {priceScaleFormatter(ev.price)}</span>
                    <strong>{formatSignedPnl(ev.realizedPnl)}</strong>
                  </div>
                ))}
              </div>
            )}
            <footer>
              {inspectedOrder.status === "open" && (
                <button
                  type="button"
                  onClick={() => {
                    setInspectedOrderId(null);
                    setDockOpen(true);
                  }}
                >
                  查看顶部仓位列表
                </button>
              )}
              <button type="button" className="is-long" onClick={() => setInspectedOrderId(null)}>关闭</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
