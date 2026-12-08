export type SiteProvider = "binance" | "bitget";

export function getSiteProvider(): SiteProvider {
  if (typeof document !== "undefined" && document.documentElement?.dataset?.provider === "bitget") {
    return "bitget";
  }
  return import.meta.env.VITE_MARKET_PROVIDER === "bitget" ? "bitget" : "binance";
}

export function isBitgetSite(): boolean {
  return getSiteProvider() === "bitget";
}
