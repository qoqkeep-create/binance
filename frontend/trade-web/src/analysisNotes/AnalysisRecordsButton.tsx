import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ClipboardList, Plus, Trash2, X } from "lucide-react";
import {
  createAnalysisRecord,
  formatRecordSymbol,
  loadAnalysisRecords,
  sanitizeDecimalInput,
  saveAnalysisRecords,
  validateAnalysisDraft,
  type AnalysisDirection,
  type AnalysisRecord,
} from "./analysisRecords";
import "./analysis-records.css";

interface AnalysisRecordsButtonProps {
  symbols: ReadonlyArray<string>;
  defaultSymbol: string;
  storageScope?: string | number | null;
}

function formatRecordTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function AnalysisRecordsButton({
  symbols,
  defaultSymbol,
  storageScope,
}: AnalysisRecordsButtonProps) {
  const [listOpen, setListOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [records, setRecords] = useState<AnalysisRecord[]>(() => loadAnalysisRecords(storageScope));

  const symbolOptions = useMemo(() => {
    const unique = new Set<string>();
    if (defaultSymbol) unique.add(defaultSymbol);
    for (const sym of symbols) {
      if (sym) unique.add(sym);
    }
    return [...unique];
  }, [symbols, defaultSymbol]);

  const [symbol, setSymbol] = useState(defaultSymbol || symbolOptions[0] || "BTCUSDT");
  const [direction, setDirection] = useState<AnalysisDirection>("long");
  const [fibExpectation, setFibExpectation] = useState("");
  const [keyLevel, setKeyLevel] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setRecords(loadAnalysisRecords(storageScope));
  }, [storageScope]);

  useEffect(() => {
    if (!listOpen && !createOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (createOpen) setCreateOpen(false);
      else setListOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [listOpen, createOpen]);

  function openCreateDialog() {
    setSymbol(defaultSymbol || symbolOptions[0] || "BTCUSDT");
    setDirection("long");
    setFibExpectation("");
    setKeyLevel("");
    setStopLoss("");
    setTakeProfit("");
    setError("");
    setCreateOpen(true);
  }

  function handleSave() {
    const draft = { symbol, direction, fibExpectation, keyLevel, stopLoss, takeProfit };
    const validationError = validateAnalysisDraft(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    const next = [createAnalysisRecord(draft), ...records];
    setRecords(next);
    saveAnalysisRecords(next, storageScope);
    setCreateOpen(false);
  }

  function handleDelete(id: string) {
    const next = records.filter((item) => item.id !== id);
    setRecords(next);
    saveAnalysisRecords(next, storageScope);
  }

  return <>
    <button
      type="button"
      className={`analysis-records-trigger${listOpen ? " active" : ""}`}
      aria-label="打开分析记录"
      aria-haspopup="dialog"
      aria-expanded={listOpen}
      title="打开分析记录"
      onClick={() => setListOpen(true)}
    >
      <ClipboardList size={12} aria-hidden="true" />
      <span>分析</span>
    </button>

    {listOpen && createPortal(
      <div className="analysis-records-backdrop" onClick={() => setListOpen(false)}>
        <div
          className="analysis-records-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="分析记录"
          onClick={(event) => event.stopPropagation()}
        >
          <header className="analysis-records-header">
            <div className="analysis-records-title">
              <strong>分析记录</strong>
              <span>{records.length} 条</span>
            </div>
            <div className="analysis-records-header-actions">
              <button type="button" className="analysis-records-add-btn" onClick={openCreateDialog}>
                <Plus size={13} aria-hidden="true" />
                <span>新增分析</span>
              </button>
              <button type="button" className="analysis-records-close-btn" aria-label="关闭" onClick={() => setListOpen(false)}>
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="analysis-records-body">
            {records.length === 0 ? (
              <p className="analysis-records-empty">暂无分析记录，点击右上角「新增分析」创建一条记录。</p>
            ) : (
              <ul className="analysis-records-list">
                {records.map((record) => (
                  <li key={record.id} className="analysis-records-card">
                    <div className="analysis-records-card-top">
                      <span className="analysis-records-symbol">{formatRecordSymbol(record.symbol)}</span>
                      <span className={`analysis-records-side ${record.direction === "long" ? "is-long" : "is-short"}`}>
                        {record.direction === "long" ? "做多" : "做空"}
                      </span>
                      <time className="analysis-records-time" dateTime={record.createdAt}>
                        {formatRecordTime(record.createdAt)}
                      </time>
                      <button
                        type="button"
                        className="analysis-records-delete-btn"
                        aria-label={`删除 ${record.symbol} 分析记录`}
                        title="删除记录"
                        onClick={() => handleDelete(record.id)}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                    <dl className="analysis-records-grid">
                      <div>
                        <dt>斐波那契测量预期</dt>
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
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>,
      document.body,
    )}

    {createOpen && createPortal(
      <div className="analysis-records-backdrop is-nested" onClick={() => setCreateOpen(false)}>
        <div
          className="analysis-records-form-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="新增分析"
          onClick={(event) => event.stopPropagation()}
        >
          <header className="analysis-records-header">
            <strong>新增分析</strong>
            <button type="button" className="analysis-records-close-btn" aria-label="关闭" onClick={() => setCreateOpen(false)}>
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
              <button type="button" className="analysis-records-cancel-btn" onClick={() => setCreateOpen(false)}>取消</button>
              <button type="submit" className="analysis-records-confirm-btn">确定</button>
            </footer>
          </form>
        </div>
      </div>,
      document.body,
    )}
  </>;
}
