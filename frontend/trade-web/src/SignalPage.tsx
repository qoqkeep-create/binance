import { useEffect, useMemo, useRef, useState } from "react";
import { FlaskConical, Play, Radio, RefreshCw, Search, X } from "lucide-react";
import { v1Path } from "./lib/runtime";
import { getPerpetualSymbols } from "./lib/binance";
import KlineChart from "./KlineChart";
import type { SignalMarker } from "./lib/signalMarkerView";
import { SIGNAL_TYPES, SIGNAL_INTERVALS as INTERVALS, SIGNAL_INTERVAL_LABEL as INTERVAL_LABEL, signalAge, signalRowToMarker as rowToMarker, validateSignalRows, type SignalRow } from "./lib/signals";
import { useSignalClock } from "./useSignalClock";
import SignalConfiguration from "./SignalConfiguration";
export type { SignalRow } from "./lib/signals";
interface HistoryPayload { symbol: string; interval: string; window_days: number; items: SignalRow[] }
interface Envelope<T> { code: number; message?: string; data: T }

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
  const now = useSignalClock();

  // 信号验证：币种搜索（下拉结果）＋验证类型＋周期（含全部）＋开始验证
  const [verifySymbols, setVerifySymbols] = useState<string[] | null>(null);
  const [query, setQuery] = useState("");
  const [verifySymbol, setVerifySymbol] = useState<string | null>(null);
  const [verifyType, setVerifyType] = useState(SIGNAL_TYPES[0].id);
  const [verifyInterval, setVerifyInterval] = useState("1h");
  const [verifyRows, setVerifyRows] = useState<SignalRow[] | null>(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ symbol: string; interval: string; periodLabel: string; markers: SignalMarker[]; focusTime?: number } | null>(null);
  const verifyRequest = useRef<AbortController | null>(null);
  useEffect(() => () => verifyRequest.current?.abort(), []);

  const resetVerifyResult = () => {
    verifyRequest.current?.abort();
    verifyRequest.current = null;
    setVerifyRows(null);
    setVerifyError(null);
    setVerifyLoading(false);
  };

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
    resetVerifyResult();
  };

  const pickVerifyInterval = (candidate: string) => {
    setVerifyInterval(candidate);
    resetVerifyResult();
  };

  // 首次点击：筛查历史信号在右侧出列表；再次点击：当前界面弹出 K 线标记全部点位。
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
      const intervals = verifyInterval === "all" ? [...INTERVALS] : [verifyInterval];
      Promise.all(intervals.map((candidate) => fetchSignalHistory(verifySymbol, candidate, request.signal)))
        .then((groups) => groups.flat().sort((a, b) => b.trigger_time - a.trigger_time))
        .then((rows) => { if (verifyRequest.current === request && !request.signal.aborted) setVerifyRows(rows.filter((row) => row.signal_type === verifyType)); })
        .catch((cause: unknown) => { if (verifyRequest.current === request && !request.signal.aborted) setVerifyError(cause instanceof Error ? cause.message : "历史溯源失败"); })
        .finally(() => { if (verifyRequest.current === request) setVerifyLoading(false); });
      return;
    }
    const previewInterval = verifyInterval === "all" ? (verifyRows[0]?.interval ?? "1h") : verifyInterval;
    const previewMarkers = verifyRows.filter((row) => row.interval === previewInterval).map(rowToMarker);
    setPreview({
      symbol: verifySymbol,
      interval: previewInterval,
      periodLabel: verifyPeriodLabel(previewInterval),
      markers: previewMarkers,
      focusTime: previewMarkers[0]?.time,
    });
  };

  return (
    <div className="pg-scroll signal-page">
      <div className="signal-layout">
        <aside className="signal-rail">
          <div className="signal-rail-head">
            <div><div className="eyebrow">SIGNALS</div><h2>{view === "verify" ? "信号验证" : "信号类型"}</h2></div>
            <button type="button" className={`signal-verify-toggle ${view === "verify" ? "active" : ""}`} onClick={() => setView(view === "verify" ? "types" : "verify")} title={view === "verify" ? "返回信号配置" : "信号验证"} aria-label={view === "verify" ? "返回信号配置" : "信号验证"} aria-pressed={view === "verify"}>
              <FlaskConical size={16} aria-hidden="true" />
            </button>
          </div>
          {view === "types" ? (
            <>
              <div className="signal-type-list">
                {SIGNAL_TYPES.map((type) => (
                  <button key={type.id} className={`signal-type ${activeType === type.id ? "active" : ""}`} onClick={() => setActiveType(type.id)}>
                    <span className="signal-verify-type-icon"><Radio size={14} aria-hidden="true" /></span>
                    <div><strong>{type.name}</strong></div>
                  </button>
                ))}
              </div>
              <div className="signal-rail-note"><Radio size={12} /> 信号由日本行情探测机独立计算，回发展示</div>
            </>
          ) : (
            <div className="signal-verify-config">
              <label className="signal-verify-signal">
                <span>信号</span>
                <select aria-label="验证信号" value={verifyType} onChange={(event) => { setVerifyType(event.target.value); resetVerifyResult(); }}>
                  {SIGNAL_TYPES.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
                </select>
              </label>
              <div className="signal-verify-intervals" role="group" aria-label="验证时间周期">
                {["all", ...INTERVALS].map((candidate) => (
                  <button type="button" key={candidate} className={verifyInterval === candidate ? "active" : ""} aria-pressed={verifyInterval === candidate} onClick={() => pickVerifyInterval(candidate)} title={verifyPeriodLabel(candidate)}>{candidate === "all" ? "全部" : candidate === "1d" ? "1D" : candidate}</button>
                ))}
              </div>
              <div className="signal-verify-symbol-picker">
                <div className="signal-verify-search">
                  <Search size={13} aria-hidden="true" /><input type="text" placeholder="搜索币种，如 BTC" aria-label="搜索验证币种" value={query} onChange={(event) => setQuery(event.target.value)} />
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
                  <button className="signal-verify-picked" type="button" aria-label={`取消选择 ${verifySymbol}`} onClick={() => pickVerifySymbol(null)}>
                    <strong>{verifySymbol.replace(/USDT$/, "")}<small>/USDT</small></strong><X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
              <button className="signal-verify-go" type="button" onClick={startVerify} disabled={verifyLoading}>
                <Play size={14} aria-hidden="true" /> {verifyLoading ? "正在验证…" : "开始验证"}
              </button>
              {verifyError && <div className="signal-verify-error" role="alert">{verifyError}</div>}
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
              {verifySymbol && verifyLoading && <div className="loading-row"><RefreshCw size={14} className="spin" /> 正在筛查 {verifySymbol} {verifyPeriodLabel(verifyInterval)} 历史信号…</div>}
              {verifySymbol && !verifyLoading && verifyError && <div className="loading-row"><span role="status">{verifyError}</span></div>}
              {verifySymbol && !verifyLoading && !verifyError && verifyRows !== null && verifyRows.length === 0 && <div className="signal-empty">过去一年 {verifySymbol} 无匹配信号</div>}
              {verifySymbol && !verifyLoading && !verifyError && verifyRows !== null && verifyRows.length > 0 && (
                <>
                  <div className="signal-verify-count">共 {verifyRows.length} 个信号 · 点击「开始验证」查看{verifyInterval === "all" ? "最新信号所属周期的" : "当前周期的"}全部点位，或点击某条信号定位到该触发点</div>
                  <div className="signal-verify-list">
                    {verifyRows.map((row) => (
                      <button key={`${row.symbol}-${row.interval}-${row.trigger_time}`} className="signal-row" type="button" onClick={() => setPreview({ symbol: row.symbol, interval: row.interval, periodLabel: INTERVAL_LABEL[row.interval], markers: [rowToMarker(row)], focusTime: rowToMarker(row).time })}>
                        <span className="signal-symbol"><strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong></span>
                        {row.grade_labels?.map((label) => <span key={label} className={`signal-grade signal-grade-${label === "良" ? "good" : "excellent"}`}>{label}</span>)}
                        <time className="signal-time" dateTime={new Date(row.trigger_time).toISOString()}>{signalAge(row.trigger_time, now)}</time>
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
  preview: { symbol: string; interval: string; periodLabel: string; markers: SignalMarker[]; focusTime?: number };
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
          <KlineChart key={`${preview.symbol}-${preview.interval}`} symbol={preview.symbol} intervalOverride={preview.interval} markers={preview.markers} focusTime={preview.focusTime} />
        </div>
      </div>
    </div>
  );
}
