/** Exchange symbol as returned by the USDT perpetual catalog. */
export function isUsdtMarketSymbol(value: unknown): value is string {
  return typeof value === "string"
    && value.endsWith("USDT")
    && value.length > 4
    && [...value].length <= 32
    && value === value.toUpperCase()
    && !/[^\p{L}\p{N}]/u.test(value);
}
