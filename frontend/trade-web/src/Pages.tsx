import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useAccount } from "./AccountProvider";
import { AccountSwitcherCard } from "./AccountDialog";
import { ApiBindingCard } from "./ApiBindingCard";
import { AccountRow, StopLossDialog, StrategyDialog, type StrategyRow } from "./AccountDialogs";
import { CapitalSweepDialog } from "./CapitalSweepDialog";
import { isLongSide, type PositionRow, type PositionStrategyLevel, type HistoryRow, type OrderRow, type AccountInfo, type Profile, type ApiInfo } from "./lib/tradeApi";
import { formatEast8FullTime, formatEast8ShortTime, formatHoldingDuration } from "./lib/historyTime";
import { useTradeApi } from "./TradeModeContext";

const num = (value: number | string | null | undefined) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};
const fmt = (value: number | string | null | undefined, digits = 2) => num(value).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
function SideBadge({ side }: { side: number | string }) {
  return <span className={`pg-side ${isLongSide(side) ? "is-long" : "is-short"}`}>{isLongSide(side) ? "多" : "空"}</span>;
}

function ErrorNote({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="pg-empty"><span>{message}</span><button type="button" onClick={onRetry}>重试</button></div>;
}

export function TpLevels({ levels }: { levels: PositionStrategyLevel[] }) {
  return <div className="pg-tp-levels">{levels.map((level, index) => <div key={index} className="pg-tp-level">
    <span>L{index + 1}</span>
    <strong>止盈 RR {level.profitRR}</strong>
    <span>减仓 {level.reducePosition}%</span>
    <span>{level.stopLossType === "none" ? "止损不动" : level.stopLossType === "fixedRR" ? `止损固定RR ${level.stopLossRR}` : `止损绝对RR ${level.stopLossAbsoluteRR}`}</span>
  </div>)}</div>;
}

const HISTORY_FILTERS = [["all", "全部"], ["day", "一天内"], ["three-days", "三天"], ["week", "一周"]] as const;

function orderKindLabel(value: string) {
  return ({ limit: "限价", maker: "Maker", stop_loss: "止损", take_profit: "止盈" } as Record<string, string>)[value] ?? value;
}

export function HistoryPage({ onOpenSymbol, onSelectHistory, mode = "ordinary" }: { onOpenSymbol?: (symbol: string) => void; onSelectHistory?: (row: HistoryRow) => void; mode?: "ordinary" | "equity" } = {}) {
  const tradeApi = useTradeApi();
  const isEquity = mode === "equity";
  const scopeTitle = isEquity ? "币安美股订单" : "币安数字订单";
  const scopeBadge = isEquity ? "币安美股 · 独立子账户" : "币安数字 · 独立视图";
  const emptyPrefix = isEquity ? "币安美股" : "币安数字";
  const [tab, setTab] = useState<"positions" | "orders" | "history">("orders");
  const [filter, setFilter] = useState<string>("all");
  const [positions, setPositions] = useState<PositionRow[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [orderNotice, setOrderNotice] = useState("");
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const load = useCallback(async (target: "positions" | "history" | "orders", f: string, p: number, append: boolean, signal?: AbortSignal) => {
    setState("loading");
    try {
      if (target === "positions") {
        const rows = await tradeApi.positions(signal);
        setPositions(rows);
        setHasMore(false);
      } else if (target === "history") {
        const data = await tradeApi.history(f, p, signal);
        setHistory((prev) => append ? [...prev, ...data.items] : data.items);
        setHasMore(data.pagination.has_next);
      } else {
        const data = await tradeApi.orders(p, signal);
        setOrders((prev) => append ? [...prev, ...data.items] : data.items);
        setHasMore(data.pagination.has_next);
      }
      setPage(p);
      setState("ready");
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : "订单加载失败");
      setState("error");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(tab, filter, 1, false, controller.signal);
    return () => controller.abort();
  }, [tab, filter, load]);

  async function runOrderAction(row: OrderRow, kind: "cancel" | "chase") {
    setActionBusy(row.id);
    setOrderNotice("");
    try {
      const action = row.order_kind === "maker" ? "maker-fallback" : kind === "cancel" ? "limit-cancel" : "limit-chase";
      const payload = row.order_kind === "maker"
        ? { client_request_id: row.client_request_id, ...(kind === "cancel" ? { cancel_only: true } : {}) }
        : { limit_order_id: row.source_id };
      const commandId = await tradeApi.submitCommand(action, payload);
      const result = await tradeApi.pollCommand(commandId);
      setOrderNotice(result.status === "SUCCEEDED"
        ? (kind === "cancel" ? "委托已取消/撤销" : "追单已确认，成交以交易所为准")
        : result.status === "FAILED" ? (result.result?.message ?? "委托操作失败")
        : "委托结果待确认，请稍后刷新核对");
    } catch (err) {
      setOrderNotice(err instanceof Error ? err.message : "委托操作失败");
    } finally {
      setActionBusy(null);
      void load(tab, filter, 1, false);
    }
  }

  return <div className="pg-wrap">
    <header className="pg-head">
      <h2>{scopeTitle}</h2>
      <span className={`pg-scope-badge ${isEquity ? "is-equity" : ""}`}>{scopeBadge}</span>
      <div className="pg-tabs">
        <button type="button" className={tab === "positions" ? "active" : ""} onClick={() => setTab("positions")}>当前持仓</button>
        <button type="button" className={tab === "orders" ? "active" : ""} onClick={() => setTab("orders")}>委托订单</button>
        <button type="button" className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>历史仓位</button>
      </div>
      <button type="button" className="pg-refresh" onClick={() => void load(tab, filter, 1, false)} aria-label={`刷新${scopeTitle}`}><RefreshCw size={14} /></button>
    </header>
    {tab === "history" && <div className="pg-filters">
      {HISTORY_FILTERS.map(([value, label]) => <button key={value} type="button" className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}
    </div>}
    {state === "error" && <ErrorNote message={error} onRetry={() => void load(tab, filter, 1, false)} />}
    {state === "loading" && page === 1 && <div className="pg-empty"><RefreshCw size={14} className="spin" /> 正在加载…</div>}
    {tab === "positions" && state === "ready" && positions.length === 0 && <div className="pg-empty"><span>暂无{emptyPrefix}持仓</span></div>}
    {tab === "positions" && positions.map((row) => {
      const pnl = num(row.pnl);
      return <article key={row.id} className="pg-card">
        <header>
          <SideBadge side={row.side} />
          <span className="pg-symbol">{row.symbol.replace(/USDT$/, "")}/USDT</span>
          <span className="pg-tag">x{row.leverage}</span>
          {onOpenSymbol && <button type="button" className="order-action pg-open-kline" onClick={() => onOpenSymbol(row.symbol)}>查看行情</button>}
        </header>
        <div className="pg-grid">
          <div><span>未实现盈亏</span><strong className={pnl >= 0 ? "up" : "down"}>{pnl >= 0 ? "+" : ""}{fmt(pnl)} U</strong></div>
          <div><span>开仓价</span><strong>{fmt(row.open_price, 4)}</strong></div>
          <div><span>当前价</span><strong>{fmt(row.current_price, 4)}</strong></div>
          <div><span>持仓额 / 保证金</span><strong>{fmt(row.position_amount)} / {fmt(row.margin)} U</strong></div>
          <div><span>止损价</span><strong>{row.market_stop_price ? fmt(row.market_stop_price, 4) : "未设置"}</strong></div>
          <div><span>手动止盈</span><strong>{row.manual_take_profit_price ? fmt(row.manual_take_profit_price, 4) : "未设置"}</strong></div>
        </div>
      </article>;
    })}
    {tab === "history" && state === "ready" && history.length === 0 && <div className="pg-empty"><span>暂无历史仓位</span></div>}
    {tab === "history" && history.map((row) => {
      const pnl = num(row.pnl);
      const handleSelect = () => {
        if (onSelectHistory) onSelectHistory(row);
        else onOpenSymbol?.(row.symbol);
      };
      return <article key={row.id} className={`pg-card${onSelectHistory ? " is-history-clickable" : ""}`} title={onSelectHistory ? "点击跳转至 K 线并标记入场/出场点" : undefined} onClick={onSelectHistory ? handleSelect : undefined}>
        <header>
          <SideBadge side={row.side} />
          <span className="pg-symbol">{row.symbol.replace(/USDT$/, "")}/USDT</span>
          {(onSelectHistory || onOpenSymbol) && <button type="button" className="order-action pg-open-kline" onClick={(event) => { event.stopPropagation(); handleSelect(); }}>定位 K 线</button>}
        </header>
        <div className="pg-grid">
          <div><span>平仓盈亏</span><strong className={pnl >= 0 ? "up" : "down"}>{fmt(pnl)} U</strong></div>
          <div><span>盈亏比</span><strong className={pnl >= 0 ? "up" : "down"}>{fmt(num(row.pnl_ratio) * 100)}%</strong></div>
          <div><span>开仓价</span><strong>{fmt(row.open_price, 4)}</strong></div>
          <div><span>平仓价</span><strong>{fmt(row.close_price, 4)}</strong></div>
          <div><span>持仓额</span><strong>{fmt(row.position_amount)} U</strong></div>
          <div><span>手续费</span><strong>{fmt(num(row.fee) + num(row.funding_fee))} U</strong></div>
        </div>
        <footer className="pg-times">
          <span title={formatEast8FullTime(row.opened_at)}>开 {formatEast8ShortTime(row.opened_at)}</span>
          <span title={formatEast8FullTime(row.closed_at)}>平 {formatEast8ShortTime(row.closed_at)}</span>
          <span>持仓 {formatHoldingDuration(row.opened_at, row.closed_at)}</span>
        </footer>
      </article>;
    })}
    {tab === "orders" && state === "ready" && orders.length === 0 && <div className="pg-empty"><span>暂无委托</span></div>}
    {orderNotice && <div className="pg-note">{orderNotice}</div>}
    {tab === "orders" && orders.map((row) => <article key={row.id} className="pg-card">
      <header>
        <SideBadge side={row.side} />
        <span className="pg-symbol">{row.symbol.replace(/USDT$/, "")}/USDT</span>
        <span className="pg-tag">{row.status_text}</span>
        {onOpenSymbol && <button type="button" className="order-action pg-open-kline" onClick={() => onOpenSymbol(row.symbol)}>查看行情</button>}
      </header>
      <div className="pg-grid">
        <div><span>类型</span><strong>{orderKindLabel(row.order_kind)}</strong></div>
        <div><span>杠杆</span><strong>x{row.leverage}</strong></div>
        <div><span>委托价</span><strong>{row.limit_price ? fmt(row.limit_price, 4) : "—"}</strong></div>
        <div><span>止损价</span><strong>{row.stop_loss_price ? fmt(row.stop_loss_price, 4) : "—"}</strong></div>
        <div><span>委托金额</span><strong>{row.position_amount ? fmt(row.position_amount) : "—"} U</strong></div>
        <div><span>成交均价</span><strong>{row.average_price ? fmt(row.average_price, 4) : "—"}</strong></div>
      </div>
      {(row.can_cancel || row.can_chase) && <footer className="pg-order-actions">
        {row.can_cancel && <button type="button" className="order-action is-danger" disabled={actionBusy === row.id} onClick={() => void runOrderAction(row, "cancel")}>{actionBusy === row.id ? "处理中…" : row.order_kind === "maker" ? "取消" : "撤单"}</button>}
        {row.can_chase && <button type="button" className="order-action" disabled={actionBusy === row.id} onClick={() => void runOrderAction(row, "chase")}>{actionBusy === row.id ? "处理中…" : "追单"}</button>}
      </footer>}
    </article>)}
    {state === "ready" && hasMore && <button type="button" className="pg-more" onClick={() => void load(tab, filter, page + 1, true)}>加载更多</button>}
  </div>;
}

export function AccountPage({ focus, mode = "ordinary" }: {
  focus?: { kind: "stop-loss" | "strategy"; at: number } | null;
  mode?: "ordinary" | "equity";
}) {
  const tradeApi = useTradeApi();
  const isEquity = mode === "equity";
  const { user } = useAccount();
  const [info, setInfo] = useState<AccountInfo | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [api, setApi] = useState<ApiInfo | null>();
  const [stopLoss, setStopLoss] = useState(120);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [strategyDialogOpen, setStrategyDialogOpen] = useState(false);
  const [capitalOpen, setCapitalOpen] = useState(false);
  const [strategies, setStrategies] = useState<StrategyRow[]>([]);
  const load = useCallback(async (fresh: boolean, signal?: AbortSignal) => {
    try {
      const [account, prof, apiInfo, strat] = await Promise.all([
        tradeApi.accountInfo(fresh, signal),
        tradeApi.profile(signal).catch(() => null),
        tradeApi.apiInfo(signal).catch(() => undefined),
        tradeApi.strategyList(signal).catch(() => []),
      ]);
      setInfo(account);
      setProfile(prof);
      setApi(apiInfo);
      setStrategies(strat as StrategyRow[]);
      setStopLoss(num(account.stop_loss_amount) || 120);
      setState("ready");
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : "账户加载失败");
      setState("error");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(false, controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!focus || state !== "ready") return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(focus.kind === "stop-loss" ? "account-stop-loss" : "account-strategy")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [focus, state]);

  return <div className="pg-wrap">
    <header className="pg-head">
      <h2>{isEquity ? "币安美股账户" : "币安数字账户"}</h2>
      <span className={`pg-scope-badge ${isEquity ? "is-equity" : ""}`}>{isEquity ? "币安美股 · 独立子账户" : "币安数字 · 独立账户"}</span>
      <button type="button" className="pg-refresh" onClick={() => void load(true)} aria-label="刷新余额"><RefreshCw size={14} /></button>
    </header>
    {state === "loading" && <div className="pg-empty"><RefreshCw size={14} className="spin" /> 正在加载账户…</div>}
    {state === "error" && <ErrorNote message={error} onRetry={() => void load(false)} />}
    {state === "ready" && <>
      <section className="pg-card pg-balance">
        <span>合约余额 (U)</span>
        <strong>{fmt(info?.balance)}</strong>
        <div className="pg-grid">
          <div><span>今日盈亏</span><strong className={num(info?.today_pnl) >= 0 ? "up" : "down"}>{fmt(info?.today_pnl)} U</strong></div>
          <div><span>现货钱包</span><strong>{fmt(info?.spot_balance)} U</strong></div>
          <div><span>资金钱包</span><strong>{fmt(info?.funding_balance)} U</strong></div>
        </div>
        <div className="pg-row"><span>划转、转账与资金记录</span><button type="button" disabled={api?.status !== 1} onClick={() => setCapitalOpen(true)}>归集余额</button></div>
      </section>
      <ApiBindingCard key={api ? `${user?.id}:${mode}:${api.api_key_masked}:${api.alias}` : `${user?.id}:${mode}`}
        api={api} login={user?.email || user?.displayName || "—"}
        lead={false} mode={mode} onRefresh={() => load(false)} />
      <section className="pg-card" id="account-strategy">
        <AccountRow label="止盈策略" value={strategies.find((s) => s.is_active)?.name ?? "未启用"} onClick={() => setStrategyDialogOpen(true)} ariaLabel="查看止盈策略" />

      </section>
      <section className="pg-card" id="account-stop-loss">
        <AccountRow label="止损金额" value={`${stopLoss} U`} onClick={() => setStopDialogOpen(true)} ariaLabel="设定止损金额" />
      </section>
      <StopLossDialog open={stopDialogOpen} onClose={() => setStopDialogOpen(false)} onSaved={() => void load(false)} />
      <StrategyDialog open={strategyDialogOpen} onClose={() => setStrategyDialogOpen(false)} onChanged={() => void load(false)} />
      {capitalOpen && user && api?.status === 1 && <CapitalSweepDialog key={`${user.id}:${mode}:${api.api_key_masked}:${api.alias}`} scope={`${user.id}:${mode}:${api.api_key_masked}:${api.alias}`} onClose={() => setCapitalOpen(false)} onUpdated={() => void load(false)} />}
    </>}
    <AccountSwitcherCard />
  </div>;
}
