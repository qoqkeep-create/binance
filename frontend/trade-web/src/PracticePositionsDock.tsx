import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { priceScaleFormatter } from "./lib/priceFormat";
import {
  unrealizedPracticePnl,
  type PracticeOrder,
} from "./lib/practiceSimulation";

type DockTab = "positions" | "orders" | "history";
const DEFAULT_DOCK_HEIGHT = 182;

const fmt = (value: number, digits = 2) =>
  value.toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const signedPnl = (value: number) => {
  const magnitude = Math.abs(value).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return value > 0 ? `+${magnitude}` : value < 0 ? `-${magnitude}` : "0.00";
};

function formatTimestamp(seconds: number | null): string {
  if (!seconds) return "—";
  const d = new Date(seconds * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function PracticePositionsDock({
  orders,
  prices,
  open,
  selectedSymbol,
  onOpenSymbol,
  onCloseOrder,
  onBreakEven,
  onBatchClose,
  onInspectOrder,
}: {
  orders: readonly PracticeOrder[];
  prices: Record<string, number>;
  open: boolean;
  selectedSymbol: string;
  onOpenSymbol: (symbol: string) => void;
  onCloseOrder: (orderId: string) => void;
  onBreakEven: (orderId: string) => void;
  onBatchClose: (orderIds: string[]) => void;
  onInspectOrder: (orderId: string) => void;
}) {
  const [tab, setTab] = useState<DockTab>("positions");
  const [rendered, setRendered] = useState(open);
  const [expanded, setExpanded] = useState(open);
  const [dockHeight, setDockHeight] = useState<number | null>(null);
  const [resizing, setResizing] = useState(false);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const resizeRef = useRef<{ pointerId: number; startY: number; startHeight: number } | null>(null);

  useEffect(() => {
    if (open) {
      setRendered(true);
      const id = requestAnimationFrame(() => setExpanded(true));
      return () => cancelAnimationFrame(id);
    }
    setExpanded(false);
    const timer = window.setTimeout(() => setRendered(false), 180);
    return () => window.clearTimeout(timer);
  }, [open]);

  const dockBounds = useCallback(() => {
    const workspace = dockRef.current?.parentElement;
    const min = Math.min(DEFAULT_DOCK_HEIGHT, window.innerHeight * 0.58);
    const available = (workspace?.clientHeight || window.innerHeight) - 96;
    const max = Math.max(min, Math.min(window.innerHeight * 0.84, available));
    return { min, max };
  }, []);

  const updateDockHeight = useCallback((height: number) => {
    const { min, max } = dockBounds();
    setDockHeight(Math.round(Math.min(max, Math.max(min, height))));
  }, [dockBounds]);

  useLayoutEffect(() => {
    if (dockHeight === null) return;
    const sync = () => updateDockHeight(dockHeight);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [dockHeight, updateDockHeight]);

  const startResize = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!open || !event.isPrimary || event.button !== 0 || !dockRef.current) return;
    event.preventDefault();
    const currentHeight = dockRef.current.getBoundingClientRect().height;
    const { min, max } = dockBounds();
    const startHeight = Math.round(Math.min(max, Math.max(min, currentHeight)));
    resizeRef.current = { pointerId: event.pointerId, startY: event.clientY, startHeight };
    setDockHeight(startHeight);
    setResizing(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }, [open, dockBounds]);

  const moveResize = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const active = resizeRef.current;
    if (!active || !event.isPrimary || event.pointerId !== active.pointerId) return;
    updateDockHeight(active.startHeight + (event.clientY - active.startY));
  }, [updateDockHeight]);

  const finishResize = useCallback((event?: ReactPointerEvent<HTMLDivElement>) => {
    const active = resizeRef.current;
    if (!active) return;
    if (event && (!event.isPrimary || event.pointerId !== active.pointerId)) return;
    resizeRef.current = null;
    setResizing(false);
    if (event?.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

  if (!rendered) return null;

  const openOrders = orders.filter((item) => item.status === "open");
  const closedOrders = orders.filter((item) => item.status === "closed");
  const orderUnrealized = (row: PracticeOrder) => unrealizedPracticePnl(row, prices[row.symbol] ?? row.entryPrice);
  const profitRows = openOrders.filter((row) => orderUnrealized(row) > 0);
  const lossRows = openOrders.filter((row) => orderUnrealized(row) < 0);
  const profitPnl = profitRows.reduce((sum, row) => sum + orderUnrealized(row), 0);
  const lossPnl = lossRows.reduce((sum, row) => sum + orderUnrealized(row), 0);
  const totalPnl = openOrders.reduce((sum, row) => sum + orderUnrealized(row), 0);
  const dockCollapsed = !open || !expanded;

  return (
    <div
      ref={dockRef}
      className={`positions-dock${dockCollapsed ? " dock-closing" : ""}${resizing ? " is-resizing" : ""}`}
      style={dockCollapsed || dockHeight === null ? undefined : { height: `${dockHeight}px` }}
      role="dialog"
      aria-label="模拟交易抽屉"
    >
      <div className="positions-dock-content">
      <div className="positions-dock-topbar">
        <div className="positions-dock-tabs" role="tablist" aria-label="模拟交易信息分类">
          {(["positions", "orders", "history"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              className={`positions-dock-tab ${tab === value ? "active" : ""}`}
              onClick={() => setTab(value)}
            >
              {value === "positions"
                ? `持仓${openOrders.length ? ` ${openOrders.length}` : ""}`
                : value === "orders"
                  ? `模拟订单${orders.length ? ` ${orders.length}` : ""}`
                  : `历史${closedOrders.length ? ` ${closedOrders.length}` : ""}`}
            </button>
          ))}
        </div>
        {tab === "positions" && (
          <div className="positions-dock-overview" aria-label="模拟持仓盈亏汇总">
            <div className="positions-dock-pnl-summary">
              <span className="positions-dock-pnl-item is-profit"><span className="positions-dock-pnl-label"><span>盈利单</span></span><strong>{signedPnl(profitPnl)}</strong></span>
              <span className="positions-dock-pnl-item is-loss"><span className="positions-dock-pnl-label"><span>亏损单</span></span><strong>{signedPnl(lossPnl)}</strong></span>
              <span className={`positions-dock-pnl-item is-total ${totalPnl > 0 ? "has-profit" : totalPnl < 0 ? "has-loss" : "is-zero"}`}><span className="positions-dock-pnl-label"><span>总盈亏</span></span><strong>{signedPnl(totalPnl)}</strong></span>
            </div>
            <div className="positions-dock-batch-actions">
              <button type="button" className="positions-dock-batch-action is-profit" disabled={!profitRows.length} onClick={() => onBatchClose(profitRows.map((r) => r.id))}>一键平盈利单</button>
              <button type="button" className="positions-dock-batch-action is-loss" disabled={!lossRows.length} onClick={() => onBatchClose(lossRows.map((r) => r.id))}>一键平亏损单</button>
              <button type="button" className="positions-dock-batch-action is-total" disabled={!openOrders.length} onClick={() => onBatchClose(openOrders.map((r) => r.id))}>一键平全部单</button>
            </div>
          </div>
        )}
      </div>
      <div className="positions-dock-body">
        {tab === "positions" && (
          <>
            <div className="positions-dock-head" role="row">
              <span>方向/币种</span><span>仓位/风险</span><span>开仓价/现价</span><span>浮盈浮亏</span><span>手续费</span><span>模拟止损</span><span>止盈规则</span><span>保本</span><span>操作</span>
            </div>
            <div className="positions-dock-list">
              {openOrders.length === 0 && <p className="positions-dock-empty">暂无模拟持仓</p>}
              {openOrders.map((row) => {
                const long = row.side === "long";
                const mark = prices[row.symbol] ?? row.entryPrice;
                const pnl = orderUnrealized(row);
                const ratio = row.entryPrice > 0 ? ((mark - row.entryPrice) / row.entryPrice) * 100 * (long ? 1 : -1) : 0;
                const beSet = long ? row.currentStopPrice >= row.entryPrice : row.currentStopPrice <= row.entryPrice;
                const canBe = long ? mark > row.entryPrice : mark < row.entryPrice;
                return (
                  <div key={row.id} className={`positions-dock-row${row.symbol === selectedSymbol ? " is-selected" : ""}`} role="row" onClick={() => onOpenSymbol(row.symbol)}>
                    <span className="pd-symbol"><em className={`pd-side ${long ? "long" : "short"}`}>{long ? "多" : "空"}</em><button type="button" className="pd-symbol-name" onClick={(event) => { event.stopPropagation(); onOpenSymbol(row.symbol); }}><strong>{row.symbol.replace(/USDT$/, "")}</strong><small>/usdt</small></button><small>{row.interval}</small></span>
                    <span>{fmt(row.remainingNotional)} / {fmt(row.riskAmount)} U</span>
                    <span>{priceScaleFormatter(row.entryPrice)} / {priceScaleFormatter(mark)}</span>
                    <span className={pnl >= 0 ? "pd-up" : "pd-down"}>{pnl >= 0 ? "+" : "-"}{fmt(Math.abs(pnl))} U（{ratio >= 0 ? "+" : "-"}{fmt(Math.abs(ratio))}%）</span>
                    <span>{fmt(row.entryFee + row.exitFee)} U</span>
                    <span>{priceScaleFormatter(row.currentStopPrice)}</span>
                    <span>{row.hasTakeProfitRule ? row.strategyName : "不设止盈"}</span>
                    <span><button type="button" className={`pd-be-set${beSet ? " is-set" : ""}`} disabled={!canBe || beSet} onClick={(event) => { event.stopPropagation(); onBreakEven(row.id); }}>{beSet ? "已保本" : "一键保本"}</button></span>
                    <span className="pd-actions">
                      <button type="button" className="pg-tp-btn" onClick={(event) => { event.stopPropagation(); onInspectOrder(row.id); }}>查看详情</button>
                      <button type="button" className="pg-close-btn" onClick={(event) => { event.stopPropagation(); onCloseOrder(row.id); }}>立即平仓</button>
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {tab === "orders" && (
          <>
            <div className="positions-dock-head positions-dock-card-head is-order" role="row"><span>方向/币种</span><span>状态</span><span>类型</span><span>周期</span><span>开仓价</span><span>平仓价</span><span>模拟仓位</span><span>开仓时间</span><span>操作</span></div>
            <div className="positions-dock-list positions-dock-cards">
              {orders.length === 0 && <p className="positions-dock-empty">暂无模拟订单</p>}
              {orders.map((row) => (
                <article key={row.id} className="positions-dock-card is-order">
                  <header>
                    <span className="pd-card-symbol"><span className={`pd-side ${row.side}`}>{row.side === "long" ? "多" : "空"}</span><button type="button" className="pd-card-symbol-name" onClick={() => onOpenSymbol(row.symbol)}><strong>{row.symbol.replace(/USDT$/, "")}</strong><small>/usdt</small></button></span>
                    <span className="pg-tag">{row.status === "open" ? "未平仓" : row.closeReason ?? "已平仓"}</span>
                  </header>
                  <div className="positions-dock-card-grid">
                    <span><strong>市价模拟</strong></span>
                    <span><strong>{row.interval}</strong></span>
                    <span><strong>{priceScaleFormatter(row.entryPrice)}</strong></span>
                    <span><strong>{row.status === "closed" && row.closePrice ? priceScaleFormatter(row.closePrice) : "—"}</strong></span>
                    <span><strong>{fmt(row.initialNotional)} U</strong></span>
                    <span><strong>{formatTimestamp(row.entryTime)}</strong></span>
                  </div>
                  <footer>
                    <button type="button" className="order-action" onClick={() => onInspectOrder(row.id)}>查看模拟开仓</button>
                    {row.status === "open" && (
                      <button type="button" className="order-action is-danger" onClick={() => onCloseOrder(row.id)}>平仓</button>
                    )}
                  </footer>
                </article>
              ))}
            </div>
          </>
        )}
        {tab === "history" && (
          <>
            <div className="positions-dock-head positions-dock-card-head" role="row"><span>方向/币种</span><span>盈亏</span><span>R 倍数</span><span>开仓价</span><span>平仓价</span><span>持仓额</span><span>手续费</span><span>平仓原因</span></div>
            <div className="positions-dock-list positions-dock-cards">
              {closedOrders.length === 0 && <p className="positions-dock-empty">暂无已平仓模拟记录</p>}
              {closedOrders.map((row) => {
                const rr = row.riskAmount > 0 ? row.realizedPnl / row.riskAmount : 0;
                return (
                  <article key={row.id} className="positions-dock-card" onClick={() => onInspectOrder(row.id)}>
                    <header>
                      <span className="pd-card-symbol"><span className={`pd-side ${row.side}`}>{row.side === "long" ? "多" : "空"}</span><button type="button" className="pd-card-symbol-name" onClick={(event) => { event.stopPropagation(); onOpenSymbol(row.symbol); }}><strong>{row.symbol.replace(/USDT$/, "")}</strong><small>/usdt</small></button></span>
                      <span className={row.realizedPnl >= 0 ? "pd-up" : "pd-down"}>{signedPnl(row.realizedPnl)} U</span>
                    </header>
                    <div className="positions-dock-card-grid">
                      <span><strong>{rr >= 0 ? "+" : ""}{fmt(rr)} R</strong></span>
                      <span><strong>{priceScaleFormatter(row.entryPrice)}</strong></span>
                      <span><strong>{row.closePrice ? priceScaleFormatter(row.closePrice) : "—"}</strong></span>
                      <span><strong>{fmt(row.initialNotional)} U</strong></span>
                      <span><strong>{fmt(row.entryFee + row.exitFee)} U</strong></span>
                      <span><strong>{row.closeReason ?? "已平仓"}</strong></span>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
      </div>
      <div
        className="positions-dock-resize-handle"
        role="separator"
        aria-orientation="horizontal"
        aria-label="调整模拟交易抽屉高度"
        onPointerDown={startResize}
        onPointerMove={moveResize}
        onPointerUp={finishResize}
        onPointerCancel={finishResize}
        onLostPointerCapture={() => finishResize()}
      />
    </div>
  );
}
