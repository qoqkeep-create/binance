import { getMarketDailyRanges, getMarketGroups, type MarketRow } from "../src/lib/binance.js";
import { MARKET_GROUPS, filterExcludedMarkets, rankNearDailyExtreme } from "../src/lib/marketGroups.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function equal(actual: unknown, expected: unknown, message: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${message}: ${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}

const originalFetch = globalThis.fetch;
let symbols = ["BTCUSDT", "ETHUSDT", "1000SHIBUSDT", "LOWUSDT", "UNKNOWNUSDT", "INVALIDUSDT", "STALEUSDT"];
let caps: Record<string, string> = { BTCUSDT: "1000000", ETHUSDT: "500000", "1000SHIBUSDT": "20000", LOWUSDT: "1", UNKNOWNUSDT: "0", INVALIDUSDT: "NaN", STALEUSDT: "0" };
let tickerSymbols = symbols.slice(0, -1).concat("DELISTEDUSDT");
const calls: string[] = [];
globalThis.fetch = async (input) => {
  const url = String(input);
  calls.push(url);
  if (url.endsWith("/daily-ranges")) return Response.json({ code: 200, data: { ranges: { BTCUSDT: { high: "100", low: "20" } } } });
  const data = url.endsWith("/symbols")
    ? { quoteAsset: "USDT", symbols, marketCaps: caps, marketCapsUpdatedAt: "2026-11-30T00:00:00Z" }
    : { tickers: tickerSymbols.map((symbol, index) => ({ symbol, lastPrice: "1", priceChangePercent24h: "2", quoteVolume24h: String((index + 1) * 10000) })) };
  return Response.json({ code: 200, data });
};

try {
  const markets = await getMarketGroups();
  equal(calls.sort(), ["/api/market/symbols", "/api/market/tickers"], "ranking must reuse the local catalog and ticker requests once each");
  equal(markets.top20.map((row) => row.symbol), ["BTCUSDT", "ETHUSDT", "1000SHIBUSDT", "LOWUSDT"], "market-cap order must win over the opposite volume order without filling unknown caps");
  equal(markets.top20.map((row) => row.rank), [1, 2, 3, 4], "market-cap ranks must follow the validated catalog order");
  assert(markets.top20[2].marketCap === 20000, "bundled contracts must retain the underlying coin cap without applying their quantity multiplier");
  assert(markets.all[0].symbol === "INVALIDUSDT", "all-markets volume ordering remains available independently of the cap ranking");
  assert(!markets.all.some((row) => row.symbol === "DELISTEDUSDT"), "inactive contracts must not return through stale ticker data");

  symbols = Array.from({ length: 24 }, (_, index) => `COIN${index}USDT`);
  tickerSymbols = [...symbols].reverse();
  caps = Object.fromEntries(symbols.map((symbol, index) => [symbol, String(1000000 - index)]));
  const complete = await getMarketGroups();
  equal(complete.top20.map((row) => row.symbol), symbols.slice(0, 20), "the cutoff is twenty ranked active contracts, regardless of ticker order");
  const eligible = filterExcludedMarkets(complete, new Set([symbols[0], symbols[3]]));
  equal(eligible.top20.map((row) => row.symbol), symbols.filter((_, index) => index !== 0 && index !== 3).slice(0, 20), "cap ranking fills vacancies after account exclusions");
  equal(eligible.all.length, 22, "market filters only receive eligible contracts");
  equal(filterExcludedMarkets(complete, new Set(symbols)), { all: [], top20: [] }, "all markets can be excluded");

  caps = {};
  const unavailable = await getMarketGroups();
  equal(unavailable.top20, [], "missing capitalization snapshots must never be presented as a volume-based cap ranking");
  assert(unavailable.all.length === 24, "missing cap data must keep other market lists available");
  equal((await getMarketDailyRanges(new AbortController().signal)).ranges.BTCUSDT, { high: "100", low: "20" }, "daily extremes use the shared market endpoint");
} finally {
  globalThis.fetch = originalFetch;
}

equal(MARKET_GROUPS.map(([, label]) => label), ["自选", "市值前 20", "涨幅榜", "跌幅榜", "顶部", "底部"], "market group order");
const row = (symbol: string, lastPrice: number): MarketRow => ({ symbol, baseAsset: symbol, lastPrice, priceChangePercent: 0, quoteVolume: 0, lowPrice: 0, highPrice: 0, volume: 0 });
const quotes = [row("LIMIT", 95), row("NEAR", 99), row("BREAK", 102), row("OUT", 94.99), row("MISS", 100), row("LOW", 21), row("BELOW", 19), row("ZERO", 0), row("OVERLAP", 20.6)];
const ranges = Object.fromEntries(quotes.filter(({ symbol }) => symbol !== "MISS").map(({ symbol }) => [symbol, { high: symbol === "OVERLAP" ? "21" : "100", low: "20" }]));
equal(rankNearDailyExtreme(quotes, ranges, "nearHigh").map(({ symbol }) => symbol), ["BREAK", "NEAR", "OVERLAP", "LIMIT"], "top includes the 5% boundary, breakouts and valid bounds in distance order");
equal(rankNearDailyExtreme(quotes, ranges, "nearLow").map(({ symbol }) => symbol), ["BELOW", "OVERLAP", "LOW"], "bottom includes the 5% boundary and can share a contract with the top group");

console.log("market ranking: catalog capitalization, volume separation, bundles, missing data and top-20 cutoff passed");
