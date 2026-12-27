import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { usePreference } from "./AccountProvider";
import { StrategyEditorDialog, type StrategyRow as AccountStrategyRow } from "./AccountDialogs";
import { BitgetPositionsDock } from "./BitgetPositionsDock";
import { ErrorBoundary } from "./ErrorBoundary";
import { IndicatorCandles } from "./IndicatorCandles";
import KlineChart from "./KlineChart";
import { MarketData } from "./MarketData";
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
import { getCopiedPrice } from "./lib/priceClipboard";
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

function modeLabel(mode: string | undefined): string {
  if (mode === "zero_fee") return "Zero-Fee · XAUUSD.s";
  if (mode === "pro") return "Pro · XAUUSD.pro";
  return "ECN · XAUUSD";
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

export default function BitgetGoldWorkspace({
  theme,
  onConnChange,
}: {
  theme: "dark" | "light";
  onConnChange?: (conn: BitgetConnDiag) => void;
}) {
  const [summary, setSummary] = useState<GoldSummary | null>(null);
  const [ticker, setTicker] = useState<GoldTicker | null>(null);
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
  const [confirmVariant, setConfirmVariant] = useState<"conservative" | "aggressive" | null>(null);
  const [submittingVariant, setSubmittingVariant] = useState<"conservative" | "aggressive" | null>(null);
  const [notice, setNotice] = useState<{ tone: "info" | "success" | "error"; text: string } | null>(null);

  // Modals
  const [bindModalOpen, setBindModalOpen] = useState(false);
  const [bindForm, setBindForm] = useState({ apiKey: "", secretKey: "", passphrase: "", alias: "Bitget 黄金主账户" });
  const [bindBusy, setBindBusy] = useState(false);
  const [bindError, setBindError] = useState("");
  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [strategyDialogOpen, setStrategyDialogOpen] = useState(false);
  const [syncingSpec, setSyncingSpec] = useState(false);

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

  const activeSymbol = summary?.binding.symbol || ticker?.symbol || "XAUUSD";
  const instrument = summary?.binding.instrument || DEFAULT_INSTRUMENT;
  const pricePrecision = instrument.pricePrecision || 2;
  const contractSize = Math.max(1, num(instrument.contractSize, 100));
  const minQty = Math.max(0.001, num(instrument.minQty, 0.01));
  const qtyStep = Math.max(0.001, num(instrument.qtyStep, 0.01));
  const maxLeverage = Math.max(1, num(instrument.leverage, 500));
  const presetRisk = Math.max(30, num(summary?.binding.stopLossAmount, 50));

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
        const data = await bitgetCfdApi.summary(fresh);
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
    [pushConn],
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
        ticker,
        instrument,
      }),
    [orderType, limitInput, stopInput, presetRisk, ticker, instrument],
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
      setBindModalOpen(true);
      return;
    }
    if (!dual) return;
    const option = variant === "conservative" ? dual.conservative : dual.aggressive;
    if (!option.valid) return;
    setSubmittingVariant(variant);
    setNotice(null);
    const hasManualTp = tpInput.trim() !== "" && Number(tpInput) > 0;
    try {
      await bitgetCfdApi.open({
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
      setConfirmVariant(null);
      setNotice({
        tone: "success",
        text: `${variant === "conservative" ? "保守" : "非保守"}${dual.side === "buy" ? "做多" : "做空"} ${option.qtyText} 手已提交（实损约 $${fmt(option.actualRisk)}）`,
      });
      setTpInput("");
      setDockOpen(true);
      await loadSummary(true);
    } catch (err) {
      setConfirmVariant(null);
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "下单失败，请检查止损价与保证金" });
    } finally {
      setSubmittingVariant(null);
    }
  }

  async function submitBind() {
    setBindBusy(true);
    setBindError("");
    try {
      await bitgetCfdApi.bind(bindForm);
      setBindModalOpen(false);
      setBindForm({ apiKey: "", secretKey: "", passphrase: "", alias: "Bitget 黄金主账户" });
      setNotice({ tone: "success", text: "Bitget TradFi API 绑定成功，已同步合约规格与账户权益" });
      await loadSummary(true);
    } catch (err) {
      setBindError(err instanceof Error ? err.message : "绑定失败，请核对 API Key / Secret / Passphrase");
    } finally {
      setBindBusy(false);
    }
  }

  async function handleUnbind() {
    setBindBusy(true);
    setBindError("");
    try {
      await bitgetCfdApi.unbind();
      setBindModalOpen(false);
      setNotice({ tone: "info", text: "已解绑 Bitget TradFi API" });
      await loadSummary(true);
    } catch (err) {
      setBindError(err instanceof Error ? err.message : "解绑失败");
    } finally {
      setBindBusy(false);
    }
  }

  async function handleSyncSpec() {
    setSyncingSpec(true);
    try {
      await bitgetCfdApi.refreshBinding();
      await loadSummary(true);
      setNotice({ tone: "info", text: "已从 Bitget 重新同步黄金规格与最高杠杆" });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "同步规格失败" });
    } finally {
      setSyncingSpec(false);
    }
  }

  const fund = summary?.fund ?? null;
  const bound = Boolean(summary?.binding.bound);
  const positions = summary?.positions ?? [];
  const orders = summary?.orders ?? [];
  const tradeBadgeCount = positions.length + orders.length;

  const marginLevelNum = num(fund?.marginLevel, 0);
  const marginCallNum = num(fund?.marginCall, 100);
  const marginStopOutNum = num(fund?.marginStopOut, 50);
  const marginTone =
    marginLevelNum <= 0
      ? ""
      : marginLevelNum <= marginStopOutNum * 1.2
        ? "is-down"
        : marginLevelNum <= marginCallNum * 1.2
          ? "is-warn"
          : "is-up";

  const changePct = ticker?.changePercent ?? null;
  const changeTone = changePct === null ? "" : changePct >= 0 ? "positive" : "negative";
  const symbolQuote = (
    <>
      <span className="kline-price">{ticker?.bid ? fmt(ticker.bid, pricePrecision) : "—"}</span>
      <span className="kline-change">
        <small>24h</small>
        <span className={changeTone}>
          {changePct === null ? "—" : `${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%`}
        </span>
      </span>
    </>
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
  const conservativeDelta = dual && dual.conservative.valid ? dual.conservative.actualRisk - dual.riskAmount : null;
  const aggressiveDelta = dual && dual.aggressive.valid ? dual.aggressive.actualRisk - dual.riskAmount : null;
  const confirmOption = confirmVariant && dual ? (confirmVariant === "conservative" ? dual.conservative : dual.aggressive) : null;

  return (
    <MarketData.Provider value={goldMarket}>
      <IndicatorCandles symbol={activeSymbol} active>
        <div className="bg-gold-workspace">
          {/* Top Compact Account & Quote Ribbon */}
          <div className="bg-gold-ribbon">
            <div className="bg-gold-identity">
              <span className="bg-gold-badge">XAU/USD</span>
              <span className="bg-gold-mode-pill">{modeLabel(summary?.binding.accountMode)}</span>
              {ticker?.marketClosed && (
                <span className="bg-gold-closed-pill" title={instrument.tradeTime || "当前处于休市时段"}>
                  休市中
                </span>
              )}
              <div className="bg-gold-quotes">
                <div className="bg-gold-quote-item">
                  <span>卖价 Bid</span>
                  <strong className="is-down">{ticker?.bid ? fmt(ticker.bid, pricePrecision) : "—"}</strong>
                </div>
                <div className="bg-gold-quote-item">
                  <span>买价 Ask</span>
                  <strong className="is-up">{ticker?.ask ? fmt(ticker.ask, pricePrecision) : "—"}</strong>
                </div>
                <div className="bg-gold-quote-item">
                  <span>点差</span>
                  <strong>{ticker?.spread !== null && ticker?.spread !== undefined ? fmt(ticker.spread, 2) : "—"}</strong>
                </div>
                <div className="bg-gold-quote-item">
                  <span>24H 高/低</span>
                  <strong>
                    {ticker?.highPrice ? fmt(ticker.highPrice, pricePrecision) : "—"} /{" "}
                    {ticker?.lowPrice ? fmt(ticker.lowPrice, pricePrecision) : "—"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="bg-gold-fund-bar">
              {bound && fund && (
                <div className="bg-gold-account-metrics">
                  <span className="bg-gold-metric">
                    <span>权益</span>
                    <strong>${fmt(fund.equity)}</strong>
                  </span>
                  <span className="bg-gold-metric">
                    <span>余额</span>
                    <strong>${fmt(fund.balance)}</strong>
                  </span>
                  <span className="bg-gold-metric">
                    <span>浮盈亏</span>
                    <strong className={num(fund.unrealizedPnl) >= 0 ? "pd-up" : "pd-down"}>
                      {num(fund.unrealizedPnl) >= 0 ? "+" : ""}${fmt(fund.unrealizedPnl)}
                    </strong>
                  </span>
                  <span className="bg-gold-metric">
                    <span>可用</span>
                    <strong>${fmt(fund.available)}</strong>
                  </span>
                  <span className="bg-gold-metric">
                    <span>保证金率</span>
                    <strong className={marginTone}>
                      {marginLevelNum > 0 ? `${fmt(marginLevelNum, 1)}%` : "—"}
                    </strong>
                  </span>
                </div>
              )}
              <span className="bg-gold-lev-pill" title="已自动对齐 Bitget 该品种允许的最高杠杆">
                MAX {maxLeverage}x
              </span>
              {bound && (
                <button
                  type="button"
                  className="bg-gold-btn"
                  disabled={syncingSpec}
                  title="重新从 Bitget 同步合约规格与最高杠杆"
                  onClick={() => void handleSyncSpec()}
                >
                  <RefreshCw size={13} className={syncingSpec ? "spin" : ""} /> 同步规格
                </button>
              )}
              <button
                type="button"
                className={`bg-gold-btn ${bound ? "" : "is-primary"}`}
                onClick={() => setBindModalOpen(true)}
              >
                {bound ? <ShieldCheck size={14} /> : <KeyRound size={14} />}
                {bound ? `${summary?.binding.alias || "已绑定"} (${summary?.binding.apiKeyMasked})` : "绑定 Bitget API"}
              </button>
            </div>
          </div>

          {/* Main 2-Column Workspace: Full Parity KlineChart + Right Order Ticket & Indicator Overview */}
          <div className={`bg-gold-body${showInsightPanel ? "" : " without-insight"}`}>
            <main className="chart-workspace">
              <div className="chart-underlay">
                <ErrorBoundary label="黄金 K 线图表">
                  <KlineChart
                    symbol={activeSymbol}
                    symbolQuote={symbolQuote}
                    showStochOverview
                    overviewTarget={overviewContainer}
                    theme={theme}
                    markPrice={ticker?.bid ?? ticker?.mid ?? undefined}
                    externalPositions={mappedPositions}
                    externalPendingLimits={mappedPendingLimits}
                    onStopPrice={handleChartStopPrice}
                    onEditManualTakeProfit={handleChartEditManualTp}
                    tradeToggle={tradeToggle}
                    tradeDrawer={tradeDrawer}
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
                </ErrorBoundary>
              </div>
            </main>

            {showInsightPanel && (
              <aside className="insight-panel digital-insight bg-gold-insight" aria-label="黄金下单与指标面板">
                <div className="trade-controls">
                  <div className="insight-card trade-card">
                    <div className="trade-panel">
                      {ticker?.marketClosed && (
                        <div className="trade-hint">
                          当前黄金休市，仅可查看行情与演算手数。{instrument.tradeTime ? `交易时段：${instrument.tradeTime}` : ""}
                        </div>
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
                        <span className="bg-lev-tag" title="自动采用品种允许的最高杠杆">
                          {maxLeverage}x
                        </span>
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
                          {dual ? (
                            <em className={`bg-dir-badge ${isLongInferred ? "is-buy" : "is-sell"}`}>
                              {isLongInferred ? "自动做多" : "自动做空"}
                            </em>
                          ) : (
                            <small className="bg-dir-hint">右键 K 线可快速填入</small>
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
                            {hasManualTp
                              ? "本次改用手动止盈"
                              : activeStrategy
                                ? activeStrategy.name
                                : "未启用"}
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
                          <span>手动止盈（可选）</span>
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
                            placeholder={activeStrategy ? `留空启用「${activeStrategy.name}」` : "留空不设硬止盈"}
                            onChange={(e) => setTpInput(e.target.value.replace(/[^\d.]/g, ""))}
                          />
                          {tpInput && (
                            <button
                              type="button"
                              className="trade-paste-icon"
                              title="清除手动止盈"
                              aria-label="清除手动止盈"
                              onClick={() => setTpInput("")}
                            >
                              <X size={13} aria-hidden="true" />
                            </button>
                          )}
                        </span>
                      </label>

                      <div className="trade-info">
                        <div>
                          <span>最小步进 / 每跳止损</span>
                          <strong>
                            {qtyStep} 手{riskPerStep !== null ? ` · $${fmt(riskPerStep)}/跳` : ""}
                          </strong>
                        </div>
                        <div>
                          <span>止损距离 / 回撤</span>
                          <strong>
                            {dual && stopRatioPct !== null
                              ? `$${fmt(dual.stopDistance, pricePrecision)} (${fmt(stopRatioPct)}%)`
                              : "—"}
                          </strong>
                        </div>
                        <div>
                          <span>最高杠杆 / 合约乘数</span>
                          <strong>
                            {maxLeverage}x · {contractSize} oz/手
                          </strong>
                        </div>
                      </div>

                      {notice && (
                        <p className={notice.tone === "error" ? "trade-submit-error" : "bg-trade-notice"} role="status">
                          {notice.text}
                        </p>
                      )}

                      {/* Two stacked digital-crypto-style .trade-submit buttons: Conservative (<= risk) vs Non-Conservative (> risk) */}
                      <div className="bg-dual-stack">
                        <button
                          type="button"
                          className={`trade-submit bg-dual-submit is-conservative ${sideToneClass}`}
                          disabled={
                            submittingVariant !== null ||
                            !dual ||
                            !dual.conservative.valid ||
                            Boolean(ticker?.marketClosed)
                          }
                          onClick={() => {
                            if (!bound) { setBindModalOpen(true); return; }
                            setConfirmVariant("conservative");
                          }}
                        >
                          <span className="bg-dual-submit-main">
                            <span>
                              {submittingVariant === "conservative"
                                ? "提交中…"
                                : dual
                                  ? `保守${actionVerb}`
                                  : "保守开仓（≤ 预设）"}
                            </span>
                            {dual?.conservative.valid && <strong>{dual.conservative.qtyText} 手</strong>}
                          </span>
                          <small className="bg-dual-submit-sub">
                            {dual ? (
                              dual.conservative.valid ? (
                                `实损 $${fmt(dual.conservative.actualRisk)}（${
                                  conservativeDelta !== null && Math.abs(conservativeDelta) < 0.01
                                    ? "等于预设"
                                    : `少 $${fmt(Math.abs(conservativeDelta ?? 0))}`
                                }）· 保 $${fmt(dual.conservative.margin)}`
                              ) : (
                                `不可用：最小 ${minQty} 手已超预设 $${fmt(presetRisk, 0)}`
                              )
                            ) : (
                              "输入止损价后向下取整至最小步进"
                            )}
                          </small>
                        </button>

                        <button
                          type="button"
                          className={`trade-submit bg-dual-submit is-aggressive ${sideToneClass}`}
                          disabled={
                            submittingVariant !== null ||
                            !dual ||
                            !dual.aggressive.valid ||
                            Boolean(ticker?.marketClosed)
                          }
                          onClick={() => {
                            if (!bound) { setBindModalOpen(true); return; }
                            setConfirmVariant("aggressive");
                          }}
                        >
                          <span className="bg-dual-submit-main">
                            <span>
                              {submittingVariant === "aggressive"
                                ? "提交中…"
                                : dual
                                  ? `非保守${actionVerb}`
                                  : "非保守开仓（> 预设）"}
                            </span>
                            {dual?.aggressive.valid && <strong>{dual.aggressive.qtyText} 手</strong>}
                          </span>
                          <small className="bg-dual-submit-sub">
                            {dual ? (
                              dual.aggressive.valid ? (
                                `实损 $${fmt(dual.aggressive.actualRisk)}（超 $${fmt(Math.max(0, aggressiveDelta ?? 0))}）· 保 $${fmt(dual.aggressive.margin)}`
                              ) : (
                                dual.aggressive.reason || "超出单笔最大手数"
                              )
                            ) : (
                              "输入止损价后向上取整一跳（+1 步进）"
                            )}
                          </small>
                        </button>
                      </div>

                      {!bound && (
                        <button
                          type="button"
                          className="trade-settings-btn bg-bind-btn-inline"
                          onClick={() => setBindModalOpen(true)}
                        >
                          <KeyRound size={13} /> 绑定 Bitget TradFi API 后可实盘下单
                        </button>
                      )}
                    </div>
                  </div>

                  {/* StochRSI & MACD Overview Cards injected by KlineChart */}
                  <div className="insight-overview-slot" ref={setOverviewContainer} />
                </div>
              </aside>
            )}
          </div>

          {/* Order Confirmation Dialog (matching digital crypto TradePanel) */}
          {confirmVariant && dual && confirmOption && (
            <div className="pg-confirm-backdrop" onClick={() => setConfirmVariant(null)}>
              <div className="pg-confirm" role="dialog" aria-modal="true" aria-label="确认黄金开仓" onClick={(e) => e.stopPropagation()}>
                <header>
                  <strong>
                    确认{confirmVariant === "conservative" ? "保守" : "非保守"}
                    {orderType === "market" ? "开仓" : "挂单"}
                  </strong>
                  <button type="button" aria-label="关闭" onClick={() => setConfirmVariant(null)}>
                    <X size={15} />
                  </button>
                </header>
                <p>
                  {activeSymbol} {isLongInferred ? "做多" : "做空"}（{confirmVariant === "conservative" ? "保守档 ≤ 预设" : "非保守档 > 预设"}），下单{" "}
                  <strong>{confirmOption.qtyText} 手</strong>
                  {orderType === "limit" && limitInput.trim() !== "" ? `，限价 ${limitInput.trim()}` : `，参考入场价 ${fmt(dual.entryPrice, pricePrecision)}`}
                  ，止损价 {stopInput.trim()}，预计实际止损{" "}
                  <strong>${fmt(confirmOption.actualRisk)}</strong>（预设 ${fmt(presetRisk, 2)}），预计保证金 ${fmt(confirmOption.margin)}（最高杠杆 {maxLeverage}x），
                  {hasManualTp
                    ? `手动止盈价 ${tpInput.trim()}`
                    : activeStrategy
                      ? `自动止盈策略「${activeStrategy.name}」`
                      : "未启用自动止盈策略"}
                  。实际成交以 Bitget 为准，确认继续？
                </p>
                <footer>
                  <button type="button" disabled={submittingVariant !== null} onClick={() => setConfirmVariant(null)}>
                    取消
                  </button>
                  <button
                    type="button"
                    className={isLongInferred ? "is-long" : "is-danger"}
                    disabled={submittingVariant !== null}
                    onClick={() => void submitOrder(confirmVariant)}
                  >
                    {submittingVariant !== null ? "提交中…" : "确认下单"}
                  </button>
                </footer>
              </div>
            </div>
          )}

          {/* API Bind Modal */}
          {bindModalOpen && (
            <div className="bg-gold-modal-backdrop" onClick={() => setBindModalOpen(false)}>
              <div className="bg-gold-modal" role="dialog" aria-modal="true" aria-label="绑定 Bitget TradFi API" onClick={(e) => e.stopPropagation()}>
                <header>
                  <h3>{bound ? "管理 Bitget TradFi API" : "绑定 Bitget TradFi API"}</h3>
                  <button type="button" className="bg-gold-mini-btn" onClick={() => setBindModalOpen(false)}>
                    <X size={14} />
                  </button>
                </header>
                {bound && (
                  <div className="bg-gold-alert info">
                    当前已绑定：{summary?.binding.alias}（{summary?.binding.apiKeyMasked}）· 品种 {activeSymbol} · 最高杠杆 {maxLeverage}x。
                    如需更换请填写新密钥覆盖，或点击下方解绑。
                  </div>
                )}
                <div className="bg-gold-field">
                  <span className="bg-gold-field-head">备注名</span>
                  <input
                    className="bg-gold-input"
                    value={bindForm.alias}
                    onChange={(e) => setBindForm((f) => ({ ...f, alias: e.target.value }))}
                  />
                </div>
                <div className="bg-gold-field">
                  <span className="bg-gold-field-head">API Key</span>
                  <input
                    className="bg-gold-input"
                    autoComplete="off"
                    value={bindForm.apiKey}
                    onChange={(e) => setBindForm((f) => ({ ...f, apiKey: e.target.value }))}
                  />
                </div>
                <div className="bg-gold-field">
                  <span className="bg-gold-field-head">Secret Key</span>
                  <input
                    className="bg-gold-input"
                    type="password"
                    autoComplete="off"
                    value={bindForm.secretKey}
                    onChange={(e) => setBindForm((f) => ({ ...f, secretKey: e.target.value }))}
                  />
                </div>
                <div className="bg-gold-field">
                  <span className="bg-gold-field-head">Passphrase</span>
                  <input
                    className="bg-gold-input"
                    type="password"
                    autoComplete="off"
                    value={bindForm.passphrase}
                    onChange={(e) => setBindForm((f) => ({ ...f, passphrase: e.target.value }))}
                  />
                </div>
                {bindError && <div className="bg-gold-alert error">{bindError}</div>}
                <div className="bg-modal-actions">
                  {bound && (
                    <button type="button" className="bg-gold-btn is-danger" disabled={bindBusy} onClick={() => void handleUnbind()}>
                      解绑 API
                    </button>
                  )}
                  <button
                    type="button"
                    className="bg-gold-btn is-primary"
                    disabled={bindBusy || !bindForm.apiKey || !bindForm.secretKey || !bindForm.passphrase}
                    onClick={() => void submitBind()}
                  >
                    {bindBusy ? "验证并绑定中…" : "验证并保存"}
                  </button>
                </div>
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
