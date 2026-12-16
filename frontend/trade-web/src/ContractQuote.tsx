import type { Ticker24h } from "./lib/binance";
import { priceScaleFormatter } from "./lib/priceFormat";
import "./contract-quote.css";

const amount = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const price = (value: number) => value > 0 && Number.isFinite(value) ? priceScaleFormatter(value) : "—";

export default function ContractQuote({ symbol, ticker }: { symbol: string; ticker?: Ticker24h }) {
  const { lastPrice = 0, lowPrice = 0, highPrice = 0, quoteVolume = 0, priceChangePercent: change = NaN } = ticker ?? {};
  const showChange = lastPrice > 0 && Number.isFinite(change);
  const tone = change > 0 ? "positive" : change < 0 ? "negative" : "";
  const position = lowPrice > 0 && highPrice > lowPrice && lastPrice > 0
    ? Math.min(100, Math.max(0, 100 * (lastPrice - lowPrice) / (highPrice - lowPrice))) : null;

  return <section className="contract-quote" aria-label="当前价格与涨跌">
    <header><h2>{symbol.replace(/USDT$/, "")}<small> / USDT</small></h2><span>永续</span></header>
    <div className="contract-price">
      <strong aria-label="当前价格">{price(lastPrice)}</strong>
      <span className={showChange ? tone : ""}>{showChange ? (change > 0 ? "+" : "") + change.toFixed(2) + "%" : "—"}</span>
    </div>
    <div className="contract-stat"><span>24h 最低</span><span>最高</span></div>
    <div className="contract-range" aria-hidden="true">{position !== null && <i style={{ left: position + "%" }} />}</div>
    <div className="contract-stat"><b>{price(lowPrice)}</b><b>{price(highPrice)}</b></div>
    <div className="contract-stat contract-turnover">24h 成交额<b>{quoteVolume > 0 ? amount.format(quoteVolume) + " USDT" : "—"}</b></div>
  </section>;
}
