import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Pencil } from "lucide-react";
import {
  findAnalysisRecord,
  formatRecordInterval,
  formatRecordSymbol,
  loadAnalysisRecords,
  saveAnalysisRecords,
  subscribeAnalysisRecords,
  upsertAnalysisRecord,
  type AnalysisRecord,
  type AnalysisRecordDraft,
} from "./analysisRecords";
import AnalysisRecordFormModal from "./AnalysisRecordFormModal";
import "./analysis-records.css";

interface AnalysisChartOverlayProps {
  symbol: string;
  symbols: ReadonlyArray<string>;
  defaultInterval?: string;
  storageScope?: string | number | null;
}

/** K 线图右上角分析卡片：默认只显示标题与下拉/编辑 2 个按钮，下拉后展开文字底框。 */
export default function AnalysisChartOverlay({
  symbol,
  symbols,
  defaultInterval,
  storageScope,
}: AnalysisChartOverlayProps) {
  const [records, setRecords] = useState<AnalysisRecord[]>(() => loadAnalysisRecords(storageScope));
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setRecords(loadAnalysisRecords(storageScope));
    return subscribeAnalysisRecords(storageScope, () => {
      setRecords(loadAnalysisRecords(storageScope));
    });
  }, [storageScope]);

  useEffect(() => {
    setExpanded(false);
    setEditing(false);
  }, [symbol]);

  const record = findAnalysisRecord(records, symbol);
  if (!record) return null;

  function handleSave(draft: AnalysisRecordDraft) {
    const next = upsertAnalysisRecord(loadAnalysisRecords(storageScope), draft);
    setRecords(next);
    saveAnalysisRecords(next, storageScope);
    setEditing(false);
  }

  return <>
    <div
      className="analysis-records-overlay"
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="analysis-records-overlay-bar">
        <span className="analysis-records-overlay-title">
          <strong>{formatRecordSymbol(record.symbol)}</strong>
          <span className="analysis-records-period">{formatRecordInterval(record.interval)}</span>
          <em className={`analysis-records-side ${record.direction === "long" ? "is-long" : "is-short"}`}>
            {record.direction === "long" ? "做多" : "做空"}
          </em>
        </span>
        <div className="analysis-records-overlay-actions">
          <button
            type="button"
            className={`analysis-records-overlay-btn${expanded ? " active" : ""}`}
            aria-label={expanded ? "收起分析内容" : "展开分析内容"}
            aria-expanded={expanded}
            title={expanded ? "收起分析内容" : "展开分析内容"}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="analysis-records-overlay-btn"
            aria-label="编辑分析"
            title="编辑分析"
            onClick={() => setEditing(true)}
          >
            <Pencil size={12} aria-hidden="true" />
          </button>
        </div>
      </div>

      {expanded && (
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
      )}
    </div>

    <AnalysisRecordFormModal
      open={editing}
      symbols={symbols}
      defaultSymbol={symbol}
      defaultInterval={defaultInterval}
      initialRecord={record}
      onClose={() => setEditing(false)}
      onSubmit={handleSave}
    />
  </>;
}
