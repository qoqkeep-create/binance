import type { SignalRow } from "./lib/signals";

export default function SignalContractLabel({ row }: { row: SignalRow }) {
  return <span className="signal-market-contract">
    <strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong>
    <span className="signal-market-touch">{row.touch_levels?.map((level) => `EMA${level}`).join(" · ")}</span>
  </span>;
}
