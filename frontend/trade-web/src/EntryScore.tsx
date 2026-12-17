import { useMemo } from "react";
import { ChevronRight, X } from "lucide-react";
import { usePreference } from "./AccountProvider";
import { useDailyEntryCandles, useIndicatorCandles } from "./IndicatorCandles";
import { evaluateEntry, readEntryIndicators, type EntryDirection, type EntrySelection } from "./lib/entryIndicatorGuard";
import { mergeIndicatorSettings } from "./lib/indicatorSettings";
import { priceScaleFormatter } from "./lib/priceFormat";
import { formatMacdValue, formatStochRsi, INDICATOR_PERIODS } from "./lib/stochOverview";

type Props = {
  symbol: string;
  selection: EntrySelection;
  orderDirection: EntryDirection | null;
  open: boolean;
  onOpen: () => void;
  onChange: (selection: EntrySelection) => void;
  onCancel: () => void;
  onConfirm: () => void;
};

const labels = { long: "做多", short: "做空" };
function price(value: number | null) {
  return value === null ? "—" : priceScaleFormatter(value);
}

export default function EntryScore({ symbol, selection, orderDirection, open, onOpen, onChange, onCancel, onConfirm }: Props) {
  const { period, direction } = selection;
  const [chart] = usePreference<{ indicators?: unknown }>("chart", {});
  const intraday = useIndicatorCandles();
  const daily = useDailyEntryCandles(symbol, period === "1d" && intraday.symbol === symbol);
  const { symbol: source, bars, now, loading } = period === "1d" ? daily : intraday;
  const pending = loading || source !== symbol;
  const candles = pending ? undefined : bars[period];
  const values = useMemo(() => readEntryIndicators(period, candles ?? [], mergeIndicatorSettings(chart.indicators), now),
    [period, candles, chart.indicators, now]);
  const result = evaluateEntry(values, direction);
  const trigger = <button type="button" className="trade-checklist-row" data-direction={direction}
    aria-expanded={open} aria-haspopup="dialog" onClick={onOpen}>
    <span>开仓信息得分：<strong>{result.total ?? "—"}</strong></span>
    <span className="trade-checklist-status">{labels[direction]} · {period}<ChevronRight size={14} aria-hidden /></span>
  </button>;
  if (!open) return trigger;

  const { ema21, ema55, ema144, k, d, macd } = values;
  const { emaMatch, relation, macdState, zone, scores, total } = result;
  const emaLabel = emaMatch === null ? "—" : emaMatch === "none" ? "未满足条件"
    : emaMatch === "both" ? `EMA21 ${relation} EMA55 且 EMA21 ${relation} EMA144`
    : `仅 EMA21 ${relation} EMA${emaMatch}`;
  const status = pending ? "正在同步行情…" : total === null ? "连续行情不足，暂不计算总分" : "实时 · 含未收盘 K 线";
  const rows = [
    { name: "EMA", result: emaLabel, points: scores.ema,
      detail: `21 · ${price(ema21)}　55 · ${price(ema55)}　144 · ${price(ema144)}` },
    { name: "MACD", result: macdState, points: scores.macd,
      detail: `DIF ${formatMacdValue(macd.dif)}　DEA ${formatMacdValue(macd.dea)}` },
    { name: "StochRSI", result: zone === "low" ? "超卖" : zone === "high" ? "超买" : zone ? "中性" : "—",
      points: scores.stoch, detail: `%K ${formatStochRsi(k, 1)}　%D ${formatStochRsi(d, 1)}` },
  ];
  const long = direction === "long";
  return <>{trigger}
    <div className="pg-confirm-backdrop trade-checklist-backdrop">
      <div className="pg-confirm trade-checklist-dialog" role="dialog" aria-modal="false" aria-label="开仓信息校验"
        data-direction={direction}>
        <header>
          <strong>开仓信息校验 <small>{symbol}</small></strong>
          <button type="button" aria-label="关闭" onClick={onCancel}><X size={15} /></button>
        </header>
        <div className="trade-checklist-body">
          <div className="entry-direction" role="group" aria-label="评分方向">
            {(["long", "short"] as const).map(side => <button type="button" key={side} aria-pressed={direction === side}
              onClick={() => onChange({ period, direction: side })}>{labels[side]}</button>)}
          </div>
          <div className="trade-checklist-tf-group" role="group" aria-label="开单周期">
            {INDICATOR_PERIODS.map(value => <button type="button" key={value} aria-pressed={period === value}
              onClick={() => onChange({ period: value, direction })}>{value}</button>)}
          </div>
          <table className="entry-scores" aria-label="开仓条件评分">
            <thead><tr>
              <th scope="col"><span role="status">{status}</span></th>
              <th scope="col">{labels[direction]}得分</th>
            </tr></thead>
            <tbody>{rows.map(({ name, result, detail, points }) =>
              <tr key={name}>
                <th scope="row">{name}<strong>{result}</strong><small>{detail}</small></th>
                <td>{points ?? "—"}</td>
              </tr>)}</tbody>
            <tfoot><tr>
              <th scope="row">开仓信息得分 <small>满分 100</small></th>
              <td>{total ?? "—"}</td>
            </tr></tfoot>
          </table>
          <dl className="entry-score-note">
            <dt>EMA</dt><dd>EMA21 {long ? "高于" : "低于"}一条均线得 15 分，同时{long ? "高于" : "低于"}两条得 40 分。</dd>
            <dt>MACD</dt><dd>{long ? "水上死叉 30 分，水下死叉 15 分。" : "水下金叉 30 分，水上金叉 15 分。"}</dd>
            <dt>StochRSI</dt><dd>%K {long ? "低于 20" : "高于 80"} 得 30 分，20 至 80 得 15 分。</dd>
          </dl>
          {orderDirection && orderDirection !== direction &&
            <p className="entry-direction-warning">当前止损价对应{orderDirection === "long" ? "开多" : "开空"}。方向切换仅影响评分。</p>}
        </div>
        <footer>
          <button type="button" onClick={onCancel}>取消</button>
          <button type="button" className="is-long" onClick={onConfirm}>确定</button>
        </footer>
      </div>
    </div>
  </>;
}
