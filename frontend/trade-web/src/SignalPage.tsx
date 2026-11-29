import { useEffect, useMemo, useState } from "react";
import { Radio, RefreshCw } from "lucide-react";
import { v1Path } from "./lib/runtime";

export interface SignalRow {
  symbol: string;
  interval: string;
  direction: "long" | "short";
  signal_type: string;
  name: string;
  level: number;
  price: number;
  trigger_time: number;
  score: number;
}
interface SignalPayload { interval: string; items: SignalRow[] }
interface Envelope<T> { code: number; message?: string; data: T }

const SIGNAL_TYPES = [
  { id: "ema-pullback", name: "EMA 多头回踩", description: "EMA21/55/144 多头排列满 30 根后，下影线回踩 EMA55 或 EMA144", badge: "多" as const },
];
const INTERVALS = ["15m", "1h", "4h", "1d"] as const;
const INTERVAL_LABEL: Record<string, string> = { "15m": "15 分钟", "1h": "1 小时", "4h": "4 小时", "1d": "1 日" };

function relativeTime(epochMs: number): string {
  const seconds = Math.max(1, Math.round((Date.now() - epochMs) / 1000));
  if (seconds < 60) return `${seconds} 秒前`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return `${Math.round(hours / 24)} 天前`;
}

function formatClock(epochMs: number): string {
  const date = new Date(epochMs);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function fetchSignalList(interval: string, signal?: AbortSignal): Promise<SignalRow[]> {
  const response = await fetch(`${v1Path("/signal/list")}?interval=${encodeURIComponent(interval)}`, { signal, headers: { accept: "application/json" } });
  let payload: Envelope<SignalPayload> | undefined;
  try { payload = await response.json(); } catch { /* fall through */ }
  if (!response.ok || !payload || payload.code !== 200) {
    throw new Error(payload?.message ?? `信号服务 ${response.status}`);
  }
  return payload.data.items;
}

export default function SignalPage({ onOpenSymbol }: { onOpenSymbol: (symbol: string, interval: string) => void }) {
  const [activeType, setActiveType] = useState(SIGNAL_TYPES[0].id);
  const [interval, setInterval] = useState("1h");
  const [items, setItems] = useState<SignalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    fetchSignalList(interval, signal)
      .then((rows) => { setItems(rows); setRefreshedAt(Date.now()); })
      .catch((cause: unknown) => {
        if (signal?.aborted) return;
        setError(cause instanceof Error ? cause.message : "信号服务不可用");
        setItems([]);
      })
      .finally(() => { if (!signal?.aborted) setLoading(false); });
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    const timer = window.setInterval(() => {
      fetchSignalList(interval)
        .then((rows) => { setItems(rows); setRefreshedAt(Date.now()); })
        .catch(() => { /* 轮询失败保持上次列表 */ });
    }, 30_000);
    return () => { controller.abort(); window.clearInterval(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interval]);

  const activeTypeMeta = useMemo(() => SIGNAL_TYPES.find((type) => type.id === activeType) ?? SIGNAL_TYPES[0], [activeType]);

  return (
    <div className="pg-scroll signal-page">
      <div className="signal-layout">
        <aside className="signal-rail">
          <div className="rail-heading"><div><div className="eyebrow">SIGNALS</div><h2>信号类型</h2></div></div>
          <div className="signal-type-list">
            {SIGNAL_TYPES.map((type) => (
              <button key={type.id} className={`signal-type ${activeType === type.id ? "active" : ""}`} onClick={() => setActiveType(type.id)}>
                <span className="signal-type-badge">{type.badge}</span>
                <div><strong>{type.name}</strong><small>{type.description}</small></div>
              </button>
            ))}
          </div>
          <div className="signal-rail-note"><Radio size={12} /> 信号由日本行情探测机独立计算，回发展示</div>
        </aside>
        <main className="signal-main">
          <div className="signal-toolbar">
            <div className="signal-filters">
              {INTERVALS.map((candidate) => (
                <button key={candidate} className={`signal-chip ${interval === candidate ? "active" : ""}`} onClick={() => setInterval(candidate)}>{INTERVAL_LABEL[candidate]}</button>
              ))}
            </div>
            <div className="signal-toolbar-actions">
              <div className="scope-select">
                <button className="signal-chip scope-chip" onClick={() => setScopeOpen((open) => !open)} aria-expanded={scopeOpen}>
                  扫描范围：全市场
                </button>
                {scopeOpen && (
                  <div className="scope-popover">
                    <div className="scope-popover-head"><strong>扫描范围</strong><span className="signal-chip">全市场</span></div>
                    <p>当前扫描全部 USDT 合约；自定义范围配置即将上线。</p>
                  </div>
                )}
              </div>
              <button className="signal-refresh" type="button" onClick={() => load()} title="立即刷新">
                <RefreshCw size={14} className={loading ? "spin" : ""} /> 刷新
              </button>
              {refreshedAt !== null && <span className="signal-updated">{relativeTime(refreshedAt)}更新</span>}
            </div>
          </div>
          <div className="signal-table-head"><span>币种</span><span>信号</span><span>触发时间</span><span>触发价</span></div>
          {loading && <div className="loading-row" role="status"><RefreshCw size={14} className="spin" /> 正在同步信号…</div>}
          {!loading && error && (
            <div className="loading-row"><span role="status">{error}</span><button className="market-retry" type="button" onClick={() => load()}>重试</button></div>
          )}
          {!loading && !error && items.length === 0 && <div className="signal-empty">当前周期暂无触发信号，新信号出现后自动展示</div>}
          {!loading && !error && items.map((row) => (
            <button key={`${row.symbol}-${row.trigger_time}`} className="signal-row" onClick={() => onOpenSymbol(row.symbol, row.interval)}>
              <span className="signal-symbol"><strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong></span>
              <span className="signal-name">
                <span className={`signal-badge ${row.direction === "long" ? "long" : "short"}`}>{row.direction === "long" ? "多" : "空"}</span>
                <div><strong>{row.name}</strong><small>回踩 EMA{row.level}</small></div>
              </span>
              <span className="signal-time"><strong>{relativeTime(row.trigger_time)}</strong><small>{formatClock(row.trigger_time)} {INTERVAL_LABEL[row.interval]}</small></span>
              <span className="signal-price">{row.price >= 1000 ? row.price.toLocaleString("en-US", { maximumFractionDigits: 2 }) : row.price >= 1 ? row.price.toFixed(2) : row.price.toFixed(5)}</span>
            </button>
          ))}
        </main>
      </div>
    </div>
  );
}
