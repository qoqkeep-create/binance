import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, RefreshCw, X } from "lucide-react";
import { useSignalDetection } from "./useSignalDetection";
import "./signal-configuration.css";

const PERIODS = [
  { value: "15m", label: "15 分钟" },
  { value: "1h", label: "1 小时" },
  { value: "4h", label: "4 小时" },
  { value: "1d", label: "1 日" },
] as const;

const TARGET_GROUPS = [
  { value: "watchlist", label: "自选" },
  { value: "top20", label: "市值前 20" },
  { value: "gainers", label: "涨幅榜" },
  { value: "losers", label: "跌幅榜" },
] as const;

const priceFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function formatPrice(value: number) {
  return value >= 1000 ? priceFormatter.format(value) : value >= 1 ? value.toFixed(2) : value.toFixed(5);
}

function formatChange(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export default function SignalConfiguration({ signalType, onOpenSymbol }: {
  signalType: string;
  onOpenSymbol: (symbol: string, interval: string) => void;
}) {
  const { config, updateConfig, rows, loading, error, retry } = useSignalDetection(signalType);
  const [periodDialogOpen, setPeriodDialogOpen] = useState(false);
  const targetHeadingId = useId();
  const selectedPeriods = PERIODS.filter((period) => config.intervals.includes(period.value));
  const target = TARGET_GROUPS.find((group) => group.value === config.targetGroup) ?? TARGET_GROUPS[0];

  return <section className="signal-configuration" aria-label="信号配置">
    <div className="signal-config-periods">
      <h2>信号周期：</h2>
      <div className="signal-config-selected-periods" aria-label="已配置检测周期">
        {selectedPeriods.map((period) => <span className="signal-config-period" key={period.value}>{period.label}</span>)}
        <button className="signal-config-add-period" type="button" aria-label="设置检测周期" title="设置检测周期" aria-haspopup="dialog" onClick={() => setPeriodDialogOpen(true)}><Plus size={15} aria-hidden="true" /></button>
      </div>
    </div>
    <section className="signal-config-scan" aria-label="扫描标的">
      <h3>扫描标的</h3>
      <div className="signal-config-groups" role="group" aria-label="扫描标的分组">
        {TARGET_GROUPS.map((group) => <button type="button" key={group.value} className={config.targetGroup === group.value ? "active" : ""} aria-pressed={config.targetGroup === group.value} onClick={() => updateConfig({ targetGroup: group.value })}>{group.label}</button>)}
      </div>
      <div className="signal-config-target-heading"><h4 id={targetHeadingId}>{target.label}</h4>{!loading && !error && <span>{rows.length} 个合约</span>}</div>
      {loading && <p className="signal-config-status" role="status"><RefreshCw size={14} className="spin" aria-hidden="true" />正在读取{target.label}…</p>}
      {!loading && error && <div className="signal-config-error" role="alert"><span>{error}</span><button type="button" onClick={retry}>重试</button></div>}
      {!loading && !error && rows.length === 0 && <p className="signal-config-status">{target.value === "watchlist" ? "暂无自选，请先在行情中添加自选" : target.value === "top20" ? "市值排名暂未就绪，请稍后重试" : "暂无可用行情"}</p>}
      <div className="signal-config-markets" aria-labelledby={targetHeadingId} aria-busy={loading}>
        {!loading && !error && rows.map((row) => <button type="button" className="signal-config-market" key={row.symbol} aria-label={`${row.symbol}，查看 K 线`} onClick={() => onOpenSymbol(row.symbol, selectedPeriods[0]?.value ?? "15m")}>
          <span className="signal-config-symbol"><strong>{row.baseAsset}<small>/USDT</small></strong></span>
          <span className="signal-config-quote"><strong>{formatPrice(row.lastPrice)}</strong><small className={row.priceChangePercent >= 0 ? "positive" : "negative"}>{formatChange(row.priceChangePercent)}</small></span>
        </button>)}
      </div>
    </section>
    {periodDialogOpen && <SignalPeriodDialog intervals={config.intervals} onConfirm={(intervals) => { updateConfig({ intervals }); setPeriodDialogOpen(false); }} onClose={() => setPeriodDialogOpen(false)} />}
  </section>;
}

function SignalPeriodDialog({ intervals, onConfirm, onClose }: {
  intervals: readonly string[];
  onConfirm: (intervals: string[]) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState(() => PERIODS.filter((period) => intervals.includes(period.value)).map((period) => period.value as string));

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
    return () => dialog?.close();
  }, []);

  const confirm = () => {
    const next = PERIODS.filter((period) => draft.includes(period.value)).map((period) => period.value);
    if (next.length) onConfirm(next);
  };

  return createPortal(<dialog ref={dialogRef} className="signal-period-dialog" aria-labelledby={titleId} aria-describedby={draft.length ? undefined : errorId} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}>
    <form onSubmit={(event) => { event.preventDefault(); confirm(); }}>
      <header><h2 id={titleId}>设置检测周期</h2><button className="signal-period-close" type="button" aria-label="取消周期设置" onClick={onClose}><X size={17} aria-hidden="true" /></button></header>
      <div className="signal-period-options">
        {PERIODS.map((period) => <label key={period.value}><input type="checkbox" checked={draft.includes(period.value)} onChange={(event) => setDraft((current) => event.target.checked ? [...current, period.value] : current.filter((value) => value !== period.value))} /><span>{period.label}</span></label>)}
      </div>
      {draft.length === 0 && <p className="signal-period-error" id={errorId} role="status">至少选择一个周期</p>}
      <footer><button className="signal-period-cancel" type="button" onClick={onClose}>取消</button><button className="signal-period-confirm" type="submit" disabled={draft.length === 0}>确定</button></footer>
    </form>
  </dialog>, document.body);
}
