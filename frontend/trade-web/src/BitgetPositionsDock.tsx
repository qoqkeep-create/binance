import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { LoaderCircle, RefreshCw, X } from "lucide-react";
import { usePreference } from "./AccountProvider";
import {
  bitgetCfdApi,
  type GoldActionLog,
  type GoldExposure,
  type GoldHistoryOrder,
  type GoldOrder,
  type GoldPosition,
  type GoldStrategyRow,
  type GoldTicker,
} from "./lib/bitgetCfdApi";
import { TpLevels } from "./Pages";

type DockTab = "positions" | "orders" | "history";
const DEFAULT_DOCK_HEIGHT = 204;

function num(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function fmt(value: string | number | null | undefined, digits = 2): string {
  return num(value).toLocaleString("en-US", {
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

function livePositionPnl(pos: GoldPosition, ticker: GoldTicker | null, contractSize: number): number {
  const qty = num(pos.qty);
  const entry = num(pos.openPrice);
  const isBuy = pos.side === "buy";
  const closeRef = isBuy
    ? (ticker?.bid ?? ticker?.mid ?? num(pos.currentPrice))
    : (ticker?.ask ?? ticker?.mid ?? num(pos.currentPrice));
  if (qty > 0 && entry > 0 && closeRef > 0 && contractSize > 0) {
    return (isBuy ? closeRef - entry : entry - closeRef) * qty * contractSize;
  }
  return num(pos.livePnlUsd || pos.unrealizedPnl);
}

function isGoldBreakEvenSet(pos: GoldPosition): boolean {
  const sl = num(pos.stopLoss);
  const entry = num(pos.openPrice);
  if (sl <= 0 || entry <= 0) return false;
  return pos.side === "buy" ? sl >= entry : sl <= entry;
}

function formatLots(lots: number, step: number): string {
  const decimals = Math.max(0, (String(step).split(".")[1] ?? "").length);
  return lots.toFixed(decimals);
}

function alignLots(raw: number, step: number, minQty: number, maxQty: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  const floored = Math.floor(raw / step + 1e-9) * step;
  const clamped = Math.min(maxQty, Math.max(minQty, floored));
  return Number(clamped.toFixed(Math.max(0, (String(step).split(".")[1] ?? "").length)));
}

export function BitgetPositionsDock({
  open,
  bound,
  positions,
  orders,
  exposure,
  ticker,
  strategies,
  contractSize,
  pricePrecision,
  minQty,
  qtyStep,
  onChanged,
  manualTpEdit,
  onManualTpEditClose,
  marketSwitch,
  activeTab,
  onTabChange,
}: {
  open: boolean;
  bound: boolean;
  positions: GoldPosition[];
  orders: GoldOrder[];
  exposure: GoldExposure | null;
  ticker: GoldTicker | null;
  strategies: GoldStrategyRow[];
  contractSize: number;
  pricePrecision: number;
  minQty: number;
  qtyStep: number;
  onChanged: () => void;
  manualTpEdit?: { position: GoldPosition; price: number; at: number } | null;
  onManualTpEditClose?: () => void;
  marketSwitch?: ReactNode;
  activeTab?: DockTab;
  onTabChange?: (tab: DockTab) => void;
}) {
  const [localTab, setLocalTab] = useState<DockTab>("positions");
  const tab = activeTab ?? localTab;
  const setTab = useCallback((next: DockTab) => {
    setLocalTab(next);
    onTabChange?.(next);
  }, [onTabChange]);
  const [skipCloseConfirmation, setSkipCloseConfirmation] = usePreference(
    "skipCloseConfirmation",
    false,
    (v): v is boolean => typeof v === "boolean",
  );
  const [rendered, setRendered] = useState(open);
  const [expanded, setExpanded] = useState(open);
  const [dockHeight, setDockHeight] = useState<number | null>(null);
  const [resizing, setResizing] = useState(false);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const resizeRef = useRef<{ pointerId: number; startY: number; startHeight: number } | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [historyState, setHistoryState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [historyOrders, setHistoryOrders] = useState<GoldHistoryOrder[]>([]);
  const [historyLogs, setHistoryLogs] = useState<GoldActionLog[]>([]);

  // Modals
  const [editPos, setEditPos] = useState<{ pos: GoldPosition; sl: string; tp: string } | null>(null);
  const [editOrder, setEditOrder] = useState<{ order: GoldOrder; price: string; sl: string; tp: string } | null>(null);
  const [bePos, setBePos] = useState<{ pos: GoldPosition; offset: string } | null>(null);
  const [closeModal, setCloseModal] = useState<{ pos: GoldPosition; qty: string } | null>(null);
  const [confirmRow, setConfirmRow] = useState<GoldPosition | null>(null);
  const [batchConfirm, setBatchConfirm] = useState<{ label: string; kind: "all" | "profit" | "loss" | "cancel_all"; rows?: GoldPosition[] } | null>(null);
  const [strategyPos, setStrategyPos] = useState<GoldPosition | null>(null);
  const [rebindSelectedId, setRebindSelectedId] = useState<number | null>(null);

  const dockBounds = useCallback(() => {
    const dock = dockRef.current;
    const workspace = dock?.parentElement;
    const min = Math.min(DEFAULT_DOCK_HEIGHT, window.innerHeight * 0.58);
    const available = (workspace?.clientHeight || window.innerHeight) - 96;
    const max = Math.max(min, Math.min(window.innerHeight * 0.84, available));
    return { min, max };
  }, []);

  const updateDockHeight = useCallback(
    (height: number) => {
      const { min, max } = dockBounds();
      setDockHeight(Math.round(Math.min(max, Math.max(min, height))));
    },
    [dockBounds],
  );

  const finishResize = useCallback((event?: ReactPointerEvent<HTMLDivElement>) => {
    const active = resizeRef.current;
    if (!active) return;
    if (event && (!event.isPrimary || event.pointerId !== active.pointerId)) return;
    resizeRef.current = null;
    setResizing(false);
    if (event?.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const startResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!open || !event.isPrimary || event.button !== 0 || !dockRef.current) return;
      event.preventDefault();
      const currentHeight = dockRef.current.getBoundingClientRect().height;
      const { min, max } = dockBounds();
      const startHeight = Math.round(Math.min(max, Math.max(min, currentHeight)));
      resizeRef.current = { pointerId: event.pointerId, startY: event.clientY, startHeight };
      setDockHeight(startHeight);
      setResizing(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [dockBounds, open],
  );

  const moveResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const active = resizeRef.current;
      if (!active || !event.isPrimary || event.pointerId !== active.pointerId) return;
      updateDockHeight(active.startHeight + event.clientY - active.startY);
    },
    [updateDockHeight],
  );

  const keyResize = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (!open) return;
      const current = dockHeight ?? dockRef.current?.getBoundingClientRect().height ?? dockBounds().min;
      const { min, max } = dockBounds();
      let next: number | null = null;
      if (event.key === "ArrowUp") next = current - 16;
      if (event.key === "ArrowDown") next = current + 16;
      if (event.key === "Home") next = min;
      if (event.key === "End") next = max;
      if (next === null) return;
      event.preventDefault();
      updateDockHeight(next);
    },
    [dockBounds, dockHeight, open, updateDockHeight],
  );

  useEffect(() => {
    if (!open || dockHeight === null) return;
    const constrain = () => {
      setDockHeight((cur) => {
        if (cur === null) return null;
        const { min, max } = dockBounds();
        return Math.round(Math.min(max, Math.max(min, cur)));
      });
    };
    window.addEventListener("resize", constrain);
    return () => window.removeEventListener("resize", constrain);
  }, [dockBounds, dockHeight, open]);

  useLayoutEffect(() => {
    if (open) {
      if (!rendered) {
        setRendered(true);
        return;
      }
      dockRef.current?.getBoundingClientRect();
      setExpanded(true);
    } else {
      setExpanded(false);
      if (!rendered) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setRendered(false);
        return;
      }
      const timer = window.setTimeout(() => setRendered(false), 320);
      return () => window.clearTimeout(timer);
    }
  }, [open, rendered]);

  // Triggered when user clicks/drags manual TP line directly on K-line chart
  useEffect(() => {
    if (!manualTpEdit) return;
    setEditPos({
      pos: manualTpEdit.position,
      sl: manualTpEdit.position.stopLoss || "",
      tp: manualTpEdit.price > 0 ? manualTpEdit.price.toFixed(pricePrecision) : manualTpEdit.position.takeProfit || "",
    });
  }, [manualTpEdit, pricePrecision]);

  const loadHistory = useCallback(async () => {
    if (!bound) return;
    setHistoryState("loading");
    try {
      const res = await bitgetCfdApi.history(40);
      setHistoryOrders(res.orders ?? []);
      setHistoryLogs(res.logs ?? []);
      setHistoryState("ready");
    } catch {
      setHistoryState("error");
    }
  }, [bound]);

  useEffect(() => {
    if (open && tab === "history" && bound) {
      void loadHistory();
    }
  }, [open, tab, bound, loadHistory]);

  async function runAction(fn: () => Promise<unknown>, okText: string) {
    setBusy(true);
    setNotice("");
    try {
      await fn();
      setNotice(okText);
      onChanged();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "操作失败，请重试");
    } finally {
      setBusy(false);
    }
  }

  async function closeList(rows: GoldPosition[], label: string) {
    if (!rows.length) return;
    setBusy(true);
    setNotice("");
    let ok = 0;
    let fail = 0;
    let firstErr = "";
    for (const row of rows) {
      try {
        await bitgetCfdApi.closePosition(row.positionId, row.qty);
        ok += 1;
      } catch (err) {
        fail += 1;
        if (!firstErr) firstErr = err instanceof Error ? err.message : "平仓失败";
      }
    }
    setBatchConfirm(null);
    setConfirmRow(null);
    setNotice(fail ? `${label}完成：成功 ${ok} 笔，失败 ${fail} 笔（${firstErr}）` : `${label}完成，已平仓 ${ok} 笔`);
    onChanged();
    setBusy(false);
  }

  function closeEditPos() {
    setEditPos(null);
    onManualTpEditClose?.();
  }

  const editPosDialog = editPos && (
    <div className="pg-confirm-backdrop" onClick={closeEditPos}>
      <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="修改持仓止盈止损" onClick={(e) => e.stopPropagation()}>
        <header>
          <strong>修改止盈止损 · {editPos.pos.symbol}</strong>
          <button type="button" aria-label="关闭" onClick={closeEditPos}><X size={15} /></button>
        </header>
        <p>
          {editPos.pos.side === "buy" ? "多仓" : "空仓"} {editPos.pos.qty} 手 · 开仓价 {fmt(editPos.pos.openPrice, pricePrecision)}
        </p>
        {editPos.pos.strategyStatus === 1 && editPos.tp.trim() !== "" && editPos.tp.trim() !== (editPos.pos.takeProfit || "") && (
          <div className="tp-be-warning" role="status">
            <strong>设置手动止盈提示</strong>
            <p>同时设置硬止盈价后，达到目标价会直接整仓平仓；若想纯手动止盈，可在「自动止盈」弹窗中停止策略。</p>
          </div>
        )}
        <label className="tp-price-row">
          <span>止损价 (SL)</span>
          <input
            value={editPos.sl}
            inputMode="decimal"
            placeholder="留空不修改"
            onChange={(e) => setEditPos({ ...editPos, sl: e.target.value.replace(/[^\d.]/g, "") })}
          />
        </label>
        <label className="tp-price-row">
          <span>止盈价 (TP)</span>
          <input
            value={editPos.tp}
            inputMode="decimal"
            placeholder="留空不修改"
            onChange={(e) => setEditPos({ ...editPos, tp: e.target.value.replace(/[^\d.]/g, "") })}
          />
        </label>
        <footer>
          <button type="button" disabled={busy} onClick={closeEditPos}>取消</button>
          <button
            type="button"
            className="is-long"
            disabled={busy || (!editPos.sl.trim() && !editPos.tp.trim())}
            onClick={async () => {
              const target = editPos;
              await runAction(
                () =>
                  bitgetCfdApi.modify({
                    positionId: target.pos.positionId,
                    orderId: target.pos.orderId || undefined,
                    ...(target.sl.trim() ? { stopLoss: target.sl.trim() } : {}),
                    ...(target.tp.trim() ? { takeProfit: target.tp.trim() } : {}),
                  }),
                "持仓止盈止损已更新",
              );
              closeEditPos();
            }}
          >
            {busy ? "提交中…" : "确认修改"}
          </button>
        </footer>
      </div>
    </div>
  );

  if (!rendered) return editPosDialog;

  const dockCollapsed = !open || !expanded;
  const rowsWithPnl = positions.map((pos) => ({ pos, pnl: livePositionPnl(pos, ticker, contractSize) }));
  const profitRows = rowsWithPnl.filter((r) => r.pnl > 0);
  const lossRows = rowsWithPnl.filter((r) => r.pnl < 0);
  const profitPnl = profitRows.reduce((acc, r) => acc + r.pnl, 0);
  const lossPnl = lossRows.reduce((acc, r) => acc + r.pnl, 0);
  const totalPnl = rowsWithPnl.reduce((acc, r) => acc + r.pnl, 0);

  return (
    <div
      ref={dockRef}
      className={`positions-dock${dockCollapsed ? " dock-closing" : ""}${resizing ? " is-resizing" : ""}`}
      style={dockCollapsed || dockHeight === null ? undefined : { height: `${dockHeight}px` }}
      role="dialog"
      aria-label="Bitget 黄金交易抽屉"
    >
      <div className="positions-dock-content">
        <div className="positions-dock-topbar">
          {marketSwitch && <>{marketSwitch}<span className="positions-dock-sep" aria-hidden="true" /></>}
          <div className="positions-dock-tabs" role="tablist" aria-label="交易信息分类">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "positions"}
              className={`positions-dock-tab ${tab === "positions" ? "active" : ""}`}
              onClick={() => { setTab("positions"); setNotice(""); }}
            >
              持仓{positions.length ? ` ${positions.length}` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "orders"}
              className={`positions-dock-tab ${tab === "orders" ? "active" : ""}`}
              onClick={() => { setTab("orders"); setNotice(""); }}
            >
              委托{orders.length ? ` ${orders.length}` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "history"}
              className={`positions-dock-tab ${tab === "history" ? "active" : ""}`}
              onClick={() => { setTab("history"); setNotice(""); }}
            >
              历史
            </button>
          </div>

          {tab === "positions" && (
            <div className="positions-dock-overview" aria-label="持仓盈亏汇总">
              <div className="positions-dock-pnl-summary">
                <span className="positions-dock-pnl-item is-profit">
                  <span className="positions-dock-pnl-label"><span>盈利单</span></span>
                  <strong>{signedUsd(profitPnl)}</strong>
                </span>
                <span className="positions-dock-pnl-item is-loss">
                  <span className="positions-dock-pnl-label"><span>亏损单</span></span>
                  <strong>{signedUsd(lossPnl)}</strong>
                </span>
                <span className={`positions-dock-pnl-item is-total ${totalPnl > 0 ? "has-profit" : totalPnl < 0 ? "has-loss" : "is-zero"}`}>
                  <span className="positions-dock-pnl-label"><span>总盈亏</span></span>
                  <strong>{signedUsd(totalPnl)}</strong>
                </span>
                {exposure && (
                  <span className="bg-dock-exposure">
                    多 <b>{exposure.longLots}</b> · 空 <b>{exposure.shortLots}</b> · 净 <b>{exposure.netLots}</b> 手
                  </span>
                )}
              </div>
              <div className="positions-dock-batch-actions">
                <button
                  type="button"
                  className="positions-dock-batch-action is-profit"
                  disabled={busy || !profitRows.length}
                  onClick={() => {
                    const rows = profitRows.map((r) => r.pos);
                    if (skipCloseConfirmation) void closeList(rows, "一键平盈利单");
                    else setBatchConfirm({ label: "盈利单", kind: "profit", rows });
                  }}
                >
                  一键平盈利单
                </button>
                <button
                  type="button"
                  className="positions-dock-batch-action is-loss"
                  disabled={busy || !lossRows.length}
                  onClick={() => {
                    const rows = lossRows.map((r) => r.pos);
                    if (skipCloseConfirmation) void closeList(rows, "一键平亏损单");
                    else setBatchConfirm({ label: "亏损单", kind: "loss", rows });
                  }}
                >
                  一键平亏损单
                </button>
                <button
                  type="button"
                  className="positions-dock-batch-action is-total"
                  disabled={busy || !positions.length}
                  onClick={() => {
                    if (skipCloseConfirmation) void runAction(() => bitgetCfdApi.closeAll(), "已提交一键全平");
                    else setBatchConfirm({ label: "全部黄金持仓", kind: "all", rows: positions });
                  }}
                >
                  一键全平
                </button>
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="positions-dock-overview">
              <div className="positions-dock-batch-actions">
                <button
                  type="button"
                  className="positions-dock-batch-action is-loss"
                  disabled={busy || !orders.length}
                  onClick={() => setBatchConfirm({ label: "全部黄金挂单", kind: "cancel_all" })}
                >
                  一键全撤
                </button>
              </div>
            </div>
          )}

          {tab === "history" && (
            <div className="positions-dock-overview">
              <button
                type="button"
                className="positions-dock-filter"
                disabled={historyState === "loading"}
                onClick={() => void loadHistory()}
              >
                <RefreshCw size={12} className={historyState === "loading" ? "spin" : ""} /> 刷新
              </button>
            </div>
          )}

          {tab === "positions" && (
            <label className="positions-dock-no-confirm-toggle" title="批量和逐笔平仓均跳过确认">
              <span>无需确认</span>
              <input
                type="checkbox"
                aria-label="无需确认"
                checked={skipCloseConfirmation}
                onChange={(e) => setSkipCloseConfirmation(e.target.checked)}
              />
            </label>
          )}
        </div>

        <div className="positions-dock-body">
          {tab === "positions" && (
            <>
              <div className="positions-dock-head bg-dock-pos-grid" role="row">
                <span>方向/品种</span>
                <span>手数/保证金</span>
                <span>开仓价/现价</span>
                <span>实时浮盈亏</span>
                <span>隔夜费</span>
                <span>硬止损</span>
                <span>手动止盈</span>
                <span>保本</span>
                <span>操作</span>
              </div>
              <div className="positions-dock-list">
                {!bound && <p className="positions-dock-empty">请先在顶部绑定 Bitget TradFi API Key</p>}
                {bound && positions.length === 0 && <p className="positions-dock-empty">暂无黄金持仓</p>}
                {rowsWithPnl.map(({ pos, pnl }) => {
                  const isBuy = pos.side === "buy";
                  const mark = isBuy
                    ? (ticker?.bid ?? ticker?.mid ?? num(pos.currentPrice))
                    : (ticker?.ask ?? ticker?.mid ?? num(pos.currentPrice));
                  const beSet = isGoldBreakEvenSet(pos);
                  const slNum = num(pos.stopLoss);
                  const tpNum = num(pos.takeProfit);
                  const slEst = slNum > 0 ? (isBuy ? slNum - num(pos.openPrice) : num(pos.openPrice) - slNum) * num(pos.qty) * contractSize : null;
                  const tpEst = tpNum > 0 ? (isBuy ? tpNum - num(pos.openPrice) : num(pos.openPrice) - tpNum) * num(pos.qty) * contractSize : null;
                  return (
                    <div key={pos.positionId} className="positions-dock-row bg-dock-pos-grid" role="row">
                      <span className="pd-symbol">
                        <em className={`pd-side ${isBuy ? "long" : "short"}`}>{isBuy ? "多" : "空"}</em>
                        <strong>{pos.symbol}</strong>
                      </span>
                      <span>
                        {pos.qty} 手 / ${fmt(pos.margin)}
                      </span>
                      <span>
                        {fmt(pos.openPrice, pricePrecision)} / {mark > 0 ? fmt(mark, pricePrecision) : "—"}
                      </span>
                      <span className={pnl >= 0 ? "pd-up" : "pd-down"}>{signedUsd(pnl)}</span>
                      <span>${fmt(pos.swap)}</span>
                      <span>
                        <button
                          type="button"
                          className={`pd-tp-set${slNum > 0 ? " is-set" : ""}`}
                          onClick={() => setEditPos({ pos, sl: pos.stopLoss || "", tp: pos.takeProfit || "" })}
                        >
                          {slNum > 0 ? `${fmt(slNum, pricePrecision)}${slEst !== null ? ` (${signedUsd(slEst)})` : ""}` : "设置止损"}
                        </button>
                      </span>
                      <span>
                        <button
                          type="button"
                          className={`pd-tp-set${tpNum > 0 ? " is-set" : ""}`}
                          onClick={() => setEditPos({ pos, sl: pos.stopLoss || "", tp: pos.takeProfit || "" })}
                        >
                          {tpNum > 0 ? `${fmt(tpNum, pricePrecision)}${tpEst !== null ? ` (${signedUsd(tpEst)})` : ""}` : pos.strategyStatus === 1 ? "手动止盈" : "未设置"}
                        </button>
                      </span>
                      <span>
                        <button
                          type="button"
                          className={`pd-be-set${beSet ? " is-set" : ""}`}
                          disabled={busy}
                          onClick={() => setBePos({ pos, offset: "0" })}
                        >
                          {beSet ? "已保本" : "一键保本"}
                        </button>
                      </span>
                      <span className="pd-actions">
                        <button
                          type="button"
                          className={`pg-tp-btn ${pos.strategyStatus === 1 ? "is-running" : ""}`}
                          onClick={() => {
                            setStrategyPos(pos);
                            setRebindSelectedId(pos.strategyId ?? strategies[0]?.id ?? null);
                          }}
                        >
                          {pos.strategyStatus === 1 ? "自动止盈中" : pos.strategyStatus === 2 ? "策略已停" : "自动止盈"}
                        </button>
                        <button
                          type="button"
                          className="pg-close-btn pd-maker-close"
                          disabled={busy}
                          onClick={() => setCloseModal({ pos, qty: pos.qty })}
                        >
                          分批平仓
                        </button>
                        <button
                          type="button"
                          className="pg-close-btn"
                          disabled={busy}
                          onClick={() => {
                            if (skipCloseConfirmation) {
                              void runAction(() => bitgetCfdApi.closePosition(pos.positionId, pos.qty), "已提交市价平仓");
                            } else {
                              setConfirmRow(pos);
                            }
                          }}
                        >
                          立即平仓
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === "orders" && (
            <>
              <div className="positions-dock-head bg-dock-ord-grid" role="row">
                <span>方向/品种</span>
                <span>类型</span>
                <span>手数</span>
                <span>委托价</span>
                <span>预设止损</span>
                <span>预设止盈</span>
                <span>创建时间</span>
                <span>操作</span>
              </div>
              <div className="positions-dock-list">
                {!bound && <p className="positions-dock-empty">请先绑定 Bitget TradFi API Key</p>}
                {bound && orders.length === 0 && <p className="positions-dock-empty">暂无黄金挂单</p>}
                {orders.map((order) => (
                  <div key={order.orderId} className="positions-dock-row bg-dock-ord-grid" role="row">
                    <span className="pd-symbol">
                      <em className={`pd-side ${order.side === "buy" ? "long" : "short"}`}>{order.side === "buy" ? "多" : "空"}</em>
                      <strong>{order.symbol}</strong>
                    </span>
                    <span>{order.orderType || "LIMIT"}</span>
                    <span>{order.qty} 手</span>
                    <span>{fmt(order.price, pricePrecision)}</span>
                    <span>{num(order.stopLoss) > 0 ? fmt(order.stopLoss, pricePrecision) : "—"}</span>
                    <span>{num(order.takeProfit) > 0 ? fmt(order.takeProfit, pricePrecision) : "—"}</span>
                    <span>{order.createTime ? new Date(Number(order.createTime)).toLocaleString("zh-CN", { hour12: false }) : "—"}</span>
                    <span className="pd-actions">
                      <button
                        type="button"
                        className="pg-tp-btn"
                        disabled={busy}
                        onClick={() =>
                          setEditOrder({
                            order,
                            price: order.price || "",
                            sl: order.stopLoss || "",
                            tp: order.takeProfit || "",
                          })
                        }
                      >
                        改单
                      </button>
                      <button
                        type="button"
                        className="pg-close-btn"
                        disabled={busy}
                        onClick={() => void runAction(() => bitgetCfdApi.cancelOrder(order.orderId), "挂单已撤销")}
                      >
                        撤单
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "history" && (
            <div className="positions-dock-list bg-dock-history-wrap">
              {historyState === "loading" && (
                <p className="positions-dock-empty"><LoaderCircle size={14} className="spin" /> 正在加载历史记录…</p>
              )}
              {historyState === "error" && (
                <p className="positions-dock-empty">历史记录加载失败，请点击刷新重试</p>
              )}
              {historyState === "ready" && !historyOrders.length && !historyLogs.length && (
                <p className="positions-dock-empty">暂无历史成交与操作日志</p>
              )}
              {historyState === "ready" && (historyOrders.length > 0 || historyLogs.length > 0) && (
                <div className="bg-dock-history-cols">
                  <div>
                    <div className="bg-dock-subhead">最近成交 / 历史订单 ({historyOrders.length})</div>
                    {historyOrders.length === 0 ? (
                      <p className="positions-dock-empty">暂无历史订单</p>
                    ) : (
                      historyOrders.map((row) => {
                        const pnl = num(row.pnl);
                        return (
                          <div key={`${row.orderId}-${row.time}`} className="bg-dock-hist-row">
                            <span className={`pd-side ${row.side === "buy" ? "long" : "short"}`}>{row.side === "buy" ? "多" : "空"}</span>
                            <span>{row.qty} 手 @ {fmt(row.price, pricePrecision)}</span>
                            <span className={pnl >= 0 ? "pd-up" : "pd-down"}>{signedUsd(pnl)}</span>
                            <span className="bg-dock-muted">{row.status}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div>
                    <div className="bg-dock-subhead">执行与策略日志 ({historyLogs.length})</div>
                    {historyLogs.length === 0 ? (
                      <p className="positions-dock-empty">暂无操作日志</p>
                    ) : (
                      historyLogs.map((log) => (
                        <div key={log.id} className="bg-dock-hist-row">
                          <span className={`bg-log-badge ${log.ok ? "ok" : "bad"}`}>{log.action}</span>
                          <span>{log.side ? `${log.side.toUpperCase()} ` : ""}{log.qty ? `${log.qty}手` : ""}</span>
                          <span className={log.ok ? "pd-up" : "pd-down"}>{log.ok ? "成功" : log.errorMessage || "失败"}</span>
                          <span className="bg-dock-muted">{new Date(log.createdAt).toLocaleString("zh-CN", { hour12: false })}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {notice && <p className="positions-dock-notice">{notice}</p>}
        </div>
      </div>

      <div
        className="positions-dock-resize-handle"
        role="separator"
        aria-orientation="horizontal"
        aria-label="调整交易抽屉高度"
        aria-valuemin={Math.round(dockBounds().min)}
        aria-valuemax={Math.round(dockBounds().max)}
        aria-valuenow={Math.round(dockHeight ?? dockRef.current?.getBoundingClientRect().height ?? dockBounds().min)}
        tabIndex={0}
        onPointerDown={startResize}
        onPointerMove={moveResize}
        onPointerUp={finishResize}
        onPointerCancel={finishResize}
        onLostPointerCapture={() => finishResize()}
        onKeyDown={keyResize}
      />

      {editPosDialog}

      {editOrder && (
        <div className="pg-confirm-backdrop" onClick={() => setEditOrder(null)}>
          <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="修改挂单" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>修改挂单 · {editOrder.order.symbol}</strong>
              <button type="button" aria-label="关闭" onClick={() => setEditOrder(null)}><X size={15} /></button>
            </header>
            <label className="tp-price-row">
              <span>委托价</span>
              <input value={editOrder.price} inputMode="decimal" onChange={(e) => setEditOrder({ ...editOrder, price: e.target.value.replace(/[^\d.]/g, "") })} />
            </label>
            <label className="tp-price-row">
              <span>止损价</span>
              <input value={editOrder.sl} inputMode="decimal" placeholder="可选" onChange={(e) => setEditOrder({ ...editOrder, sl: e.target.value.replace(/[^\d.]/g, "") })} />
            </label>
            <label className="tp-price-row">
              <span>止盈价</span>
              <input value={editOrder.tp} inputMode="decimal" placeholder="可选" onChange={(e) => setEditOrder({ ...editOrder, tp: e.target.value.replace(/[^\d.]/g, "") })} />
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
                    "挂单已修改",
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

      {bePos && (
        <div className="pg-confirm-backdrop" onClick={() => setBePos(null)}>
          <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="一键推保本" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>一键推保本 · {bePos.pos.symbol}</strong>
              <button type="button" aria-label="关闭" onClick={() => setBePos(null)}><X size={15} /></button>
            </header>
            <p>
              将 {bePos.pos.side === "buy" ? "多仓" : "空仓"}（开仓价 {fmt(bePos.pos.openPrice, pricePrecision)}）的硬止损推至开仓价 + 点差/手续费保护偏移。
            </p>
            <div className="bg-quick-chips">
              {["0", "0.30", "0.50", "1.00"].map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`bg-gold-chip ${bePos.offset === v ? "active" : ""}`}
                  onClick={() => setBePos({ ...bePos, offset: v })}
                >
                  +${v}
                </button>
              ))}
            </div>
            <label className="tp-price-row">
              <span>保护偏移 (USD)</span>
              <input value={bePos.offset} inputMode="decimal" onChange={(e) => setBePos({ ...bePos, offset: e.target.value.replace(/[^\d.]/g, "") })} />
            </label>
            <p className="positions-dock-notice">
              目标止损价：
              {fmt(
                bePos.pos.side === "buy"
                  ? num(bePos.pos.openPrice) + num(bePos.offset)
                  : num(bePos.pos.openPrice) - num(bePos.offset),
                pricePrecision,
              )}
              （仅浮盈时有效，不影响正在运行的自动止盈策略）
            </p>
            <footer>
              <button type="button" disabled={busy} onClick={() => setBePos(null)}>取消</button>
              <button
                type="button"
                className="is-long"
                disabled={busy}
                onClick={async () => {
                  const target = bePos;
                  await runAction(() => bitgetCfdApi.breakEven(target.pos.positionId, target.offset || "0"), "已推至保本止损");
                  setBePos(null);
                }}
              >
                {busy ? "提交中…" : "确认推保本"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {closeModal && (
        <div className="pg-confirm-backdrop" onClick={() => setCloseModal(null)}>
          <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="分批平仓" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>分批平仓 · {closeModal.pos.symbol}</strong>
              <button type="button" aria-label="关闭" onClick={() => setCloseModal(null)}><X size={15} /></button>
            </header>
            <p>当前持仓：{closeModal.pos.qty} 手（最小步进 {qtyStep} 手）</p>
            <div className="bg-quick-chips">
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const maxL = num(closeModal.pos.qty);
                const val = ratio === 1 ? maxL : alignLots(maxL * ratio, qtyStep, minQty, maxL);
                return (
                  <button
                    key={ratio}
                    type="button"
                    className="bg-gold-chip"
                    onClick={() => setCloseModal({ ...closeModal, qty: formatLots(val, qtyStep) })}
                  >
                    {Math.round(ratio * 100)}% ({formatLots(val, qtyStep)}手)
                  </button>
                );
              })}
            </div>
            <label className="tp-price-row">
              <span>平仓手数</span>
              <input value={closeModal.qty} inputMode="decimal" onChange={(e) => setCloseModal({ ...closeModal, qty: e.target.value.replace(/[^\d.]/g, "") })} />
            </label>
            <footer>
              <button type="button" disabled={busy} onClick={() => setCloseModal(null)}>取消</button>
              <button
                type="button"
                className="is-danger"
                disabled={busy || num(closeModal.qty) < minQty}
                onClick={async () => {
                  const target = closeModal;
                  await runAction(() => bitgetCfdApi.closePosition(target.pos.positionId, target.qty), `已平仓 ${target.qty} 手`);
                  setCloseModal(null);
                }}
              >
                {busy ? "提交中…" : "确认平仓"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {confirmRow && (
        <div className="pg-confirm-backdrop" onClick={() => setConfirmRow(null)}>
          <div className="pg-confirm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>确认平仓</strong>
              <button type="button" aria-label="关闭" onClick={() => setConfirmRow(null)}><X size={15} /></button>
            </header>
            <p>
              将以市价平掉 {confirmRow.symbol} {confirmRow.side === "buy" ? "多仓" : "空仓"} {confirmRow.qty} 手，确认继续？
            </p>
            <footer>
              <button type="button" disabled={busy} onClick={() => setConfirmRow(null)}>取消</button>
              <button
                type="button"
                className="is-danger"
                disabled={busy}
                onClick={async () => {
                  const target = confirmRow;
                  await runAction(() => bitgetCfdApi.closePosition(target.positionId, target.qty), "已提交市价平仓");
                  setConfirmRow(null);
                }}
              >
                {busy ? "平仓中…" : "确认平仓"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {batchConfirm && (
        <div className="pg-confirm-backdrop" onClick={() => setBatchConfirm(null)}>
          <div className="pg-confirm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>确认批量操作</strong>
              <button type="button" aria-label="关闭" onClick={() => setBatchConfirm(null)}><X size={15} /></button>
            </header>
            <p>
              {batchConfirm.kind === "cancel_all"
                ? "确认一键撤销全部黄金挂单？"
                : `将以市价平掉 ${batchConfirm.rows?.length ?? 0} 笔${batchConfirm.label}，确认继续？`}
            </p>
            <footer>
              <button type="button" disabled={busy} onClick={() => setBatchConfirm(null)}>取消</button>
              <button
                type="button"
                className="is-danger"
                disabled={busy}
                onClick={async () => {
                  const target = batchConfirm;
                  if (target.kind === "cancel_all") {
                    await runAction(() => bitgetCfdApi.cancelAll(), "已提交一键全撤");
                    setBatchConfirm(null);
                  } else if (target.kind === "all") {
                    await runAction(() => bitgetCfdApi.closeAll(), "已提交一键全平");
                    setBatchConfirm(null);
                  } else if (target.rows) {
                    await closeList(target.rows, `一键平${target.label}`);
                  }
                }}
              >
                {busy ? "处理中…" : "确认执行"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {strategyPos && (
        <div className="pg-confirm-backdrop" onClick={() => setStrategyPos(null)}>
          <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="黄金自动止盈策略管理" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>自动止盈策略 · {strategyPos.symbol}</strong>
              <button type="button" aria-label="关闭" onClick={() => setStrategyPos(null)}><X size={15} /></button>
            </header>
            <p className="positions-dock-notice">
              Bitget TradFi 无原生分批止盈和移动止损挂单，由服务端 5 秒守护引擎自动监测盈亏比、执行分批市价减仓并实时推进硬止损位。
            </p>
            {strategyPos.strategyConfig?.length > 0 ? (
              <>
                <p className="pg-tp-name">
                  {strategyPos.strategyName || "自动止盈"}
                  {strategyPos.strategyStatus === 1 ? "（运行中）" : strategyPos.strategyStatus === 2 ? "（已停止）" : ""}
                </p>
                <TpLevels levels={strategyPos.strategyConfig} />
                {strategyPos.triggeredLevels.length > 0 && (
                  <p className="positions-dock-notice">
                    已触发层级：{strategyPos.triggeredLevels.map((idx) => `L${idx + 1}`).join("、")}
                  </p>
                )}
              </>
            ) : (
              <p>该持仓尚未绑定自动止盈策略。</p>
            )}

            {strategies.length > 0 && (
              <div className="bg-strategy-pick-list">
                <div className="bg-dock-subhead">绑定或切换策略模板：</div>
                {strategies.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`be-option${rebindSelectedId === item.id ? " is-selected" : ""}`}
                    onClick={() => setRebindSelectedId(item.id)}
                  >
                    <strong>
                      {item.name}
                      {item.id === strategyPos.strategyId ? "（当前）" : ""}
                    </strong>
                    <small>
                      {item.levels.length
                        ? item.levels.map((lv) => `${lv.profitRR}R 减 ${lv.reducePosition}%`).join(" · ")
                        : "无层级"}
                    </small>
                  </button>
                ))}
              </div>
            )}

            <footer>
              {strategyPos.strategyStatus === 1 && (
                <button
                  type="button"
                  className="is-danger"
                  disabled={busy}
                  onClick={async () => {
                    const id = strategyPos.positionId;
                    await runAction(() => bitgetCfdApi.cancelPositionStrategy(id), "已停止该持仓的自动止盈策略（原硬止损保留）");
                    setStrategyPos(null);
                  }}
                >
                  停止策略
                </button>
              )}
              {rebindSelectedId !== null && (
                <button
                  type="button"
                  className="is-long"
                  disabled={busy}
                  onClick={async () => {
                    const id = strategyPos.positionId;
                    const sid = rebindSelectedId;
                    await runAction(() => bitgetCfdApi.rebindPositionStrategy(id, sid), "已更新持仓自动止盈策略");
                    setStrategyPos(null);
                  }}
                >
                  {strategyPos.strategyStatus === 1 ? "切换策略" : "启用该策略"}
                </button>
              )}
              <button type="button" onClick={() => setStrategyPos(null)}>关闭</button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
