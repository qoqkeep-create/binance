export const AI_GEM_URL_STORAGE_KEY = "trade-web.aiAnalyzeGemUrl";
export const DEFAULT_AI_GEM_URL = "https://gemini.google.com/app/022e2696f8391f52";

export function normalizeGeminiGemUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname.toLowerCase() !== "gemini.google.com") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function readAiGemUrl(): string {
  try {
    const saved = window.localStorage.getItem(AI_GEM_URL_STORAGE_KEY) ?? "";
    return normalizeGeminiGemUrl(saved) ?? DEFAULT_AI_GEM_URL;
  } catch {
    return DEFAULT_AI_GEM_URL;
  }
}

export function writeAiGemUrl(url: string): void {
  try {
    const normalized = normalizeGeminiGemUrl(url);
    if (normalized) window.localStorage.setItem(AI_GEM_URL_STORAGE_KEY, normalized);
    else window.localStorage.removeItem(AI_GEM_URL_STORAGE_KEY);
  } catch {
    /* ignore storage errors */
  }
}
