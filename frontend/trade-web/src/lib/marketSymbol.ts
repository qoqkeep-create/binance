export const MAX_EXCLUDED_SYMBOLS = 100;
export const EMPTY_EXCLUDED_SYMBOLS: string[] = [];

/** Exchange symbol as returned by the USDT perpetual catalog. */
export function isUsdtMarketSymbol(value: unknown): value is string {
  return typeof value === "string"
    && value.endsWith("USDT")
    && value.length > 4
    && [...value].length <= 32
    && value === value.toUpperCase()
    && !/[^\p{L}\p{N}]/u.test(value);
}

export function isExcludedSymbolList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_EXCLUDED_SYMBOLS && value.every(isUsdtMarketSymbol);
}
