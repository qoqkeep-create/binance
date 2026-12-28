export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

export function normalizeHex(value: string): string | null {
  const trimmed = value.trim();
  const candidate = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return /^#[0-9a-fA-F]{6}$/.test(candidate) ? candidate.toUpperCase() : null;
}

export function hexToRgb(value: string): RgbColor | null {
  const hex = normalizeHex(value);
  if (!hex) return null;
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string | null {
  const channels = [r, g, b];
  if (!channels.every((channel) => Number.isInteger(channel) && channel >= 0 && channel <= 255)) return null;
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function parseRgbDraft(value: { r: string; g: string; b: string }): RgbColor | null {
  const channels = [value.r, value.g, value.b].map((channel) => channel.trim());
  if (!channels.every((channel) => /^\d{1,3}$/.test(channel))) return null;
  const [r, g, b] = channels.map(Number);
  return rgbToHex({ r, g, b }) ? { r, g, b } : null;
}

export function hexToHsv(value: string): HsvColor | null {
  const rgb = hexToRgb(value);
  if (!rgb) return null;
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : delta / max * 100, v: max * 100 };
}

export function hsvToHex({ h, s, v }: HsvColor): string {
  const hue = ((h % 360) + 360) % 360;
  const saturation = Math.max(0, Math.min(100, s)) / 100;
  const value = Math.max(0, Math.min(100, v)) / 100;
  const chroma = value * saturation;
  const x = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
  const m = value - chroma;
  const [r1, g1, b1] = hue < 60 ? [chroma, x, 0] : hue < 120 ? [x, chroma, 0] : hue < 180 ? [0, chroma, x] : hue < 240 ? [0, x, chroma] : hue < 300 ? [x, 0, chroma] : [chroma, 0, x];
  return rgbToHex({ r: Math.round((r1 + m) * 255), g: Math.round((g1 + m) * 255), b: Math.round((b1 + m) * 255) }) ?? "#000000";
}

const srgbToLinear = (channel: number): number => {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export function relativeLuminance({ r, g, b }: RgbColor): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(a: RgbColor, b: RgbColor): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const DARK_CHART_BG: RgbColor = { r: 33, g: 39, b: 49 };   // #212731
const LIGHT_CHART_BG: RgbColor = { r: 255, g: 255, b: 255 }; // #FFFFFF
const LIGHT_MIX_TARGET: RgbColor = { r: 255, g: 255, b: 255 };
const DARK_MIX_TARGET: RgbColor = { r: 20, g: 22, b: 26 };

const mixRgb = (from: RgbColor, to: RgbColor, t: number): RgbColor => ({
  r: Math.round(from.r + (to.r - from.r) * t),
  g: Math.round(from.g + (to.g - from.g) * t),
  b: Math.round(from.b + (to.b - from.b) * t),
});

/**
 * 保证副图左上角图例文字在暗色（深灰）画布上为高对比亮色、在亮色（白色）画布上为高对比深色，
 * 同时保留各指标线条的原始色相辨识度。
 */
export function paneLegendTextColor(color: string, theme: "dark" | "light"): string {
  const rgb = hexToRgb(color);
  if (!rgb) return theme === "light" ? "#181A20" : "#EEF0F3";
  const bg = theme === "light" ? LIGHT_CHART_BG : DARK_CHART_BG;
  const minContrast = theme === "light" ? 5.5 : 6.5;
  if (contrastRatio(rgb, bg) >= minContrast) return normalizeHex(color) ?? color;
  const target = theme === "light" ? DARK_MIX_TARGET : LIGHT_MIX_TARGET;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i += 1) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(mixRgb(rgb, target, mid), bg) >= minContrast) hi = mid;
    else lo = mid;
  }
  return rgbToHex(mixRgb(rgb, target, hi)) ?? (theme === "light" ? "#181A20" : "#EEF0F3");
}
