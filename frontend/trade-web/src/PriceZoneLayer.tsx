import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Info, Layers, X } from "lucide-react";
import { MismatchDirection, type IChartApi, type ISeriesApi } from "lightweight-charts";
import type { MainChartSignalControls } from "./ChartSignals";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import { priceScaleFormatter as price } from "./lib/priceFormat";
import { priceZoneHistory, upperClosedAt, upperInterval, ZONE_RULE } from "./lib/priceZones";
import { priceZoneView, zoneColors as colors, zoneNames as names, zoneSides as sides } from "./lib/priceZoneView";
import { useUpperZones } from "./useUpperZones";
import "./price-zones.css";

interface Props {
  chart: IChartApi;
  series: ISeriesApi<"Candlestick">;
  history: MainChartSignalControls["history"];
  symbol: string;
  interval: ChartInterval;
  theme: keyof typeof colors;
  owner: string;
}

const { flank, atrLength, reaction, halfWidth, breakMargin, expiry, perSide } = ZONE_RULE;

export default function PriceZoneLayer({ chart, series, history, symbol, theme, owner, interval }: Props) {
  const storageKey = "trade-web.price-zones." + owner;
  const [visible, setVisible] = useState(() => {
    try { return localStorage.getItem(storageKey) !== "off"; } catch { return true; }
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const snapshots = useMemo(() => history && priceZoneHistory(history.candles, history.seconds, history.closedThrough), [history]);
  const [cursor, setCursor] = useState<number | null>(null);
  const atRightEdge = useCallback(() => {
    const range = chart.timeScale().getVisibleLogicalRange();
    if (!history || !range) return null;
    const bar = series.dataByIndex(Math.floor(range.to), MismatchDirection.NearestLeft);
    return typeof bar?.time === "number" ? Math.min(bar.time, history.closedThrough) : null;
  }, [chart, series, history]);

  useLayoutEffect(() => {
    const scale = chart.timeScale();
    const sync = () => setCursor(atRightEdge());
    sync();
    scale.subscribeVisibleLogicalRangeChange(sync);
    return () => scale.unsubscribeVisibleLogicalRangeChange(sync);
  }, [chart, atRightEdge]);

  const upper = upperInterval[interval];
  const upperTime = useCallback((t: number) => upperClosedAt(t, intervalSeconds[interval], intervalSeconds[upper]), [interval, upper]);
  const page = useUpperZones(symbol, upper, history ? upperTime(history.closedThrough) : null, cursor === null ? null : upperTime(cursor));
  const layersAt = useCallback((time: number | null) => [
    { type: "current" as const, interval, levels: time === null ? undefined : snapshots?.get(time) },
    { type: "upper" as const, interval: upper, levels: time === null ? undefined : page?.history.get(upperTime(time)) },
  ], [interval, upper, snapshots, page, upperTime]);
  const layers = layersAt(cursor);
  useLayoutEffect(() => {
    if (!visible || !history) return;
    const last = history.candles[history.candles.length - 1];
    const view = priceZoneView(chart, series, interval, theme, last.time, () => layersAt(atRightEdge()));
    series.attachPrimitive(view);
    return () => series.detachPrimitive(view);
  }, [visible, history, chart, series, interval, theme, layersAt, atRightEdge]);

  const pending = (type: "current" | "upper") => {
    if (!history || (type === "upper" && !page)) return "加载中";
    if (type === "upper" && page?.missing && cursor !== null && upperTime(cursor) === page.end) return "暂无数据";
    return "待确认";
  };
  const action = (visible ? "隐藏" : "显示") + "支撑压力";
  const toggle = () => {
    setVisible(!visible);
    try { localStorage.setItem(storageKey, visible ? "off" : "on"); } catch { /* Keep the session toggle. */ }
  };
  return <>
    <div className="price-zones" role="group" aria-label="支撑压力" data-visible={visible}>
      <button type="button" className="zone-summary" aria-label="支撑压力规则说明" aria-haspopup="dialog"
        title="查看支撑压力范围与规则" onClick={() => dialog.current?.showModal()}>
        <Layers size={14} aria-hidden="true" />
        {visible ? <span className="zone-rows">
          {layers.map(({ type, interval: tf, levels }) =>
            <span className="zone-row" key={type} data-layer={type}>
              <b>{tf}</b>
              {levels?.support.length || levels?.resistance.length ? sides.map(side => {
                const list = levels[side];
                return list.length > 0 && <span key={side} style={{ color: colors[theme][side] }}>
                  {names[side]} {price(list[0].center)}{list.length > 1 && <small>+{list.length - 1}</small>}
                </span>;
              }) : <span>支撑压力 · {pending(type)}</span>}
            </span>)}
        </span> : <span>支撑压力</span>}
        <Info className="zone-info" size={13} aria-hidden="true" />
      </button>
      <button type="button" className="zone-toggle" aria-label={action} aria-pressed={visible} title={action} onClick={toggle}>
        {visible ? <Eye size={14} /> : <EyeOff size={14} />}
      </button>
    </div>
    <dialog ref={dialog} className="signal-grade-dialog price-zone-dialog" aria-labelledby="price-zone-title"
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <section>
        <header><h2 id="price-zone-title">支撑与压力 · {interval}</h2>
          <form method="dialog"><button className="icon-btn" aria-label="关闭支撑压力说明"><X size={16} /></button></form>
        </header>
        <p>横线标出中心价，窄色带仅用于突出位置。确认和突破按下方完整价格区间判定。</p>
        <p>以画面右端已收盘的 K 线为准。每个周期最多显示离收盘价最近的 {perSide} 个支撑和 {perSide} 个压力。左上角的 +N 表示还有 N 个同类区间。</p>
        {layers.map(({ type, interval: tf, levels }) =>
          <section className="zone-levels" key={type} data-layer={type}>
            <h3>{tf} · {type === "current" ? "本周期" : "上一级"}<small>{type === "current" ? "虚线 · 浅色带" : "实线 · 深色带"}</small></h3>
            <dl>
              {sides.map(side => {
                const list = levels?.[side];
                return list?.length ? list.map((z, i) =>
                  <div key={side + i} style={{ color: colors[theme][side] }}>
                    <dt>{names[side]} {i + 1}</dt>
                    <dd><strong>{price(z.center)}</strong><span>{price(z.center - z.radius)} – {price(z.center + z.radius)}</span><small>{z.tests} 次确认</small></dd>
                  </div>) : <div key={side} style={{ color: colors[theme][side] }}>
                  <dt>{names[side]}</dt><dd>{pending(type)}</dd>
                </div>;
              })}
            </dl>
          </section>)}
        <div className="zone-rules">
          <p><b>拐点</b>与左右各 {flank} 根 K 线比较，找出局部高低点。从该根到右侧第 {flank} 根，至少一次收盘从高点回落或从低点反弹 {reaction} 倍平均真实波幅 ATR({atrLength})。</p>
          <p><b>确认</b>以首个拐点为中心，上下各取当时 ATR 的 {halfWidth} 倍。相隔至少 {flank * 2 + 1} 根后，同一区间再次出现同类拐点，等右侧 {flank} 根收盘后开始绘制。</p>
          <p><b>失效</b>收盘跌破支撑下沿或突破压力上沿，连续两根越界即移除。单次收盘越界超过前一根 ATR 的 {breakMargin} 倍也会移除。仅影线越界时保留。</p>
          <p><b>过期</b>超过 {expiry} 根没有再次确认时移除。区间仅供观察，不触发下单。</p>
        </div>
      </section>
    </dialog>
  </>;
}
