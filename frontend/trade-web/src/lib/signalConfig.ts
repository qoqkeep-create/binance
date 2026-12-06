import type { MarketRow } from "./binance.js";
import { EMA144_TOUCH_TYPE, FIRST_TOUCH_INTERVALS, MULTIFRAME_TYPE, SIGNAL_INTERVALS, SIGNAL_TYPES } from "./signals.js";

export type SignalTargetGroup = "watchlist" | "top20" | "gainers" | "losers";

export interface SignalDetectionConfig {
  intervals: string[];
  targetGroups: SignalTargetGroup[];
}

interface LegacySignalDetectionConfig {
  intervals: string[];
  targetGroup: SignalTargetGroup;
}

/** Persisted input includes the prior single-group format; consumers use the getter. */
export type SignalConfigurations = Record<string, SignalDetectionConfig | LegacySignalDetectionConfig>;

// Account preferences may still contain selections from retired rules.
const signalTypes = new Set(["ema-pullback", "st-ema-wick-pullback", "st-macd-reversal", ...SIGNAL_TYPES.map(({ id }) => id)]);
const targetGroups = new Set<unknown>(["watchlist", "top20", "gainers", "losers"]);
const supportedIntervals = new Set<unknown>(SIGNAL_INTERVALS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isSignalDetectionConfig(value: unknown): value is SignalDetectionConfig {
  return isRecord(value)
    && Array.isArray(value.intervals)
    && value.intervals.length > 0
    && [...value.intervals].every((interval) => supportedIntervals.has(interval))
    && Array.isArray(value.targetGroups)
    && value.targetGroups.length <= 4
    && [...value.targetGroups].every((group) => targetGroups.has(group));
}

function isLegacySignalDetectionConfig(value: unknown): value is LegacySignalDetectionConfig {
  return isRecord(value)
    && !("targetGroups" in value)
    && Array.isArray(value.intervals)
    && value.intervals.length > 0
    && [...value.intervals].every((interval) => supportedIntervals.has(interval))
    && targetGroups.has(value.targetGroup);
}

/** Saved configurations may arrive in any interval order; scans use duration order. */
export function normalizeSignalIntervals(intervals: unknown): string[] {
  const selected = new Set(Array.isArray(intervals) ? intervals : []);
  const ordered = FIRST_TOUCH_INTERVALS.filter((interval) => selected.has(interval));
  return ordered.length ? ordered : ["15m"];
}

export function fixedSignalPeriods(type: string): boolean {
  return type === EMA144_TOUCH_TYPE || type === MULTIFRAME_TYPE;
}

export function normalizeSignalTargetGroups(value: unknown): SignalTargetGroup[] {
  const groups = Array.isArray(value) ? value.filter((group): group is SignalTargetGroup => targetGroups.has(group)) : [];
  return [...new Set(groups)];
}

export function isSignalConfigurations(value: unknown): value is SignalConfigurations {
  return isRecord(value) && Object.entries(value).every(([type, config]) => signalTypes.has(type)
    && (isSignalDetectionConfig(config) || isLegacySignalDetectionConfig(config))
    && (type === MULTIFRAME_TYPE || !config.intervals.includes("3m")));
}

/** Return a fresh value so drafts and account changes cannot mutate saved defaults. */
export function getSignalDetectionConfig(configs: unknown, type: string): SignalDetectionConfig {
  const config = signalTypes.has(type) && isRecord(configs) && Object.prototype.hasOwnProperty.call(configs, type) ? configs[type] : undefined;
  if (fixedSignalPeriods(type)) {
    return { intervals: type === MULTIFRAME_TYPE ? ["3m"] : [...FIRST_TOUCH_INTERVALS],
      targetGroups: isSignalDetectionConfig(config) ? normalizeSignalTargetGroups(config.targetGroups) : [] };
  }
  if (isSignalDetectionConfig(config)) {
    return { intervals: normalizeSignalIntervals(config.intervals), targetGroups: normalizeSignalTargetGroups(config.targetGroups) };
  }
  // A previously implicit single group is never treated as an explicit scan choice.
  return { intervals: isLegacySignalDetectionConfig(config) ? normalizeSignalIntervals(config.intervals) : ["15m"], targetGroups: [] };
}

/** Match the market screen's saved watchlist, capitalization and change rankings. */
export function selectSignalTargets(
  markets: { all: MarketRow[]; top20: MarketRow[] },
  watchlist: readonly string[],
  group: SignalTargetGroup,
): MarketRow[] {
  if (group === "top20") return markets.top20;
  if (group === "gainers" || group === "losers") {
    return markets.all.filter((row) => group === "gainers" ? row.priceChangePercent > 0 : row.priceChangePercent < 0).sort((a, b) => group === "gainers"
      ? b.priceChangePercent - a.priceChangePercent
      : a.priceChangePercent - b.priceChangePercent);
  }
  const bySymbol = new Map(markets.all.map((row) => [row.symbol, row]));
  return watchlist.flatMap((symbol) => {
    const row = bySymbol.get(symbol);
    return row ? [row] : [];
  });
}

/** Merge explicitly selected groups in selection order, keeping the first symbol. */
export function selectConfiguredSignalTargets(
  markets: { all: MarketRow[]; top20: MarketRow[] },
  watchlist: readonly string[],
  groups: readonly SignalTargetGroup[],
): MarketRow[] {
  const selected = new Map<string, MarketRow>();
  for (const group of groups) {
    for (const row of selectSignalTargets(markets, watchlist, group)) {
      if (!selected.has(row.symbol)) selected.set(row.symbol, row);
    }
  }
  return [...selected.values()];
}
