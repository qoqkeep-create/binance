import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineSeries,
  createChart,
  type CandlestickData,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type LineData,
  type Time as ChartTime,
} from "lightweight-charts";
import { AlertTriangle, Crosshair, KeyRound, RefreshCw, ShieldCheck, X } from "lucide-react";
import {
  bitgetCfdApi,
  type GoldActionLog,
  type GoldBinding,
  type GoldCandle,
  type GoldExposure,
  type GoldFund,
  type GoldHistoryOrder,
  type GoldInterval,
  type GoldOrder,
  type GoldPosition,
  type GoldTicker,
} from "./lib/bitgetCfdApi";
import "./bitget-gold.css";

interface Props {
  theme: "dark" | "light";
}

const INTERVALS: GoldInterval[] = ["1m", "5m", "15m", "30m", "1h", "4h", "1d"];
const INTERVAL_SEC: Record<GoldInterval, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "30m": 1800,
  "1h": 3600,
  "4h": 14400,
  "1d": 86400,
};
const ACCOUNT_MODE_LABEL: Record<string, string> = {
  ecn: "ECN 模式",
  zero_fee: "零手续费模式",
  pro: "Pro 模式",
};

function computeEma(bars: GoldCandle[], period: number): LineData<ChartTime>[] {
  if (bars.length < period) return [];
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i += 1) sum += bars[i].close;
  let ema = sum / period;
  const out: LineData<ChartTime>[] = [{ time: Math.floor(bars[period - 1].openTime / 1000) as ChartTime, value: Number(ema.toFixed(2)) }];
  for (let i = period; i < bars.length; i += 1) {
    ema = bars[i].close * k + ema * (1 - k);
    out.push({ time: Math.floor(bars[i].openTime / 1000) as ChartTime, value: Number(ema.toFixed(2)) });
  }
  return out;
}

function fmtNum(val: string | number | null | undefined, digits = 2): string {
  if (val === null || val === undefined || val === "") return "—";
  const num = Number(val);
  if (!Number.isFinite(num)) return "—";
  return num.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function fmtSigned(val: string | number | null | undefined, digits = 2): string {
  if (val === null || val === undefined || val === "") return "—";
  const num = Number(val);
  if (!Number.isFinite(num)) return "—";
  return `${num >= 0 ? "+" : ""}${num.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export default function BitgetGoldWorkspace({ theme }: Props) {
  const [interval, setIntervalState] = useState<GoldInterval>("15m");
  const [quoteSide, setQuoteSide] = useState<"buy" | "sell">("buy");
  const [showEma, setShowEma] = useState(true);

  const [ticker, setTicker] = useState<GoldTicker | null>(null);
  const [binding, setBinding] = useState<GoldBinding | null>(null);
  const [fund, setFund] = useState<GoldFund | null>(null);
  const [positions, setPositions] = useState<GoldPosition[]>([]);
  const [orders, setOrders] = useState<GoldOrder[]>([]);
  const [exposure, setExposure] = useState<GoldExposure>({ longLots: "0.00", shortLots: "0.00", netLots: "0.00", totalPnl: "0.00" });
  const [candles, setCandles] = useState<GoldCandle[]>([]);
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [totalCached, setTotalCached] = useState(0);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [chartVersion, setChartVersion] = useState(0);
  const [historyOrders, setHistoryOrders] = useState<GoldHistoryOrder[]>([]);
  const [actionLogs, setActionLogs] = useState<GoldActionLog[]>([]);

  const [bottomTab, setBottomTab] = useState<"positions" | "orders" | "history">("positions");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success" | "info"; text: string } | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Order ticket state
  const [orderType, setOrderType] = useState<"market" | "limit">("market");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [sizingMode, setSizingMode] = useState<"risk" | "manual">("risk");
  const [limitPrice, setLimitPrice] = useState("");
  const [riskAmountUsd, setRiskAmountUsd] = useState("50");
  const [manualQty, setManualQty] = useState("0.01");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pickTarget, setPickTarget] = useState<null | "sl" | "tp" | "limit">(null);

  // Modals: Bind API, Modify Position SL/TP, Modify Pending Order, Partial Close, Break-Even with offset
  const [bindModalOpen, setBindModalOpen] = useState(false);
  const [bindForm, setBindForm] = useState({ apiKey: "", secretKey: "", passphrase: "", alias: "Bitget 黄金 TradFi" });
  const [bindBusy, setBindBusy] = useState(false);

  const [modifyPosTarget, setModifyPosTarget] = useState<GoldPosition | null>(null);
  const [modifyPosForm, setModifyPosForm] = useState({ stopLoss: "", takeProfit: "" });
  const [modifyOrderTarget, setModifyOrderTarget] = useState<GoldOrder | null>(null);
  const [modifyOrderForm, setModifyOrderForm] = useState({ price: "", stopLoss: "", takeProfit: "" });
  const [modifyBusy, setModifyBusy] = useState(false);

  const [closeTarget, setCloseTarget] = useState<GoldPosition | null>(null);
  const [closeQty, setCloseQty] = useState("");
  const [closeBusy, setCloseBusy] = useState(false);

  const [beTarget, setBeTarget] = useState<GoldPosition | null>(null);
  const [beOffset, setBeOffset] = useState("0.30");
  const [beBusy, setBeBusy] = useState(false);

  // Chart refs & abort controllers
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const ema20Ref = useRef<ISeriesApi<"Line"> | null>(null);
  const ema55Ref = useRef<ISeriesApi<"Line"> | null>(null);
  const ema144Ref = useRef<ISeriesApi<"Line"> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const lastCandleRef = useRef<GoldCandle | null>(null);
  const candlesRef = useRef<GoldCandle[]>([]);
  candlesRef.current = candles;
  const hasMoreRef = useRef(hasMoreHistory);
  hasMoreRef.current = hasMoreHistory;
  const loadingOlderRef = useRef(false);
  const fittedKeyRef = useRef<string>("");
  const pickTargetRef = useRef(pickTarget);
  pickTargetRef.current = pickTarget;
  const klineAbortRef = useRef<AbortController | null>(null);
  const summaryAbortRef = useRef<AbortController | null>(null);

  const activeSymbol = binding?.symbol || ticker?.symbol || "XAUUSD";
  const contractSize = Number(binding?.instrument?.contractSize || 100);
  const qtyStep = Number(binding?.instrument?.qtyStep || 0.01);
  const minQty = Number(binding?.instrument?.minQty || 0.01);
  const pricePrecision = binding?.instrument?.pricePrecision ?? 2;
  const effectiveLeverage = Number(binding?.instrument?.leverage || fund?.leverage || 0);
  const commissionRate = Number(binding?.instrument?.commissionRate || 0);
  const commissionType = binding?.instrument?.commissionType || "0";

  const refreshSummary = useCallback(async (silent = false, fresh = false) => {
    summaryAbortRef.current?.abort();
    const ctrl = new AbortController();
    summaryAbortRef.current = ctrl;
    try {
      const data = await bitgetCfdApi.summary(fresh, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setBinding(data.binding);
      setTicker(data.ticker);
      setFund(data.fund);
      setPositions(data.positions);
      setOrders(data.orders);
      if (data.exposure) setExposure(data.exposure);
      if (data.binding.bound && !silent) {
        setRiskAmountUsd((prev) => (prev === "50" ? data.binding.stopLossAmount : prev));
      }
    } catch (err) {
      if (ctrl.signal.aborted) return;
      if (!silent) {
        setFeedback({ kind: "error", text: err instanceof Error ? err.message : "加载 Bitget 黄金账户失败" });
      }
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, []);

  const refreshKlines = useCallback(
    async (silent = false) => {
      klineAbortRef.current?.abort();
      const ctrl = new AbortController();
      klineAbortRef.current = ctrl;
      try {
        const res = await bitgetCfdApi.klines(interval, quoteSide, 500, activeSymbol, ctrl.signal);
        if (ctrl.signal.aborted) return;
        setHasMoreHistory(res.hasMoreHistory ?? res.items.length >= 100);
        if (typeof res.totalCached === "number") setTotalCached(res.totalCached);
        setCandles((prev) => {
          // On periodic silent refreshes, merge new tail bars without dropping older left-scrolled bars!
          if (silent && prev.length > res.items.length && res.items.length > 0) {
            const merged = new Map<number, GoldCandle>();
            for (const bar of prev) merged.set(bar.openTime, bar);
            for (const bar of res.items) merged.set(bar.openTime, bar);
            const next = Array.from(merged.values()).sort((a, b) => a.openTime - b.openTime);
            lastCandleRef.current = next[next.length - 1] ?? null;
            return next;
          }
          lastCandleRef.current = res.items.length ? res.items[res.items.length - 1] : null;
          return res.items;
        });
      } catch (err) {
        if (ctrl.signal.aborted) return;
        if (!silent) {
          setFeedback({ kind: "error", text: err instanceof Error ? err.message : "加载黄金 K 线失败" });
        }
      }
    },
    [interval, quoteSide, activeSymbol],
  );

  const loadOlderKlines = useCallback(async () => {
    if (loadingOlderRef.current || !hasMoreRef.current) return;
    const current = candlesRef.current;
    if (!current.length) return;
    const oldest = current[0].openTime;
    loadingOlderRef.current = true;
    setLoadingOlder(true);
    try {
      const res = await bitgetCfdApi.klines(interval, quoteSide, 500, activeSymbol, undefined, oldest);
      if (typeof res.totalCached === "number") setTotalCached(res.totalCached);
      if (!res.items.length) {
        setHasMoreHistory(false);
        return;
      }
      setHasMoreHistory(Boolean(res.hasMoreHistory));
      setCandles((prev) => {
        const merged = new Map<number, GoldCandle>();
        for (const bar of res.items) merged.set(bar.openTime, bar);
        for (const bar of prev) merged.set(bar.openTime, bar);
        return Array.from(merged.values()).sort((a, b) => a.openTime - b.openTime);
      });
    } catch {
      /* ignore transient left-scroll error */
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  }, [interval, quoteSide, activeSymbol]);

  const loadOlderRef = useRef(loadOlderKlines);
  loadOlderRef.current = loadOlderKlines;

  const refreshHistory = useCallback(async () => {
    try {
      const res = await bitgetCfdApi.history(30);
      setHistoryOrders(res.orders);
      setActionLogs(res.logs);
    } catch {
      /* ignore transient history error */
    }
  }, []);

  useEffect(() => {
    void refreshSummary(false, true);
    return () => summaryAbortRef.current?.abort();
  }, [refreshSummary]);

  useEffect(() => {
    void refreshKlines(false);
    return () => klineAbortRef.current?.abort();
  }, [refreshKlines]);

  useEffect(() => {
    if (bottomTab === "history") void refreshHistory();
  }, [bottomTab, refreshHistory]);

  // Visibility-aware polling (pauses when browser tab is hidden, refreshes immediately on focus)
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      bitgetCfdApi
        .ticker(activeSymbol)
        .then((t) => {
          setTicker(t);
          // Smooth real-time tick on the rightmost candle without waiting for full kline fetch
          const livePrice = quoteSide === "sell" ? t.ask : t.bid;
          const last = lastCandleRef.current;
          const series = candleSeriesRef.current;
          if (livePrice && last && series && !t.marketClosed) {
            const widthSec = INTERVAL_SEC[interval];
            const quoteSec = Math.floor((t.quoteTime || Date.now()) / 1000);
            const bucketSec = Math.floor(quoteSec / widthSec) * widthSec;
            const lastSec = Math.floor(last.openTime / 1000);
            if (bucketSec === lastSec) {
              const updated: GoldCandle = {
                ...last,
                high: Math.max(last.high, livePrice),
                low: Math.min(last.low, livePrice),
                close: livePrice,
              };
              lastCandleRef.current = updated;
              series.update({
                time: lastSec as ChartTime,
                open: updated.open,
                high: updated.high,
                low: updated.low,
                close: updated.close,
              });
            }
          }
        })
        .catch(() => undefined);
    };

    const tickTimer = window.setInterval(tick, 2500);
    const klineTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshKlines(true);
    }, interval === "1m" ? 5000 : 12000);
    const acctTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshSummary(true, false);
    }, 6000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
        void refreshSummary(true, true);
        void refreshKlines(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(tickTimer);
      window.clearInterval(klineTimer);
      window.clearInterval(acctTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeSymbol, interval, quoteSide, refreshKlines, refreshSummary]);

  // Initialize lightweight-charts v5 with autoSize: true so layout never collapses to 0px
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    const isDark = theme === "dark";
    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? "#0d1016" : "#ffffff" },
        textColor: isDark ? "#9aa4b2" : "#4b5563",
      },
      grid: {
        vertLines: { color: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" },
        horzLines: { color: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)" },
      timeScale: {
        borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)",
        timeVisible: true,
        secondsVisible: false,
      },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#0ecb81",
      downColor: "#f6465d",
      borderUpColor: "#0ecb81",
      borderDownColor: "#f6465d",
      wickUpColor: "#0ecb81",
      wickDownColor: "#f6465d",
      priceFormat: { type: "price", precision: pricePrecision, minMove: Number((10 ** -pricePrecision).toFixed(pricePrecision)) },
    });

    const ema20 = chart.addSeries(LineSeries, { color: "#f0b90b", lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
    const ema55 = chart.addSeries(LineSeries, { color: "#38bdf8", lineWidth: 1, priceLineVisible: false, lastValueVisible: false });
    const ema144 = chart.addSeries(LineSeries, { color: "#a855f7", lineWidth: 1, priceLineVisible: false, lastValueVisible: false });

    chart.subscribeClick((param) => {
      const target = pickTargetRef.current;
      if (!target || !param.point) return;
      const clickedPrice = series.coordinateToPrice(param.point.y);
      if (clickedPrice === null || !Number.isFinite(clickedPrice)) return;
      const formatted = clickedPrice.toFixed(pricePrecision);
      if (target === "sl") setStopLoss(formatted);
      else if (target === "tp") setTakeProfit(formatted);
      else if (target === "limit") setLimitPrice(formatted);
      setPickTarget(null);
    });

    chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (range && range.from < 25) {
        void loadOlderRef.current();
      }
    });

    chartRef.current = chart;
    candleSeriesRef.current = series;
    ema20Ref.current = ema20;
    ema55Ref.current = ema55;
    ema144Ref.current = ema144;
    fittedKeyRef.current = "";
    setChartVersion((v) => v + 1);

    return () => {
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      priceLinesRef.current = [];
    };
  }, [theme, pricePrecision]);

  // Feed candles & EMA into chart (always re-runs when chartVersion bumps after recreation!)
  useEffect(() => {
    const series = candleSeriesRef.current;
    const chart = chartRef.current;
    if (!series || !chart || candles.length === 0) return;
    const data: CandlestickData<ChartTime>[] = candles.map((bar) => ({
      time: Math.floor(bar.openTime / 1000) as ChartTime,
      open: bar.open,
      high: bar.high,
      low: bar.low,
      close: bar.close,
    }));
    series.setData(data);
    ema20Ref.current?.setData(showEma ? computeEma(candles, 20) : []);
    ema55Ref.current?.setData(showEma ? computeEma(candles, 55) : []);
    ema144Ref.current?.setData(showEma ? computeEma(candles, 144) : []);

    const seriesKey = `${activeSymbol}:${interval}:${quoteSide}:${chartVersion}`;
    if (fittedKeyRef.current !== seriesKey) {
      fittedKeyRef.current = seriesKey;
      const visibleCount = Math.min(data.length, 140);
      chart.timeScale().setVisibleLogicalRange({
        from: Math.max(0, data.length - visibleCount),
        to: data.length + 5,
      });
    }
  }, [candles, showEma, chartVersion, activeSymbol, interval, quoteSide]);

  // Sync open positions, pending limit orders, and draft SL/TP lines onto chart
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series) return;
    for (const line of priceLinesRef.current) {
      try {
        series.removePriceLine(line);
      } catch {
        /* ignore */
      }
    }
    const created: IPriceLine[] = [];

    for (const pos of positions) {
      const openP = Number(pos.openPrice);
      if (Number.isFinite(openP) && openP > 0) {
        created.push(
          series.createPriceLine({
            price: openP,
            color: pos.side === "buy" ? "#0ecb81" : "#f6465d",
            lineWidth: 2,
            lineStyle: 0,
            axisLabelVisible: true,
            title: `持仓${pos.side === "buy" ? "多" : "空"} ${pos.qty}手`,
          }),
        );
      }
      const slP = Number(pos.stopLoss);
      if (Number.isFinite(slP) && slP > 0) {
        created.push(
          series.createPriceLine({
            price: slP,
            color: "#f6465d",
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: pos.slPnlUsd ? `止损 (${fmtSigned(pos.slPnlUsd)}$)` : "持仓止损",
          }),
        );
      }
      const tpP = Number(pos.takeProfit);
      if (Number.isFinite(tpP) && tpP > 0) {
        created.push(
          series.createPriceLine({
            price: tpP,
            color: "#0ecb81",
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: pos.tpPnlUsd ? `止盈 (${fmtSigned(pos.tpPnlUsd)}$)` : "持仓止盈",
          }),
        );
      }
    }

    for (const ord of orders) {
      const limP = Number(ord.price);
      if (Number.isFinite(limP) && limP > 0) {
        created.push(
          series.createPriceLine({
            price: limP,
            color: "#f0b90b",
            lineWidth: 1,
            lineStyle: 1,
            axisLabelVisible: true,
            title: `挂单${ord.side === "buy" ? "多" : "空"} ${ord.qty}手`,
          }),
        );
      }
      const ordSl = Number(ord.stopLoss);
      if (Number.isFinite(ordSl) && ordSl > 0) {
        created.push(
          series.createPriceLine({
            price: ordSl,
            color: "#f97316",
            lineWidth: 1,
            lineStyle: 3,
            axisLabelVisible: true,
            title: "挂单止损",
          }),
        );
      }
      const ordTp = Number(ord.takeProfit);
      if (Number.isFinite(ordTp) && ordTp > 0) {
        created.push(
          series.createPriceLine({
            price: ordTp,
            color: "#22d3ee",
            lineWidth: 1,
            lineStyle: 3,
            axisLabelVisible: true,
            title: "挂单止盈",
          }),
        );
      }
    }

    const draftLimit = orderType === "limit" ? Number(limitPrice) : NaN;
    if (Number.isFinite(draftLimit) && draftLimit > 0) {
      created.push(
        series.createPriceLine({
          price: draftLimit,
          color: "#eab308",
          lineWidth: 1,
          lineStyle: 3,
          axisLabelVisible: true,
          title: "预设限价",
        }),
      );
    }
    const draftSl = Number(stopLoss);
    if (Number.isFinite(draftSl) && draftSl > 0) {
      created.push(
        series.createPriceLine({
          price: draftSl,
          color: "#fb7185",
          lineWidth: 1,
          lineStyle: 3,
          axisLabelVisible: true,
          title: "预设止损",
        }),
      );
    }
    const draftTp = Number(takeProfit);
    if (Number.isFinite(draftTp) && draftTp > 0) {
      created.push(
        series.createPriceLine({
          price: draftTp,
          color: "#34d399",
          lineWidth: 1,
          lineStyle: 3,
          axisLabelVisible: true,
          title: "预设止盈",
        }),
      );
    }
    priceLinesRef.current = created;
  }, [positions, orders, orderType, limitPrice, stopLoss, takeProfit, chartVersion]);

  // Client-side instant sizing & margin preview
  const refEntryPrice = useMemo(() => {
    if (orderType === "limit") {
      const p = Number(limitPrice);
      return Number.isFinite(p) && p > 0 ? p : null;
    }
    return side === "buy" ? ticker?.ask ?? null : ticker?.bid ?? null;
  }, [orderType, limitPrice, side, ticker]);

  const localPreview = useMemo(() => {
    if (!refEntryPrice) return { error: "等待实时报价或填写限价" };
    const sl = Number(stopLoss);
    const tp = Number(takeProfit);
    const hasSl = stopLoss.trim() !== "" && Number.isFinite(sl) && sl > 0;
    const hasTp = takeProfit.trim() !== "" && Number.isFinite(tp) && tp > 0;
    if (hasSl) {
      if (side === "buy" && sl >= refEntryPrice) return { error: "做多止损价必须低于入场价" };
      if (side === "sell" && sl <= refEntryPrice) return { error: "做空止损价必须高于入场价" };
    }
    if (hasTp) {
      if (side === "buy" && tp <= refEntryPrice) return { error: "做多止盈价必须高于入场价" };
      if (side === "sell" && tp >= refEntryPrice) return { error: "做空止盈价必须低于入场价" };
    }
    const stopDist = hasSl ? Math.abs(refEntryPrice - sl) : null;
    let qty = 0;
    if (sizingMode === "manual") {
      qty = Math.floor(Number(manualQty) / qtyStep) * qtyStep;
    } else {
      const risk = Number(riskAmountUsd);
      if (!hasSl || !stopDist) return { error: "请先填写止损价（或点图取价）" };
      if (!Number.isFinite(risk) || risk <= 0) return { error: "请填写单笔风险金额" };
      qty = Math.floor(risk / (stopDist * contractSize) / qtyStep) * qtyStep;
    }
    qty = Number(qty.toFixed(4));
    if (!Number.isFinite(qty) || qty < minQty) {
      return { error: `计算手数 ${qty || 0} 小于最小手数 ${minQty}` };
    }
    const oz = qty * contractSize;
    const notional = oz * refEntryPrice;
    const estMargin = effectiveLeverage > 0 ? notional / effectiveLeverage : null;
    const availMargin = fund ? Number(fund.available) : null;
    const marginSufficient = estMargin === null || availMargin === null || !Number.isFinite(availMargin) || availMargin >= estMargin;
    const estFee = commissionRate > 0 ? (commissionType === "1" ? notional * commissionRate : qty * commissionRate) : null;
    const actualRisk = stopDist ? stopDist * oz : null;
    const expectedProfit = hasTp ? Math.abs(tp - refEntryPrice) * oz : null;
    const rr = hasTp && stopDist ? Math.abs(tp - refEntryPrice) / stopDist : null;
    return {
      qty,
      oz,
      notional,
      estMargin,
      marginSufficient,
      estFee,
      stopDist,
      actualRisk,
      expectedProfit,
      rr,
      error: null as string | null,
    };
  }, [
    refEntryPrice,
    stopLoss,
    takeProfit,
    side,
    sizingMode,
    manualQty,
    riskAmountUsd,
    contractSize,
    qtyStep,
    minQty,
    effectiveLeverage,
    fund,
    commissionRate,
    commissionType,
  ]);

  // Live position PnL recomputed against latest Bid/Ask tick
  const livePositions = useMemo(() => {
    return positions.map((pos) => {
      const mark = pos.side === "buy" ? ticker?.bid : ticker?.ask;
      const openP = Number(pos.openPrice);
      const qtyNum = Number(pos.qty);
      const oz = qtyNum * contractSize;
      const livePnl =
        mark && Number.isFinite(openP) && openP > 0 && oz > 0
          ? (pos.side === "buy" ? mark - openP : openP - mark) * oz
          : Number(pos.livePnlUsd || pos.unrealizedPnl || 0);
      return { ...pos, displayMark: mark ?? (Number(pos.currentPrice) || null), displayPnl: livePnl };
    });
  }, [positions, ticker, contractSize]);

  const marginLevelNum = fund?.marginLevel ? Number(fund.marginLevel) : null;
  const marginCallNum = fund?.marginCall ? Number(fund.marginCall) : 100;
  const marginStopOutNum = fund?.marginStopOut ? Number(fund.marginStopOut) : 50;
  const marginTone =
    marginLevelNum !== null && Number.isFinite(marginLevelNum) && marginLevelNum > 0
      ? marginLevelNum <= marginStopOutNum * 1.4
        ? "is-down"
        : marginLevelNum <= marginCallNum * 1.5
          ? "is-warn"
          : "is-up"
      : "";

  function applyQuickRR(ratio: number) {
    const sl = Number(stopLoss);
    if (!refEntryPrice || !Number.isFinite(sl) || sl <= 0) {
      setFeedback({ kind: "info", text: "请先输入有效止损价，再按盈亏比自动推算止盈价" });
      return;
    }
    const dist = Math.abs(refEntryPrice - sl);
    if (dist <= 0) return;
    const tpVal = side === "buy" ? refEntryPrice + dist * ratio : refEntryPrice - dist * ratio;
    setTakeProfit(tpVal.toFixed(pricePrecision));
  }

  async function handleOpenOrder() {
    if (!binding?.bound) {
      setBindModalOpen(true);
      return;
    }
    if (localPreview.error) {
      setFeedback({ kind: "error", text: localPreview.error });
      return;
    }
    if (localPreview.marginSufficient === false) {
      setFeedback({ kind: "error", text: `可用保证金不足（预计需 $${fmtNum(localPreview.estMargin)}）` });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await bitgetCfdApi.open({
        side,
        orderType,
        ...(orderType === "limit" ? { price: limitPrice } : {}),
        ...(stopLoss.trim() ? { stopLoss: stopLoss.trim() } : {}),
        ...(takeProfit.trim() ? { takeProfit: takeProfit.trim() } : {}),
        ...(sizingMode === "manual" ? { qty: manualQty } : { riskAmountUsd }),
      });
      setFeedback({
        kind: "success",
        text: `${orderType === "market" ? "市价" : "限价"}${side === "buy" ? "做多" : "做空"} ${res.preview.symbol} ${res.preview.qty} 手已提交（预计风险 $${res.preview.actualRiskUsd ?? "—"}）`,
      });
      await refreshSummary(true, true);
      if (bottomTab === "history") void refreshHistory();
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "下单失败" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveRisk() {
    if (!binding?.bound) return;
    try {
      const updated = await bitgetCfdApi.saveStopLoss(riskAmountUsd);
      setBinding(updated);
      setFeedback({ kind: "success", text: `默认单笔风险已保存为 $${updated.stopLossAmount}` });
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "保存风险金额失败" });
    }
  }

  async function handleRefreshInstrument() {
    if (!binding?.bound) return;
    setActionBusyId("refresh-inst");
    try {
      const updated = await bitgetCfdApi.refreshBinding();
      setBinding(updated);
      setFeedback({ kind: "success", text: `已同步最新合约规格：${updated.symbol}（1手=${updated.instrument.contractSize}oz，杠杆 ${updated.instrument.leverage || "—"}x）` });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "同步合约规格失败" });
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleBindSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBindBusy(true);
    setFeedback(null);
    try {
      const res = await bitgetCfdApi.bind(bindForm);
      setBinding(res.binding);
      setFund(res.fund);
      setRiskAmountUsd(res.binding.stopLossAmount);
      setBindForm({ apiKey: "", secretKey: "", passphrase: "", alias: res.binding.alias });
      setBindModalOpen(false);
      setFeedback({
        kind: "success",
        text: `Bitget TradFi 绑定成功，已自动识别品种 ${res.binding.symbol}（${ACCOUNT_MODE_LABEL[res.binding.accountMode] ?? res.binding.accountMode}）`,
      });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "绑定失败" });
    } finally {
      setBindBusy(false);
    }
  }

  async function handleUnbind() {
    if (!window.confirm("确定要解除 Bitget TradFi API 绑定吗？")) return;
    setBindBusy(true);
    try {
      await bitgetCfdApi.unbind();
      setBindModalOpen(false);
      setFeedback({ kind: "info", text: "已解除 Bitget TradFi API 绑定" });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "解绑失败" });
    } finally {
      setBindBusy(false);
    }
  }

  async function handleBreakEvenSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!beTarget) return;
    setBeBusy(true);
    try {
      const res = await bitgetCfdApi.breakEven(beTarget.positionId, beOffset.trim() || "0");
      setBeTarget(null);
      setFeedback({ kind: "success", text: `已将 ${beTarget.symbol} 止损推至保本价 ${res.stopLoss}` });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "推保本失败" });
    } finally {
      setBeBusy(false);
    }
  }

  async function handleCloseSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!closeTarget) return;
    setCloseBusy(true);
    try {
      const res = await bitgetCfdApi.closePosition(closeTarget.positionId, closeQty.trim() || undefined);
      setCloseTarget(null);
      setFeedback({ kind: "success", text: `已提交平仓 ${closeTarget.symbol} ${res.qty} 手` });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "平仓失败" });
    } finally {
      setCloseBusy(false);
    }
  }

  async function handleCloseAll() {
    if (!positions.length) return;
    if (!window.confirm(`确认一键市价全平当前全部 ${positions.length} 笔 ${activeSymbol} 持仓？`)) return;
    setActionBusyId("close-all");
    try {
      await bitgetCfdApi.closeAll();
      setFeedback({ kind: "success", text: `已提交 ${activeSymbol} 一键全平` });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "一键全平失败" });
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleModifyPosSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!modifyPosTarget) return;
    setModifyBusy(true);
    try {
      await bitgetCfdApi.modify({
        orderId: modifyPosTarget.orderId || modifyPosTarget.positionId,
        positionId: modifyPosTarget.positionId,
        ...(modifyPosForm.stopLoss.trim() ? { stopLoss: modifyPosForm.stopLoss.trim() } : {}),
        ...(modifyPosForm.takeProfit.trim() ? { takeProfit: modifyPosForm.takeProfit.trim() } : {}),
      });
      setModifyPosTarget(null);
      setFeedback({ kind: "success", text: "持仓止盈止损已更新" });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "修改持仓止盈止损失败" });
    } finally {
      setModifyBusy(false);
    }
  }

  async function handleModifyOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!modifyOrderTarget) return;
    setModifyBusy(true);
    try {
      await bitgetCfdApi.modify({
        orderId: modifyOrderTarget.orderId,
        price: modifyOrderForm.price.trim() || modifyOrderTarget.price,
        ...(modifyOrderForm.stopLoss.trim() ? { stopLoss: modifyOrderForm.stopLoss.trim() } : {}),
        ...(modifyOrderForm.takeProfit.trim() ? { takeProfit: modifyOrderForm.takeProfit.trim() } : {}),
      });
      setModifyOrderTarget(null);
      setFeedback({ kind: "success", text: `挂单 ${modifyOrderTarget.orderId} 已修改` });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "修改挂单失败" });
    } finally {
      setModifyBusy(false);
    }
  }

  async function handleCancelOrder(orderId: string) {
    setActionBusyId(`cancel-${orderId}`);
    try {
      await bitgetCfdApi.cancelOrder(orderId);
      setFeedback({ kind: "success", text: `挂单 ${orderId} 已撤单` });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "撤单失败" });
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleCancelAll() {
    if (!orders.length) return;
    if (!window.confirm(`确认一键撤销当前全部 ${orders.length} 笔 ${activeSymbol} 挂单？`)) return;
    setActionBusyId("cancel-all");
    try {
      await bitgetCfdApi.cancelAll();
      setFeedback({ kind: "success", text: `已提交 ${activeSymbol} 一键全撤` });
      await refreshSummary(true, true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "一键全撤失败" });
    } finally {
      setActionBusyId(null);
    }
  }

  function applyCloseFraction(pos: GoldPosition, fraction: number) {
    const held = Number(pos.qty);
    if (!Number.isFinite(held) || held <= 0) return;
    const raw = fraction >= 1 ? held : Math.max(minQty, Math.floor((held * fraction) / qtyStep) * qtyStep);
    setCloseQty(Math.min(held, raw).toFixed(2));
  }

  return (
    <div className="bg-gold-workspace">
      <div className="bg-gold-ribbon">
        <div className="bg-gold-identity">
          <span className="bg-gold-badge">XAU / USD · {activeSymbol}</span>
          <span className="bg-gold-mode-pill">
            {ACCOUNT_MODE_LABEL[binding?.accountMode || ticker?.accountMode || "ecn"] ?? "TradFi CFD"}
          </span>
          {ticker?.marketClosed && <span className="bg-gold-closed-pill">黄金休市中（显示收盘价）</span>}
          <div className="bg-gold-quotes">
            <div className="bg-gold-quote-item">
              <span>卖价 Bid</span>
              <strong className="is-down">{fmtNum(ticker?.bid, pricePrecision)}</strong>
            </div>
            <div className="bg-gold-quote-item">
              <span>买价 Ask</span>
              <strong className="is-up">{fmtNum(ticker?.ask, pricePrecision)}</strong>
            </div>
            <div className="bg-gold-quote-item">
              <span>点差</span>
              <strong>{fmtNum(ticker?.spread, 2)}</strong>
            </div>
            <div className="bg-gold-quote-item">
              <span>日内高 / 低</span>
              <strong>
                {fmtNum(ticker?.highPrice, 2)} / {fmtNum(ticker?.lowPrice, 2)}
              </strong>
            </div>
            <div className="bg-gold-quote-item">
              <span>涨跌幅</span>
              <strong className={(ticker?.changePercent ?? 0) >= 0 ? "is-up" : "is-down"}>
                {ticker?.changePercent !== null && ticker?.changePercent !== undefined
                  ? `${ticker.changePercent >= 0 ? "+" : ""}${ticker.changePercent.toFixed(2)}%`
                  : "—"}
              </strong>
            </div>
          </div>
        </div>

        <div className="bg-gold-fund-bar">
          <button type="button" className="bg-gold-btn" onClick={() => void refreshSummary(false, true)} title="强制刷新账户与行情">
            <RefreshCw size={13} /> 刷新
          </button>
          <button
            type="button"
            className={`bg-gold-btn ${binding?.bound ? "" : "is-primary"}`}
            onClick={() => setBindModalOpen(true)}
          >
            <KeyRound size={13} />
            {binding?.bound ? `${binding.alias} (${binding.apiKeyMasked})` : "绑定 Bitget TradFi API"}
          </button>
        </div>
      </div>

      {binding?.bound && fund && (
        <div className="bg-gold-account-strip">
          <div className="bg-gold-account-metrics">
            <div className="bg-gold-metric">
              <span>余额 ({fund.currency})</span>
              <strong>{fmtNum(fund.balance)}</strong>
            </div>
            <div className="bg-gold-metric">
              <span>净值</span>
              <strong>{fmtNum(fund.equity)}</strong>
            </div>
            <div className="bg-gold-metric">
              <span>实时浮盈</span>
              <strong className={Number(fund.unrealizedPnl) >= 0 ? "is-up" : "is-down"}>{fmtSigned(fund.unrealizedPnl)}</strong>
            </div>
            <div className="bg-gold-metric">
              <span>已用 / 可用保证金</span>
              <strong>
                {fmtNum(fund.marginUsed)} / {fmtNum(fund.available)}
              </strong>
            </div>
            <div
              className="bg-gold-metric"
              title={`预警线 ${fund.marginCall || "—"}% · 强平线 ${fund.marginStopOut || "—"}%`}
            >
              <span>保证金水平</span>
              <strong className={marginTone}>
                {fund.marginLevel ? `${fmtNum(fund.marginLevel, 1)}%` : "—"}
              </strong>
            </div>
            <div className="bg-gold-metric">
              <span>杠杆</span>
              <strong>{effectiveLeverage ? `${effectiveLeverage}x` : "—"}</strong>
            </div>
            <div className="bg-gold-metric">
              <span>隔夜费</span>
              <strong>{fmtNum(fund.swap)}</strong>
            </div>
          </div>
          <button
            type="button"
            className="bg-gold-mini-btn"
            disabled={actionBusyId === "refresh-inst"}
            onClick={() => void handleRefreshInstrument()}
            title="如你在 Bitget 切换了 ECN / 零手续费 / Pro 模式，点此重新拉取合约后缀与乘数"
          >
            {actionBusyId === "refresh-inst" ? "同步中…" : "同步合约规格"}
          </button>
        </div>
      )}

      <div className="bg-gold-main">
        <div className="bg-gold-left">
          <div className="bg-gold-chart-toolbar">
            <div className="bg-gold-seg" role="group" aria-label="黄金周期">
              {INTERVALS.map((iv) => (
                <button
                  key={iv}
                  type="button"
                  className={`bg-gold-chip ${interval === iv ? "active" : ""}`}
                  onClick={() => setIntervalState(iv)}
                >
                  {iv}
                </button>
              ))}
            </div>
            <div className="bg-gold-seg">
              <button
                type="button"
                className={`bg-gold-chip ${quoteSide === "buy" ? "active" : ""}`}
                onClick={() => setQuoteSide("buy")}
                title="按 Bid（做多平仓价）绘制 K 线"
              >
                Bid K线
              </button>
              <button
                type="button"
                className={`bg-gold-chip ${quoteSide === "sell" ? "active" : ""}`}
                onClick={() => setQuoteSide("sell")}
                title="按 Ask（做空平仓价）绘制 K 线"
              >
                Ask K线
              </button>
              <button
                type="button"
                className={`bg-gold-chip ${showEma ? "active" : ""}`}
                onClick={() => setShowEma((v) => !v)}
              >
                EMA 20/55/144
              </button>
              <span style={{ fontSize: 11, color: "var(--muted)", marginLeft: 6 }}>
                {loadingOlder
                  ? "加载更早历史…"
                  : candles.length > 0
                    ? `已加载 ${candles.length} 根${totalCached > candles.length ? ` / 库缓存 ${totalCached} 根` : ""}`
                    : "加载 K 线中…"}
              </span>
            </div>
          </div>

          <div className="bg-gold-chart-wrap">
            <div className="bg-gold-chart-canvas" ref={chartContainerRef} />
            {pickTarget && (
              <div className="bg-gold-pick-banner">
                <span>
                  点击 K 线图任意价格位置填入
                  {pickTarget === "sl" ? "「止损价」" : pickTarget === "tp" ? "「止盈价」" : "「限价委托价」"}
                </span>
                <button type="button" onClick={() => setPickTarget(null)}>
                  取消
                </button>
              </div>
            )}
          </div>

          <div className="bg-gold-bottom">
            <div className="bg-gold-tabs">
              <div className="bg-gold-seg">
                <button
                  type="button"
                  className={`bg-gold-chip ${bottomTab === "positions" ? "active" : ""}`}
                  onClick={() => setBottomTab("positions")}
                >
                  当前持仓 ({positions.length})
                </button>
                <button
                  type="button"
                  className={`bg-gold-chip ${bottomTab === "orders" ? "active" : ""}`}
                  onClick={() => setBottomTab("orders")}
                >
                  当前挂单 ({orders.length})
                </button>
                <button
                  type="button"
                  className={`bg-gold-chip ${bottomTab === "history" ? "active" : ""}`}
                  onClick={() => setBottomTab("history")}
                >
                  成交与操作日志
                </button>
              </div>

              <div className="bg-gold-exposure-bar">
                {bottomTab === "positions" && positions.length > 0 && (
                  <>
                    <span>
                      多 <b>{exposure.longLots}</b> / 空 <b>{exposure.shortLots}</b> · 净 <b>{exposure.netLots}</b> 手
                    </span>
                    <button
                      type="button"
                      className="bg-gold-mini-btn danger"
                      disabled={actionBusyId === "close-all"}
                      onClick={() => void handleCloseAll()}
                    >
                      {actionBusyId === "close-all" ? "全平中…" : "一键全平"}
                    </button>
                  </>
                )}
                {bottomTab === "orders" && orders.length > 0 && (
                  <button
                    type="button"
                    className="bg-gold-mini-btn danger"
                    disabled={actionBusyId === "cancel-all"}
                    onClick={() => void handleCancelAll()}
                  >
                    {actionBusyId === "cancel-all" ? "撤单中…" : "一键全撤"}
                  </button>
                )}
                <span>1手 = {contractSize} oz</span>
              </div>
            </div>

            <div className="bg-gold-table-wrap">
              {bottomTab === "positions" && (
                livePositions.length === 0 ? (
                  <div className="bg-gold-empty">
                    {binding?.bound ? "当前无黄金持仓" : "绑定 Bitget TradFi API 后在此管理实时持仓、改止盈止损、带偏移推保本与分批平仓"}
                  </div>
                ) : (
                  <table className="bg-gold-table">
                    <thead>
                      <tr>
                        <th>品种 / 方向</th>
                        <th>手数</th>
                        <th>开仓 / 平仓参考价</th>
                        <th>止损 SL</th>
                        <th>止盈 TP</th>
                        <th>实时浮盈</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {livePositions.map((pos) => (
                        <tr key={pos.positionId}>
                          <td>
                            <strong>{pos.symbol}</strong>{" "}
                            <span className={`bg-gold-side ${pos.side === "buy" ? "buy" : "sell"}`}>
                              {pos.side === "buy" ? "做多" : "做空"}
                            </span>
                          </td>
                          <td>
                            <strong>{pos.qty} 手</strong>
                            <span className="bg-gold-subval">{fmtNum(Number(pos.qty) * contractSize, 1)} oz</span>
                          </td>
                          <td>
                            {fmtNum(pos.openPrice, pricePrecision)}
                            <span className="bg-gold-subval">
                              {pos.side === "buy" ? "Bid" : "Ask"} {fmtNum(pos.displayMark, pricePrecision)}
                            </span>
                          </td>
                          <td>
                            {pos.stopLoss || "—"}
                            {pos.slPnlUsd && (
                              <span className={`bg-gold-subval ${Number(pos.slPnlUsd) >= 0 ? "is-up" : "is-down"}`}>
                                {fmtSigned(pos.slPnlUsd)} $
                              </span>
                            )}
                          </td>
                          <td>
                            {pos.takeProfit || "—"}
                            {pos.tpPnlUsd && (
                              <span className={`bg-gold-subval ${Number(pos.tpPnlUsd) >= 0 ? "is-up" : "is-down"}`}>
                                {fmtSigned(pos.tpPnlUsd)} $
                              </span>
                            )}
                          </td>
                          <td className={pos.displayPnl >= 0 ? "is-up" : "is-down"}>
                            <strong>{fmtSigned(pos.displayPnl)} $</strong>
                            {Number(pos.swap) !== 0 && <span className="bg-gold-subval">息 {fmtNum(pos.swap)}</span>}
                          </td>
                          <td>
                            <div className="bg-gold-actions-cell">
                              <button
                                type="button"
                                className="bg-gold-mini-btn"
                                onClick={() => {
                                  setBeTarget(pos);
                                  setBeOffset(ticker?.spread ? Math.max(0.2, ticker.spread).toFixed(2) : "0.30");
                                }}
                              >
                                推保本
                              </button>
                              <button
                                type="button"
                                className="bg-gold-mini-btn"
                                onClick={() => {
                                  setModifyPosTarget(pos);
                                  setModifyPosForm({ stopLoss: pos.stopLoss || "", takeProfit: pos.takeProfit || "" });
                                }}
                              >
                                改 SL/TP
                              </button>
                              <button
                                type="button"
                                className="bg-gold-mini-btn danger"
                                onClick={() => {
                                  setCloseTarget(pos);
                                  setCloseQty(pos.qty);
                                }}
                              >
                                平仓
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {bottomTab === "orders" && (
                orders.length === 0 ? (
                  <div className="bg-gold-empty">当前无未成交挂单</div>
                ) : (
                  <table className="bg-gold-table">
                    <thead>
                      <tr>
                        <th>品种 / 方向</th>
                        <th>手数</th>
                        <th>委托限价</th>
                        <th>预设 SL / TP</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((ord) => (
                        <tr key={ord.orderId}>
                          <td>
                            <strong>{ord.symbol}</strong>{" "}
                            <span className={`bg-gold-side ${ord.side === "buy" ? "buy" : "sell"}`}>
                              {ord.side === "buy" ? "买入限价" : "卖出限价"}
                            </span>
                          </td>
                          <td>{ord.qty} 手</td>
                          <td><strong>{fmtNum(ord.price, pricePrecision)}</strong></td>
                          <td>
                            SL {ord.stopLoss || "—"} / TP {ord.takeProfit || "—"}
                          </td>
                          <td>
                            <div className="bg-gold-actions-cell">
                              <button
                                type="button"
                                className="bg-gold-mini-btn"
                                onClick={() => {
                                  setModifyOrderTarget(ord);
                                  setModifyOrderForm({
                                    price: ord.price || "",
                                    stopLoss: ord.stopLoss || "",
                                    takeProfit: ord.takeProfit || "",
                                  });
                                }}
                              >
                                改单
                              </button>
                              <button
                                type="button"
                                className="bg-gold-mini-btn danger"
                                disabled={actionBusyId === `cancel-${ord.orderId}`}
                                onClick={() => void handleCancelOrder(ord.orderId)}
                              >
                                {actionBusyId === `cancel-${ord.orderId}` ? "撤单中…" : "撤单"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {bottomTab === "history" && (
                actionLogs.length === 0 && historyOrders.length === 0 ? (
                  <div className="bg-gold-empty">暂无历史成交或操作记录</div>
                ) : (
                  <table className="bg-gold-table">
                    <thead>
                      <tr>
                        <th>时间</th>
                        <th>动作</th>
                        <th>品种 / 方向</th>
                        <th>手数</th>
                        <th>结果</th>
                      </tr>
                    </thead>
                    <tbody>
                      {actionLogs.map((log) => (
                        <tr key={log.id}>
                          <td>{new Date(log.createdAt).toLocaleString()}</td>
                          <td>{log.action}</td>
                          <td>
                            {log.symbol} {log.side}
                          </td>
                          <td>{log.qty || "—"}</td>
                          <td style={{ color: log.ok ? "#0ecb81" : "#f6465d" }}>
                            {log.ok ? "成功" : log.errorMessage || "失败"}
                          </td>
                        </tr>
                      ))}
                      {historyOrders.map((ord) => (
                        <tr key={`ex-${ord.orderId}`}>
                          <td>{ord.time ? new Date(Number(ord.time)).toLocaleString() : "—"}</td>
                          <td>交易所历史 ({ord.orderType || "cfd"})</td>
                          <td>
                            {ord.symbol} {ord.side}
                          </td>
                          <td>{ord.qty}</td>
                          <td>
                            均价 {ord.price} {ord.pnl ? `· 盈亏 ${ord.pnl}` : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </div>
          </div>
        </div>

        <aside className="bg-gold-ticket">
          <div className="bg-gold-ticket-title">
            <span>黄金 CFD 开仓</span>
            <div className="bg-gold-seg">
              <button
                type="button"
                className={`bg-gold-chip ${orderType === "market" ? "active" : ""}`}
                onClick={() => setOrderType("market")}
              >
                市价
              </button>
              <button
                type="button"
                className={`bg-gold-chip ${orderType === "limit" ? "active" : ""}`}
                onClick={() => setOrderType("limit")}
              >
                限价
              </button>
            </div>
          </div>

          {ticker?.marketClosed && (
            <div className="bg-gold-alert info">
              <AlertTriangle size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              当前黄金 TradFi 处于休市时段（周末或每日结算），下单可能会被 Bitget 拒绝。
              {binding?.instrument?.tradeTime && (
                <div style={{ marginTop: 4, fontSize: 11, color: "var(--muted)" }}>
                  交易时段：{binding.instrument.tradeTime} (UTC{binding.instrument.currentTimezone || "+0"})
                </div>
              )}
            </div>
          )}

          <div className="bg-gold-side-grid">
            <button
              type="button"
              className={`bg-gold-side-btn buy ${side === "buy" ? "active" : ""}`}
              onClick={() => setSide("buy")}
            >
              <span>做多 Buy</span>
              <small>Ask {fmtNum(ticker?.ask, pricePrecision)}</small>
            </button>
            <button
              type="button"
              className={`bg-gold-side-btn sell ${side === "sell" ? "active" : ""}`}
              onClick={() => setSide("sell")}
            >
              <span>做空 Sell</span>
              <small>Bid {fmtNum(ticker?.bid, pricePrecision)}</small>
            </button>
          </div>

          {orderType === "limit" && (
            <div className="bg-gold-field">
              <div className="bg-gold-field-head">
                <span>限价委托价 (USD)</span>
                <button type="button" className="bg-gold-mini-btn" onClick={() => setPickTarget("limit")}>
                  <Crosshair size={11} /> 点图取价
                </button>
              </div>
              <input
                className="bg-gold-input"
                type="number"
                step="0.01"
                placeholder={refEntryPrice ? refEntryPrice.toFixed(pricePrecision) : "输入限价"}
                value={limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
              />
            </div>
          )}

          <div className="bg-gold-field">
            <div className="bg-gold-field-head">
              <span>仓位计算方式</span>
              <div className="bg-gold-seg">
                <button
                  type="button"
                  className={`bg-gold-chip ${sizingMode === "risk" ? "active" : ""}`}
                  onClick={() => setSizingMode("risk")}
                >
                  按风险额
                </button>
                <button
                  type="button"
                  className={`bg-gold-chip ${sizingMode === "manual" ? "active" : ""}`}
                  onClick={() => setSizingMode("manual")}
                >
                  手动手数
                </button>
              </div>
            </div>

            {sizingMode === "risk" ? (
              <div className="bg-gold-input-row">
                <input
                  className="bg-gold-input"
                  type="number"
                  step="5"
                  min="10"
                  value={riskAmountUsd}
                  onChange={(e) => setRiskAmountUsd(e.target.value)}
                  placeholder="单笔止损额 (USD)"
                />
                {binding?.bound && (
                  <button type="button" className="bg-gold-btn" onClick={() => void handleSaveRisk()} title="设为默认单笔止损额">
                    存默认
                  </button>
                )}
              </div>
            ) : (
              <input
                className="bg-gold-input"
                type="number"
                step={qtyStep}
                min={minQty}
                value={manualQty}
                onChange={(e) => setManualQty(e.target.value)}
                placeholder={`手数 (步进 ${qtyStep})`}
              />
            )}
          </div>

          <div className="bg-gold-field">
            <div className="bg-gold-field-head">
              <span>止损价 Stop Loss</span>
              <button type="button" className="bg-gold-mini-btn" onClick={() => setPickTarget("sl")}>
                <Crosshair size={11} /> 点图取价
              </button>
            </div>
            <input
              className="bg-gold-input"
              type="number"
              step="0.01"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              placeholder={side === "buy" ? "必须低于买价" : "必须高于卖价"}
            />
          </div>

          <div className="bg-gold-field">
            <div className="bg-gold-field-head">
              <span>止盈价 Take Profit（可选）</span>
              <div className="bg-gold-seg">
                {[1.5, 2, 3].map((r) => (
                  <button key={r} type="button" className="bg-gold-mini-btn" onClick={() => applyQuickRR(r)}>
                    {r}R
                  </button>
                ))}
                <button type="button" className="bg-gold-mini-btn" onClick={() => setPickTarget("tp")}>
                  点图
                </button>
              </div>
            </div>
            <input
              className="bg-gold-input"
              type="number"
              step="0.01"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              placeholder="留空则不设预设止盈"
            />
          </div>

          <div className="bg-gold-preview-card">
            <div>
              <span>下单手数 / 黄金盎司</span>
              <strong>
                {localPreview.error ? "—" : `${localPreview.qty} 手 (${fmtNum(localPreview.oz, 2)} oz)`}
              </strong>
            </div>
            <div>
              <span>预计实际止损风险</span>
              <strong style={{ color: "#f6465d" }}>
                {localPreview.error || !localPreview.actualRisk ? "—" : `$${fmtNum(localPreview.actualRisk)}`}
              </strong>
            </div>
            <div>
              <span>止损距离 / 盈亏比</span>
              <strong>
                {localPreview.error || !localPreview.stopDist
                  ? "—"
                  : `$${fmtNum(localPreview.stopDist)} / ${localPreview.rr ? `${localPreview.rr.toFixed(2)}R` : "—"}`}
              </strong>
            </div>
            <div>
              <span>预计占用保证金</span>
              <strong style={{ color: localPreview.marginSufficient === false ? "#f6465d" : undefined }}>
                {localPreview.error || !localPreview.estMargin
                  ? "—"
                  : `$${fmtNum(localPreview.estMargin)}${localPreview.marginSufficient === false ? " (不足)" : ""}`}
              </strong>
            </div>
            <div>
              <span>每 $1 波动盈亏</span>
              <strong>{localPreview.error ? "—" : `$${fmtNum(localPreview.oz, 2)}`}</strong>
            </div>
            <div>
              <span>名义价值{localPreview.estFee ? " / 估算费" : ""}</span>
              <strong>
                {localPreview.error
                  ? "—"
                  : `$${fmtNum(localPreview.notional, 0)}${localPreview.estFee ? ` / $${fmtNum(localPreview.estFee)}` : ""}`}
              </strong>
            </div>
          </div>

          {localPreview.error && <div className="bg-gold-alert info">{localPreview.error}</div>}
          {!localPreview.error && localPreview.marginSufficient === false && (
            <div className="bg-gold-alert error">可用保证金不足，请降低风险额或向 Bitget CFD 账户划转资金。</div>
          )}
          {feedback && <div className={`bg-gold-alert ${feedback.kind}`}>{feedback.text}</div>}

          <button
            type="button"
            className={`bg-gold-submit ${side}`}
            disabled={submitting || loading || (binding?.bound && (Boolean(localPreview.error) || localPreview.marginSufficient === false))}
            onClick={() => void handleOpenOrder()}
          >
            {!binding?.bound
              ? "先绑定 Bitget TradFi API"
              : submitting
                ? "正在提交至 Bitget CFD…"
                : `${orderType === "market" ? "市价" : "限价"}${side === "buy" ? "做多" : "做空"} ${activeSymbol} (${localPreview.qty ?? "--"} 手)`}
          </button>

          <div style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.5 }}>
            <ShieldCheck size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />
            独立于币安体系运行：API 密钥单独加密存储，写接口内置 1.12s 限频锁，不干扰币安合约的任何仓位与策略。
          </div>
        </aside>
      </div>

      {/* Bind Bitget API Modal */}
      {bindModalOpen && (
        <div className="bg-gold-modal-backdrop" onClick={() => setBindModalOpen(false)}>
          <div className="bg-gold-modal" onClick={(e) => e.stopPropagation()}>
            <header>
              <h3>Bitget TradFi (CFD) API 管理</h3>
              <button type="button" className="icon-btn" onClick={() => setBindModalOpen(false)}>
                <X size={16} />
              </button>
            </header>
            <div className="bg-gold-alert info">
              请在 Bitget 创建具备 <strong>UTA Trade（读写）</strong> 权限并绑定服务器 IP 白名单的 API，同时确保已在 Bitget App/Web 开通 TradFi 账户。绑定时会自动识别品种后缀（<code>XAUUSD</code> / <code>XAUUSD.s</code> / <code>XAUUSD.pro</code>）、合约乘数与杠杆。
            </div>
            {binding?.bound && (
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                当前已绑定：<strong>{binding.alias}</strong>（{binding.apiKeyMasked}）· 品种 <strong>{binding.symbol}</strong>
              </div>
            )}
            <form onSubmit={(e) => void handleBindSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input
                className="bg-gold-input"
                placeholder="备注别名（如：Bitget 黄金主号）"
                value={bindForm.alias}
                onChange={(e) => setBindForm((s) => ({ ...s, alias: e.target.value }))}
              />
              <input
                className="bg-gold-input"
                placeholder="Bitget API Key"
                required
                value={bindForm.apiKey}
                onChange={(e) => setBindForm((s) => ({ ...s, apiKey: e.target.value }))}
              />
              <input
                className="bg-gold-input"
                type="password"
                placeholder="Bitget Secret Key"
                required
                value={bindForm.secretKey}
                onChange={(e) => setBindForm((s) => ({ ...s, secretKey: e.target.value }))}
              />
              <input
                className="bg-gold-input"
                type="password"
                placeholder="Bitget Passphrase"
                required
                value={bindForm.passphrase}
                onChange={(e) => setBindForm((s) => ({ ...s, passphrase: e.target.value }))}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                {binding?.bound && (
                  <button type="button" className="bg-gold-btn is-danger" disabled={bindBusy} onClick={() => void handleUnbind()}>
                    解除绑定
                  </button>
                )}
                <button type="submit" className="bg-gold-btn is-primary" disabled={bindBusy}>
                  {bindBusy ? "校验中…" : binding?.bound ? "覆盖更新绑定" : "验证并绑定"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modify Open Position SL/TP Modal */}
      {modifyPosTarget && (
        <div className="bg-gold-modal-backdrop" onClick={() => setModifyPosTarget(null)}>
          <div className="bg-gold-modal" onClick={(e) => e.stopPropagation()}>
            <header>
              <h3>
                修改持仓 SL/TP · {modifyPosTarget.symbol} ({modifyPosTarget.side === "buy" ? "多" : "空"} {modifyPosTarget.qty}手)
              </h3>
              <button type="button" className="icon-btn" onClick={() => setModifyPosTarget(null)}>
                <X size={16} />
              </button>
            </header>
            <form onSubmit={(e) => void handleModifyPosSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>新止损价 Stop Loss</span>
                  <span>开仓价 {modifyPosTarget.openPrice}</span>
                </div>
                <input
                  className="bg-gold-input"
                  type="number"
                  step="0.01"
                  value={modifyPosForm.stopLoss}
                  onChange={(e) => setModifyPosForm((s) => ({ ...s, stopLoss: e.target.value }))}
                  placeholder="留空则不修改止损"
                />
              </div>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>新止盈价 Take Profit</span>
                </div>
                <input
                  className="bg-gold-input"
                  type="number"
                  step="0.01"
                  value={modifyPosForm.takeProfit}
                  onChange={(e) => setModifyPosForm((s) => ({ ...s, takeProfit: e.target.value }))}
                  placeholder="留空则不修改止盈"
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="bg-gold-btn" onClick={() => setModifyPosTarget(null)}>
                  取消
                </button>
                <button type="submit" className="bg-gold-btn is-primary" disabled={modifyBusy}>
                  {modifyBusy ? "提交中…" : "确认修改"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modify Pending Limit Order Modal */}
      {modifyOrderTarget && (
        <div className="bg-gold-modal-backdrop" onClick={() => setModifyOrderTarget(null)}>
          <div className="bg-gold-modal" onClick={(e) => e.stopPropagation()}>
            <header>
              <h3>
                修改挂单 · {modifyOrderTarget.symbol} ({modifyOrderTarget.side === "buy" ? "买" : "卖"} {modifyOrderTarget.qty}手)
              </h3>
              <button type="button" className="icon-btn" onClick={() => setModifyOrderTarget(null)}>
                <X size={16} />
              </button>
            </header>
            <form onSubmit={(e) => void handleModifyOrderSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>新限价委托价 Price</span>
                </div>
                <input
                  className="bg-gold-input"
                  type="number"
                  step="0.01"
                  required
                  value={modifyOrderForm.price}
                  onChange={(e) => setModifyOrderForm((s) => ({ ...s, price: e.target.value }))}
                />
              </div>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>新预设止损 Stop Loss</span>
                </div>
                <input
                  className="bg-gold-input"
                  type="number"
                  step="0.01"
                  value={modifyOrderForm.stopLoss}
                  onChange={(e) => setModifyOrderForm((s) => ({ ...s, stopLoss: e.target.value }))}
                  placeholder="留空则不修改"
                />
              </div>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>新预设止盈 Take Profit</span>
                </div>
                <input
                  className="bg-gold-input"
                  type="number"
                  step="0.01"
                  value={modifyOrderForm.takeProfit}
                  onChange={(e) => setModifyOrderForm((s) => ({ ...s, takeProfit: e.target.value }))}
                  placeholder="留空则不修改"
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="bg-gold-btn" onClick={() => setModifyOrderTarget(null)}>
                  取消
                </button>
                <button type="submit" className="bg-gold-btn is-primary" disabled={modifyBusy}>
                  {modifyBusy ? "提交中…" : "确认改单"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Break-Even with Spread Offset Modal */}
      {beTarget && (
        <div className="bg-gold-modal-backdrop" onClick={() => setBeTarget(null)}>
          <div className="bg-gold-modal" onClick={(e) => e.stopPropagation()}>
            <header>
              <h3>
                推保本止损 · {beTarget.symbol} ({beTarget.side === "buy" ? "多" : "空"})
              </h3>
              <button type="button" className="icon-btn" onClick={() => setBeTarget(null)}>
                <X size={16} />
              </button>
            </header>
            <form onSubmit={(e) => void handleBreakEvenSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>盈利侧补偿点数（覆盖点差/手续费，单位 $）</span>
                  <span>开仓价 {beTarget.openPrice}</span>
                </div>
                <div className="bg-gold-input-row">
                  <input
                    className="bg-gold-input"
                    type="number"
                    step="0.05"
                    min="0"
                    value={beOffset}
                    onChange={(e) => setBeOffset(e.target.value)}
                  />
                  {["0", "0.30", "0.50", "1.00"].map((v) => (
                    <button key={v} type="button" className="bg-gold-mini-btn" onClick={() => setBeOffset(v)}>
                      +{v}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                目标保本止损价：
                <strong>
                  {(
                    Number(beTarget.openPrice) +
                    (beTarget.side === "buy" ? 1 : -1) * (Number(beOffset) || 0)
                  ).toFixed(pricePrecision)}
                </strong>
                （原有止盈 {beTarget.takeProfit || "未设"} 将保持不变）
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="bg-gold-btn" onClick={() => setBeTarget(null)}>
                  取消
                </button>
                <button type="submit" className="bg-gold-btn is-primary" disabled={beBusy}>
                  {beBusy ? "提交中…" : "确认推保本"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Partial / Full Close Modal */}
      {closeTarget && (
        <div className="bg-gold-modal-backdrop" onClick={() => setCloseTarget(null)}>
          <div className="bg-gold-modal" onClick={(e) => e.stopPropagation()}>
            <header>
              <h3>
                市价平仓 · {closeTarget.symbol} ({closeTarget.side === "buy" ? "多" : "空"} {closeTarget.qty}手)
              </h3>
              <button type="button" className="icon-btn" onClick={() => setCloseTarget(null)}>
                <X size={16} />
              </button>
            </header>
            <form onSubmit={(e) => void handleCloseSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>平仓手数（最小 {minQty}，步进 {qtyStep}）</span>
                  <div className="bg-gold-seg">
                    {[
                      [0.25, "25%"],
                      [0.5, "50%"],
                      [1, "100%"],
                    ].map(([frac, label]) => (
                      <button
                        key={String(label)}
                        type="button"
                        className="bg-gold-mini-btn"
                        onClick={() => applyCloseFraction(closeTarget, Number(frac))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  className="bg-gold-input"
                  type="number"
                  step={qtyStep}
                  min={minQty}
                  max={closeTarget.qty}
                  required
                  value={closeQty}
                  onChange={(e) => setCloseQty(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="bg-gold-btn" onClick={() => setCloseTarget(null)}>
                  取消
                </button>
                <button type="submit" className="bg-gold-btn is-danger" disabled={closeBusy}>
                  {closeBusy ? "平仓中…" : `确认市价平 ${closeQty || closeTarget.qty} 手`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
