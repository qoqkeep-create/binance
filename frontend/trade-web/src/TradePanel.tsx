import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, ClipboardPaste, Settings2, X } from "lucide-react";
import { tradeApi, type AccountInfo } from "./lib/tradeApi";
import { getCopiedPrice } from "./lib/priceClipboard";
import { priceScaleFormatter } from "./lib/priceFormat";
import { getKlines, type Candle } from "./lib/binance";
import { marketRealtime } from "./lib/realtime";
import { mergeBucketKline, mergeTicker, sourceClosesBucket } from "./lib/candleMerge";
import {
  createEmptyEntryChecklist,
  createEmptyEntryIndicatorMap,
  ENTRY_INDICATOR_INTERVALS,
  evaluateEntryChecklist,
  extractEntryIndicators,
  FIB_CHECKLIST_OPTIONS,
  formatMacdValue,
  formatStochRsi,
  isEntryChecklistComplete,
  KEY_LEVEL_OPTIONS,
  macdBias,
  REVERSAL_CANDLE_OPTIONS,
  stochRsiBias,
  type EntryChecklistState,
  type EntryDirection,
  type EntryIndicatorInterval,
  type EntryIndicatorMap,
  type FibChecklistOption,
  type KeyLevelOption,
} from "./lib/entryIndicatorGuard";
import { StopLossDialog, StrategyDialog } from "./AccountDialogs";
import { useAccount } from "./AccountProvider";
import { findAnalysisRecord, loadAnalysisRecords, subscribeAnalysisRecords } from "./analysisNotes/analysisRecords";

const FEE_RATE = 0.001;
const MAKER_KEYS = {
  market: "integrated.chart.order-settings.market-entry-maker",
  limit: "integrated.chart.order-settings.limit-entry-maker",
  takeProfit: "integrated.chart.order-settings.take-profit-maker",
} as const;
const INCLUDE_FEE_KEY = "integrated.chart.order-settings.include-fee";

function readIncludeFee(): boolean {
  try { const raw = localStorage.getItem(INCLUDE_FEE_KEY); return raw === null ? false : raw === "true"; } catch { return false; }
}

interface StrategyRow { id: string; name: string; is_active: boolean; levels: unknown[] }
interface MakerPrefs { market: boolean; limit: boolean; takeProfit: boolean }

function readMakerPrefs(): MakerPrefs {
  const read = (key: string, fallback: boolean) => {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : raw === "true"; } catch { return fallback; }
  };
  return { market: read(MAKER_KEYS.market, false), limit: read(MAKER_KEYS.limit, true), takeProfit: read(MAKER_KEYS.takeProfit, false) };
}

function num(value: number | string | null | undefined) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
function fmt(value: number, digits = 2) {
  return value.toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
function resultData(result: { result?: { data?: unknown } }): Record<string, unknown> | null {
  const data = result.result?.data;
  return data && typeof data === "object" ? data as Record<string, unknown> : null;
}
function hasConfirmedPosition(data: Record<string, unknown> | null): boolean {
  return data?.state === "SUCCEEDED" || (data?.position_id !== null && data?.position_id !== undefined);
}
interface MakerPending { requestId: string; makerPrice: string; marketPrice: string; filledSize: string; totalSize: string; status: "pending" | "filled"; positionId?: number | string }
interface OpenSuccess { symbol: string; positionId?: number | string }

function fmtQty(value: number | string | null | undefined) {
  const parsed = num(value);
  return parsed.toLocaleString("zh-CN", { useGrouping: false, maximumFractionDigits: 8 });
}

export default function TradePanel({ symbol, price, visible, onOpenSuccess, onViewPosition, onLimitSubmitted, stopPriceRequest }: {
  symbol: string; price: number | undefined; visible: boolean;
  onNavigate: (target: "stop-loss" | "strategy") => void;
  onOpenSuccess?: (symbol: string) => void;
  onViewPosition?: (symbol: string) => void;
  onLimitSubmitted?: () => void;
  stopPriceRequest?: { value: string; at: number } | null;
}) {
  const { user } = useAccount();
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [strategy, setStrategy] = useState<StrategyRow | null>(null);
  const [strategyState, setStrategyState] = useState<"loading" | "ready" | "error">("loading");
  const [risk, setRisk] = useState(120);
  const [stopInput, setStopInput] = useState("");
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [limitInput, setLimitInput] = useState("");
  const [maker, setMaker] = useState<MakerPrefs>(readMakerPrefs);
  const [includeFee, setIncludeFee] = useState(readIncludeFee);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPos, setSettingsPos] = useState<{ right: number; bottom: number; maxHeight: number } | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement>(null);
  const settingsPopoverRef = useRef<HTMLDivElement>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [checklist, setChecklist] = useState<EntryChecklistState>(createEmptyEntryChecklist);
  const [checklistDraft, setChecklistDraft] = useState<EntryChecklistState>(createEmptyEntryChecklist);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [checklistPendingOpen, setChecklistPendingOpen] = useState(false);
  const [entryIndicators, setEntryIndicators] = useState<EntryIndicatorMap>(createEmptyEntryIndicatorMap);
  const indicatorCandlesRef = useRef<Record<EntryIndicatorInterval, Candle[]>>({
    "3m": [],
    "15m": [],
    "1h": [],
    "4h": [],
  });
  const indicatorClosedThroughRef = useRef<Record<EntryIndicatorInterval, number>>({
    "3m": 0,
    "15m": 0,
    "1h": 0,
    "4h": 0,
  });
  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [strategyDialogOpen, setStrategyDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [makerPending, setMakerPending] = useState<MakerPending | null>(null);
  const [makerBusy, setMakerBusy] = useState<"cancel" | "chase" | null>(null);
  const [makerNotice, setMakerNotice] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [openSuccess, setOpenSuccess] = useState<OpenSuccess | null>(null);
  const attemptKeyRef = useRef<string | null>(null);

  const showOpenSuccess = useCallback((openedSymbol: string, positionId?: unknown) => {
    const normalizedPositionId = typeof positionId === "number" || typeof positionId === "string" ? positionId : undefined;
    setOpenSuccess({ symbol: openedSymbol, positionId: normalizedPositionId });
    onOpenSuccess?.(openedSymbol);
  }, [onOpenSuccess]);

  const viewOpenedPosition = useCallback(() => {
    if (!openSuccess) return;
    const openedSymbol = openSuccess.symbol;
    setOpenSuccess(null);
    onViewPosition?.(openedSymbol);
  }, [onViewPosition, openSuccess]);

  const completeMaker = useCallback((data: Record<string, unknown> | null) => {
    const reportedFill = num(data?.filled_size as number | string | null | undefined);
    const positionId = typeof data?.position_id === "number" || typeof data?.position_id === "string" ? data.position_id : undefined;
    setMakerPending((current) => current ? {
      ...current,
      status: "filled",
      filledSize: reportedFill > 0 ? String(data?.filled_size) : (current.totalSize || current.filledSize),
      positionId: positionId ?? current.positionId,
    } : current);
    onOpenSuccess?.(symbol);
  }, [onOpenSuccess, symbol]);

  const viewMakerPosition = useCallback(() => {
    setMakerPending(null);
    setMakerNotice("");
    onViewPosition?.(symbol);
  }, [onViewPosition, symbol]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setStrategyState("loading");
    try {
      const [info, strategies] = await Promise.all([
        tradeApi.accountInfo(false, signal),
        tradeApi.strategyList(signal),
      ]);
      setAccount(info);
      setRisk(num(info.stop_loss_amount) || 120);
      setStrategy(strategies.find((row) => row.is_active) ?? null);
      setStrategyState("ready");
    } catch {
      if (!signal?.aborted) setStrategyState("error");
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, symbol, visible]);
  useEffect(() => {
    if (!stopPriceRequest) return;
    setStopInput(stopPriceRequest.value);
    attemptKeyRef.current = null;
  }, [stopPriceRequest]);

  function setMakerPref(key: keyof MakerPrefs, value: boolean) {
    setMaker((current) => ({ ...current, [key]: value }));
    try { localStorage.setItem(MAKER_KEYS[key], String(value)); } catch { /* keep session value */ }
  }

  const stop = Number(stopInput);
  const limit = Number(limitInput);
  const entry = price ?? 0;
  const baseValid = entry > 0 && Number.isFinite(stop) && stop > 0 && stop !== entry && risk > 0;
  const limitValid = orderType === "limit" ? Number.isFinite(limit) && limit > 0 && limit !== entry : true;
  const valid = baseValid && limitValid;
  const isLong = stop < entry;
  const ratio = valid ? Math.abs(entry - stop) / entry : 0;
  const notional = valid ? risk / (ratio + (includeFee ? FEE_RATE : 0)) : 0;
  const fee = notional * FEE_RATE;

  const payload = useMemo(() => ({
    symbol: symbol.toUpperCase(),
    stop_loss_price: stopInput.trim(),
    stop_loss_amount: String(risk),
    ...(orderType === "market"
      ? { include_fee: includeFee, ...(maker.market ? { execution_mode: "maker" } : {}) }
      : { limit_price: limitInput.trim() }),
    ...(strategy ? { strategy_id: strategy.id, strategy_name: strategy.name, strategy_config: strategy.levels } : {}),
  }), [symbol, stopInput, risk, strategy, orderType, limitInput, maker.market, includeFee]);

  async function submitOpen() {
    if (!findAnalysisRecord(loadAnalysisRecords(user?.id), symbol)) {
      setConfirmOpen(false);
      setSubmitError("没有交易计划，无法开仓");
      return;
    }
    if (!isEntryChecklistComplete(checklist)) {
      setConfirmOpen(false);
      openChecklistModal(true);
      return;
    }
    setSubmitting(true);
    if (!attemptKeyRef.current) {
      attemptKeyRef.current = `web-${orderType}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    try {
      const id = await tradeApi.submitCommand(orderType === "market" ? "open" : "limit-create", payload, attemptKeyRef.current);
      const result = await tradeApi.pollCommand(id);
      if (result.status === "SUCCEEDED") {
        const data = resultData(result);
        if (data?.state === "PENDING_MAKER") {
          // Maker 挂单已到交易所，弹出等待弹窗；后续状态由 maker-status 轮询驱动。
          setConfirmOpen(false);
          attemptKeyRef.current = null;
          setMakerPending({
            requestId: typeof data.client_request_id === "string" && data.client_request_id ? data.client_request_id : "",
            makerPrice: typeof data.maker_price === "string" ? data.maker_price : String(data.maker_price ?? ""),
            marketPrice: typeof data.market_price === "string" ? data.market_price : String(data.market_price ?? ""),
            filledSize: typeof data.filled_size === "string" ? data.filled_size : String(data.filled_size ?? "0"),
            totalSize: typeof data.size === "string" ? data.size : String(data.size ?? ""),
            status: "pending",
            positionId: typeof data.position_id === "number" || typeof data.position_id === "string" ? data.position_id : undefined,
          });
        } else {
          setConfirmOpen(false);
          attemptKeyRef.current = null;
          setChecklist(createEmptyEntryChecklist());
          setChecklistDraft(createEmptyEntryChecklist());
          if (orderType === "limit") onLimitSubmitted?.();
          if (hasConfirmedPosition(data)) showOpenSuccess(symbol, data?.position_id);
        }
      } else if (result.status === "FAILED") {
        setConfirmOpen(false);
        attemptKeyRef.current = null;
        setSubmitError(result.result?.message ?? "开仓失败，请稍后重试");
      } else {
        setConfirmOpen(false);
        setSubmitError("提交结果待确认，请查看订单状态，勿重复提交");
      }
    } catch (err) {
      setConfirmOpen(false);
      setSubmitError(err instanceof Error ? err.message : "开仓失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  async function runMakerAction(kind: "cancel" | "chase") {
    if (!makerPending) return;
    setMakerBusy(kind);
    setMakerNotice("");
    try {
      const payload = kind === "cancel"
        ? { client_request_id: makerPending.requestId, cancel_only: true }
        : { client_request_id: makerPending.requestId };
      const id = await tradeApi.submitCommand("maker-fallback", payload);
      const result = await tradeApi.pollCommand(id);
      if (result.status === "SUCCEEDED") {
        const data = resultData(result);
        const state = typeof data?.state === "string" ? data.state : "";
        const filledSize = num(data?.filled_size as number | string | null | undefined);
        attemptKeyRef.current = null;
        if (state === "PENDING_MAKER") {
          setMakerPending((current) => current ? {
            ...current,
            makerPrice: typeof data?.maker_price === "string" ? data.maker_price : current.makerPrice,
            marketPrice: typeof data?.market_price === "string" ? data.market_price : current.marketPrice,
            filledSize: typeof data?.filled_size === "string" ? data.filled_size : current.filledSize,
            totalSize: typeof data?.size === "string" ? data.size : current.totalSize,
          } : current);
        } else if (state === "SUCCEEDED" || filledSize > 0) {
          completeMaker(data);
        } else {
          setMakerPending(null);
          setMakerNotice("");
          setSubmitError(kind === "cancel" ? "Maker 委托已取消，未产生持仓" : "委托已结束，未产生持仓");
        }
      } else if (result.status === "FAILED") {
        setMakerNotice(result.result?.message ?? (kind === "cancel" ? "取消失败" : "追单失败"));
      } else {
        setMakerNotice("结果待确认，请稍后在委托列表核对");
      }
    } catch (error) {
      setMakerNotice(error instanceof Error ? error.message : kind === "cancel" ? "取消失败" : "追单失败");
    } finally {
      setMakerBusy(null);
    }
  }

  const makerRequestId = makerPending?.requestId;
  const makerStatus = makerPending?.status;

  useEffect(() => {
    if (!makerRequestId || makerStatus === "filled") return;
    let cancelled = false;
    let timer = 0;
    const poll = async () => {
      try {
        const id = await tradeApi.submitCommand("maker-status", { client_request_id: makerRequestId });
        const result = await tradeApi.pollCommand(id, 10_000);
        if (cancelled) return;
        const data = resultData(result);
        const state = typeof data?.state === "string" ? data.state : "";
        if (state === "PENDING_MAKER") {
          setMakerPending((current) => current && current.status === "pending" ? {
            ...current,
            makerPrice: typeof data?.maker_price === "string" ? data.maker_price : String(data?.maker_price ?? current.makerPrice),
            marketPrice: typeof data?.market_price === "string" ? data.market_price : String(data?.market_price ?? current.marketPrice),
            filledSize: typeof data?.filled_size === "string" ? data.filled_size : String(data?.filled_size ?? current.filledSize),
            totalSize: typeof data?.size === "string" ? data.size : String(data?.size ?? current.totalSize),
          } : current);
          if (!cancelled) timer = window.setTimeout(poll, 3000);
        } else if (state === "SUCCEEDED" || num(data?.filled_size as number | string | null | undefined) > 0) {
          // 完全成交（含部分成交后终态接管）：同一弹窗转为成功态，不再另弹成功界面。
          completeMaker(data);
        } else if (state === "CANCELLED" || state === "EXPIRED" || state === "REJECTED") {
          setMakerPending(null);
          setMakerNotice("");
          setSubmitError("Maker 委托已结束，未产生持仓");
        } else if (result.status === "FAILED") {
          setMakerNotice(result.result?.message ?? "委托状态暂时无法确认，可稍后在委托列表查看");
        } else {
          setMakerNotice("委托状态暂时无法确认，正在持续重试");
          if (!cancelled) timer = window.setTimeout(poll, 3000);
        }
      } catch {
        if (cancelled) return;
        setMakerNotice("委托状态读取失败，正在持续重试");
        timer = window.setTimeout(poll, 3000);
      }
    };
    timer = window.setTimeout(poll, 500);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [makerRequestId, makerStatus, completeMaker, symbol]);

  useEffect(() => {
    if (!settingsOpen) return;
    const syncPos = () => {
      const rect = settingsBtnRef.current?.getBoundingClientRect();
      if (!rect) return;
      setSettingsPos({
        right: Math.max(8, window.innerWidth - rect.right),
        bottom: Math.max(12, window.innerHeight - rect.top + 8),
        maxHeight: Math.max(180, rect.top - 16),
      });
    };
    syncPos();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (settingsPopoverRef.current?.contains(target) || settingsBtnRef.current?.contains(target)) return;
      setSettingsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("resize", syncPos);
    window.addEventListener("scroll", syncPos, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", syncPos);
      window.removeEventListener("scroll", syncPos, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [settingsOpen]);

  useEffect(() => {
    setMakerPending(null);
    setMakerNotice("");
    setSubmitError("");
    setMakerBusy(null);
    setChecklist(createEmptyEntryChecklist());
    setChecklistDraft(createEmptyEntryChecklist());
    setChecklistOpen(false);
    setChecklistPendingOpen(false);
  }, [symbol]);

  function openChecklistModal(continueOpen: boolean) {
    const initialInterval = checklist.orderInterval ?? ENTRY_INDICATOR_INTERVALS[1].value;
    setChecklistDraft({
      orderInterval: initialInterval,
      stochIntervals: [...checklist.stochIntervals],
      macdIntervals: [...checklist.macdIntervals],
      keyLevelIntervals: checklist.keyLevels.length > 0 && !checklist.keyLevelIntervals.includes(initialInterval)
        ? [...checklist.keyLevelIntervals, initialInterval]
        : [...checklist.keyLevelIntervals],
      keyLevels: [...checklist.keyLevels],
      reversalCandle: checklist.reversalCandle,
      fibLevels: [...checklist.fibLevels],
    });
    setChecklistPendingOpen(continueOpen);
    setChecklistOpen(true);
  }

  function closeChecklistModal() {
    setChecklistOpen(false);
    setChecklistPendingOpen(false);
  }

  function confirmChecklistModal() {
    if (!isEntryChecklistComplete(checklistDraft)) return;
    setChecklist({
      orderInterval: checklistDraft.orderInterval,
      stochIntervals: [...checklistDraft.stochIntervals],
      macdIntervals: [...checklistDraft.macdIntervals],
      keyLevelIntervals: [...checklistDraft.keyLevelIntervals],
      keyLevels: [...checklistDraft.keyLevels],
      reversalCandle: checklistDraft.reversalCandle,
      fibLevels: [...checklistDraft.fibLevels],
    });
    const shouldContinue = checklistPendingOpen;
    setChecklistOpen(false);
    setChecklistPendingOpen(false);
    if (shouldContinue) {
      setConfirmOpen(true);
    }
  }

  function toggleStochInterval(interval: EntryIndicatorInterval) {
    setChecklistDraft((prev) => ({
      ...prev,
      stochIntervals: prev.stochIntervals.includes(interval)
        ? prev.stochIntervals.filter((item) => item !== interval)
        : [...prev.stochIntervals, interval],
    }));
  }

  function toggleMacdInterval(interval: EntryIndicatorInterval) {
    setChecklistDraft((prev) => ({
      ...prev,
      macdIntervals: prev.macdIntervals.includes(interval)
        ? prev.macdIntervals.filter((item) => item !== interval)
        : [...prev.macdIntervals, interval],
    }));
  }

  function selectOrderInterval(interval: EntryIndicatorInterval) {
    setChecklistDraft((prev) => ({
      ...prev,
      orderInterval: interval,
      keyLevelIntervals: prev.keyLevels.length > 0
        ? (prev.keyLevelIntervals.includes(interval) ? prev.keyLevelIntervals : [...prev.keyLevelIntervals, interval])
        : prev.keyLevelIntervals,
    }));
  }

  function toggleKeyLevel(option: KeyLevelOption) {
    setChecklistDraft((prev) => {
      const nextKeyLevels = prev.keyLevels.includes(option)
        ? prev.keyLevels.filter((item) => item !== option)
        : [...prev.keyLevels, option];
      const activeInterval = prev.orderInterval;
      let nextIntervals = prev.keyLevelIntervals;
      if (activeInterval) {
        if (nextKeyLevels.length > 0) {
          nextIntervals = nextIntervals.includes(activeInterval)
            ? nextIntervals
            : [...nextIntervals, activeInterval];
        } else {
          nextIntervals = nextIntervals.filter((item) => item !== activeInterval);
        }
      }
      return {
        ...prev,
        keyLevels: nextKeyLevels,
        keyLevelIntervals: nextIntervals,
      };
    });
  }

  function toggleFibLevel(option: FibChecklistOption) {
    setChecklistDraft((prev) => ({
      ...prev,
      fibLevels: prev.fibLevels.includes(option)
        ? prev.fibLevels.filter((item) => item !== option)
        : [...prev.fibLevels, option],
    }));
  }

  useEffect(() => subscribeAnalysisRecords(user?.id, () => {
    if (findAnalysisRecord(loadAnalysisRecords(user?.id), symbol)) {
      setSubmitError((current) => (current === "没有交易计划，无法开仓" ? "" : current));
    }
  }), [symbol, user?.id]);

  useEffect(() => {
    if (!visible || !symbol) return;
    let active = true;
    const controller = new AbortController();
    indicatorCandlesRef.current = { "3m": [], "15m": [], "1h": [], "4h": [] };
    indicatorClosedThroughRef.current = { "3m": 0, "15m": 0, "1h": 0, "4h": 0 };
    setEntryIndicators(createEmptyEntryIndicatorMap());

    const loadIndicators = () => {
      for (const spec of ENTRY_INDICATOR_INTERVALS) {
        void getKlines(symbol, spec.value, 200, controller.signal)
          .then((rows) => {
            if (!active) return;
            indicatorCandlesRef.current[spec.value] = rows;
            const snapshot = extractEntryIndicators(rows);
            setEntryIndicators((prev) => ({ ...prev, [spec.value]: snapshot }));
          })
          .catch(() => { /* keep latest available snapshot */ });
      }
    };

    loadIndicators();
    const unsubscribe = marketRealtime.subscribe({
      symbol,
      interval: "1m",
      handler: (event) => {
        if (!active) return;
        if (event.type === "gap") {
          if (event.symbol === symbol && event.interval === "1m") loadIndicators();
          return;
        }
        if (event.type === "kline") {
          const incoming = event.candle;
          const updates: Partial<EntryIndicatorMap> = {};
          for (const spec of ENTRY_INDICATOR_INTERVALS) {
            const bucket = Math.floor(incoming.time / spec.seconds) * spec.seconds;
            const bucketClosed = sourceClosesBucket(bucket, spec.seconds, incoming.time, 60, event.closed);
            if (bucketClosed) {
              indicatorClosedThroughRef.current[spec.value] = Math.max(indicatorClosedThroughRef.current[spec.value], bucket);
            } else if (bucket <= indicatorClosedThroughRef.current[spec.value]) {
              continue;
            }
            const nextRows = mergeBucketKline(indicatorCandlesRef.current[spec.value], incoming, bucket, bucketClosed);
            indicatorCandlesRef.current[spec.value] = nextRows;
            updates[spec.value] = extractEntryIndicators(nextRows);
          }
          if (Object.keys(updates).length > 0) {
            setEntryIndicators((prev) => ({ ...prev, ...updates }));
          }
        } else if (event.type === "ticker") {
          const ts = event.eventTime && event.eventTime > 0 ? event.eventTime : Date.now();
          const sec = Math.floor(ts / 1000);
          const updates: Partial<EntryIndicatorMap> = {};
          for (const spec of ENTRY_INDICATOR_INTERVALS) {
            const bucket = Math.floor(sec / spec.seconds) * spec.seconds;
            if (bucket <= indicatorClosedThroughRef.current[spec.value]) continue;
            const currentRows = indicatorCandlesRef.current[spec.value];
            const nextRows = mergeTicker(currentRows, event.price, bucket);
            if (nextRows !== currentRows) {
              indicatorCandlesRef.current[spec.value] = nextRows;
              updates[spec.value] = extractEntryIndicators(nextRows);
            }
          }
          if (Object.keys(updates).length > 0) {
            setEntryIndicators((prev) => ({ ...prev, ...updates }));
          }
        }
      },
    });
    return () => {
      active = false;
      controller.abort();
      unsubscribe();
    };
  }, [symbol, visible]);

  const blocked = strategyState === "ready" && !strategy ? "尚未启用止盈策略，请先在账户页启用" : "";

  return <div className="trade-panel">
    {blocked && <div className="trade-hint">{blocked}</div>}
    <div className="trade-type-row" role="group" aria-label="开仓方式">
      <button type="button" className={orderType === "market" ? "active" : ""} onClick={() => { setOrderType("market"); attemptKeyRef.current = null; }}>市价开仓</button>
      <button type="button" className={orderType === "limit" ? "active" : ""} onClick={() => { setOrderType("limit"); attemptKeyRef.current = null; }}>限价挂单</button>
    </div>
    <div className="trade-field trade-static">
      <span>当前价格</span>
      <strong>{price === undefined ? "—" : priceScaleFormatter(price)}</strong>
    </div>
    {orderType === "limit" && <label className="trade-field">
      <span>限价</span>
      <input value={limitInput} inputMode="decimal" placeholder="输入挂单价格" onChange={(event) => { setLimitInput(event.target.value.replace(/[^\d.]/g, "")); attemptKeyRef.current = null; }} />
    </label>}
    <label className="trade-field">
      <span>止损价</span>
      <span className="trade-input-wrap">
        <input value={stopInput} inputMode="decimal" placeholder="输入止损价" onChange={(event) => { setStopInput(event.target.value.replace(/[^\d.]/g, "")); attemptKeyRef.current = null; }} />
        <button type="button" className="trade-paste-icon" title="粘贴" aria-label="粘贴止损价" onClick={() => { const v = getCopiedPrice(); if (v !== null) { setStopInput(v); attemptKeyRef.current = null; } }}><ClipboardPaste size={13} aria-hidden="true" /></button>
      </span>
    </label>
    <div className="trade-strategy">
      <span>止盈策略</span>
      <button type="button" className="trade-strategy-link" onClick={() => setStrategyDialogOpen(true)}>
        <strong>{strategyState === "loading" ? "读取中…" : strategyState === "error" ? "读取失败" : strategy?.name ?? "未启用"}</strong>
        <ChevronRight size={13} aria-hidden="true" />
      </button>
      {strategyState === "error" && <button type="button" onClick={() => void load()}>重试</button>}
    </div>
    <div className="trade-field">
      <span>止损金额</span>
      <button type="button" className="trade-risk-box" onClick={() => setStopDialogOpen(true)} aria-label="设置止损金额">
        <span>{risk} U</span><ChevronRight size={13} aria-hidden="true" />
      </button>
    </div>
    <label className="trade-maker-row trade-fee-row"><span>止损含手续费</span><input type="checkbox" checked={includeFee} onChange={(event) => { setIncludeFee(event.target.checked); try { localStorage.setItem(INCLUDE_FEE_KEY, String(event.target.checked)); } catch { /* keep session value */ } }} /></label>
    <div className="trade-info">
      <div><span>预估仓位</span><strong>{valid ? `${fmt(notional)} U` : "—"}</strong></div>
      <div><span>预估手续费</span><strong>{valid ? `${fmt(fee)} U` : "—"}</strong></div>
      <div><span>止损回撤</span><strong>{valid ? `${fmt(ratio * 100)}%` : "—"}</strong></div>
    </div>
    <button
      type="button"
      className={`trade-checklist-row${isEntryChecklistComplete(checklist) ? " is-complete" : ""}`}
      onClick={() => openChecklistModal(false)}
      aria-label="开仓信息校验"
    >
      <span>开仓信息校验</span>
      <span className="trade-checklist-status">
        <span className={`trade-checklist-box${isEntryChecklistComplete(checklist) ? " is-checked" : ""}`} aria-hidden="true">
          {isEntryChecklistComplete(checklist) && <Check size={11} strokeWidth={3} />}
        </span>
      </span>
    </button>
    {submitError && <p className="trade-submit-error" role="alert">{submitError}</p>}
    <button
      type="button"
      className={`trade-submit ${isLong ? "is-long" : "is-short"}`}
      disabled={!valid || !strategy || submitting}
      onClick={() => {
        setSubmitError("");
        if (!findAnalysisRecord(loadAnalysisRecords(user?.id), symbol)) {
          setSubmitError("没有交易计划，无法开仓");
          return;
        }
        if (!isEntryChecklistComplete(checklist)) {
          openChecklistModal(true);
          return;
        }
        setConfirmOpen(true);
      }}
    >
      {submitting ? "提交中…" : stopInput.trim() === "" ? "输入止损价" : orderType === "market" ? (isLong ? "市价开多" : "市价开空") : (isLong ? "限价挂多" : "限价挂空")}
    </button>
    <div className="trade-settings-anchor">
      <button ref={settingsBtnRef} type="button" className="trade-settings-btn" onClick={() => setSettingsOpen((open) => !open)} aria-expanded={settingsOpen}><Settings2 size={13} /> 交易设置</button>
      {settingsOpen && (
        <div
          ref={settingsPopoverRef}
          className="pg-confirm trade-settings-popover"
          role="dialog"
          aria-modal="false"
          aria-label="交易设置"
          style={settingsPos ? { right: `${settingsPos.right}px`, bottom: `${settingsPos.bottom}px`, maxHeight: `${settingsPos.maxHeight}px` } : undefined}
        >
          <header><strong>交易设置</strong><button type="button" aria-label="关闭" onClick={() => setSettingsOpen(false)}><X size={15} /></button></header>
          <label className="trade-maker-row"><span>市价开仓用 Maker</span><input type="checkbox" checked={maker.market} onChange={(event) => setMakerPref("market", event.target.checked)} /></label>
          <label className="trade-maker-row"><span>限价开仓用 Maker</span><input type="checkbox" checked={maker.limit} onChange={(event) => setMakerPref("limit", event.target.checked)} /></label>
          <label className="trade-maker-row"><span>预挂止盈用 Maker</span><input type="checkbox" checked={maker.takeProfit} onChange={(event) => setMakerPref("takeProfit", event.target.checked)} /></label>
          <div className="trade-maker-row is-fixed"><span>止损</span><strong>触发后市价</strong></div>
          <footer><button type="button" onClick={() => setSettingsOpen(false)}>完成</button></footer>
        </div>
      )}
    </div>
    <StopLossDialog open={stopDialogOpen} onClose={() => setStopDialogOpen(false)} onSaved={() => void load()} />
    <StrategyDialog open={strategyDialogOpen} onClose={() => setStrategyDialogOpen(false)} />
    {checklistOpen && (() => {
      const activeInterval = checklistDraft.orderInterval ?? ENTRY_INDICATOR_INTERVALS[1].value;
      const activeSpec = ENTRY_INDICATOR_INTERVALS.find((item) => item.value === activeInterval) ?? ENTRY_INDICATOR_INTERVALS[1];
      const activeSnap = entryIndicators[activeSpec.value];
      const activeStochBias = stochRsiBias(activeSnap.stochRsi);
      const activeMacdBias = macdBias(activeSnap.macdCross, activeSnap.macdZone);
      const entryDirection: EntryDirection = baseValid ? (isLong ? "long" : "short") : null;
      const evaluation = evaluateEntryChecklist(checklistDraft, entryIndicators, entryDirection);
      const draftComplete = evaluation.complete;
      const biasClass = (bias: string) => bias === "建议做多" ? "is-long" : bias === "建议做空" ? "is-short" : "is-neutral";
      const directionLabel = entryDirection === "long" ? "做多" : entryDirection === "short" ? "做空" : "待定方向";
      return (
        <div className="pg-confirm-backdrop trade-checklist-backdrop">
          <div className="pg-confirm trade-checklist-dialog" role="dialog" aria-modal="false" aria-label="开仓信息校验">
            <header>
              <strong>开仓信息校验</strong>
              <button type="button" aria-label="关闭" onClick={closeChecklistModal}><X size={15} /></button>
            </header>
            <div className="trade-checklist-body">
              <div className="trade-checklist-order-tf">
                <span className="trade-checklist-title">开单周期（按所选周期筛选下方校验项）</span>
                <div className="trade-checklist-tf-group" role="group" aria-label="开单周期">
                  {ENTRY_INDICATOR_INTERVALS.map((spec) => (
                    <button
                      key={`order-tf-${spec.value}`}
                      type="button"
                      className={activeInterval === spec.value ? "active" : ""}
                      aria-pressed={activeInterval === spec.value}
                      onClick={() => selectOrderInterval(spec.value)}
                    >
                      {spec.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="trade-checklist-section">
                <span className="trade-checklist-title">
                  1. StochRSI（{activeSpec.label}，必选）
                </span>
                <div className="trade-checklist-rows">
                  <label key={`stoch-${activeSpec.value}`} className="trade-checklist-option trade-checklist-option-wide is-required-tf">
                    <span className="trade-checklist-metric">
                      <span className="trade-checklist-tf">{activeSpec.label}</span>
                      <strong>{formatStochRsi(activeSnap.stochRsi)}</strong>
                      <em className={`trade-checklist-bias ${biasClass(activeStochBias)}`}>{activeStochBias}</em>
                      <em className="trade-checklist-req">必选</em>
                    </span>
                    <input
                      type="checkbox"
                      checked={checklistDraft.stochIntervals.includes(activeSpec.value)}
                      onChange={() => toggleStochInterval(activeSpec.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="trade-checklist-section">
                <span className="trade-checklist-title">
                  2. MACD（{activeSpec.label}，必选）
                </span>
                <div className="trade-checklist-rows">
                  <label key={`macd-${activeSpec.value}`} className="trade-checklist-option trade-checklist-option-wide is-required-tf">
                    <span className="trade-checklist-metric">
                      <span className="trade-checklist-tf">{activeSpec.label}</span>
                      <span className="trade-checklist-zone">{activeSnap.macdZone ?? "—"}</span>
                      <strong>{activeSnap.macdCross ?? "—"}</strong>
                      <span className="trade-checklist-subval">{formatMacdValue(activeSnap.macd)}</span>
                      <em className={`trade-checklist-bias ${biasClass(activeMacdBias)}`}>{activeMacdBias}</em>
                      <em className="trade-checklist-req">必选</em>
                    </span>
                    <input
                      type="checkbox"
                      checked={checklistDraft.macdIntervals.includes(activeSpec.value)}
                      onChange={() => toggleMacdInterval(activeSpec.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="trade-checklist-section">
                <span className="trade-checklist-title">
                  3. 关键位置（{activeSpec.label}，至少选一项）
                </span>
                <div className="trade-checklist-grid">
                  {KEY_LEVEL_OPTIONS.map((item) => (
                    <label key={item.id} className="trade-checklist-option">
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={checklistDraft.keyLevels.includes(item.id)}
                        onChange={() => toggleKeyLevel(item.id)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="trade-checklist-section">
                <span className="trade-checklist-title">4. 反转 K 线（必选一项）</span>
                <div className="trade-checklist-grid trade-checklist-grid-2">
                  {REVERSAL_CANDLE_OPTIONS.map((item) => (
                    <label key={item.id} className="trade-checklist-option">
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={checklistDraft.reversalCandle === item.id}
                        onChange={() => setChecklistDraft((prev) => ({
                          ...prev,
                          reversalCandle: prev.reversalCandle === item.id ? null : item.id,
                        }))}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="trade-checklist-section">
                <span className="trade-checklist-title">5. 斐波那契（至少选一项）</span>
                <div className="trade-checklist-grid trade-checklist-grid-3">
                  {FIB_CHECKLIST_OPTIONS.map((ratioOption) => (
                    <label key={ratioOption} className="trade-checklist-option">
                      <span>{ratioOption}</span>
                      <input
                        type="checkbox"
                        checked={checklistDraft.fibLevels.includes(ratioOption)}
                        onChange={() => toggleFibLevel(ratioOption)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className={`trade-checklist-score-card is-${evaluation.level}`} aria-live="polite">
                <div className="trade-checklist-score-head">
                  <div className="trade-checklist-score-main">
                    <span className="trade-checklist-score-num">{evaluation.score}</span>
                    <span className="trade-checklist-score-total">/ {evaluation.maxScore}</span>
                    <span className={`trade-checklist-grade is-${evaluation.level}`}>
                      {evaluation.complete ? `${evaluation.grade} 级 · ${evaluation.verdict}` : evaluation.verdict}
                    </span>
                  </div>
                  <span className={`trade-checklist-dir${entryDirection === "long" ? " is-long" : entryDirection === "short" ? " is-short" : ""}`}>
                    {directionLabel}
                  </span>
                </div>
                <div className="trade-checklist-score-breakdown">
                  <span>Stoch {evaluation.breakdown.stoch.score}/{evaluation.breakdown.stoch.max}</span>
                  <span>MACD {evaluation.breakdown.macd.score}/{evaluation.breakdown.macd.max}</span>
                  <span>关键位 {evaluation.breakdown.keyLevel.score}/{evaluation.breakdown.keyLevel.max}</span>
                  <span>反转K {evaluation.breakdown.reversal.score}/{evaluation.breakdown.reversal.max}</span>
                  <span>斐波 {evaluation.breakdown.fib.score}/{evaluation.breakdown.fib.max}</span>
                </div>
                <p className="trade-checklist-advice">{evaluation.advice}</p>
                {evaluation.warnings.length > 0 && (
                  <ul className="trade-checklist-warnings">
                    {evaluation.warnings.map((warn) => <li key={warn}>{warn}</li>)}
                  </ul>
                )}
              </div>
            </div>
            <footer>
              <button type="button" onClick={closeChecklistModal}>取消</button>
              <button
                type="button"
                className="is-long"
                disabled={!draftComplete}
                onClick={confirmChecklistModal}
              >
                确定
              </button>
            </footer>
          </div>
        </div>
      );
    })()}
    {confirmOpen && <div className="pg-confirm-backdrop">
      <div className="pg-confirm" role="dialog" aria-modal="true">
        <header><strong>确认{orderType === "market" ? "开仓" : "挂单"}</strong><button type="button" aria-label="关闭" onClick={() => setConfirmOpen(false)}><X size={15} /></button></header>
        <p>{symbol.replace(/USDT$/, "")}/USDT {isLong ? "开多" : "开空"}{orderType === "limit" && limitInput.trim() !== "" ? `，限价 ${priceScaleFormatter(Number(limitInput))}` : ""}，预估仓位 {fmt(notional)} U，手续费约 {fmt(fee)} U（止损{includeFee ? "含" : "不含"}手续费）；止损价 {stopInput.trim() !== "" ? priceScaleFormatter(Number(stopInput)) : stopInput}，止损金额 {risk} U（回撤 {fmt(ratio * 100)}%），止盈策略「{strategy?.name}」。实际成交与数量以交易所为准，确认继续？</p>
        <footer>
          <button type="button" onClick={() => setConfirmOpen(false)}>取消</button>
          <button type="button" className={isLong ? "is-long" : "is-danger"} disabled={submitting} onClick={() => void submitOpen()}>{submitting ? "提交中…" : "确认"}</button>
        </footer>
      </div>
    </div>}
    {makerPending && (() => {
      const filled = num(makerPending.filledSize);
      const total = num(makerPending.totalSize);
      const done = makerPending.status === "filled";
      const ratio = total > 0 ? Math.min(1, filled / total) : done ? 1 : 0;
      const qtyText = total > 0 ? `${fmtQty(filled)}/${fmtQty(total)}` : fmtQty(filled);
      const closeMaker = () => { setMakerPending(null); setMakerNotice(""); };
      return <div className="pg-confirm-backdrop">
        <div className={`pg-confirm maker-pending${done ? " is-filled" : ""}`} role="dialog" aria-modal="true" aria-label={done ? "开仓成功" : "Maker 委托等待成交"}>
          <header><strong>{done ? "开仓成功" : "Maker 委托"}</strong><button type="button" aria-label="关闭" onClick={closeMaker}><X size={15} /></button></header>
          <p className="maker-pending-sub">{symbol.replace(/USDT$/, "")}/USDT {isLong ? "多单" : "空单"} <em className="maker-only-badge">只做 Maker</em></p>
          <div className="maker-pending-prices">
            <div className="maker-price-line"><span>市价</span><strong>{makerPending.marketPrice ? priceScaleFormatter(Number(makerPending.marketPrice)) : "—"}</strong></div>
            <div className="maker-price-line"><span>开仓价</span><strong>{makerPending.makerPrice ? priceScaleFormatter(Number(makerPending.makerPrice)) : "—"}</strong></div>
          </div>
          {done
            ? <p className="maker-done">持仓已确认，实际成交价格和数量以交易所为准。</p>
            : <p className="maker-waiting">等待成交中，系统会持续监控委托状态</p>}
          <div className="maker-fill-progress" aria-label={`成交数量 ${qtyText}`}>
            <div className="maker-fill-head"><span>成交数量</span><strong>{qtyText}</strong></div>
            <div className="maker-fill-track"><i style={{ width: `${ratio * 100}%` }} /></div>
          </div>
          {makerNotice && <p className="maker-notice">{makerNotice}</p>}
          {done
            ? <footer className="maker-fill-footer"><button type="button" className="is-long" onClick={viewMakerPosition}>查看持仓</button></footer>
            : <footer>
              <button type="button" disabled={makerBusy !== null} onClick={() => void runMakerAction("cancel")}>{makerBusy === "cancel" ? "处理中…" : "取消"}</button>
              <button type="button" className="is-long" disabled={makerBusy !== null} onClick={() => void runMakerAction("chase")}>{makerBusy === "chase" ? "处理中…" : "追单"}</button>
            </footer>}
        </div>
      </div>;
    })()}
    {openSuccess && <div className="pg-confirm-backdrop open-success-backdrop">
      <div className="pg-confirm open-success" role="dialog" aria-modal="true" aria-labelledby="open-success-title">
        <header><strong id="open-success-title">开仓成功</strong><button type="button" aria-label="关闭" onClick={() => setOpenSuccess(null)}><X size={15} /></button></header>
        <p>{openSuccess.symbol.replace(/USDT$/, "")}/USDT 持仓已确认，实际成交价格和数量以交易所为准。</p>
        <footer>
          <button type="button" className="is-long" onClick={viewOpenedPosition}>查看持仓</button>
        </footer>
      </div>
    </div>}
  </div>;
}
