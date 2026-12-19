import { useEffect, useMemo, useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { getCopiedPrice } from "./lib/priceClipboard";
import { priceScaleFormatter } from "./lib/priceFormat";
import { orderPreferenceKey } from "./lib/savedAccounts";
import { tradeApi, type PositionStrategyLevel } from "./lib/tradeApi";
import type { PracticeOrder, PracticeStrategy } from "./lib/practiceSimulation";
import { useAccount } from "./AccountProvider";

const FEE_RATE = 0.001;
const INCLUDE_FEE_KEY = "integrated.practice.order-settings.include-fee";
const FALLBACK_STRATEGY: PracticeStrategy = {
  id: "__preset_2r__",
  name: "默认止盈（2R 全平）",
  levels: [{ profitRR: 2, reducePosition: 100, stopLossType: "none", stopLossRR: null, stopLossAbsoluteRR: null }],
};

function readIncludeFee(owner?: string): boolean {
  try {
    const raw = localStorage.getItem(orderPreferenceKey(INCLUDE_FEE_KEY, owner));
    return raw === null ? false : raw === "true";
  } catch {
    return false;
  }
}

function num(value: number | string | null | undefined) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function fmt(value: number, digits = 2) {
  return value.toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export default function PracticeTradePanel({
  symbol,
  price,
  stopPriceRequest,
  lastOpenedOrder,
  onOpenOrder,
  onInspectOrder,
}: {
  symbol: string;
  price: number | undefined;
  stopPriceRequest?: { value: string; at: number } | null;
  lastOpenedOrder: PracticeOrder | null;
  onOpenOrder: (input: {
    stopPrice: number;
    riskAmount: number;
    includeFee: boolean;
    strategy: PracticeStrategy | null;
  }) => void;
  onInspectOrder: (orderId: string) => void;
}) {
  const { user } = useAccount();
  const [strategies, setStrategies] = useState<PracticeStrategy[]>([]);
  const [strategyId, setStrategyId] = useState<string>("");
  const [riskInput, setRiskInput] = useState("100");
  const [stopInput, setStopInput] = useState("");
  const [includeFee, setIncludeFee] = useState(() => readIncludeFee(user?.id));
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      tradeApi.accountInfo(false, controller.signal).catch(() => null),
      tradeApi.strategyList(controller.signal).catch(() => []),
    ]).then(([info, rows]) => {
      if (controller.signal.aborted) return;
      if (info && num(info.stop_loss_amount) > 0) {
        setRiskInput(String(Math.round(num(info.stop_loss_amount))));
      }
      const mapped: PracticeStrategy[] = rows.map((row) => ({
        id: row.id,
        name: row.name,
        levels: (row.levels ?? []) as PositionStrategyLevel[],
      }));
      const list = mapped.length ? mapped : [FALLBACK_STRATEGY];
      setStrategies(list);
      const active = rows.find((row) => row.is_active);
      setStrategyId((current) => current || active?.id || list[0].id);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!stopPriceRequest) return;
    setStopInput(stopPriceRequest.value);
    setNotice("");
  }, [stopPriceRequest]);

  useEffect(() => {
    setNotice("");
  }, [symbol]);

  const selectedStrategy = useMemo(() => {
    if (strategyId === "none") return null;
    return strategies.find((item) => item.id === strategyId) ?? null;
  }, [strategies, strategyId]);

  const entry = price ?? 0;
  const stop = Number(stopInput);
  const risk = Number(riskInput);
  const valid = entry > 0 && Number.isFinite(stop) && stop > 0 && stop !== entry && Number.isFinite(risk) && risk > 0;
  const isLong = stop < entry;
  const ratio = valid ? Math.abs(entry - stop) / entry : 0;
  const notional = valid ? risk / (ratio + (includeFee ? FEE_RATE : 0)) : 0;
  const fee = notional * FEE_RATE;

  function submitMarketPractice() {
    if (!valid) return;
    onOpenOrder({
      stopPrice: stop,
      riskAmount: risk,
      includeFee,
      strategy: selectedStrategy,
    });
    setNotice(`已记录模拟${isLong ? "开多" : "开空"}（开仓价 ${priceScaleFormatter(entry)}）`);
  }

  return (
    <div className="trade-panel">
      <div className="practice-market-badge">仅支持市价模拟开仓</div>
      <div className="trade-field trade-static">
        <span>当前模拟价</span>
        <strong>{price === undefined ? "—" : priceScaleFormatter(price)}</strong>
      </div>
      <label className="trade-field">
        <span>止损价</span>
        <span className="trade-input-wrap">
          <input
            value={stopInput}
            inputMode="decimal"
            placeholder="输入或右键 K 线设止损"
            onChange={(event) => {
              setStopInput(event.target.value.replace(/[^\d.]/g, ""));
              setNotice("");
            }}
          />
          <button
            type="button"
            className="trade-paste-icon"
            title="粘贴"
            aria-label="粘贴止损价"
            onClick={() => {
              const v = getCopiedPrice();
              if (v !== null) {
                setStopInput(v);
                setNotice("");
              }
            }}
          >
            <ClipboardPaste size={13} aria-hidden="true" />
          </button>
        </span>
      </label>
      <label className="trade-field">
        <span>止盈规则</span>
        <select
          className="practice-strategy-select"
          aria-label="模拟止盈规则"
          value={strategyId}
          onChange={(event) => setStrategyId(event.target.value)}
        >
          <option value="none">不设止盈（手动）</option>
          {strategies.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
      </label>
      <label className="trade-field">
        <span>模拟止损金额 (U)</span>
        <span className="practice-risk-row">
          <input
            className="practice-risk-input"
            value={riskInput}
            inputMode="decimal"
            aria-label="模拟止损金额"
            onChange={(event) => setRiskInput(event.target.value.replace(/[^\d.]/g, ""))}
          />
        </span>
      </label>
      <label className="trade-maker-row trade-fee-row">
        <span>止损含手续费</span>
        <input
          type="checkbox"
          checked={includeFee}
          onChange={(event) => {
            setIncludeFee(event.target.checked);
            try {
              localStorage.setItem(orderPreferenceKey(INCLUDE_FEE_KEY, user?.id), String(event.target.checked));
            } catch { /* ignore */ }
          }}
        />
      </label>
      <div className="trade-info">
        <div><span>预估仓位</span><strong>{valid ? `${fmt(notional)} U` : "—"}</strong></div>
        <div><span>预估手续费</span><strong>{valid ? `${fmt(fee)} U` : "—"}</strong></div>
        <div><span>止损回撤</span><strong>{valid ? `${fmt(ratio * 100)}%` : "—"}</strong></div>
      </div>
      <button
        type="button"
        className={`trade-submit ${isLong ? "is-long" : "is-short"}`}
        disabled={!valid}
        onClick={submitMarketPractice}
      >
        {stopInput.trim() === "" ? "输入止损价" : isLong ? "模拟开多" : "模拟开空"}
      </button>
      {notice && <p className="practice-open-notice" role="status">{notice}</p>}
      {lastOpenedOrder && (
        <button
          type="button"
          className="practice-view-order-btn"
          onClick={() => onInspectOrder(lastOpenedOrder.id)}
        >
          查看模拟开仓
        </button>
      )}
    </div>
  );
}
