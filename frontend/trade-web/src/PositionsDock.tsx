import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { LoaderCircle, X } from "lucide-react";
import { usePreference } from "./AccountProvider";
import { isLongSide, type HistoryRow, type OrderRow, type PositionRow, type PositionStrategyLevel } from "./lib/tradeApi";
import { useTradeApi } from "./TradeModeContext";
import { projectedPositionPnl } from "./lib/positionPnl";
import { formatEast8FullTime, formatEast8ShortTime, formatHoldingDuration } from "./lib/historyTime";
import { TpLevels } from "./Pages";

type DockTab = "positions" | "orders" | "history";
type BatchClose = { label: string; rows: PositionRow[] };
const HISTORY_FILTERS = [["all", "全部"], ["day", "一天内"], ["three-days", "三天"], ["week", "一周"]] as const;
type HistoryFilter = (typeof HISTORY_FILTERS)[number][0];
const DEFAULT_DOCK_HEIGHT = 182;
const POSITION_CLOSE_FEE_RATE = 0.0005;

const num = (value: number | string | null | undefined) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const fmt = (value: number | string | null | undefined, digits = 2) => num(value).toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const orderKind = (value: string) => ({ limit: "限价", maker: "Maker", stop_loss: "止损", take_profit: "止盈" }[value] ?? value);
const positionPnl = (row: PositionRow, prices: Record<string, number>) => {
  const mark = prices[row.symbol] ?? num(row.current_price);
  return projectedPositionPnl(row, mark) ?? num(row.pnl);
};
const signedPnl = (value: number) => {
  const magnitude = Math.abs(value).toLocaleString("zh-CN", { maximumFractionDigits: 2 });
  return value > 0 ? `+${magnitude}` : value < 0 ? `-${magnitude}` : "0";
};
const takeProfitPnl = (row: PositionRow, price: number) => {
  const reported = nullableNumber(row.manual_take_profit_pnl);
  if (reported !== null) return reported;
  return projectedPositionPnl(row, price);
};
const takeProfitCellText = (row: PositionRow) => {
  const price = nullableNumber(row.manual_take_profit_price);
  if (price === null || price <= 0) return row.strategy_status === 1 ? "手动止盈" : "未设置";
  const pnl = takeProfitPnl(row, price);
  return pnl === null ? fmt(price, 4) : `${fmt(price, 4)}（${signedPnl(pnl)} U）`;
};
const isBreakEvenSet = (row: PositionRow) => {
  if (row.break_even_set !== undefined) return Boolean(row.break_even_set);
  if (row.manual_take_profit_source === "break_even" && nullableNumber(row.manual_take_profit_price) !== null) return true;
  const stop = nullableNumber(row.market_stop_price) ?? nullableNumber(row.stop_loss_price);
  const entry = nullableNumber(row.open_price);
  if (stop === null || entry === null || stop <= 0 || entry <= 0) return false;
  return isLongSide(row.side) ? stop >= entry : stop <= entry;
};
const nullableNumber = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};
const feeFmt = (value: number, digits = 2) => value.toLocaleString("zh-CN", { useGrouping: false, maximumFractionDigits: digits });

function positionFeeText(row: PositionRow, mark: number): string {
  const snapshotAmount = num(row.position_amount);
  const snapshotPrice = num(row.current_price);
  // The snapshot notional already includes the remaining size and contract value.
  const closeNotional = snapshotPrice > 0 && mark > 0 ? snapshotAmount / snapshotPrice * mark : snapshotAmount;
  const closeFee = closeNotional > 0 && Number.isFinite(closeNotional) ? closeNotional * POSITION_CLOSE_FEE_RATE : null;
  const actual = row.entry_fee_status === "confirmed" ? nullableNumber(row.entry_realized_fee) : null;
  const asset = row.entry_fee_asset?.trim().toUpperCase();
  if (actual !== null && (actual === 0 || (asset && asset !== "MIXED"))) {
    const cost = Math.abs(actual);
    if (actual !== 0 && asset !== "USDT") return `${feeFmt(cost, 8)} ${asset}（估待核对）`;
    const total = closeFee === null ? "估待核对" : `估 ${feeFmt(cost + closeFee)}u`;
    return `${feeFmt(cost)}u（${total}）`;
  }
  const storedEstimate = Math.abs(num(row.estimated_total_fee));
  const estimate = storedEstimate || (closeFee === null ? null : closeFee * 2);
  return estimate === null ? "估：待核对" : `估：${feeFmt(estimate)}u`;
}

const nullableFmt = (value: number | string | null | undefined, digits = 2, missing = "待核对") => {
  const parsed = nullableNumber(value);
  return parsed === null ? missing : fmt(parsed, digits);
};
const nullableSignedPnl = (value: number | string | null | undefined, missing = "待核对") => {
  const parsed = nullableNumber(value);
  return parsed === null ? missing : `${signedPnl(parsed)} U`;
};

export function PositionsDock({ active, tradeRevision, rows, prices, open, onToggle, onOpenSymbol, onSelectHistory, onChanged, selectedSymbol, manualTpEdit, onManualTpEditClose, marketSwitch, activeTab, onTabChange }: {
  active: boolean;
  tradeRevision: number;
  rows: PositionRow[];
  prices: Record<string, number>;
  open: boolean;
  onToggle: () => void;
  onOpenSymbol: (symbol: string) => void;
  onSelectHistory?: (row: HistoryRow) => void;
  onChanged: () => void;
  selectedSymbol: string;
  manualTpEdit?: { row: PositionRow; price: number; at: number } | null;
  onManualTpEditClose?: () => void;
  marketSwitch?: ReactNode;
  activeTab?: DockTab;
  onTabChange?: (tab: DockTab) => void;
}) {
  const tradeApi = useTradeApi();
  const [localTab, setLocalTab] = useState<DockTab>("positions");
  const tab = activeTab ?? localTab;
  const setTab = useCallback((next: DockTab) => {
    setLocalTab(next);
    onTabChange?.(next);
  }, [onTabChange]);
  const [orderSnapshot, setOrderSnapshot] = useState<{ items: OrderRow[]; active_count: number } | null>(null);
  const [orderError, setOrderError] = useState("");
  const activeCount = orderSnapshot?.active_count ?? 0;
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [listState, setListState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [actionId, setActionId] = useState<string | null>(null);
  const [confirmRow, setConfirmRow] = useState<PositionRow | null>(null);
  const [makerConfirm, setMakerConfirm] = useState<PositionRow | null>(null);
  const [makerSubmitting, setMakerSubmitting] = useState<number | null>(null);
  const closeRevision = useRef(0);
  const [batchConfirm, setBatchConfirm] = useState<BatchClose | null>(null);
  const [skipCloseConfirmation, setSkipCloseConfirmation] = usePreference("skipCloseConfirmation", false,
    (value): value is boolean => typeof value === "boolean");
  const [tpRow, setTpRow] = useState<PositionRow | null>(null);
  const [switchStrategyRow, setSwitchStrategyRow] = useState<PositionRow | null>(null);
  const [tpPriceRow, setTpPriceRow] = useState<PositionRow | null>(null);
  const [tpInitialPrice, setTpInitialPrice] = useState<number | null>(null);
  const [beRow, setBeRow] = useState<PositionRow | null>(null);
  const [closing, setClosing] = useState(false);
  const [notice, setNotice] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");
  const historyFilterRef = useRef<HistoryFilter>("all");
  const [rendered, setRendered] = useState(open);
  const [expanded, setExpanded] = useState(open);
  const [dockHeight, setDockHeight] = useState<number | null>(null);
  const [resizing, setResizing] = useState(false);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const resizeRef = useRef<{ pointerId: number; startY: number; startHeight: number } | null>(null);

  const dockBounds = useCallback(() => {
    const dock = dockRef.current;
    const workspace = dock?.parentElement;
    const min = Math.min(DEFAULT_DOCK_HEIGHT, window.innerHeight * 0.58);
    // Leave a small chart viewport visible while resizing. The CSS height remains
    // responsive, but an explicit drag should be constrained to the current layout.
    const available = (workspace?.clientHeight || window.innerHeight) - 96;
    const max = Math.max(min, Math.min(window.innerHeight * 0.84, available));
    return { min, max };
  }, []);

  const updateDockHeight = useCallback((height: number) => {
    const { min, max } = dockBounds();
    setDockHeight(Math.round(Math.min(max, Math.max(min, height))));
  }, [dockBounds]);

  const finishResize = useCallback((event?: ReactPointerEvent<HTMLDivElement>) => {
    const active = resizeRef.current;
    if (!active) return;
    if (event && (!event.isPrimary || event.pointerId !== active.pointerId)) return;
    resizeRef.current = null;
    setResizing(false);
    if (event?.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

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
  }, [dockBounds, open]);

  const moveResize = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const active = resizeRef.current;
    if (!active || !event.isPrimary || event.pointerId !== active.pointerId) return;
    // The bottom edge follows the pointer: moving down increases the height.
    updateDockHeight(active.startHeight + event.clientY - active.startY);
  }, [updateDockHeight]);

  const keyResize = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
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
  }, [dockBounds, dockHeight, open, updateDockHeight]);

  useEffect(() => {
    if (!open || dockHeight === null) return;
    const constrainHeight = () => {
      setDockHeight((current) => {
        if (current === null) return null;
        const { min, max } = dockBounds();
        return Math.round(Math.min(max, Math.max(min, current)));
      });
    };
    window.addEventListener("resize", constrainHeight);
    return () => window.removeEventListener("resize", constrainHeight);
  }, [dockBounds, dockHeight, open]);

  useEffect(() => {
    if (!manualTpEdit) return;
    setTpInitialPrice(manualTpEdit.price);
    setTpPriceRow(manualTpEdit.row);
  }, [manualTpEdit]);

  useLayoutEffect(() => {
    if (open) {
      if (!rendered) {
        setRendered(true);
        return;
      }
      // Resolve the starting height before expanding, including a partly closed drawer.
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

  // The count is visible on every tab. Read it and the cards from one account snapshot.
  useEffect(() => {
    if (!open || !active) {
      setOrderSnapshot(null);
      setOrderError("");
      return;
    }
    let timer: number | undefined;
    let request: AbortController | undefined;
    const stop = () => {
      window.clearTimeout(timer);
      request?.abort();
    };
    const refresh = async () => {
      stop();
      if (document.hidden) return;
      const controller = new AbortController();
      request = controller;
      try {
        const data = await tradeApi.dockOrders(AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]));
        if (controller.signal.aborted) return;
        setOrderSnapshot(data);
        setOrderError("");
      } catch (error) {
        if (controller.signal.aborted) return;
        setOrderSnapshot(null);
        setOrderError(error instanceof Error ? error.message : "委托加载失败");
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, 5000);
      }
    };
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      stop();
    };
  }, [active, open, reloadVersion, tradeRevision]);

  const loadHistory = useCallback(async (filter: HistoryFilter, signal: AbortSignal) => {
    setListState("loading");
    try {
      const data = await tradeApi.history(filter, 1, signal, 10, true);
      if (signal.aborted) return;
      setHistory(data.items);
      setHistoryPage(data.pagination.page);
      setHistoryHasMore(data.pagination.has_next);
      setHistoryTotal(data.pagination.total);
      setListState("ready");
      if (data.exchange_refresh_required) {
        try {
          const refreshed = await tradeApi.history(filter, 1, signal, 10, false);
          if (signal?.aborted) return;
          setHistory(refreshed.items);
          setHistoryPage(refreshed.pagination.page);
          setHistoryHasMore(refreshed.pagination.has_next);
          setHistoryTotal(refreshed.pagination.total);
        } catch (error) {
          if (!signal?.aborted) setNotice(error instanceof Error ? error.message : "历史财务信息同步失败，已保留本地记录");
        }
      }
    } catch (error) {
      if (signal?.aborted) return;
      setNotice(error instanceof Error ? error.message : "列表加载失败");
      setListState("error");
    }
  }, []);

  const loadMoreHistory = useCallback(async () => {
    if (tab !== "history" || !historyHasMore || historyLoadingMore) return;
    const filter = historyFilter;
    setHistoryLoadingMore(true);
    try {
      const nextPage = historyPage + 1;
      const data = await tradeApi.history(filter, nextPage, undefined, 10, true);
      if (filter !== historyFilterRef.current) return;
      let pageItems = data.items;
      let pagination = data.pagination;
      if (data.exchange_refresh_required) {
        try {
          const refreshed = await tradeApi.history(filter, nextPage, undefined, 10, false);
          pageItems = refreshed.items;
          pagination = refreshed.pagination;
        } catch {
          setNotice("历史财务信息同步失败，已保留本地记录");
        }
      }
      if (filter !== historyFilterRef.current) return;
      setHistory((current) => [...current, ...pageItems]);
      setHistoryPage(pagination.page);
      setHistoryHasMore(pagination.has_next);
      setHistoryTotal(pagination.total);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "更多历史加载失败");
    } finally {
      setHistoryLoadingMore(false);
    }
  }, [historyHasMore, historyLoadingMore, historyPage, historyFilter, tab]);

  useEffect(() => {
    historyFilterRef.current = historyFilter;
  }, [historyFilter]);

  useEffect(() => {
    if (!open || tab !== "history") return;
    const controller = new AbortController();
    setHistoryLoadingMore(false);
    void loadHistory(historyFilter, controller.signal);
    return () => controller.abort();
  }, [historyFilter, loadHistory, open, tab]);

  async function submitMakerClose(row: PositionRow) {
    if (closing || makerSubmitting !== null || row.maker_close_price) return;
    const revision = ++closeRevision.current;
    setMakerConfirm(null);
    setMakerSubmitting(row.id);
    setNotice("");
    try {
      const id = await tradeApi.submitCommand("position-close-maker", { position_id: row.id });
      const result = await tradeApi.pollCommand(id);
      // A market takeover has priority over a late Maker acknowledgement.
      if (revision === closeRevision.current) {
        const fallback = result.status === "SUCCEEDED" ? "Maker 委托已提交，请查看持仓"
          : result.status === "FAILED" ? "Maker 挂单失败" : "Maker 挂单结果待核对，请勿重复提交";
        setNotice(result.result?.message || fallback);
      }
    } catch (error) {
      if (revision === closeRevision.current) {
        setNotice(error instanceof Error ? error.message : "Maker 挂单结果待核对，请查看持仓");
      }
    } finally {
      setMakerSubmitting(null);
      onChanged();
    }
  }

  async function closePositions(targetRows: PositionRow[]) {
    if (!targetRows.length) return;
    ++closeRevision.current;
    setClosing(true);
    setNotice("");
    let succeeded = 0;
    let failed = 0;
    let unknown = 0;
    let failureMessage = "";
    let successMessage = "";
    for (const row of targetRows) {
      try {
        const commandId = await tradeApi.submitCommand("position-close", { position_id: row.id });
        const result = await tradeApi.pollCommand(commandId);
        if (result.status === "SUCCEEDED") {
          succeeded += 1;
          successMessage = result.result?.message || "平仓命令已确认";
        }
        else if (result.status === "FAILED") {
          failed += 1;
          if (!failureMessage) failureMessage = result.result?.message ?? "平仓失败，请重试";
        }
        else unknown += 1;
      } catch (error) {
        failed += 1;
        if (!failureMessage) failureMessage = error instanceof Error ? error.message : "平仓请求失败";
      }
    }
    setConfirmRow(null);
    setBatchConfirm(null);
    if (targetRows.length === 1) {
      setNotice(succeeded ? successMessage : unknown ? "平仓结果待确认，已刷新持仓" : failureMessage || "平仓失败，请重试");
    } else {
      const parts = [`已确认 ${succeeded} 笔`];
      if (failed) parts.push(`失败 ${failed} 笔`);
      if (unknown) parts.push(`待确认 ${unknown} 笔`);
      setNotice(`批量平仓完成，${parts.join("，")}`);
    }
    onChanged();
    setClosing(false);
  }

  function closePosition(row: PositionRow) {
    void closePositions([row]);
  }

  function requestBatchClose(label: string, targetRows: PositionRow[]) {
    if (!targetRows.length) {
      setNotice(`暂无${label}`);
      return;
    }
    if (skipCloseConfirmation) {
      void closePositions(targetRows);
      return;
    }
    setBatchConfirm({ label, rows: targetRows });
  }

  async function runOrderAction(row: OrderRow, kind: "cancel" | "chase") {
    setActionId(row.id);
    setNotice("");
    try {
      const action = row.order_kind === "maker" ? "maker-fallback" : kind === "cancel" ? "limit-cancel" : "limit-chase";
      const payload = row.order_kind === "maker"
        ? { client_request_id: row.client_request_id, ...(kind === "cancel" ? { cancel_only: true } : {}) }
        : { limit_order_id: row.source_id };
      const commandId = await tradeApi.submitCommand(action, payload);
      const result = await tradeApi.pollCommand(commandId);
      setNotice(result.status === "SUCCEEDED"
        ? (kind === "cancel" ? "委托已取消/撤销" : "追单已确认，成交以交易所为准")
        : result.status === "FAILED" ? (result.result?.message ?? "委托操作失败")
        : "委托结果待确认");
      if (result.status === "SUCCEEDED") onChanged();
      else setReloadVersion((value) => value + 1);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "委托操作失败");
    } finally {
      setActionId(null);
    }
  }

  const closeTpPrice = () => {
    setTpPriceRow(null);
    setTpInitialPrice(null);
    onManualTpEditClose?.();
  };
  const tpDialog = tpPriceRow && <TpPriceDialog row={tpPriceRow} initialPrice={tpInitialPrice}
    markPrice={prices[tpPriceRow.symbol] ?? num(tpPriceRow.current_price)} onClose={closeTpPrice}
    onDone={(message) => { closeTpPrice(); onChanged(); setNotice(message); }} />;
  if (!rendered) return tpDialog;
  const dockCollapsed = !open || !expanded;
  const profitRows = rows.filter((row) => positionPnl(row, prices) > 0);
  const lossRows = rows.filter((row) => positionPnl(row, prices) < 0);
  const profitPnl = profitRows.reduce((total, row) => total + positionPnl(row, prices), 0);
  const lossPnl = lossRows.reduce((total, row) => total + positionPnl(row, prices), 0);
  const totalPnl = rows.reduce((total, row) => total + positionPnl(row, prices), 0);

  return <div ref={dockRef} className={`positions-dock${dockCollapsed ? " dock-closing" : ""}${resizing ? " is-resizing" : ""}`} style={dockCollapsed || dockHeight === null ? undefined : { height: `${dockHeight}px` }} role="dialog" aria-label="交易抽屉">
    <div className="positions-dock-content">
    <div className="positions-dock-topbar">
      {marketSwitch && <>{marketSwitch}<span className="positions-dock-sep" aria-hidden="true" /></>}
      <div className="positions-dock-tabs" role="tablist" aria-label="交易信息分类">
        {(["positions", "orders", "history"] as const).map((value) => <button key={value} type="button" role="tab" aria-selected={tab === value} className={`positions-dock-tab ${tab === value ? "active" : ""}`} onClick={() => { setTab(value); setNotice(""); }}>
          {value === "positions" ? `持仓${rows.length ? ` ${rows.length}` : ""}` : value === "orders" ? `委托${activeCount > 0 ? ` ${activeCount}` : ""}` : "历史"}
        </button>)}
      </div>
      {tab === "positions" && <div className="positions-dock-overview" aria-label="持仓盈亏汇总">
        <div className="positions-dock-pnl-summary">
          <span className="positions-dock-pnl-item is-profit"><span className="positions-dock-pnl-label"><span>盈利单</span></span><strong>{signedPnl(profitPnl)}</strong></span>
          <span className="positions-dock-pnl-item is-loss"><span className="positions-dock-pnl-label"><span>亏损单</span></span><strong>{signedPnl(lossPnl)}</strong></span>
          <span className={`positions-dock-pnl-item is-total ${totalPnl > 0 ? "has-profit" : totalPnl < 0 ? "has-loss" : "is-zero"}`}><span className="positions-dock-pnl-label"><span>总盈亏</span></span><strong>{signedPnl(totalPnl)}</strong></span>
        </div>
        <div className="positions-dock-batch-actions">
          <button type="button" className="positions-dock-batch-action is-profit" disabled={closing || !profitRows.length} onClick={() => requestBatchClose("盈利单", profitRows)}>一键平盈利单</button>
          <button type="button" className="positions-dock-batch-action is-loss" disabled={closing || !lossRows.length} onClick={() => requestBatchClose("亏损单", lossRows)}>一键平亏损单</button>
          <button type="button" className="positions-dock-batch-action is-total" disabled={closing || !rows.length} onClick={() => requestBatchClose("全部持仓", rows)}>一键平全部单</button>
        </div>
      </div>}
      {tab === "history" && <div className="positions-dock-history-filters" role="group" aria-label="历史时间周期">
        {HISTORY_FILTERS.map(([value, label]) => <button key={value} type="button" className={`positions-dock-filter${historyFilter === value ? " active" : ""}`} aria-pressed={historyFilter === value} onClick={() => { setHistoryFilter(value); setNotice(""); }}>{label}</button>)}
      </div>}
      {tab === "positions" && <label className="positions-dock-no-confirm-toggle" title="批量和逐笔平仓均跳过确认"><span>无需确认</span><input type="checkbox" aria-label="无需确认" checked={skipCloseConfirmation} onChange={(event) => setSkipCloseConfirmation(event.target.checked)} /></label>}
    </div>
    <div className="positions-dock-body">
      {tab === "positions" && <><div className="positions-dock-head" role="row">
        <span>方向/币种</span><span>仓位/保证金</span><span>开仓价/现价</span><span>浮盈浮亏</span><span>手续费</span><span>市价止损</span><span>止盈</span><span>保本</span><span>操作</span>
      </div><div className="positions-dock-list">
        {rows.length === 0 && <p className="positions-dock-empty">暂无持仓</p>}
        {rows.map((row) => {
          const long = isLongSide(row.side);
          const mark = prices[row.symbol] ?? num(row.current_price);
          const entry = num(row.open_price);
          const notional = num(row.position_amount);
          const pnl = positionPnl(row, prices);
          const ratio = entry > 0 ? (mark - entry) / entry * 100 * (long ? 1 : -1) : num(row.pnl_ratio) * 100;
          const feeText = positionFeeText(row, mark);
          const openChart = () => onOpenSymbol(row.symbol);
          const handleRowKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
            if (event.target !== event.currentTarget) return;
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            openChart();
          };
          return <div key={row.id} className={`positions-dock-row${row.symbol === selectedSymbol ? " is-selected" : ""}`} role="row" tabIndex={0} aria-label={`查看 ${row.symbol} K线`} onClick={openChart} onKeyDown={handleRowKeyDown}>
            <span className="pd-symbol"><em className={`pd-side ${long ? "long" : "short"}`}>{long ? "多" : "空"}</em><button type="button" className="pd-symbol-name" onClick={(event) => { event.stopPropagation(); openChart(); }} aria-label={`查看 ${row.symbol} K线`}><strong>{row.symbol.replace(/USDT$/, "")}</strong><small>/usdt</small></button><small>x{row.leverage}</small></span>
            <span>{fmt(notional)} / {fmt(row.margin)} U</span><span>{fmt(entry, 4)} / {fmt(mark, 4)}</span>
            <span className={pnl >= 0 ? "pd-up" : "pd-down"}>{pnl >= 0 ? "+" : "-"}{fmt(Math.abs(pnl))} U（{ratio >= 0 ? "+" : "-"}{fmt(Math.abs(ratio))}%）</span>
            <span title={feeText}>{feeText}</span>
            <span>{row.market_stop_price ? fmt(row.market_stop_price, 4) : "未设置"}</span><span><button type="button" className={`pd-tp-set${row.manual_take_profit_price ? " is-set" : ""}`} onClick={(event) => { event.stopPropagation(); setTpInitialPrice(null); setTpPriceRow(row); }}>{takeProfitCellText(row)}</button></span>
            <span><button type="button" className={`pd-be-set${isBreakEvenSet(row) ? " is-set" : ""}`} disabled={closing} onClick={(event) => { event.stopPropagation(); setBeRow(row); }}>{isBreakEvenSet(row) ? "已设置保本" : "一键保本"}</button></span>
            <span className="pd-actions">
              <button type="button" className={`pg-tp-btn ${row.strategy_status === 1 ? "is-running" : ""}`}
                onClick={(event) => { event.stopPropagation(); setTpRow(row); }}>
                {row.strategy_cleanup_pending ? "撤单待核对" : row.strategy_status === 1 ? "自动止盈中"
                  : row.strategy_status === 2 ? "策略已停" : "自动止盈"}
              </button>
              <button type="button" className="pg-close-btn" disabled={closing} onClick={(event) => { event.stopPropagation(); skipCloseConfirmation ? void closePosition(row) : setConfirmRow(row); }}>立即平仓</button>
              <button type="button" className="pg-close-btn pd-maker-close" data-active={!!row.maker_close_price}
                disabled={closing || makerSubmitting !== null || !!row.maker_close_price}
                title={row.maker_close_pending ? "Maker 委托待核对" : row.maker_close_price
                  ? `Maker 挂单价 ${row.maker_close_price}，可点「立即平仓」市价平掉剩余仓位`
                  : `按${long ? "卖一" : "买一"}挂 Maker 止盈单，不自动转市价`}
                onClick={(event) => { event.stopPropagation(); skipCloseConfirmation ? void submitMakerClose(row) : setMakerConfirm(row); }}>
                {makerSubmitting === row.id ? "挂单中…" : row.maker_close_pending ? "待核对[maker]" : row.maker_close_price ? "已挂单[maker]" : "Maker 平仓"}
              </button>
            </span>
          </div>;
        })}
      </div></>}
      {tab === "orders" && <>
        <div className="positions-dock-head positions-dock-card-head is-order" role="row"><span>方向/币种</span><span>状态</span><span>类型</span><span>杠杆</span><span>委托价</span><span>成交均价</span><span>委托金额</span><span>时间</span><span>操作</span></div>
        <div className="positions-dock-list positions-dock-cards">
        {!orderSnapshot && !orderError && <p className="positions-dock-empty"><LoaderCircle size={14} className="spin" /> 正在加载委托…</p>}
        {orderError && <p className="positions-dock-empty">{orderError}，正在重试</p>}
        {orderSnapshot?.items.length === 0 && <p className="positions-dock-empty">暂无委托</p>}
        {orderSnapshot?.items.map((row) => <article key={row.id} className="positions-dock-card is-order">
          <header><span className="pd-card-symbol"><span className={`pd-side ${isLongSide(row.side) ? "long" : "short"}`}>{isLongSide(row.side) ? "多" : "空"}</span><button type="button" className="pd-card-symbol-name" onClick={() => onOpenSymbol(row.symbol)}><strong>{row.symbol.replace(/USDT$/, "")}</strong><small>/usdt</small></button></span><span className="pg-tag">{row.status_text}</span></header>
          <div className="positions-dock-card-grid"><span><strong>{orderKind(row.order_kind)}</strong></span><span><strong>x{row.leverage}</strong></span><span><strong>{row.limit_price ? fmt(row.limit_price, 4) : "—"}</strong></span><span><strong>{row.average_price ? fmt(row.average_price, 4) : "—"}</strong></span><span><strong>{row.position_amount ? fmt(row.position_amount) : "—"} U</strong></span><span><strong>{row.created_at}</strong></span></div>
          <footer>{row.can_cancel && <button type="button" className="order-action is-danger" disabled={actionId === row.id} onClick={() => void runOrderAction(row, "cancel")}>{actionId === row.id ? "处理中…" : row.order_kind === "maker" ? "取消" : "撤单"}</button>}{row.can_chase && <button type="button" className="order-action" disabled={actionId === row.id} onClick={() => void runOrderAction(row, "chase")}>{actionId === row.id ? "处理中…" : "追单"}</button>}</footer>
        </article>)}
        </div>
      </>}
      {tab === "history" && <>
        <div className="positions-dock-head positions-dock-card-head is-history" role="row"><span>方向/币种</span><span>盈亏</span><span>盈亏比</span><span>开仓价</span><span>平仓价</span><span>持仓额</span><span>手续费</span><span>开仓时间</span><span>平仓时间</span><span>持仓时间</span></div>
        <div className="positions-dock-list positions-dock-cards" onScroll={(event) => { const element = event.currentTarget; if (element.scrollTop + element.clientHeight >= element.scrollHeight - 24) void loadMoreHistory(); }}>
        {listState === "loading" && <p className="positions-dock-empty"><LoaderCircle size={14} className="spin" /> 正在加载历史…</p>}
        {listState === "error" && <p className="positions-dock-empty">历史加载失败，请切换页签重试</p>}
        {listState === "ready" && history.length === 0 && <p className="positions-dock-empty">暂无历史记录</p>}
        {listState === "ready" && history.map((row) => { const pnl = nullableNumber(row.pnl); const ratio = nullableNumber(row.pnl_ratio); const fee = nullableNumber(row.fee); const funding = nullableNumber(row.funding_fee); const missing = row.settlement_status === "failed" ? "无法核对" : "待核对"; const openedText = formatEast8ShortTime(row.opened_at, undefined, missing); const closedText = formatEast8ShortTime(row.closed_at, undefined, missing); const openedTitle = formatEast8FullTime(row.opened_at, missing); const closedTitle = formatEast8FullTime(row.closed_at, missing); const durationText = formatHoldingDuration(row.opened_at, row.closed_at, missing); const handleSelect = () => { if (onSelectHistory) onSelectHistory(row); else onOpenSymbol(row.symbol); }; return <article key={row.id} className={`positions-dock-card is-history${onSelectHistory ? " is-history-clickable" : ""}`} title={onSelectHistory ? "点击跳转至 K 线并标记入场/出场点" : undefined} onClick={onSelectHistory ? handleSelect : undefined}>
          <header><span className="pd-card-symbol"><span className={`pd-side ${isLongSide(row.side) ? "long" : "short"}`}>{isLongSide(row.side) ? "多" : "空"}</span><button type="button" className="pd-card-symbol-name" onClick={(event) => { event.stopPropagation(); handleSelect(); }}><strong>{row.symbol.replace(/USDT$/, "")}</strong><small>/usdt</small></button>{row.position_origin === "exchange_external" && <span className="pg-tag">手动</span>}</span><span className={pnl === null ? "pd-muted" : pnl >= 0 ? "pd-up" : "pd-down"}>{nullableSignedPnl(row.pnl, missing)}</span></header>
          <div className="positions-dock-card-grid"><span><strong>{ratio === null ? missing : `${fmt(ratio * 100)}%`}</strong></span><span><strong>{nullableFmt(row.open_price, 4, missing)}</strong></span><span><strong>{nullableFmt(row.close_price, 4, missing)}</strong></span><span><strong>{nullableFmt(row.position_amount, 2, missing)} U</strong></span><span><strong>{fee === null && funding === null ? missing : `${fmt((fee ?? 0) + (funding ?? 0))} U`}</strong></span><span className="pd-history-time" title={openedTitle}><strong>{openedText}</strong></span><span className="pd-history-time" title={closedTitle}><strong>{closedText}</strong></span><span className="pd-history-duration"><strong>{durationText}</strong></span></div>
</article>; })}
        {listState === "ready" && history.length > 0 && <div className="positions-dock-history-footer">
          <span>{historyHasMore ? `已加载 ${history.length}/${historyTotal} 条` : `已加载全部 ${history.length} 条`}</span>
          {historyHasMore && <button type="button" disabled={historyLoadingMore} onClick={() => void loadMoreHistory()}>{historyLoadingMore ? "加载中…" : "加载更多"}</button>}
        </div>}
        </div>
      </>}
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
    {makerConfirm && <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true" aria-label="确认 Maker 止盈">
      <header><strong>确认 Maker 止盈</strong><button type="button" aria-label="关闭" onClick={() => setMakerConfirm(null)}><X size={15} /></button></header>
      <p>将按{isLongSide(makerConfirm.side) ? "卖一" : "买一"}价，为 {makerConfirm.symbol.replace(/USDT$/, "")}/USDT {isLongSide(makerConfirm.side) ? "多仓" : "空仓"}的全部剩余数量挂只做 Maker 的限价单。挂单不保证成交或盈利，不自动转市价。</p>
      <p>需要立即退出时，点击「立即平仓」撤销这笔挂单并市价平掉剩余仓位。</p>
      <footer><button type="button" onClick={() => setMakerConfirm(null)}>取消</button><button type="button" className="is-danger" disabled={closing || makerSubmitting !== null} onClick={() => void submitMakerClose(makerConfirm)}>确认挂单</button></footer>
    </div></div>}
    {confirmRow && <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true"><header><strong>确认平仓</strong><button type="button" aria-label="关闭" onClick={() => setConfirmRow(null)}><X size={15} /></button></header><p>{confirmRow.maker_close_price || makerSubmitting === confirmRow.id ? "将先撤销该仓位的 Maker 平仓挂单，再" : "将"}以市价平掉 {confirmRow.symbol.replace(/USDT$/, "")}/USDT 剩余持仓，实际成交以交易所为准。确认继续？</p><footer><button type="button" onClick={() => setConfirmRow(null)}>取消</button><button type="button" className="is-danger" disabled={closing} onClick={() => void closePosition(confirmRow)}>{closing ? "平仓中…" : "确认平仓"}</button></footer></div></div>}
    {batchConfirm && <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true"><header><strong>确认批量平仓</strong><button type="button" aria-label="关闭" onClick={() => setBatchConfirm(null)}><X size={15} /></button></header><p>将以市价平掉 {batchConfirm.rows.length} 个{batchConfirm.label}，实际成交以交易所为准。确认继续？</p><footer><button type="button" onClick={() => setBatchConfirm(null)}>取消</button><button type="button" className="is-danger" disabled={closing} onClick={() => void closePositions(batchConfirm.rows)}>确认平仓</button></footer></div></div>}
    {tpRow && <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true">
      <header><strong>自动止盈策略</strong><button type="button" aria-label="关闭" onClick={() => setTpRow(null)}><X size={15} /></button></header>
      {tpRow.strategy_cleanup_pending && <p className="tp-error" role="alert">部分原策略止盈单尚未确认撤销，仍可能成交。系统会继续核对。</p>}
      {tpRow.strategy_config?.length ? <>
        <p className="pg-tp-name">{tpRow.strategy_name || "自动止盈"}{tpRow.strategy_status === 1 ? "（运行中）" : tpRow.strategy_status === 2 ? "（已取消）" : ""}</p>
        <TpLevels levels={tpRow.strategy_config} />
      </> : <p>该持仓未绑定自动止盈策略。</p>}
      {tpRow.strategy_status === 1 && !tpRow.can_switch_strategy && <p className="positions-dock-notice">该持仓已发生减仓、止盈或止损调整，不可更换止盈策略。</p>}
      <footer>
        {tpRow.strategy_status === 1 && (
          <button
            type="button"
            className="is-long"
            disabled={!tpRow.can_switch_strategy}
            onClick={() => {
              const target = tpRow;
              setTpRow(null);
              setSwitchStrategyRow(target);
            }}
          >
            更换止盈策略
          </button>
        )}
        <button type="button" onClick={() => setTpRow(null)}>关闭</button>
      </footer>
    </div></div>}
    {switchStrategyRow && (
      <SwitchStrategyDialog
        row={switchStrategyRow}
        onClose={() => setSwitchStrategyRow(null)}
        onDone={(message) => {
          setSwitchStrategyRow(null);
          onChanged();
          setNotice(message);
        }}
      />
    )}
    {tpDialog}
    {beRow && <BreakEvenDialog row={beRow} markPrice={prices[beRow.symbol] ?? num(beRow.current_price)} onClose={() => setBeRow(null)} onDone={(message) => { setBeRow(null); onChanged(); setNotice(message); }} />}
  </div>;
}

function TpPriceDialog({ row, initialPrice = null, markPrice, onClose, onDone }: { row: PositionRow; initialPrice?: number | null; markPrice: number; onClose: () => void; onDone: (message: string) => void }) {
  const tradeApi = useTradeApi();
  const long = isLongSide(row.side);
  const [orderType, setOrderType] = useState<"market" | "limit">(row.manual_take_profit_order_type === "limit" ? "limit" : "market");
  const [priceText, setPriceText] = useState(() => {
    const current = initialPrice !== null && Number.isFinite(initialPrice) ? initialPrice : nullableNumber(row.manual_take_profit_price);
    return current === null ? "" : String(current);
  });
  const [busy, setBusy] = useState<"set" | "cancel" | null>(null);
  const [error, setError] = useState("");
  const target = Number(priceText);
  const priceValid = priceText.trim() !== "" && Number.isFinite(target) && target > 0 && (long ? target > markPrice : target < markPrice);

  async function submit() {
    if (!priceValid || busy) return;
    setBusy("set");
    setError("");
    try {
      const commandId = await tradeApi.submitCommand("take-profit", { position_id: row.id, take_profit_price: priceText.trim(), order_type: orderType });
      const result = await tradeApi.pollCommand(commandId);
      if (result.status === "SUCCEEDED") onDone(result.result?.message ?? "止盈已设置");
      else if (result.status === "FAILED") setError(result.result?.message ?? "止盈设置失败，请重试");
      else setError("止盈设置结果待确认，请稍后在持仓中核对");
    } catch (err) {
      setError(err instanceof Error ? err.message : "止盈设置失败，请重试");
    } finally {
      setBusy(null);
    }
  }

  async function cancel() {
    if (busy) return;
    setBusy("cancel");
    setError("");
    try {
      await tradeApi.cancelTakeProfit(row.id);
      onDone("手动止盈已取消");
    } catch (err) {
      setError(err instanceof Error ? err.message : "取消止盈失败，请重试");
      setBusy(null);
    }
  }

  const beTpPrice = nullableNumber(row.manual_take_profit_price);
  const showBeOverrideNotice = row.manual_take_profit_source === "break_even" && beTpPrice !== null && beTpPrice > 0;
  const beTpPnl = beTpPrice !== null && beTpPrice > 0 ? takeProfitPnl(row, beTpPrice) : null;

  return <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true" aria-label="设置止盈">
    <header><strong>设置止盈</strong><button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button></header>
    <p>{row.symbol.replace(/USDT$/, "")}/USDT {long ? "多单" : "空单"} · 现价 {fmt(markPrice, 4)}</p>
    {row.strategy_status === 1 && <div className="tp-be-warning" role="status">
      <strong>将切换为手动止盈</strong>
      <p>挂单成功后，停用当前策略并撤销其止盈单。原止损保持不变。</p>
    </div>}
    {showBeOverrideNotice && <div className="tp-be-warning" role="status">
      <strong>当前由一键保本设置了止盈单：</strong>
      <span>{fmt(beTpPrice, 4)}（{beTpPnl === null ? "—" : `${signedPnl(beTpPnl)} U`}）</span>
      <p>重新设置止盈单将覆盖之前的一键保本止盈单！</p>
    </div>}
    <div className="tp-type-row" role="group" aria-label="止盈方式">
      <button type="button" className={orderType === "limit" ? "active" : ""} aria-pressed={orderType === "limit"} onClick={() => { setOrderType("limit"); setError(""); }}>只做 Maker</button>
      <button type="button" className={orderType === "market" ? "active" : ""} aria-pressed={orderType === "market"} onClick={() => { setOrderType("market"); setError(""); }}>市价</button>
    </div>
    <label className="tp-price-row"><span>止盈价</span><input value={priceText} inputMode="decimal" placeholder={long ? "须高于当前价" : "须低于当前价"} onChange={(event) => { setPriceText(event.target.value.replace(/[^\d.]/g, "")); setError(""); }} /></label>
    {priceText.trim() !== "" && !priceValid && <p className="tp-error">{!Number.isFinite(target) || target <= 0 ? "请输入有效止盈价格" : long ? "止盈价必须高于当前价" : "止盈价必须低于当前价"}</p>}
    {error && <p className="tp-error">{error}</p>}
    <footer>
      {row.manual_take_profit_price && <button type="button" disabled={busy !== null} onClick={() => void cancel()}>{busy === "cancel" ? "处理中…" : "取消止盈"}</button>}
      <button type="button" className="is-long" disabled={busy !== null || !priceValid} onClick={() => void submit()}>{busy === "set" ? "提交中…" : row.strategy_status === 1 ? "确认切换" : "确定"}</button>
    </footer>
  </div></div>;
}

function BreakEvenDialog({ row, markPrice, onClose, onDone }: { row: PositionRow; markPrice: number; onClose: () => void; onDone: (message: string) => void }) {
  const tradeApi = useTradeApi();
  const long = isLongSide(row.side);
  const pnl = projectedPositionPnl(row, markPrice) ?? num(row.pnl);
  const fee = Math.abs(num(row.estimated_total_fee));
  const beSet = isBreakEvenSet(row);
  const withFeeUnavailable = pnl > 0 && pnl <= fee;
  const [selectedMode, setSelectedMode] = useState<"with_fee" | "without_fee">(withFeeUnavailable ? "without_fee" : "with_fee");
  const [busy, setBusy] = useState<"with_fee" | "without_fee" | null>(null);
  const [error, setError] = useState("");

  async function submit(mode: "with_fee" | "without_fee") {
    if (busy) return;
    setBusy(mode);
    setError("");
    try {
      const commandId = await tradeApi.submitCommand("break-even", { position_id: row.id, mode });
      const result = await tradeApi.pollCommand(commandId);
      if (result.status === "SUCCEEDED") onDone(result.result?.message ?? "保本操作已完成");
      else {
        setError(result.status === "FAILED" ? (result.result?.message ?? "保本操作失败，请重试") : "保本操作结果待确认，请稍后在持仓中核对");
        setBusy(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "保本操作失败，请重试");
      setBusy(null);
    }
  }

  if (beSet) {
    const stopPrice = nullableNumber(row.market_stop_price) ?? nullableNumber(row.stop_loss_price);
    const stopPnl = nullableNumber(row.stop_loss_pnl) ?? (stopPrice !== null && stopPrice > 0 ? projectedPositionPnl(row, stopPrice) : null);
    const tpPrice = nullableNumber(row.manual_take_profit_price);
    const tpPnl = tpPrice !== null && tpPrice > 0 ? takeProfitPnl(row, tpPrice) : null;
    return <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true" aria-label="已设置保本">
      <header><strong>已设置保本</strong><button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button></header>
      <p>{row.symbol.replace(/USDT$/, "")}/USDT {long ? "多单" : "空单"} · 现价 {fmt(markPrice, 4)}</p>
      <div className="be-metrics be-status-list">
        <div>
          <span>已挂止损单：</span>
          <strong>{stopPrice !== null && stopPrice > 0 ? `${fmt(stopPrice, 4)}（${stopPnl === null ? "—" : `${signedPnl(stopPnl)} U`}）` : "未设置"}</strong>
        </div>
        <div>
          <span>已挂止盈单：</span>
          <strong>{tpPrice !== null && tpPrice > 0 ? `${fmt(tpPrice, 4)}（${tpPnl === null ? "—" : `${signedPnl(tpPnl)} U`}）` : "未设置"}</strong>
        </div>
      </div>
      <footer><button type="button" onClick={onClose}>关闭</button></footer>
    </div></div>;
  }

  const withFeeDisabled = busy !== null || withFeeUnavailable;
  const confirmDisabled = busy !== null || (selectedMode === "with_fee" && withFeeDisabled);
  const hasRunningStrategy = row.strategy_status === 1;
  return <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true" aria-label="设置保本损">
    <header><strong>设置保本损</strong><button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button></header>
    <p>{row.symbol.replace(/USDT$/, "")}/USDT {long ? "多单" : "空单"} · 现价 {fmt(markPrice, 4)}</p>
    {hasRunningStrategy && pnl <= 0 && <div className="tp-be-warning" role="status">
      <strong>当前已绑定自动止盈策略：</strong>
      <p>浮亏保本挂止盈单将取消当前自动止盈策略！</p>
    </div>}
    {hasRunningStrategy && pnl > 0 && <p className="positions-dock-notice">浮盈保本仅移动止损位，不影响自动止盈策略继续运行。</p>}
    <div className="be-metrics">
      <div><span>当前浮盈</span><strong className={pnl >= 0 ? "pd-up" : "pd-down"}>{signedPnl(pnl)} U</strong></div>
      <div><span>预估总手续费</span><strong>-{fmt(fee)} U</strong></div>
    </div>
    <button type="button" className={`be-option${selectedMode === "with_fee" ? " is-selected" : ""}`} aria-pressed={selectedMode === "with_fee"} disabled={withFeeDisabled} onClick={() => { setSelectedMode("with_fee"); setError(""); }}>
      <strong>含手续费保本（净盈亏 0）</strong>
      <small>{pnl > 0 ? "止损移至开仓价 ± 手续费对应价位" : "挂止盈单至开仓价 ± 手续费价位，回价自动平仓"}</small>
    </button>
    <button type="button" className={`be-option is-positive${selectedMode === "without_fee" ? " is-selected" : ""}`} aria-pressed={selectedMode === "without_fee"} disabled={busy !== null} onClick={() => { setSelectedMode("without_fee"); setError(""); }}>
      <strong>{`不含手续费保本（净盈亏 -${fmt(fee)}）`}</strong>
      <small>{pnl > 0 ? "止损移至开仓价，亏损约等于手续费" : "挂止盈单至开仓价，回到开仓价自动平仓，亏损约等于手续费"}</small>
    </button>
    {error && <p className="tp-error">{error}</p>}
    <footer>
      <button type="button" disabled={busy !== null} onClick={onClose}>取消</button>
      <button type="button" className="is-long" disabled={confirmDisabled} onClick={() => void submit(selectedMode)}>{busy !== null ? "处理中…" : "确定"}</button>
    </footer>
  </div></div>;
}

function SwitchStrategyDialog({ row, onClose, onDone }: { row: PositionRow; onClose: () => void; onDone: (message: string) => void }) {
  const tradeApi = useTradeApi();
  const [strategies, setStrategies] = useState<Array<{ id: string; name: string; levels?: PositionStrategyLevel[] }>>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    tradeApi.strategyList(controller.signal).then((rows) => {
      if (controller.signal.aborted) return;
      setStrategies(rows.map((item) => ({
        id: item.id,
        name: item.name,
        levels: (item.levels ?? []) as PositionStrategyLevel[],
      })));
      const firstOther = rows.find((item) => item.id !== row.strategy_id) ?? rows[0];
      setSelectedId(firstOther?.id ?? "");
      setLoading(false);
    }).catch((err) => {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "策略列表加载失败，请重试");
      setLoading(false);
    });
    return () => controller.abort();
  }, [row.strategy_id]);

  async function submit() {
    if (!selectedId || busy) return;
    setBusy(true);
    setError("");
    try {
      const commandId = await tradeApi.submitCommand("strategy-rebind", { position_id: row.id, strategy_id: selectedId });
      const result = await tradeApi.pollCommand(commandId);
      if (result.status === "SUCCEEDED") onDone(result.result?.message ?? "已更换止盈策略");
      else if (result.status === "FAILED") setError(result.result?.message ?? "更换止盈策略失败，请重试");
      else setError("更换结果待确认，请稍后在持仓中核对");
    } catch (err) {
      setError(err instanceof Error ? err.message : "更换止盈策略失败，请重试");
    } finally {
      setBusy(false);
    }
  }

  return <div className="pg-confirm-backdrop"><div className="pg-confirm" role="dialog" aria-modal="true" aria-label="选择止盈策略">
    <header><strong>更换止盈策略</strong><button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button></header>
    <p>{row.symbol.replace(/USDT$/, "")}/USDT {isLongSide(row.side) ? "多单" : "空单"} · 当前：{row.strategy_name || "自动止盈"}（更换后原止损位保持不变）</p>
    {loading ? <p className="positions-dock-notice"><LoaderCircle size={13} className="spin" /> 正在加载止盈策略…</p>
      : !strategies.length ? <p className="positions-dock-notice">暂无可选止盈策略，请先在账户设置中创建。</p>
      : strategies.map((item) => {
        const isCurrent = item.id === row.strategy_id;
        const active = selectedId === item.id;
        return <button key={item.id} type="button" className={`be-option${active ? " is-selected" : ""}`} aria-pressed={active} disabled={busy} onClick={() => { setSelectedId(item.id); setError(""); }}>
          <strong>{item.name}{isCurrent ? "（当前）" : ""}</strong>
          <small>{item.levels?.length ? item.levels.map((lv) => `${lv.profitRR}R 减 ${lv.reducePosition}%`).join(" · ") : "无层级"}</small>
        </button>;
      })}
    {error && <p className="tp-error" role="alert">{error}</p>}
    <footer>
      <button type="button" onClick={onClose} disabled={busy}>取消</button>
      <button type="button" className="is-long" disabled={busy || loading || !selectedId} onClick={() => void submit()}>{busy ? "更换中…" : "确认更换"}</button>
    </footer>
  </div></div>;
}
