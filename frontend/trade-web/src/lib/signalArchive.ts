import { isUsdtMarketSymbol } from "./marketSymbol.js";
import { v1Path } from "./runtime.js";
import { validateSignalRows, type SignalRow } from "./signals.js";

export interface ArchiveFilters { symbol: string; interval: string; direction: string }
export const allArchiveSignals: ArchiveFilters = { symbol: "", interval: "", direction: "" };
export interface ArchiveProgress {
  status: "pending" | "running" | "completed";
  total_series: number;
  completed_series: number;
  processed_bars: number;
  matched_signals: number;
  covered_from_ms: number | null;
  covered_to_ms: number | null;
  window_from_ms: number | null;
  window_to_ms: number | null;
  rule_version: string;
}
export interface ArchivePage { items: SignalRow[]; next_cursor: string | null; progress: ArchiveProgress }

export function archiveSymbol(input: string): string {
  const symbol = input.trim().toUpperCase().replace(/\/USDT$/, "USDT");
  if (!symbol) return "";
  const full = symbol.endsWith("USDT") ? symbol : `${symbol}USDT`;
  if (!isUsdtMarketSymbol(full)) throw new Error("请输入有效的 USDT 永续合约币种");
  return full;
}

const positiveTimeOrNull = (value: unknown) => value === null || (typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 8_640_000_000_000_000);
function isProgress(value: unknown): value is ArchiveProgress {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return ["pending", "running", "completed"].includes(String(p.status)) && typeof p.rule_version === "string"
    && [p.total_series, p.completed_series, p.processed_bars, p.matched_signals].every((n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0)
    && [p.covered_from_ms, p.covered_to_ms, p.window_from_ms, p.window_to_ms].every(positiveTimeOrNull);
}

export async function fetchSignalArchive(filters: ArchiveFilters, cursor: string | null, signal: AbortSignal, excluded?: ReadonlySet<string>): Promise<ArchivePage> {
  const params = new URLSearchParams({ limit: "50" });
  if (filters.symbol) params.set("symbol", filters.symbol);
  if (filters.interval) params.set("interval", filters.interval);
  if (filters.direction) params.set("direction", filters.direction);
  if (cursor) params.set("cursor", cursor);
  if (excluded?.size) params.set("exclude", [...excluded].join(","));
  const response = await fetch(`${v1Path("/signal/archive")}?${params}`, {
    headers: { accept: "application/json" }, signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.code !== 200) throw new Error(typeof payload?.message === "string" ? payload.message : "历史信号服务暂时不可用");
  const data = payload.data;
  if (!data || !Array.isArray(data.items) || !isProgress(data.progress) || !(data.next_cursor === null || (typeof data.next_cursor === "string" && data.next_cursor.length > 0)))
    throw new Error("历史信号数据格式异常");
  const items = data.items.flatMap((row: unknown) => {
    if (!row || typeof row !== "object" || !("interval" in row) || typeof row.interval !== "string") throw new Error("历史信号周期异常");
    return validateSignalRows([row], row.interval);
  });
  return { items: excluded?.size ? items.filter((row: SignalRow) => !excluded.has(row.symbol)) : items, progress: data.progress, next_cursor: data.next_cursor };
}
