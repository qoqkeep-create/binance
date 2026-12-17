export interface EmaSettings {
  enabled: boolean;
  periods: [number, number, number];
  colors: [string, string, string];
}
export interface SupertrendSettings {
  enabled: boolean;
  period: number;
  multiplier: number;
  upColor: string;
  downColor: string;
  fillUpColor: string;
  fillDownColor: string;
  fillOpacity: number;
}
export type SupertrendFactor = 3 | 6;
export const SUPERTREND_PROFILES = [
  { factor: 3, key: "supertrend3", label: "ST3" },
  { factor: 6, key: "supertrend", label: "ST6" },
] as const;

export function supertrendKey(factor: SupertrendFactor): "supertrend3" | "supertrend" {
  return factor === 3 ? "supertrend3" : "supertrend";
}

export function selectedSupertrend(settings: IndicatorSettings): SupertrendFactor | null {
  return settings.supertrend3.enabled ? 3 : settings.supertrend.enabled ? 6 : null;
}
export interface BollSettings {
  enabled: boolean;
  period: number;
  multiplier: number;
  upColor: string;
  midColor: string;
  lowColor: string;
}
export interface MacdSettings {
  enabled: boolean;
  fast: number;
  slow: number;
  signal: number;
  difColor: string;
  deaColor: string;
  upColor: string;
  downColor: string;
}
export interface StochSettings {
  enabled: boolean;
  rsi: number;
  stoch: number;
  k: number;
  d: number;
  kColor: string;
  dColor: string;
}
export interface KdjSettings {
  enabled: boolean;
  period: number;
  k: number;
  d: number;
  kColor: string;
  dColor: string;
  jColor: string;
}
export interface PivotPaneSettings {
  enabled: boolean;
}
export interface IndicatorSettings {
  ema: EmaSettings;
  supertrend: SupertrendSettings;
  supertrend3: SupertrendSettings;
  boll: BollSettings;
  macd: MacdSettings;
  stoch: StochSettings;
  kdj: KdjSettings;
  pivots: PivotPaneSettings;
}

/** Shared green used by the verification CTA and all positive/active states. */
export const BRAND_GREEN = "#00A88F";

const DEFAULT_SUPERTREND: SupertrendSettings = {
  enabled: true, period: 10, multiplier: 6,
  upColor: BRAND_GREEN, downColor: "#F63C55",
  fillUpColor: BRAND_GREEN, fillDownColor: "#F63C55", fillOpacity: 0.16,
};

export const DEFAULT_INDICATORS: IndicatorSettings = {
  ema: { enabled: true, periods: [21, 55, 144], colors: [BRAND_GREEN, "#3860F6", "#71269C"] },
  supertrend: DEFAULT_SUPERTREND,
  supertrend3: { ...DEFAULT_SUPERTREND, enabled: false, multiplier: 3 },
  boll: { enabled: true, period: 20, multiplier: 2, upColor: "#F0B90B", midColor: BRAND_GREEN, lowColor: "#F63C55" },
  macd: { enabled: true, fast: 12, slow: 26, signal: 9, difColor: BRAND_GREEN, deaColor: "#71269C", upColor: BRAND_GREEN, downColor: "#F63C55" },
  stoch: { enabled: true, rsi: 14, stoch: 14, k: 3, d: 3, kColor: BRAND_GREEN, dColor: "#71269C" },
  kdj: { enabled: true, period: 9, k: 3, d: 3, kColor: BRAND_GREEN, dColor: "#3860F6", jColor: "#71269C" },
  pivots: { enabled: true },
};

const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
const LEGACY_GREEN = new Set(["#2DBD85", "#28A473", "#2EBD85"]);
const normalizeColor = (value: unknown, fallback: string): string => {
  if (!isHex(value)) return fallback;
  const normalized = value.toUpperCase();
  return LEGACY_GREEN.has(normalized) ? BRAND_GREEN : normalized;
};
const isPosInt = (value: unknown, min = 1, max = 500): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
const isOpacity = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
const isBool = (value: unknown): value is boolean => typeof value === "boolean";

function mergeEma(raw: unknown): EmaSettings {
  const base = DEFAULT_INDICATORS.ema;
  const value = (raw ?? {}) as Partial<EmaSettings>;
  const periods = Array.isArray(value.periods) && value.periods.length === 3 && value.periods.every((p) => isPosInt(p))
    ? value.periods as [number, number, number] : base.periods;
  const colors = Array.isArray(value.colors) && value.colors.length === 3 && value.colors.every(isHex)
    ? value.colors.map((color, index) => normalizeColor(color, base.colors[index])) as [string, string, string] : base.colors;
  return { enabled: isBool(value.enabled) ? value.enabled : base.enabled, periods, colors };
}

function mergeSupertrend(raw: unknown, base: SupertrendSettings): SupertrendSettings {
  const value = (raw ?? {}) as Partial<SupertrendSettings>;
  return {
    enabled: isBool(value.enabled) ? value.enabled : base.enabled,
    period: isPosInt(value.period) ? value.period : base.period,
    multiplier: typeof value.multiplier === "number" && value.multiplier > 0 && value.multiplier <= 50 ? value.multiplier : base.multiplier,
    upColor: normalizeColor(value.upColor, base.upColor),
    downColor: normalizeColor(value.downColor, base.downColor),
    fillUpColor: normalizeColor(value.fillUpColor, base.fillUpColor),
    fillDownColor: normalizeColor(value.fillDownColor, base.fillDownColor),
    fillOpacity: isOpacity(value.fillOpacity) ? value.fillOpacity : base.fillOpacity,
  };
}

function mergeBoll(raw: unknown): BollSettings {
  const base = DEFAULT_INDICATORS.boll;
  const value = (raw ?? {}) as Partial<BollSettings>;
  return {
    enabled: isBool(value.enabled) ? value.enabled : base.enabled,
    period: isPosInt(value.period) ? value.period : base.period,
    multiplier: typeof value.multiplier === "number" && value.multiplier > 0 && value.multiplier <= 50 ? value.multiplier : base.multiplier,
    upColor: normalizeColor(value.upColor, base.upColor),
    midColor: normalizeColor(value.midColor, base.midColor),
    lowColor: normalizeColor(value.lowColor, base.lowColor),
  };
}

function mergeMacd(raw: unknown): MacdSettings {
  const base = DEFAULT_INDICATORS.macd;
  const value = (raw ?? {}) as Partial<MacdSettings>;
  return {
    enabled: isBool(value.enabled) ? value.enabled : base.enabled,
    fast: isPosInt(value.fast) ? value.fast : base.fast,
    slow: isPosInt(value.slow) ? value.slow : base.slow,
    signal: isPosInt(value.signal) ? value.signal : base.signal,
    difColor: normalizeColor(value.difColor, base.difColor),
    deaColor: normalizeColor(value.deaColor, base.deaColor),
    upColor: normalizeColor(value.upColor, base.upColor),
    downColor: normalizeColor(value.downColor, base.downColor),
  };
}

function mergeStoch(raw: unknown): StochSettings {
  const base = DEFAULT_INDICATORS.stoch;
  const value = (raw ?? {}) as Partial<StochSettings>;
  return {
    enabled: isBool(value.enabled) ? value.enabled : base.enabled,
    rsi: isPosInt(value.rsi) ? value.rsi : base.rsi,
    stoch: isPosInt(value.stoch) ? value.stoch : base.stoch,
    k: isPosInt(value.k) ? value.k : base.k,
    d: isPosInt(value.d) ? value.d : base.d,
    kColor: normalizeColor(value.kColor, base.kColor),
    dColor: normalizeColor(value.dColor, base.dColor),
  };
}

function mergeKdj(raw: unknown): KdjSettings {
  const base = DEFAULT_INDICATORS.kdj;
  const value = (raw ?? {}) as Partial<KdjSettings>;
  return {
    enabled: isBool(value.enabled) ? value.enabled : base.enabled,
    period: isPosInt(value.period) ? value.period : base.period,
    k: isPosInt(value.k) ? value.k : base.k,
    d: isPosInt(value.d) ? value.d : base.d,
    kColor: normalizeColor(value.kColor, base.kColor),
    dColor: normalizeColor(value.dColor, base.dColor),
    jColor: normalizeColor(value.jColor, base.jColor),
  };
}

function mergePivots(raw: unknown): PivotPaneSettings {
  const base = DEFAULT_INDICATORS.pivots;
  const value = (raw ?? {}) as Partial<PivotPaneSettings>;
  return { enabled: isBool(value.enabled) ? value.enabled : base.enabled };
}

/** Lenient merge so partial or legacy stored values fall back to iOS defaults per field. */
export function mergeIndicatorSettings(raw: unknown): IndicatorSettings {
  const value = (raw ?? {}) as Partial<IndicatorSettings>;
  const supertrend = mergeSupertrend(value.supertrend, DEFAULT_INDICATORS.supertrend);
  const supertrend3 = mergeSupertrend(value.supertrend3, DEFAULT_INDICATORS.supertrend3);
  return {
    ema: mergeEma(value.ema),
    supertrend: { ...supertrend, enabled: supertrend.enabled && !supertrend3.enabled },
    supertrend3,
    boll: mergeBoll(value.boll),
    macd: mergeMacd(value.macd),
    stoch: mergeStoch(value.stoch),
    kdj: mergeKdj(value.kdj),
    pivots: mergePivots(value.pivots),
  };
}
