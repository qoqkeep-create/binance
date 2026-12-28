import { ALIGN_MOMENTUM_COLOR, ALIGN_MOMENTUM_TYPE, ST_FLIP_DUAL_TYPE, ST_FLIP_TYPE, signalRule, DAILY_TOUCH_TYPE, EMA55_TOUCH_TYPE, EMA55_COLOR, type SignalRow } from "./lib/signals";

export default function SignalContractLabel({ row }: { row: SignalRow }) {
  const isUsdt = row.symbol.endsWith("USDT");
  return <span className="signal-market-contract">
    <strong>{isUsdt ? row.symbol.replace(/USDT$/, "") : row.symbol}{isUsdt && <small>/USDT</small>}</strong>
    {row.signal_type === ALIGN_MOMENTUM_TYPE
      ? <span className="signal-market-rule">
          <span style={{ color: ALIGN_MOMENTUM_COLOR }} aria-hidden="true">{row.direction === "long" ? "▲" : "▼"}</span>
          {" "}1H 排列 · {row.direction === "long" ? "死叉做多" : "金叉做空"}
        </span>
      : row.signal_type === DAILY_TOUCH_TYPE || row.signal_type === ST_FLIP_TYPE || row.signal_type === ST_FLIP_DUAL_TYPE
      ? <span className="signal-market-rule">
          <span style={{ color: signalRule(row.signal_type).color }} aria-hidden="true">{row.direction === "long" ? "▲" : "▼"}</span>
          {" "}{row.signal_type === ST_FLIP_DUAL_TYPE ? "ST6 双触" : row.signal_type === ST_FLIP_TYPE ? "ST6 首触" : "日线双触"} · {row.direction === "long" ? "做多" : "做空"}
        </span>
      : row.signal_type === EMA55_TOUCH_TYPE
      ? <span className="signal-market-rule">
          <span style={{ color: EMA55_COLOR }} aria-hidden="true">{row.direction === "long" ? "▲" : "▼"}</span>
          {" "}{row.direction === "long" ? "死叉做多" : "金叉做空"} · {row.touch_levels?.join("/") ?? row.level}
        </span>
      : <span className="signal-market-rule">{row.direction === "long" ? "上穿 · 做多" : "下穿 · 做空"}</span>}
  </span>;
}
