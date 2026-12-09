export type AnalysisDirection = "long" | "short";

export const ANALYSIS_INTERVALS = [
  { value: "15m", label: "15m" },
  { value: "1h", label: "1H" },
  { value: "4h", label: "4H" },
  { value: "1d", label: "1D" },
] as const;

export const FIB_RATIO_OPTIONS = [
  "0.236",
  "0.382",
  "0.5",
  "0.618",
  "0.786",
  "0.886",
  "1.0",
  "1.272",
  "1.618",
  "2.0",
  "2.618",
] as const;

export interface AnalysisRecord {
  id: string;
  symbol: string;
  interval: string;
  direction: AnalysisDirection;
  entryPrice: string;
  fibExpectation: string;
  keyLevel: string;
  stopLoss: string;
  takeProfit: string;
  notifyEnabled?: boolean;
  notifiedEntryPrice?: string;
  createdAt: string;
}

export interface AnalysisRecordDraft {
  symbol: string;
  interval: string;
  direction: AnalysisDirection;
  entryPrice: string;
  fibExpectation: string;
  keyLevel: string;
  stopLoss: string;
  takeProfit: string;
}

const STORAGE_PREFIX = "orbital.analysisRecords.v1";
const CHANGE_EVENT = "orbital:analysis-records-changed";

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

export function parsePositivePrice(raw: string | null | undefined): number | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function computePlanRiskReward(
  direction: AnalysisDirection,
  entryPrice: string,
  stopLoss: string,
  takeProfit: string,
): number | null {
  const entry = parsePositivePrice(entryPrice);
  const stop = parsePositivePrice(stopLoss);
  const tp = parsePositivePrice(takeProfit);
  if (entry === null || stop === null || tp === null) return null;
  const risk = direction === "long" ? entry - stop : stop - entry;
  const reward = direction === "long" ? tp - entry : entry - tp;
  if (risk <= 0 || reward <= 0) return null;
  return reward / risk;
}

export function formatRiskReward(rr: number | null): string {
  return rr === null ? "—" : `1 : ${rr.toFixed(2)}`;
}

export function validateAnalysisDraft(draft: AnalysisRecordDraft): string | null {
  if (!draft.symbol.trim()) return "请选择币种";
  if (!draft.interval.trim()) return "请选择周期";
  if (draft.direction !== "long" && draft.direction !== "short") return "请选择做多或做空";
  if (!draft.fibExpectation.trim()) return "请选择斐波那契比例";
  const fields: Array<[string, string]> = [
    ["入场位", draft.entryPrice],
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
    interval: draft.interval.trim(),
    direction: draft.direction,
    entryPrice: draft.entryPrice.trim(),
    fibExpectation: draft.fibExpectation.trim(),
    keyLevel: draft.keyLevel.trim(),
    stopLoss: draft.stopLoss.trim(),
    takeProfit: draft.takeProfit.trim(),
    notifyEnabled: false,
    notifiedEntryPrice: "",
    createdAt: now.toISOString(),
  };
}

/** 判断实时价格是否到达或跨越了计划入场位。 */
export function hasReachedEntryPrice(
  prevPrice: number | null,
  currentPrice: number,
  entryPrice: number,
): boolean {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0 || !Number.isFinite(entryPrice) || entryPrice <= 0) {
    return false;
  }
  if (Math.abs(currentPrice - entryPrice) <= 1e-12) return true;
  if (prevPrice === null || !Number.isFinite(prevPrice) || prevPrice <= 0) return false;
  return (prevPrice > entryPrice && currentPrice <= entryPrice)
    || (prevPrice < entryPrice && currentPrice >= entryPrice);
}

/** 每个币种只保留一条分析记录；同币种再次录入或编辑时直接覆盖更新。 */
export function upsertAnalysisRecord(
  records: ReadonlyArray<AnalysisRecord>,
  draft: AnalysisRecordDraft,
  now = new Date(),
  defaultNotifyEnabled = false,
): AnalysisRecord[] {
  const created = createAnalysisRecord(draft, now);
  const existing = records.find((item) => item.symbol.toUpperCase() === created.symbol);
  const notifyEnabled = existing ? Boolean(existing.notifyEnabled) : defaultNotifyEnabled;
  const entryChanged = !existing || existing.entryPrice !== created.entryPrice;
  const nextRecord: AnalysisRecord = existing
    ? {
      ...created,
      id: existing.id,
      notifyEnabled,
      notifiedEntryPrice: entryChanged ? "" : (existing.notifiedEntryPrice ?? ""),
    }
    : { ...created, notifyEnabled, notifiedEntryPrice: "" };
  return [nextRecord, ...records.filter((item) => item.symbol.toUpperCase() !== created.symbol)];
}

export function toggleRecordNotify(
  records: ReadonlyArray<AnalysisRecord>,
  symbol: string,
): AnalysisRecord[] {
  const target = symbol.trim().toUpperCase();
  return records.map((item) => {
    if (item.symbol.toUpperCase() !== target) return item;
    const nextEnabled = !item.notifyEnabled;
    return {
      ...item,
      notifyEnabled: nextEnabled,
      notifiedEntryPrice: nextEnabled ? "" : (item.notifiedEntryPrice ?? ""),
    };
  });
}

export function markRecordNotified(
  records: ReadonlyArray<AnalysisRecord>,
  symbol: string,
  entryPrice: string,
): AnalysisRecord[] {
  const target = symbol.trim().toUpperCase();
  return records.map((item) =>
    item.symbol.toUpperCase() === target
      ? { ...item, notifiedEntryPrice: entryPrice }
      : item,
  );
}

export function removeAnalysisRecord(
  records: ReadonlyArray<AnalysisRecord>,
  symbol: string,
): AnalysisRecord[] {
  const target = symbol.trim().toUpperCase();
  return records.filter((item) => item.symbol.toUpperCase() !== target);
}

export function findAnalysisRecord(
  records: ReadonlyArray<AnalysisRecord>,
  symbol: string | null | undefined,
): AnalysisRecord | null {
  const target = (symbol ?? "").trim().toUpperCase();
  if (!target) return null;
  return records.find((item) => item.symbol.toUpperCase() === target) ?? null;
}

function dedupeBySymbol(records: ReadonlyArray<AnalysisRecord>): AnalysisRecord[] {
  const seen = new Set<string>();
  const result: AnalysisRecord[] = [];
  for (const item of records) {
    const key = item.symbol.trim().toUpperCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push({ ...item, symbol: key });
  }
  return result;
}

export function loadAnalysisRecords(scope?: string | number | null): AnalysisRecord[] {
  try {
    const raw = window.localStorage.getItem(analysisRecordsStorageKey(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed
      .filter(
        (item): item is Record<string, unknown> =>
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
      )
      .map((item) => ({
        id: item.id as string,
        symbol: item.symbol as string,
        interval: typeof item.interval === "string" && item.interval.trim() ? item.interval.trim() : "1h",
        direction: item.direction as AnalysisDirection,
        entryPrice: typeof item.entryPrice === "string" ? item.entryPrice : "",
        fibExpectation: item.fibExpectation as string,
        keyLevel: item.keyLevel as string,
        stopLoss: item.stopLoss as string,
        takeProfit: item.takeProfit as string,
        notifyEnabled: Boolean(item.notifyEnabled),
        notifiedEntryPrice: typeof item.notifiedEntryPrice === "string" ? item.notifiedEntryPrice : "",
        createdAt: item.createdAt as string,
      }));
    return dedupeBySymbol(valid);
  } catch {
    return [];
  }
}

export function saveAnalysisRecords(records: ReadonlyArray<AnalysisRecord>, scope?: string | number | null): void {
  const deduped = dedupeBySymbol(records);
  try {
    window.localStorage.setItem(analysisRecordsStorageKey(scope), JSON.stringify(deduped));
  } catch {
    // Storage quota or private mode failures should not crash the chart workspace.
  }
  try {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { key: analysisRecordsStorageKey(scope) } }));
  } catch {
    // Ignore environments without CustomEvent.
  }
}

export function subscribeAnalysisRecords(
  scope: string | number | null | undefined,
  listener: () => void,
): () => void {
  const expectedKey = analysisRecordsStorageKey(scope);
  const onCustom = (event: Event) => {
    const detail = (event as CustomEvent<{ key?: string }>).detail;
    if (!detail?.key || detail.key === expectedKey) listener();
  };
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === expectedKey) listener();
  };
  window.addEventListener(CHANGE_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

export function formatRecordSymbol(symbol: string): string {
  return symbol.endsWith("USDT") ? `${symbol.slice(0, -4)}/USDT` : symbol;
}

export function formatRecordInterval(interval: string): string {
  const found = ANALYSIS_INTERVALS.find((item) => item.value === interval);
  return found ? found.label : interval.toUpperCase();
}
