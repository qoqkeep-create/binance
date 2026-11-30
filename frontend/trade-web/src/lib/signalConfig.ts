import type { MarketRow } from "./binance.js";
import { SIGNAL_INTERVALS, SIGNAL_TYPES } from "./signals.js";

export type SignalTargetGroup = "watchlist" | "top20" | "gainers" | "losers";

export interface SignalDetectionConfig {
  intervals: string[];
  targetGroup: SignalTargetGroup;
}

export type SignalConfigurations = Record<string, SignalDetectionConfig>;

const signalTypes = new Set(SIGNAL_TYPES.map(({ id }) => id));
const targetGroups = new Set<unknown>(["watchlist", "top20", "gainers", "losers"]);
const supportedIntervals = new Set<unknown>(SIGNAL_INTERVALS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isSignalDetectionConfig(value: unknown): value is SignalDetectionConfig {
  return isRecord(value)
    && Array.isArray(value.intervals)
    && value.intervals.length > 0
    && value.intervals.every((interval) => supportedIntervals.has(interval))
    && targetGroups.has(value.targetGroup);
}

/** Saved configurations may arrive in any interval order; scans use duration order. */
export function normalizeSignalIntervals(intervals: unknown): string[] {
  const selected = new Set(Array.isArray(intervals) ? intervals : []);
  const ordered = SIGNAL_INTERVALS.filter((interval) => selected.has(interval));
  return ordered.length ? ordered : ["15m"];
}

export function isSignalConfigurations(value: unknown): value is SignalConfigurations {
  return isRecord(value) && Object.entries(value).every(([type, config]) => signalTypes.has(type) && isSignalDetectionConfig(config));
}

/** Return a fresh value so drafts and account changes cannot mutate saved defaults. */
export function getSignalDetectionConfig(configs: unknown, type: string): SignalDetectionConfig {
  const config = signalTypes.has(type) && isRecord(configs) && Object.prototype.hasOwnProperty.call(configs, type) ? configs[type] : undefined;
  if (!isSignalDetectionConfig(config)) return { intervals: ["15m"], targetGroup: "watchlist" };
  return { intervals: normalizeSignalIntervals(config.intervals), targetGroup: config.targetGroup };
}

/** Match the market screen's saved watchlist, capitalization and change rankings. */
export function selectSignalTargets(
  markets: { all: MarketRow[]; top20: MarketRow[] },
  watchlist: readonly string[],
  group: SignalTargetGroup,
): MarketRow[] {
  if (group === "top20") return markets.top20;
  if (group === "gainers" || group === "losers") {
    return [...markets.all].sort((a, b) => group === "gainers"
      ? b.priceChangePercent - a.priceChangePercent
      : a.priceChangePercent - b.priceChangePercent);
  }
  const bySymbol = new Map(markets.all.map((row) => [row.symbol, row]));
  return watchlist.flatMap((symbol) => {
    const row = bySymbol.get(symbol);
    return row ? [row] : [];
  });
}
