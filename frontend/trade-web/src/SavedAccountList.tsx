import { useState } from "react";
import { ArrowLeftRight, ArrowRight, Check, Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { useAccount } from "./AccountProvider";
import { AccountApiError } from "./lib/account";

export function SavedAccountList({ onAdd, card = false }: {
  onAdd?: (trigger: HTMLButtonElement) => void;
  card?: boolean;
}) {
  const { user, accounts, authPending, removeAccount, switchAccount } = useAccount();
  const [confirm, setConfirm] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const busy = authPending || pending !== null;
  const ordered = [...accounts].sort((a, b) => Number(b.id === user?.id) - Number(a.id === user?.id));

  async function run(id: string, remove: boolean) {
    if (busy) return;
    setPending(id);
    setError("");
    try {
      await (remove ? removeAccount(id) : switchAccount(id));
      setConfirm(null);
    } catch (e) {
      setError(e instanceof AccountApiError ? e.message : "操作未完成，请检查网络后重试。");
    } finally { setPending(null); }
  }

  if (!onAdd && !accounts.length && !error) return null;
  return <section className={card ? "saved-accounts pg-card saved-card" : "saved-accounts"} aria-label="本机已登录账号">
    <div className="saved-heading">
      <strong>{card && <Users size={17} aria-hidden />}已登录账号 <small>{accounts.length}</small></strong>
      {onAdd && <button type="button" className="saved-add" disabled={busy} aria-haspopup="dialog"
        onClick={event => { setConfirm(null); setError(""); onAdd(event.currentTarget); }}><Plus size={14} />新增账号</button>}
    </div>
    <div className="saved-list">
      {ordered.map((account) => {
        const current = account.id === user?.id;
        const label = account.email || account.displayName;
        const showName = card && account.email && account.displayName && ![label, label.split("@")[0]].includes(account.displayName);
        return <div className="saved-entry" key={account.id}>
          <div className={`saved-row${current ? " is-current" : ""}`}>
            <button type="button" className="saved-switch" disabled={current || busy} aria-current={current || undefined}
              title={label} aria-label={`${current ? "当前账号" : "切换到"} ${label}`} onClick={() => void run(account.id, false)}>
              <span className="account-avatar">{account.displayName.slice(0, 1).toUpperCase()}</span>
              <span className="saved-identity">{label}
                {showName && <small>{account.displayName}</small>}
              </span>
              {pending === account.id ? <RefreshCw className="spin" size={13} /> : current
                ? <span className="saved-active"><Check size={12} />{card ? "当前账号" : "当前"}</span>
                : card ? <span className="saved-action"><ArrowLeftRight size={13} />切换账号</span>
                : <ArrowRight className="saved-arrow" size={14} />}
            </button>
            <button type="button" className="saved-remove" aria-label={`删除 ${label} 的登录状态`} title="删除登录状态"
              aria-expanded={confirm === account.id} disabled={busy} onClick={() => { setError(""); setConfirm(confirm === account.id ? null : account.id); }}>
              <Trash2 size={14} />
            </button>
          </div>
          {confirm === account.id && <div className="saved-confirm">
            <p>删除此账号在本浏览器的登录状态？{current && "当前页面将退出登录。"}账号、API 绑定和持仓保护均保留。</p>
            <div><button type="button" disabled={busy} onClick={() => setConfirm(null)}>取消</button>
              <button type="button" className="saved-delete" disabled={busy} onClick={() => void run(account.id, true)}>确认删除</button></div>
          </div>}
        </div>;
      })}
    </div>
    {error && <div className="account-profile-error" role="alert">{error}</div>}
  </section>;
}
