import { useEffect, useMemo, useRef, useState } from "react";
import { FlaskConical, Play, Radio, RefreshCw, Search, X } from "lucide-react";
import { v1Path } from "./lib/runtime";
import { getPerpetualSymbols } from "./lib/binance";
import KlineChart from "./KlineChart";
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

export default function SignalPage({ onOpenSymbol }: {
  onOpenSymbol: (symbol: string, interval: string) => void;
}) {
  const [view, setView] = useState<"types" | "verify">("types");
  const [activeType, setActiveType] = useState(SIGNAL_TYPES[0].id);
  const [interval, setInterval] = useState("1h");
  const [items, setItems] = useState<SignalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<number | null>(null);
  const [scopeOpen, setScopeOpen] = useState(false);

  // 信号验证：币种搜索（下拉结果）＋验证类型＋周期（含全部）＋开始验证
  const [verifySymbols, setVerifySymbols] = useState<string[] | null>(null);
  const [query, setQuery] = useState("");
  const [verifySymbol, setVerifySymbol] = useState<string | null>(null);
  const [verifyType, setVerifyType] = useState(SIGNAL_TYPES[0].id);
  const [verifyInterval, setVerifyInterval] = useState("1h");
  const [verifyRows, setVerifyRows] = useState<SignalRow[] | null>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ symbol: string; interval: string; periodLabel: string; markers: SignalMarker[] } | null>(null);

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

  useEffect(() => {
    const controller = new AbortController();
    getPerpetualSymbols()
      .then((list) => { if (!controller.signal.aborted) setVerifySymbols(list.map((item) => item.symbol).sort()); })
      .catch(() => { if (!controller.signal.aborted) setVerifySymbols([]); });
    return () => controller.abort();
  }, []);

  const filteredSymbols = useMemo(() => {
    if (!verifySymbols) return null;
    const keyword = query.trim().toLowerCase();
    if (!keyword) return verifySymbols;
    return verifySymbols.filter((item) => item.toLowerCase().includes(keyword));
  }, [verifySymbols, query]);

  const verifyPeriodLabel = (candidate: string) => (candidate === "all" ? "全部周期" : INTERVAL_LABEL[candidate]);

  const pickVerifySymbol = (symbol: string | null) => {
    setVerifySymbol(symbol);
    if (symbol) setQuery("");
    setVerifyRows(null);
    setVerifyError(null);
  };

  const pickVerifyInterval = (candidate: string) => {
    setVerifyInterval(candidate);
    setVerifyRows(null);
    setVerifyError(null);
  };

  // 首次点击：筛查历史信号在右侧出列表；再次点击：当前界面弹出 K 线标记全部点位。
  const startVerify = () => {
    if (!verifySymbol) {
      setVerifyError("请先在左侧选择币种");
      return;
    }
    if (verifyRows === null) {
      setVerifyLoading(true);
      setVerifyError(null);
      const intervals = verifyInterval === "all" ? [...INTERVALS] : [verifyInterval];
      Promise.all(intervals.map((candidate) => fetchSignalHistory(verifySymbol, candidate)))
        .then((groups) => groups.flat().sort((a, b) => b.trigger_time - a.trigger_time))
        .then((rows) => setVerifyRows(rows.filter((row) => row.signal_type === verifyType)))
        .catch((cause: unknown) => setVerifyError(cause instanceof Error ? cause.message : "历史溯源失败"))
        .finally(() => setVerifyLoading(false));
      return;
    }
    setPreview({
      symbol: verifySymbol,
      interval: verifyInterval === "all" ? "1h" : verifyInterval,
      periodLabel: verifyPeriodLabel(verifyInterval),
      markers: verifyRows.map(rowToMarker),
    });
  };

  const activeTypeMeta = useMemo(() => SIGNAL_TYPES.find((type) => type.id === activeType) ?? SIGNAL_TYPES[0], [activeType]);

  return (
    <div className="pg-scroll signal-page">
      <div className="signal-layout">
        <aside className="signal-rail">
          <div className="signal-rail-head">
            <div><div className="eyebrow">SIGNALS</div><h2>信号类型</h2></div>
            <button type="button" className={`signal-verify-toggle ${view === "verify" ? "active" : ""}`} onClick={() => setView(view === "verify" ? "types" : "verify")} title="信号验证" aria-label="信号验证">
              <FlaskConical size={16} />
            </button>
          </div>
          {view === "types" ? (
            <>
              <div className="signal-type-list">
                {SIGNAL_TYPES.map((type) => (
                  <button key={type.id} className={`signal-type ${activeType === type.id ? "active" : ""}`} onClick={() => setActiveType(type.id)}>
                    <span className="signal-type-badge">{type.badge}</span>
                    <div><strong>{type.name}</strong></div>
                  </button>
                ))}
              </div>
              <div className="signal-rail-note"><Radio size={12} /> 信号由日本行情探测机独立计算，回发展示</div>
            </>
          ) : (
            <div className="signal-verify-config">
              <div className="signal-verify-search">
                <Search size={13} /><input type="text" placeholder="搜索币种，如 BTC" value={query} onChange={(event) => setQuery(event.target.value)} />
                {query.trim() !== "" && (
                  <div className="signal-verify-symbols">
                    {verifySymbols === null && <div className="loading-row"><RefreshCw size={14} className="spin" /> 正在加载币种…</div>}
                    {verifySymbols !== null && filteredSymbols !== null && filteredSymbols.length === 0 && <div className="signal-empty">没有匹配的币种</div>}
                    {filteredSymbols !== null && filteredSymbols.slice(0, 50).map((item) => (
                      <button key={item} className={`signal-verify-symbol ${verifySymbol === item ? "active" : ""}`} type="button" onClick={() => pickVerifySymbol(item)}>
                        <strong>{item.replace(/USDT$/, "")}</strong><small>/USDT</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {verifySymbol && (
                <button className="signal-verify-picked" type="button" onClick={() => pickVerifySymbol(null)}>
                  <strong>{verifySymbol.replace(/USDT$/, "")}<small>/USDT</small></strong><X size={13} />
                </button>
              )}
              <div className="signal-verify-period">
                <div className="signal-verify-label">验证类型</div>
                <div className="signal-filters">
                  {SIGNAL_TYPES.map((type) => (
                    <button key={type.id} className={`signal-chip ${verifyType === type.id ? "active" : ""}`} onClick={() => { setVerifyType(type.id); setVerifyRows(null); setVerifyError(null); }}>{type.name}</button>
                  ))}
                </div>
              </div>
              <div className="signal-verify-period">
                <div className="signal-verify-label">时间周期</div>
                <div className="signal-filters">
                  <button className={`signal-chip ${verifyInterval === "all" ? "active" : ""}`} onClick={() => pickVerifyInterval("all")}>全部</button>
                  {INTERVALS.map((candidate) => (
                    <button key={candidate} className={`signal-chip ${verifyInterval === candidate ? "active" : ""}`} onClick={() => pickVerifyInterval(candidate)}>{INTERVAL_LABEL[candidate]}</button>
                  ))}
                </div>
              </div>
              <button className="signal-verify-go" type="button" onClick={startVerify} disabled={verifyLoading}>
                <Play size={14} /> {verifyLoading ? "正在验证…" : "开始验证"}
              </button>
              {verifyError && <div className="signal-verify-error">{verifyError}</div>}
              <p className="signal-verify-hint">点击「开始验证」：首次点击在右侧列出过去一年匹配信号；再次点击，在当前界面弹出 K 线并用倒三角▼标记全部点位。</p>
            </div>
          )}
        </aside>
        <main className="signal-main">
          {view === "types" ? (
            <>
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
            </>
          ) : (
            <>
              <div className="signal-verify-head">
                <div><div className="eyebrow">HISTORY AUDIT</div><h3>信号验证 · 历史溯源</h3></div>
              </div>
              {!verifySymbol && <div className="signal-empty">先在左侧搜索并选择币种、类型与周期，点击「开始验证」筛查历史信号</div>}
              {verifySymbol && verifyRows === null && !verifyLoading && !verifyError && <div className="signal-empty">已选 {verifySymbol} · {verifyPeriodLabel(verifyInterval)}，点击「开始验证」筛查过去一年的匹配信号</div>}
              {verifySymbol && verifyLoading && <div className="loading-row"><RefreshCw size={14} className="spin" /> 正在筛查 {verifySymbol} {verifyPeriodLabel(verifyInterval)} 历史信号…</div>}
              {verifySymbol && !verifyLoading && verifyError && <div className="loading-row"><span role="status">{verifyError}</span></div>}
              {verifySymbol && !verifyLoading && !verifyError && verifyRows !== null && verifyRows.length === 0 && <div className="signal-empty">过去一年 {verifySymbol} 无匹配信号</div>}
              {verifySymbol && !verifyLoading && !verifyError && verifyRows !== null && verifyRows.length > 0 && (
                <>
                  <div className="signal-verify-count">共 {verifyRows.length} 个信号 · 点击「开始验证」弹出 K 线标记全部点位，或点击某条信号定位到该触发点</div>
                  <div className="signal-verify-list">
                    {verifyRows.map((row) => (
                      <button key={`${row.symbol}-${row.trigger_time}`} className="signal-row" type="button" onClick={() => setPreview({ symbol: row.symbol, interval: row.interval, periodLabel: INTERVAL_LABEL[row.interval], markers: [rowToMarker(row)] })}>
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
            </>
          )}
        </main>
      </div>
      {preview && <SignalKlineOverlay preview={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

function SignalKlineOverlay({ preview, onClose }: {
  preview: { symbol: string; interval: string; periodLabel: string; markers: SignalMarker[] };
  onClose: () => void;
}) {
  return (
    <div className="signal-kline-backdrop" role="dialog" aria-modal="true" aria-label="信号 K 线">
      <div className="signal-kline">
        <div className="signal-kline-head">
          <div>
            <div className="eyebrow">SIGNAL KLINE</div>
            <h3>{preview.symbol.replace(/USDT$/, "")}/USDT · {preview.periodLabel} · {preview.markers.length} 个信号标记</h3>
          </div>
          <button className="signal-kline-close" type="button" onClick={onClose} aria-label="关闭"><X size={16} /></button>
        </div>
        <div className="signal-kline-body">
          <KlineChart key={`${preview.symbol}-${preview.interval}`} symbol={preview.symbol} intervalOverride={preview.interval} markers={preview.markers} />
        </div>
      </div>
    </div>
  );
}
