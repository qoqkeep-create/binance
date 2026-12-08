import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ClipboardList, Pencil, Plus, Trash2, X } from "lucide-react";
import {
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

interface AnalysisRecordsButtonProps {
  symbols: ReadonlyArray<string>;
  defaultSymbol: string;
  defaultInterval?: string;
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
  defaultInterval,
  storageScope,
}: AnalysisRecordsButtonProps) {
  const [listOpen, setListOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AnalysisRecord | null>(null);
  const [records, setRecords] = useState<AnalysisRecord[]>(() => loadAnalysisRecords(storageScope));

  useEffect(() => {
    setRecords(loadAnalysisRecords(storageScope));
    return subscribeAnalysisRecords(storageScope, () => {
      setRecords(loadAnalysisRecords(storageScope));
    });
  }, [storageScope]);

  useEffect(() => {
    if (!listOpen || formOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setListOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [listOpen, formOpen]);

  function openCreateDialog() {
    setEditingRecord(null);
    setFormOpen(true);
  }

  function openEditDialog(record: AnalysisRecord) {
    setEditingRecord(record);
    setFormOpen(true);
  }

  function handleSave(draft: AnalysisRecordDraft) {
    const next = upsertAnalysisRecord(loadAnalysisRecords(storageScope), draft);
    setRecords(next);
    saveAnalysisRecords(next, storageScope);
    setFormOpen(false);
    setEditingRecord(null);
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
              <span>{records.length} 个币种</span>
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
              <p className="analysis-records-empty">暂无分析记录，点击右上角「新增分析」创建一条记录（每个币种保留最新一条）。</p>
            ) : (
              <ul className="analysis-records-list">
                {records.map((record) => (
                  <li key={record.id} className="analysis-records-card">
                    <div className="analysis-records-card-top">
                      <span className="analysis-records-symbol">{formatRecordSymbol(record.symbol)}</span>
                      <span className="analysis-records-period">{formatRecordInterval(record.interval)}</span>
                      <span className={`analysis-records-side ${record.direction === "long" ? "is-long" : "is-short"}`}>
                        {record.direction === "long" ? "做多" : "做空"}
                      </span>
                      <time className="analysis-records-time" dateTime={record.createdAt}>
                        {formatRecordTime(record.createdAt)}
                      </time>
                      <button
                        type="button"
                        className="analysis-records-edit-btn"
                        aria-label={`编辑 ${record.symbol} 分析记录`}
                        title="编辑记录"
                        onClick={() => openEditDialog(record)}
                      >
                        <Pencil size={13} aria-hidden="true" />
                      </button>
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

    <AnalysisRecordFormModal
      open={formOpen}
      symbols={symbols}
      defaultSymbol={defaultSymbol}
      defaultInterval={defaultInterval}
      initialRecord={editingRecord}
      nested={listOpen}
      onClose={() => { setFormOpen(false); setEditingRecord(null); }}
      onSubmit={handleSave}
    />
  </>;
}
