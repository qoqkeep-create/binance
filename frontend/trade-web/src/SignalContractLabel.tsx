import type { SignalRow } from "./lib/signals";

export default function SignalContractLabel({ row }: { row: SignalRow }) {
  return <span className="signal-market-contract">
    <strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong>
    <span className="signal-market-rule">{row.direction === "long" ? "上穿 · 做多" : "下穿 · 做空"}</span>
  </span>;
}
