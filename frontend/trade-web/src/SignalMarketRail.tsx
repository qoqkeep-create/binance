import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Radio, RefreshCw } from "lucide-react";
import { fetchRecentSignals, filterRecentSignals, SIGNAL_INTERVALS, SIGNAL_INTERVAL_LABEL, SIGNAL_TYPES, type SignalRow } from "./lib/signals";
import { priceScaleFormatter } from "./lib/priceFormat";
import "./signal-market-rail.css";

const clock = new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });

export default function SignalMarketRail({ active, selectedSymbol, selectedInterval, onOpenSymbol }: {
  active: boolean;
  selectedSymbol: string;
  selectedInterval: string;
  onOpenSymbol: (symbol: string, interval: string) => void;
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

  useEffect(() => {
    const changed = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, []);

  useEffect(() => {
    if (!active || !visible) return;
    const controller = new AbortController();
    let timer: number | undefined;
    const refresh = async () => {
      setRefreshing(true);
      try {
        const rows = await fetchRecentSignals(controller.signal);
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
  }, [active, visible, attempt]);

  const rows = useMemo(() => filterRecentSignals(items, type, interval), [items, type, interval]);
  const counts = useMemo(() => new Map(SIGNAL_TYPES.map((candidate) => [candidate.id, filterRecentSignals(items, candidate.id, "all").length])), [items]);

  return <section className="signal-market-rail" aria-label="最近信号">
    <div className="signal-market-heading"><span>信号类型</span><button type="button" className="signal-market-refresh" aria-label="刷新最近信号" title="刷新最近信号" disabled={refreshing} onClick={() => setAttempt((value) => value + 1)}><RefreshCw size={13} className={refreshing ? "spin" : ""} /></button></div>
    <div className="signal-market-types" role="group" aria-label="信号类型">
      {SIGNAL_TYPES.map((candidate) => <button type="button" key={candidate.id} className={type === candidate.id ? "active" : ""} aria-pressed={type === candidate.id} onClick={() => setType(candidate.id)}>
        <span className="signal-market-type-icon"><Radio size={14} aria-hidden="true" /></span><strong>{candidate.name}</strong><span className="signal-market-count" aria-label={`${candidate.name}最新信号数量`}>{loaded ? counts.get(candidate.id) : "—"}</span>
      </button>)}
    </div>
    <div className="signal-market-periods" role="group" aria-label="信号周期">
      {["all", ...SIGNAL_INTERVALS].map((candidate) => <button type="button" key={candidate} className={interval === candidate ? "active" : ""} aria-pressed={interval === candidate} onClick={() => setInterval(candidate)} title={SIGNAL_INTERVAL_LABEL[candidate]}>{candidate === "all" ? "全部" : candidate === "1d" ? "1D" : candidate}</button>)}
    </div>
    <div className="signal-market-list-label"><span>最近信号</span><span>最新在前</span></div>
    {error && <div className="signal-market-error" role="alert"><span>{loaded ? "更新失败，正在显示上次信号" : error}</span><button type="button" disabled={refreshing} onClick={() => setAttempt((value) => value + 1)}>重试</button></div>}
    <div className="signal-market-list" aria-busy={refreshing && !loaded}>
      {!loaded && !error && <p className="signal-market-empty" role="status"><RefreshCw size={14} className="spin" />正在同步信号…</p>}
      {loaded && rows.length === 0 && <p className="signal-market-empty">当前周期暂无信号<br />新信号出现后自动展示</p>}
      {rows.map((row) => <button type="button" key={`${row.symbol}-${row.interval}-${row.signal_type}-${row.trigger_time}-${row.level}-${row.direction}`} className={`signal-market-item${selectedSymbol === row.symbol && selectedInterval === row.interval ? " selected" : ""}`} aria-label={`${row.symbol} ${SIGNAL_INTERVAL_LABEL[row.interval] ?? row.interval} ${row.name}，查看 K 线`} onClick={() => onOpenSymbol(row.symbol, row.interval)}>
        <span className="signal-market-item-top"><strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong><span className="signal-market-interval">{row.interval === "1d" ? "1D" : row.interval}</span><ArrowUpRight size={13} className="signal-market-open" aria-hidden="true" /></span>
        <span className="signal-market-description"><span className={`signal-market-direction ${row.direction}`}>{row.direction === "long" ? "多" : "空"}</span><span>{row.name} · EMA{row.level}</span></span>
        <span className="signal-market-item-bottom"><time dateTime={new Date(row.trigger_time).toISOString()}>{clock.format(row.trigger_time)}</time><span>{priceScaleFormatter(row.price)}</span></span>
      </button>)}
    </div>
    <div className="signal-market-footer"><span><span className={`status-light ${loaded && !error ? "is-live" : ""}`} />{updatedAt ? `${new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }).format(updatedAt)} 更新` : "等待同步"}</span><span>{loaded ? `${rows.length} 条信号` : "—"}</span></div>
  </section>;
}
