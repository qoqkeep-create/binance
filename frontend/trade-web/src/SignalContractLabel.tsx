import { ST_FLIP_TYPE, signalRule, DAILY_TOUCH_TYPE, EMA55_TOUCH_TYPE, EMA55_COLOR, type SignalRow } from "./lib/signals";

export default function SignalContractLabel({ row }: { row: SignalRow }) {
  const both = row.level === 55 && row.ohlc && row.ema144 !== undefined
    && row.ohlc.low <= row.ema144 && row.ema144 <= row.ohlc.high;
  return <span className="signal-market-contract">
    <strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong>
    {row.signal_type === DAILY_TOUCH_TYPE || row.signal_type === ST_FLIP_TYPE
      ? <span className="signal-market-rule">
          <span style={{ color: signalRule(row.signal_type).color }} aria-hidden="true">{row.direction === "long" ? "▲" : "▼"}</span>
          {" "}{row.signal_type === ST_FLIP_TYPE ? "ST6 首触" : "日线双触"} · {row.direction === "long" ? "做多" : "做空"}
        </span>
      : row.signal_type === EMA55_TOUCH_TYPE
      ? <span className="signal-market-rule">
          <span style={{ color: EMA55_COLOR }} aria-hidden="true">{row.direction === "long" ? "▲" : "▼"}</span>
          {" "}{row.direction === "long" ? "死叉做多" : "金叉做空"} · {both ? "55/144" : row.level}
        </span>
      : <span className="signal-market-rule">{row.direction === "long" ? "上穿 · 做多" : "下穿 · 做空"}</span>}
  </span>;
}
