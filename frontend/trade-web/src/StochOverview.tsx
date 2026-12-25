import { memo, useMemo, useState, type Ref } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { useIndicatorCandles } from "./IndicatorCandles";
import type { ChartInterval } from "./lib/analysisIndicators";
import type { Candle } from "./lib/binance";
import type { IndicatorSettings } from "./lib/indicatorSettings";
import { formatMacdValue, formatStochRsi, histogramText, macdOutlook, readOverview, STOCH_PERIODS, stochZone, summarizeStoch } from "./lib/stochOverview";
import "./stoch-overview.css";

type OverviewProps = {
  settings: IndicatorSettings;
  interval: ChartInterval;
  dailyBars?: readonly Candle[];
  inPanel?: boolean;
};

export default memo(function StochOverview({ ref, settings, interval, dailyBars, inPanel = false }: OverviewProps & { ref?: Ref<HTMLElement> }) {
  const [stochCollapsed, setStochCollapsed] = useState(false);
  const [macdCollapsed, setMacdCollapsed] = useState(false);
  const showStoch = settings.stoch.enabled;
  const showMacd = settings.macd.enabled;

  if (!showStoch && !showMacd) return null;

  return (
    <section
      ref={ref}
      className={`stoch-overview${inPanel ? " is-in-panel" : ""}`}
      data-period={interval}
      data-collapsed={(!showStoch || stochCollapsed) && (!showMacd || macdCollapsed)}
      aria-label="实时 StochRSI 与 MACD"
    >
      <OverviewCards
        settings={settings}
        interval={interval}
        dailyBars={dailyBars}
        showStoch={showStoch}
        showMacd={showMacd}
        stochCollapsed={stochCollapsed}
        macdCollapsed={macdCollapsed}
        onToggleStoch={() => setStochCollapsed((v) => !v)}
        onToggleMacd={() => setMacdCollapsed((v) => !v)}
      />
    </section>
  );
});

type CardsProps = OverviewProps & {
  showStoch: boolean;
  showMacd: boolean;
  stochCollapsed: boolean;
  macdCollapsed: boolean;
  onToggleStoch: () => void;
  onToggleMacd: () => void;
};

function OverviewCards({
  settings,
  interval,
  dailyBars,
  showStoch,
  showMacd,
  stochCollapsed,
  macdCollapsed,
  onToggleStoch,
  onToggleMacd,
}: CardsProps) {
  const { symbol, bars, loading, now } = useIndicatorCandles();
  const intraday = useMemo(() => STOCH_PERIODS.map((period) =>
    readOverview(period, bars[period] ?? [], settings, now)), [bars, settings, now]);
  const summary = summarizeStoch(intraday);
  const readings = interval === "1d"
    ? [...intraday, readOverview("1d", dailyBars?.slice(-300) ?? [], settings, now)]
    : intraday;
  const current = readings.findIndex((row) => row.period === interval);
  const { stoch, macd } = settings;
  const outlooks = readings.map((row) => macdOutlook(row.macd));

  return (
    <>
      {showStoch && (
        <article
          className="overview-card overview-card-stoch"
          data-collapsed={stochCollapsed}
          data-period={interval}
          aria-label="实时 StochRSI"
        >
          <div className="overview-card-head">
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
              {!stochCollapsed && (
                <span data-tone={loading ? "flat" : summary.direction}>
                  {loading ? "正在同步…" : summary.label}
                </span>
              )}
            </div>
            <button
              type="button"
              className="overview-toggle"
              title={stochCollapsed ? "展开 StochRSI" : "收起 StochRSI"}
              aria-label={stochCollapsed ? "展开 StochRSI" : "收起 StochRSI"}
              aria-expanded={!stochCollapsed}
              onClick={onToggleStoch}
            >
              {stochCollapsed ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
            </button>
          </div>
          {!stochCollapsed && (
            <div className="overview-readings" style={{ gridTemplateColumns: `var(--label-width) repeat(${readings.length}, minmax(0, 1fr))` }}>
              {current >= 0 && <div aria-hidden="true" className="overview-current" style={{ gridColumn: current + 2 }} />}
              <table aria-label="多周期 StochRSI">
                <thead>
                  <tr>
                    <th scope="col" aria-label="周期" />
                    {readings.map(({ period }) => (
                      <th scope="col" key={period} aria-current={period === interval ? "true" : undefined}>{period}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(["k", "d"] as const).map((key) => (
                    <tr key={key}>
                      <th scope="row">%{key.toUpperCase()}</th>
                      {readings.map((reading) => (
                        <td key={reading.period} data-zone={stochZone(reading[key])}>
                          {formatStochRsi(reading[key], 1)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      )}

      {showMacd && (
        <article
          className="overview-card overview-card-macd"
          data-collapsed={macdCollapsed}
          data-period={interval}
          aria-label="实时 MACD"
        >
          <div className="overview-card-head">
            <div className="macd-heading">
              <strong>MACD</strong>
              <button type="button" aria-label="查看 MACD 规则和数值" aria-describedby="macd-rules">
                <Info size={13} aria-hidden="true" />
              </button>
              <div id="macd-rules" role="tooltip">
                <strong>{symbol} · MACD 实时值</strong>
                <table aria-label="各周期 MACD 明细">
                  <thead><tr><th>周期</th><th>DIF</th><th>DEA</th><th>柱值</th></tr></thead>
                  <tbody>
                    {readings.map((row) => (
                      <tr key={row.period}>
                        <th scope="row">{row.period}</th>
                        <td>{formatMacdValue(row.macd.dif)}</td>
                        <td>{formatMacdValue(row.macd.dea)}</td>
                        <td>{formatMacdValue(row.macd.histogram)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p>DIF 高于 DEA 显示金叉，低于 DEA 显示死叉。两线均值非负为水上，负值为水下。</p>
                <p>死叉后找做多位置，水上优先。金叉后水下优先找空，水上只观察。含未收盘行情。</p>
              </div>
              {!macdCollapsed && <span>{macd.fast} / {macd.slow} / {macd.signal}</span>}
            </div>
            <button
              type="button"
              className="overview-toggle"
              title={macdCollapsed ? "展开 MACD" : "收起 MACD"}
              aria-label={macdCollapsed ? "展开 MACD" : "收起 MACD"}
              aria-expanded={!macdCollapsed}
              onClick={onToggleMacd}
            >
              {macdCollapsed ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
            </button>
          </div>
          {!macdCollapsed && (
            <div className="overview-readings" style={{ gridTemplateColumns: `var(--label-width) repeat(${readings.length}, minmax(0, 1fr))` }}>
              {current >= 0 && <div aria-hidden="true" className="overview-current" style={{ gridColumn: current + 2 }} />}
              <table className="macd-overview" aria-label="多周期 MACD 入场观察">
                <thead>
                  <tr>
                    <th scope="col" aria-label="周期" />
                    {readings.map(({ period }) => (
                      <th scope="col" key={period} aria-current={period === interval ? "true" : undefined}>{period}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="macd-values">
                    <th scope="row">柱值</th>
                    {readings.map((row) => <td key={row.period}>{histogramText(row.macd.histogram)}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">状态</th>
                    {outlooks.map((item, index) => <td key={readings[index].period}>{item.state}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">关注</th>
                    {outlooks.map((item, index) => (
                      <td key={readings[index].period} data-tone={item.tone}>{item.focus}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </article>
      )}
    </>
  );
}
