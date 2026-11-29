export interface RgbColor {
  r: number;
  g: number;
  b: number;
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
