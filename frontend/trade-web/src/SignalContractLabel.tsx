import { MULTIFRAME_TYPE, type SignalRow } from "./lib/signals";

export default function SignalContractLabel({ row }: { row: SignalRow }) {
  return <span className="signal-market-contract">
    <strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong>
    <span className="signal-market-touch">{row.signal_type === MULTIFRAME_TYPE
      ? "EMA55 回踩" : row.touch_levels?.map((level) => `EMA${level}`).join(" · ")}</span>
  </span>;
}
