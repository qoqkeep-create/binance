import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Info, Layers, X } from "lucide-react";
import {
  MismatchDirection, type IChartApi, type IPrimitivePaneRenderer, type ISeriesApi, type ISeriesPrimitive, type Time,
} from "lightweight-charts";
import type { MainChartSignalControls } from "./ChartSignals";
import { priceScaleFormatter as price } from "./lib/priceFormat";
import { priceZoneHistory, ZONE_RULE, type ZonePair } from "./lib/priceZones";
import "./price-zones.css";

const sides = ["support", "resistance"] as const;
const names = { support: "支撑", resistance: "压力" };
const colors = {
  dark: { support: "#69b9ff", resistance: "#f7bb60" },
  light: { support: "#1463a8", resistance: "#a65b06" },
};
const empty: ZonePair = {};

interface Props {
  chart: IChartApi;
  series: ISeriesApi<"Candlestick">;
  history: MainChartSignalControls["history"];
  interval: string;
  theme: keyof typeof colors;
  owner: string;
}

const { flank, atrLength, reaction, halfWidth, breakMargin, expiry } = ZONE_RULE;

export default function PriceZoneLayer({ chart, series, history, theme, owner, interval }: Props) {
  const storageKey = "trade-web.price-zones." + owner;
  const [visible, setVisible] = useState(() => {
    try { return localStorage.getItem(storageKey) !== "off"; } catch { return true; }
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const [zones, setZones] = useState<ZonePair>(empty);
  const snapshots = useMemo(() => history && priceZoneHistory(history.candles, history.seconds, history.closedThrough), [history]);

  useLayoutEffect(() => {
    const scale = chart.timeScale();
    function atRightEdge() {
      const range = scale.getVisibleLogicalRange();
      if (!history || !range) return empty;
      const bar = series.dataByIndex(Math.floor(range.to), MismatchDirection.NearestLeft);
      if (!bar || typeof bar.time !== "number") return empty;
      return snapshots?.get(Math.min(bar.time, history.closedThrough)) ?? empty;
    }
    const sync = () => setZones(atRightEdge());
    sync();
    scale.subscribeVisibleLogicalRangeChange(sync);

    // A bottom primitive shares the candle coordinates, has no hit targets and
    // doesn't expand the price scale. Re-read the viewport even mid-drag.
    const stage = chart.chartElement().closest(".kline-stage");
    const overview = stage?.querySelector<HTMLElement>(".stoch-overview");
    const plan = stage?.querySelector<HTMLElement>(".analysis-records-overlay");
    const renderer: IPrimitivePaneRenderer = {
      draw(target) {
        const pair = atRightEdge();
        if (!history || (!pair.support && !pair.resistance)) return;
        const last = scale.timeToCoordinate(history.candles[history.candles.length - 1].time as Time);
        const quote = series.lastValueData(true);
        const current = quote.noData ? null : series.priceToCoordinate(quote.price);
        target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
          let previousTag: number | undefined;
          for (const side of sides) {
            const z = pair[side];
            if (!z || z.confirmedAt === null) continue;
            const top = series.priceToCoordinate(z.center + z.radius);
            const bottom = series.priceToCoordinate(z.center - z.radius);
            const mid = series.priceToCoordinate(z.center);
            if (top === null || bottom === null || mid === null) continue;
            // A confirmation in the warmup prefix precedes the first plotted bar.
            const x = Math.max(0, scale.timeToCoordinate(z.confirmedAt as Time) ?? 0);
            const color = colors[theme][side];
            ctx.save();
            ctx.fillStyle = color + "1c";
            ctx.fillRect(x, top, mediaSize.width - x, bottom - top);
            ctx.strokeStyle = color + "b3";
            ctx.setLineDash([5, 4]);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, mid);
            ctx.lineTo(mediaSize.width, mid);
            ctx.stroke();
            // Only use empty space beyond the last candle. Keep tags away from
            // both right-hand panels, the current price and one another.
            if (last !== null && mid > (overview?.offsetHeight ?? 0) + 21 && mid < mediaSize.height - (plan?.offsetHeight ?? 0) - 21
              && (current === null || Math.abs(current - mid) > 13) && (previousTag === undefined || Math.abs(previousTag - mid) > 22)) {
              const label = names[side] + " " + price(z.center);
              ctx.font = "600 11px system-ui, sans-serif";
              const width = Math.ceil(ctx.measureText(label).width) + 14;
              const left = mediaSize.width - 10 - width;
              if (left > last + 14) {
                ctx.beginPath();
                ctx.roundRect(left, mid - 10, width, 20, 4);
                ctx.fillStyle = theme === "dark" ? "#191d25" : "#fff";
                ctx.fill();
                ctx.fillStyle = color;
                ctx.textBaseline = "middle";
                ctx.fillText(label, left + 7, mid);
                previousTag = mid;
              }
            }
            ctx.restore();
          }
        });
      },
    };
    const primitive: ISeriesPrimitive<Time> = { paneViews: () => [{ zOrder: () => "bottom", renderer: () => renderer }] };
    if (visible) series.attachPrimitive(primitive);
    return () => {
      scale.unsubscribeVisibleLogicalRangeChange(sync);
      if (visible) series.detachPrimitive(primitive);
    };
  }, [chart, series, history, snapshots, theme, visible]);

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
        {visible && (zones.support || zones.resistance) ? sides.map(side => {
          const z = zones[side];
          return z && <span key={side} style={{ color: colors[theme][side] }}>{names[side]} {price(z.center)}</span>;
        }) : <span>支撑压力{visible && " · 待确认"}</span>}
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
        <p>以画面右端最后一根已收盘 K 线为准，支撑和压力各取距离收盘价最近的有效区间。虚线表示中心价。</p>
        <dl>
          {sides.map(side => {
            const z = zones[side];
            return <div key={side} style={{ color: colors[theme][side] }}>
              <dt>{names[side]}</dt>
              <dd>{z ? <>{price(z.center - z.radius)} – {price(z.center + z.radius)}<small>{z.tests} 次确认</small></> : "暂无确认区间"}</dd>
            </div>;
          })}
        </dl>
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
