import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Bell, Pencil, Trash2, X } from "lucide-react";
import { priceScaleFormatter } from "./lib/priceFormat";
import chimeUrl from "./assets/sms-tritone.m4a";

export type PriceAlertFrequency = "once" | "every";
export type PriceAlertMarket = "binance_crypto" | "binance_equity" | "bitget_gold";

export interface AnchorPoint {
  x: number;
  y: number;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  market: PriceAlertMarket;
  price: number;
  frequency: PriceAlertFrequency;
  direction: "above" | "below";
  active: boolean;
  triggeredCount: number;
  lastTriggeredAt?: number;
  createdAt: number;
}

export interface PriceAlertDraft {
  mode: "create" | "edit";
  alertId?: string;
  symbol: string;
  market: PriceAlertMarket;
  price: number;
  currentPrice: number;
  frequency: PriceAlertFrequency;
  anchor?: AnchorPoint;
}

export interface TriggeredAlertNotice {
  id: string;
  alertId: string;
  symbol: string;
  market: PriceAlertMarket;
  price: number;
  livePrice: number;
  frequency: PriceAlertFrequency;
  at: number;
}

interface PriceAlertContextValue {
  alerts: PriceAlert[];
  draft: PriceAlertDraft | null;
  openCreateModal: (params: {
    symbol: string;
    market: PriceAlertMarket;
    price: number;
    currentPrice: number;
    anchor?: AnchorPoint;
  }) => void;
  openEditModal: (alert: PriceAlert, currentPrice?: number, anchor?: AnchorPoint) => void;
  updateDraftPrice: (price: number) => void;
  updateDraftFrequency: (frequency: PriceAlertFrequency) => void;
  updateAlertPrice: (id: string, price: number, currentPrice?: number) => void;
  deleteAlert: (id: string) => void;
  evaluatePrices: (prices: {
    crypto: Record<string, number>;
    equity: Record<string, number>;
    gold?: number | null;
  }) => void;
}

const NOOP_CONTEXT: PriceAlertContextValue = {
  alerts: [],
  draft: null,
  openCreateModal: () => undefined,
  openEditModal: () => undefined,
  updateDraftPrice: () => undefined,
  updateDraftFrequency: () => undefined,
  updateAlertPrice: () => undefined,
  deleteAlert: () => undefined,
  evaluatePrices: () => undefined,
};

const PriceAlertContext = createContext<PriceAlertContextValue>(NOOP_CONTEXT);

const STORAGE_PREFIX = "integrated.manualPriceAlerts.v1.";
const EVERY_COOLDOWN_MS = 60_000;

function readStoredAlerts(userId: number | string | null | undefined): PriceAlert[] {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PriceAlert =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.symbol === "string" &&
        (item.market === "binance_crypto" || item.market === "binance_equity" || item.market === "bitget_gold") &&
        typeof item.price === "number" &&
        Number.isFinite(item.price) &&
        item.price > 0 &&
        (item.frequency === "once" || item.frequency === "every") &&
        (item.direction === "above" || item.direction === "below"),
    );
  } catch {
    return [];
  }
}

function writeStoredAlerts(userId: number | string | null | undefined, alerts: PriceAlert[]) {
  if (!userId) return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(alerts));
  } catch {
    /* ignore storage quota errors */
  }
}

function marketTagText(market: PriceAlertMarket): string {
  if (market === "binance_equity") return "美股";
  if (market === "bitget_gold") return "黄金";
  return "数字";
}

function marketTagClass(market: PriceAlertMarket): string {
  if (market === "binance_equity") return "is-equity";
  if (market === "bitget_gold") return "is-gold";
  return "is-crypto";
}

function formatSymbolLabel(symbol: string, market: PriceAlertMarket): string {
  if (market === "bitget_gold" || symbol.toUpperCase().startsWith("XAU")) return "XAU/USD";
  return symbol.endsWith("USDT") ? `${symbol.slice(0, -4)}/USDT` : symbol;
}

export function frequencyText(frequency: PriceAlertFrequency): string {
  return frequency === "once" ? "一次" : "每次";
}

function formatAlertCreatedAt(createdAt: number): { text: string; full: string } {
  if (!Number.isFinite(createdAt) || createdAt <= 0) return { text: "—", full: "" };
  const date = new Date(createdAt);
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const yy = get("year").slice(-2);
  const mm = get("month");
  const dd = get("day");
  const diffMs = Math.max(0, Date.now() - createdAt);
  const mins = Math.floor(diffMs / 60_000);
  const hours = Math.floor(diffMs / 3_600_000);
  const days = Math.floor(diffMs / 86_400_000);
  const ago = days >= 1 ? `${days}天前` : hours >= 1 ? `${hours}小时前` : mins >= 1 ? `${mins}分钟前` : "刚刚";
  return {
    text: `${yy}/${mm}/${dd}(${ago})`,
    full: `${get("year")}-${mm}-${dd} ${get("hour")}:${get("minute")}:${get("second")} (东八区)`,
  };
}

function playAlertChime() {
  try {
    const audio = new Audio(chimeUrl);
    audio.volume = 0.7;
    void audio.play().catch(() => undefined);
  } catch {
    /* ignore autoplay blocks */
  }
}

function notifyDesktop(title: string, body: string) {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  } catch {
    /* ignore browser notification errors */
  }
}

export function PriceAlertProvider({
  userId,
  onJumpToAlert,
  children,
}: {
  userId: number | string | null | undefined;
  onJumpToAlert?: (alert: PriceAlert) => void;
  children: ReactNode;
}) {
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => readStoredAlerts(userId));
  const [draft, setDraft] = useState<PriceAlertDraft | null>(null);
  const [toasts, setToasts] = useState<TriggeredAlertNotice[]>([]);
  const prevPricesRef = useRef<Record<string, number>>({});

  useEffect(() => {
    setAlerts(readStoredAlerts(userId));
    prevPricesRef.current = {};
  }, [userId]);

  const commitAlerts = useCallback(
    (updater: (prev: PriceAlert[]) => PriceAlert[]) => {
      setAlerts((prev) => {
        const next = updater(prev);
        writeStoredAlerts(userId, next);
        return next;
      });
    },
    [userId],
  );

  const openCreateModal = useCallback(
    ({
      symbol,
      market,
      price,
      currentPrice,
      anchor,
    }: {
      symbol: string;
      market: PriceAlertMarket;
      price: number;
      currentPrice: number;
      anchor?: AnchorPoint;
    }) => {
      setDraft({
        mode: "create",
        symbol,
        market,
        price,
        currentPrice,
        frequency: "once",
        anchor,
      });
    },
    [],
  );

  const openEditModal = useCallback((alert: PriceAlert, currentPrice = 0, anchor?: AnchorPoint) => {
    setDraft({
      mode: "edit",
      alertId: alert.id,
      symbol: alert.symbol,
      market: alert.market,
      price: alert.price,
      currentPrice,
      frequency: alert.frequency,
      anchor,
    });
  }, []);

  const updateDraftPrice = useCallback((price: number) => {
    if (!Number.isFinite(price) || price <= 0) return;
    setDraft((prev) => (prev ? { ...prev, price } : prev));
  }, []);

  const updateDraftFrequency = useCallback((frequency: PriceAlertFrequency) => {
    setDraft((prev) => (prev ? { ...prev, frequency } : prev));
  }, []);

  const updateAlertPrice = useCallback(
    (id: string, price: number, currentPrice = 0) => {
      if (!Number.isFinite(price) || price <= 0) return;
      commitAlerts((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                price,
                direction: currentPrice > 0 ? (price >= currentPrice ? "above" : "below") : item.direction,
                active: true,
              }
            : item,
        ),
      );
    },
    [commitAlerts],
  );

  const deleteAlert = useCallback(
    (id: string) => {
      commitAlerts((prev) => prev.filter((item) => item.id !== id));
    },
    [commitAlerts],
  );

  const handleSaveDraft = useCallback(
    (price: number, frequency: PriceAlertFrequency) => {
      if (!draft || !Number.isFinite(price) || price <= 0) return;
      const refPrice = draft.currentPrice > 0 ? draft.currentPrice : price;
      const direction: "above" | "below" = price >= refPrice ? "above" : "below";

      if (draft.mode === "edit" && draft.alertId) {
        commitAlerts((prev) =>
          prev.map((item) =>
            item.id === draft.alertId
              ? {
                  ...item,
                  price,
                  frequency,
                  direction: draft.currentPrice > 0 ? direction : item.direction,
                  active: true,
                }
              : item,
          ),
        );
      } else {
        const nextAlert: PriceAlert = {
          id: `pa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          symbol: draft.symbol,
          market: draft.market,
          price,
          frequency,
          direction,
          active: true,
          triggeredCount: 0,
          createdAt: Date.now(),
        };
        commitAlerts((prev) => [nextAlert, ...prev]);
      }
      setDraft(null);
    },
    [commitAlerts, draft],
  );

  const evaluatePrices = useCallback(
    (prices: { crypto: Record<string, number>; equity: Record<string, number>; gold?: number | null }) => {
      setAlerts((prev) => {
        if (!prev.length) return prev;
        const now = Date.now();
        let changed = false;
        const triggered: TriggeredAlertNotice[] = [];

        const next = prev.map((alert) => {
          const livePrice =
            alert.market === "bitget_gold"
              ? prices.gold ?? 0
              : alert.market === "binance_equity"
                ? prices.equity[alert.symbol] ?? 0
                : prices.crypto[alert.symbol] ?? 0;
          if (!Number.isFinite(livePrice) || livePrice <= 0) return alert;

          const key = `${alert.market}:${alert.symbol}`;
          const prevPrice = prevPricesRef.current[key];
          prevPricesRef.current[key] = livePrice;
          if (!alert.active) return alert;

          const crossed =
            alert.direction === "above"
              ? livePrice >= alert.price && (prevPrice === undefined || prevPrice < alert.price || alert.frequency === "once")
              : livePrice <= alert.price && (prevPrice === undefined || prevPrice > alert.price || alert.frequency === "once");

          if (!crossed) return alert;
          if (alert.frequency === "every" && alert.lastTriggeredAt && now - alert.lastTriggeredAt < EVERY_COOLDOWN_MS) {
            return alert;
          }

          changed = true;
          triggered.push({
            id: `${alert.id}:${now}`,
            alertId: alert.id,
            symbol: alert.symbol,
            market: alert.market,
            price: alert.price,
            livePrice,
            frequency: alert.frequency,
            at: now,
          });
          return {
            ...alert,
            active: alert.frequency === "every",
            triggeredCount: alert.triggeredCount + 1,
            lastTriggeredAt: now,
          };
        });

        if (changed) {
          writeStoredAlerts(userId, next);
          playAlertChime();
          for (const item of triggered) {
            const sym = formatSymbolLabel(item.symbol, item.market);
            const title = `价格提醒 · ${sym}`;
            const body = `已触及 ${priceScaleFormatter(item.price)}（现价 ${priceScaleFormatter(item.livePrice)} · ${frequencyText(item.frequency)}）`;
            notifyDesktop(title, body);
          }
          setToasts((cur) => [...triggered, ...cur].slice(0, 4));
          return next;
        }
        return prev;
      });
    },
    [userId],
  );

  useEffect(() => {
    if (!toasts.length) return;
    const timer = window.setTimeout(() => {
      setToasts((cur) => cur.slice(0, -1));
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  const value = useMemo<PriceAlertContextValue>(
    () => ({
      alerts,
      draft,
      openCreateModal,
      openEditModal,
      updateDraftPrice,
      updateDraftFrequency,
      updateAlertPrice,
      deleteAlert,
      evaluatePrices,
    }),
    [alerts, draft, openCreateModal, openEditModal, updateDraftPrice, updateDraftFrequency, updateAlertPrice, deleteAlert, evaluatePrices],
  );

  return (
    <PriceAlertContext.Provider value={value}>
      {children}
      {draft && (
        <PriceAlertPopover
          draft={draft}
          onPricePreview={updateDraftPrice}
          onFrequencyPreview={updateDraftFrequency}
          onClose={() => setDraft(null)}
          onConfirm={handleSaveDraft}
          onDelete={
            draft.mode === "edit" && draft.alertId
              ? () => {
                  deleteAlert(draft.alertId!);
                  setDraft(null);
                }
              : undefined
          }
        />
      )}
      {toasts.length > 0 && (
        <div className="price-alert-toast-stack" role="status" aria-live="polite">
          {toasts.map((item) => (
            <div key={item.id} className="price-alert-toast">
              <Bell size={15} className="price-alert-toast-icon" aria-hidden="true" />
              <button
                type="button"
                className="price-alert-toast-body"
                onClick={() => {
                  const found = alerts.find((a) => a.id === item.alertId);
                  if (found) onJumpToAlert?.(found);
                  setToasts((cur) => cur.filter((t) => t.id !== item.id));
                }}
              >
                <strong>
                  {formatSymbolLabel(item.symbol, item.market)} 触及 {priceScaleFormatter(item.price)}
                </strong>
                <span>
                  现价 {priceScaleFormatter(item.livePrice)} · {frequencyText(item.frequency)}
                </span>
              </button>
              <button
                type="button"
                className="price-alert-toast-close"
                aria-label="关闭提醒提示"
                onClick={() => setToasts((cur) => cur.filter((t) => t.id !== item.id))}
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </PriceAlertContext.Provider>
  );
}

export function usePriceAlerts() {
  return useContext(PriceAlertContext);
}

/** 无遮罩浮动价格提醒设置框：优先点击位置左侧与下方，空间不足时自动翻到右侧或上方。 */
function PriceAlertPopover({
  draft,
  onPricePreview,
  onFrequencyPreview,
  onClose,
  onConfirm,
  onDelete,
}: {
  draft: PriceAlertDraft;
  onPricePreview: (price: number) => void;
  onFrequencyPreview: (frequency: PriceAlertFrequency) => void;
  onClose: () => void;
  onConfirm: (price: number, frequency: PriceAlertFrequency) => void;
  onDelete?: () => void;
}) {
  const [priceText, setPriceText] = useState(() => priceScaleFormatter(draft.price).replace(/,/g, ""));
  const [frequency, setFrequency] = useState<PriceAlertFrequency>(draft.frequency);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>(() => {
    const ax = draft.anchor?.x ?? Math.round(window.innerWidth / 2);
    const ay = draft.anchor?.y ?? Math.round(window.innerHeight / 2);
    return { left: Math.max(12, ax - 386), top: ay + 10 };
  });

  useEffect(() => {
    const formatted = priceScaleFormatter(draft.price).replace(/,/g, "");
    setPriceText((prev) => (Number(prev) === draft.price ? prev : formatted));
    setFrequency(draft.frequency);
  }, [draft.price, draft.frequency, draft.mode, draft.alertId, draft.symbol]);

  useLayoutEffect(() => {
    const el = popoverRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const w = rect.width || 376;
    const h = rect.height || 200;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const gap = 10;
    const ax = draft.anchor?.x ?? Math.round(vw / 2);
    const ay = draft.anchor?.y ?? Math.round(vh / 2);

    // 水平：优先点击位置左侧；左侧放不下再放右侧，最后夹紧到视口内
    let left = ax - w - gap;
    if (left < margin) {
      left = ax + gap;
    }
    left = Math.max(margin, Math.min(left, vw - w - margin));

    // 垂直：优先点击位置下方；下方放不下再放上方，最后夹紧到视口内
    let top = ay + gap;
    if (top + h + margin > vh) {
      top = ay - h - gap;
    }
    top = Math.max(margin, Math.min(top, vh - h - margin));

    setPos({ left: Math.round(left), top: Math.round(top) });
  }, [draft.anchor, draft.mode, draft.alertId, draft.symbol]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (popoverRef.current?.contains(target)) return;
      // 拖动 K 线图上的价格提醒标签时不要关闭弹窗
      if (target?.closest(".chart-alert-tag")) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    // 延后一帧绑定，避免触发打开的那次点击立刻关闭弹窗
    const timer = window.setTimeout(() => {
      document.addEventListener("mousedown", onPointerDown);
    }, 0);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const parsedPrice = Number(priceText.trim());
  const valid = Number.isFinite(parsedPrice) && parsedPrice > 0;
  const isEdit = draft.mode === "edit";

  return (
    <div
      ref={popoverRef}
      className="price-alert-popover"
      role="dialog"
      aria-label={isEdit ? "编辑价格提醒" : "设置价格提醒"}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header className="price-alert-head">
        <div className="price-alert-head-title">
          <Bell size={15} aria-hidden="true" />
          <h3>{isEdit ? "编辑价格提醒" : "设置价格提醒"}</h3>
          <span className="price-alert-symbol-pill">{formatSymbolLabel(draft.symbol, draft.market)}</span>
        </div>
        <button type="button" className="price-alert-close" aria-label="关闭" title="关闭" onClick={onClose}>
          <X size={15} aria-hidden="true" />
        </button>
      </header>

      <form
        className="price-alert-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) onConfirm(parsedPrice, frequency);
        }}
      >
        <div className="price-alert-row">
          <label className="price-alert-field">
            <span>提醒价格</span>
            <input
              type="text"
              inputMode="decimal"
              value={priceText}
              autoFocus
              placeholder="输入提醒价格"
              onChange={(event) => {
                const cleaned = event.target.value.replace(/[^\d.]/g, "");
                setPriceText(cleaned);
                const next = Number(cleaned);
                if (Number.isFinite(next) && next > 0) onPricePreview(next);
              }}
            />
          </label>

          <div className="price-alert-field is-freq">
            <span>提醒频次</span>
            <div className="price-alert-freq-group" role="radiogroup" aria-label="提醒频次">
              <button
                type="button"
                role="radio"
                aria-checked={frequency === "once"}
                className={frequency === "once" ? "active" : ""}
                onClick={() => { setFrequency("once"); onFrequencyPreview("once"); }}
              >
                1 次
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={frequency === "every"}
                className={frequency === "every" ? "active" : ""}
                onClick={() => { setFrequency("every"); onFrequencyPreview("every"); }}
              >
                每次
              </button>
            </div>
          </div>
        </div>

        <footer className="price-alert-footer">
          {isEdit && onDelete ? (
            <button type="button" className="price-alert-btn is-danger" onClick={onDelete}>
              <Trash2 size={14} aria-hidden="true" />
              删除
            </button>
          ) : (
            <button type="button" className="price-alert-btn is-secondary" onClick={onClose}>
              取消
            </button>
          )}
          <button type="submit" className="price-alert-btn is-primary" disabled={!valid}>
            确定
          </button>
        </footer>
      </form>
    </div>
  );
}

type ManualMonitorTab = "price" | "pattern";

export function TopbarMonitorBell({
  onJumpToAlert,
}: {
  onJumpToAlert: (alert: PriceAlert) => void;
}) {
  const { alerts, openEditModal, deleteAlert } = usePriceAlerts();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<ManualMonitorTab>("price");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const activeCount = alerts.filter((item) => item.active).length;

  return (
    <div className="topbar-monitor-wrap">
      <button
        type="button"
        className={`topbar-monitor-bell${open ? " is-open" : ""}${activeCount > 0 ? " has-alerts" : ""}`}
        aria-label="手动提醒"
        aria-expanded={open}
        title="手动提醒"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={20} strokeWidth={2} aria-hidden="true" />
        {activeCount > 0 && <span className="topbar-monitor-badge">{activeCount > 99 ? "99+" : activeCount}</span>}
      </button>

      {open && (
        <div
          className="manual-monitor-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="manual-monitor-dialog" role="dialog" aria-modal="true" aria-labelledby="manual-monitor-title">
            <header className="manual-monitor-head">
              <div className="manual-monitor-head-left">
                <Bell size={18} aria-hidden="true" />
                <h2 id="manual-monitor-title">手动提醒</h2>
              </div>
              <button type="button" className="manual-monitor-close" aria-label="关闭" onClick={() => setOpen(false)}>
                <X size={16} aria-hidden="true" />
              </button>
            </header>

            <div className="manual-monitor-tabs" role="tablist" aria-label="手动提醒分类">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "price"}
                className={`manual-monitor-tab${tab === "price" ? " active" : ""}`}
                onClick={() => setTab("price")}
              >
                价格提醒
                <span className="manual-monitor-tab-count">{alerts.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "pattern"}
                className={`manual-monitor-tab${tab === "pattern" ? " active" : ""}`}
                onClick={() => setTab("pattern")}
              >
                形态提醒
                <span className="manual-monitor-tab-count">0</span>
              </button>
            </div>

            <div className="manual-monitor-body">
              {tab === "price" ? (
                alerts.length === 0 ? (
                  <div className="manual-monitor-empty">
                    <Bell size={28} aria-hidden="true" />
                    <p>暂无价格提醒</p>
                    <small>在 K 线图任意价位右键 →「设置价格提醒」即可添加</small>
                  </div>
                ) : (
                  <div className="manual-monitor-list">
                    {alerts.map((item) => (
                      <div key={item.id} className={`manual-monitor-item${item.active ? "" : " is-triggered"}`}>
                        <button
                          type="button"
                          className="manual-monitor-item-main"
                          onClick={() => {
                            onJumpToAlert(item);
                            setOpen(false);
                          }}
                        >
                          <div className="manual-monitor-item-left">
                            <strong>{formatSymbolLabel(item.symbol, item.market)}</strong>
                            <em className={`asset-tag ${marketTagClass(item.market)}`}>{marketTagText(item.market)}</em>
                          </div>
                          <div className="manual-monitor-item-price">
                            <span>提醒价</span>
                            <strong>{priceScaleFormatter(item.price)}</strong>
                          </div>
                          {(() => {
                            const created = formatAlertCreatedAt(item.createdAt);
                            return (
                              <div className="manual-monitor-item-time" title={created.full}>
                                <span>设定</span>
                                <strong>{created.text}</strong>
                              </div>
                            );
                          })()}
                          <div className="manual-monitor-item-status">
                            <span className={`topbar-monitor-freq${item.active ? "" : " is-done"}`}>
                              {item.active ? frequencyText(item.frequency) : "已触发"}
                            </span>
                            {item.triggeredCount > 0 && <small>触发 {item.triggeredCount} 次</small>}
                          </div>
                        </button>
                        <div className="manual-monitor-item-actions">
                          <button
                            type="button"
                            title="编辑提醒"
                            aria-label="编辑提醒"
                            onClick={(event) => {
                              const rect = event.currentTarget.getBoundingClientRect();
                              setOpen(false);
                              openEditModal(item, 0, { x: rect.left, y: rect.bottom });
                            }}
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="is-danger"
                            title="删除提醒"
                            aria-label="删除提醒"
                            onClick={() => deleteAlert(item.id)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="manual-monitor-empty">
                  <Bell size={28} aria-hidden="true" />
                  <p>暂无形态提醒</p>
                  <small>后续支持在 K 线图上手动添加形态提醒，将集中汇总在此处</small>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
