import { memo, useMemo, useState, type Ref } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { useIndicatorCandles } from "./IndicatorCandles";
import { formatMacdValue, formatStochRsi } from "./lib/entryIndicatorGuard";
import type { ChartInterval } from "./lib/analysisIndicators";
import type { Candle } from "./lib/binance";
import type { IndicatorSettings } from "./lib/indicatorSettings";
import { histogramText, macdOutlook, readOverview, STOCH_PERIODS, stochZone, summarizeStoch } from "./lib/stochOverview";
import "./stoch-overview.css";

type OverviewProps = {
  settings: IndicatorSettings;
  interval: ChartInterval;
  dailyBars?: readonly Candle[];
};

export default memo(function StochOverview({ ref, ...props }: OverviewProps & { ref?: Ref<HTMLElement> }) {
  const [collapsed, setCollapsed] = useState(false);
  const action = collapsed ? "展开 StochRSI 和 MACD" : "收起 StochRSI 和 MACD";
  return <section ref={ref} className="stoch-overview" data-collapsed={collapsed} data-period={props.interval} aria-label="实时 StochRSI 与 MACD">
    <button type="button" className="overview-toggle" title={action} aria-label={action}
      aria-expanded={!collapsed} onClick={() => setCollapsed(value => !value)}>
      {collapsed ? <>Stochrsi &amp; MACD<ChevronDown size={16} aria-hidden /></> : <ChevronUp size={16} aria-hidden />}
    </button>
    {!collapsed && <OverviewReadings {...props} />}
  </section>;
});

function OverviewReadings({ settings, interval, dailyBars }: OverviewProps) {
  const { symbol, bars, loading, now } = useIndicatorCandles();
  const intraday = useMemo(() => STOCH_PERIODS.map((period) =>
    readOverview(period, bars[period] ?? [], settings, now)), [bars, settings, now]);
  // Reuse the open chart on 1d. The five-period consensus stays independent of the selected interval.
  const summary = summarizeStoch(intraday);
  const readings = interval === "1d"
    ? [...intraday, readOverview("1d", dailyBars?.slice(-300) ?? [], settings, now)]
    : intraday;
  const current = readings.findIndex(row => row.period === interval);
  const { stoch, macd } = settings;
  const outlooks = readings.map((row) => macdOutlook(row.macd));
  return <>
    <div className="stoch-heading">
      <strong>StochRSI</strong>
      <button type="button" aria-label="查看 StochRSI 判读规则" aria-describedby="stoch-rules">
        <Info size={13} aria-hidden="true" />
      </button>
      <div id="stoch-rules" role="tooltip">
        <strong>{symbol} · 实时值（{stoch.rsi}, {stoch.stoch}, {stoch.k}, {stoch.d}）</strong>
        <p>含未收盘 K 线，回看历史时仍显示最新值。</p>
        <p>按 3m 至 4h 五个周期的 %K 统计。低于 20 为超卖，观察反弹。高于 80 为超买，观察回落。两端同时出现时优先提示分歧。</p>
        <p>同侧达到 3 个周期提示看多或看空。仅 1–2 个周期时，优先提示 %K 上穿或下穿 %D。</p>
      </div>
      <span data-tone={loading ? "flat" : summary.direction}>{loading ? "正在同步…" : summary.label}</span>
    </div>
    <div className="overview-readings" style={{ gridTemplateColumns: `var(--label-width) repeat(${readings.length}, minmax(0, 1fr))` }}>
      {current >= 0 && <>
        <div aria-hidden="true" className="overview-current" style={{ gridColumn: current + 2, gridRow: 1 }} />
        <div aria-hidden="true" className="overview-current" style={{ gridColumn: current + 2, gridRow: 3 }} />
      </>}
      <table aria-label="多周期 StochRSI 和 MACD">
        <thead><tr>
          <th scope="col">周期</th>
          {readings.map(({ period }) =>
            <th scope="col" key={period} aria-current={period === interval ? "true" : undefined}>{period}</th>)}
        </tr></thead>
        <tbody>{(["k", "d"] as const).map((key) => <tr key={key}>
          <th scope="row">%{key.toUpperCase()}</th>
          {readings.map((reading) => <td key={reading.period} data-zone={stochZone(reading[key])}>
            {formatStochRsi(reading[key], 1)}
          </td>)}
        </tr>)}</tbody>
        <tbody className="macd-overview" aria-label="MACD 入场观察">
          <tr><th colSpan={readings.length + 1}>
            <div className="macd-heading">
              <strong>MACD</strong>
              <button type="button" aria-label="查看 MACD 规则和数值" aria-describedby="macd-rules">
                <Info size={13} aria-hidden="true" />
              </button>
              <span>{macd.fast} / {macd.slow} / {macd.signal}</span>
            </div>
          </th></tr>
          <tr className="macd-values"><th scope="row">柱值</th>{readings.map((row) =>
            <td key={row.period}>{histogramText(row.macd.histogram)}</td>)}</tr>
          <tr><th scope="row">状态</th>{outlooks.map((item, index) =>
            <td key={readings[index].period}>{item.state}</td>)}</tr>
          <tr><th scope="row">关注</th>{outlooks.map((item, index) =>
            <td key={readings[index].period} data-tone={item.tone}>{item.focus}</td>)}</tr>
        </tbody>
      </table>
    </div>
    <div id="macd-rules" role="tooltip">
      <strong>{symbol} · MACD 实时值</strong>
      <table aria-label="各周期 MACD 明细">
        <thead><tr><th>周期</th><th>DIF</th><th>DEA</th><th>柱值</th></tr></thead>
        <tbody>{readings.map((row) => <tr key={row.period}>
          <th scope="row">{row.period}</th><td>{formatMacdValue(row.macd.dif)}</td>
          <td>{formatMacdValue(row.macd.dea)}</td><td>{formatMacdValue(row.macd.histogram)}</td>
        </tr>)}</tbody>
      </table>
      <p>DIF 高于 DEA 显示金叉，低于 DEA 显示死叉。两线均值非负为水上，负值为水下。</p>
      <p>死叉后找做多位置，水上优先。金叉后水下优先找空，水上只观察。含未收盘行情。</p>
    </div>
  </>;
}
