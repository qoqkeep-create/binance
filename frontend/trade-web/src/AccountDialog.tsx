import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, Cloud, Eye, EyeOff, KeyRound, LogOut, RefreshCw, UserRound, X } from "lucide-react";
import { useAccount } from "./AccountProvider";
import { accountApi, AccountApiError } from "./lib/account";
import { SavedAccountList } from "./SavedAccountList";
import "./account.css";

type DialogMode = "login" | "register" | "reset";
const syncLabels = { "signed-out": "尚未登录", loading: "正在读取云端设置", syncing: "正在保存设置", saved: "云端已保存", error: "同步未完成" };

export function AccountControl() {
  const { user, hydrating, authPending, syncStatus, error, removeAccount, retrySync } = useAccount();
  const [mode, setMode] = useState<DialogMode | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogOpener = useRef<HTMLElement | null>(null);
  const lastUser = useRef(user?.id);

  useEffect(() => {
    if (user?.id && user.id !== lastUser.current) setMode(null);
    lastUser.current = user?.id;
    if (!user) setProfileOpen(false);
  }, [user]);

  useEffect(() => {
    if (!profileOpen) return;
    const outside = (event: PointerEvent) => { if (!menuRef.current?.contains(event.target as Node)) setProfileOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); setProfileOpen(false); triggerRef.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", outside); window.removeEventListener("keydown", key, true); };
  }, [profileOpen]);

  function openDialog(next: DialogMode) {
    dialogOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setMode(next);
  }

  return <>
    <div className="account-control" ref={menuRef}>
      {user ? <>
        <button ref={triggerRef} type="button" className="account-profile-trigger" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen} aria-controls="account-profile-panel" aria-label={`${user.displayName}，账户与云端设置`}>
          <span className="account-avatar">{user.displayName.slice(0, 1).toUpperCase()}</span><span className="account-trigger-name">{user.displayName}</span><span className={`account-sync-dot is-${syncStatus}`} /><ChevronDown size={12} />
        </button>
        {profileOpen && <section className="account-profile-panel" id="account-profile-panel" aria-label="账户与云端同步">
          <div className="account-profile-heading"><span className="account-avatar large">{user.displayName.slice(0, 1).toUpperCase()}</span><div><strong>{user.displayName}</strong><span>{user.email ?? `@${user.username}`}</span></div><span className="account-role">个人账户</span></div>
          <SavedAccountList onAdd={() => {
            setProfileOpen(false);
            dialogOpener.current = triggerRef.current;
            setMode("login");
          }} />
          <div className={`account-cloud-status is-${syncStatus}`} role="status"><Cloud size={15} /><span>{syncLabels[syncStatus]}</span>{syncStatus === "saved" && <Check size={13} />}{(syncStatus === "syncing" || syncStatus === "loading") && <RefreshCw size={12} className="spin" />}</div>
          {error && <div className="account-profile-error"><span>{error}</span><button type="button" onClick={retrySync} disabled={hydrating || authPending}><RefreshCw size={11} /> 重试同步</button></div>}
          {syncStatus === "error" && !error && <button className="account-retry-sync" type="button" onClick={retrySync}>重试同步 <RefreshCw size={12} /></button>}
          {logoutError && <div role="alert" className="account-profile-error">{logoutError}</div>}
          <button className="account-logout" type="button" disabled={authPending} onClick={() => { setLogoutError(""); void removeAccount(user.id).catch((e) => setLogoutError(e instanceof AccountApiError ? e.message : "退出未完成，请重试。")); }}><LogOut size={14} />退出当前账号</button>
        </section>}
      </> : <button ref={triggerRef} type="button" className="account-login-entry" onClick={() => openDialog("login")} aria-haspopup="dialog"><UserRound size={15} /><span>{hydrating ? "账户" : "登录 / 注册"}</span></button>}
    </div>
    {mode && <AccountDialog initialMode={mode} onClose={() => setMode(null)} returnFocusTo={dialogOpener.current} />}
  </>;
}

export function AccountSwitcherCard() {
  const [opener, setOpener] = useState<HTMLButtonElement | null>(null);
  return <>
    <SavedAccountList card onAdd={setOpener} />
    {opener && <AccountDialog initialMode="login" onClose={() => setOpener(null)} returnFocusTo={opener} />}
  </>;
}

export default function AccountDialog({ initialMode, onClose, returnFocusTo, presentation = "modal" }: { initialMode: DialogMode; onClose: () => void; returnFocusTo: HTMLElement | null; presentation?: "modal" | "page" }) {
  const { login, register, authPending, error: sessionError } = useAccount();
  const [mode, setMode] = useState(initialMode);
  const [identifier, setIdentifier] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = () => { if (!submitting && !authPending) onClose(); };
  const titleId = useId();
  const errorId = useId();
  const passwordId = useId();
  const busy = submitting || authPending;

  useEffect(() => {
    const background = document.getElementById("root");
    const wasInert = background?.inert ?? false;
    if (background) background.inert = true;
    inputRef.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onCloseRef.current();
      }
      if (event.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const outside = !dialogRef.current?.contains(document.activeElement);
        if (event.shiftKey && (document.activeElement === first || outside)) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || outside)) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", keydown, true);
    return () => {
      if (background) background.inert = wasInert;
      window.removeEventListener("keydown", keydown, true);
      if (returnFocusTo?.isConnected) returnFocusTo.focus();
    };
  }, []);

  function switchMode(next: DialogMode, nextNotice = "") {
    setMode(next);
    setError("");
    setNotice(nextNotice);
    setResetCode("");
    setPassword("");
    setConfirmation("");
    setShowPassword(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    const normalized = identifier.trim();
    if (mode === "reset") {
      const code = resetCode.replace(/\s+/g, "").toUpperCase();
      if (!normalized) { setError("请输入账户名。"); return; }
      if (!code || code.length < 6 || !/^[A-Z0-9]+$/.test(code)) { setError("请输入有效的 8 位字母数字确认码。"); return; }
      if ([...password].length < 8 || [...password].length > 128) { setError("新密码需要 8–128 个字符。"); return; }
      if (password !== confirmation) { setError("两次输入的新密码不一致。"); return; }
      setSubmitting(true);
      try {
        await accountApi.resetPasswordWithCode({
          account: normalized.toLowerCase(),
          code,
          newPassword: password,
          confirmPassword: confirmation,
        });
        switchMode("login", "密码已重置，请使用新密码登录。");
      } catch (err) {
        setError(err instanceof AccountApiError ? err.message : "密码重置失败，请检查网络后重试。");
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (!normalized || !password) { setError("请填写账户和密码。"); return; }
    if (mode === "register") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || normalized.length > 254) { setError("请输入有效的邮箱地址。"); return; }
      if ([...password].length < 8 || [...password].length > 128) { setError("密码需要 8–128 个字符。"); return; }
      if (password !== confirmation) { setError("两次输入的密码不一致。"); return; }
      if ([...displayName.trim()].length > 80) { setError("昵称最多 80 个字符。"); return; }
    }
    setSubmitting(true);
    try {
      if (mode === "register") await register({ email: normalized.toLowerCase(), password, ...(displayName.trim() ? { displayName: displayName.trim() } : {}) });
      else await login(normalized, password);
      setPassword("");
      setConfirmation("");
      onClose();
    } catch (error) { setError(error instanceof AccountApiError ? error.message : "暂时无法登录，请检查网络后重试。"); }
    finally { setSubmitting(false); }
  }

  const headingTitle = mode === "reset"
    ? "找回密码"
    : presentation === "modal"
      ? "新增账号"
      : mode === "login"
        ? "欢迎回来"
        : "创建个人账户";
  const headingSubtitle = mode === "reset"
    ? "输入账户名、管理员签发的 8 位确认码与两次相同的新密码（确认码 1 小时内有效，使用一次后作废）。"
    : presentation === "modal"
      ? "登录成功后切换到新账号，当前账号保留在本浏览器。"
      : mode === "login"
        ? "登录后，继续你的市场观察。"
        : "用邮箱注册，保存自己的页面偏好。";

  return createPortal(<div className={`account-modal-backdrop ${presentation === "page" ? "account-page-backdrop" : ""}`} onPointerDown={(event) => { if (!busy && presentation !== "page" && event.target === event.currentTarget) onClose(); }}>
    {presentation === "page" && <div className="account-page-brand" aria-hidden="true"><img className="account-page-logo" src={`${import.meta.env.BASE_URL}favicon.png`} alt="" /><div><strong>ORBITAL</strong><small>MARKET INTELLIGENCE</small></div></div>}
    <div className="account-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header className="account-dialog-heading"><div><span className="account-eyebrow">YOUR WORKSPACE</span><h2 id={titleId}>{headingTitle}</h2><p>{headingSubtitle}</p></div>{presentation !== "page" && <button type="button" className="account-modal-close" disabled={busy} onClick={onClose} aria-label="关闭账户窗口"><X size={18} /></button>}</header>
      {presentation === "page" && mode === "login" && <SavedAccountList />}
      {presentation === "page" && sessionError && <div role="alert" className="account-profile-error">{sessionError}</div>}
      {mode === "reset" ? (
        <div className="account-reset-back-row">
          <button type="button" className="account-text-link" onClick={() => switchMode("login")} disabled={busy}>
            <ArrowLeft size={13} /> 返回登录
          </button>
        </div>
      ) : (
        <div className="account-auth-tabs" role="tablist" aria-label="账户操作"><button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")} disabled={busy}>登录</button><button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "active" : ""} onClick={() => switchMode("register")} disabled={busy}>邮箱注册</button></div>
      )}
      <form onSubmit={submit} className="account-form" aria-describedby={error ? errorId : undefined}>
        <label><span>{mode === "reset" ? "账户名" : "邮箱"}</span><input ref={inputRef} type={mode === "register" ? "email" : "text"} value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete={mode === "register" ? "email" : "username"} placeholder={mode === "register" ? "you@example.com" : "输入账户邮箱"} maxLength={254} disabled={busy} required /></label>
        {mode === "reset" && (
          <label>
            <span>确认码 <small>8 位字母与数字 · 1 小时有效 · 单次使用</small></span>
            <input
              value={resetCode}
              onChange={(event) => setResetCode(event.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase())}
              autoComplete="one-time-code"
              placeholder="输入管理员签发的 8 位确认码"
              maxLength={16}
              className="account-reset-code-input"
              disabled={busy}
              required
            />
          </label>
        )}
        {mode === "register" && <label><span>昵称 <small>选填</small></span><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="nickname" placeholder="你希望显示的名字" maxLength={80} disabled={busy} /></label>}
        <div className="account-label-row">
          <label htmlFor={passwordId}><span>{mode === "reset" ? "新密码" : "密码"}</span></label>
          {mode === "login" && (
            <button type="button" className="account-text-link" onClick={() => switchMode("reset")} disabled={busy}>
              <KeyRound size={12} /> 找回密码
            </button>
          )}
        </div>
        <div className="account-password-field"><input id={passwordId} type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "login" ? "输入密码" : "至少 8 个字符"} maxLength={128} disabled={busy} required /><button type="button" aria-label={showPassword ? "隐藏密码" : "显示密码"} onClick={() => setShowPassword((show) => !show)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
        {(mode === "register" || mode === "reset") && <label><span>{mode === "reset" ? "确认新密码" : "确认密码"}</span><input type={showPassword ? "text" : "password"} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" placeholder={mode === "reset" ? "再次输入相同的新密码" : "再次输入密码"} maxLength={128} disabled={busy} required /></label>}
        {notice && <div className="account-form-notice" role="status"><CheckCircle2 size={14} /><span>{notice}</span></div>}
        {error && <div id={errorId} className="account-form-error" role="alert"><AlertCircle size={14} /><span>{error}</span></div>}
        <button className="account-submit" type="submit" disabled={busy}>{busy ? <><RefreshCw size={15} className="spin" /> 正在处理…</> : <>{mode === "login" ? "登录账户" : mode === "register" ? "注册并登录" : "确认重设密码"}<ArrowRight size={15} /></>}</button>
      </form>
      <p className="account-auth-note"><Cloud size={13} /><span>{mode === "reset" ? "确认码由管理员线下签发，仅可生效一次，重设后旧登录状态将自动失效。" : "登录状态会保存在本浏览器。请仅在个人设备上使用快捷切换。"}</span></p>
    </div>
  </div>, document.body);
}

export function AccountGate({ loading }: { loading: boolean }) {
  const [showForm, setShowForm] = useState(true);
  if (loading) return <div className="account-gate-loading" role="status"><img className="account-page-logo" src={`${import.meta.env.BASE_URL}favicon.png`} alt="" /><strong>正在检查账户会话</strong><small>准备你的市场观察台…</small></div>;
  if (showForm) return <AccountDialog initialMode="login" onClose={() => setShowForm(false)} returnFocusTo={null} presentation="page" />;
  return <>
    <div className="account-gate-backdrop"><div className="account-page-brand" aria-hidden="true"><img className="account-page-logo" src={`${import.meta.env.BASE_URL}favicon.png`} alt="" /><div><strong>ORBITAL</strong><small>MARKET INTELLIGENCE</small></div></div><div className="account-gate-copy"><span className="account-eyebrow">PRIVATE MARKET WORKSPACE</span><h1>登录后开始观察市场</h1><p>行情、合约分析和你的页面偏好都在同一个工作区中。</p><button type="button" className="account-gate-cta" onClick={() => setShowForm(true)}><UserRound size={16} /> 登录 / 注册</button></div><div className="account-gate-footer">安全会话 · 个人偏好云端保存 · 图表视图本地管理</div></div>
  </>;
}
