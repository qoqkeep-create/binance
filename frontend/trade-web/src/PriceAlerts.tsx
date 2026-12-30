import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Bell, Pencil, Trash2, X } from "lucide-react";
import { priceScaleFormatter } from "./lib/priceFormat";
import chimeUrl from "./assets/sms-tritone.m4a";

export type PriceAlertFrequency = "once" | "every";
export type PriceAlertMarket = "binance_crypto" | "binance_equity" | "bitget_gold";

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
  openCreateModal: (params: { symbol: string; market: PriceAlertMarket; price: number; currentPrice: number }) => void;
  openEditModal: (alert: PriceAlert, currentPrice?: number) => void;
  deleteAlert: (id: string) => void;
  evaluatePrices: (prices: {
    crypto: Record<string, number>;
    equity: Record<string, number>;
    gold?: number | null;
  }) => void;
}

const NOOP_CONTEXT: PriceAlertContextValue = {
  alerts: [],
  openCreateModal: () => undefined,
  openEditModal: () => undefined,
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
    ({ symbol, market, price, currentPrice }: { symbol: string; market: PriceAlertMarket; price: number; currentPrice: number }) => {
      setDraft({
        mode: "create",
        symbol,
        market,
        price,
        currentPrice,
        frequency: "once",
      });
    },
    [],
  );

  const openEditModal = useCallback((alert: PriceAlert, currentPrice = 0) => {
    setDraft({
      mode: "edit",
      alertId: alert.id,
      symbol: alert.symbol,
      market: alert.market,
      price: alert.price,
      currentPrice,
      frequency: alert.frequency,
    });
  }, []);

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
    () => ({ alerts, openCreateModal, openEditModal, deleteAlert, evaluatePrices }),
    [alerts, openCreateModal, openEditModal, deleteAlert, evaluatePrices],
  );

  return (
    <PriceAlertContext.Provider value={value}>
      {children}
      {draft && (
        <PriceAlertModal
          draft={draft}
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

function PriceAlertModal({
  draft,
  onClose,
  onConfirm,
  onDelete,
}: {
  draft: PriceAlertDraft;
  onClose: () => void;
  onConfirm: (price: number, frequency: PriceAlertFrequency) => void;
  onDelete?: () => void;
}) {
  const [priceText, setPriceText] = useState(() => priceScaleFormatter(draft.price).replace(/,/g, ""));
  const [frequency, setFrequency] = useState<PriceAlertFrequency>(draft.frequency);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPriceText(priceScaleFormatter(draft.price).replace(/,/g, ""));
    setFrequency(draft.frequency);
  }, [draft]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const parsedPrice = Number(priceText.trim());
  const valid = Number.isFinite(parsedPrice) && parsedPrice > 0;
  const isEdit = draft.mode === "edit";

  return (
    <div
      className="price-alert-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="price-alert-dialog" role="dialog" aria-modal="true" aria-labelledby="price-alert-modal-title">
        <header className="price-alert-head">
          <div className="price-alert-head-title">
            <Bell size={16} aria-hidden="true" />
            <h3 id="price-alert-modal-title">{isEdit ? "编辑价格提醒" : "设置价格提醒"}</h3>
            <span className="price-alert-symbol-pill">{formatSymbolLabel(draft.symbol, draft.market)}</span>
          </div>
          <button type="button" className="price-alert-close" aria-label="关闭" title="关闭" onClick={onClose}>
            <X size={16} aria-hidden="true" />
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
                ref={inputRef}
                type="text"
                inputMode="decimal"
                value={priceText}
                autoFocus
                placeholder="输入提醒价格"
                onChange={(event) => setPriceText(event.target.value.replace(/[^\d.]/g, ""))}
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
                  onClick={() => setFrequency("once")}
                >
                  1 次
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={frequency === "every"}
                  className={frequency === "every" ? "active" : ""}
                  onClick={() => setFrequency("every")}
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
    </div>
  );
}

export function TopbarMonitorBell({
  onJumpToAlert,
}: {
  onJumpToAlert: (alert: PriceAlert) => void;
}) {
  const { alerts, openEditModal, deleteAlert } = usePriceAlerts();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const activeCount = alerts.filter((item) => item.active).length;

  return (
    <div ref={wrapRef} className="topbar-monitor-wrap">
      <button
        type="button"
        className={`topbar-monitor-bell${open ? " is-open" : ""}${activeCount > 0 ? " has-alerts" : ""}`}
        aria-label="手动监控与价格提醒"
        aria-expanded={open}
        title="手动监控与价格提醒"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={20} strokeWidth={2} aria-hidden="true" />
        {activeCount > 0 && <span className="topbar-monitor-badge">{activeCount > 99 ? "99+" : activeCount}</span>}
      </button>

      {open && (
        <div className="topbar-monitor-popover" role="dialog" aria-label="手动监控列表">
          <header className="topbar-monitor-head">
            <div>
              <strong>手动监控</strong>
              <small>价格提醒 {alerts.length} 条{activeCount > 0 ? ` · 运行中 ${activeCount}` : ""}</small>
            </div>
            <button type="button" className="topbar-monitor-close" aria-label="关闭" onClick={() => setOpen(false)}>
              <X size={14} aria-hidden="true" />
            </button>
          </header>

          {alerts.length === 0 ? (
            <div className="topbar-monitor-empty">
              <Bell size={22} aria-hidden="true" />
              <p>暂无手动监控</p>
              <small>在 K 线图任意价位右键 →「设置提醒」即可添加</small>
            </div>
          ) : (
            <div className="topbar-monitor-list">
              {alerts.map((item) => (
                <div key={item.id} className={`topbar-monitor-item${item.active ? "" : " is-triggered"}`}>
                  <button
                    type="button"
                    className="topbar-monitor-item-main"
                    onClick={() => {
                      onJumpToAlert(item);
                      setOpen(false);
                    }}
                  >
                    <div className="topbar-monitor-item-top">
                      <strong>{formatSymbolLabel(item.symbol, item.market)}</strong>
                      <em className={`asset-tag ${marketTagClass(item.market)}`}>{marketTagText(item.market)}</em>
                      <span className={`topbar-monitor-freq${item.active ? "" : " is-done"}`}>
                        {item.active ? frequencyText(item.frequency) : "已触发"}
                      </span>
                    </div>
                    <div className="topbar-monitor-item-meta">
                      <span>价格提醒：{priceScaleFormatter(item.price)}</span>
                      {item.triggeredCount > 0 && <small>已触发 {item.triggeredCount} 次</small>}
                    </div>
                  </button>
                  <div className="topbar-monitor-item-actions">
                    <button
                      type="button"
                      title="编辑提醒"
                      aria-label="编辑提醒"
                      onClick={() => {
                        setOpen(false);
                        openEditModal(item);
                      }}
                    >
                      <Pencil size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="is-danger"
                      title="删除提醒"
                      aria-label="删除提醒"
                      onClick={() => deleteAlert(item.id)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
