import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Copy, Info, KeyRound, Link2, RefreshCw, Unlink, X } from "lucide-react";
import { isBitgetSite } from "./lib/siteBrand";
import type { ApiInfo } from "./lib/tradeApi";
import { useTradeApi } from "./TradeModeContext";
import "./api-binding.css";

const whitelistIp = "8.216.45.0";

function WhitelistHint() {
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const address = useRef<HTMLElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(whitelistIp);
      setFeedback("已复制");
    } catch {
      if (address.current) window.getSelection()?.selectAllChildren(address.current);
      setFeedback("请手动复制");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFeedback(""), 2200);
  }

  return <aside className="api-whitelist" aria-label="IP 白名单说明">
    <span><Info size={14} aria-hidden />请务必在 API 设置中添加 IP 白名单：</span>
    <button type="button" aria-label="复制白名单 IP" title={`复制 ${whitelistIp}（东京服务器）`} onClick={copy}>
      <code ref={address}>{whitelistIp}</code>
      {feedback === "已复制" ? <Check size={14} /> : <Copy size={13} />}
    </button>
    <span className="api-copy-feedback" role="status">{feedback}</span>
  </aside>;
}

interface Props {
  // null is a confirmed empty binding. A failed read must not invite rebinding.
  api: ApiInfo | null | undefined;
  login: string;
  lead: boolean;
  mode?: "ordinary" | "equity";
  onRefresh: () => Promise<void>;
}

export function ApiBindingCard({ api, login, lead, mode = "ordinary", onRefresh }: Props) {
  const tradeApi = useTradeApi();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [alias, setAlias] = useState("");
  const [key, setKey] = useState("");
  const [secret, setSecret] = useState("");
  const confirm = useRef<HTMLDialogElement>(null);
  const platform = isBitgetSite() ? "Bitget" : "Binance";
  const status = api === undefined ? "读取失败" : !api ? "未绑定" : api.status === 1 ? "已绑定" : "连接异常";

  function reset() {
    setEditing(false);
    setAlias("");
    setKey("");
    setSecret("");
    setError("");
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "操作失败，请稍后重试"); }
    finally { setBusy(false); }
  }

  const ready = alias.trim() && key && secret;
  function bind(event: FormEvent) {
    event.preventDefault();
    if (!ready || api !== null) return;
    void run(async () => {
      await tradeApi.apiBind({ alias: alias.trim(), api_key: key, secret_key: secret });
      reset();
      await onRefresh();
    });
  }

  function unbind() {
    if (!api) return;
    void run(async () => {
      await tradeApi.apiUnbind();
      confirm.current?.close();
      await onRefresh();
    });
  }

  return <section className="pg-card api-card" aria-labelledby="api-card-title">
    <div className="api-heading">
      <h3 id="api-card-title"><KeyRound size={17} />API 绑定
        <span className="api-status" data-state={status}>{status}</span>
      </h3>
      {!isBitgetSite() && <WhitelistHint />}
    </div>
    <div className="api-summary">
      <dl className={api ? "api-details is-bound" : "api-details"}>
        <div><dt>登录账号</dt><dd title={login}>{login}</dd></div>
        <div><dt>交易类型</dt><dd>{platform} {lead ? "带单" : mode === "equity" ? "美股子账户合约" : "数字合约"}</dd></div>
        {api && <>
          <div><dt>API 别名</dt><dd title={api.alias}>{api.alias || "—"}</dd></div>
          <div><dt>API Key</dt><dd><code>{api.api_key_masked}</code></dd></div>
        </>}
      </dl>
      {api === undefined ? <button className="api-action" type="button" disabled={busy} onClick={() => void run(onRefresh)}>
        <RefreshCw size={14} className={busy ? "spin" : ""} />重新读取
      </button> : api ? <button className="api-action is-danger" type="button" disabled={busy}
        onClick={() => { setError(""); confirm.current?.showModal(); }}><Unlink size={14} />解除绑定</button>
        : !editing && <button className="api-action is-primary" type="button" disabled={busy} onClick={() => setEditing(true)}>
          <Link2 size={16} />绑定 API
        </button>}
    </div>
    {api?.status === 0 && <p className="api-message">请检查 API 权限、密钥和 IP 白名单。</p>}
    {editing && api === null && <form className="api-form" onSubmit={bind} autoComplete="off">
      <div className="api-fields">
        <label><span>API 别名</span><input autoFocus required maxLength={20} value={alias} placeholder={mode === "equity" ? "例如：美股子账户" : "例如：主账户"}
          disabled={busy} onChange={e => setAlias(e.target.value)} /></label>
        <label><span>API Key</span><input type="password" required autoComplete="new-password" value={key}
          placeholder={`输入 ${platform} API Key`} disabled={busy} onChange={e => setKey(e.target.value.trim())} /></label>
        <label><span>Secret Key</span><input type="password" required autoComplete="new-password" value={secret}
          placeholder="输入 Secret Key" disabled={busy} onChange={e => setSecret(e.target.value.trim())} /></label>
      </div>
      <div className="api-submit">
        <span>{mode === "equity" ? "请使用独立币安子账户且开启合约交易权限的 API Key（不可与数字货币共用同一 API）。" : "请使用已开启合约交易权限的 API Key。"}</span>
        <button type="button" className="api-action" disabled={busy} onClick={reset}>取消</button>
        <button type="submit" className="api-action is-primary" disabled={busy || !ready}>{busy ? "绑定中…" : "确认绑定"}</button>
      </div>
    </form>}
    {error && !api && <p className="api-message" role="alert">{error}</p>}
    <dialog ref={confirm} className="api-confirm pg-confirm" aria-labelledby="api-unbind-title"
      onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => setError("")}>
      <header><strong id="api-unbind-title">解除绑定</strong>
        <button type="button" disabled={busy} aria-label="关闭" onClick={() => confirm.current?.close()}><X size={15} /></button>
      </header>
      <p>确认解除「{api?.alias}」的 API 绑定？解除后将停止该账号的实盘交易和持仓保护。有持仓、挂单或未完成的资金归集时无法解除。</p>
      {error && api && <p className="api-message" role="alert">{error}</p>}
      <footer>
        <button type="button" autoFocus disabled={busy} onClick={() => confirm.current?.close()}>取消</button>
        <button type="button" className="is-danger" disabled={busy} onClick={unbind}>{busy ? "解除中…" : "确认解除"}</button>
      </footer>
    </dialog>
  </section>;
}
