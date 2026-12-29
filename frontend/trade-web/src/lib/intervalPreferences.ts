import { chartIntervals, isChartInterval, type ChartInterval } from "./analysisIndicators.js";

/** Matches iOS ChartIntervalPreferences.storageKey & limits. */
export const FAVORITE_INTERVALS_STORAGE_KEY = "integrated.chart.favoriteIntervals";
export const DEFAULT_FAVORITE_INTERVALS: readonly ChartInterval[] = ["5m", "15m", "1h", "4h", "1d"];
export const MAX_FAVORITE_INTERVALS = 5;

export function isFixedChartInterval(value: unknown): value is ChartInterval {
  return typeof value === "string" && (DEFAULT_FAVORITE_INTERVALS as readonly string[]).includes(value);
}

export function parseFavoriteIntervals(raw: string | null | undefined): ChartInterval[] {
  if (!raw || !raw.trim()) return [...DEFAULT_FAVORITE_INTERVALS];
  const enabled = new Set<ChartInterval>();
  for (const part of raw.split(",")) {
    const token = part.trim();
    if (isChartInterval(token)) enabled.add(token);
  }
  if (!enabled.size) return [...DEFAULT_FAVORITE_INTERVALS];
  return chartIntervals.filter((interval) => enabled.has(interval)).slice(0, MAX_FAVORITE_INTERVALS);
}

export function toggleFavoriteInterval(
  current: readonly ChartInterval[],
  target: ChartInterval,
): { next: ChartInterval[]; error: string | null } {
  const enabled = new Set<ChartInterval>(current);
  if (enabled.has(target)) {
    if (enabled.size <= 1) return { next: [...current], error: "至少保留 1 个周期" };
    enabled.delete(target);
  } else {
    if (enabled.size >= MAX_FAVORITE_INTERVALS) {
      return { next: [...current], error: `最多可选 ${MAX_FAVORITE_INTERVALS} 个周期` };
    }
    enabled.add(target);
  }
  return {
    next: chartIntervals.filter((interval) => enabled.has(interval)),
    error: null,
  };
}

export function readFavoriteIntervals(): ChartInterval[] {
  return [...DEFAULT_FAVORITE_INTERVALS];
}

export function writeFavoriteIntervals(intervals: readonly ChartInterval[]): void {
  try {
    window.localStorage.setItem(FAVORITE_INTERVALS_STORAGE_KEY, intervals.join(","));
  } catch {
    // Ignore storage quota/privacy failures and keep in-memory state.
  }
}
