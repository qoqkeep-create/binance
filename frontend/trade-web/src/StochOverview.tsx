import { memo, useMemo } from "react";
import { Info } from "lucide-react";
import { useIndicatorCandles } from "./IndicatorCandles";
import { formatStochRsi } from "./lib/entryIndicatorGuard";
import type { StochSettings } from "./lib/indicatorSettings";
import { readStoch, STOCH_PERIODS, stochZone, summarizeStoch } from "./lib/stochOverview";
import "./stoch-overview.css";

export default memo(function StochOverview({ settings, dimmed }: { settings: StochSettings; dimmed: boolean }) {
  const { symbol, bars, loading, now } = useIndicatorCandles();
  const readings = useMemo(() => STOCH_PERIODS.map((period) =>
    readStoch(period, bars[period] ?? [], settings, now)), [bars, settings, now]);
  const summary = summarizeStoch(readings);
  return <section className="stoch-overview" data-dimmed={dimmed} aria-label={`${symbol} 实时 StochRSI`}>
    <div className="stoch-heading">
      <strong>StochRSI</strong>
      <button type="button" aria-label="查看 StochRSI 判读规则" aria-describedby="stoch-rules">
        <Info size={13} aria-hidden="true" />
      </button>
      <div id="stoch-rules" role="tooltip">
        <strong>{symbol} · 实时值（{settings.rsi}, {settings.stoch}, {settings.k}, {settings.d}）</strong>
        <p>含未收盘 K 线，回看历史时仍显示最新值。</p>
        <p>按 %K 统计。低于 20 为超卖，观察反弹。高于 80 为超买，观察回落。两端同时出现时优先提示分歧。</p>
        <p>同侧达到 3 个周期提示看多或看空。仅 1–2 个周期时，优先提示 %K 上穿或下穿 %D。</p>
      </div>
      <span data-tone={loading ? "flat" : summary.direction}>{loading ? "正在同步…" : summary.label}</span>
    </div>
    <table aria-label="多周期 StochRSI 数值">
      <thead><tr><th scope="col">周期</th>{STOCH_PERIODS.map((p) => <th scope="col" key={p}>{p}</th>)}</tr></thead>
      <tbody>{(["k", "d"] as const).map((key) => <tr key={key}>
        <th scope="row">%{key.toUpperCase()}</th>
        {readings.map((reading) => <td key={reading.period} data-zone={stochZone(reading[key])}>
          {formatStochRsi(reading[key], 1)}
        </td>)}
      </tr>)}</tbody>
    </table>
  </section>;
});
