import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Radio, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import { v1Path } from "./lib/runtime";
import { getPerpetualSymbols } from "./lib/binance";
import type { SignalMarker } from "./lib/signalMarkerView";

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
interface HistoryPayload { symbol: string; interval: string; window_days: number; items: SignalRow[] }
interface Envelope<T> { code: number; message?: string; data: T }

const SIGNAL_TYPES = [
  { id: "ema-pullback", name: "EMA 多头回踩", badge: "多" as const },
];
const SIGNAL_DESC = "EMA21/55/144 多头排列满 30 根后，下影线回踩 EMA55 或 EMA144；信号由日本行情探测机独立计算，回发展示";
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
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatPrice(price: number): string {
  return price >= 1000 ? price.toLocaleString("en-US", { maximumFractionDigits: 2 })
    : price >= 1 ? price.toFixed(2) : price.toFixed(5);
}

function rowToMarker(row: SignalRow): SignalMarker {
  return { time: Math.floor(row.trigger_time / 1000), price: row.price, direction: row.direction, level: row.level };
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

async function fetchSignalHistory(symbol: string, interval: string, signal?: AbortSignal): Promise<SignalRow[]> {
  const response = await fetch(`${v1Path("/signal/history")}?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(interval)}`, { signal, headers: { accept: "application/json" } });
  let payload: Envelope<HistoryPayload> | undefined;
  try { payload = await response.json(); } catch { /* fall through */ }
  if (!response.ok || !payload || payload.code !== 200) {
    throw new Error(payload?.message ?? `信号服务 ${response.status}`);
  }
  return payload.data.items;
}

export default function SignalPage({ onOpenSymbol, onOpenSignal }: {
  onOpenSymbol: (symbol: string, interval: string) => void;
  onOpenSignal: (symbol: string, interval: string, markers: SignalMarker[]) => void;
}) {
  const [activeType, setActiveType] = useState(SIGNAL_TYPES[0].id);
  const [interval, setInterval] = useState("1h");
  const [items, setItems] = useState<SignalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);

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
                <div><strong>{type.name}</strong></div>
              </button>
            ))}
          </div>
          <div className="signal-rail-note"><Radio size={12} /> 信号由日本行情探测机独立计算，回发展示</div>
        </aside>
        <main className="signal-main">
          <div className="signal-toolbar">
            <div className="signal-toolbar-left">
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
                <div className="signal-refresh-row">
                  <button className="signal-refresh" type="button" onClick={() => load()} title="立即刷新">
                    <RefreshCw size={14} className={loading ? "spin" : ""} /> 刷新
                  </button>
                  {refreshedAt !== null && <span className="signal-updated">{relativeTime(refreshedAt)}更新</span>}
                </div>
                <button className="signal-verify-btn" type="button" onClick={() => setVerifyOpen(true)}>
                  <ShieldCheck size={14} /> 信号验证
                </button>
              </div>
            </div>
            <div className="signal-desc">
              <strong>{activeTypeMeta.name}</strong>
              <span>{SIGNAL_DESC}</span>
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
              <span className="signal-price">{formatPrice(row.price)}</span>
            </button>
          ))}
        </main>
      </div>
      {verifyOpen && <SignalVerifyModal
        defaultInterval={interval}
        onClose={() => setVerifyOpen(false)}
        onOpenSignal={onOpenSignal}
      />}
    </div>
  );
}

function SignalVerifyModal({ defaultInterval, onClose, onOpenSignal }: {
  defaultInterval: string;
  onClose: () => void;
  onOpenSignal: (symbol: string, interval: string, markers: SignalMarker[]) => void;
}) {
  const [symbols, setSymbols] = useState<string[] | null>(null);
  const [query, setQuery] = useState("");
  const [interval, setInterval] = useState(defaultInterval);
  const [symbol, setSymbol] = useState<string | null>(null);
  const [rows, setRows] = useState<SignalRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    getPerpetualSymbols()
      .then((list) => { if (!controller.signal.aborted) setSymbols(list.map((item) => item.symbol).sort()); })
      .catch(() => { if (!controller.signal.aborted) setSymbols([]); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!symbol) return;
    const id = requestId + 1;
    setRequestId(id);
    setLoading(true);
    setError(null);
    setRows(null);
    const controller = new AbortController();
    fetchSignalHistory(symbol, interval, controller.signal)
      .then((found) => {
        if (controller.signal.aborted || id !== requestId) return;
        setRows(found);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || id !== requestId) return;
        setError(cause instanceof Error ? cause.message : "历史溯源失败");
        setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, interval]);

  const filtered = useMemo(() => {
    if (!symbols) return null;
    const keyword = query.trim().toLowerCase();
    if (!keyword) return symbols;
    return symbols.filter((item) => item.toLowerCase().includes(keyword));
  }, [symbols, query]);

  const openSignal = (row: SignalRow) => {
    onOpenSignal(row.symbol, row.interval, [rowToMarker(row)]);
    onClose();
  };

  return (
    <div className="signal-modal-backdrop" role="dialog" aria-modal="true" aria-label="信号验证">
      <div className="signal-modal" ref={containerRef}>
        <div className="signal-modal-head">
          <div><div className="eyebrow">HISTORY AUDIT</div><h3>信号验证 · 历史溯源</h3></div>
          <button className="signal-modal-close" type="button" onClick={onClose} aria-label="关闭"><X size={16} /></button>
        </div>
        <p className="signal-modal-note">选择币种与周期，筛查该币种过去一年所有匹配信号，点击结果在 K 线查看触发位置。</p>
        <div className="signal-modal-body">
          <div className="signal-verify-left">
            <div className="signal-verify-search">
              <Search size={13} /><input type="text" placeholder="搜索币种，如 BTC" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
            </div>
            <div className="signal-verify-symbols">
              {filtered === null && <div className="loading-row"><RefreshCw size={14} className="spin" /> 正在加载币种…</div>}
              {filtered !== null && filtered.length === 0 && <div className="signal-empty">没有匹配的币种</div>}
              {filtered !== null && filtered.map((item) => (
                <button key={item} className={`signal-verify-symbol ${symbol === item ? "active" : ""}`} type="button" onClick={() => setSymbol(item)}>
                  <strong>{item.replace(/USDT$/, "")}</strong><small>/USDT</small>
                </button>
              ))}
            </div>
          </div>
          <div className="signal-verify-right">
            <div className="signal-filters">
              {INTERVALS.map((candidate) => (
                <button key={candidate} className={`signal-chip ${interval === candidate ? "active" : ""}`} onClick={() => setInterval(candidate)}>{INTERVAL_LABEL[candidate]}</button>
              ))}
            </div>
            {!symbol && <div className="signal-empty">先在左侧选择币种</div>}
            {symbol && loading && <div className="loading-row"><RefreshCw size={14} className="spin" /> 正在筛查 {symbol} {INTERVAL_LABEL[interval]} 历史信号…</div>}
            {symbol && !loading && error && <div className="loading-row"><span role="status">{error}</span></div>}
            {symbol && !loading && !error && rows !== null && rows.length === 0 && <div className="signal-empty">过去一年 {symbol} 无匹配信号</div>}
            {symbol && !loading && !error && rows !== null && rows.length > 0 && (
              <>
                <div className="signal-verify-count">共 {rows.length} 个信号</div>
                <div className="signal-verify-list">
                  {rows.map((row) => (
                    <button key={`${row.symbol}-${row.trigger_time}`} className="signal-row" type="button" onClick={() => openSignal(row)}>
                      <span className="signal-name">
                        <span className={`signal-badge ${row.direction === "long" ? "long" : "short"}`}>{row.direction === "long" ? "多" : "空"}</span>
                        <div><strong>{row.name}</strong><small>回踩 EMA{row.level}</small></div>
                      </span>
                      <span className="signal-time"><strong>{formatClock(row.trigger_time)}</strong><small>{relativeTime(row.trigger_time)}</small></span>
                      <span className="signal-price">{formatPrice(row.price)}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
