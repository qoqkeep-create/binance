import { FIRST_TOUCH_DESCRIPTION, SIGNAL_INTERVAL_LABEL, SIGNAL_INTERVALS } from "./lib/signals";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FolderPlus, LockKeyhole, Plus, RefreshCw, X } from "lucide-react";
import {
  DEFAULT_SYMBOL_GROUP_ID,
  fixedSignalPeriods,
  type SignalTargetGroup,
} from "./lib/signalConfig";
import { useSignalDetection } from "./useSignalDetection";
import SignalSymbolGroupsDialog from "./SignalSymbolGroupsDialog";
import "./signal-configuration.css";

const PERIODS = SIGNAL_INTERVALS.map((value) => ({ value, label: SIGNAL_INTERVAL_LABEL[value] }));

const MARKET_TARGET_GROUPS = [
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

type DialogState =
  | { kind: "periods" }
  | { kind: "targets" }
  | { kind: "groups"; groupId?: string }
  | null;

export default function SignalConfiguration({ signalType, onOpenSymbol }: {
  signalType: string;
  onOpenSymbol: (symbol: string, interval: string) => void;
}) {
  const {
    config,
    updateConfig,
    symbolGroups,
    setSymbolGroups,
    deleteSymbolGroup,
    allMarkets,
    groups,
    loading,
    error,
    retry,
  } = useSignalDetection(signalType);
  const [dialog, setDialog] = useState<DialogState>(null);
  const fixed = fixedSignalPeriods(signalType);
  const selectedPeriods = PERIODS.filter((period) => config.intervals.includes(period.value));

  const targetOptions = useMemo(() => {
    const customAndDefault = symbolGroups.map((group) => ({
      value: group.id as SignalTargetGroup,
      label: group.name,
      meta: `${group.symbols.length} 币`,
      section: "我的分组" as const,
    }));
    const market = MARKET_TARGET_GROUPS.map((group) => ({
      value: group.value as SignalTargetGroup,
      label: group.label,
      meta: undefined,
      section: "行情榜单" as const,
    }));
    return [...customAndDefault, ...market];
  }, [symbolGroups]);

  return <section className="signal-configuration" aria-label="信号配置">
    <div className="signal-config-periods">
      <div className="signal-config-period-controls">
        <h2>信号周期：</h2>
        <div className="signal-config-selected-periods" aria-label="已配置检测周期">
          {selectedPeriods.map((period) => <span className="signal-config-period" key={period.value}>{period.label}</span>)}
          <button className="signal-config-add" type="button" aria-label={fixed ? "查看规则固定周期" : "设置检测周期"} title={fixed ? "查看规则固定周期" : "设置检测周期"} aria-haspopup="dialog" onClick={() => setDialog({ kind: "periods" })}>
            {fixed ? <LockKeyhole size={13} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {fixed && <p className="signal-config-description">{FIRST_TOUCH_DESCRIPTION}</p>}
    </div>
    <section className="signal-config-scan" aria-label="扫描标的">
      <div className="signal-config-scan-heading">
        <h3>扫描标的</h3>
        <button className="signal-config-add" type="button" aria-label="设置扫描标的" title="设置扫描标的" aria-haspopup="dialog" onClick={() => setDialog({ kind: "targets" })}><Plus size={15} aria-hidden="true" /></button>
        <button className="signal-config-groups-btn" type="button" aria-label="管理币种分组" title="创建或管理币种分组" aria-haspopup="dialog" onClick={() => setDialog({ kind: "groups", groupId: DEFAULT_SYMBOL_GROUP_ID })}><FolderPlus size={14} aria-hidden="true" /><span>币种分组</span></button>
      </div>
      {config.targetGroups.length === 0 && <p className="signal-config-status">暂无扫描标的，点击“＋”添加</p>}
      {config.targetGroups.length > 0 && groups.length === 0 && loading && <p className="signal-config-status" role="status"><RefreshCw size={14} className="spin" aria-hidden="true" />正在读取扫描标的…</p>}
      {config.targetGroups.length > 0 && error && !groups.some((group) => group.error === error) && <div className="signal-config-error" role="alert"><span>{error}</span><button type="button" onClick={retry}>重试</button></div>}
      <div className="signal-config-group-cards">
        {groups.map((group) => {
          return <section className="signal-config-group-card" key={group.id} aria-label={group.label}>
            <header className="signal-config-group-heading">
              <h4>{group.label}</h4>
              {!group.loading && !group.error && <span>{group.rows.length}</span>}
              {group.editable && (
                <button
                  className="signal-config-card-add"
                  type="button"
                  aria-label={`添加币种到${group.label}`}
                  title={`添加币种到${group.label}`}
                  onClick={() => setDialog({ kind: "groups", groupId: group.id })}
                >
                  <Plus size={13} aria-hidden="true" />
                </button>
              )}
              <button className="signal-config-remove" type="button" aria-label={`移除${group.label}`} title={`移除${group.label}`} onClick={() => updateConfig({ targetGroups: config.targetGroups.filter((id) => id !== group.id) })}><X size={13} aria-hidden="true" /></button>
            </header>
            <div className="signal-config-markets" aria-label={`${group.label}币种列表`} aria-busy={group.loading}>
              {group.loading && <p className="signal-config-status" role="status"><RefreshCw size={14} className="spin" aria-hidden="true" />正在读取…</p>}
              {!group.loading && group.error && <div className="signal-config-error" role="alert"><span>{group.error}</span><button type="button" onClick={retry}>重试</button></div>}
              {!group.loading && !group.error && group.rows.length === 0 && (
                group.editable ? (
                  <div className="signal-config-empty-group">
                    <p>暂无币种</p>
                    <button type="button" onClick={() => setDialog({ kind: "groups", groupId: group.id })}>
                      <Plus size={12} aria-hidden="true" />添加币种
                    </button>
                  </div>
                ) : (
                  <p className="signal-config-status">{group.id === "watchlist" ? "暂无自选，请先在行情中添加自选" : "暂无可用行情"}</p>
                )
              )}
              {!group.loading && !group.error && group.rows.map((row) => <button type="button" className="signal-config-market" key={row.symbol} aria-label={`${row.symbol}，查看 K 线`} onClick={() => onOpenSymbol(row.symbol, selectedPeriods[0]?.value ?? "15m")}>
                <span className="signal-config-symbol"><strong>{row.baseAsset}<small>/USDT</small></strong></span>
                <span className="signal-config-quote"><strong>{formatPrice(row.lastPrice)}</strong><small className={row.priceChangePercent >= 0 ? "positive" : "negative"}>{formatChange(row.priceChangePercent)}</small></span>
              </button>)}
            </div>
          </section>;
        })}
      </div>
    </section>
    {dialog?.kind === "periods" && <SignalSelectionDialog key="periods" className="signal-period-dialog" title={fixed ? "规则固定周期" : "设置检测周期"} closeLabel="关闭周期设置" options={fixed ? selectedPeriods : PERIODS} selected={config.intervals} readOnly={fixed} minimumSelection={1} onConfirm={(intervals) => { updateConfig({ intervals }); setDialog(null); }} onClose={() => setDialog(null)} />}
    {dialog?.kind === "targets" && (
      <SignalSelectionDialog<SignalTargetGroup>
        key="targets"
        className="signal-target-dialog"
        title="设置扫描标的"
        closeLabel="取消标的设置"
        options={targetOptions}
        selected={config.targetGroups}
        onManageGroups={() => setDialog({ kind: "groups", groupId: DEFAULT_SYMBOL_GROUP_ID })}
        onConfirm={(targetGroups) => { updateConfig({ targetGroups }); setDialog(null); }}
        onClose={() => setDialog(null)}
      />
    )}
    {dialog?.kind === "groups" && (
      <SignalSymbolGroupsDialog
        groups={symbolGroups}
        initialGroupId={dialog.groupId}
        markets={allMarkets}
        loadingMarkets={loading}
        marketError={error}
        onSaveGroups={setSymbolGroups}
        onDeleteGroup={deleteSymbolGroup}
        onRetryMarkets={retry}
        onClose={() => setDialog(null)}
      />
    )}
  </section>;
}

function SignalSelectionDialog<Value extends string>({ className, title, closeLabel, options, selected, minimumSelection = 0, readOnly = false, onManageGroups, onConfirm, onClose }: {
  className: string;
  title: string;
  closeLabel: string;
  options: readonly { value: Value; label: string; meta?: string; section?: string }[];
  selected: readonly Value[];
  minimumSelection?: number;
  readOnly?: boolean;
  onManageGroups?: () => void;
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
    if (readOnly) { onClose(); return; }
    const next = options.filter((option) => draft.includes(option.value)).map((option) => option.value);
    if (next.length >= minimumSelection) onConfirm(next);
  };

  const sections = useMemo(() => {
    const hasSections = options.some((option) => option.section);
    if (!hasSections) return [{ title: null as string | null, items: options }];
    const grouped: { title: string | null; items: typeof options[number][] }[] = [];
    for (const option of options) {
      const sectionTitle = option.section ?? null;
      const bucket = grouped.find((item) => item.title === sectionTitle);
      if (bucket) bucket.items.push(option);
      else grouped.push({ title: sectionTitle, items: [option] });
    }
    return grouped;
  }, [options]);

  return createPortal(<dialog ref={dialogRef} className={`signal-selection-dialog ${className}`} aria-labelledby={titleId} aria-describedby={invalid ? errorId : undefined} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}>
    <form onSubmit={(event) => { event.preventDefault(); confirm(); }}>
      <header><h2 id={titleId}>{title}</h2><button className="signal-selection-close" type="button" aria-label={closeLabel} onClick={onClose}><X size={17} aria-hidden="true" /></button></header>
      <div className="signal-selection-sections">
        {sections.map((section) => (
          <div key={section.title ?? "default"} className="signal-selection-section">
            {section.title && <div className="signal-selection-section-head"><span>{section.title}</span>{section.title === "我的分组" && onManageGroups && <button type="button" className="signal-selection-manage-link" onClick={onManageGroups}>管理币种分组 ›</button>}</div>}
            <div className="signal-selection-options">
              {section.items.map((option) => <label key={option.value}><input type="checkbox" checked={draft.includes(option.value)} disabled={readOnly} onChange={(event) => {
                const checked = event.currentTarget.checked;
                setDraft((current) => checked ? [...current, option.value] : current.filter((value) => value !== option.value));
              }} /><span className="signal-selection-option-label">{option.label}</span>{option.meta && <small className="signal-selection-option-meta">{option.meta}</small>}</label>)}
            </div>
          </div>
        ))}
      </div>
      {invalid && <p className="signal-selection-error" id={errorId} role="status">至少选择一个周期</p>}
      <footer>{!readOnly && <button className="signal-selection-cancel" type="button" onClick={onClose}>取消</button>}<button className="signal-selection-confirm" type="submit" disabled={invalid}>{readOnly ? "关闭" : "确定"}</button></footer>
    </form>
  </dialog>, document.body);
}
