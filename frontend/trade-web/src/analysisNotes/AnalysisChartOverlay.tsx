import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ClipboardPaste, Pencil } from "lucide-react";
import { getCopiedPrice } from "../lib/priceClipboard";
import {
  ANALYSIS_INTERVALS,
  FIB_RATIO_OPTIONS,
  computePlanRiskReward,
  findAnalysisRecord,
  formatRecordInterval,
  formatRecordSymbol,
  formatRiskReward,
  loadAnalysisRecords,
  parsePositivePrice,
  sanitizeDecimalInput,
  saveAnalysisRecords,
  subscribeAnalysisRecords,
  upsertAnalysisRecord,
  validateAnalysisDraft,
  type AnalysisDirection,
  type AnalysisRecord,
  type AnalysisRecordDraft,
} from "./analysisRecords";
import "./analysis-records.css";

interface AnalysisChartOverlayProps {
  symbol: string;
  defaultInterval?: string;
  storageScope?: string | number | null;
  onEntryPriceChange?: (price: number | null) => void;
}

type PanelMode = "collapsed" | "view" | "edit";

function normalizeInterval(interval?: string): string {
  const raw = (interval ?? "").trim().toLowerCase();
  if (ANALYSIS_INTERVALS.some((item) => item.value === raw)) return raw;
  return "1h";
}

/** K 线图右上角独立交易计划卡片：每币种保留一条，支持内联展开查看、内联编辑、计划入场位实线联动与盈亏比计算。 */
export default function AnalysisChartOverlay({
  symbol,
  defaultInterval,
  storageScope,
  onEntryPriceChange,
}: AnalysisChartOverlayProps) {
  const [records, setRecords] = useState<AnalysisRecord[]>(() => loadAnalysisRecords(storageScope));
  const [mode, setMode] = useState<PanelMode>("collapsed");

  const [interval, setInterval] = useState("1h");
  const [direction, setDirection] = useState<AnalysisDirection>("long");
  const [entryPrice, setEntryPrice] = useState("");
  const [fibExpectation, setFibExpectation] = useState("0.618");
  const [keyLevel, setKeyLevel] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setRecords(loadAnalysisRecords(storageScope));
    return subscribeAnalysisRecords(storageScope, () => {
      setRecords(loadAnalysisRecords(storageScope));
    });
  }, [storageScope]);

  // 切换币种时收起面板，避免编辑中的输入被行情 500ms 刷新重置。
  useEffect(() => {
    setMode("collapsed");
    setError("");
  }, [symbol]);

  const record = findAnalysisRecord(records, symbol);

  // 将当前有效入场位同步给 K 线图绘制「计划入场位」实线（编辑态实时预览，非编辑态取已保存记录）。
  const activeEntryPrice = mode === "edit"
    ? parsePositivePrice(entryPrice)
    : parsePositivePrice(record?.entryPrice);
  useEffect(() => {
    onEntryPriceChange?.(activeEntryPrice);
  }, [activeEntryPrice, onEntryPriceChange]);

  const savedRR = record
    ? computePlanRiskReward(record.direction, record.entryPrice, record.stopLoss, record.takeProfit)
    : null;
  const draftRR = computePlanRiskReward(direction, entryPrice, stopLoss, takeProfit);

  const fibOptions = fibExpectation && !FIB_RATIO_OPTIONS.includes(fibExpectation as (typeof FIB_RATIO_OPTIONS)[number])
    ? [fibExpectation, ...FIB_RATIO_OPTIONS]
    : [...FIB_RATIO_OPTIONS];

  function openEdit() {
    if (mode === "edit") {
      setMode(record ? "view" : "collapsed");
      setError("");
      return;
    }
    if (record) {
      setInterval(normalizeInterval(record.interval));
      setDirection(record.direction);
      setEntryPrice(record.entryPrice);
      setFibExpectation(record.fibExpectation || "0.618");
      setKeyLevel(record.keyLevel);
      setStopLoss(record.stopLoss);
      setTakeProfit(record.takeProfit);
    } else {
      setInterval(normalizeInterval(defaultInterval));
      setDirection("long");
      setEntryPrice("");
      setFibExpectation("0.618");
      setKeyLevel("");
      setStopLoss("");
      setTakeProfit("");
    }
    setError("");
    setMode("edit");
  }

  function toggleView() {
    setError("");
    setMode((current) => (current === "view" ? "collapsed" : "view"));
  }

  async function pasteNumeric(setter: (value: string) => void) {
    let raw = "";
    try {
      if (navigator.clipboard?.readText) {
        raw = await navigator.clipboard.readText();
      }
    } catch {
      // 浏览器未授权剪贴板时回退到图表内复制的最近价格
    }
    const cleaned = sanitizeDecimalInput(raw || getCopiedPrice() || "");
    if (cleaned) {
      setter(cleaned);
      setError("");
    }
  }

  function handleSave() {
    const draft: AnalysisRecordDraft = {
      symbol,
      interval,
      direction,
      entryPrice,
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
    const next = upsertAnalysisRecord(loadAnalysisRecords(storageScope), draft);
    setRecords(next);
    saveAnalysisRecords(next, storageScope);
    setError("");
    setMode("view");
  }

  return (
    <div
      className="analysis-records-overlay"
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="analysis-records-overlay-bar">
        <span className="analysis-records-overlay-title">
          <strong>{formatRecordSymbol(symbol)}</strong>
          {record ? (
            <>
              <span className="analysis-records-period">{formatRecordInterval(record.interval)}</span>
              <em className={`analysis-records-side ${record.direction === "long" ? "is-long" : "is-short"}`}>
                {record.direction === "long" ? "做多" : "做空"}
              </em>
            </>
          ) : (
            <span className="analysis-records-placeholder">填写交易计划</span>
          )}
        </span>
        <div className="analysis-records-overlay-actions">
          <button
            type="button"
            className={`analysis-records-overlay-btn${mode === "view" ? " active" : ""}`}
            aria-label={mode === "view" ? "收起交易计划" : "展开交易计划"}
            aria-expanded={mode === "view"}
            title={mode === "view" ? "收起交易计划" : "展开交易计划"}
            onClick={toggleView}
          >
            {mode === "view" ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`analysis-records-overlay-btn${mode === "edit" ? " active" : ""}`}
            aria-label="编辑交易计划"
            aria-expanded={mode === "edit"}
            title="编辑交易计划"
            onClick={openEdit}
          >
            <Pencil size={12} aria-hidden="true" />
          </button>
        </div>
      </div>

      {mode === "view" && (
        record ? (
          <dl className="analysis-records-overlay-body">
            <div>
              <dt>周期</dt>
              <dd>{formatRecordInterval(record.interval)}</dd>
            </div>
            <div>
              <dt>方向</dt>
              <dd className={record.direction === "long" ? "is-long" : "is-short"}>
                {record.direction === "long" ? "做多" : "做空"}
              </dd>
            </div>
            <div>
              <dt>入场位</dt>
              <dd>{record.entryPrice || "—"}</dd>
            </div>
            <div>
              <dt>斐波那契比例</dt>
              <dd>{record.fibExpectation}</dd>
            </div>
            <div>
              <dt>压力位/支撑位</dt>
              <dd>{record.keyLevel}</dd>
            </div>
            <div>
              <dt>止损位</dt>
              <dd>{record.stopLoss}</dd>
            </div>
            <div>
              <dt>预期止盈位</dt>
              <dd>{record.takeProfit}</dd>
            </div>
            <div className="analysis-records-rr-row">
              <dt>盈亏比</dt>
              <dd className={savedRR !== null ? "is-rr" : ""}>{formatRiskReward(savedRR)}</dd>
            </div>
          </dl>
        ) : (
          <div className="analysis-records-overlay-empty">
            <span>暂未填写交易计划</span>
            <button type="button" onClick={openEdit}>立即填写</button>
          </div>
        )
      )}

      {mode === "edit" && (
        <form
          className="analysis-records-overlay-form"
          onSubmit={(event) => {
            event.preventDefault();
            handleSave();
          }}
        >
          <div className="analysis-records-inline-field">
            <span>周期</span>
            <div className="analysis-records-intervals" role="group" aria-label="交易计划周期">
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

          <div className="analysis-records-inline-field">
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

          <label className="analysis-records-inline-row">
            <span>入场位</span>
            <div className="analysis-records-input-group">
              <button
                type="button"
                className="analysis-records-paste-btn"
                aria-label="粘贴入场位"
                title="粘贴"
                onClick={() => void pasteNumeric(setEntryPrice)}
              >
                <ClipboardPaste size={12} aria-hidden="true" />
              </button>
              <input
                type="text"
                inputMode="decimal"
                placeholder="输入入场价"
                value={entryPrice}
                onChange={(event) => { setEntryPrice(sanitizeDecimalInput(event.target.value)); setError(""); }}
              />
            </div>
          </label>

          <label className="analysis-records-inline-row">
            <span>斐波那契比例</span>
            <select
              value={fibExpectation}
              onChange={(event) => { setFibExpectation(event.target.value); setError(""); }}
            >
              {fibOptions.map((ratio) => (
                <option key={ratio} value={ratio}>{ratio}</option>
              ))}
            </select>
          </label>

          <label className="analysis-records-inline-row">
            <span>压力位/支撑位</span>
            <div className="analysis-records-input-group">
              <button
                type="button"
                className="analysis-records-paste-btn"
                aria-label="粘贴压力位/支撑位"
                title="粘贴"
                onClick={() => void pasteNumeric(setKeyLevel)}
              >
                <ClipboardPaste size={12} aria-hidden="true" />
              </button>
              <input
                type="text"
                inputMode="decimal"
                placeholder="输入数值"
                value={keyLevel}
                onChange={(event) => { setKeyLevel(sanitizeDecimalInput(event.target.value)); setError(""); }}
              />
            </div>
          </label>

          <label className="analysis-records-inline-row">
            <span>止损位</span>
            <div className="analysis-records-input-group">
              <button
                type="button"
                className="analysis-records-paste-btn"
                aria-label="粘贴止损位"
                title="粘贴"
                onClick={() => void pasteNumeric(setStopLoss)}
              >
                <ClipboardPaste size={12} aria-hidden="true" />
              </button>
              <input
                type="text"
                inputMode="decimal"
                placeholder="输入数值"
                value={stopLoss}
                onChange={(event) => { setStopLoss(sanitizeDecimalInput(event.target.value)); setError(""); }}
              />
            </div>
          </label>

          <label className="analysis-records-inline-row">
            <span>预期止盈位</span>
            <div className="analysis-records-input-group">
              <button
                type="button"
                className="analysis-records-paste-btn"
                aria-label="粘贴预期止盈位"
                title="粘贴"
                onClick={() => void pasteNumeric(setTakeProfit)}
              >
                <ClipboardPaste size={12} aria-hidden="true" />
              </button>
              <input
                type="text"
                inputMode="decimal"
                placeholder="输入数值"
                value={takeProfit}
                onChange={(event) => { setTakeProfit(sanitizeDecimalInput(event.target.value)); setError(""); }}
              />
            </div>
          </label>

          <div className="analysis-records-rr-summary">
            <span>盈亏比</span>
            <strong className={draftRR !== null ? "is-rr" : ""}>{formatRiskReward(draftRR)}</strong>
          </div>

          {error && <p className="analysis-records-error" role="alert">{error}</p>}

          <div className="analysis-records-inline-footer">
            <button
              type="button"
              className="analysis-records-cancel-btn"
              onClick={() => { setMode(record ? "view" : "collapsed"); setError(""); }}
            >
              取消
            </button>
            <button type="submit" className="analysis-records-confirm-btn">确定</button>
          </div>
        </form>
      )}
    </div>
  );
}
