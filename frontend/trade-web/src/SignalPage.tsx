import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Activity, Check, ChevronDown, FlaskConical, Play, Radio, RefreshCw, Search, X } from "lucide-react";
import { v1Path } from "./lib/runtime";
import { getPerpetualSymbols } from "./lib/binance";
import KlineChart from "./KlineChart";
import type { SignalMarker } from "./lib/signalMarkerView";
import { SIGNAL_TYPES, SIGNAL_INTERVALS as INTERVALS, SIGNAL_INTERVAL_LABEL as INTERVAL_LABEL, signalAge, signalRowToMarker as rowToMarker, validateSignalRows, type SignalRow } from "./lib/signals";
import { useSignalClock } from "./useSignalClock";
import { getSignalDetectionConfig } from "./lib/signalConfig";
import { useSignalConfigurations } from "./useSignalDetection";
import SignalConfiguration from "./SignalConfiguration";
import "./market-watchlist.css";
import "./signal-market-rail.css";
export type { SignalRow } from "./lib/signals";
interface HistoryPayload { symbol: string; interval: string; window_days: number; items: SignalRow[] }
interface Envelope<T> { code: number; message?: string; data: T }
interface VerifyPreview { symbol: string; interval: string; periodLabel: string; markers: SignalMarker[]; focusTime?: number }

async function fetchSignalHistory(symbol: string, interval: string, signal?: AbortSignal): Promise<SignalRow[]> {
  const response = await fetch(`${v1Path("/signal/history")}?symbol=${encodeURIComponent(symbol)}&interval=${encodeURIComponent(interval)}`, { signal, headers: { accept: "application/json" } });
  let payload: Envelope<HistoryPayload> | undefined;
  try { payload = await response.json(); } catch { /* fall through */ }
  if (!response.ok || !payload || payload.code !== 200) {
    throw new Error(payload?.message ?? `信号服务 ${response.status}`);
  }
  return validateSignalRows(payload.data.items, interval);
}

export default function SignalPage({ onOpenSymbol }: {
  onOpenSymbol: (symbol: string, interval: string) => void;
}) {
  const [view, setView] = useState<"types" | "verify">("types");
  const [activeType, setActiveType] = useState(SIGNAL_TYPES[0].id);
  const [configs] = useSignalConfigurations();
  const now = useSignalClock();

  // 信号验证：信号类型（自定义下拉）＋币种搜索（复用行情公共搜索弹窗）＋周期＋开始验证
  const [verifySymbols, setVerifySymbols] = useState<string[] | null>(null);
  const [symbolDialogOpen, setSymbolDialogOpen] = useState(false);
  const [verifySymbol, setVerifySymbol] = useState<string | null>(null);
  const [verifyType, setVerifyType] = useState(SIGNAL_TYPES[0].id);
  const [verifyInterval, setVerifyInterval] = useState("1h");
  const [verifyRows, setVerifyRows] = useState<SignalRow[] | null>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [preview, setPreview] = useState<VerifyPreview | null>(null);
  const verifyRequest = useRef<AbortController | null>(null);
  useEffect(() => () => verifyRequest.current?.abort(), []);

  const resetVerifyResult = () => {
    verifyRequest.current?.abort();
    verifyRequest.current = null;
    setVerifyRows(null);
    setVerifyError(null);
    setVerifyLoading(false);
    setPreview(null);
  };

  useEffect(() => {
    const controller = new AbortController();
    getPerpetualSymbols()
      .then((list) => { if (!controller.signal.aborted) setVerifySymbols(list.map((item) => item.symbol).sort()); })
      .catch(() => { if (!controller.signal.aborted) setVerifySymbols([]); });
    return () => controller.abort();
  }, []);

  const verifyPeriodLabel = (candidate: string) => (candidate === "all" ? "全部周期" : INTERVAL_LABEL[candidate]);

  const pickVerifySymbol = (symbol: string | null) => {
    setVerifySymbol(symbol);
    setSymbolDialogOpen(false);
    resetVerifyResult();
  };

  const pickVerifyInterval = (candidate: string) => {
    setVerifyInterval(candidate);
    resetVerifyResult();
  };

  const buildPreview = (symbol: string, rows: SignalRow[]): VerifyPreview | null => {
    if (!rows.length) return null;
    const previewInterval = verifyInterval === "all" ? (rows[0]?.interval ?? "1h") : verifyInterval;
    const markers = rows.filter((row) => row.interval === previewInterval).map(rowToMarker);
    return {
      symbol,
      interval: previewInterval,
      periodLabel: verifyPeriodLabel(previewInterval),
      markers,
      focusTime: markers[0]?.time,
    };
  };

  // 筛查历史信号：结果列表出现在左栏，K 线直接展示在右侧大区域；再次点击重置为当前周期全部点位。
  const startVerify = () => {
    if (!verifySymbol) {
      setVerifyError("请先在左侧选择币种");
      return;
    }
    if (verifyRows === null) {
      verifyRequest.current?.abort();
      const request = new AbortController();
      verifyRequest.current = request;
      setVerifyLoading(true);
      setVerifyError(null);
      setPreview(null);
      const intervals = verifyInterval === "all" ? [...INTERVALS] : [verifyInterval];
      Promise.all(intervals.map((candidate) => fetchSignalHistory(verifySymbol, candidate, request.signal)))
        .then((groups) => groups.flat().sort((a, b) => b.trigger_time - a.trigger_time))
        .then((rows) => {
          if (verifyRequest.current !== request || request.signal.aborted) return;
          const matched = rows.filter((row) => row.signal_type === verifyType);
          setVerifyRows(matched);
          setPreview(buildPreview(verifySymbol, matched));
        })
        .catch((cause: unknown) => { if (verifyRequest.current === request && !request.signal.aborted) setVerifyError(cause instanceof Error ? cause.message : "历史溯源失败"); })
        .finally(() => { if (verifyRequest.current === request) setVerifyLoading(false); });
      return;
    }
    setPreview(buildPreview(verifySymbol, verifyRows));
  };

  const previewRowKey = preview ? `${preview.symbol}-${preview.interval}-${preview.focusTime ?? ""}` : "";

  return (
    <div className="pg-scroll signal-page">
      <div className="signal-layout">
        <aside className="signal-rail">
          <div className="signal-rail-head">
            <h2>{view === "verify" ? "信号验证" : "信号类型"}</h2>
            <button type="button" className={`signal-verify-toggle ${view === "verify" ? "active" : ""}`} onClick={() => setView(view === "verify" ? "types" : "verify")} title={view === "verify" ? "返回信号配置" : "信号验证"} aria-label={view === "verify" ? "返回信号配置" : "信号验证"} aria-pressed={view === "verify"}>
              <FlaskConical size={16} aria-hidden="true" />
            </button>
          </div>
          {view === "types" ? (
            <>
              <div className="signal-type-list" role="group" aria-label="选择信号类型">
                {SIGNAL_TYPES.map((type) => {
                  const selected = activeType === type.id;
                  const { intervals } = getSignalDetectionConfig(configs, type.id);
                  return <button key={type.id} type="button" className="signal-type" aria-labelledby={`type-${type.id}-name`} aria-describedby={`type-${type.id}-periods`} aria-pressed={selected} onClick={() => setActiveType(type.id)}>
                    <span className="signal-type-icon"><Activity size={17} aria-hidden="true" /></span>
                    <span className="signal-type-copy">
                      <strong id={`type-${type.id}-name`}>{type.name}</strong>
                      <small id={`type-${type.id}-periods`}>周期 {intervals.join(" · ")}</small>
                    </span>
                    {selected && <Check className="signal-type-check" size={14} aria-hidden="true" />}
                  </button>;
                })}
              </div>
              <div className="signal-rail-note"><Radio size={12} /> 信号由日本行情探测机独立计算，回发展示</div>
            </>
          ) : (
            <div className="signal-verify-config">
              <label className="signal-verify-signal">
                <span>信号</span>
                <VerifyTypeSelect value={verifyType} onChange={(id) => { setVerifyType(id); resetVerifyResult(); }} />
              </label>
              <div className="signal-verify-symbol-picker">
                <button type="button" className="search-box search-trigger signal-verify-symbol-trigger" aria-haspopup="dialog" onClick={() => setSymbolDialogOpen(true)}>
                  <Search size={15} aria-hidden="true" /><span>{verifySymbol ? `${verifySymbol.replace(/USDT$/, "")}/USDT` : "搜索交易对"}</span>
                </button>
                {verifySymbol && (
                  <button className="signal-verify-picked" type="button" aria-label={`取消选择 ${verifySymbol}`} onClick={() => pickVerifySymbol(null)}>
                    <strong>{verifySymbol.replace(/USDT$/, "")}<small>/USDT</small></strong><X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="signal-verify-intervals" role="group" aria-label="验证时间周期">
                {["all", ...INTERVALS].map((candidate) => (
                  <button type="button" key={candidate} className={verifyInterval === candidate ? "active" : ""} aria-pressed={verifyInterval === candidate} onClick={() => pickVerifyInterval(candidate)} title={verifyPeriodLabel(candidate)}>{candidate === "all" ? "全部" : candidate === "1d" ? "1D" : candidate}</button>
                ))}
              </div>
              <button className="signal-verify-go" type="button" onClick={startVerify} disabled={verifyLoading}>
                <Play size={14} aria-hidden="true" /> {verifyLoading ? "正在验证…" : "开始验证"}
              </button>
              {verifyError && <div className="signal-verify-error" role="alert">{verifyError}</div>}
              {verifyLoading && <div className="loading-row"><RefreshCw size={14} className="spin" /> 正在筛查 {verifySymbol} {verifyPeriodLabel(verifyInterval)} 历史信号…</div>}
              {verifyRows !== null && !verifyLoading && !verifyError && (
                <div className="signal-verify-results">
                  <div className="signal-market-list-label"><span>验证结果</span><span>{verifyRows.length} 个信号</span></div>
                  {verifyRows.length > 0 && <p className="signal-verify-count">点击某条信号在右侧 K 线定位触发点；点击「开始验证」重看{verifyInterval === "all" ? "最新信号所属周期的" : "当前周期的"}全部点位</p>}
                  <div className="signal-market-list">
                    {verifyRows.length === 0 && <p className="signal-market-empty">过去一年 {verifySymbol} 无匹配信号</p>}
                    {verifyRows.map((row) => {
                      const marker = rowToMarker(row);
                      const rowKey = `${row.symbol}-${row.interval}-${row.trigger_time}`;
                      return <button key={rowKey} type="button"
                        className={`signal-market-item${rowKey === previewRowKey ? " selected" : ""}`}
                        title={`${INTERVAL_LABEL[row.interval] ?? row.interval} · ${new Date(row.trigger_time).toLocaleString("zh-CN")}`}
                        onClick={() => setPreview({ symbol: row.symbol, interval: row.interval, periodLabel: INTERVAL_LABEL[row.interval], markers: [marker], focusTime: marker.time })}>
                        <strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong>
                        <span className="signal-market-meta">
                          <span className={`signal-interval-badge interval-${row.interval}`}>{row.interval === "1d" ? "1D" : row.interval}</span>
                        </span>
                        <time dateTime={new Date(row.trigger_time).toISOString()}>{signalAge(row.trigger_time, now)}</time>
                      </button>;
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
        <main className="signal-main">
          {view === "types" ? (
            <SignalConfiguration signalType={activeType} onOpenSymbol={onOpenSymbol} />
          ) : (
            <>
              <div className="signal-verify-head">
                <div><div className="eyebrow">HISTORY AUDIT</div><h3>信号验证 · 历史溯源</h3></div>
              </div>
              {!verifySymbol && <div className="signal-empty">先在左侧搜索并选择币种、类型与周期，点击「开始验证」筛查历史信号</div>}
              {verifySymbol && verifyRows === null && !verifyLoading && !verifyError && <div className="signal-empty">已选 {verifySymbol} · {verifyPeriodLabel(verifyInterval)}，点击「开始验证」筛查过去一年的匹配信号</div>}
              {preview && (
                <div className="signal-verify-chart">
                  <div className="signal-verify-chart-head">
                    <div>
                      <div className="eyebrow">SIGNAL KLINE</div>
                      <h3>{preview.symbol.replace(/USDT$/, "")}/USDT · {preview.periodLabel} · {preview.markers.length} 个信号标记</h3>
                    </div>
                    <button className="signal-verify-chart-close" type="button" onClick={() => setPreview(null)} aria-label="关闭 K 线"><X size={15} /></button>
                  </div>
                  <div className="signal-verify-chart-body">
                    <KlineChart key={`${preview.symbol}-${preview.interval}`} symbol={preview.symbol} intervalOverride={preview.interval} markers={preview.markers} focusTime={preview.focusTime} />
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
      {symbolDialogOpen && <VerifySymbolDialog symbols={verifySymbols} selected={verifySymbol} onPick={pickVerifySymbol} onClose={() => setSymbolDialogOpen(false)} />}
    </div>
  );
}

function VerifyTypeSelect({ value, onChange }: {
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => { if (!wrapRef.current?.contains(event.target as Node)) setOpen(false); };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("pointerdown", closeOnOutside); document.removeEventListener("keydown", closeOnEscape); };
  }, [open]);
  const current = SIGNAL_TYPES.find((type) => type.id === value) ?? SIGNAL_TYPES[0];
  return (
    <div className="signal-verify-dropdown" ref={wrapRef}>
      <button type="button" className="signal-verify-dropdown-trigger" aria-haspopup="listbox" aria-expanded={open} aria-label="验证信号" onClick={() => setOpen((visible) => !visible)}>
        <span>{current.name}</span><ChevronDown size={13} aria-hidden="true" />
      </button>
      {open && (
        <div className="signal-verify-dropdown-menu" role="listbox" aria-label="验证信号">
          {SIGNAL_TYPES.map((type) => (
            <button key={type.id} type="button" role="option" aria-selected={type.id === value} className={`signal-verify-dropdown-option${type.id === value ? " active" : ""}`} onClick={() => { onChange(type.id); setOpen(false); }}>
              <span className="signal-verify-type-icon"><Radio size={13} aria-hidden="true" /></span>
              <strong>{type.name}</strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function VerifySymbolDialog({ symbols, selected, onPick, onClose }: {
  symbols: string[] | null;
  selected: string | null;
  onPick: (symbol: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    dialogRef.current?.showModal();
    searchRef.current?.focus();
    return () => dialogRef.current?.close();
  }, []);
  const results = useMemo(() => {
    if (symbols === null) return null;
    const keyword = query.trim().replace(/\//g, "").toUpperCase();
    const matched = keyword ? symbols.filter((item) => item.toUpperCase().includes(keyword)) : symbols;
    return matched.slice(0, 200);
  }, [symbols, query]);

  return createPortal(<dialog ref={dialogRef} className="market-watchlist-dialog" aria-label="选择验证币种" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}>
    <header><h2><Search size={17} aria-hidden="true" />搜索币种</h2><button type="button" className="icon-btn" aria-label="关闭币种搜索" onClick={onClose}><X size={18} /></button></header>
    <div className="watchlist-search"><Search size={17} aria-hidden="true" /><input ref={searchRef} value={query} maxLength={80} placeholder="搜索币种，例如 BTC" aria-label="搜索验证币种" autoComplete="off" spellCheck={false} onChange={(event) => setQuery(event.target.value.replace(/\p{C}/gu, ""))} />{query && <button type="button" className="icon-btn" aria-label="清除币种搜索" onClick={() => { setQuery(""); searchRef.current?.focus(); }}><X size={15} /></button>}</div>
    <div className="watchlist-results" aria-label="币种搜索结果" aria-busy={results === null}>
      {results === null && <p className="watchlist-empty" role="status"><RefreshCw size={16} className="spin" />正在加载币种…</p>}
      {results !== null && results.length === 0 && <p className="watchlist-empty">未找到相关币种</p>}
      {results?.map((symbol) => <div className="watchlist-result" key={symbol}>
        <button type="button" className="watchlist-result-symbol" aria-label={`选择 ${symbol} 进行验证`} onClick={() => onPick(symbol)}>
          <strong>{symbol.replace(/USDT$/, "")}<small>/USDT</small></strong><span>永续合约</span>
        </button>
        {selected === symbol && <span className="watchlist-add is-added" aria-hidden="true"><Check size={13} />已选择</span>}
      </div>)}
    </div>
    <footer><span>{results?.length ?? "—"} 个合约</span><span>点击币种作为验证标的</span></footer>
  </dialog>, document.body);
}
