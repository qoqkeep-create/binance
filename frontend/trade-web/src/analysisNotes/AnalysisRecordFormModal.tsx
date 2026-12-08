import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  ANALYSIS_INTERVALS,
  formatRecordSymbol,
  sanitizeDecimalInput,
  validateAnalysisDraft,
  type AnalysisDirection,
  type AnalysisRecord,
  type AnalysisRecordDraft,
} from "./analysisRecords";

interface AnalysisRecordFormModalProps {
  open: boolean;
  symbols: ReadonlyArray<string>;
  defaultSymbol: string;
  defaultInterval?: string;
  initialRecord?: AnalysisRecord | null;
  nested?: boolean;
  onClose: () => void;
  onSubmit: (draft: AnalysisRecordDraft) => void;
}

function normalizeDefaultInterval(interval?: string): string {
  const raw = (interval ?? "").trim().toLowerCase();
  if (ANALYSIS_INTERVALS.some((item) => item.value === raw)) return raw;
  return "1h";
}

export default function AnalysisRecordFormModal({
  open,
  symbols,
  defaultSymbol,
  defaultInterval,
  initialRecord = null,
  nested = false,
  onClose,
  onSubmit,
}: AnalysisRecordFormModalProps) {
  const symbolOptions = useMemo(() => {
    const unique = new Set<string>();
    if (initialRecord?.symbol) unique.add(initialRecord.symbol);
    if (defaultSymbol) unique.add(defaultSymbol);
    for (const sym of symbols) {
      if (sym) unique.add(sym);
    }
    return [...unique];
  }, [symbols, defaultSymbol, initialRecord?.symbol]);

  const [symbol, setSymbol] = useState("");
  const [interval, setInterval] = useState("1h");
  const [direction, setDirection] = useState<AnalysisDirection>("long");
  const [fibExpectation, setFibExpectation] = useState("");
  const [keyLevel, setKeyLevel] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [error, setError] = useState("");

  // 仅在弹窗从关闭切换为打开（或切换编辑目标）时初始化表单，避免行情 500ms 刷新导致输入被重置。
  const initializedForRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open) {
      initializedForRef.current = null;
      return;
    }
    const sessionKey = initialRecord ? `edit:${initialRecord.id}` : "create";
    if (initializedForRef.current === sessionKey) return;
    initializedForRef.current = sessionKey;
    if (initialRecord) {
      setSymbol(initialRecord.symbol);
      setInterval(normalizeDefaultInterval(initialRecord.interval));
      setDirection(initialRecord.direction);
      setFibExpectation(initialRecord.fibExpectation);
      setKeyLevel(initialRecord.keyLevel);
      setStopLoss(initialRecord.stopLoss);
      setTakeProfit(initialRecord.takeProfit);
    } else {
      setSymbol(defaultSymbol || symbolOptions[0] || "BTCUSDT");
      setInterval(normalizeDefaultInterval(defaultInterval));
      setDirection("long");
      setFibExpectation("");
      setKeyLevel("");
      setStopLoss("");
      setTakeProfit("");
    }
    setError("");
  }, [open, initialRecord, defaultSymbol, defaultInterval, symbolOptions]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const isEditing = Boolean(initialRecord);

  function handleSave() {
    const draft: AnalysisRecordDraft = {
      symbol,
      interval,
      direction,
      fibExpectation,
      keyLevel,
      stopLoss,
      takeProfit,
    };
    const validationError = validateAnalysisDraft(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    onSubmit(draft);
  }

  return createPortal(
    <div className={`analysis-records-backdrop${nested ? " is-nested" : ""}`} onClick={onClose}>
      <div
        className="analysis-records-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? "编辑分析" : "新增分析"}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="analysis-records-header">
          <strong>{isEditing ? "编辑分析" : "新增分析"}</strong>
          <button type="button" className="analysis-records-close-btn" aria-label="关闭" onClick={onClose}>
            <X size={15} aria-hidden="true" />
          </button>
        </header>

        <form
          className="analysis-records-form"
          onSubmit={(event) => {
            event.preventDefault();
            handleSave();
          }}
        >
          <label className="analysis-records-field">
            <span>币种</span>
            <select
              value={symbol}
              onChange={(event) => {
                setSymbol(event.target.value);
                setError("");
              }}
            >
              {symbolOptions.map((item) => (
                <option key={item} value={item}>{formatRecordSymbol(item)}</option>
              ))}
            </select>
          </label>

          <div className="analysis-records-field">
            <span>周期</span>
            <div className="analysis-records-intervals" role="group" aria-label="分析周期">
              {ANALYSIS_INTERVALS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={interval === item.value ? "active" : ""}
                  aria-pressed={interval === item.value}
                  onClick={() => { setInterval(item.value); setError(""); }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="analysis-records-field">
            <span>方向</span>
            <div className="analysis-records-direction" role="group" aria-label="做多或做空">
              <button
                type="button"
                className={direction === "long" ? "active is-long" : ""}
                aria-pressed={direction === "long"}
                onClick={() => { setDirection("long"); setError(""); }}
              >
                做多
              </button>
              <button
                type="button"
                className={direction === "short" ? "active is-short" : ""}
                aria-pressed={direction === "short"}
                onClick={() => { setDirection("short"); setError(""); }}
              >
                做空
              </button>
            </div>
          </div>

          <label className="analysis-records-field">
            <span>斐波那契测量预期</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="输入数值"
              value={fibExpectation}
              onChange={(event) => { setFibExpectation(sanitizeDecimalInput(event.target.value)); setError(""); }}
            />
          </label>

          <label className="analysis-records-field">
            <span>压力位/支撑位</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="输入数值"
              value={keyLevel}
              onChange={(event) => { setKeyLevel(sanitizeDecimalInput(event.target.value)); setError(""); }}
            />
          </label>

          <label className="analysis-records-field">
            <span>止损位</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="输入数值"
              value={stopLoss}
              onChange={(event) => { setStopLoss(sanitizeDecimalInput(event.target.value)); setError(""); }}
            />
          </label>

          <label className="analysis-records-field">
            <span>预期止盈位</span>
            <input
              type="text"
              inputMode="decimal"
              placeholder="输入数值"
              value={takeProfit}
              onChange={(event) => { setTakeProfit(sanitizeDecimalInput(event.target.value)); setError(""); }}
            />
          </label>

          {error && <p className="analysis-records-error" role="alert">{error}</p>}

          <footer className="analysis-records-form-footer">
            <button type="button" className="analysis-records-cancel-btn" onClick={onClose}>取消</button>
            <button type="submit" className="analysis-records-confirm-btn">确定</button>
          </footer>
        </form>
      </div>
    </div>,
    document.body,
  );
}
