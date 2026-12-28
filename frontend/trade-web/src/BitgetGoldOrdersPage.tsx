import { useCallback, useEffect, useState } from "react";
import { KeyRound, LoaderCircle, RefreshCw, ShieldCheck, X } from "lucide-react";
import {
  bitgetCfdApi,
  type GoldActionLog,
  type GoldHistoryOrder,
  type GoldOrder,
  type GoldSummary,
  type GoldTicker,
} from "./lib/bitgetCfdApi";

type OrdersTab = "orders" | "history";

function num(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function fmt(value: string | number | null | undefined, digits = 2): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function signedUsd(value: number): string {
  const abs = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return value > 0 ? `+$${abs}` : value < 0 ? `-$${abs}` : "$0.00";
}

export function BitgetGoldOrdersPage({
  bound,
  summary,
  ticker,
  pricePrecision,
  onChanged,
  onOpenAccount,
  onBackToMarket,
}: {
  bound: boolean;
  summary: GoldSummary | null;
  ticker: GoldTicker | null;
  pricePrecision: number;
  onChanged: () => void;
  onOpenAccount: () => void;
  onBackToMarket: () => void;
}) {
  const [tab, setTab] = useState<OrdersTab>("orders");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [historyState, setHistoryState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [historyOrders, setHistoryOrders] = useState<GoldHistoryOrder[]>([]);
  const [historyLogs, setHistoryLogs] = useState<GoldActionLog[]>([]);
  const [editOrder, setEditOrder] = useState<{ order: GoldOrder; price: string; sl: string; tp: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ title: string; body: string; run: () => Promise<void> } | null>(null);

  const orders = summary?.orders ?? [];
  const fund = summary?.fund ?? null;

  const loadHistory = useCallback(async () => {
    if (!bound) return;
    setHistoryState("loading");
    try {
      const data = await bitgetCfdApi.history(50);
      setHistoryOrders(data.orders ?? []);
      setHistoryLogs(data.logs ?? []);
      setHistoryState("ready");
    } catch {
      setHistoryState("error");
    }
  }, [bound]);

  useEffect(() => {
    if (tab === "history" && bound && historyState === "idle") {
      void loadHistory();
    }
  }, [tab, bound, historyState, loadHistory]);

  async function runAction(fn: () => Promise<unknown>, successText: string) {
    setBusy(true);
    setNotice("");
    try {
      await fn();
      setNotice(successText);
      onChanged();
      if (tab === "history") void loadHistory();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "操作失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pg-scroll">
      <div className="pg-wrap bg-orders-page">
        <header className="pg-head">
          <h2>Bitget 黄金订单</h2>
          <span className="pg-scope-badge is-gold">Bitget 黄金</span>
          <div className="pg-tabs">
            <button type="button" className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>
              当前委托{orders.length ? ` (${orders.length})` : ""}
            </button>
            <button type="button" className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
              历史与日志
            </button>
          </div>
          <button
            type="button"
            className="pg-refresh"
            aria-label="刷新 Bitget 黄金订单"
            onClick={() => {
              onChanged();
              if (tab === "history") void loadHistory();
            }}
          >
            <RefreshCw size={14} />
          </button>
        </header>

        <section className="pg-card bg-orders-summary">
          <div className="bg-orders-summary-head">
            <div className="bg-orders-summary-title">
              <strong>XAUUSD 账户概览</strong>
            </div>
            <div className="bg-orders-summary-actions">
              <button type="button" className="bg-gold-btn" onClick={onBackToMarket}>
                返回黄金行情
              </button>
              <button type="button" className={`bg-gold-btn ${bound ? "" : "is-primary"}`} onClick={onOpenAccount}>
                {bound ? <ShieldCheck size={13} /> : <KeyRound size={13} />}
                {bound ? `${summary?.binding.alias || "账户"} (${summary?.binding.apiKeyMasked})` : "前往账户绑定"}
              </button>
            </div>
          </div>
          {bound && fund ? (
            <div className="pg-grid">
              <div><span>权益</span><strong>${fmt(fund.equity)}</strong></div>
              <div><span>余额</span><strong>${fmt(fund.balance)}</strong></div>
              <div>
                <span>浮盈亏</span>
                <strong className={num(fund.unrealizedPnl) >= 0 ? "up" : "down"}>
                  {signedUsd(num(fund.unrealizedPnl))}
                </strong>
              </div>
              <div><span>可用保证金</span><strong>${fmt(fund.available)}</strong></div>
              <div><span>保证金率</span><strong>{num(fund.marginLevel) > 0 ? `${fmt(fund.marginLevel, 1)}%` : "—"}</strong></div>
              <div>
                <span>当前买卖价</span>
                <strong>
                  {ticker?.bid ? fmt(ticker.bid, pricePrecision) : "—"} / {ticker?.ask ? fmt(ticker.ask, pricePrecision) : "—"}
                </strong>
              </div>
            </div>
          ) : (
            <p className="bg-dock-muted">请在「账户」页绑定 Bitget TradFi API Key 后查看和管理黄金委托与历史订单。</p>
          )}
        </section>

        {notice && <div className="pg-note">{notice}</div>}

        {!bound ? (
          <div className="pg-empty">
            <span>尚未绑定 Bitget TradFi API Key</span>
            <button type="button" onClick={onOpenAccount}>前往账户绑定</button>
          </div>
        ) : (
          <>
            {tab === "orders" && (
              <>
                {orders.length > 0 && (
                  <div className="pg-filters">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setConfirmAction({
                          title: "确认一键全撤",
                          body: `即将撤销全部 ${orders.length} 笔 Bitget 黄金挂单委托，确认继续？`,
                          run: () => runAction(() => bitgetCfdApi.cancelAll(), "已提交一键全撤"),
                        })
                      }
                    >
                      一键全撤 ({orders.length})
                    </button>
                  </div>
                )}
                {orders.length === 0 && <div className="pg-empty"><span>暂无 Bitget 黄金委托</span></div>}
                {orders.map((ord) => {
                  const isBuy = ord.side === "buy";
                  return (
                    <article key={ord.orderId} className="pg-card">
                      <header>
                        <span className={`pg-side ${isBuy ? "is-long" : "is-short"}`}>{isBuy ? "多" : "空"}</span>
                        <span className="pg-symbol">{ord.symbol}</span>
                        <span className="pg-tag">{ord.orderType}</span>
                        <span className="pg-tag">委托中</span>
                      </header>
                      <div className="pg-grid">
                        <div><span>手数</span><strong>{ord.qty} 手</strong></div>
                        <div><span>委托价</span><strong>{fmt(ord.price, pricePrecision)}</strong></div>
                        <div><span>硬止损</span><strong>{num(ord.stopLoss) > 0 ? fmt(ord.stopLoss, pricePrecision) : "—"}</strong></div>
                        <div><span>硬止盈</span><strong>{num(ord.takeProfit) > 0 ? fmt(ord.takeProfit, pricePrecision) : "—"}</strong></div>
                        <div><span>委托时间</span><strong>{ord.createTime ? new Date(Number(ord.createTime)).toLocaleString("zh-CN", { hour12: false }) : "—"}</strong></div>
                      </div>
                      <footer className="pg-order-actions">
                        <button
                          type="button"
                          className="order-action"
                          disabled={busy}
                          onClick={() =>
                            setEditOrder({
                              order: ord,
                              price: ord.price || "",
                              sl: ord.stopLoss || "",
                              tp: ord.takeProfit || "",
                            })
                          }
                        >
                          改单
                        </button>
                        <button
                          type="button"
                          className="order-action is-danger"
                          disabled={busy}
                          onClick={() =>
                            void runAction(() => bitgetCfdApi.cancelOrder(ord.orderId), "黄金挂单已撤单")
                          }
                        >
                          撤单
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </>
            )}

            {tab === "history" && (
              <>
                {historyState === "loading" && (
                  <div className="pg-empty"><LoaderCircle size={14} className="spin" /> 正在加载黄金历史订单…</div>
                )}
                {historyState === "error" && (
                  <div className="pg-empty">
                    <span>历史加载失败</span>
                    <button type="button" onClick={() => void loadHistory()}>重试</button>
                  </div>
                )}
                {historyState === "ready" && (
                  <div className="bg-orders-history-grid">
                    <section className="pg-card">
                      <header><strong>历史订单 ({historyOrders.length})</strong></header>
                      {historyOrders.length === 0 ? (
                        <p className="bg-dock-muted">暂无历史订单</p>
                      ) : (
                        historyOrders.map((row) => (
                          <div key={row.orderId} className="bg-dock-hist-row">
                            <span>
                              <em className={`pg-side ${row.side === "buy" ? "is-long" : "is-short"}`}>
                                {row.side === "buy" ? "多" : "空"}
                              </em>{" "}
                              {row.symbol} · {row.qty} 手 @ {row.price ? fmt(row.price, pricePrecision) : "市价"}
                            </span>
                            <span className="bg-dock-muted">{row.status} · {row.time}</span>
                          </div>
                        ))
                      )}
                    </section>
                    <section className="pg-card">
                      <header><strong>操作审计日志 ({historyLogs.length})</strong></header>
                      {historyLogs.length === 0 ? (
                        <p className="bg-dock-muted">暂无操作日志</p>
                      ) : (
                        historyLogs.map((row) => (
                          <div key={row.id} className="bg-dock-hist-row">
                            <span>
                              <em className={`bg-log-badge ${row.ok ? "ok" : "bad"}`}>
                                {row.action}
                              </em>{" "}
                              {row.errorMessage || row.symbol}
                            </span>
                            <span className="bg-dock-muted">{row.createdAt}</span>
                          </div>
                        ))
                      )}
                    </section>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {editOrder && (
          <div className="pg-confirm-backdrop" onClick={() => setEditOrder(null)}>
            <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="修改黄金委托" onClick={(e) => e.stopPropagation()}>
              <header>
                <strong>修改黄金委托 · {editOrder.order.symbol}</strong>
                <button type="button" aria-label="关闭" onClick={() => setEditOrder(null)}><X size={15} /></button>
              </header>
              <label className="bg-gold-field">
                <span className="bg-gold-field-head">委托价格</span>
                <input
                  className="bg-gold-input"
                  value={editOrder.price}
                  inputMode="decimal"
                  onChange={(e) => setEditOrder((cur) => cur ? { ...cur, price: e.target.value.replace(/[^\d.]/g, "") } : null)}
                />
              </label>
              <label className="bg-gold-field">
                <span className="bg-gold-field-head">硬止损价</span>
                <input
                  className="bg-gold-input"
                  value={editOrder.sl}
                  inputMode="decimal"
                  onChange={(e) => setEditOrder((cur) => cur ? { ...cur, sl: e.target.value.replace(/[^\d.]/g, "") } : null)}
                />
              </label>
              <label className="bg-gold-field">
                <span className="bg-gold-field-head">硬止盈价</span>
                <input
                  className="bg-gold-input"
                  value={editOrder.tp}
                  inputMode="decimal"
                  onChange={(e) => setEditOrder((cur) => cur ? { ...cur, tp: e.target.value.replace(/[^\d.]/g, "") } : null)}
                />
              </label>
              <footer>
                <button type="button" disabled={busy} onClick={() => setEditOrder(null)}>取消</button>
                <button
                  type="button"
                  className="is-long"
                  disabled={busy}
                  onClick={async () => {
                    const target = editOrder;
                    await runAction(
                      () =>
                        bitgetCfdApi.modify({
                          orderId: target.order.orderId,
                          ...(target.price.trim() ? { price: target.price.trim() } : {}),
                          ...(target.sl.trim() ? { stopLoss: target.sl.trim() } : {}),
                          ...(target.tp.trim() ? { takeProfit: target.tp.trim() } : {}),
                        }),
                      "黄金委托已修改",
                    );
                    setEditOrder(null);
                  }}
                >
                  {busy ? "提交中…" : "确认修改"}
                </button>
              </footer>
            </div>
          </div>
        )}

        {confirmAction && (
          <div className="pg-confirm-backdrop" onClick={() => setConfirmAction(null)}>
            <div className="pg-confirm" role="dialog" aria-modal="true" aria-label={confirmAction.title} onClick={(e) => e.stopPropagation()}>
              <header>
                <strong>{confirmAction.title}</strong>
                <button type="button" aria-label="关闭" onClick={() => setConfirmAction(null)}><X size={15} /></button>
              </header>
              <p>{confirmAction.body}</p>
              <footer>
                <button type="button" disabled={busy} onClick={() => setConfirmAction(null)}>取消</button>
                <button
                  type="button"
                  className="is-danger"
                  disabled={busy}
                  onClick={async () => {
                    const run = confirmAction.run;
                    setConfirmAction(null);
                    await run();
                  }}
                >
                  {busy ? "处理中…" : "确认"}
                </button>
              </footer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
