import { useEffect, useMemo, useState } from "react";
import { Activity, Archive, Check, ChevronRight, Inbox, RefreshCw, Star } from "lucide-react";
import { fetchRecentSignals, filterRecentSignals, recentOrWatchedSignals, signalAge, signalsWithinRetentionWindow, signalIdentity, signalPeriodLabel, SIGNAL_INTERVALS, SIGNAL_INTERVAL_LABEL, SIGNAL_TYPES, type SignalRow } from "./lib/signals";
import SignalNotificationButtons, { type SignalNotificationActions } from "./SignalNotificationButtons";
import SignalContractLabel from "./SignalContractLabel";
import { useSignalClock } from "./useSignalClock";
import { useSignalConfigurations, useSignalSymbolGroups } from "./useSignalDetection";
import { getSignalDetectionConfig, selectConfiguredSignalTargets } from "./lib/signalConfig";
import { usePreference } from "./AccountProvider";
import type { MarketRow } from "./lib/binance";
import { ExternalSignals, useExternalSignals } from "./ExternalSignals";
import "./signal-market-rail.css";

const EXTERNAL_TYPE = "__external__";
const WATCH_TYPE = "__watch__";
const isWatchlist = (value: unknown): value is string[] => Array.isArray(value) && value.every((entry) => typeof entry === "string");

export default function SignalMarketRail({ notificationActions, active, selectedSymbol, selectedInterval, markets, watchlistSymbols, onOpenSignal, onOpenExternal, onOpenArchive }: {
  notificationActions: SignalNotificationActions;
  active: boolean;
  selectedSymbol: string;
  selectedInterval: string;
  markets: { all: MarketRow[]; top20: MarketRow[] };
  watchlistSymbols: readonly string[];
  onOpenSignal: (row: SignalRow) => void;
  onOpenExternal: (symbol: string) => void;
  onOpenArchive: (kind: string) => void;
}) {
  const [type, setType] = useState<string>(SIGNAL_TYPES[0].id);
  const [interval, setInterval] = useState("all");
  const [items, setItems] = useState<SignalRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [visible, setVisible] = useState(!document.hidden);
  const isExternal = type === EXTERNAL_TYPE;
  const external = useExternalSignals(active && visible && isExternal, attempt);
  const clock = useSignalClock(active && visible);
  const now = Math.max(clock, updatedAt ?? 0);
  const [configs] = useSignalConfigurations();
  const [symbolGroups] = useSignalSymbolGroups();
  const [signalWatchlist, setSignalWatchlist] = usePreference<string[]>("signalWatchlist", [], isWatchlist);
  const watched = useMemo(() => new Set(signalWatchlist), [signalWatchlist]);
  const isWatchMode = type === WATCH_TYPE;
  const config = useMemo(() => getSignalDetectionConfig(configs, type), [configs, type]);
  const scopes = useMemo(() => SIGNAL_TYPES.map((candidate) => {
    const detection = getSignalDetectionConfig(configs, candidate.id);
    return { type: candidate.id, config: detection, periods: detection.intervals, symbols: new Set(selectConfiguredSignalTargets(markets, watchlistSymbols, detection.targetGroups, symbolGroups).map((row) => row.symbol)) };
  }), [configs, markets, watchlistSymbols, symbolGroups]);
  const intervalKey = [...new Set(scopes.filter((scope) => scope.config.targetGroups.length > 0).flatMap((scope) => scope.periods))].join(",");
  const targetGroupsKey = scopes.map((scope) => `${scope.type}:${scope.config.targetGroups.join(",")}`).join("|");
  const configured = config.targetGroups.length > 0;
  const activeIntervals: readonly string[] = isWatchMode ? SIGNAL_INTERVALS : config.intervals;
  const targetSymbols = useMemo(() => new Set(selectConfiguredSignalTargets(markets, watchlistSymbols, config.targetGroups, symbolGroups).map((row) => row.symbol)), [markets, watchlistSymbols, config.targetGroups, symbolGroups]);

  useEffect(() => {
    const changed = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, []);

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

  const recent = useMemo(() => signalsWithinRetentionWindow(items, now), [items, now]);
  const watchRows = useMemo(() => recentOrWatchedSignals(items, watched, now, (row) =>
    scopes.some((scope) => scope.type === row.signal_type && scope.periods.includes(row.interval) && scope.symbols.has(row.symbol))),
    [items, watched, now, scopes]);
  const rows = useMemo(() => {
    if (isWatchMode) return filterRecentSignals(watchRows, "all", interval);
    return filterRecentSignals(recent, type, activeIntervals.includes(interval) ? interval : "all").filter((row) => targetSymbols.has(row.symbol) && activeIntervals.includes(row.interval));
  }, [recent, watchRows, type, interval, activeIntervals, targetSymbols, isWatchMode]);
  const counts = useMemo(() => new Map(scopes.map((scope) => [scope.type, recent.filter((row) => row.signal_type === scope.type && scope.periods.includes(row.interval) && scope.symbols.has(row.symbol)).length])), [recent, scopes]);
  const categories = [
    { id: WATCH_TYPE, name: "最近/观察列表", count: watchRows.length, Icon: Star },
    { id: EXTERNAL_TYPE, name: "外部信号", count: external.items?.length ?? "—", Icon: Inbox },
    ...SIGNAL_TYPES.map(({ id, name, color }) => ({ id, name, color, count: counts.get(id) ?? 0, Icon: Activity })),
  ];
  const scanActive = isWatchMode ? scopes.some((scope) => scope.config.targetGroups.length > 0) : configured;
  const toggleWatch = (row: SignalRow) => {
    const id = signalIdentity(row);
    setSignalWatchlist((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id].slice(-300));
  };

  return <section className="signal-market-rail" aria-label="最近信号">
    <div className="signal-market-heading"><h2>实时信号</h2><span className="signal-market-heading-tools">
      <SignalNotificationButtons {...notificationActions} />
      <button type="button" className="signal-market-refresh" aria-label="刷新最近信号" title="刷新最近信号" disabled={isExternal ? external.refreshing : refreshing || !scanActive} onClick={() => setAttempt((value) => value + 1)}><RefreshCw size={13} className={(isExternal ? external.refreshing : refreshing) ? "spin" : ""} /></button>
    </span></div>
    <button type="button" className="signal-archive-shortcut" onClick={() => onOpenArchive(type)}><Archive size={14} aria-hidden="true" />全市场历史<ChevronRight size={14} aria-hidden="true" /></button>
    <div className="signal-market-types" role="group" aria-label="信号类型">
      {categories.map((category) => {
        const { id, name, count, Icon } = category;
        return (
        <button key={id} type="button" className={id === WATCH_TYPE ? "signal-market-type-watch" : "signal-market-type-rule"}
          aria-pressed={type === id} onClick={() => setType(id)}>
          <Icon className="signal-market-type-icon" size={16} strokeWidth={1.8} aria-hidden="true" />
          <span className="signal-market-type-name">
            {"color" in category && <span aria-hidden="true" style={{ color: category.color }}>▲</span>}
            {name}
            {type === id && <Check className="signal-market-type-check" size={12} strokeWidth={2.2} aria-hidden="true" />}
          </span>
          <span className="signal-market-count">{id === EXTERNAL_TYPE || loaded ? count : "—"}</span>
        </button>
      ); })}
    </div>
    {isExternal ? <ExternalSignals feed={external} selected={selectedSymbol} markets={markets.all} onOpen={onOpenExternal} /> : <>
    <div className="signal-market-periods" role="group" aria-label="信号周期" style={{ gridTemplateColumns: `repeat(${activeIntervals.length + 1}, 1fr)` }}>
      {["all", ...activeIntervals].map((candidate) => <button type="button" key={candidate} className={(activeIntervals.includes(interval) ? interval : "all") === candidate ? "active" : ""} aria-pressed={(activeIntervals.includes(interval) ? interval : "all") === candidate} onClick={() => setInterval(candidate)} title={SIGNAL_INTERVAL_LABEL[candidate]}>{candidate === "all" ? "全部" : candidate === "1d" ? "1D" : candidate}</button>)}
    </div>
    {error && <div className="signal-market-error" role="alert"><span>{loaded ? "更新失败，正在显示上次信号" : error}</span><button type="button" disabled={refreshing || !scanActive} onClick={() => setAttempt((value) => value + 1)}>重试</button></div>}
    <div className="signal-market-list" aria-busy={refreshing && !loaded}>
      {!scanActive && <p className="signal-market-empty">请先在信号配置中添加扫描标的</p>}
      {scanActive && !loaded && !error && <p className="signal-market-empty" role="status"><RefreshCw size={14} className="spin" />正在同步信号…</p>}
      {scanActive && loaded && rows.length === 0 && <p className="signal-market-empty">{isWatchMode ? "最近 5 分钟暂无新信号，点击星标可添加观察" : "最近 3 天暂无信号"}</p>}
      {rows.map((row) => {
        const age = signalAge(row.trigger_time, now);
        const id = signalIdentity(row);
        const isWatched = watched.has(id);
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
        </div>;
      })}
    </div>
    <div className="signal-market-footer"><span><span className={`status-light ${scanActive && loaded && !error ? "is-live" : ""}`} />{scanActive && updatedAt ? `${signalAge(updatedAt, now)}更新` : scanActive ? "等待同步" : "等待配置"}</span><span>{loaded ? `${rows.length} 条信号` : "—"}</span></div>
    </>}
  </section>;
}
