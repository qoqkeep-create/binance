import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import KlineChart from "./KlineChart";
import { MarketData, equityMarket } from "./MarketData";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import { detectChartSignals, mergeSignalRows } from "./lib/chartSignals";
import { priceScaleFormatter } from "./lib/priceFormat";
import { SIGNAL_TYPES, signalIdentity, signalRowToMarker, type SignalRow } from "./lib/signals";

type MarketDataSource = typeof equityMarket;

interface Props {
  title: string;
  badge: string;
  badgeClassName?: string;
  source: MarketDataSource;
  symbols: string[];
  intervals: ChartInterval[];
  theme: "dark" | "light";
  onOpenSymbol: (symbol: string, interval: string) => void;
}

const DIRECTION_FILTERS = [
  { id: "all", label: "全部方向" },
  { id: "long", label: "做多" },
  { id: "short", label: "做空" },
] as const;

function formatSignalTime(ts: number) {
  const ms = ts > 1e12 ? ts : ts * 1000;
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${mm}-${dd} ${hh}:${min}`;
}

export default function MarketSignalPage({
  title,
  badge,
  badgeClassName = "",
  source,
  symbols,
  intervals,
  theme,
  onOpenSymbol,
}: Props) {
  const [rows, setRows] = useState<SignalRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [dirFilter, setDirFilter] = useState<"all" | "long" | "short">("all");
  const [intervalFilter, setIntervalFilter] = useState<string>("all");
  const [selectedKey, setSelectedKey] = useState<string>("");

  const symbolList = useMemo(() => Array.from(new Set(symbols.filter(Boolean))).slice(0, 20), [symbols]);

  const scan = useCallback(async (signal?: AbortSignal) => {
    if (!symbolList.length) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const nowSec = Math.floor(Date.now() / 1000);
    const collected: SignalRow[] = [];
    const tasks: Array<{ symbol: string; interval: ChartInterval }> = [];
    for (const sym of symbolList) {
      for (const iv of intervals) tasks.push({ symbol: sym, interval: iv });
    }
    let idx = 0;
    const concurrency = Math.min(4, tasks.length);
    async function worker() {
      while (idx < tasks.length) {
        if (signal?.aborted) return;
        const current = tasks[idx++];
        try {
          const candles = await source.getKlines(current.symbol, current.interval, 360, signal);
          if (!candles.length || signal?.aborted) continue;
          const width = intervalSeconds[current.interval];
          const cutoff = Math.floor(nowSec / width) * width - width;
          const first = candles[Math.max(0, candles.length - 160)].time;
          const found = detectChartSignals(candles, current.symbol, current.interval, first, cutoff);
          if (found.length) collected.push(...found);
        } catch {
          /* ignore single symbol/interval read failure */
        }
      }
    }
    try {
      await Promise.all(Array.from({ length: concurrency }, () => worker()));
      if (signal?.aborted) return;
      const merged = mergeSignalRows([], collected).slice(0, 200);
      setRows(merged);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : "信号扫描失败");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [symbolList, intervals, source]);

  useEffect(() => {
    const controller = new AbortController();
    void scan(controller.signal);
    const timer = window.setInterval(() => {
      void scan(controller.signal);
    }, 60_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [scan]);

  const filtered = useMemo(() => rows.filter((row) => {
    if (typeFilter !== "all" && row.signal_type !== typeFilter) return false;
    if (dirFilter !== "all" && row.direction !== dirFilter) return false;
    if (intervalFilter !== "all" && row.interval !== intervalFilter) return false;
    return true;
  }), [rows, typeFilter, dirFilter, intervalFilter]);

  const preview = useMemo(() => {
    if (!filtered.length) return null;
    return filtered.find((row) => signalIdentity(row) === selectedKey) ?? filtered[0];
  }, [filtered, selectedKey]);

  const previewMarkers = useMemo(() => (preview ? [signalRowToMarker(preview)] : []), [preview]);

  return (
    <MarketData.Provider value={source}>
      <div className="pg-scroll">
        <div className="pg-wrap" style={{ maxWidth: 1320 }}>
          <header className="pg-head">
            <h2>{title}</h2>
            <span className={`pg-scope-badge ${badgeClassName}`}>{badge}</span>
            <button type="button" className="pg-refresh" disabled={loading} onClick={() => void scan()} aria-label={`刷新${title}`}>
              <RefreshCw size={14} className={loading ? "spin" : ""} />
            </button>
          </header>

          <div className="pg-filters" style={{ flexWrap: "wrap", gap: 8 }}>
            <button type="button" className={typeFilter === "all" ? "active" : ""} onClick={() => setTypeFilter("all")}>全部规则</button>
            {SIGNAL_TYPES.map((rule) => (
              <button key={rule.id} type="button" className={typeFilter === rule.id ? "active" : ""} onClick={() => setTypeFilter(rule.id)}>
                {rule.name}
              </button>
            ))}
            <span style={{ opacity: 0.35, padding: "0 4px" }}>|</span>
            {DIRECTION_FILTERS.map((item) => (
              <button key={item.id} type="button" className={dirFilter === item.id ? "active" : ""} onClick={() => setDirFilter(item.id)}>
                {item.label}
              </button>
            ))}
            <span style={{ opacity: 0.35, padding: "0 4px" }}>|</span>
            <button type="button" className={intervalFilter === "all" ? "active" : ""} onClick={() => setIntervalFilter("all")}>全部周期</button>
            {intervals.map((iv) => (
              <button key={iv} type="button" className={intervalFilter === iv ? "active" : ""} onClick={() => setIntervalFilter(iv)}>
                {iv}
              </button>
            ))}
          </div>

          {error && <div className="pg-empty"><span>{error}</span><button type="button" onClick={() => void scan()}>重试</button></div>}

          <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 420px) minmax(0, 1fr)", gap: 14, alignItems: "start" }}>
            <section className="pg-card" style={{ padding: 10, maxHeight: "calc(100vh - 220px)", overflowY: "auto", gap: 6 }}>
              {loading && !rows.length && <div className="pg-empty"><RefreshCw size={14} className="spin" /> 正在扫描 {symbolList.length} 个标的…</div>}
              {!loading && filtered.length === 0 && <div className="pg-empty"><span>当前筛选条件下暂无已收盘信号</span></div>}
              {filtered.map((row) => {
                const key = signalIdentity(row);
                const active = preview ? signalIdentity(preview) === key : false;
                const rule = SIGNAL_TYPES.find((item) => item.id === row.signal_type);
                const isLong = row.direction === "long";
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedKey(key)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      width: "100%",
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: `1px solid ${active ? "var(--accent)" : "var(--line)"}`,
                      background: active ? "var(--panel-hover)" : "transparent",
                      color: "var(--text)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <strong style={{ fontSize: 13 }}>
                        {row.symbol.replace(/USDT$/, "")}
                        <span style={{ fontWeight: 500, fontSize: 11, color: "var(--muted)", marginLeft: 6 }}>{row.interval}</span>
                      </strong>
                      <span className={`pg-side ${isLong ? "is-long" : "is-short"}`}>{isLong ? "做多" : "做空"}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--muted)" }}>
                      <span>{rule?.name ?? row.signal_type}</span>
                      <span>{row.price > 0 ? priceScaleFormatter(row.price) : "—"}</span>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{formatSignalTime(row.trigger_open_time ?? row.trigger_time)}</div>
                  </button>
                );
              })}
            </section>

            <section className="pg-card" style={{ padding: 12, minHeight: 520, display: "flex", flexDirection: "column", gap: 10 }}>
              {preview ? (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <strong>{preview.symbol}</strong>
                      <span className="pg-scope-badge">{preview.interval}</span>
                      <span className={`pg-side ${preview.direction === "long" ? "is-long" : "is-short"}`}>
                        {preview.direction === "long" ? "做多" : "做空"}
                      </span>
                      <span style={{ fontSize: 12, color: "var(--muted)" }}>{formatSignalTime(preview.trigger_open_time ?? preview.trigger_time)}</span>
                    </div>
                    <button
                      type="button"
                      className="order-action"
                      onClick={() => onOpenSymbol(preview.symbol, preview.interval)}
                    >
                      前往行情下单 <ArrowUpRight size={14} />
                    </button>
                  </div>
                  <div style={{ height: 480, position: "relative" }}>
                    <KlineChart
                      key={`${preview.symbol}-${preview.interval}`}
                      symbol={preview.symbol}
                      signalInterval={preview.interval as ChartInterval}
                      theme={theme}
                      showTradeLevels={false}
                      tradeContextVisible={false}
                      markers={previewMarkers}
                      focusTime={previewMarkers[0]?.time}
                    />
                  </div>
                </>
              ) : (
                <div className="pg-empty" style={{ flex: 1 }}><span>选择左侧信号预览 K 线结构</span></div>
              )}
            </section>
          </div>
        </div>
      </div>
    </MarketData.Provider>
  );
}
