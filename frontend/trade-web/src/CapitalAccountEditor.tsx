import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { isBitgetSite } from "./lib/siteBrand";
import { useTradeApi } from "./TradeModeContext";
import type { CapitalPreview } from "./lib/capitalSweep";
import "./capital-details.css";

export function CapitalAccountEditor({ data, onClose, onSaved }: {
  data: CapitalPreview;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const tradeApi = useTradeApi();
  const [address, setAddress] = useState(data.destination_address ?? "");
  const [network, setNetwork] = useState(data.destination_network ?? "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const mounted = useRef(true);
  const submitting = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  const configured = !!data.destination_address;
  const master = data.account_type === "master";

  useEffect(() => {
    mounted.current = true;
    const previousFocus = document.activeElement;
    dialog.current?.focus();
    return () => {
      mounted.current = false;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  async function save(clear = false) {
    if (submitting.current || !master) return;
    if (!clear && (!address || !network)) { setNotice("请填写收款网络和充值地址。"); return; }
    submitting.current = true;
    setBusy(true);
    setNotice("");
    try {
      await tradeApi.saveCapitalAccount({ capital_collect_address: clear ? "" : address, capital_collect_network: clear ? "" : network });
      if (mounted.current) await onSaved();
    } catch (error) {
      if (mounted.current) setNotice(error instanceof Error ? error.message : "收款账号保存失败，请重试。");
    } finally {
      submitting.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void save();
  }

  return <div className="pg-confirm-backdrop capital-account-backdrop" onClick={() => { if (!busy) onClose(); }}>
    <div ref={dialog} className="pg-confirm capital-account-editor" role="dialog" aria-modal="true" aria-label="资金归集账号" tabIndex={-1}
      onClick={(event) => event.stopPropagation()} onKeyDown={(event) => {
        if (event.key === "Escape") { event.stopPropagation(); if (!busy) onClose(); }
        if (event.key === "Tab") {
          const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled)") ?? []);
          if (!controls.length) { event.preventDefault(); return; }
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
      }}>
      <header><strong>资金归集账号</strong><button type="button" aria-label="关闭收款账号设置" disabled={busy} onClick={onClose}><X size={16} /></button></header>
      {master ? <form className="capital-account-form" onSubmit={submit}>
        <p>填写目标主账户的 Spot 充值网络与地址。主账户通过 Spot 提现接口申请转出，是否内部到账及完成状态以交易所回执为准。</p>
        <label>收款网络<select aria-label="收款网络" value={network} disabled={busy} onChange={(event) => setNetwork(event.target.value)}>
          <option value="">请选择网络</option><option value="BSC">BSC（BEP20）</option><option value="TRX">TRX（TRC20）</option><option value="ETH">ETH（ERC20）</option>
        </select></label>
        <label>Spot 充值地址<input aria-label="Spot 充值地址" autoComplete="off" spellCheck={false} maxLength={128} placeholder="目标主账户 Spot 充值地址" value={address} disabled={busy} onChange={(event) => setAddress(event.target.value)} /></label>
        <div className="capital-account-help">仅支持 BSC（BEP20）、TRX（TRC20）、ETH（ERC20）。请使用{isBitgetSite() ? " Bitget " : "币安 "}Spot 充值页面显示的地址，并确认地址与所选网络一致。</div>
        {notice && <div className="capital-details-notice" role="alert">{notice}</div>}
        <footer><button type="button" disabled={busy} onClick={onClose}>取消</button>
          {configured && <button type="button" className="capital-clear" disabled={busy} onClick={() => void save(true)}>清除</button>}
          <button type="submit" className="is-long" disabled={busy || !address || !network}>{busy ? "保存中…" : "保存"}</button>
        </footer>
      </form> : <>
        <p className="capital-account-help">{data.account_type === "sub" ? "当前是子账户，资金将归集到该账户所属的主账户，无需配置归集账号。" : `暂时无法确认当前 ${isBitgetSite() ? "Bitget" : "Binance"} 账户类型，请刷新资金状态后重试。`}</p>
        <footer><button type="button" className="is-long" onClick={onClose}>知道了</button></footer>
      </>}
    </div>
  </div>;
}
