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
import { Crosshair, KeyRound, RefreshCw, ShieldCheck, X } from "lucide-react";
import {
  bitgetCfdApi,
  type GoldActionLog,
  type GoldBinding,
  type GoldCandle,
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

export default function BitgetGoldWorkspace({ theme }: Props) {
  const [interval, setIntervalState] = useState<GoldInterval>("15m");
  const [quoteSide, setQuoteSide] = useState<"buy" | "sell">("buy");
  const [showEma, setShowEma] = useState(true);

  const [ticker, setTicker] = useState<GoldTicker | null>(null);
  const [binding, setBinding] = useState<GoldBinding | null>(null);
  const [fund, setFund] = useState<GoldFund | null>(null);
  const [positions, setPositions] = useState<GoldPosition[]>([]);
  const [orders, setOrders] = useState<GoldOrder[]>([]);
  const [candles, setCandles] = useState<GoldCandle[]>([]);
  const [historyOrders, setHistoryOrders] = useState<GoldHistoryOrder[]>([]);
  const [actionLogs, setActionLogs] = useState<GoldActionLog[]>([]);

  const [bottomTab, setBottomTab] = useState<"positions" | "orders" | "history">("positions");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success" | "info"; text: string } | null>(null);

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

  // Modals
  const [bindModalOpen, setBindModalOpen] = useState(false);
  const [bindForm, setBindForm] = useState({ apiKey: "", secretKey: "", passphrase: "", alias: "Bitget 黄金 TradFi" });
  const [bindBusy, setBindBusy] = useState(false);
  const [modifyTarget, setModifyTarget] = useState<GoldPosition | null>(null);
  const [modifyForm, setModifyForm] = useState({ stopLoss: "", takeProfit: "" });
  const [modifyBusy, setModifyBusy] = useState(false);

  // Chart refs
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const ema20Ref = useRef<ISeriesApi<"Line"> | null>(null);
  const ema55Ref = useRef<ISeriesApi<"Line"> | null>(null);
  const ema144Ref = useRef<ISeriesApi<"Line"> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const pickTargetRef = useRef(pickTarget);
  pickTargetRef.current = pickTarget;

  const activeSymbol = binding?.symbol || ticker?.symbol || "XAUUSD";
  const contractSize = Number(binding?.instrument?.contractSize || 100);
  const qtyStep = Number(binding?.instrument?.qtyStep || 0.01);
  const minQty = Number(binding?.instrument?.minQty || 0.01);
  const pricePrecision = binding?.instrument?.pricePrecision ?? 2;

  const refreshSummary = useCallback(async (silent = false) => {
    try {
      const data = await bitgetCfdApi.summary();
      setBinding(data.binding);
      setTicker(data.ticker);
      setFund(data.fund);
      setPositions(data.positions);
      setOrders(data.orders);
      if (data.binding.bound && !silent) {
        setRiskAmountUsd((prev) => (prev === "50" ? data.binding.stopLossAmount : prev));
      }
    } catch (err) {
      if (!silent) {
        setFeedback({ kind: "error", text: err instanceof Error ? err.message : "加载 Bitget 黄金账户失败" });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshKlines = useCallback(
    async (silent = false) => {
      try {
        const res = await bitgetCfdApi.klines(interval, quoteSide, 220, activeSymbol);
        setCandles(res.items);
      } catch (err) {
        if (!silent) {
          setFeedback({ kind: "error", text: err instanceof Error ? err.message : "加载黄金 K 线失败" });
        }
      }
    },
    [interval, quoteSide, activeSymbol],
  );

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
    void refreshSummary(false);
  }, [refreshSummary]);

  useEffect(() => {
    void refreshKlines(false);
  }, [refreshKlines]);

  useEffect(() => {
    if (bottomTab === "history") void refreshHistory();
  }, [bottomTab, refreshHistory]);

  // Live ticker + kline polling (lightweight, cached on backend)
  useEffect(() => {
    const tickTimer = window.setInterval(() => {
      bitgetCfdApi
        .ticker(activeSymbol)
        .then((t) => setTicker(t))
        .catch(() => undefined);
    }, 2500);
    const klineTimer = window.setInterval(() => {
      void refreshKlines(true);
    }, interval === "1m" ? 4000 : 10000);
    const acctTimer = window.setInterval(() => {
      void refreshSummary(true);
    }, 6000);
    return () => {
      window.clearInterval(tickTimer);
      window.clearInterval(klineTimer);
      window.clearInterval(acctTimer);
    };
  }, [activeSymbol, interval, refreshKlines, refreshSummary]);

  // Initialize lightweight-charts v5
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    const isDark = theme === "dark";
    const chart = createChart(container, {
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
      width: container.clientWidth,
      height: container.clientHeight,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#0ecb81",
      downColor: "#f6465d",
      borderUpColor: "#0ecb81",
      borderDownColor: "#f6465d",
      wickUpColor: "#0ecb81",
      wickDownColor: "#f6465d",
      priceFormat: { type: "price", precision: 2, minMove: 0.01 },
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

    chartRef.current = chart;
    candleSeriesRef.current = series;
    ema20Ref.current = ema20;
    ema55Ref.current = ema55;
    ema144Ref.current = ema144;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        chart.applyOptions({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      priceLinesRef.current = [];
    };
  }, [theme, pricePrecision]);

  // Feed candles & EMA into chart
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series || candles.length === 0) return;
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
  }, [candles, showEma]);

  // Sync position & draft price lines onto chart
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
            title: `${pos.side === "buy" ? "多" : "空"} ${pos.qty}手`,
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
            title: "持仓止损",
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
            title: "持仓止盈",
          }),
        );
      }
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
  }, [positions, stopLoss, takeProfit]);

  // Client-side instant sizing preview (authoritative Decimal sizing still runs on backend!)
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
    const actualRisk = stopDist ? stopDist * oz : null;
    const expectedProfit = hasTp ? Math.abs(tp - refEntryPrice) * oz : null;
    const rr = hasTp && stopDist ? Math.abs(tp - refEntryPrice) / stopDist : null;
    return {
      qty,
      oz,
      notional: oz * refEntryPrice,
      stopDist,
      actualRisk,
      expectedProfit,
      rr,
      error: null as string | null,
    };
  }, [refEntryPrice, stopLoss, takeProfit, side, sizingMode, manualQty, riskAmountUsd, contractSize, qtyStep, minQty]);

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
        text: `${side === "buy" ? "做多" : "做空"} ${res.preview.symbol} ${res.preview.qty} 手已提交（实际风险约 $${res.preview.actualRiskUsd ?? "—"}）`,
      });
      await refreshSummary(true);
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
      await refreshSummary(true);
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
      await refreshSummary(true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "解绑失败" });
    } finally {
      setBindBusy(false);
    }
  }

  async function handleBreakEven(pos: GoldPosition) {
    try {
      const res = await bitgetCfdApi.breakEven(pos.positionId, "0");
      setFeedback({ kind: "success", text: `已将 ${pos.symbol} 止损推至保本价 ${res.stopLoss}` });
      await refreshSummary(true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "推保本失败" });
    }
  }

  async function handleClosePosition(pos: GoldPosition) {
    if (!window.confirm(`确认市价平仓 ${pos.symbol} ${pos.side === "buy" ? "多单" : "空单"} ${pos.qty} 手？`)) return;
    try {
      await bitgetCfdApi.closePosition(pos.positionId);
      setFeedback({ kind: "success", text: `已提交平仓 ${pos.symbol} ${pos.qty} 手` });
      await refreshSummary(true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "平仓失败" });
    }
  }

  async function handleModifySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!modifyTarget) return;
    setModifyBusy(true);
    try {
      await bitgetCfdApi.modify({
        positionId: modifyTarget.positionId,
        ...(modifyForm.stopLoss.trim() ? { stopLoss: modifyForm.stopLoss.trim() } : {}),
        ...(modifyForm.takeProfit.trim() ? { takeProfit: modifyForm.takeProfit.trim() } : {}),
      });
      setModifyTarget(null);
      setFeedback({ kind: "success", text: "止盈止损已更新" });
      await refreshSummary(true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "修改止盈止损失败" });
    } finally {
      setModifyBusy(false);
    }
  }

  async function handleCancelOrder(orderId: string) {
    try {
      await bitgetCfdApi.cancelOrder(orderId);
      setFeedback({ kind: "success", text: `挂单 ${orderId} 已撤单` });
      await refreshSummary(true);
    } catch (err) {
      setFeedback({ kind: "error", text: err instanceof Error ? err.message : "撤单失败" });
    }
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
          {binding?.bound && fund && (
            <div className="bg-gold-quotes">
              <div className="bg-gold-quote-item">
                <span>账户净值 ({fund.currency})</span>
                <strong>{fmtNum(fund.equity)}</strong>
              </div>
              <div className="bg-gold-quote-item">
                <span>可用保证金</span>
                <strong>{fmtNum(fund.available)}</strong>
              </div>
              <div className="bg-gold-quote-item">
                <span>实时浮盈</span>
                <strong className={Number(fund.unrealizedPnl) >= 0 ? "is-up" : "is-down"}>{fmtNum(fund.unrealizedPnl)}</strong>
              </div>
            </div>
          )}
          <button type="button" className="bg-gold-btn" onClick={() => void refreshSummary(false)} title="刷新账户与行情">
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
                title="按 Bid 报价绘制 K 线"
              >
                Bid K线
              </button>
              <button
                type="button"
                className={`bg-gold-chip ${quoteSide === "sell" ? "active" : ""}`}
                onClick={() => setQuoteSide("sell")}
                title="按 Ask 报价绘制 K 线"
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
            </div>
          </div>

          <div className="bg-gold-chart-wrap" ref={chartContainerRef}>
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
              <span style={{ fontSize: 11, color: "var(--muted)" }}>
                合约乘数 1 手 = {contractSize} oz · 写接口自动 1.1s 节流保护
              </span>
            </div>

            <div className="bg-gold-table-wrap">
              {bottomTab === "positions" && (
                positions.length === 0 ? (
                  <div className="bg-gold-empty">
                    {binding?.bound ? "当前无黄金持仓" : "绑定 Bitget TradFi API 后在此管理实时持仓、改止盈止损、一键推保本与平仓"}
                  </div>
                ) : (
                  <table className="bg-gold-table">
                    <thead>
                      <tr>
                        <th>品种</th>
                        <th>方向</th>
                        <th>手数</th>
                        <th>开仓价</th>
                        <th>止损 / 止盈</th>
                        <th>浮盈</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {positions.map((pos) => (
                        <tr key={pos.positionId}>
                          <td><strong>{pos.symbol}</strong></td>
                          <td>
                            <span className={`bg-gold-side ${pos.side === "buy" ? "buy" : "sell"}`}>
                              {pos.side === "buy" ? "做多" : "做空"}
                            </span>
                          </td>
                          <td>{pos.qty} 手</td>
                          <td>{fmtNum(pos.openPrice, pricePrecision)}</td>
                          <td>
                            SL {pos.stopLoss || "—"} / TP {pos.takeProfit || "—"}
                          </td>
                          <td className={Number(pos.unrealizedPnl) >= 0 ? "is-up" : "is-down"}>
                            <strong>{fmtNum(pos.unrealizedPnl)}</strong>
                          </td>
                          <td>
                            <div className="bg-gold-actions-cell">
                              <button type="button" className="bg-gold-mini-btn" onClick={() => void handleBreakEven(pos)}>
                                推保本
                              </button>
                              <button
                                type="button"
                                className="bg-gold-mini-btn"
                                onClick={() => {
                                  setModifyTarget(pos);
                                  setModifyForm({ stopLoss: pos.stopLoss || "", takeProfit: pos.takeProfit || "" });
                                }}
                              >
                                改 SL/TP
                              </button>
                              <button type="button" className="bg-gold-mini-btn danger" onClick={() => void handleClosePosition(pos)}>
                                市价平仓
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
                        <th>品种</th>
                        <th>方向</th>
                        <th>手数</th>
                        <th>委托价</th>
                        <th>预设 SL / TP</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((ord) => (
                        <tr key={ord.orderId}>
                          <td><strong>{ord.symbol}</strong></td>
                          <td>
                            <span className={`bg-gold-side ${ord.side === "buy" ? "buy" : "sell"}`}>
                              {ord.side === "buy" ? "买入" : "卖出"}
                            </span>
                          </td>
                          <td>{ord.qty} 手</td>
                          <td>{fmtNum(ord.price, pricePrecision)}</td>
                          <td>
                            SL {ord.stopLoss || "—"} / TP {ord.takeProfit || "—"}
                          </td>
                          <td>
                            <button type="button" className="bg-gold-mini-btn danger" onClick={() => void handleCancelOrder(ord.orderId)}>
                              撤单
                            </button>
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
              <span>名义合约价值</span>
              <strong>{localPreview.error ? "—" : `$${fmtNum(localPreview.notional, 0)}`}</strong>
            </div>
          </div>

          {localPreview.error && <div className="bg-gold-alert info">{localPreview.error}</div>}
          {feedback && <div className={`bg-gold-alert ${feedback.kind}`}>{feedback.text}</div>}

          <button
            type="button"
            className={`bg-gold-submit ${side}`}
            disabled={submitting || loading || (binding?.bound && Boolean(localPreview.error))}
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
            独立于币安体系运行：API 密钥单独加密存储，写接口内置 1.1s 限频锁，不干扰币安合约的任何仓位与策略。
          </div>
        </aside>
      </div>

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
              请在 Bitget 创建具备 <strong>UTA Trade（读写）</strong> 权限并绑定服务器 IP 白名单的 API，同时确保已在 Bitget App/Web 开通 TradFi 账户。绑定时会自动识别账户品种后缀（<code>XAUUSD</code> / <code>XAUUSD.s</code> / <code>XAUUSD.pro</code>）。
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

      {modifyTarget && (
        <div className="bg-gold-modal-backdrop" onClick={() => setModifyTarget(null)}>
          <div className="bg-gold-modal" onClick={(e) => e.stopPropagation()}>
            <header>
              <h3>
                修改止盈止损 · {modifyTarget.symbol} ({modifyTarget.side === "buy" ? "多" : "空"} {modifyTarget.qty}手)
              </h3>
              <button type="button" className="icon-btn" onClick={() => setModifyTarget(null)}>
                <X size={16} />
              </button>
            </header>
            <form onSubmit={(e) => void handleModifySubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="bg-gold-field">
                <div className="bg-gold-field-head">
                  <span>新止损价 Stop Loss</span>
                  <span>开仓价 {modifyTarget.openPrice}</span>
                </div>
                <input
                  className="bg-gold-input"
                  type="number"
                  step="0.01"
                  value={modifyForm.stopLoss}
                  onChange={(e) => setModifyForm((s) => ({ ...s, stopLoss: e.target.value }))}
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
                  value={modifyForm.takeProfit}
                  onChange={(e) => setModifyForm((s) => ({ ...s, takeProfit: e.target.value }))}
                  placeholder="留空则不修改止盈"
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="bg-gold-btn" onClick={() => setModifyTarget(null)}>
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
    </div>
  );
}
