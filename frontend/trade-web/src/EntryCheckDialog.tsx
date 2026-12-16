import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { usePreference } from "./AccountProvider";
import { useIndicatorCandles } from "./IndicatorCandles";
import { evaluateEntry, readEntryIndicators, type EntryPeriod } from "./lib/entryIndicatorGuard";
import { mergeIndicatorSettings } from "./lib/indicatorSettings";
import { priceScaleFormatter } from "./lib/priceFormat";
import { formatMacdValue, formatStochRsi, STOCH_PERIODS } from "./lib/stochOverview";

type Props = {
  symbol: string;
  checkedPeriod: EntryPeriod | null;
  direction: "long" | "short" | null;
  onCancel: () => void;
  onConfirm: (period: EntryPeriod) => void;
};

function price(value: number | null) {
  return value === null ? "—" : priceScaleFormatter(value);
}

export default function EntryCheckDialog({ symbol, checkedPeriod, direction, onCancel, onConfirm }: Props) {
  const [chart] = usePreference<{ interval: string; indicators?: unknown }>("chart", { interval: "15m" });
  const [period, select] = useState<EntryPeriod>(() =>
    checkedPeriod ?? STOCH_PERIODS.find(value => value === chart.interval) ?? "15m");
  const { symbol: source, bars, now, loading } = useIndicatorCandles();
  const pending = loading || source !== symbol;
  const candles = pending ? undefined : bars[period];
  const values = useMemo(() => readEntryIndicators(period, candles ?? [], mergeIndicatorSettings(chart.indicators), now),
    [period, candles, chart.indicators, now]);
  const { ema21, ema55, ema144, k, d, macd } = values;
  const { vs55, vs144, alignment, macdState, zone, scores, total } = evaluateEntry(values);
  const status = pending ? "正在同步行情…" : !total ? "连续行情不足，暂不计算总分" : "实时 · 含未收盘 K 线";
  const rows = [
    { name: "EMA 三线", result: alignment, points: scores.alignment,
      detail: `21 · ${price(ema21)}　55 · ${price(ema55)}　144 · ${price(ema144)}` },
    { name: `EMA21 ${vs55 ?? "—"} EMA55`, points: scores.vs55 },
    { name: `EMA21 ${vs144 ?? "—"} EMA144`, points: scores.vs144 },
    { name: "MACD", result: macdState, points: scores.macd,
      detail: `DIF ${formatMacdValue(macd.dif)}　DEA ${formatMacdValue(macd.dea)}` },
    { name: "StochRSI", result: zone === "low" ? "超卖" : zone === "high" ? "超买" : zone ? "中性" : "—",
      points: scores.stoch, detail: `%K ${formatStochRsi(k, 1)}　%D ${formatStochRsi(d, 1)}` },
  ];
  return <div className="pg-confirm-backdrop trade-checklist-backdrop">
    <div className="pg-confirm trade-checklist-dialog" role="dialog" aria-modal="false" aria-label="开仓信息校验">
      <header>
        <strong>开仓信息校验 <small>{symbol}</small></strong>
        <button type="button" aria-label="关闭" onClick={onCancel}><X size={15} /></button>
      </header>
      <div className="trade-checklist-body">
        <div className="trade-checklist-tf-group" role="group" aria-label="开单周期">
          {STOCH_PERIODS.map(value => <button type="button" key={value} aria-pressed={period === value}
            onClick={() => select(value)}>{value}</button>)}
        </div>
        <table className="entry-scores" aria-label="开仓条件评分" data-direction={direction}>
          <thead><tr>
            <th scope="col"><span role="status">{status}</span></th>
            <th scope="col">做多</th><th scope="col">做空</th>
          </tr></thead>
          <tbody>{rows.map(({ name, result, detail, points }) =>
            <tr key={name}>
              <th scope="row">{name}{result && <strong>{result}</strong>}{detail && <small>{detail}</small>}</th>
              <td>{points?.long ?? "—"}</td><td>{points?.short ?? "—"}</td>
            </tr>)}</tbody>
          <tfoot><tr>
            <th scope="row">条件得分 <small>满分 100</small></th>
            <td>{total?.long ?? "—"}</td><td>{total?.short ?? "—"}</td>
          </tr></tfoot>
        </table>
        <dl className="entry-score-note">
          <dt>EMA</dt><dd>两组均线比较各 15 分，三线完整排列再加 10 分。</dd>
          <dt>MACD</dt><dd>水上死叉做多、水下金叉做空各 30 分，换到另一侧减半。</dd>
          <dt>StochRSI</dt><dd>%K 低于 20 做多得 30 分，高于 80 做空得 30 分，中性各 15 分。</dd>
        </dl>
      </div>
      <footer>
        <button type="button" onClick={onCancel}>取消</button>
        <button type="button" className="is-long" onClick={() => onConfirm(period)}>确定</button>
      </footer>
    </div>
  </div>;
}
