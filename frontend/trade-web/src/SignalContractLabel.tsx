import { EMA55_TOUCH_TYPE, EMA55_COLOR, type SignalRow } from "./lib/signals";

export default function SignalContractLabel({ row }: { row: SignalRow }) {
  return <span className="signal-market-contract">
    <strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong>
    {row.signal_type === EMA55_TOUCH_TYPE
      ? <span className="signal-market-rule"><span style={{ color: EMA55_COLOR }} aria-hidden="true">{row.direction === "long" ? "▲" : "▼"}</span> {row.direction === "long" ? "死叉 · 做多" : "金叉 · 做空"}</span>
      : <span className="signal-market-rule">{row.direction === "long" ? "上穿 · 做多" : "下穿 · 做空"}</span>}
  </span>;
}
