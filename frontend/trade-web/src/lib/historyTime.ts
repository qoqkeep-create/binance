const EAST8_OFFSET_MS = 8 * 60 * 60 * 1000;

const pad2 = (value: number) => String(value).padStart(2, "0");

export function parseHistoryTimeMs(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return null;
    return value > 1e11 ? Math.floor(value) : Math.floor(value * 1000);
  }
  const text = String(value).trim();
  if (!text) return null;
  if (/^\d+(\.\d+)?$/.test(text)) {
    const num = Number(text);
    if (!Number.isFinite(num) || num <= 0) return null;
    return num > 1e11 ? Math.floor(num) : Math.floor(num * 1000);
  }
  const normalized = text.includes("T") ? text : text.replace(" ", "T");
  const ms = Date.parse(normalized);
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return ms;
}

export function formatEast8ShortTime(
  value: string | number | null | undefined,
  nowMs: number = Date.now(),
  fallback = "—",
): string {
  const ms = parseHistoryTimeMs(value);
  if (ms === null) return fallback;
  const d = new Date(ms + EAST8_OFFSET_MS);
  const now = new Date(nowMs + EAST8_OFFSET_MS);
  const month = pad2(d.getUTCMonth() + 1);
  const day = pad2(d.getUTCDate());
  const hour = pad2(d.getUTCHours());
  const minute = pad2(d.getUTCMinutes());
  if (d.getUTCFullYear() !== now.getUTCFullYear()) {
    return `${String(d.getUTCFullYear()).slice(-2)}-${month}-${day} ${hour}:${minute}`;
  }
  return `${month}-${day} ${hour}:${minute}`;
}

export function formatEast8FullTime(
  value: string | number | null | undefined,
  fallback = "—",
): string {
  const ms = parseHistoryTimeMs(value);
  if (ms === null) return fallback;
  const d = new Date(ms + EAST8_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())} (UTC+8)`;
}

export function formatHoldingDuration(
  openedAt: string | number | null | undefined,
  closedAt: string | number | null | undefined,
  fallback = "—",
): string {
  const openMs = parseHistoryTimeMs(openedAt);
  const closeMs = parseHistoryTimeMs(closedAt);
  if (openMs === null || closeMs === null) return fallback;
  const diffSec = Math.floor((closeMs - openMs) / 1000);
  if (diffSec < 0) return fallback;
  if (diffSec === 0) return "< 1 分钟";
  if (diffSec < 60) return `${diffSec} 秒`;
  const totalMin = Math.floor(diffSec / 60);
  if (totalMin < 60) return `${totalMin} 分钟`;
  const totalHours = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (totalHours < 24) {
    return remMin > 0 ? `${totalHours} 时 ${remMin} 分钟` : `${totalHours} 时`;
  }
  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  if (remHours > 0 && remMin > 0) return `${days} 天 ${remHours} 时 ${remMin} 分`;
  if (remHours > 0) return `${days} 天 ${remHours} 时`;
  if (remMin > 0) return `${days} 天 ${remMin} 分钟`;
  return `${days} 天`;
}
