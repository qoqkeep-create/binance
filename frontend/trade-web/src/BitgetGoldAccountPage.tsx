import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ChevronRight, Copy, Info, KeyRound, Link2, RefreshCw, Unlink, X } from "lucide-react";
import { useAccount } from "./AccountProvider";
import { bitgetCfdApi, type GoldInstrument, type GoldStrategyRow, type GoldSummary } from "./lib/bitgetCfdApi";
import "./api-binding.css";

const WHITELIST_IP = "8.216.45.0";

function num(value: string | number | null | undefined, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function fmt(value: string | number | null | undefined, digits = 2): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function shortMode(mode: string | undefined): string {
  if (mode === "zero_fee") return "Zero-Fee";
  if (mode === "pro") return "Pro";
  return "ECN";
}

function GoldWhitelistHint() {
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const address = useRef<HTMLElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(WHITELIST_IP);
      setFeedback("已复制");
    } catch {
      if (address.current) window.getSelection()?.selectAllChildren(address.current);
      setFeedback("请手动复制");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFeedback(""), 2200);
  }

  return (
    <aside className="api-whitelist" aria-label="IP 白名单说明">
      <span><Info size={14} aria-hidden />请务必在 Bitget API 设置中添加 IP 白名单：</span>
      <button type="button" aria-label="复制白名单 IP" title={`复制 ${WHITELIST_IP}（东京服务器）`} onClick={copy}>
        <code ref={address}>{WHITELIST_IP}</code>
        {feedback === "已复制" ? <Check size={14} /> : <Copy size={13} />}
      </button>
      <span className="api-copy-feedback" role="status">{feedback}</span>
    </aside>
  );
}

export function BitgetGoldAccountPage({
  summary,
  instrument,
  activeStrategy,
  presetRisk,
  onRefresh,
  onOpenStopLoss,
  onOpenStrategy,
}: {
  summary: GoldSummary | null;
  instrument: GoldInstrument;
  activeStrategy: GoldStrategyRow | null;
  presetRisk: number;
  onRefresh: () => Promise<void>;
  onOpenStopLoss: () => void;
  onOpenStrategy: () => void;
}) {
  const { user } = useAccount();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [syncingSpec, setSyncingSpec] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [alias, setAlias] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const confirmRef = useRef<HTMLDialogElement>(null);

  const binding = summary?.binding ?? null;
  const bound = Boolean(binding?.bound);
  const fund = summary?.fund ?? null;
  const status = !summary ? "同步中" : bound ? "已绑定" : "未绑定";
  const login = user?.email || user?.displayName || "—";
  const maxLeverage = Math.max(1, num(instrument.leverage, 500));
  const contractSize = Math.max(1, num(instrument.contractSize, 100));

  function resetForm() {
    setEditing(false);
    setAlias("");
    setApiKey("");
    setSecretKey("");
    setPassphrase("");
    setError("");
  }

  const ready = Boolean(alias.trim() && apiKey && secretKey && passphrase);

  async function handleBind(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await bitgetCfdApi.bind({
        alias: alias.trim(),
        apiKey,
        secretKey,
        passphrase,
      });
      resetForm();
      await onRefresh();
      setNotice("Bitget 黄金 API 绑定成功，已同步合约规格与账户权益");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "绑定失败，请核对 API Key / Secret / Passphrase 与 IP 白名单");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnbind() {
    if (!bound || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await bitgetCfdApi.unbind();
      confirmRef.current?.close();
      await onRefresh();
      setNotice("已解除 Bitget 黄金 API 绑定");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "解除绑定失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  }

  async function handleSyncSpec() {
    if (!bound || syncingSpec) return;
    setSyncingSpec(true);
    setError("");
    setNotice("");
    try {
      await bitgetCfdApi.refreshBinding();
      await onRefresh();
      setNotice("已从 Bitget 重新同步黄金合约规格与最高杠杆");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "同步规格失败");
    } finally {
      setSyncingSpec(false);
    }
  }

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  const marginLevelNum = num(fund?.marginLevel, 0);

  return (
    <div className="pg-scroll">
      <div className="pg-wrap bg-gold-account">
        <header className="pg-head">
          <h2>账户</h2>
          <span className="pg-scope-badge is-gold">Bitget 黄金</span>
          <button
            type="button"
            className="pg-refresh"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            aria-label="刷新黄金账户"
          >
            <RefreshCw size={14} className={refreshing ? "spin" : ""} />
          </button>
        </header>

        <section className="pg-card pg-balance bg-gold-balance-card">
          <span>黄金账户权益 (USD)</span>
          <strong>{bound && fund ? `$${fmt(fund.equity)}` : "—"}</strong>
          <div className="pg-grid">
            <div>
              <span>账户余额</span>
              <strong>{bound && fund ? `$${fmt(fund.balance)}` : "—"}</strong>
            </div>
            <div>
              <span>实时浮盈亏</span>
              <strong className={bound && fund ? (num(fund.unrealizedPnl) >= 0 ? "up" : "down") : ""}>
                {bound && fund ? `${num(fund.unrealizedPnl) >= 0 ? "+" : ""}$${fmt(fund.unrealizedPnl)}` : "—"}
              </strong>
            </div>
            <div>
              <span>可用保证金</span>
              <strong>{bound && fund ? `$${fmt(fund.available)}` : "—"}</strong>
            </div>
            <div>
              <span>已用保证金</span>
              <strong>{bound && fund ? `$${fmt(fund.marginUsed)}` : "—"}</strong>
            </div>
            <div>
              <span>保证金率</span>
              <strong>{bound && marginLevelNum > 0 ? `${fmt(marginLevelNum, 1)}%` : "—"}</strong>
            </div>
            <div>
              <span>隔夜费</span>
              <strong>{bound && fund ? `$${fmt(fund.swap)}` : "—"}</strong>
            </div>
          </div>
          <div className="pg-row">
            <span>
              品种 {binding?.symbol || instrument.symbol} · 最高 {maxLeverage}x · {contractSize} oz/手
            </span>
            <button type="button" disabled={!bound || syncingSpec} onClick={() => void handleSyncSpec()}>
              {syncingSpec ? "同步中…" : "同步规格"}
            </button>
          </div>
        </section>

        <section className="pg-card api-card bg-gold-api-card" aria-labelledby="gold-api-card-title">
          <div className="api-heading">
            <h3 id="gold-api-card-title">
              <KeyRound size={17} />
              API 绑定
              <span className="api-status" data-state={status}>{status}</span>
            </h3>
            <GoldWhitelistHint />
          </div>
          <div className="api-summary">
            <dl className={bound ? "api-details is-bound" : "api-details"}>
              <div><dt>登录账号</dt><dd title={login}>{login}</dd></div>
              <div><dt>交易类型</dt><dd>Bitget 黄金 TradFi · {shortMode(binding?.accountMode)}</dd></div>
              {bound && binding && (
                <>
                  <div><dt>API 别名</dt><dd title={binding.alias}>{binding.alias || "—"}</dd></div>
                  <div><dt>API Key</dt><dd><code>{binding.apiKeyMasked}</code></dd></div>
                </>
              )}
            </dl>
            {bound ? (
              <button
                className="api-action is-danger"
                type="button"
                disabled={busy}
                onClick={() => { setError(""); confirmRef.current?.showModal(); }}
              >
                <Unlink size={14} />解除绑定
              </button>
            ) : (
              !editing && (
                <button
                  className="api-action is-primary"
                  type="button"
                  disabled={busy}
                  onClick={() => { setError(""); setEditing(true); }}
                >
                  <Link2 size={16} />绑定 API
                </button>
              )
            )}
          </div>

          {editing && !bound && (
            <form className="api-form" onSubmit={handleBind} autoComplete="off">
              <div className="api-fields bg-gold-api-fields">
                <label>
                  <span>API 别名</span>
                  <input
                    autoFocus
                    required
                    maxLength={20}
                    value={alias}
                    placeholder="例如：黄金主账户"
                    disabled={busy}
                    onChange={(e) => setAlias(e.target.value)}
                  />
                </label>
                <label>
                  <span>API Key</span>
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={apiKey}
                    placeholder="输入 Bitget API Key"
                    disabled={busy}
                    onChange={(e) => setApiKey(e.target.value.trim())}
                  />
                </label>
                <label>
                  <span>Secret Key</span>
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={secretKey}
                    placeholder="输入 Secret Key"
                    disabled={busy}
                    onChange={(e) => setSecretKey(e.target.value.trim())}
                  />
                </label>
                <label>
                  <span>Passphrase</span>
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={passphrase}
                    placeholder="输入 API Passphrase"
                    disabled={busy}
                    onChange={(e) => setPassphrase(e.target.value.trim())}
                  />
                </label>
              </div>
              <div className="api-submit">
                <span>请使用已开启 TradFi / CFD 交易权限的 Bitget API Key。</span>
                <button type="button" className="api-action" disabled={busy} onClick={resetForm}>
                  取消
                </button>
                <button type="submit" className="api-action is-primary" disabled={busy || !ready}>
                  {busy ? "绑定中…" : "确认绑定"}
                </button>
              </div>
            </form>
          )}

          {notice && <p className="bg-gold-account-notice" role="status">{notice}</p>}
          {error && !bound && <p className="api-message" role="alert">{error}</p>}

          <dialog
            ref={confirmRef}
            className="api-confirm pg-confirm"
            aria-labelledby="gold-api-unbind-title"
            onCancel={(e) => { if (busy) e.preventDefault(); }}
            onClose={() => setError("")}
          >
            <header>
              <strong id="gold-api-unbind-title">解除绑定</strong>
              <button type="button" disabled={busy} aria-label="关闭" onClick={() => confirmRef.current?.close()}>
                <X size={15} />
              </button>
            </header>
            <p>
              确认解除「{binding?.alias || "Bitget 黄金"}」的 API 绑定？解除后将停止黄金实盘交易与服务端自动止盈策略守护。
            </p>
            {error && bound && <p className="api-message" role="alert">{error}</p>}
            <footer>
              <button type="button" autoFocus disabled={busy} onClick={() => confirmRef.current?.close()}>
                取消
              </button>
              <button type="button" className="is-danger" disabled={busy} onClick={() => void handleUnbind()}>
                {busy ? "解除中…" : "确认解除"}
              </button>
            </footer>
          </dialog>
        </section>

        <section className="pg-card">
          <div className="pg-row acct-row">
            <span>止盈策略</span>
            <button type="button" onClick={onOpenStrategy} aria-label="查看黄金止盈策略">
              <strong>{activeStrategy ? activeStrategy.name : "未启用"}</strong>
              <ChevronRight size={15} />
            </button>
          </div>
        </section>

        <section className="pg-card">
          <div className="pg-row acct-row">
            <span>止损金额</span>
            <button type="button" onClick={onOpenStopLoss} aria-label="设定黄金止损金额">
              <strong>{fmt(presetRisk, 0)} USD</strong>
              <ChevronRight size={15} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
