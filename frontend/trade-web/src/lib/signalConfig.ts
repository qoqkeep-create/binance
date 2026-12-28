import type { MarketRow } from "./binance.js";
import { rankMarketCap } from "./marketGroups.js";
import { ALIGN_MOMENTUM_TYPE, ST_FLIP_DUAL_TYPE, EMA_INTERVALS, ST_FLIP_TYPE, DAILY_TOUCH_TYPE, signalIntervals, EMA55_TOUCH_TYPE, EMA_CROSS_TYPE, MULTIFRAME_TYPE, SIGNAL_INTERVALS, SIGNAL_TYPES } from "./signals.js";

export const DEFAULT_SYMBOL_GROUP_ID = "default" as const;
export const DEFAULT_SYMBOL_GROUP_NAME = "默认分组";
export const MAX_SYMBOL_GROUPS = 20;
export const MAX_GROUP_SYMBOLS = 200;
export const MAX_SELECTED_TARGET_GROUPS = 24;

export type BuiltinSignalTargetGroup = "default" | "watchlist" | "top20" | "gainers" | "losers";
export type CustomSignalTargetGroup = `custom:${string}`;
export type SignalTargetGroup = BuiltinSignalTargetGroup | CustomSignalTargetGroup;

export interface SignalSymbolGroup {
  id: string;
  name: string;
  symbols: string[];
}

export interface SignalNotificationConfig {
  app: boolean;
  web: boolean;
  echobellMessageEnabled: boolean;
  echobellMessageUrl: string;
  echobellCallEnabled: boolean;
  echobellCallUrl: string;
}

export const DEFAULT_SIGNAL_NOTIFICATIONS: SignalNotificationConfig = {
  app: true,
  web: true,
  echobellMessageEnabled: false,
  echobellMessageUrl: "",
  echobellCallEnabled: false,
  echobellCallUrl: "",
};

const ECHOBELL_URL_PATTERN = /^https:\/\/hook\.echobell\.one\/t\/[A-Za-z0-9_-]+$/;

export function isValidEchobellUrl(value: unknown): boolean {
  return typeof value === "string" && ECHOBELL_URL_PATTERN.test(value.trim());
}

export function normalizeSignalNotifications(value: unknown): SignalNotificationConfig {
  if (!isRecord(value)) return { ...DEFAULT_SIGNAL_NOTIFICATIONS };
  const msgUrl = typeof value.echobellMessageUrl === "string" ? value.echobellMessageUrl.trim() : "";
  const callUrl = typeof value.echobellCallUrl === "string" ? value.echobellCallUrl.trim() : "";
  return {
    app: typeof value.app === "boolean" ? value.app : true,
    web: typeof value.web === "boolean" ? value.web : true,
    echobellMessageEnabled: typeof value.echobellMessageEnabled === "boolean" ? value.echobellMessageEnabled : false,
    echobellMessageUrl: msgUrl,
    echobellCallEnabled: typeof value.echobellCallEnabled === "boolean" ? value.echobellCallEnabled : false,
    echobellCallUrl: callUrl,
  };
}

function isSignalNotificationConfig(value: unknown): value is SignalNotificationConfig {
  if (!isRecord(value)) return false;
  const allowed = new Set(["app", "web", "echobellMessageEnabled", "echobellMessageUrl", "echobellCallEnabled", "echobellCallUrl"]);
  if (Object.keys(value).some((key) => !allowed.has(key))) return false;
  for (const key of ["app", "web", "echobellMessageEnabled", "echobellCallEnabled"] as const) {
    if (key in value && typeof value[key] !== "boolean") return false;
  }
  for (const key of ["echobellMessageUrl", "echobellCallUrl"] as const) {
    if (key in value) {
      if (typeof value[key] !== "string" || value[key].length > 256) return false;
      const trimmed = value[key].trim();
      if (trimmed && !isValidEchobellUrl(trimmed)) return false;
    }
  }
  return true;
}

export interface SignalDetectionConfig {
  intervals: string[];
  targetGroups: SignalTargetGroup[];
  notifications?: SignalNotificationConfig;
}

interface LegacySignalDetectionConfig {
  intervals: string[];
  targetGroup: BuiltinSignalTargetGroup;
}

/** Persisted input includes the prior single-group format; consumers use the getter. */
export type SignalConfigurations = Record<string, SignalDetectionConfig | LegacySignalDetectionConfig>;

// Account preferences may still contain selections from retired rules.
const signalTypes = new Set(["ema-pullback", "st-ema-wick-pullback", "st-macd-reversal", MULTIFRAME_TYPE, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, DAILY_TOUCH_TYPE, ST_FLIP_TYPE, ...SIGNAL_TYPES.map(({ id }) => id)]);
const builtinTargetGroups = new Set<unknown>(["default", "watchlist", "top20", "gainers", "losers"]);
const legacyTargetGroups = new Set<unknown>(["watchlist", "top20", "gainers", "losers"]);
const customGroupIdPattern = /^custom:[A-Za-z0-9_-]{1,36}$/;
const supportedIntervals = new Set<unknown>(SIGNAL_INTERVALS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function isCustomSignalGroupId(value: unknown): value is CustomSignalTargetGroup {
  return typeof value === "string" && customGroupIdPattern.test(value);
}

export function isSignalTargetGroupId(value: unknown): value is SignalTargetGroup {
  return builtinTargetGroups.has(value) || isCustomSignalGroupId(value);
}

function isValidUsdtContract(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z0-9]{1,20}USDT$/.test(value) && value.length > 4;
}

export function isSignalSymbolGroups(value: unknown): value is SignalSymbolGroup[] {
  if (!Array.isArray(value) || value.length > MAX_SYMBOL_GROUPS) return false;
  const seen = new Set<string>();
  return value.every((group) => {
    if (!isRecord(group) || Object.keys(group).some((key) => key !== "id" && key !== "name" && key !== "symbols")) return false;
    if (group.id !== DEFAULT_SYMBOL_GROUP_ID && !isCustomSignalGroupId(group.id)) return false;
    if (seen.has(group.id)) return false;
    seen.add(group.id);
    if (typeof group.name !== "string") return false;
    const trimmed = group.name.trim();
    if (!trimmed || trimmed.length > 24) return false;
    return Array.isArray(group.symbols)
      && group.symbols.length <= MAX_GROUP_SYMBOLS
      && group.symbols.every((symbol) => isValidUsdtContract(symbol));
  });
}

export function defaultSignalSymbolGroups(): SignalSymbolGroup[] {
  return [{ id: DEFAULT_SYMBOL_GROUP_ID, name: DEFAULT_SYMBOL_GROUP_NAME, symbols: [] }];
}

export function normalizeSignalSymbolGroups(value: unknown): SignalSymbolGroup[] {
  const result: SignalSymbolGroup[] = [];
  const seen = new Set<string>();
  if (Array.isArray(value)) {
    for (const raw of value) {
      if (!isRecord(raw)) continue;
      const id = raw.id;
      if (id !== DEFAULT_SYMBOL_GROUP_ID && !isCustomSignalGroupId(id)) continue;
      if (seen.has(id)) continue;
      const rawName = typeof raw.name === "string" ? raw.name.trim() : "";
      const name = id === DEFAULT_SYMBOL_GROUP_ID ? DEFAULT_SYMBOL_GROUP_NAME : rawName.slice(0, 24);
      if (!name) continue;
      const symbols = Array.isArray(raw.symbols)
        ? [...new Set(raw.symbols.filter((symbol): symbol is string => isValidUsdtContract(symbol)))].slice(0, MAX_GROUP_SYMBOLS)
        : [];
      seen.add(id);
      result.push({ id, name, symbols });
      if (result.length >= MAX_SYMBOL_GROUPS) break;
    }
  }
  const defaultIndex = result.findIndex((group) => group.id === DEFAULT_SYMBOL_GROUP_ID);
  if (defaultIndex === -1) {
    return [{ id: DEFAULT_SYMBOL_GROUP_ID, name: DEFAULT_SYMBOL_GROUP_NAME, symbols: [] }, ...result.slice(0, MAX_SYMBOL_GROUPS - 1)];
  }
  if (defaultIndex > 0) {
    const [defaultGroup] = result.splice(defaultIndex, 1);
    result.unshift(defaultGroup);
  }
  return result;
}

export function createCustomGroupId(existing: readonly SignalSymbolGroup[]): CustomSignalTargetGroup {
  const taken = new Set(existing.map((group) => group.id));
  for (let i = 0; i < 16; i += 1) {
    const candidate: CustomSignalTargetGroup = `custom:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `custom:g${existing.length + 1}`;
}

export function resolveSignalGroupLabel(id: string, symbolGroups: readonly SignalSymbolGroup[]): string {
  if (id === "watchlist") return "自选";
  if (id === "top20") return "自选市值前 20";
  if (id === "gainers") return "自选涨幅榜";
  if (id === "losers") return "自选跌幅榜";
  if (id === DEFAULT_SYMBOL_GROUP_ID) return DEFAULT_SYMBOL_GROUP_NAME;
  return symbolGroups.find((group) => group.id === id)?.name ?? id;
}

function isSignalDetectionConfig(value: unknown): value is SignalDetectionConfig {
  return isRecord(value)
    && Array.isArray(value.intervals)
    && value.intervals.length > 0
    && [...value.intervals].every((interval) => supportedIntervals.has(interval))
    && Array.isArray(value.targetGroups)
    && value.targetGroups.length <= MAX_SELECTED_TARGET_GROUPS
    && [...value.targetGroups].every((group) => isSignalTargetGroupId(group))
    && (!("notifications" in value) || isSignalNotificationConfig(value.notifications));
}

function isLegacySignalDetectionConfig(value: unknown): value is LegacySignalDetectionConfig {
  return isRecord(value)
    && !("targetGroups" in value)
    && Array.isArray(value.intervals)
    && value.intervals.length > 0
    && [...value.intervals].every((interval) => supportedIntervals.has(interval))
    && legacyTargetGroups.has(value.targetGroup);
}

/** Saved configurations may arrive in any interval order; scans use duration order. */
export function normalizeSignalIntervals(intervals: unknown): string[] {
  const selected = new Set(Array.isArray(intervals) ? intervals : []);
  const ordered = EMA_INTERVALS.filter((interval) => selected.has(interval));
  return ordered.length ? ordered : ["15m"];
}

export function fixedSignalPeriods(type: string): boolean {
  return SIGNAL_TYPES.some(({ id }) => id === type);
}

export function normalizeSignalTargetGroups(value: unknown): SignalTargetGroup[] {
  const groups = Array.isArray(value) ? value.filter((group): group is SignalTargetGroup => isSignalTargetGroupId(group)) : [];
  return [...new Set(groups)].slice(0, MAX_SELECTED_TARGET_GROUPS);
}

export function isSignalConfigurations(value: unknown): value is SignalConfigurations {
  return isRecord(value) && Object.entries(value).every(([type, config]) => signalTypes.has(type)
    && (isSignalDetectionConfig(config) || isLegacySignalDetectionConfig(config))
    && (type === MULTIFRAME_TYPE || type === ST_FLIP_TYPE || type === ST_FLIP_DUAL_TYPE || !config.intervals.includes("3m")));
}

export function getSignalNotificationConfig(configs: unknown, type: string): SignalNotificationConfig {
  if (!signalTypes.has(type) || !isRecord(configs) || !Object.prototype.hasOwnProperty.call(configs, type)) {
    return { ...DEFAULT_SIGNAL_NOTIFICATIONS };
  }
  const config = configs[type];
  if (!isRecord(config) || !("notifications" in config)) return { ...DEFAULT_SIGNAL_NOTIFICATIONS };
  return normalizeSignalNotifications(config.notifications);
}

/** Return a fresh value so drafts and account changes cannot mutate saved defaults. */
export function getSignalDetectionConfig(configs: unknown, type: string): SignalDetectionConfig {
  if ((type === ALIGN_MOMENTUM_TYPE || type === ST_FLIP_DUAL_TYPE || type === ST_FLIP_TYPE || type === DAILY_TOUCH_TYPE || type === EMA55_TOUCH_TYPE) && isRecord(configs) && !Object.prototype.hasOwnProperty.call(configs, type)) {
    return { ...getSignalDetectionConfig(configs, EMA_CROSS_TYPE), intervals: [...signalIntervals(type)] };
  }
  const config = signalTypes.has(type) && isRecord(configs) && Object.prototype.hasOwnProperty.call(configs, type) ? configs[type] : undefined;
  if (fixedSignalPeriods(type)) {
    return {
      intervals: [...signalIntervals(type)],
      targetGroups: isSignalDetectionConfig(config)
        ? normalizeSignalTargetGroups(config.targetGroups)
        : isLegacySignalDetectionConfig(config) ? [] : [DEFAULT_SYMBOL_GROUP_ID],
    };
  }
  if (isSignalDetectionConfig(config)) {
    return { intervals: normalizeSignalIntervals(config.intervals), targetGroups: normalizeSignalTargetGroups(config.targetGroups) };
  }
  // Unconfigured rules default to the built-in default group; legacy single-group configs stay unconfigured.
  return {
    intervals: isLegacySignalDetectionConfig(config) ? normalizeSignalIntervals(config.intervals) : ["15m"],
    targetGroups: isLegacySignalDetectionConfig(config) ? [] : [DEFAULT_SYMBOL_GROUP_ID],
  };
}

/** Match the market screen's saved watchlist, capitalization, change rankings, and user symbol groups. */
export function selectSignalTargets(
  markets: { all: MarketRow[]; top20: MarketRow[] },
  watchlist: readonly string[],
  group: SignalTargetGroup,
  symbolGroups: readonly SignalSymbolGroup[] = [],
): MarketRow[] {
  const bySymbol = new Map(markets.all.map((row) => [row.symbol, row]));
  const ranked = group === "top20" || group === "gainers" || group === "losers";
  const symbols = group === "watchlist" || ranked
    ? watchlist
    : symbolGroups.find((candidate) => candidate.id === group)?.symbols ?? [];
  const rows = symbols.flatMap((symbol) => {
    const row = bySymbol.get(symbol);
    return row ? [row] : [];
  });
  if (group === "top20") return rankMarketCap(rows);
  if (group === "gainers" || group === "losers") {
    return rows.filter((row) => group === "gainers" ? row.priceChangePercent > 0 : row.priceChangePercent < 0).sort((a, b) => group === "gainers"
      ? b.priceChangePercent - a.priceChangePercent
      : a.priceChangePercent - b.priceChangePercent);
  }
  return rows;
}

/** Merge explicitly selected groups in selection order, keeping the first symbol. */
export function selectConfiguredSignalTargets(
  markets: { all: MarketRow[]; top20: MarketRow[] },
  watchlist: readonly string[],
  groups: readonly SignalTargetGroup[],
  symbolGroups: readonly SignalSymbolGroup[] = [],
): MarketRow[] {
  const selected = new Map<string, MarketRow>();
  for (const group of groups) {
    for (const row of selectSignalTargets(markets, watchlist, group, symbolGroups)) {
      if (!selected.has(row.symbol)) selected.set(row.symbol, row);
    }
  }
  return [...selected.values()];
}
