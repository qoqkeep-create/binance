export type AnalysisDirection = "long" | "short";

export interface AnalysisRecord {
  id: string;
  symbol: string;
  direction: AnalysisDirection;
  fibExpectation: string;
  keyLevel: string;
  stopLoss: string;
  takeProfit: string;
  createdAt: string;
}

export interface AnalysisRecordDraft {
  symbol: string;
  direction: AnalysisDirection;
  fibExpectation: string;
  keyLevel: string;
  stopLoss: string;
  takeProfit: string;
}

const STORAGE_PREFIX = "orbital.analysisRecords.v1";

export function analysisRecordsStorageKey(scope?: string | number | null): string {
  const normalized = scope === undefined || scope === null || String(scope).trim() === "" ? "default" : String(scope).trim();
  return `${STORAGE_PREFIX}:${normalized}`;
}

export function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot < 0) return cleaned;
  return `${cleaned.slice(0, dot + 1)}${cleaned.slice(dot + 1).replace(/\./g, "")}`;
}

export function validateAnalysisDraft(draft: AnalysisRecordDraft): string | null {
  if (!draft.symbol.trim()) return "请选择币种";
  if (draft.direction !== "long" && draft.direction !== "short") return "请选择做多或做空";
  const fields: Array<[string, string]> = [
    ["斐波那契测量预期", draft.fibExpectation],
    ["压力位/支撑位", draft.keyLevel],
    ["止损位", draft.stopLoss],
    ["预期止盈位", draft.takeProfit],
  ];
  for (const [label, value] of fields) {
    const trimmed = value.trim();
    if (!trimmed) return `请填写${label}`;
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) return `${label}必须为大于 0 的数值`;
  }
  return null;
}

export function createAnalysisRecord(draft: AnalysisRecordDraft, now = new Date()): AnalysisRecord {
  const error = validateAnalysisDraft(draft);
  if (error) throw new Error(error);
  const rand = Math.random().toString(36).slice(2, 8);
  return {
    id: `ar-${now.getTime()}-${rand}`,
    symbol: draft.symbol.trim().toUpperCase(),
    direction: draft.direction,
    fibExpectation: draft.fibExpectation.trim(),
    keyLevel: draft.keyLevel.trim(),
    stopLoss: draft.stopLoss.trim(),
    takeProfit: draft.takeProfit.trim(),
    createdAt: now.toISOString(),
  };
}

export function loadAnalysisRecords(scope?: string | number | null): AnalysisRecord[] {
  try {
    const raw = window.localStorage.getItem(analysisRecordsStorageKey(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AnalysisRecord =>
        Boolean(item)
        && typeof item === "object"
        && typeof (item as AnalysisRecord).id === "string"
        && typeof (item as AnalysisRecord).symbol === "string"
        && ((item as AnalysisRecord).direction === "long" || (item as AnalysisRecord).direction === "short")
        && typeof (item as AnalysisRecord).fibExpectation === "string"
        && typeof (item as AnalysisRecord).keyLevel === "string"
        && typeof (item as AnalysisRecord).stopLoss === "string"
        && typeof (item as AnalysisRecord).takeProfit === "string"
        && typeof (item as AnalysisRecord).createdAt === "string",
    );
  } catch {
    return [];
  }
}

export function saveAnalysisRecords(records: ReadonlyArray<AnalysisRecord>, scope?: string | number | null): void {
  try {
    window.localStorage.setItem(analysisRecordsStorageKey(scope), JSON.stringify(records));
  } catch {
    // Storage quota or private mode failures should not crash the chart workspace.
  }
}

export function formatRecordSymbol(symbol: string): string {
  return symbol.endsWith("USDT") ? `${symbol.slice(0, -4)}/USDT` : symbol;
}
