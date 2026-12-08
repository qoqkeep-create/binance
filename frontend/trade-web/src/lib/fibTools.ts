export type FibLineStyle = "solid" | "dashed" | "dotted";
export type FibExtendMode = "none" | "left" | "right" | "both";

export interface FibLevelConfig {
  id: string;
  value: number;
  enabled: boolean;
  color: string;
}

export interface FibStyleSettings {
  showTrendLine: boolean;
  trendLineColor: string;
  trendLineWidth: number;
  trendLineStyle: FibLineStyle;
  levelLineStyle: FibLineStyle;
  levelLineWidth: number;
  extendMode: FibExtendMode;
  levels: FibLevelConfig[];
  useSingleColor: boolean;
  singleColor: string;
  showBackground: boolean;
  backgroundOpacity: number;
  showPrices: boolean;
  reverse: boolean;
}

export interface FibTool {
  id: string;
  startTime: number;
  startPrice: number;
  endTime: number;
  endPrice: number;
  style: FibStyleSettings;
  createdAt: number;
}

export interface FibTemplate {
  id: string;
  name: string;
  style: FibStyleSettings;
}

export interface ComputedFibLevel {
  id: string;
  value: number;
  price: number;
  color: string;
}

export interface ComputedFibBand {
  fromValue: number;
  toValue: number;
  fromPrice: number;
  toPrice: number;
  color: string;
}

// 24 个分档按 TradingView 样式设置双列顺序排列（12 行 × 2 列）。
export const DEFAULT_FIB_LEVELS: readonly FibLevelConfig[] = [
  { id: "l-0", value: 0, enabled: true, color: "#787B86" },
  { id: "l-0236", value: 0.236, enabled: true, color: "#F23645" },
  { id: "l-0382", value: 0.382, enabled: true, color: "#FF9800" },
  { id: "l-05", value: 0.5, enabled: true, color: "#4CAF50" },
  { id: "l-0618", value: 0.618, enabled: true, color: "#089981" },
  { id: "l-0786", value: 0.786, enabled: true, color: "#00BCD4" },
  { id: "l-1", value: 1, enabled: true, color: "#787B86" },
  { id: "l-1618", value: 1.618, enabled: true, color: "#2962FF" },
  { id: "l-2618", value: 2.618, enabled: true, color: "#F23645" },
  { id: "l-3618", value: 3.618, enabled: true, color: "#9C27B0" },
  { id: "l-4236", value: 4.236, enabled: true, color: "#E91E63" },
  { id: "l-1272", value: 1.272, enabled: true, color: "#FF9800" },
  { id: "l-1414", value: 1.414, enabled: true, color: "#F23645" },
  { id: "l-2272", value: 2.272, enabled: false, color: "#FF9800" },
  { id: "l-2414", value: 2.414, enabled: false, color: "#4CAF50" },
  { id: "l-2", value: 2, enabled: false, color: "#089981" },
  { id: "l-3", value: 3, enabled: false, color: "#00BCD4" },
  { id: "l-3272", value: 3.272, enabled: false, color: "#787B86" },
  { id: "l-3414", value: 3.414, enabled: false, color: "#2962FF" },
  { id: "l-4", value: 4, enabled: false, color: "#F23645" },
  { id: "l-4272", value: 4.272, enabled: false, color: "#9C27B0" },
  { id: "l-4414", value: 4.414, enabled: false, color: "#E91E63" },
  { id: "l-4618", value: 4.618, enabled: false, color: "#FF9800" },
  { id: "l-4764", value: 4.764, enabled: false, color: "#089981" },
];

export const FIB_COLOR_SWATCHES: readonly string[] = [
  "#787B86", "#F23645", "#FF9800", "#4CAF50", "#089981", "#00BCD4",
  "#2962FF", "#9C27B0", "#E91E63", "#F5B942", "#00D2E6", "#FFFFFF",
];

export function createDefaultFibStyle(): FibStyleSettings {
  return {
    showTrendLine: true,
    trendLineColor: "#787B86",
    trendLineWidth: 1,
    trendLineStyle: "dashed",
    levelLineStyle: "solid",
    levelLineWidth: 1,
    extendMode: "none",
    levels: DEFAULT_FIB_LEVELS.map((level) => ({ ...level })),
    useSingleColor: false,
    singleColor: "#2962FF",
    showBackground: true,
    backgroundOpacity: 0.16,
    showPrices: true,
    reverse: false,
  };
}

export function cloneFibStyle(style: FibStyleSettings): FibStyleSettings {
  return {
    ...style,
    levels: style.levels.map((level) => ({ ...level })),
  };
}

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const validHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const validLineStyle = (value: unknown): value is FibLineStyle => value === "solid" || value === "dashed" || value === "dotted";
const validExtendMode = (value: unknown): value is FibExtendMode => value === "none" || value === "left" || value === "right" || value === "both";

export function normalizeFibStyle(raw: unknown): FibStyleSettings {
  const fallback = createDefaultFibStyle();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;
  const input = raw as Partial<FibStyleSettings>;
  const rawLevels = Array.isArray(input.levels) ? input.levels : null;
  const levels: FibLevelConfig[] = rawLevels && rawLevels.length === DEFAULT_FIB_LEVELS.length
    ? rawLevels.map((item, index) => {
      const def = DEFAULT_FIB_LEVELS[index];
      if (!item || typeof item !== "object") return { ...def };
      const row = item as Partial<FibLevelConfig>;
      return {
        id: typeof row.id === "string" && row.id ? row.id : def.id,
        value: finite(row.value) && row.value >= -10 && row.value <= 100 ? row.value : def.value,
        enabled: typeof row.enabled === "boolean" ? row.enabled : def.enabled,
        color: validHex(row.color) ? row.color : def.color,
      };
    })
    : fallback.levels;

  return {
    showTrendLine: typeof input.showTrendLine === "boolean" ? input.showTrendLine : fallback.showTrendLine,
    trendLineColor: validHex(input.trendLineColor) ? input.trendLineColor : fallback.trendLineColor,
    trendLineWidth: finite(input.trendLineWidth) && [1, 2, 3, 4].includes(input.trendLineWidth) ? input.trendLineWidth : fallback.trendLineWidth,
    trendLineStyle: validLineStyle(input.trendLineStyle) ? input.trendLineStyle : fallback.trendLineStyle,
    levelLineStyle: validLineStyle(input.levelLineStyle) ? input.levelLineStyle : fallback.levelLineStyle,
    levelLineWidth: finite(input.levelLineWidth) && [1, 2, 3, 4].includes(input.levelLineWidth) ? input.levelLineWidth : fallback.levelLineWidth,
    extendMode: validExtendMode(input.extendMode) ? input.extendMode : fallback.extendMode,
    levels,
    useSingleColor: typeof input.useSingleColor === "boolean" ? input.useSingleColor : fallback.useSingleColor,
    singleColor: validHex(input.singleColor) ? input.singleColor : fallback.singleColor,
    showBackground: typeof input.showBackground === "boolean" ? input.showBackground : fallback.showBackground,
    backgroundOpacity: finite(input.backgroundOpacity) ? Math.min(0.6, Math.max(0, input.backgroundOpacity)) : fallback.backgroundOpacity,
    showPrices: typeof input.showPrices === "boolean" ? input.showPrices : fallback.showPrices,
    reverse: typeof input.reverse === "boolean" ? input.reverse : fallback.reverse,
  };
}

export function isFibTool(value: unknown): value is FibTool {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Partial<FibTool>;
  return typeof item.id === "string" && item.id.length > 0 && item.id.length <= 80
    && finite(item.startTime) && finite(item.endTime)
    && finite(item.startPrice) && item.startPrice > 0
    && finite(item.endPrice) && item.endPrice > 0
    && finite(item.createdAt)
    && !!item.style && typeof item.style === "object";
}

export function sanitizeFibTool(raw: unknown): FibTool | null {
  if (!isFibTool(raw)) return null;
  return {
    id: raw.id,
    startTime: raw.startTime,
    startPrice: raw.startPrice,
    endTime: raw.endTime,
    endPrice: raw.endPrice,
    style: normalizeFibStyle(raw.style),
    createdAt: raw.createdAt,
  };
}

/**
 * TradingView Fib Retracement price formula:
 * - Default (reverse=false): Point 1 = level 1, Point 2 = level 0
 *   price(level) = endPrice + (startPrice - endPrice) * level
 * - Reversed (reverse=true): Point 1 = level 0, Point 2 = level 1
 *   price(level) = startPrice + (endPrice - startPrice) * level
 */
export function fibLevelPrice(startPrice: number, endPrice: number, level: number, reverse = false): number {
  const zeroPrice = reverse ? startPrice : endPrice;
  const onePrice = reverse ? endPrice : startPrice;
  return zeroPrice + (onePrice - zeroPrice) * level;
}

export function computeFibLevels(tool: Pick<FibTool, "startPrice" | "endPrice" | "style">): ComputedFibLevel[] {
  const { style } = tool;
  return style.levels
    .filter((level) => level.enabled && Number.isFinite(level.value))
    .map((level) => ({
      id: level.id,
      value: level.value,
      price: fibLevelPrice(tool.startPrice, tool.endPrice, level.value, style.reverse),
      color: style.useSingleColor ? style.singleColor : level.color,
    }))
    .sort((a, b) => a.value - b.value);
}

export function computeFibBands(levels: readonly ComputedFibLevel[]): ComputedFibBand[] {
  const bands: ComputedFibBand[] = [];
  for (let i = 0; i < levels.length - 1; i += 1) {
    const low = levels[i];
    const high = levels[i + 1];
    bands.push({
      fromValue: low.value,
      toValue: high.value,
      fromPrice: low.price,
      toPrice: high.price,
      color: high.color,
    });
  }
  return bands;
}

export function formatFibLevelValue(value: number): string {
  return String(Number(value.toFixed(4)));
}

export function hexToRgba(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return `rgba(120, 123, 134, ${alpha})`;
  const r = parseInt(m[1].slice(0, 2), 16);
  const g = parseInt(m[1].slice(2, 4), 16);
  const b = parseInt(m[1].slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
