import { useEffect, useMemo, useState } from "react";
import { Bell, BellOff, Radio, RefreshCw, Star } from "lucide-react";
import { fetchRecentSignals, filterRecentSignals, premiumSignalIdentities, signalAge, signalsWithinRetentionWindow, signalIdentity, SIGNAL_INTERVAL_LABEL, SIGNAL_TYPES, type SignalRow } from "./lib/signals";
import { NOTIFY_PREF_EVENT, readNotifyEnabled, writeNotifyEnabled } from "./lib/signalNotifications";
import { useSignalClock } from "./useSignalClock";
import { useSignalConfigurations } from "./useSignalDetection";
import { getSignalDetectionConfig, selectConfiguredSignalTargets } from "./lib/signalConfig";
import { usePreference } from "./AccountProvider";
import type { MarketRow } from "./lib/binance";
import "./signal-market-rail.css";

const WATCH_TYPE = "__watch__";
const WATCH_INTERVALS = ["15m", "1h", "4h", "1d"];
const isWatchlist = (value: unknown): value is string[] => Array.isArray(value) && value.every((entry) => typeof entry === "string");

export default function SignalMarketRail({ active, selectedSymbol, selectedInterval, markets, watchlistSymbols, onOpenSignal }: {
  active: boolean;
  selectedSymbol: string;
  selectedInterval: string;
  markets: { all: MarketRow[]; top20: MarketRow[] };
  watchlistSymbols: readonly string[];
  onOpenSignal: (row: SignalRow) => void;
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
  const [notifyEnabled, setNotifyEnabled] = useState(readNotifyEnabled);
  const [notifyPermission, setNotifyPermission] = useState<NotificationPermission>(typeof Notification === "undefined" ? "denied" : Notification.permission);
  useEffect(() => {
    const sync = () => {
      setNotifyEnabled(readNotifyEnabled());
      setNotifyPermission(typeof Notification === "undefined" ? "denied" : Notification.permission);
    };
    window.addEventListener(NOTIFY_PREF_EVENT, sync);
    return () => window.removeEventListener(NOTIFY_PREF_EVENT, sync);
  }, []);
  const toggleNotify = async () => {
    if (notifyEnabled) { writeNotifyEnabled(false); return; }
    if (typeof Notification === "undefined") return;
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    setNotifyPermission(permission);
    if (permission === "granted") writeNotifyEnabled(true);
  };
  const notifyLabel = notifyEnabled ? "关闭新信号浏览器通知" : notifyPermission === "denied" ? "浏览器通知被拒绝，请在 Chrome 网站设置中允许" : "开启新信号浏览器通知";
  const clock = useSignalClock(active && visible);
  const now = Math.max(clock, updatedAt ?? 0);
  const [configs] = useSignalConfigurations();
  const [signalWatchlist, setSignalWatchlist] = usePreference<string[]>("signalWatchlist", [], isWatchlist);
  const watched = useMemo(() => new Set(signalWatchlist), [signalWatchlist]);
  const isWatchMode = type === WATCH_TYPE;
  const config = useMemo(() => getSignalDetectionConfig(configs, type), [configs, type]);
  const scopes = useMemo(() => SIGNAL_TYPES.map((candidate) => {
    const detection = getSignalDetectionConfig(configs, candidate.id);
    return { type: candidate.id, config: detection, symbols: new Set(selectConfiguredSignalTargets(markets, watchlistSymbols, detection.targetGroups).map((row) => row.symbol)) };
  }), [configs, markets, watchlistSymbols]);
  const intervalKey = [...new Set(scopes.filter((scope) => scope.config.targetGroups.length > 0).flatMap((scope) => scope.config.intervals))].join(",");
  const targetGroupsKey = scopes.map((scope) => `${scope.type}:${scope.config.targetGroups.join(",")}`).join("|");
  const configured = config.targetGroups.length > 0;
  const activeIntervals = isWatchMode ? WATCH_INTERVALS : config.intervals;
  const targetSymbols = useMemo(() => new Set(selectConfiguredSignalTargets(markets, watchlistSymbols, config.targetGroups).map((row) => row.symbol)), [markets, watchlistSymbols, config.targetGroups]);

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
        const rows = await fetchRecentSignals(controller.signal, intervalKey.split(","));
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
  const rows = useMemo(() => {
    if (isWatchMode) return recent.filter((row) => watched.has(signalIdentity(row)) && (interval === "all" || row.interval === interval));
    return filterRecentSignals(recent, type, config.intervals.includes(interval) ? interval : "all").filter((row) => targetSymbols.has(row.symbol) && config.intervals.includes(row.interval));
  }, [recent, type, interval, config.intervals, targetSymbols, isWatchMode, watched]);
  const counts = useMemo(() => new Map(scopes.map((scope) => [scope.type, recent.filter((row) => row.signal_type === scope.type && scope.config.intervals.includes(row.interval) && scope.symbols.has(row.symbol)).length])), [recent, scopes]);
  const watchCount = useMemo(() => recent.filter((row) => watched.has(signalIdentity(row))).length, [recent, watched]);
  const scanActive = isWatchMode ? scopes.some((scope) => scope.config.targetGroups.length > 0) : configured;
  const toggleWatch = (row: SignalRow) => {
    const id = signalIdentity(row);
    setSignalWatchlist((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id].slice(-300));
  };

  // 带「良」或「优」评级的信号（无论类型）自动收录进观察列表；当前评级由 MACD 反转规则产出。
  useEffect(() => {
    if (!loaded) return;
    setSignalWatchlist((current) => {
      const have = new Set(current);
      const adds = premiumSignalIdentities(items).filter((id) => !have.has(id));
      return adds.length ? [...current, ...adds].slice(-300) : current;
    });
  }, [loaded, items, setSignalWatchlist]);

  return <section className="signal-market-rail" aria-label="最近信号">
    <div className="signal-market-heading"><span>信号类型</span><span className="signal-market-heading-tools">
      <button type="button" className={`signal-market-notify${notifyEnabled ? " on" : ""}`} aria-pressed={notifyEnabled} aria-label={notifyLabel} title={notifyLabel} disabled={notifyPermission === "denied" && !notifyEnabled} onClick={() => void toggleNotify()}>
        {notifyEnabled ? <Bell size={13} aria-hidden="true" /> : <BellOff size={13} aria-hidden="true" />}
      </button>
      <button type="button" className="signal-market-refresh" aria-label="刷新最近信号" title="刷新最近信号" disabled={refreshing || !scanActive} onClick={() => setAttempt((value) => value + 1)}><RefreshCw size={13} className={refreshing ? "spin" : ""} /></button>
    </span></div>
    <div className="signal-market-types" role="group" aria-label="信号类型">
      <button type="button" className={`signal-market-type-watch${isWatchMode ? " active" : ""}`} aria-pressed={isWatchMode} onClick={() => setType(WATCH_TYPE)}>
        <span className="signal-market-type-icon signal-market-watch-icon"><Star size={14} aria-hidden="true" /></span><strong>观察列表</strong><span className="signal-market-count" aria-label="观察列表信号数量">{loaded ? watchCount : "—"}</span>
      </button>
      {SIGNAL_TYPES.map((candidate) => <button type="button" key={candidate.id} className={type === candidate.id ? "active" : ""} aria-pressed={type === candidate.id} onClick={() => setType(candidate.id)}>
        <span className="signal-market-type-icon"><Radio size={14} aria-hidden="true" /></span><strong>{candidate.name}</strong><span className="signal-market-count" aria-label={`${candidate.name}最新信号数量`}>{loaded ? counts.get(candidate.id) : "—"}</span>
      </button>)}
    </div>
    <div className="signal-market-periods" role="group" aria-label="信号周期" style={{ gridTemplateColumns: `repeat(${activeIntervals.length + 1}, 1fr)` }}>
      {["all", ...activeIntervals].map((candidate) => <button type="button" key={candidate} className={(activeIntervals.includes(interval) ? interval : "all") === candidate ? "active" : ""} aria-pressed={(activeIntervals.includes(interval) ? interval : "all") === candidate} onClick={() => setInterval(candidate)} title={SIGNAL_INTERVAL_LABEL[candidate]}>{candidate === "all" ? "全部" : candidate === "1d" ? "1D" : candidate}</button>)}
    </div>
    {error && <div className="signal-market-error" role="alert"><span>{loaded ? "更新失败，正在显示上次信号" : error}</span><button type="button" disabled={refreshing || !scanActive} onClick={() => setAttempt((value) => value + 1)}>重试</button></div>}
    <div className="signal-market-list" aria-busy={refreshing && !loaded}>
      {!scanActive && <p className="signal-market-empty">请先在信号配置中添加扫描标的</p>}
      {scanActive && !loaded && !error && <p className="signal-market-empty" role="status"><RefreshCw size={14} className="spin" />正在同步信号…</p>}
      {scanActive && loaded && rows.length === 0 && <p className="signal-market-empty">{isWatchMode ? "暂无观察信号，点击条目右侧星标加入观察" : "最近 3 天暂无信号"}</p>}
      {rows.map((row) => {
        const age = signalAge(row.trigger_time, now);
        const id = signalIdentity(row);
        const isWatched = watched.has(id);
        return <div className="signal-market-row" key={id}>
          <button type="button"
            className={`signal-market-item${selectedSymbol === row.symbol && selectedInterval === row.interval ? " selected" : ""}`}
            aria-label={`${row.symbol} ${age}，查看 ${SIGNAL_INTERVAL_LABEL[row.interval] ?? row.interval} K 线`}
            onClick={() => onOpenSignal(row)}>
            <strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong>
            <span className="signal-market-meta">
              {row.grade_labels?.map((label) => <span key={label} className={`signal-grade signal-grade-${label === "良" ? "good" : "excellent"}`}>{label}</span>)}
              <span className={`signal-interval-badge interval-${row.interval}`}>{row.interval === "1d" ? "1D" : row.interval}</span>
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
  </section>;
}
