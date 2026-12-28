import { useEffect, useMemo, useState } from "react";
import { Archive, Check, ChevronRight, Info, RefreshCw, Star } from "lucide-react";
import { ALIGN_MOMENTUM_TYPE, ST_FLIP_DUAL_TYPE, ST_FLIP_TYPE, ST_FLIP_INTERVALS, DAILY_TOUCH_TYPE, fetchRecentSignals, filterRecentSignals, recentOrWatchedSignals, signalAge, signalsWithinRetentionWindow, signalIdentity, signalPeriodLabel, SIGNAL_INTERVALS, SIGNAL_INTERVAL_LABEL, SIGNAL_TYPES, type SignalRow } from "./lib/signals";
import { SignalChartToggle, SignalLayerButton, type ChartSignalControls } from "./ChartSignals";
import { mergeSignalRows, signalCandleKey } from "./lib/chartSignals";
import SignalNotificationButtons, { type SignalNotificationActions } from "./SignalNotificationButtons";
import SignalContractLabel from "./SignalContractLabel";
import { useSignalClock, useSignalPageVisible } from "./useSignalClock";
import { useSignalConfigurations, useSignalSymbolGroups } from "./useSignalDetection";
import { getSignalDetectionConfig, selectConfiguredSignalTargets } from "./lib/signalConfig";
import { usePreference } from "./AccountProvider";
import type { MarketRow } from "./lib/binance";
import "./signal-market-rail.css";

const WATCH_TYPE = "__watch__";
const EMPTY_LIST: string[] = [];
const isWatchlist = (value: unknown): value is string[] => Array.isArray(value) && value.every((entry) => typeof entry === "string");

export default function SignalMarketRail({ notificationActions, active, selectedSymbol, selectedInterval, markets, watchlistSymbols,
  chartRows, visibleSignals, signalControls, onOpenSignal, onCancelSignal, onOpenArchive }: {
  chartRows: SignalRow[];
  visibleSignals: ReadonlyMap<string, SignalRow>;
  signalControls: ChartSignalControls;
  onCancelSignal: (row: SignalRow) => void;
  notificationActions: SignalNotificationActions;
  active: boolean;
  selectedSymbol: string;
  selectedInterval: string;
  markets: { all: MarketRow[]; top20: MarketRow[] };
  watchlistSymbols: readonly string[];
  onOpenSignal: (row: SignalRow) => void;
  onOpenArchive: (kind: string) => void;
}) {
  const [items, setItems] = useState<SignalRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const visible = useSignalPageVisible();
  const clock = useSignalClock(active && visible);
  // The chart can confirm a candle between the rail's clock ticks.
  const now = useMemo(() => Math.max(clock, updatedAt ?? 0, Date.now()), [clock, updatedAt, chartRows]);
  const [excluded] = usePreference<string[]>("excludedSymbols", EMPTY_LIST, isWatchlist);
  const [configs] = useSignalConfigurations();
  const [symbolGroups] = useSignalSymbolGroups();
  const [signalWatchlist, setSignalWatchlist] = usePreference<string[]>("signalWatchlist", EMPTY_LIST, isWatchlist);
  const watched = useMemo(() => new Set(signalWatchlist), [signalWatchlist]);
  const scopes = useMemo(() => SIGNAL_TYPES.map((candidate) => {
    const detection = getSignalDetectionConfig(configs, candidate.id);
    return { type: candidate.id, config: detection, periods: detection.intervals, symbols: new Set(selectConfiguredSignalTargets(markets, watchlistSymbols, detection.targetGroups, symbolGroups).map((row) => row.symbol)) };
  }), [configs, markets, watchlistSymbols, symbolGroups]);
  const intervalKey = [...new Set(scopes.filter((scope) => scope.config.targetGroups.length > 0).flatMap((scope) => scope.periods))].join(",");
  const targetGroupsKey = scopes.map((scope) => `${scope.type}:${scope.config.targetGroups.join(",")}`).join("|");
  useEffect(() => {
    if (!active || !visible) return;
    if (!intervalKey) {
      setItems([]);
      setLoaded(true);
      setRefreshing(false);
      setUpdatedAt(null);
      setError(null);
      return;
    }
    const controller = new AbortController();
    let timer: number | undefined;
    const refresh = async () => {
      setRefreshing(true);
      try {
        const rows = await fetchRecentSignals(controller.signal, intervalKey.split(","), { includeHistory: true });
        if (controller.signal.aborted) return;
        setItems(rows);
        setLoaded(true);
        setUpdatedAt(Date.now());
        setError(null);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "信号同步失败");
      } finally {
        if (!controller.signal.aborted) {
          setRefreshing(false);
          timer = window.setTimeout(refresh, 30_000);
        }
      }
    };
    void refresh();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [active, visible, attempt, intervalKey, targetGroupsKey]);

  const { recent, watchRows } = useMemo(() => {
    const monitored = (row: SignalRow) => scopes.some(scope => scope.type === row.signal_type
      && scope.periods.includes(row.interval) && scope.symbols.has(row.symbol));
    const allowed = (row: SignalRow) => !excluded.includes(row.symbol);
    const remote = recentOrWatchedSignals(items, watched, now, monitored).filter(allowed);
    const chart = signalsWithinRetentionWindow(chartRows, now).filter(allowed);
    return {
      recent: mergeSignalRows(remote.filter(monitored), chart),
      watchRows: mergeSignalRows(remote, chart),
    };
  }, [items, chartRows, scopes, watched, excluded, now]);
  const toggleWatch = (row: SignalRow) => {
    const id = signalIdentity(row);
    setSignalWatchlist((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id].slice(-300));
  };

  return <SignalRailList {...{ recent, watchRows, watched, now, loaded, refreshing, error, updatedAt, toggleWatch,
    notificationActions, selectedSymbol, selectedInterval, visibleSignals, signalControls, onOpenSignal, onCancelSignal, onOpenArchive }}
    scanActive={!!intervalKey} refresh={() => setAttempt(v => v + 1)} />;
}

export function SignalRailList({ recent, watchRows, watched, now, loaded, refreshing, error, updatedAt, toggleWatch,
  notificationActions, selectedSymbol, selectedInterval, visibleSignals, signalControls, onOpenSignal, onCancelSignal,
  onOpenArchive, scanActive, refresh, onShowRules, scopeLabel }: {
  recent: SignalRow[];
  watchRows: SignalRow[];
  watched: ReadonlySet<string>;
  now: number;
  loaded: boolean;
  refreshing: boolean;
  error?: string | null;
  updatedAt?: number | null;
  toggleWatch: (row: SignalRow) => void;
  notificationActions?: SignalNotificationActions;
  selectedSymbol: string;
  selectedInterval: string;
  visibleSignals: ReadonlyMap<string, SignalRow>;
  signalControls: ChartSignalControls;
  onOpenSignal: (row: SignalRow) => void;
  onCancelSignal: (row: SignalRow) => void;
  onOpenArchive?: (kind: string) => void;
  scanActive: boolean;
  refresh?: () => void;
  onShowRules?: () => void;
  scopeLabel?: string | null;
}) {
  const [type, setType] = useState(WATCH_TYPE);
  const [starsOnly, setStarsOnly] = useState(false);
  const [preferredInterval, setInterval] = useState("all");
  const periods = type === ALIGN_MOMENTUM_TYPE ? ["1h"]
    : type === ST_FLIP_DUAL_TYPE ? ["3m", "5m", "15m", "1h", "4h", "1d"]
    : type === DAILY_TOUCH_TYPE ? ["1d"]
    : ["all", ...(type === ST_FLIP_TYPE ? ST_FLIP_INTERVALS : SIGNAL_INTERVALS)];
  const interval = periods.includes(preferredInterval) ? preferredInterval : periods[0];
  const isWatchMode = type === WATCH_TYPE;
  const chartOnlyShort = !!onOpenArchive && type !== ST_FLIP_TYPE && type !== WATCH_TYPE;
  const rows = useMemo(() => {
    if (!isWatchMode) return filterRecentSignals(recent, type, interval);
    const candidates = starsOnly ? watchRows.filter(row => watched.has(signalIdentity(row))) : watchRows;
    return filterRecentSignals(candidates, "all", interval);
  }, [recent, watchRows, type, interval, isWatchMode, watched, starsOnly]);
  const counts = new Map(SIGNAL_TYPES.map(({ id }) => [id, recent.filter(row => row.signal_type === id).length]));
  return <section className="signal-market-rail" aria-label="最近信号">
    <div className="signal-market-heading"><h2>实时信号</h2><span className="signal-market-heading-tools">
      {notificationActions && <SignalNotificationButtons {...notificationActions} />}
      {onShowRules && <button type="button" className="signal-notification-button" aria-label="信号规则说明" title="信号规则说明" onClick={onShowRules}><Info /></button>}
      {refresh && <button type="button" className="signal-market-refresh" aria-label="刷新最近信号" title="刷新最近信号" disabled={refreshing || !scanActive} onClick={refresh}><RefreshCw size={13} className={refreshing ? "spin" : ""} /></button>}
    </span></div>
    {onOpenArchive ? <button type="button" className="signal-archive-shortcut" onClick={() => onOpenArchive(type)}><Archive size={14} aria-hidden="true" />全市场历史<ChevronRight size={14} aria-hidden="true" /></button>
      : scopeLabel === null ? null : <div className="equity-signal-scope"><b>{selectedSymbol.replace(/USDT$/, "")} / USDT</b><span>{scopeLabel ?? "各周期近 300 根"}</span></div>}
    <div className="signal-market-types" role="group" aria-label="信号类型">
      <div className="signal-category">
        <button type="button" className="signal-market-type-watch" aria-pressed={isWatchMode} onClick={() => setType(WATCH_TYPE)}>
          <Star className="signal-market-type-icon" size={16} strokeWidth={1.8} aria-hidden="true" />
          <span className="signal-market-type-name">最近/观察列表
            {isWatchMode && <Check className="signal-market-type-check" size={12} aria-hidden="true" />}
          </span>
          <span className="signal-market-count">{loaded || watchRows.length ? watchRows.length : "—"}</span>
        </button>
      </div>
      {SIGNAL_TYPES.map(({ id, name, color }) => (
        <div key={id} className="signal-category">
          <SignalLayerButton id={id} name={name} {...signalControls} />
          <button type="button" className="signal-market-type-rule" title={name} aria-pressed={type === id} onClick={() => setType(id)}>
            <span className="signal-market-type-name">
              <span aria-hidden="true" style={{ color }}>▲</span>
              {id === ST_FLIP_TYPE ? "ST6 翻转首触" : name}
              {type === id && <Check className="signal-market-type-check" size={12} strokeWidth={2.2} aria-hidden="true" />}
            </span>
            <span className="signal-market-count">{loaded || counts.get(id) ? counts.get(id) : "—"}</span>
          </button>
        </div>
      ))}
    </div>
    <div className="signal-market-periods" role="group" aria-label="信号周期" style={{ gridTemplateColumns: `repeat(${periods.length}, 1fr)` }}>
      {periods.map((candidate) => <button type="button" key={candidate} className={interval === candidate ? "active" : ""} aria-pressed={interval === candidate} onClick={() => setInterval(candidate)} title={chartOnlyShort && (candidate === "3m" || candidate === "5m") ? SIGNAL_INTERVAL_LABEL[candidate] + " · 来自已查看的主图" : SIGNAL_INTERVAL_LABEL[candidate]}>{candidate === "all" ? "全部" : candidate === "1d" ? "1D" : candidate}</button>)}
    </div>
    {isWatchMode && <div className="signal-market-list-label">
      <span>{onOpenArchive ? "近 3 天 · 最新在前" : "当前合约 · 最新在前"}</span>
      <button type="button" aria-pressed={starsOnly} onClick={() => setStarsOnly(value => !value)}>
        <Star size={11} fill={starsOnly ? "currentColor" : "none"} />仅看星标
      </button>
    </div>}
    {error && <div className="signal-market-error" role="alert"><span>{loaded ? "更新失败，正在显示上次信号" : error}</span><button type="button" disabled={refreshing || !scanActive} onClick={refresh}>重试</button></div>}
    <div className="signal-market-list" aria-busy={refreshing && !loaded}>
      {!rows.length && !loaded && !error && <p className="signal-market-empty" role="status"><RefreshCw size={14} className="spin" />正在同步信号…</p>}
      {!rows.length && loaded && <p className="signal-market-empty">{isWatchMode && starsOnly
        ? "暂无星标信号" : chartOnlyShort && (interval === "3m" || interval === "5m") ? "已查看的主图中暂无该周期信号"
        : !onOpenArchive ? "当前合约暂无信号" : scanActive ? "最近 3 天暂无信号" : "主图暂无信号，可在信号配置中添加扫描标的"}</p>}
      {rows.map((row) => {
        const age = signalAge(row.trigger_time, now);
        const id = signalIdentity(row);
        const isWatched = watched.has(id);
        const shown = visibleSignals.has(signalCandleKey(row));
        return <div className="signal-market-row" key={id}>
          <button type="button"
            className={`signal-market-item${selectedSymbol === row.symbol && selectedInterval === row.interval ? " selected" : ""}`}
            title={row.name} aria-label={`${row.symbol} ${row.name} ${signalPeriodLabel(row)} ${age}，查看 ${SIGNAL_INTERVAL_LABEL[row.interval] ?? row.interval} K 线`}
            onClick={() => onOpenSignal(row)}>
            <SignalContractLabel row={row} />
            <span className="signal-market-meta">
              <span className={`signal-interval-badge interval-${row.interval}`}>{signalPeriodLabel(row)}</span>
            </span>
            <time dateTime={new Date(row.trigger_time).toISOString()}>{age}</time>
          </button>
          <button type="button" className={`signal-market-watch${isWatched ? " watched" : ""}`} aria-label={isWatched ? `${row.symbol} 移出观察列表` : `${row.symbol} 加入观察列表`} aria-pressed={isWatched} title={isWatched ? "移出观察列表" : "加入观察列表"} onClick={() => toggleWatch(row)}>
            <Star size={13} aria-hidden="true" fill={isWatched ? "currentColor" : "none"} />
          </button>
          <SignalChartToggle shown={shown} label={`${row.symbol} ${row.interval} ${row.name} ${age}`}
            onClick={() => shown ? onCancelSignal(row) : onOpenSignal(row)} />
        </div>;
      })}
    </div>
    <div className="signal-market-footer"><span><span className={`status-light ${scanActive && loaded && !error ? "is-live" : ""}`} />{!onOpenArchive ? (loaded ? "主图信号" : "同步中") : scanActive && updatedAt ? `${signalAge(updatedAt, now)}更新` : scanActive ? "等待同步" : "仅主图信号"}</span><span>{loaded || rows.length ? `${rows.length} 条信号` : "—"}</span></div>
  </section>;
}
