import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardPaste,
  KeyRound,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import { usePreference } from "./AccountProvider";
import { StrategyEditorDialog, type StrategyRow as AccountStrategyRow } from "./AccountDialogs";
import { BitgetGoldAccountPage } from "./BitgetGoldAccountPage";
import { BitgetPositionsDock } from "./BitgetPositionsDock";
import { BitgetGoldOrdersPage } from "./BitgetGoldOrdersPage";
import ChartSignalAlerts from "./ChartSignalAlerts";
import { SignalLayerNotice, useChartSignals, type SignalFocusTarget } from "./ChartSignals";
import { ErrorBoundary } from "./ErrorBoundary";
import { IndicatorCandles, useIndicatorCandles } from "./IndicatorCandles";
import KlineChart from "./KlineChart";
import ChartNote from "./ChartNote";
import MarketSignalPage from "./MarketSignalPage";
import { MarketData } from "./MarketData";
import { MarketRailSwitch, type RailMode } from "./MarketRailSwitch";
import { SignalRailList } from "./SignalMarketRail";
import { useSignalClock, useSignalPageVisible } from "./useSignalClock";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import {
  bitgetCfdApi,
  type GoldInstrument,
  type GoldOrder,
  type GoldPosition,
  type GoldStopLossState,
  type GoldStrategyRow,
  type GoldSummary,
  type GoldTicker,
} from "./lib/bitgetCfdApi";
import { goldMarket, goldRealtime, subscribeGoldKlineStatus } from "./lib/bitgetGoldMarket";
import { detectChartSignals, mergeSignalRows, signalCandleKey } from "./lib/chartSignals";
import { getCopiedPrice } from "./lib/priceClipboard";
import { SIGNAL_TYPES, signalIdentity, signalRule, signalRowToMarker, type SignalRow } from "./lib/signals";
import type { OrderRow, PositionRow } from "./lib/tradeApi";
import "./bitget-gold.css";

export interface BitgetConnDiag {
  status: "connecting" | "live" | "disconnected";
  latencyMs: number | null;
  tickerOk: boolean | null;
  tickerDetail: string;
  klineOk: boolean | null;
  klineDetail: string;
  accountOk: boolean | null;
  accountDetail: string;
}

const DEFAULT_INSTRUMENT: GoldInstrument = {
  symbol: "XAUUSD",
  contractSize: "100",
  minQty: "0.01",
  maxQty: "100",
  qtyStep: "0.01",
  tickSize: "0.01",
  tickValue: "1",
  pricePrecision: 2,
  leverage: "500",
  commissionType: "",
  commissionRate: "0",
  tradeTime: "",
  currentTimezone: "",
  priceCurrency: "USD",
};

const DEFAULT_SILVER_INSTRUMENT: GoldInstrument = {
  symbol: "XAGUSD",
  contractSize: "5000",
  minQty: "0.01",
  maxQty: "100",
  qtyStep: "0.01",
  tickSize: "0.001",
  tickValue: "5",
  pricePrecision: 3,
  leverage: "500",
  commissionType: "",
  commissionRate: "0",
  tradeTime: "",
  currentTimezone: "",
  priceCurrency: "USD",
};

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

function shortModeLabel(mode: string | undefined): string {
  if (mode === "zero_fee") return "Zero-Fee";
  if (mode === "pro") return "Pro";
  return "ECN";
}

function formatCooldownDuration(seconds: number): string {
  if (seconds <= 0) return "0 分钟";
  const hours = Math.floor(seconds / 3600);
  const minutes = hours === 0 ? Math.max(1, Math.ceil((seconds % 3600) / 60)) : Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} 小时`);
  if (minutes > 0) parts.push(`${minutes} 分钟`);
  return parts.join("") || "1 分钟";
}

interface DualOption {
  qty: number;
  qtyText: string;
  actualRisk: number;
  margin: number;
  valid: boolean;
  reason?: string;
}

interface DualCalc {
  side: "buy" | "sell";
  entryPrice: number;
  stopLoss: number;
  stopDistance: number;
  riskAmount: number;
  maxLeverage: number;
  conservative: DualOption;
  aggressive: DualOption;
}

function stepDecimals(step: number): number {
  const text = String(step);
  const dot = text.indexOf(".");
  return dot >= 0 ? text.length - dot - 1 : 0;
}

function computeDualSizing(params: {
  orderType: "market" | "limit";
  limitInput: string;
  stopInput: string;
  riskAmount: number;
  ticker: GoldTicker | null;
  instrument: GoldInstrument;
}): DualCalc | null {
  const stopLoss = Number(params.stopInput);
  if (!Number.isFinite(stopLoss) || stopLoss <= 0) return null;
  if (!Number.isFinite(params.riskAmount) || params.riskAmount <= 0) return null;

  let side: "buy" | "sell";
  let entryPrice: number;
  if (params.orderType === "limit") {
    const limit = Number(params.limitInput);
    if (!Number.isFinite(limit) || limit <= 0 || Math.abs(limit - stopLoss) < 1e-9) return null;
    side = stopLoss < limit ? "buy" : "sell";
    entryPrice = limit;
  } else {
    const ref = params.ticker?.mid ?? params.ticker?.bid ?? params.ticker?.ask ?? 0;
    if (!Number.isFinite(ref) || ref <= 0 || Math.abs(ref - stopLoss) < 1e-9) return null;
    side = stopLoss < ref ? "buy" : "sell";
    const quoteEntry = side === "buy" ? (params.ticker?.ask ?? ref) : (params.ticker?.bid ?? ref);
    entryPrice = quoteEntry > 0 ? quoteEntry : ref;
    if ((side === "buy" && stopLoss >= entryPrice) || (side === "sell" && stopLoss <= entryPrice)) {
      return null;
    }
  }

  const contractSize = Math.max(1, num(params.instrument.contractSize, 100));
  const minQty = Math.max(0.001, num(params.instrument.minQty, 0.01));
  const maxQty = Math.max(minQty, num(params.instrument.maxQty, 100));
  const qtyStep = Math.max(0.001, num(params.instrument.qtyStep, 0.01));
  const maxLeverage = Math.max(1, num(params.instrument.leverage, 500));
  const dec = stepDecimals(qtyStep);
  const stopDistance = Math.abs(entryPrice - stopLoss);
  const riskPerLot = stopDistance * contractSize;
  if (riskPerLot <= 0) return null;

  const rawSteps = params.riskAmount / (riskPerLot * qtyStep);
  const floorQty = Number((Math.floor(rawSteps + 1e-9) * qtyStep).toFixed(dec));
  let ceilQty = Number((Math.ceil(rawSteps - 1e-9) * qtyStep).toFixed(dec));
  if (ceilQty <= floorQty) {
    ceilQty = Number((floorQty + qtyStep).toFixed(dec));
  }
  if (ceilQty < minQty) {
    ceilQty = minQty;
  }

  const buildOption = (lots: number, kind: "conservative" | "aggressive"): DualOption => {
    if (lots < minQty) {
      return {
        qty: 0,
        qtyText: "—",
        actualRisk: 0,
        margin: 0,
        valid: false,
        reason: `最小 ${minQty} 手已超预设`,
      };
    }
    const clamped = Math.min(maxQty, lots);
    const actualRisk = clamped * riskPerLot;
    const margin = (clamped * contractSize * entryPrice) / maxLeverage;
    if (kind === "conservative" && actualRisk > params.riskAmount + 0.005) {
      return {
        qty: 0,
        qtyText: "—",
        actualRisk,
        margin,
        valid: false,
        reason: `最小 ${minQty} 手已超预设`,
      };
    }
    return {
      qty: clamped,
      qtyText: clamped.toFixed(dec),
      actualRisk,
      margin,
      valid: clamped >= minQty && clamped <= maxQty,
    };
  };

  return {
    side,
    entryPrice,
    stopLoss,
    stopDistance,
    riskAmount: params.riskAmount,
    maxLeverage,
    conservative: buildOption(floorQty, "conservative"),
    aggressive: buildOption(ceilQty, "aggressive"),
  };
}

function mapPositionsToChart(
  positions: GoldPosition[],
  contractSize: number,
  leverage: string,
): PositionRow[] {
  return positions.map((pos, index) => {
    const lots = num(pos.qty);
    const initLots = num(pos.initialQty) || lots;
    const ozNow = lots * contractSize;
    const ozInit = initLots * contractSize;
    const entry = num(pos.openPrice);
    const notional = ozNow * entry;
    const numericId = Number(pos.positionId.replace(/\D/g, "").slice(-9)) || index + 1;
    return {
      id: numericId,
      symbol: pos.symbol,
      side: pos.side === "buy" ? "LONG" : "SHORT",
      open_price: pos.openPrice,
      current_price: pos.currentPrice || pos.openPrice,
      position_amount: String(notional),
      margin: pos.margin || "0",
      leverage: Number(leverage) || 500,
      pnl: pos.livePnlUsd || pos.unrealizedPnl || "0",
      pnl_ratio: "0",
      size: String(ozInit),
      exchange_size: String(ozNow),
      stop_loss_price: pos.stopLoss || null,
      market_stop_price: pos.stopLoss || null,
      initial_stop_price: pos.initialStopPrice || pos.stopLoss || null,
      manual_take_profit_price: pos.takeProfit || null,
      manual_take_profit_pnl: pos.tpPnlUsd ?? null,
      strategy_status: pos.strategyStatus,
      strategy_id: pos.strategyId !== null ? String(pos.strategyId) : undefined,
      strategy_name: pos.strategyName || undefined,
      strategy_config: pos.strategyConfig ?? [],
      estimated_total_fee: "0",
      position_origin: "bitget_cfd",
      opened_at: pos.openTime || null,
    };
  });
}

function mapOrdersToChart(orders: GoldOrder[], contractSize: number): OrderRow[] {
  return orders.map((order) => {
    const lots = num(order.qty);
    const price = num(order.price);
    const sl = num(order.stopLoss);
    const amount = lots * contractSize * price;
    const risk = sl > 0 && price > 0 ? Math.abs(price - sl) * lots * contractSize : 0;
    return {
      id: `bg-${order.orderId}`,
      record_key: `bg-${order.orderId}`,
      source_id: 0,
      order_kind: "limit",
      client_request_id: order.orderId,
      symbol: order.symbol,
      side: order.side === "buy" ? "LONG" : "SHORT",
      status: "0",
      status_text: "委托中",
      limit_price: order.price,
      stop_loss_price: order.stopLoss || null,
      size: order.qty,
      position_amount: amount > 0 ? String(amount) : null,
      stop_loss_amount: risk > 0 ? String(risk) : null,
      filled_size: "0",
      filled_amount: "0",
      average_price: null,
      filled_at: null,
      leverage: 500,
      position_id: null,
      created_at: order.createTime || "",
      updated_at: order.createTime || "",
      can_cancel: true,
      can_chase: false,
    };
  });
}

function GoldStopLossDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [state, setState] = useState<GoldStopLossState | null>(null);
  const [amount, setAmount] = useState(50);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const load = useCallback(async () => {
    try {
      const next = await bitgetCfdApi.stopLossState();
      setState(next);
      const min = num(next.minimum_amount, 30);
      const max = Math.max(min, num(next.maximum_amount, 50));
      const cur = num(next.current_amount, 50);
      setAmount(Math.min(Math.floor(max), Math.max(min, Math.round(cur))));
      setCooldown(next.cooldown_seconds ?? 0);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "读取黄金止损设定失败");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setNotice("");
    void load();
  }, [open, load]);

  useEffect(() => {
    if (!open || cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [open, cooldown > 0]);

  if (!open) return null;
  const current = num(state?.current_amount, 50);
  const minimum = num(state?.minimum_amount, 30);
  const maximum = Math.max(minimum, num(state?.maximum_amount, 50));
  const unchanged = Boolean(state?.initialized) && amount === Math.round(current);
  const submitDisabled = saving || !state || !state.can_update || amount < minimum || amount > maximum || unchanged;

  async function submit() {
    setSaving(true);
    setNotice("");
    try {
      await bitgetCfdApi.saveStopLoss(amount);
      await load();
      onSaved();
      onClose();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "保存止损金额失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pg-confirm-backdrop" onClick={onClose}>
      <div className="pg-confirm acct-dialog" role="dialog" aria-modal="true" aria-label="黄金单笔止损金额设定" onClick={(e) => e.stopPropagation()}>
        <header>
          <strong>黄金单笔止损金额 (USD)</strong>
          <button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button>
        </header>
        <div className="acct-dialog-range-head">
          <span>单笔止损金额</span>
          <span>{minimum}～{fmt(maximum, 0)} USD</span>
        </div>
        <div className="acct-amount-box">
          <strong>${fmt(amount, 2)} USD</strong>
          {state && amount === Math.round(current) && <span className="acct-current-chip">当前</span>}
        </div>
        <input
          type="range"
          min={minimum}
          max={maximum}
          step={1}
          value={Math.min(maximum, Math.max(minimum, amount))}
          disabled={saving || !state || maximum <= minimum}
          onChange={(e) => setAmount(Number(e.target.value))}
          aria-label="黄金单笔止损金额"
        />
        <div className="acct-dialog-range-head">
          <span>${minimum}</span>
          <span>${fmt(maximum, 0)}</span>
        </div>
        <p className="acct-muted">
          当前止损额：${fmt(state?.current_amount, 2)}
          {state?.equity != null ? ` ｜ Bitget 黄金权益：$${fmt(state.equity, 2)}` : " ｜ 绑定后按权益 20% 放宽上限"}
        </p>
        <div className="acct-notes">
          <span>1. 止损金额 {minimum}～50 USD 必定可选；超过 50 USD 时，最高不超过 Bitget 黄金账户权益的 20%</span>
          <span>2. 首次设置不限倍数；后续单次调高不超过当前金额的 1.5 倍，立即生效并触发 24 小时冷却</span>
          <span>3. 冷却期内不可再次调高，但可随时调低并立即生效（最低 {minimum} USD）</span>
        </div>
        {state?.cooldown_active && cooldown > 0 && (
          <div className="acct-pending">
            <span>调高冷却中：还剩 {formatCooldownDuration(cooldown)} 可再次调高，当前仍可立即调低</span>
          </div>
        )}
        {notice && <p className="acct-notice">{notice}</p>}
        <footer>
          <button type="button" disabled={saving} onClick={onClose}>取消</button>
          <button type="button" className="trade-submit is-long" disabled={submitDisabled} onClick={() => void submit()}>
            {saving ? "提交中…" : "确定"}
          </button>
        </footer>
      </div>
    </div>
  );
}

function GoldStrategyDialog({
  open,
  strategies,
  activeStrategyId,
  onClose,
  onChanged,
}: {
  open: boolean;
  strategies: GoldStrategyRow[];
  activeStrategyId: number | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editorRow, setEditorRow] = useState<AccountStrategyRow | null | undefined>(undefined);

  if (!open) return null;

  async function select(id: number | null) {
    setBusy(true);
    setError("");
    try {
      await bitgetCfdApi.setActiveStrategy(id);
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "切换策略失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="pg-confirm-backdrop" onClick={onClose}>
        <div className="pg-confirm acct-dialog" role="dialog" aria-modal="true" aria-label="黄金自动止盈策略" onClick={(e) => e.stopPropagation()}>
          <header>
            <strong>黄金自动止盈策略</strong>
            <button type="button" aria-label="关闭" onClick={onClose}><X size={15} /></button>
          </header>
          <p className="acct-muted">
            复用你的策略模板库，但启用开关与币安独立。开仓后由服务端 5 秒守护引擎自动监测盈亏比、分批减仓并动态推进 Bitget 硬止损。
          </p>

          <div className="bg-strategy-pick-list">
            <button
              type="button"
              className={`be-option${activeStrategyId === null ? " is-selected" : ""}`}
              disabled={busy}
              onClick={() => void select(null)}
            >
              <strong>不使用自动止盈策略</strong>
              <small>仅按开仓时设置的硬止损/手动止盈执行</small>
            </button>

            {strategies.map((item) => (
              <div key={item.id} className="bg-strategy-item-row">
                <button
                  type="button"
                  className={`be-option${activeStrategyId === item.id ? " is-selected" : ""}`}
                  disabled={busy}
                  onClick={() => void select(item.id)}
                >
                  <strong>
                    {item.name}
                    {activeStrategyId === item.id ? "（黄金启用中）" : ""}
                  </strong>
                  <small>
                    {item.levels.length
                      ? item.levels.map((lv) => `${lv.profitRR}R 减 ${lv.reducePosition}%`).join(" · ")
                      : "无层级"}
                  </small>
                </button>
                <button
                  type="button"
                  className="bg-strategy-edit-btn"
                  title="编辑策略模板"
                  onClick={() =>
                    setEditorRow({
                      id: String(item.id),
                      name: item.name,
                      is_active: item.is_active,
                      levels: item.levels.map((lv) => ({
                        profitRR: lv.profitRR,
                        reducePosition: lv.reducePosition,
                        stopLossType:
                          lv.stopLossType === "fixedRR" || lv.stopLossType === "absoluteRR"
                            ? lv.stopLossType
                            : "none",
                        stopLossRR: lv.stopLossRR,
                        stopLossAbsoluteRR: lv.stopLossAbsoluteRR,
                      })),
                    })
                  }
                >
                  <Pencil size={13} />
                </button>
              </div>
            ))}
          </div>

          {error && <p className="acct-notice">{error}</p>}
          <footer>
            <button type="button" onClick={() => setEditorRow(null)}>
              <Plus size={13} /> 新建策略模板
            </button>
            <button type="button" onClick={onClose}>关闭</button>
          </footer>
        </div>
      </div>

      <StrategyEditorDialog
        open={editorRow !== undefined}
        row={editorRow ?? null}
        onClose={() => setEditorRow(undefined)}
        onSaved={() => {
          setEditorRow(undefined);
          onChanged();
        }}
      />
    </>
  );
}

const GOLD_SIGNAL_WATCHLIST_KEY = "integrated.goldSignalWatchlist";

function readGoldStars(): string[] {
  try {
    const raw = window.localStorage.getItem(GOLD_SIGNAL_WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function useGoldSignals(symbol: string) {
  const { bars, now, loading } = useIndicatorCandles();
  const scans = useRef(new Map<string, { last: unknown; rows: SignalRow[] }>());
  const [snapshot, setSnapshot] = useState<{ symbol: string; rows: SignalRow[] }>();
  useEffect(() => {
    scans.current.clear();
    setSnapshot(undefined);
  }, [symbol]);
  useEffect(() => {
    let changed = false;
    for (const [key, candles] of Object.entries(bars)) {
      if (!candles?.length) continue;
      const interval = key as ChartInterval;
      const width = intervalSeconds[interval];
      const cutoff = Math.floor(now / width) * width - width;
      const last = candles[candles.length - 1]?.time <= cutoff ? candles[candles.length - 1] : candles[candles.length - 2];
      if (!last || last === scans.current.get(interval)?.last) continue;
      const first = candles[Math.max(0, candles.length - 300)].time;
      scans.current.set(interval, { last, rows: detectChartSignals(candles, symbol, interval, first, cutoff) });
      changed = true;
    }
    if (changed) {
      setSnapshot({ symbol, rows: mergeSignalRows([], [...scans.current.values()].flatMap((item) => item.rows)) });
    }
  }, [symbol, bars, now]);
  return { rows: snapshot?.symbol === symbol ? snapshot.rows : [], loading, incomplete: Object.keys(bars).length < 4 };
}

function GoldRailAndChart({
  symbol,
  accountMode,
  ticker,
  pricePrecision,
  theme,
  symbolQuote,
  overviewContainer,
  mappedPositions,
  mappedPendingLimits,
  onStopPrice,
  onEditManualTakeProfit,
  tradeToggle,
  tradeDrawer,
  insightToggle,
  externalRail,
}: {
  symbol: string;
  accountMode: string | undefined;
  ticker: GoldTicker | null;
  pricePrecision: number;
  theme: "dark" | "light";
  symbolQuote: ReactNode;
  overviewContainer: HTMLElement | null;
  mappedPositions: PositionRow[];
  mappedPendingLimits: OrderRow[];
  onStopPrice: (price: number) => void;
  onEditManualTakeProfit: (row: PositionRow, price: number) => void;
  tradeToggle: ReactNode;
  tradeDrawer: ReactNode;
  insightToggle: ReactNode;
  externalRail?: ReactNode;
}) {
  const [railMode, setRailMode] = useState<RailMode>("markets");
  const [chartPref, setChartPref] = usePreference<{ interval: string }>("chart", { interval: "15m" });
  const [target, setTarget] = useState<SignalFocusTarget>();
  const [starred, setStarred] = useState<string[]>(readGoldStars);
  const [explainedRules, setExplainedRules] = useState<typeof SIGNAL_TYPES | null>(null);
  const ruleDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (explainedRules) ruleDialogRef.current?.showModal();
  }, [explainedRules]);

  const signals = useChartSignals(symbol, chartPref.interval);
  const { rows: signalRows, loading: signalLoading, incomplete: signalIncomplete } = useGoldSignals(symbol);
  const pageVisible = useSignalPageVisible();
  const signalNow = useSignalClock(railMode === "signals");

  const watched = useMemo(() => new Set(starred), [starred]);
  const toggleWatch = useCallback((row: SignalRow) => {
    const key = signalIdentity(row);
    setStarred((previous) => {
      const next = previous.includes(key) ? previous.filter((s) => s !== key) : [...previous, key].slice(-300);
      try {
        window.localStorage.setItem(GOLD_SIGNAL_WATCHLIST_KEY, JSON.stringify(next));
      } catch {
        /* ignore storage errors */
      }
      return next;
    });
  }, []);

  const focus =
    target?.row.symbol === symbol &&
    target.row.interval === chartPref.interval &&
    signals.visible.has(signalCandleKey(target.row))
      ? target
      : null;

  const openSignal = useCallback(
    (row: SignalRow, onFocused?: () => void) => {
      signals.setRowVisible(row, true);
      setChartPref((previous) => ({ ...previous, interval: row.interval }));
      setTarget((previous) => ({ row, onFocused, key: (previous?.key ?? 0) + 1 }));
    },
    [setChartPref, signals],
  );

  const changePct = ticker?.changePercent ?? null;
  const changeTone = changePct === null ? "" : changePct >= 0 ? "positive" : "negative";
  const changeText = changePct === null ? "—" : `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`;

  return (
    <>
      {signals.notice && <SignalLayerNotice added={signals.notice.added} />}
      {externalRail ?? <aside className="market-rail bg-gold-rail" aria-label="Bitget 黄金标的与信号">
        <MarketRailSwitch railMode={railMode} setRailMode={setRailMode} />
        {railMode === "markets" ? (
          <>
            <div className="rail-label-row">
              <span>标的</span>
              <span>最新价 / 24H</span>
            </div>
            <div className="market-list">
              <button type="button" className="market-row selected" aria-current="true">
                <div className="market-name">
                  <strong>
                    XAU<span>/USD</span>
                  </strong>
                  <small>
                    {shortModeLabel(accountMode)}
                    {ticker?.marketClosed
                      ? " · 休市中"
                      : ticker?.spread !== null && ticker?.spread !== undefined
                        ? ` · 点差 ${fmt(ticker.spread, 2)}`
                        : ""}
                  </small>
                </div>
                <div className="market-quote">
                  <strong>{ticker?.bid ? fmt(ticker.bid, pricePrecision) : "—"}</strong>
                  <small className={changeTone}>{changeText}</small>
                </div>
              </button>
            </div>
            <div className="rail-footer">
              <div>
                <span className={`status-light ${ticker && !ticker.marketClosed ? "is-live" : ""}`} /> Bitget TradFi
              </div>
              <span>1 个标的</span>
            </div>
          </>
        ) : (
          <SignalRailList
            recent={signalRows}
            watchRows={signalRows}
            watched={watched}
            now={signalNow}
            loaded={!signalLoading && !signalIncomplete}
            refreshing={signalLoading}
            scanActive
            selectedSymbol={symbol}
            selectedInterval={chartPref.interval}
            visibleSignals={signals.visible}
            signalControls={signals.controls}
            onOpenSignal={openSignal}
            onCancelSignal={(row) => signals.setRowVisible(row, false)}
            toggleWatch={toggleWatch}
            onShowRules={() => setExplainedRules(SIGNAL_TYPES)}
            scopeLabel={null}
          />
        )}
      </aside>}

      <main className="chart-workspace">
        <div className="chart-underlay">
          <ErrorBoundary label="黄金 K 线图表">
            <KlineChart
              symbol={symbol}
              symbolQuote={symbolQuote}
              toolbarNote={<ChartNote />}
              showStochOverview
              overviewTarget={overviewContainer}
              theme={theme}
              markPrice={ticker?.bid ?? ticker?.mid ?? undefined}
              externalPositions={mappedPositions}
              externalPendingLimits={mappedPendingLimits}
              signalAlerts={pageVisible && <ChartSignalAlerts source={symbol} detected={signalRows} onOpen={openSignal} />}
              signalControls={{ ...signals.controls, onShowRule: (id) => setExplainedRules(id ? [signalRule(id)] : SIGNAL_TYPES) }}
              markers={signals.markers}
              focusKey={focus?.key}
              onSignalFocused={focus?.onFocused}
              focusTime={focus ? signalRowToMarker(focus.row).time : undefined}
              onStopPrice={onStopPrice}
              onEditManualTakeProfit={onEditManualTakeProfit}
              tradeToggle={tradeToggle}
              tradeDrawer={tradeDrawer}
              insightToggle={insightToggle}
            />
          </ErrorBoundary>
        </div>
      </main>

      <dialog
        ref={ruleDialogRef}
        className="signal-grade-dialog"
        aria-labelledby="gold-signal-rule-title"
        onClose={() => setExplainedRules(null)}
        onClick={(event) => {
          if (event.target === ruleDialogRef.current) ruleDialogRef.current?.close();
        }}
      >
        <section>
          <header>
            <h2 id="gold-signal-rule-title">信号规则说明</h2>
            <form method="dialog">
              <button type="submit" className="icon-btn" aria-label="关闭规则说明">
                <X size={16} />
              </button>
            </form>
          </header>
          {explainedRules?.map((rule) => (
            <div key={rule.id} className="signal-rule-summary">
              <strong>
                <span aria-hidden="true" style={{ color: rule.color }}>▲</span> {rule.name}
              </strong>
              <p>{rule.trigger}</p>
              <dl>
                <dt className="is-long">做多</dt>
                <dd>{rule.long}</dd>
                <dt className="is-short">做空</dt>
                <dd>{rule.short}</dd>
              </dl>
              <p>{rule.note}</p>
            </div>
          ))}
        </section>
      </dialog>
    </>
  );
}

export default function BitgetGoldWorkspace({
  theme,
  activeView = "market",
  externalSymbol = "XAUUSD",
  onSelectSymbol,
  onViewChange,
  onConnChange,
  externalRail,
  onTickerChange,
}: {
  theme: "dark" | "light";
  activeView?: "market" | "signal" | "orders" | "account";
  externalSymbol?: "XAUUSD" | "XAGUSD";
  onSelectSymbol?: (symbol: "XAUUSD" | "XAGUSD") => void;
  onViewChange?: (view: "market" | "signal" | "orders" | "account") => void;
  onConnChange?: (conn: BitgetConnDiag) => void;
  externalRail?: ReactNode;
  onTickerChange?: (ticker: GoldTicker | null) => void;
}) {
  const [summary, setSummary] = useState<GoldSummary | null>(null);
  const [ticker, setTicker] = useState<GoldTicker | null>(null);
  useEffect(() => {
    onTickerChange?.(ticker);
  }, [ticker, onTickerChange]);
  const [dockOpen, setDockOpen] = useState(false);
  const [showInsightPanel, setShowInsightPanel] = usePreference(
    "showInsightPanel",
    true,
    (v): v is boolean => typeof v === "boolean",
  );
  const [overviewContainer, setOverviewContainer] = useState<HTMLElement | null>(null);
  const [manualTpEdit, setManualTpEdit] = useState<{ position: GoldPosition; price: number; at: number } | null>(null);

  // Order ticket state (NO manual Buy/Sell direction state!)
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [limitInput, setLimitInput] = useState("");
  const [stopInput, setStopInput] = useState("");
  const [tpInput, setTpInput] = useState("");
  const [selectedVariant, setSelectedVariant] = useState<"conservative" | "aggressive">("conservative");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ tone: "info" | "success" | "error"; text: string } | null>(null);

  // Modals
  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [strategyDialogOpen, setStrategyDialogOpen] = useState(false);

  // Connection diagnostics refs
  const connRef = useRef<BitgetConnDiag>({
    status: "connecting",
    latencyMs: null,
    tickerOk: null,
    tickerDetail: "连接中",
    klineOk: null,
    klineDetail: "同步中",
    accountOk: null,
    accountDetail: "同步中",
  });
  const pushConn = useCallback(
    (patch: Partial<BitgetConnDiag>) => {
      connRef.current = { ...connRef.current, ...patch };
      onConnChange?.(connRef.current);
    },
    [onConnChange],
  );

  const isSilver = externalSymbol === "XAGUSD";
  const summaryMatchesSymbol = summary?.binding.symbol
    ? summary.binding.symbol.toUpperCase().startsWith(externalSymbol)
    : false;
  const tickerMatchesSymbol = ticker?.symbol
    ? ticker.symbol.toUpperCase().startsWith(externalSymbol)
    : false;
  const activeSymbol =
    (summaryMatchesSymbol ? summary?.binding.symbol : undefined) ||
    (tickerMatchesSymbol ? ticker?.symbol : undefined) ||
    externalSymbol;
  const activeTicker = tickerMatchesSymbol ? ticker : null;
  const instrument =
    (summaryMatchesSymbol ? summary?.binding.instrument : undefined) ||
    (isSilver ? DEFAULT_SILVER_INSTRUMENT : DEFAULT_INSTRUMENT);
  const pricePrecision = instrument.pricePrecision || (isSilver ? 3 : 2);
  const contractSize = Math.max(1, num(instrument.contractSize, isSilver ? 5000 : 100));
  const minQty = Math.max(0.001, num(instrument.minQty, 0.01));
  const qtyStep = Math.max(0.001, num(instrument.qtyStep, 0.01));
  const maxLeverage = Math.max(1, num(instrument.leverage, 500));
  const presetRisk = Math.max(30, num(summary?.binding.stopLossAmount, 50));

  useEffect(() => {
    setLimitInput("");
    setStopInput("");
    setTpInput("");
    setNotice(null);
  }, [externalSymbol]);

  const strategies = summary?.strategies?.items ?? [];
  const activeStrategyId = summary?.strategies?.activeStrategyId ?? summary?.binding.activeStrategyId ?? null;
  const activeStrategy = useMemo(
    () => strategies.find((item) => item.id === activeStrategyId) ?? null,
    [strategies, activeStrategyId],
  );

  const loadSummary = useCallback(
    async (fresh = false) => {
      const started = performance.now();
      try {
        const data = await bitgetCfdApi.summary(fresh, externalSymbol);
        const ms = Math.round(performance.now() - started);
        setSummary(data);
        if (data.ticker) {
          setTicker(data.ticker);
          goldRealtime.pushTicker(data.ticker, ms);
        }
        pushConn({
          accountOk: true,
          accountDetail: data.binding.bound ? `已同步 · ${ms}ms` : `未绑定 API · ${ms}ms`,
        });
      } catch (err) {
        pushConn({
          accountOk: false,
          accountDetail: err instanceof Error ? err.message : "账户同步失败",
        });
      }
    },
    [externalSymbol, pushConn],
  );

  // Subscribe to kline fetch diagnostics
  useEffect(() => {
    return subscribeGoldKlineStatus((status) => {
      pushConn({ klineOk: status.ok, klineDetail: status.detail });
    });
  }, [pushConn]);

  // Initial load & 10s account summary sync
  useEffect(() => {
    void loadSummary(true);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadSummary(false);
      }
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [loadSummary]);

  // 2.5s high-frequency ticker poll -> latency + live chart update
  useEffect(() => {
    let active = true;
    let failCount = 0;
    const poll = async () => {
      if (!active || document.visibilityState !== "visible") return;
      const started = performance.now();
      try {
        const next = await bitgetCfdApi.ticker(activeSymbol);
        if (!active) return;
        const ms = Math.round(performance.now() - started);
        failCount = 0;
        setTicker(next);
        goldRealtime.pushTicker(next, ms);
        pushConn({
          status: "live",
          latencyMs: ms,
          tickerOk: true,
          tickerDetail: next.marketClosed ? `休市中 · ${ms}ms` : `实时 ${fmt(next.bid, pricePrecision)} · ${ms}ms`,
        });
      } catch (err) {
        if (!active) return;
        failCount += 1;
        if (failCount >= 2) {
          goldRealtime.pushDisconnected();
          pushConn({
            status: "disconnected",
            latencyMs: null,
            tickerOk: false,
            tickerDetail: err instanceof Error ? err.message : "报价断连",
          });
        }
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 2500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeSymbol, pricePrecision, pushConn]);

  const dual = useMemo(
    () =>
      computeDualSizing({
        orderType,
        limitInput,
        stopInput,
        riskAmount: presetRisk,
        ticker: activeTicker,
        instrument,
      }),
    [orderType, limitInput, stopInput, presetRisk, activeTicker, instrument],
  );

  // Map Bitget positions/orders to KlineChart lines
  const mappedPositions = useMemo(
    () => mapPositionsToChart(summary?.positions ?? [], contractSize, instrument.leverage),
    [summary?.positions, contractSize, instrument.leverage],
  );
  const mappedPendingLimits = useMemo(
    () => mapOrdersToChart(summary?.orders ?? [], contractSize),
    [summary?.orders, contractSize],
  );

  const handleChartStopPrice = useCallback(
    (price: number) => {
      setStopInput(price.toFixed(pricePrecision));
      setNotice(null);
    },
    [pricePrecision],
  );

  const handleChartEditManualTp = useCallback(
    (row: PositionRow, price: number) => {
      const target = (summary?.positions ?? []).find(
        (pos, idx) =>
          (Number(pos.positionId.replace(/\D/g, "").slice(-9)) || idx + 1) === row.id ||
          pos.symbol === row.symbol,
      );
      if (target) {
        setManualTpEdit({ position: target, price, at: Date.now() });
      }
    },
    [summary?.positions],
  );

  async function pasteStopLoss() {
    const copied = getCopiedPrice();
    if (copied) {
      setStopInput(copied);
      return;
    }
    try {
      const text = (await navigator.clipboard.readText()).trim().replace(/[^\d.]/g, "");
      if (text) setStopInput(text);
    } catch {
      /* ignore clipboard permission denial */
    }
  }

  function applyQuickTp(rr: number) {
    if (!dual) return;
    const tp = dual.side === "buy" ? dual.entryPrice + dual.stopDistance * rr : dual.entryPrice - dual.stopDistance * rr;
    setTpInput(tp.toFixed(pricePrecision));
  }

  async function submitOrder(variant: "conservative" | "aggressive") {
    if (!summary?.binding.bound) {
      onViewChange?.("account");
      return;
    }
    if (!dual) return;
    const option = variant === "conservative" ? dual.conservative : dual.aggressive;
    if (!option.valid) return;
    setSubmitting(true);
    setNotice(null);
    const hasManualTp = tpInput.trim() !== "" && Number(tpInput) > 0;
    try {
      await bitgetCfdApi.open({
        symbol: activeSymbol,
        side: dual.side,
        orderType,
        sizingVariant: variant,
        ...(orderType === "limit" ? { price: limitInput.trim() } : {}),
        stopLoss: stopInput.trim(),
        ...(hasManualTp ? { takeProfit: tpInput.trim() } : {}),
        riskAmountUsd: String(presetRisk),
        useStrategy: !hasManualTp && activeStrategyId !== null,
        strategyId: !hasManualTp ? activeStrategyId : null,
      });
      setConfirmOpen(false);
      setNotice({
        tone: "success",
        text: `${dual.side === "buy" ? "做多" : "做空"} ${option.qtyText} 手已提交（实损 $${fmt(option.actualRisk)}）`,
      });
      setTpInput("");
      setDockOpen(true);
      await loadSummary(true);
    } catch (err) {
      setConfirmOpen(false);
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "下单失败" });
    } finally {
      setSubmitting(false);
    }
  }

  const bound = Boolean(summary?.binding.bound);
  const positions = summary?.positions ?? [];
  const orders = summary?.orders ?? [];
  const tradeBadgeCount = positions.length + orders.length;

  const changePct = activeTicker?.changePercent ?? null;
  const changeTone = changePct === null ? "" : changePct >= 0 ? "positive" : "negative";
  const symbolQuote = (
    <span className="bg-chart-quote-strip">
      <span className="bg-chart-mode-pill">{shortModeLabel(summary?.binding.accountMode)}</span>
      <span className="bg-chart-bid-ask">
        <small>卖</small>
        <b className="is-down">{activeTicker?.bid ? fmt(activeTicker.bid, pricePrecision) : "—"}</b>
      </span>
      <span className="bg-chart-bid-ask">
        <small>买</small>
        <b className="is-up">{activeTicker?.ask ? fmt(activeTicker.ask, pricePrecision) : "—"}</b>
      </span>
      {activeTicker?.spread !== null && activeTicker?.spread !== undefined && (
        <span className="bg-chart-spread">
          <small>点差</small>
          <b>{fmt(activeTicker.spread, pricePrecision)}</b>
        </span>
      )}
      <span className="kline-change">
        <small>24h</small>
        <span className={changeTone}>
          {changePct === null ? "—" : `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`}
        </span>
      </span>
      {activeTicker?.marketClosed && (
        <span className="bg-gold-closed-pill" title={instrument.tradeTime || "当前处于休市时段"}>
          休市中
        </span>
      )}
    </span>
  );

  const tradeToggle = (
    <button
      type="button"
      className={`chart-trade-toggle ${dockOpen ? "active" : ""}`}
      aria-label={dockOpen ? "收起交易抽屉" : "打开交易抽屉"}
      aria-expanded={dockOpen}
      title={dockOpen ? "收起交易抽屉" : "打开交易抽屉"}
      onClick={() => setDockOpen((open) => !open)}
    >
      <ArrowLeftRight size={12} aria-hidden="true" />
      交易{tradeBadgeCount > 0 ? ` (${tradeBadgeCount})` : ""}
      {dockOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
    </button>
  );

  const tradeDrawer = (
    <BitgetPositionsDock
      open={dockOpen}
      bound={bound}
      positions={positions}
      orders={orders}
      exposure={summary?.exposure ?? null}
      ticker={ticker}
      strategies={strategies}
      contractSize={contractSize}
      pricePrecision={pricePrecision}
      minQty={minQty}
      qtyStep={qtyStep}
      onChanged={() => void loadSummary(true)}
      manualTpEdit={manualTpEdit}
      onManualTpEditClose={() => setManualTpEdit(null)}
    />
  );

  const isLongInferred = dual?.side === "buy";
  const actionVerb = orderType === "market" ? (isLongInferred ? "市价开多" : "市价开空") : (isLongInferred ? "限价挂多" : "限价挂空");
  const sideToneClass = dual ? (isLongInferred ? "is-long" : "is-short") : "";
  const hasManualTp = tpInput.trim() !== "" && Number(tpInput) > 0;
  const riskPerStep = dual ? dual.stopDistance * contractSize * qtyStep : null;
  const stopRatioPct = dual && dual.entryPrice > 0 ? (dual.stopDistance / dual.entryPrice) * 100 : null;
  const recommendedVariant: "conservative" | "aggressive" | null = dual
    ? !dual.conservative.valid
      ? dual.aggressive.valid
        ? "aggressive"
        : null
      : !dual.aggressive.valid
        ? "conservative"
        : Math.abs(dual.conservative.actualRisk - dual.riskAmount) <= Math.abs(dual.aggressive.actualRisk - dual.riskAmount)
          ? "conservative"
          : "aggressive"
    : null;
  const effectiveVariant: "conservative" | "aggressive" =
    dual && selectedVariant === "conservative" && !dual.conservative.valid && dual.aggressive.valid
      ? "aggressive"
      : selectedVariant;
  const activeOption = dual ? (effectiveVariant === "conservative" ? dual.conservative : dual.aggressive) : null;

  return (
    <MarketData.Provider value={goldMarket}>
      <IndicatorCandles symbol={activeSymbol} active={activeView === "market"}>
        <div className="bg-gold-workspace">
          {activeView === "signal" && (
            <MarketSignalPage
              title="Bitget 金银信号"
              badge="Bitget 金银 · 独立信号"
              source={goldMarket}
              symbols={["XAUUSD", "XAGUSD"]}
              intervals={["5m", "15m", "1h", "4h", "1d"]}
              theme={theme}
              onOpenSymbol={(sym) => {
                onSelectSymbol?.(sym.toUpperCase().startsWith("XAG") ? "XAGUSD" : "XAUUSD");
                onViewChange?.("market");
              }}
            />
          )}
          {activeView === "orders" && (
            <BitgetGoldOrdersPage
              bound={bound}
              summary={summary}
              ticker={ticker}
              pricePrecision={pricePrecision}
              onChanged={() => void loadSummary(true)}
              onOpenAccount={() => onViewChange?.("account")}
              onBackToMarket={() => onViewChange?.("market")}
            />
          )}
          {activeView === "account" && (
            <BitgetGoldAccountPage
              summary={summary}
              instrument={instrument}
              activeStrategy={activeStrategy}
              presetRisk={presetRisk}
              onRefresh={() => loadSummary(true)}
              onOpenStopLoss={() => setStopDialogOpen(true)}
              onOpenStrategy={() => setStrategyDialogOpen(true)}
            />
          )}

          {/* Main 3-Column Workspace: Market/Signal Rail + Full Parity KlineChart + Right Order Ticket & Indicator Overview */}
          <div className="workspace bg-gold-body" hidden={activeView !== "market"}>
            <GoldRailAndChart
              symbol={activeSymbol}
              accountMode={summary?.binding.accountMode}
              ticker={ticker}
              pricePrecision={pricePrecision}
              theme={theme}
              symbolQuote={symbolQuote}
              overviewContainer={overviewContainer}
              mappedPositions={mappedPositions}
              mappedPendingLimits={mappedPendingLimits}
              onStopPrice={handleChartStopPrice}
              onEditManualTakeProfit={handleChartEditManualTp}
              tradeToggle={tradeToggle}
              tradeDrawer={tradeDrawer}
              externalRail={externalRail}
              insightToggle={
                <button
                  className="insight-toggle"
                  type="button"
                  aria-label={showInsightPanel ? "收起右侧下单面板" : "展开右侧下单面板"}
                  title={showInsightPanel ? "收起右侧下单面板" : "展开右侧下单面板"}
                  aria-pressed={showInsightPanel}
                  onClick={() => setShowInsightPanel((show) => !show)}
                >
                  {showInsightPanel ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
                </button>
              }
            />

            <aside className="insight-panel digital-insight bg-gold-insight" aria-label={isSilver ? "白银下单与指标面板" : "黄金下单与指标面板"}>
                <div className={`trade-account-banner ${isSilver ? "is-silver" : "is-gold"}`}>
                  {isSilver ? "Bitget 白银 · TradFi CFD 账户" : "Bitget 黄金 · TradFi CFD 账户"}
                </div>
                <div className="trade-controls">
                  <div className="insight-card trade-card">
                    <div className="trade-panel">
                      {ticker?.marketClosed && (
                        <div className="trade-hint">休市中{instrument.tradeTime ? ` · ${instrument.tradeTime}` : ""}</div>
                      )}

                      <div className="trade-type-row bg-gold-type-row" role="group" aria-label="开仓方式">
                        <div className="trade-type-row">
                          <button
                            type="button"
                            className={orderType === "market" ? "active" : ""}
                            onClick={() => { setOrderType("market"); setNotice(null); }}
                          >
                            市价开仓
                          </button>
                          <button
                            type="button"
                            className={orderType === "limit" ? "active" : ""}
                            onClick={() => {
                              setOrderType("limit");
                              if (!limitInput && ticker?.mid) setLimitInput(ticker.mid.toFixed(pricePrecision));
                              setNotice(null);
                            }}
                          >
                            限价挂单
                          </button>
                        </div>
                        <span className="bg-lev-tag">{maxLeverage}x</span>
                      </div>

                      <div className="trade-field trade-static">
                        <span>当前价格</span>
                        <strong>
                          {ticker?.bid ? fmt(ticker.bid, pricePrecision) : "—"}
                          {ticker?.ask ? ` / ${fmt(ticker.ask, pricePrecision)}` : ""}
                        </strong>
                      </div>

                      {orderType === "limit" && (
                        <label className="trade-field">
                          <span className="bg-field-label-row">
                            <span>限价</span>
                            <span className="bg-inline-picks">
                              {ticker?.bid && (
                                <button type="button" onClick={() => setLimitInput(ticker.bid!.toFixed(pricePrecision))}>
                                  Bid
                                </button>
                              )}
                              {ticker?.ask && (
                                <button type="button" onClick={() => setLimitInput(ticker.ask!.toFixed(pricePrecision))}>
                                  Ask
                                </button>
                              )}
                            </span>
                          </span>
                          <input
                            value={limitInput}
                            inputMode="decimal"
                            placeholder="输入挂单价格"
                            onChange={(e) => { setLimitInput(e.target.value.replace(/[^\d.]/g, "")); setNotice(null); }}
                          />
                        </label>
                      )}

                      <label className="trade-field">
                        <span className="bg-field-label-row">
                          <span>止损价</span>
                          {dual && (
                            <em className={`bg-dir-badge ${isLongInferred ? "is-buy" : "is-sell"}`}>
                              {isLongInferred ? "做多" : "做空"}
                            </em>
                          )}
                        </span>
                        <span className="trade-input-wrap">
                          <input
                            value={stopInput}
                            inputMode="decimal"
                            placeholder="输入止损价"
                            onChange={(e) => { setStopInput(e.target.value.replace(/[^\d.]/g, "")); setNotice(null); }}
                          />
                          <button
                            type="button"
                            className="trade-paste-icon"
                            title="粘贴"
                            aria-label="粘贴止损价"
                            onClick={() => void pasteStopLoss()}
                          >
                            <ClipboardPaste size={13} aria-hidden="true" />
                          </button>
                        </span>
                      </label>

                      <div className="trade-strategy">
                        <span>止盈策略</span>
                        <button type="button" className="trade-strategy-link" onClick={() => setStrategyDialogOpen(true)}>
                          <strong>
                            {hasManualTp ? "手动止盈" : activeStrategy ? activeStrategy.name : "未启用"}
                          </strong>
                          <ChevronRight size={13} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="trade-field">
                        <span>止损金额</span>
                        <button
                          type="button"
                          className="trade-risk-box"
                          onClick={() => setStopDialogOpen(true)}
                          aria-label="设置黄金止损金额"
                        >
                          <span>{fmt(presetRisk, 0)} USD</span>
                          <ChevronRight size={13} aria-hidden="true" />
                        </button>
                      </div>

                      <label className="trade-field">
                        <span className="bg-field-label-row">
                          <span>止盈价</span>
                          {dual && (
                            <span className="bg-inline-picks">
                              {[1.5, 2, 3].map((r) => (
                                <button key={r} type="button" onClick={() => applyQuickTp(r)}>
                                  {r}R
                                </button>
                              ))}
                            </span>
                          )}
                        </span>
                        <span className="trade-input-wrap">
                          <input
                            value={tpInput}
                            inputMode="decimal"
                            placeholder="可选"
                            onChange={(e) => setTpInput(e.target.value.replace(/[^\d.]/g, ""))}
                          />
                          {tpInput && (
                            <button
                              type="button"
                              className="trade-paste-icon"
                              title="清除"
                              aria-label="清除止盈价"
                              onClick={() => setTpInput("")}
                            >
                              <X size={13} aria-hidden="true" />
                            </button>
                          )}
                        </span>
                      </label>

                      <div className="trade-info">
                        <div>
                          <span>最小步进 / 每跳</span>
                          <strong>
                            {qtyStep} 手{riskPerStep !== null ? ` · $${fmt(riskPerStep)}` : ""}
                          </strong>
                        </div>
                        <div>
                          <span>止损距离</span>
                          <strong>
                            {dual && stopRatioPct !== null
                              ? `$${fmt(dual.stopDistance, pricePrecision)} (${fmt(stopRatioPct)}%)`
                              : "—"}
                          </strong>
                        </div>
                      </div>

                      {/* 2 selectable sizing info cards: 方案 1 / 方案 2 */}
                      <div className="bg-sizing-cards" role="radiogroup" aria-label="手数方案选择">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={effectiveVariant === "conservative"}
                          disabled={Boolean(dual && !dual.conservative.valid)}
                          className={`bg-sizing-card${effectiveVariant === "conservative" ? " is-selected" : ""} ${sideToneClass}`}
                          onClick={() => setSelectedVariant("conservative")}
                        >
                          {recommendedVariant === "conservative" && <em className="bg-rec-badge">推荐</em>}
                          <div className="bg-sizing-card-head">
                            <span>方案 1</span>
                            <strong>{dual?.conservative.valid ? `${dual.conservative.qtyText} 手` : "—"}</strong>
                          </div>
                          <div className="bg-sizing-card-row">
                            <span>止损</span>
                            <em>
                              {dual
                                ? dual.conservative.valid
                                  ? `$${fmt(dual.conservative.actualRisk)}`
                                  : `< ${minQty} 手`
                                : "—"}
                            </em>
                          </div>
                          <div className="bg-sizing-card-row">
                            <span>保证金</span>
                            <em>{dual?.conservative.valid ? `$${fmt(dual.conservative.margin)}` : "—"}</em>
                          </div>
                        </button>

                        <button
                          type="button"
                          role="radio"
                          aria-checked={effectiveVariant === "aggressive"}
                          disabled={Boolean(dual && !dual.aggressive.valid)}
                          className={`bg-sizing-card${effectiveVariant === "aggressive" ? " is-selected" : ""} ${sideToneClass}`}
                          onClick={() => setSelectedVariant("aggressive")}
                        >
                          {recommendedVariant === "aggressive" && <em className="bg-rec-badge">推荐</em>}
                          <div className="bg-sizing-card-head">
                            <span>方案 2</span>
                            <strong>{dual?.aggressive.valid ? `${dual.aggressive.qtyText} 手` : "—"}</strong>
                          </div>
                          <div className="bg-sizing-card-row">
                            <span>止损</span>
                            <em>{dual?.aggressive.valid ? `$${fmt(dual.aggressive.actualRisk)}` : "—"}</em>
                          </div>
                          <div className="bg-sizing-card-row">
                            <span>保证金</span>
                            <em>{dual?.aggressive.valid ? `$${fmt(dual.aggressive.margin)}` : "—"}</em>
                          </div>
                        </button>
                      </div>

                      {notice && (
                        <p className={notice.tone === "error" ? "trade-submit-error" : "bg-trade-notice"} role="status">
                          {notice.text}
                        </p>
                      )}

                      <button
                        type="button"
                        className={`trade-submit ${isLongInferred ? "is-long" : dual ? "is-short" : ""}`}
                        disabled={submitting || !dual || !activeOption?.valid || Boolean(ticker?.marketClosed)}
                        onClick={() => {
                          if (!bound) { onViewChange?.("account"); return; }
                          setConfirmOpen(true);
                        }}
                      >
                        {submitting
                          ? "提交中…"
                          : !dual || !activeOption?.valid
                            ? "输入止损价"
                            : `${actionVerb} ${activeOption.qtyText} 手`}
                      </button>

                      {!bound && (
                        <button
                          type="button"
                          className="trade-settings-btn bg-bind-btn-inline"
                          onClick={() => onViewChange?.("account")}
                        >
                          <KeyRound size={13} /> 前往账户绑定 Bitget API
                        </button>
                      )}
                    </div>
                  </div>

                  {/* StochRSI & MACD Overview Cards injected by KlineChart */}
                  <div className="insight-overview-slot" ref={setOverviewContainer} />
                </div>
              </aside>
          </div>

          {/* Order Confirmation Dialog */}
          {confirmOpen && dual && activeOption && (
            <div className="pg-confirm-backdrop" onClick={() => setConfirmOpen(false)}>
              <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="确认开仓" onClick={(e) => e.stopPropagation()}>
                <header>
                  <strong>确认{orderType === "market" ? "开仓" : "挂单"}</strong>
                  <button type="button" aria-label="关闭" onClick={() => setConfirmOpen(false)}>
                    <X size={15} />
                  </button>
                </header>
                <p>
                  {activeSymbol} {actionVerb}（{effectiveVariant === "conservative" ? "方案 1" : "方案 2"}）{" "}
                  <strong>{activeOption.qtyText} 手</strong>
                  {orderType === "limit" && limitInput.trim() !== "" ? `，限价 ${limitInput.trim()}` : ""}，止损价{" "}
                  {stopInput.trim()}，实损 <strong>${fmt(activeOption.actualRisk)}</strong>，保证金 $
                  {fmt(activeOption.margin)}
                  {hasManualTp ? `，止盈价 ${tpInput.trim()}` : activeStrategy ? `，策略「${activeStrategy.name}」` : ""}。确认继续？
                </p>
                <footer>
                  <button type="button" disabled={submitting} onClick={() => setConfirmOpen(false)}>
                    取消
                  </button>
                  <button
                    type="button"
                    className={isLongInferred ? "is-long" : "is-danger"}
                    disabled={submitting}
                    onClick={() => void submitOrder(effectiveVariant)}
                  >
                    {submitting ? "提交中…" : "确认"}
                  </button>
                </footer>
              </div>
            </div>
          )}

          {/* Gold Stop-Loss Rules Dialog */}
          <GoldStopLossDialog
            open={stopDialogOpen}
            onClose={() => setStopDialogOpen(false)}
            onSaved={() => void loadSummary(true)}
          />

          {/* Gold Strategy Selector + Shared Template Editor Dialog */}
          <GoldStrategyDialog
            open={strategyDialogOpen}
            strategies={strategies}
            activeStrategyId={activeStrategyId}
            onClose={() => setStrategyDialogOpen(false)}
            onChanged={() => void loadSummary(true)}
          />
        </div>
      </IndicatorCandles>
    </MarketData.Provider>
  );
}
