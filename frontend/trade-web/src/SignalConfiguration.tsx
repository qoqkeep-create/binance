import { signalRule, SIGNAL_INTERVAL_LABEL, SIGNAL_INTERVALS } from "./lib/signals";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, CheckCircle2, FolderPlus, Globe, LockKeyhole, PhoneCall, Plus, RefreshCw, Settings2, Smartphone, X } from "lucide-react";
import {
  DEFAULT_SYMBOL_GROUP_ID,
  fixedSignalPeriods,
  isValidEchobellUrl,
  resolveSignalGroupLabel,
  type SignalNotificationConfig,
  type SignalTargetGroup,
} from "./lib/signalConfig";
import { useSignalDetection } from "./useSignalDetection";
import { accountApi } from "./lib/account";
import SignalSymbolGroupsDialog from "./SignalSymbolGroupsDialog";
import "./signal-configuration.css";

const PERIODS = SIGNAL_INTERVALS.map((value) => ({ value, label: SIGNAL_INTERVAL_LABEL[value] }));

const MARKET_TARGET_GROUPS = ["watchlist", "top20", "gainers", "losers"] as const;

const priceFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function formatPrice(value: number) {
  if (value <= 0) return "—";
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
    notifications,
    updateConfig,
    updateNotifications,
    removeSymbolFromGroup,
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
  const rule = signalRule(signalType);
  const selectedPeriods = PERIODS.filter((period) => config.intervals.includes(period.value));

  const targetOptions = useMemo(() => {
    const customAndDefault = symbolGroups.map((group) => ({
      value: group.id as SignalTargetGroup,
      label: group.name,
      meta: `${group.symbols.length} 币`,
      section: "我的分组" as const,
    }));
    const market = MARKET_TARGET_GROUPS.map((group) => ({
      value: group as SignalTargetGroup,
      label: resolveSignalGroupLabel(group, symbolGroups),
      meta: undefined,
      section: "自选榜单" as const,
    }));
    return [...customAndDefault, ...market];
  }, [symbolGroups]);

  return <section className="signal-configuration" aria-label="信号配置">
    <div className="signal-config-periods">
      <div className="signal-config-period-controls">
        <h2>信号周期</h2>
        <div className="signal-config-selected-periods" aria-label="已配置检测周期">
          {selectedPeriods.map((period) => <span className="signal-config-period" key={period.value}>{period.label}</span>)}
          <button className="signal-config-add" type="button" aria-label={fixed ? "查看规则固定周期" : "设置检测周期"} title={fixed ? "查看规则固定周期" : "设置检测周期"} aria-haspopup="dialog" onClick={() => setDialog({ kind: "periods" })}>
            {fixed ? <LockKeyhole size={13} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
    {fixed && (
      <section className="signal-config-desc-section" aria-label="信号说明">
        <h3>信号说明</h3>
        <div className="signal-config-desc-card">
          <p className="signal-config-desc-trigger">{rule.trigger}</p>
          <div className="signal-config-desc-grid">
            <div className="signal-config-desc-item is-long">
              <span className="signal-config-desc-badge">做多</span>
              <p>{rule.long}</p>
            </div>
            <div className="signal-config-desc-item is-short">
              <span className="signal-config-desc-badge">做空</span>
              <p>{rule.short}</p>
            </div>
          </div>
          <p className="signal-config-desc-note">{rule.note}</p>
        </div>
      </section>
    )}
    <SignalNotificationSection notifications={notifications} onUpdate={updateNotifications} />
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
              {!group.loading && !group.error && group.rows.map((row) => <div className="signal-config-market-row" key={row.symbol}>
                <button type="button" className="signal-config-market" aria-label={`${row.symbol}，查看 K 线`} onClick={() => onOpenSymbol(row.symbol, selectedPeriods[0]?.value ?? "15m")}>
                  <span className="signal-config-symbol"><strong>{row.baseAsset}<small>/USDT</small></strong></span>
                  <span className="signal-config-quote"><strong>{formatPrice(row.lastPrice)}</strong><small className={row.priceChangePercent >= 0 ? "positive" : "negative"}>{formatChange(row.priceChangePercent)}</small></span>
                </button>
                <button
                  type="button"
                  className="signal-config-market-remove"
                  aria-label={`从${group.label}移除 ${row.symbol}`}
                  title={`从${group.label}移除`}
                  onClick={() => removeSymbolFromGroup(group.id, row.symbol)}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </div>)}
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

function SignalNotificationSection({ notifications, onUpdate }: {
  notifications: SignalNotificationConfig;
  onUpdate: (patch: Partial<SignalNotificationConfig>) => void;
}) {
  const [configChannel, setConfigChannel] = useState<"message" | "call" | null>(null);
  const [messageCooldown, setMessageCooldown] = useState(0);
  const [callCooldown, setCallCooldown] = useState(0);
  const [messageTesting, setMessageTesting] = useState(false);
  const [callTesting, setCallTesting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (messageCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setMessageCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [messageCooldown > 0]);

  useEffect(() => {
    if (callCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCallCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callCooldown > 0]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const messageConfigured = isValidEchobellUrl(notifications.echobellMessageUrl);
  const callConfigured = isValidEchobellUrl(notifications.echobellCallUrl);

  const sendTest = async (channel: "message" | "call") => {
    const url = (channel === "message" ? notifications.echobellMessageUrl : notifications.echobellCallUrl).trim();
    const label = channel === "message" ? "EchoBell 消息通知" : "EchoBell 语音电话";
    if (!isValidEchobellUrl(url)) {
      setConfigChannel(channel);
      return;
    }
    const setCooldown = channel === "message" ? setMessageCooldown : setCallCooldown;
    const setTesting = channel === "message" ? setMessageTesting : setCallTesting;
    setStatusMessage(null);
    setCooldown(10);
    setTesting(true);
    try {
      await accountApi.testEchobell(channel, url);
      setStatusMessage({ kind: "ok", text: `${label}测试通知已发送` });
    } catch (cause: unknown) {
      setStatusMessage({ kind: "err", text: cause instanceof Error ? cause.message : `${label}测试发送失败` });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="signal-config-notify" aria-label="通知方式">
      <div className="signal-config-notify-head">
        <h3>通知方式</h3>
        {statusMessage && (
          <span
            className={`signal-config-notify-toast ${statusMessage.kind === "ok" ? "is-ok" : "is-err"}`}
            role={statusMessage.kind === "err" ? "alert" : "status"}
          >
            {statusMessage.text}
          </span>
        )}
      </div>
      <div className="signal-config-notify-grid">
        <div className="signal-config-notify-tile" title="信号触发时推送至已登录的 iOS App（默认开启）">
          <div className="signal-config-notify-tile-main">
            <span className="signal-config-notify-icon"><Smartphone size={14} aria-hidden="true" /></span>
            <span className="signal-config-notify-title">App 通知</span>
          </div>
          <button
            type="button"
            role="switch"
            className={`signal-config-switch${notifications.app ? " is-on" : ""}`}
            aria-checked={notifications.app}
            aria-label="开启或关闭 App 通知"
            onClick={() => onUpdate({ app: !notifications.app })}
          >
            <span className="signal-config-switch-thumb" />
          </button>
        </div>

        <div className="signal-config-notify-tile" title="信号触发时在当前浏览器弹出系统通知（默认开启）">
          <div className="signal-config-notify-tile-main">
            <span className="signal-config-notify-icon"><Globe size={14} aria-hidden="true" /></span>
            <span className="signal-config-notify-title">Web 通知</span>
          </div>
          <button
            type="button"
            role="switch"
            className={`signal-config-switch${notifications.web ? " is-on" : ""}`}
            aria-checked={notifications.web}
            aria-label="开启或关闭 Web 通知"
            onClick={() => onUpdate({ web: !notifications.web })}
          >
            <span className="signal-config-switch-thumb" />
          </button>
        </div>

        <div className="signal-config-notify-tile is-echobell" title="通过 EchoBell 消息频道 Webhook 推送文本通知">
          <div className="signal-config-notify-tile-main">
            <span className="signal-config-notify-icon"><Bell size={14} aria-hidden="true" /></span>
            <div className="signal-config-notify-meta">
              <span className="signal-config-notify-title">EchoBell 消息通知</span>
              <button
                type="button"
                className={`signal-config-echobell-state${messageConfigured ? " is-configured" : ""}`}
                onClick={() => setConfigChannel("message")}
                title={messageConfigured ? "点击修改 EchoBell 消息 Webhook 地址" : "点击配置 EchoBell 消息 Webhook 地址"}
              >
                {messageConfigured
                  ? <><CheckCircle2 size={11} aria-hidden="true" /><span>已配置</span></>
                  : <><Settings2 size={11} aria-hidden="true" /><span>未配置</span></>}
              </button>
            </div>
          </div>
          <div className="signal-config-notify-controls">
            <button
              type="button"
              className="signal-config-test-btn"
              disabled={!messageConfigured || messageTesting || messageCooldown > 0}
              title={messageConfigured ? "发送一条 EchoBell 消息测试通知（10 秒内限发一次）" : "请先配置 EchoBell 消息 Webhook 地址"}
              onClick={() => void sendTest("message")}
            >
              {messageCooldown > 0 ? `${messageCooldown}s` : messageTesting ? "发送中" : "测试"}
            </button>
            <button
              type="button"
              role="switch"
              className={`signal-config-switch${notifications.echobellMessageEnabled && messageConfigured ? " is-on" : ""}`}
              aria-checked={notifications.echobellMessageEnabled && messageConfigured}
              aria-label="开启或关闭 EchoBell 消息通知"
              title={messageConfigured ? "切换 EchoBell 消息通知开关" : "点击配置 EchoBell 消息 Webhook 地址"}
              onClick={() => {
                if (!messageConfigured) { setConfigChannel("message"); return; }
                onUpdate({ echobellMessageEnabled: !notifications.echobellMessageEnabled });
              }}
            >
              <span className="signal-config-switch-thumb" />
            </button>
          </div>
        </div>

        <div className="signal-config-notify-tile is-echobell" title="通过 EchoBell 语音频道 Webhook 触发语音电话提醒">
          <div className="signal-config-notify-tile-main">
            <span className="signal-config-notify-icon"><PhoneCall size={14} aria-hidden="true" /></span>
            <div className="signal-config-notify-meta">
              <span className="signal-config-notify-title">EchoBell 语音电话</span>
              <button
                type="button"
                className={`signal-config-echobell-state${callConfigured ? " is-configured" : ""}`}
                onClick={() => setConfigChannel("call")}
                title={callConfigured ? "点击修改 EchoBell 语音电话 Webhook 地址" : "点击配置 EchoBell 语音电话 Webhook 地址"}
              >
                {callConfigured
                  ? <><CheckCircle2 size={11} aria-hidden="true" /><span>已配置</span></>
                  : <><Settings2 size={11} aria-hidden="true" /><span>未配置</span></>}
              </button>
            </div>
          </div>
          <div className="signal-config-notify-controls">
            <button
              type="button"
              className="signal-config-test-btn"
              disabled={!callConfigured || callTesting || callCooldown > 0}
              title={callConfigured ? "发送一条 EchoBell 语音电话测试通知（10 秒内限发一次）" : "请先配置 EchoBell 语音电话 Webhook 地址"}
              onClick={() => void sendTest("call")}
            >
              {callCooldown > 0 ? `${callCooldown}s` : callTesting ? "发送中" : "测试"}
            </button>
            <button
              type="button"
              role="switch"
              className={`signal-config-switch${notifications.echobellCallEnabled && callConfigured ? " is-on" : ""}`}
              aria-checked={notifications.echobellCallEnabled && callConfigured}
              aria-label="开启或关闭 EchoBell 语音电话"
              title={callConfigured ? "切换 EchoBell 语音电话开关" : "点击配置 EchoBell 语音电话 Webhook 地址"}
              onClick={() => {
                if (!callConfigured) { setConfigChannel("call"); return; }
                onUpdate({ echobellCallEnabled: !notifications.echobellCallEnabled });
              }}
            >
              <span className="signal-config-switch-thumb" />
            </button>
          </div>
        </div>
      </div>
      {configChannel && (
        <EchobellConfigDialog
          channel={configChannel}
          initialUrl={configChannel === "message" ? notifications.echobellMessageUrl : notifications.echobellCallUrl}
          onSave={(url) => {
            if (configChannel === "message") {
              onUpdate({
                echobellMessageUrl: url,
                ...(url ? {} : { echobellMessageEnabled: false }),
              });
            } else {
              onUpdate({
                echobellCallUrl: url,
                ...(url ? {} : { echobellCallEnabled: false }),
              });
            }
            setConfigChannel(null);
          }}
          onClose={() => setConfigChannel(null)}
        />
      )}
    </section>
  );
}

function EchobellConfigDialog({ channel, initialUrl, onSave, onClose }: {
  channel: "message" | "call";
  initialUrl: string;
  onSave: (url: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    inputRef.current?.focus();
    return () => dialog?.close();
  }, []);

  const title = channel === "message" ? "配置 EchoBell 消息通知" : "配置 EchoBell 语音电话";
  const desc = channel === "message"
    ? "请输入 EchoBell 消息频道的 Webhook 地址（配置后需在列表中手动打开开关启用）。"
    : "请输入 EchoBell 语音频道的 Webhook 地址（配置后需在列表中手动打开开关启用）。";

  const submit = () => {
    const trimmed = url.trim();
    if (trimmed && !isValidEchobellUrl(trimmed)) {
      setError("地址须为 https://hook.echobell.one/t/... 格式");
      return;
    }
    onSave(trimmed);
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      className="signal-selection-dialog signal-echobell-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}
    >
      <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <header>
          <h2 id={titleId}>{title}</h2>
          <button className="signal-selection-close" type="button" aria-label="关闭 EchoBell 配置" onClick={onClose}>
            <X size={17} aria-hidden="true" />
          </button>
        </header>
        <div className="signal-echobell-dialog-body">
          <p className="signal-echobell-dialog-desc">{desc}</p>
          <label className="signal-echobell-dialog-label" htmlFor="echobell-dialog-input">Webhook 地址</label>
          <input
            ref={inputRef}
            id="echobell-dialog-input"
            type="url"
            value={url}
            maxLength={256}
            placeholder="https://hook.echobell.one/t/..."
            autoComplete="off"
            spellCheck={false}
            aria-invalid={error !== null}
            onChange={(event) => {
              setUrl(event.currentTarget.value);
              if (error) setError(null);
            }}
          />
          {error && <p className="signal-echobell-err" role="alert">{error}</p>}
        </div>
        <footer>
          {initialUrl && (
            <button
              type="button"
              className="signal-echobell-clear"
              onClick={() => onSave("")}
            >
              清空地址
            </button>
          )}
          <button className="signal-selection-cancel" type="button" onClick={onClose}>取消</button>
          <button className="signal-selection-confirm" type="submit">保存</button>
        </footer>
      </form>
    </dialog>,
    document.body,
  );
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
