import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRightLeft, CheckCircle2, Plus, RefreshCw, Wallet, X } from "lucide-react";
import { useTradeApi } from "./TradeModeContext";
import { canExecuteCapital, capitalExecutionInput, capitalRequestID, clearCapitalRequest, formatCapitalAmount as money, isCapitalAction, maskCapitalAddress, pendingCapitalCollection, sumCapitalAmounts, type CapitalAction, type CapitalPreview } from "./lib/capitalSweep";
import { CapitalAccountEditor } from "./CapitalAccountEditor";
import { CapitalTransferHistory } from "./CapitalTransferHistory";
import { isBitgetSite } from "./lib/siteBrand";
import "./capital-sweep.css";

type Tab = "move" | "transfer" | "records";
const routes: Array<[CapitalAction, string]> = [["to_spot", "合约、资金 → 现货"], ["funding_to_futures", "资金 → 合约"], ["spot_to_futures", "现货 → 合约"]];
const errorText = (error: unknown) => error instanceof Error ? error.message : "资金服务连接失败，请重试。";
const memoryRequests = new Map<string, string>();
function requestStorage(): Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  try { return window.localStorage; } catch {
    return { getItem: (key) => memoryRequests.get(key) ?? null, setItem: (key, value) => { memoryRequests.set(key, value); }, removeItem: (key) => { memoryRequests.delete(key); } };
  }
}

export function CapitalSweepDialog({ scope, onClose, onUpdated }: { scope: string; onClose: () => void; onUpdated: () => void }) {
  const tradeApi = useTradeApi();
  const [tab, setTab] = useState<Tab>("move");
  const [direction, setDirection] = useState<CapitalAction>("to_spot");
  const [preview, setPreview] = useState<CapitalPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState(false);
  const [legacy, setLegacy] = useState(false);
  const [legacyBusy, setLegacyBusy] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const inFlight = useRef(false);
  const ids = useRef(new Map<CapitalAction, string>());
  const action: CapitalAction = tab === "transfer" ? "transfer" : direction;
  const pending = pendingCapitalCollection(preview);
  const locked = busy || submitted || !!pending;
  const completed = preview?.reason === "normalization_completed";
  const legacyPending = !!pending && !pending.operation;
  const closeLocked = busy || legacyBusy;

  useEffect(() => {
    alive.current = true;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => { alive.current = false; previous?.focus(); };
  }, []);

  const apply = useCallback((result: CapitalPreview) => {
    setPreview((old) => ({ ...(old?.operation === result.operation ? old : null), ...result,
      reason: result.reason, plan_changed: result.plan_changed, pending_collection: result.pending_collection,
      collection_error: result.collection_error, message: result.message }));
    const original = pendingCapitalCollection(result);
    if (original && isCapitalAction(original.operation)) {
      if (original.operation === "transfer") setTab("transfer");
      else { setTab("move"); setDirection(original.operation); }
    }
    setNotice(result.plan_changed ? "余额或收款设置已变化，请核对最新金额后再次确认。" : result.message || result.collection_error || "");
  }, []);

  useEffect(() => {
    if (tab === "records" || legacy) return;
    const controller = new AbortController();
    setLoading(true);
    setNotice("");
    tradeApi.capitalWalletPrecheck(action, controller.signal).then((result) => {
      if (!controller.signal.aborted) apply(result);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { setNotice(errorText(error)); setPreview((old) => pendingCapitalCollection(old) ? old : null); }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [scope, tab, action, revision, legacy, apply]);

  function selectTab(next: Tab) {
    if (locked || next === tab) return;
    setTab(next); setPreview(null); setNotice("");
  }

  async function execute() {
    if (!preview || loading || inFlight.current || !canExecuteCapital(preview, action)) return;
    // Persist before sending. A timeout retains this exact ID and the reviewed plan.
    let id = ids.current.get(action);
    if (!id) { id = capitalRequestID(requestStorage(), scope, action); ids.current.set(action, id); }
    const input = capitalExecutionInput(preview, action, id);
    inFlight.current = true;
    setBusy(true); setSubmitted(true); setNotice("");
    try {
      const result = await tradeApi.capitalWalletExecute(input);
      if (!alive.current) return;
      apply(result);
      if (!pendingCapitalCollection(result)) {
        clearCapitalRequest(requestStorage(), scope, action);
        ids.current.delete(action);
        setSubmitted(false);
      }
      onUpdated();
    } catch (error) {
      if (alive.current) setNotice(`${errorText(error)}。结果尚未确认，请核对 / 继续原操作；重试沿用原请求编号。`);
    } finally {
      inFlight.current = false;
      if (alive.current) setBusy(false);
    }
  }

  const source = direction === "to_spot" ? "合约、资金" : direction === "funding_to_futures" ? "资金" : "现货";
  const destination = direction === "to_spot" ? "现货" : "合约";
  const sourceBalance = direction === "to_spot" ? sumCapitalAmounts([preview?.futures_balance, preview?.funding_available]) : direction === "funding_to_futures" ? preview?.funding_available : preview?.spot_available;
  const destinationBalance = direction === "to_spot" ? preview?.spot_available : preview?.futures_balance;
  const unavailable = !loading && !busy && !completed && !pending && preview && !canExecuteCapital(preview, action);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape" && !closeLocked && !editor) { event.stopPropagation(); onClose(); }
    if (event.key !== "Tab" || editor) return;
    const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),input:not(:disabled),[tabindex="0"]') ?? []).filter((item) => item.getClientRects().length);
    const first = controls[0]; const last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }

  return <div className="pg-confirm-backdrop capital-backdrop" onClick={() => { if (!closeLocked && !editor) onClose(); }}>
    <div ref={dialog} className="pg-confirm capital-dialog" role="dialog" aria-modal="true" aria-labelledby="capital-title" tabIndex={-1} onClick={(event) => event.stopPropagation()} onKeyDown={onKeyDown}>
      <header className="capital-heading"><div><Wallet size={18} /><strong id="capital-title">资金归集</strong></div><button type="button" aria-label="关闭资金归集" disabled={closeLocked} onClick={onClose}><X size={18} /></button></header>
      {legacy ? <LegacyCollection onBusy={setLegacyBusy} onUpdated={onUpdated} onBack={() => { setLegacy(false); setRevision((old) => old + 1); }} /> : <>
        <div className="pg-tabs capital-tabs" role="tablist" aria-label="资金功能">{([["move", "划转"], ["transfer", "转账"], ["records", "记录"]] as const).map(([value, label]) => <button type="button" role="tab" key={value} aria-selected={tab === value} aria-controls="capital-content" className={tab === value ? "active" : ""} disabled={locked} onClick={() => selectTab(value)}>{label}</button>)}</div>
        <div id="capital-content" className="capital-body" role="tabpanel" aria-label={tab === "move" ? "划转" : tab === "transfer" ? "转账" : "记录"}>
          {tab === "records" ? <CapitalTransferHistory scope={scope} /> : <>
            {tab === "move" ? <div className="capital-columns">
              <section className="capital-card"><div className="capital-section-head"><strong>划转账户</strong><button type="button" className="capital-text-button" disabled={busy || loading || locked} onClick={() => setRevision((old) => old + 1)}><RefreshCw size={13} />刷新</button></div>
                <label className="capital-route-select"><span>划转方向</span><select aria-label="划转方向" value={direction} disabled={locked} onChange={(event) => { setDirection(event.target.value as CapitalAction); setPreview(null); }}>{routes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <div className="capital-wallet-row"><span>{source}</span><strong>{money(sourceBalance)} <small>USDT</small></strong></div>
                <div className="capital-route-arrow"><ArrowDown size={16} /><span>划转</span></div>
                <div className="capital-wallet-row"><span>{destination}</span><strong>{money(destinationBalance)} <small>USDT</small></strong></div>
              </section>
              <section className="capital-card capital-amount-card"><span>{unavailable ? "不可划转" : "划转金额"}</span><strong className="capital-amount">{money(legacyPending ? pending?.transfer_amount : preview?.operation_amount)}<small>USDT</small></strong>
                {unavailable && <p>{preview.message || (preview.status === "blocked" ? "当前账户状态不支持划转，请刷新后重试。" : direction === "to_spot" ? "合约余额未超过保留上限，资金账户暂无可划转余额。" : "合约已达保留上限或来源账户暂无可划转余额。")}</p>}
                <div className="capital-cap">合约资金上限 {money(preview?.maximum_futures_balance ?? "5000", 0)} USDT</div>
              </section>
            </div> : <>
              <section className="capital-card"><MoneyRow label="现货账户" value={preview?.spot_available} /><MoneyRow label="本次转出金额" value={preview?.operation_amount} emphasis /></section>
              <section className="capital-card"><div className="capital-section-head"><strong>收款账号</strong>{preview?.account_type === "master" && preview.destination_address && <button type="button" className="capital-text-button" disabled={locked || loading} onClick={() => setEditor(true)}>管理</button>}</div>
                {preview?.account_type === "master" && !preview.destination_address ? <button type="button" className="capital-add-account" disabled={locked || loading} onClick={() => setEditor(true)}><Plus size={22} /><strong>添加收款账号</strong><span>设置收款网络与地址</span></button> : <div className="capital-recipient"><Wallet size={20} /><div><strong>{preview?.account_type === "sub" ? "所属主账户" : preview?.account_type === "master" ? `${preview.destination_network || "--"} · USDT` : loading ? "正在读取收款账号…" : "暂无法读取收款账号"}</strong><span>{preview?.account_type === "sub" ? (isBitgetSite() ? "Bitget 站内 · 自动识别所属账号" : "币安站内 · 自动识别所属账号") : preview?.account_type === "master" ? maskCapitalAddress(preview.destination_address || "") : "请重新打开资金面板后重试"}</span></div></div>}
              </section>
              <p className="capital-help">转出金额按现货可用余额计算。子账户转至所属主账户；主账户按设置的网络和地址转出，以交易所最终回执为准。</p>
              {!loading && preview?.status === "ready" && !completed && <p className="capital-help">暂无可转出的现货资金</p>}
            </>}
            {loading && <div className="capital-status" role="status"><RefreshCw size={14} className="spin" />正在读取资金状态…</div>}
            {busy && <div className="capital-status" role="status"><RefreshCw size={14} className="spin" />正在提交，请稍候…</div>}
            {completed && <div className="capital-success" role="status"><CheckCircle2 size={17} />本次操作已完成</div>}
            {!!pending && <p className="capital-help">存在待核对的原操作，请继续核对该笔流水，确认期间不会新建另一笔操作。</p>}
            {notice && <p className="capital-notice" role="status">{notice}</p>}
          </>}
        </div>
        {tab !== "records" && <footer className="capital-footer"><span><ArrowRightLeft size={13} />{pending || submitted ? "继续核对原操作" : "金额以本次服务端预检为准"}</span><button type="button" className="trade-submit is-long" disabled={busy || loading || (!completed && !legacyPending && !canExecuteCapital(preview, action))} onClick={() => { if (completed) onClose(); else if (legacyPending) setLegacy(true); else void execute(); }}>{busy ? "处理中…" : completed ? "完成" : legacyPending ? "核对之前的归集" : pending || submitted ? "核对 / 继续原操作" : tab === "transfer" ? "确认转账" : "确认划转"}</button></footer>}
      </>}
    </div>
    {editor && preview && <CapitalAccountEditor data={preview} onClose={() => setEditor(false)} onSaved={() => { setEditor(false); setRevision((old) => old + 1); }} />}
  </div>;
}

function MoneyRow({ label, value, emphasis = false }: { label: string; value?: string; emphasis?: boolean }) {
  return <div className={`capital-money-row${emphasis ? " is-emphasis" : ""}`}><span>{label}</span><strong>{money(value)} <small>USDT</small></strong></div>;
}

/** Compatibility view: follow only the frozen legacy journal, never a new wallet action. */
function LegacyCollection({ onBack, onBusy, onUpdated }: { onBack: () => void; onBusy: (busy: boolean) => void; onUpdated: () => void }) {
  const tradeApi = useTradeApi();
  const [preview, setPreview] = useState<CapitalPreview | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const controller = useRef(new AbortController());
  const running = useRef(false);
  const pending = pendingCapitalCollection(preview);
  const collection = pending ?? preview;

  useEffect(() => {
    const abort = new AbortController(); controller.current = abort;
    tradeApi.capitalPrecheck(abort.signal).then((result) => { if (!abort.signal.aborted) setPreview(result); }).catch((error) => { if (!abort.signal.aborted) setNotice(errorText(error)); });
    return () => { abort.abort(); };
  }, []);

  async function reconcile() {
    if (running.current || !pending?.collection_id || pending.operation) return;
    const id = pending.collection_id;
    running.current = true; setBusy(true); onBusy(true); setConfirm(false); setNotice("");
    try {
      for (const delay of [0, 2, 5, 10, 20, 30, 30, 30]) {
        if (delay) await new Promise<void>((resolve) => {
          const signal = controller.current.signal;
          const finish = () => { window.clearTimeout(timer); signal.removeEventListener("abort", finish); resolve(); };
          const timer = window.setTimeout(finish, delay * 1000);
          signal.addEventListener("abort", finish, { once: true });
        });
        if (controller.current.signal.aborted) return;
        try {
          const result = await tradeApi.capitalNormalize({ expected_status: "collection_pending", purpose: "manual_sweep", collection_id: id });
          if (controller.current.signal.aborted) return;
          setPreview((old) => ({ ...old, ...result })); setNotice(result.message || result.collection_error || "");
          if (result.status !== "collection_pending") { onUpdated(); return; }
          if (result.collection_id !== id) { setNotice("流水已变化，请重新检查资金状态。"); return; }
        } catch (error) { if (!controller.current.signal.aborted) setNotice(`${errorText(error)}。原流水仍待核对。`); }
      }
      if (!controller.current.signal.aborted) setNotice("归集仍在确认，请稍后继续核对同一流水。");
    } finally { running.current = false; if (!controller.current.signal.aborted) { setBusy(false); onBusy(false); } }
  }

  const steps: Array<[string, keyof CapitalPreview]> = [["资金 → 合约", "funding_to_futures"], ["现货 → 合约", "spot_to_futures"], ["合约 → 现货", "futures_collect"], ["资金 → 现货", "funding_collect"], ["现货 → 主账户", "transfer_amount"]];
  return <>
    <div className="capital-body"><button type="button" className="capital-text-button" disabled={busy} onClick={onBack}><ArrowLeft size={14} />返回资金归集</button><h3>核对之前的归集</h3>
      {!preview ? <p className="capital-help">正在读取原流水…</p> : <section className="capital-card"><MoneyRow label="开仓最低线" value={preview.minimum_open_balance ?? preview.refill_trigger} /><MoneyRow label="合约最高保留" value={preview.maximum_futures_balance ?? preview.upper_limit ?? preview.target} /><MoneyRow label="合约余额" value={preview.futures_balance} />{steps.filter(([, key]) => typeof collection?.[key] === "string" && /[1-9]/.test(String(collection[key]))).map(([label, key]) => <MoneyRow key={key} label={label} value={collection?.[key] as string} />)}
        {collection?.destination_address && <div className="capital-legacy-address"><span>目标 Spot 地址 · {collection.destination_network}</span><strong>{collection.destination_address}</strong></div>}
      </section>}
      {preview?.reason === "normalization_completed" && <div className="capital-success"><CheckCircle2 size={16} />本次资金调整已完成</div>}
      {notice && <p className="capital-notice" role="status">{notice}</p>}
      {confirm && <div className="capital-card"><strong>确认核对原归集流水？</strong><p className="capital-help">请核对上方金额、网络与目标地址。将沿用原流水编号继续检查和完成该笔归集。</p><div className="capital-confirm-actions"><button type="button" onClick={() => setConfirm(false)}>取消</button><button type="button" className="trade-submit is-long" onClick={() => void reconcile()}>继续核对</button></div></div>}
    </div>
    <footer className="capital-footer"><span>原流水编号：{collection?.collection_id ?? "--"}</span><button type="button" className="trade-submit is-long" disabled={busy || !pending?.collection_id || !!pending.operation} onClick={() => setConfirm(true)}>{busy ? "正在核对…" : "重新确认结果"}</button></footer>
  </>;
}
