import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Pencil, Plus, Trash2, X } from "lucide-react";
import { useTradeApi } from "./TradeModeContext";

export interface StopLossState {
  current_amount: string;
  initialized?: boolean;
  can_update?: boolean;
  status_message?: string | null;
  futures_balance?: string | null;
  balance?: string | null;
  total_balance?: string | null;
  minimum_amount: string;
  maximum_amount: string | null;
  equity_max_amount?: string | null;
  single_raise_max_amount?: string | null;
  cooldown_active?: boolean;
  cooldown_until?: string | null;
  cooldown_seconds?: number;
  pending_amount: string | null;
  pending_from_amount: string | null;
  pending_effective_at: string | null;
  countdown_seconds: number;
}

const money = (value: string | number | null | undefined) => Number(value ?? 0).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatCooldownDuration(seconds: number): string {
  if (seconds <= 0) return "0 分钟";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = days === 0 && hours === 0 ? Math.max(1, Math.ceil((seconds % 3600) / 60)) : Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} 天`);
  if (hours > 0) parts.push(`${hours} 小时`);
  if (days === 0 && minutes > 0) parts.push(`${minutes} 分钟`);
  return parts.join("") || "1 分钟";
}

export function StopLossDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved?: () => void }) {
  const tradeApi = useTradeApi();
  const [state, setState] = useState<StopLossState | null>(null);
  const [amount, setAmount] = useState(30);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [completed, setCompleted] = useState<{ from: string; to: string } | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [raiseCooldown, setRaiseCooldown] = useState(0);

  const load = useCallback(async () => {
    try {
      const next = await tradeApi.getStopLoss();
      setState(next);
      const min = Number(next.minimum_amount ?? 30);
      const can = next.can_update ?? next.maximum_amount !== null;
      const max = next.maximum_amount != null ? Math.max(min, Number(next.maximum_amount)) : min;
      const cur = Number(next.current_amount ?? min);
      setAmount(can ? Math.min(Math.floor(max), Math.max(min, Math.round(cur))) : min);
      setCountdown(next.countdown_seconds);
      setRaiseCooldown(next.cooldown_seconds ?? 0);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "读取止损失败");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setNotice("");
    setCompleted(null);
    void load();
  }, [open, load]);

  useEffect(() => {
    if (!open || (countdown <= 0 && raiseCooldown <= 0)) return;
    const timer = window.setInterval(() => {
      setCountdown((s) => Math.max(0, s - 1));
      setRaiseCooldown((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, countdown > 0, raiseCooldown > 0]);

  if (!open) return null;
  const current = Number(state?.current_amount ?? 0);
  const minimum = Number(state?.minimum_amount ?? 30);
  const canUpdate = Boolean(state && (state.can_update ?? state.maximum_amount !== null));
  const maximum = state?.maximum_amount != null ? Math.max(minimum, Number(state.maximum_amount)) : minimum;
  const sliderDisabled = saving || !state || !canUpdate || maximum <= minimum;
  const unchangedWhenInitialized = Boolean(state?.initialized) && amount === current;
  const submitDisabled = saving || !state || !canUpdate || amount < minimum || amount > maximum || unchangedWhenInitialized;

  async function submit() {
    setSaving(true);
    setNotice("");
    try {
      await tradeApi.setStopLoss(amount);
      setCompleted({ from: state?.current_amount ?? String(amount), to: String(amount) });
      await load();
      onSaved?.();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function cancelPending() {
    setSaving(true);
    setNotice("");
    try {
      await tradeApi.cancelStopLoss();
      await load();
      onSaved?.();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "取消失败");
    } finally {
      setSaving(false);
    }
  }

  return <div className="pg-confirm-backdrop" onClick={onClose}>
    <div className="pg-confirm acct-dialog" role="dialog" aria-modal="true" aria-label="单笔止损金额设定" onClick={(event) => event.stopPropagation()}>
      <header><strong>单笔止损金额</strong><button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button></header>
      <div className="acct-dialog-range-head">
        <span>单笔止损金额</span>
        <span>{canUpdate && state?.maximum_amount ? `${minimum}～${state.maximum_amount} USDT` : `最低 ${minimum} USDT`}</span>
      </div>
      <div className="acct-amount-box">
        <strong>{money(amount)} USDT</strong>
        {state && amount === current && <span className="acct-current-chip">当前</span>}
      </div>
      <input type="range" min={minimum} max={maximum} step={1} value={Math.min(maximum, Math.max(minimum, amount))} disabled={sliderDisabled} onChange={(event) => setAmount(Number(event.target.value))} aria-label="单笔止损金额" />
      <div className="acct-dialog-range-head">
        <span>{minimum} USDT</span>
        <span>{canUpdate && state?.maximum_amount ? `${state.maximum_amount} USDT` : "—"}</span>
      </div>
      <p className="acct-muted">
        当前止损额：{money(state?.current_amount)} USDT
        {state?.futures_balance != null ? ` ｜ 合约总权益：${money(state.futures_balance)} USDT` : ""}
      </p>
      <div className="acct-notes">
        <span>1. 止损金额 {minimum}～50 USDT 必定可选；超过 50 USDT 时，最高不超过设置时合约总权益的 20%</span>
        <span>2. 首次设置不限倍数；后续单次调高不超过当前金额的 2 倍，确认后立即生效并触发 24 小时冷却</span>
        <span>3. 冷却期内不可再次调高，但可随时调低并立即生效（不解除原冷却）；设定后金额固定</span>
      </div>
      {state?.cooldown_active && raiseCooldown > 0 && <div className="acct-pending">
        <span>调高冷却中：还剩 {formatCooldownDuration(raiseCooldown)} 可再次调高，当前仍可立即调低（最低 {minimum} USDT）</span>
      </div>}
      {state?.pending_amount && <div className="acct-pending">
        <span>您已调整止损金额{money(state.pending_from_amount)} → {money(state.pending_amount)}，{countdown}s 后生效</span>
        <button type="button" disabled={saving} onClick={() => void cancelPending()}>取消</button>
      </div>}
      {completed && <div className="acct-completed">
        <span>您已调整止损金额{money(completed.from)} → {money(completed.to)}。</span>
        <button type="button" onClick={() => setCompleted(null)}>知道了</button>
      </div>}
      {(!canUpdate && state?.status_message) && <p className="acct-notice">{state.status_message}</p>}
      {notice && <p className="acct-notice">{notice}</p>}
      <footer><button type="button" className="trade-submit is-long" disabled={submitDisabled} onClick={() => void submit()}>{saving ? "提交中…" : "确定"}</button></footer>
    </div>
  </div>;
}

export type StrategyStopType = "none" | "fixedRR" | "absoluteRR";
export interface StrategyLevel {
  profitRR: number | string;
  reducePosition: number | string;
  stopLossType: StrategyStopType;
  stopLossRR?: number | string | null;
  stopLossAbsoluteRR?: number | string | null;
}
export interface StrategyRow { id: string; name: string; is_active: boolean; levels: StrategyLevel[] }

interface StrategyDraftLevel {
  profit: string;
  reduceEnabled: boolean;
  reduce: string;
  stopType: StrategyStopType;
  absoluteStop: string;
  trailingStop: string;
}

const strategyNumber = (value: unknown, fallback = "") => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? String(parsed) : fallback;
};
const newStrategyLevel = (profit: string): StrategyDraftLevel => ({
  profit,
  reduceEnabled: true,
  reduce: "20",
  stopType: "none",
  absoluteStop: "0",
  trailingStop: "1",
});
const strategyDraftLevels = (row?: StrategyRow | null): StrategyDraftLevel[] => {
  const levels = row?.levels ?? [];
  if (!levels.length) return [newStrategyLevel("1")];
  return levels.slice(0, 5).map((level) => ({
    profit: strategyNumber(level.profitRR, "1"),
    reduceEnabled: Number(level.reducePosition) > 0,
    reduce: strategyNumber(level.reducePosition, "20"),
    stopType: level.stopLossType === "fixedRR" || level.stopLossType === "absoluteRR" ? level.stopLossType : "none",
    absoluteStop: strategyNumber(level.stopLossAbsoluteRR, "0"),
    trailingStop: strategyNumber(level.stopLossRR, "1"),
  }));
};
const decimalInput = (value: string) => {
  const next = value.replace(/[^\d.-]/g, "").replace(/(?!^)-/g, "");
  const parts = next.split(".");
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : next;
};
const wholeInput = (value: string) => value.replace(/[^\d]/g, "");
const strategyLevelText = (level: StrategyLevel, index: number) => {
  const parts = [`L${index + 1}：当 RR≥${strategyNumber(level.profitRR, "0")}`];
  if (Number(level.reducePosition) > 0) parts.push(`卖出 ${strategyNumber(level.reducePosition)}%`);
  if (level.stopLossType === "absoluteRR") parts.push(`止损位移动到 ${strategyNumber(level.stopLossAbsoluteRR, "0")}R 处`);
  if (level.stopLossType === "fixedRR") parts.push(`止损位移动到浮盈- ${strategyNumber(level.stopLossRR, "0")}R 处`);
  return parts.join("，");
};

function StrategyRadio({ selected, onSelect, children, label }: { selected: boolean; onSelect: () => void; children: React.ReactNode; label?: string }) {
  return <button type="button" role="radio" aria-checked={selected} aria-label={label} className={`strategy-radio${selected ? " is-selected" : ""}`} onClick={onSelect}>{children}</button>;
}

export function StrategyEditorDialog({ open, row, onClose, onSaved }: {
  open: boolean;
  row: StrategyRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const tradeApi = useTradeApi();
  const [name, setName] = useState("新策略");
  const [levels, setLevels] = useState<StrategyDraftLevel[]>([newStrategyLevel("1")]);
  const [editingName, setEditingName] = useState(false);
  const [risk, setRisk] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(row?.name || "新策略");
    setLevels(strategyDraftLevels(row));
    setEditingName(false);
    setNotice("");
    setBusy(false);
    let active = true;
    tradeApi.accountInfo(false).then((info) => {
      if (active) setRisk(Number(info.stop_loss_amount));
    }).catch(() => {
      if (active) setRisk(null);
    });
    return () => { active = false; };
  }, [open, row]);

  if (!open) return null;

  const updateLevel = (index: number, patch: Partial<StrategyDraftLevel>) => {
    setLevels((current) => current.map((level, i) => i === index ? { ...level, ...patch } : level));
    setNotice("");
  };

  function buildPayload(): StrategyLevel[] | null {
    if (!name.trim()) { setNotice("策略名称不能为空"); return null; }
    if (name.trim().length > 100) { setNotice("策略名称不能超过 100 个字符"); return null; }
    let previousProfit = -1;
    let totalReduce = 0;
    const payload: StrategyLevel[] = [];
    for (let index = 0; index < levels.length; index++) {
      const level = levels[index];
      const profitText = level.profit.trim();
      const profit = Number(profitText);
      if (!profitText || !Number.isFinite(profit) || profit <= 0) {
        setNotice(`L${index + 1} 的盈利数值必须大于0`);
        return null;
      }
      if (profit <= previousProfit) {
        setNotice(`L${index + 1} 的盈利数值必须大于上一层`);
        return null;
      }
      const reduce = level.reduceEnabled ? Number(level.reduce) : 0;
      if (!Number.isInteger(reduce) || reduce < 0 || reduce > 100) {
        setNotice("减仓比例须为 0 至 100 的整数");
        return null;
      }
      const item: StrategyLevel = { profitRR: profit, reducePosition: reduce, stopLossType: level.stopType };
      if (level.stopType === "fixedRR") {
        const trailing = Number(level.trailingStop);
        if (!level.trailingStop.trim() || !Number.isFinite(trailing) || trailing <= 0) {
          setNotice("选择“当前浮盈 − xR 持续”时，x 必须大于 0");
          return null;
        }
        item.stopLossRR = trailing;
      }
      if (level.stopType === "absoluteRR") {
        const absolute = Number(level.absoluteStop);
        if (!level.absoluteStop.trim() || !Number.isFinite(absolute) || absolute <= -1) {
          setNotice("选择“移动到 xR 一次”时，x 必须大于 -1");
          return null;
        }
        item.stopLossAbsoluteRR = absolute;
      }
      previousProfit = profit;
      totalReduce += reduce;
      payload.push(item);
    }
    if (totalReduce > 100) { setNotice("累计减仓不能超过 100%"); return null; }
    return payload;
  }

  async function save() {
    if (busy) return;
    const payload = buildPayload();
    if (!payload) return;
    setBusy(true);
    setNotice("");
    try {
      await tradeApi.strategySave({ strategy_id: row?.id, name: name.trim(), levels: payload });
      onSaved();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "策略保存失败");
    } finally {
      setBusy(false);
    }
  }

  return <div className="pg-confirm-backdrop strategy-editor-backdrop" onClick={onClose}>
    <div className="pg-confirm acct-dialog strategy-editor-dialog" role="dialog" aria-modal="true" aria-label={row ? "编辑止盈策略" : "新建止盈策略"} onClick={(event) => event.stopPropagation()}>
      <header><strong>{row ? "编辑策略" : "新建策略"}</strong><button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button></header>
      <div className="strategy-name-row">
        {editingName ? <input className="strategy-name-input" value={name} maxLength={100} autoFocus onChange={(event) => setName(event.target.value)} onBlur={() => setEditingName(false)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} /> : <><strong>{name || "新策略"}</strong><button type="button" aria-label="编辑策略名称" onClick={() => setEditingName(true)}><Pencil size={14} /></button></>}
      </div>
      <p className="strategy-r-note">说明：R 是指基准止损金额，您当前的基准止损金额为 {risk !== null && Number.isFinite(risk) ? `${risk.toLocaleString("zh-CN", { maximumFractionDigits: 2 })} U` : "—"}。</p>
      <div className="strategy-levels">
        {levels.map((level, index) => {
          const remaining = 100 - levels.slice(0, index).reduce((sum, item) => sum + (item.reduceEnabled ? Number(item.reduce) || 0 : 0), 0);
          return <div className="strategy-level-card" key={index}>
            <div className="strategy-level-head">
              <strong>L{index + 1}</strong>
              <span className="strategy-remain">剩余仓位 {remaining}%</span>
              {levels.length > 1 && <button type="button" className="strategy-level-remove" aria-label={`删除 L${index + 1}`} onClick={() => { setLevels((current) => current.filter((_, i) => i !== index)); setNotice(""); }}><Trash2 size={14} /></button>}
            </div>
            <div className="strategy-level-row">
              <span>当盈利达到</span>
              <input className="strategy-num-input" inputMode="decimal" value={level.profit} onChange={(event) => updateLevel(index, { profit: decimalInput(event.target.value) })} />
              <span>R 时</span>
            </div>
            <div className="strategy-divider" />
            <div className="strategy-radio-row">
              <StrategyRadio selected={!level.reduceEnabled} onSelect={() => updateLevel(index, { reduceEnabled: false })}>不减仓</StrategyRadio>
              <StrategyRadio selected={level.reduceEnabled} onSelect={() => updateLevel(index, { reduceEnabled: true })}>减仓</StrategyRadio>
              {level.reduceEnabled && <><input className="strategy-num-input" inputMode="numeric" value={level.reduce} onChange={(event) => updateLevel(index, { reduce: wholeInput(event.target.value) })} /><span>%</span></>}
            </div>
            <div className="strategy-divider-label"><span>同时</span></div>
            <div className="strategy-radio-row">
              <StrategyRadio selected={level.stopType === "none"} onSelect={() => updateLevel(index, { stopType: "none" })}>不移动止损位</StrategyRadio>
              <StrategyRadio selected={level.stopType !== "none"} onSelect={() => { if (level.stopType === "none") updateLevel(index, { stopType: "absoluteRR" }); }}>移动止损位</StrategyRadio>
            </div>
            {level.stopType !== "none" && <div className="strategy-stop-options">
              <div className="strategy-radio-row">
                <StrategyRadio selected={level.stopType === "absoluteRR"} onSelect={() => updateLevel(index, { stopType: "absoluteRR" })}>移动到</StrategyRadio>
                <input className="strategy-num-input" inputMode="decimal" value={level.absoluteStop} onChange={(event) => updateLevel(index, { absoluteStop: decimalInput(event.target.value) })} />
                <span>R</span><span className="strategy-move-badge">一次</span>
              </div>
              <div className="strategy-radio-row">
                <StrategyRadio selected={level.stopType === "fixedRR"} onSelect={() => updateLevel(index, { stopType: "fixedRR" })}>当前浮盈 −</StrategyRadio>
                <input className="strategy-num-input" inputMode="decimal" value={level.trailingStop} onChange={(event) => updateLevel(index, { trailingStop: decimalInput(event.target.value) })} />
                <span>R</span><span className="strategy-move-badge">持续</span>
              </div>
            </div>}
          </div>;
        })}
      </div>
      {levels.length < 5 && <button type="button" className="strategy-add-level" onClick={() => { setLevels((current) => [...current, newStrategyLevel(String(current.length + 1))]); setNotice(""); }}><Plus size={14} />添加层级</button>}
      {notice && <p className="acct-notice">{notice}</p>}
      <footer><button type="button" className="trade-submit is-long" disabled={busy || !name.trim()} onClick={() => void save()}>{busy ? "保存中…" : "保存策略"}</button></footer>
    </div>
  </div>;
}

export function StrategyDialog({ open, onClose, onChanged }: { open: boolean; onClose: () => void; onChanged?: () => void }) {
  const tradeApi = useTradeApi();
  const [rows, setRows] = useState<StrategyRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<StrategyRow | null>(null);
  const [confirmUse, setConfirmUse] = useState<StrategyRow | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await tradeApi.strategyList() as StrategyRow[]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "读取策略失败");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setNotice("");
    void load();
  }, [open, load]);

  if (!open) return null;

  async function activate(row: StrategyRow) {
    setBusy(true);
    setNotice("");
    try {
      await tradeApi.strategySetActive(row.id);
      await load();
      onChanged?.();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "启用失败");
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: StrategyRow) {
    setBusy(true);
    setNotice("");
    try {
      await tradeApi.strategyDelete(row.id);
      await load();
      onChanged?.();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "删除失败");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="pg-confirm-backdrop" onClick={onClose}>
      <div className="pg-confirm acct-dialog acct-strategy-dialog" role="dialog" aria-modal="true" aria-label="止盈策略" onClick={(event) => event.stopPropagation()}>
        <header><strong>止盈策略</strong><button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button></header>
        <div className="acct-strategy-list">
          {rows.length === 0 && <p className="acct-muted">暂无策略，点击下方新建。</p>}
          {rows.map((row) => <article key={row.id} className={`acct-strategy-card${row.is_active ? " is-active" : ""}`} role="button" tabIndex={0} aria-label={`使用策略 ${row.name}`} onClick={() => { if (!row.is_active) setConfirmUse(row); }} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && !row.is_active) { event.preventDefault(); setConfirmUse(row); } }}>
            <header className="acct-strategy-card-head">
              <button type="button" className="acct-strategy-delete" aria-label={`删除策略 ${row.name}`} disabled={busy} onClick={(event) => { event.stopPropagation(); void remove(row); }}><Trash2 size={15} /></button>
              <strong>{row.name}</strong>
              {row.is_active && <em className="acct-current-chip">启用中</em>}
              <button type="button" className="acct-strategy-edit" aria-label={`编辑策略 ${row.name}`} disabled={busy} onClick={(event) => { event.stopPropagation(); setEditing(row); setEditorOpen(true); }}><Pencil size={15} /></button>
            </header>
            <div className="acct-strategy-card-levels">
              {row.levels?.length ? row.levels.map((level, index) => <span key={index}>{strategyLevelText(level, index)}</span>) : <span>暂无层级</span>}
            </div>
          </article>)}
        </div>
        {notice && <p className="acct-notice">{notice}</p>}
        <footer><button type="button" className="trade-submit is-long" onClick={() => { setEditing(null); setEditorOpen(true); }}>新建策略</button></footer>
      </div>
    </div>
    <StrategyEditorDialog open={editorOpen} row={editing} onClose={() => setEditorOpen(false)} onSaved={() => { setEditorOpen(false); void load(); onChanged?.(); }} />
    {confirmUse && <div className="pg-confirm-backdrop strategy-use-backdrop" onClick={() => setConfirmUse(null)}>
      <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="确认使用策略" onClick={(event) => event.stopPropagation()}>
        <header><strong>确认使用</strong><button type="button" aria-label="关闭" onClick={() => setConfirmUse(null)}><X size={15} /></button></header>
        <p>确定使用“{confirmUse.name}”策略吗？</p>
        <footer>
          <button type="button" onClick={() => setConfirmUse(null)}>取消</button>
          <button type="button" className="trade-submit is-long" disabled={busy} onClick={() => { const row = confirmUse; setConfirmUse(null); void activate(row); }}>确定</button>
        </footer>
      </div>
    </div>}
  </>;
}

export function AccountRow({ label, value, onClick, ariaLabel }: { label: string; value: string; onClick: () => void; ariaLabel: string }) {
  return <button type="button" className="pg-row acct-row acct-row-button" onClick={onClick} aria-label={ariaLabel}>
    <span>{label}</span>
    <span className="acct-row-value">
      <strong>{value}</strong>
      <ChevronRight size={13} aria-hidden="true" />
    </span>
  </button>;
}
