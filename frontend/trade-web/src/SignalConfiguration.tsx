import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, RefreshCw, X } from "lucide-react";
import type { SignalTargetGroup } from "./lib/signalConfig";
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
  const { config, updateConfig, groups, loading, error, retry } = useSignalDetection(signalType);
  const [dialog, setDialog] = useState<"periods" | "targets" | null>(null);
  const availablePeriods = signalType === "st-ema144-touch" ? PERIODS.filter((period) => period.value === "15m") : PERIODS;
  const selectedPeriods = availablePeriods.filter((period) => config.intervals.includes(period.value));

  return <section className="signal-configuration" aria-label="信号配置">
    <div className="signal-config-periods">
      <div className="signal-config-period-controls">
        <h2>信号周期：</h2>
        <div className="signal-config-selected-periods" aria-label="已配置检测周期">
          {selectedPeriods.map((period) => <span className="signal-config-period" key={period.value}>{period.label}</span>)}
          <button className="signal-config-add" type="button" aria-label="设置检测周期" title="设置检测周期" aria-haspopup="dialog" onClick={() => setDialog("periods")}><Plus size={15} aria-hidden="true" /></button>
        </div>
      </div>
      {signalType === "ema-pullback" && <p className="signal-config-description"><span>Supertrend 翻空转多后 60 根内，EMA21 &gt; EMA55 &gt; EMA144 多头排列满 30 根。</span><span>下影线回踩 EMA55／144，收盘回到对应均线上方。</span></p>}
      {signalType === "st-ema-wick-pullback" && <p className="signal-config-description"><span>超级趋势翻多后 1～20 根内，EMA21／55 上行且三线汇聚。</span><span>近期 EMA21 上穿 EMA55，实体或影线触及 EMA144；每次翻多仅记录首次命中。</span></p>}
      {signalType === "st-macd-reversal" && <p className="signal-config-description"><span>Supertrend 翻空转多后，EMA21／55／144 多头排列。</span><span>MACD 零轴上方死叉且不破零轴，连续两根反向大实体 K 线。</span></p>}
      {signalType === "st-ema144-touch" && <p className="signal-config-description"><span>仅扫描 15 分钟周期。Supertrend 翻转后，EMA21／55／144 同向排列。</span><span>翻转后的第一根接触 EMA144 且方向一致的阳线或阴线触发。</span></p>}
    </div>
    <section className="signal-config-scan" aria-label="扫描标的">
      <div className="signal-config-scan-heading">
        <h3>扫描标的</h3>
        <button className="signal-config-add" type="button" aria-label="设置扫描标的" title="设置扫描标的" aria-haspopup="dialog" onClick={() => setDialog("targets")}><Plus size={15} aria-hidden="true" /></button>
      </div>
      {config.targetGroups.length === 0 && <p className="signal-config-status">暂无扫描标的，点击“＋”添加</p>}
      {config.targetGroups.length > 0 && groups.length === 0 && loading && <p className="signal-config-status" role="status"><RefreshCw size={14} className="spin" aria-hidden="true" />正在读取扫描标的…</p>}
      {config.targetGroups.length > 0 && error && !groups.some((group) => group.error === error) && <div className="signal-config-error" role="alert"><span>{error}</span><button type="button" onClick={retry}>重试</button></div>}
      <div className="signal-config-group-cards">
        {groups.map((group) => {
          const label = TARGET_GROUPS.find((candidate) => candidate.value === group.id)?.label ?? group.id;
          return <section className="signal-config-group-card" key={group.id} aria-label={label}>
            <header className="signal-config-group-heading">
              <h4>{label}</h4>
              {!group.loading && !group.error && <span>{group.rows.length}</span>}
              <button className="signal-config-remove" type="button" aria-label={`移除${label}`} title={`移除${label}`} onClick={() => updateConfig({ targetGroups: config.targetGroups.filter((id) => id !== group.id) })}><X size={13} aria-hidden="true" /></button>
            </header>
            <div className="signal-config-markets" aria-label={`${label}币种列表`} aria-busy={group.loading}>
              {group.loading && <p className="signal-config-status" role="status"><RefreshCw size={14} className="spin" aria-hidden="true" />正在读取…</p>}
              {!group.loading && group.error && <div className="signal-config-error" role="alert"><span>{group.error}</span><button type="button" onClick={retry}>重试</button></div>}
              {!group.loading && !group.error && group.rows.length === 0 && <p className="signal-config-status">{group.id === "watchlist" ? "暂无自选，请先在行情中添加自选" : "暂无可用行情"}</p>}
              {!group.loading && !group.error && group.rows.map((row) => <button type="button" className="signal-config-market" key={row.symbol} aria-label={`${row.symbol}，查看 K 线`} onClick={() => onOpenSymbol(row.symbol, selectedPeriods[0]?.value ?? "15m")}>
                <span className="signal-config-symbol"><strong>{row.baseAsset}<small>/USDT</small></strong></span>
                <span className="signal-config-quote"><strong>{formatPrice(row.lastPrice)}</strong><small className={row.priceChangePercent >= 0 ? "positive" : "negative"}>{formatChange(row.priceChangePercent)}</small></span>
              </button>)}
            </div>
          </section>;
        })}
      </div>
    </section>
    {dialog === "periods" && <SignalSelectionDialog key="periods" className="signal-period-dialog" title="设置检测周期" closeLabel="取消周期设置" options={availablePeriods} selected={config.intervals} minimumSelection={1} onConfirm={(intervals) => { updateConfig({ intervals }); setDialog(null); }} onClose={() => setDialog(null)} />}
    {dialog === "targets" && <SignalSelectionDialog<SignalTargetGroup> key="targets" className="signal-target-dialog" title="设置扫描标的" closeLabel="取消标的设置" options={TARGET_GROUPS} selected={config.targetGroups} onConfirm={(targetGroups) => { updateConfig({ targetGroups }); setDialog(null); }} onClose={() => setDialog(null)} />}
  </section>;
}

function SignalSelectionDialog<Value extends string>({ className, title, closeLabel, options, selected, minimumSelection = 0, onConfirm, onClose }: {
  className: string;
  title: string;
  closeLabel: string;
  options: readonly { value: Value; label: string }[];
  selected: readonly Value[];
  minimumSelection?: number;
  onConfirm: (selected: Value[]) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState(() => options.filter((option) => selected.includes(option.value)).map((option) => option.value));
  const invalid = draft.length < minimumSelection;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
    return () => dialog?.close();
  }, []);

  const confirm = () => {
    const next = options.filter((option) => draft.includes(option.value)).map((option) => option.value);
    if (next.length >= minimumSelection) onConfirm(next);
  };

  return createPortal(<dialog ref={dialogRef} className={`signal-selection-dialog ${className}`} aria-labelledby={titleId} aria-describedby={invalid ? errorId : undefined} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}>
    <form onSubmit={(event) => { event.preventDefault(); confirm(); }}>
      <header><h2 id={titleId}>{title}</h2><button className="signal-selection-close" type="button" aria-label={closeLabel} onClick={onClose}><X size={17} aria-hidden="true" /></button></header>
      <div className="signal-selection-options">
        {options.map((option) => <label key={option.value}><input type="checkbox" checked={draft.includes(option.value)} onChange={(event) => {
          const checked = event.currentTarget.checked;
          setDraft((current) => checked ? [...current, option.value] : current.filter((value) => value !== option.value));
        }} /><span>{option.label}</span></label>)}
      </div>
      {invalid && <p className="signal-selection-error" id={errorId} role="status">至少选择一个周期</p>}
      <footer><button className="signal-selection-cancel" type="button" onClick={onClose}>取消</button><button className="signal-selection-confirm" type="submit" disabled={invalid}>确定</button></footer>
    </form>
  </dialog>, document.body);
}
