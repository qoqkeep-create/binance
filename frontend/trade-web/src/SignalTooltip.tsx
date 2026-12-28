import { memo, useLayoutEffect, useRef } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, CandlestickChart, Gauge, MoveDown, MoveUp, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { ALIGN_MOMENTUM_TYPE, EMA_CROSS_TYPE, EMA55_TOUCH_TYPE, ST_FLIP_DUAL_FAST_BARS, ST_FLIP_DUAL_SLOW_COLOR, ST_FLIP_DUAL_TYPE, signalRule, touchAlignment } from "./lib/signals";
import type { SignalHover } from "./lib/signalMarkerView";
import "./signal-tooltip.css";

const values = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 6 });
function stochValue(k: number, threshold: number) {
  const rounded = k.toFixed(1);
  // Avoid rendering a true strict comparison as e.g. 80.0 > 80.
  return Number(rounded) === threshold ? pair(k, threshold)[0] : rounded;
}

function pair(a: number, b: number) {
  const left = values.format(a), right = values.format(b);
  return left === right && a !== b ? [String(a), String(b)] : [left, right];
}

function Condition({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return <div><dt><Icon size={14} aria-hidden="true" />{label}</dt><dd>{value}</dd></div>;
}

export default memo(function SignalTooltip({ hit, symbol, interval }: { hit: SignalHover; symbol: string; interval: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const card = ref.current;
    if (!card) return;
    const { offsetWidth: w, offsetHeight: h } = card;
    const room = hit.width - hit.x;
    const left = room >= w + 24 || room >= hit.x ? hit.x + 16 : hit.x - w - 16;
    const height = hit.height >= h + 16 ? hit.height : card.parentElement!.clientHeight;
    const top = left < 8 || left + w > hit.width - 8
      ? (hit.y > height / 2 ? hit.y - h - 16 : hit.y + 16)
      : hit.y - h / 2;
    card.style.left = Math.max(8, Math.min(left, hit.width - w - 8)) + "px";
    card.style.top = Math.max(8, Math.min(top, height - h - 8)) + "px";
  }, [hit]);

  const { time, direction, low, high, open, close, ema21, ema55, ema144, momentum, flipBars, crossBars } = hit.details;
  const long = direction === "long";
  const rule = signalRule(hit.details.signalType ?? (momentum ? ALIGN_MOMENTUM_TYPE : EMA_CROSS_TYPE));
  const markerColor = rule.id === ST_FLIP_DUAL_TYPE && crossBars !== undefined && crossBars > ST_FLIP_DUAL_FAST_BARS
    ? ST_FLIP_DUAL_SLOW_COLOR : rule.color;
  const alignMomentum = rule.id === ALIGN_MOMENTUM_TYPE;
  const cross = rule.id === EMA_CROSS_TYPE;
  const [fast, slow] = ema144 === undefined ? [] : pair(ema21, ema144);
  const [from, to] = pair(open, close);
  const [dif, dea] = momentum ? pair(momentum.dif, momentum.dea) : [];
  const compare = long ? ">" : "<";
  const aligned = momentum && ema144 !== undefined && touchAlignment(ema21, ema55, ema144) === direction;
  const date = new Date(time * 1000);
  const two = (v: number) => String(v).padStart(2, "0");
  const stamp = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}`;
  const Direction = long ? ArrowUpRight : ArrowDownRight;
  const lines = ema144 === undefined ? [[55, ema55]] : [[55, ema55], [144, ema144]];
  return <div className="signal-tooltip" role="tooltip" ref={ref} data-direction={direction}>
    <div className="signal-tooltip-heading">
      <span style={{ color: markerColor }} aria-hidden="true">{long ? "▲" : "▼"}</span>
      <strong>{rule.name}</strong>
      <span className="signal-tooltip-side"><Direction size={14} strokeWidth={2.4} aria-hidden="true" />{long ? "做多" : "做空"}</span>
    </div>
    <div className="signal-tooltip-meta"><span>{symbol.replace(/USDT$/, "")}/USDT · {interval}</span><time>{stamp}</time></div>
    <dl>
      {flipBars !== undefined
        ? <Condition icon={long ? TrendingUp : TrendingDown} label={long ? "ST6 翻多" : "ST6 翻空"}
            value={flipBars < 0 ? `翻转前第 ${-flipBars} 根首触` : flipBars === 0 ? "翻转当根首触" : `翻转后第 ${flipBars} 根首触`} />
        : alignMomentum
          ? <Condition icon={long ? TrendingUp : TrendingDown} label={long ? "多头排列" : "空头排列"} value={`EMA21 ${compare} EMA55 ${compare} EMA144`} />
          : <Condition icon={long ? TrendingUp : TrendingDown} label={`EMA21 ${compare} EMA144`} value={`${fast} ${compare} ${slow}`} />}
      {crossBars !== undefined && (
        <Condition icon={Activity} label="EMA21 穿越后"
          value={`第 ${crossBars} 根（${crossBars <= ST_FLIP_DUAL_FAST_BARS ? `≤ ${ST_FLIP_DUAL_FAST_BARS} 根 · 亮紫` : `> ${ST_FLIP_DUAL_FAST_BARS} 根 · 黄色`}）`} />
      )}
      {!alignMomentum && aligned && <Condition icon={long ? TrendingUp : TrendingDown} label={long ? "多头排列" : "空头排列"}
        value={`EMA21 ${compare} EMA55 ${compare} EMA144`} />}
      {cross && <Condition icon={CandlestickChart} label={long ? "阳线实体" : "阴线实体"} value={`${from} → ${to}`} />}
      {lines.map(([period, price]) => {
        if (price < low || price > high) return null;
        if (hit.details.touchLevels && !hit.details.touchLevels.includes(period)) return null;
        const contact = price > Math.max(open, close) ? "上影线触及" : price < Math.min(open, close) ? "下影线触及" : "实体触及";
        const verb = !cross ? contact : long ? "上穿" : "下穿";
        return <Condition key={period} icon={!cross ? CandlestickChart : long ? MoveUp : MoveDown}
          label={`${verb} EMA${period}`} value={values.format(price)} />;
      })}
      {alignMomentum && ema144 !== undefined && (
        <Condition icon={long ? TrendingUp : TrendingDown} label="EMA 发散度"
          value={`${((Math.abs(ema21 - ema144) / ema144) * 100).toFixed(2)}% (≤ 5%)`} />
      )}
      {alignMomentum && ema144 !== undefined && !(ema144 >= low && ema144 <= high) && (
        <Condition icon={CandlestickChart} label={long ? "低点接近 EMA144" : "高点接近 EMA144"}
          value={`距离 ${((Math.abs((long ? low : high) - ema144) / ema144) * 100).toFixed(2)}%`} />
      )}
      {momentum && <>
        <Condition icon={Gauge} label="StochRSI %K" value={`${stochValue(momentum.k, long ? (alignMomentum ? 10 : 20) : (alignMomentum ? 90 : 80))} ${long ? (alignMomentum ? "< 10" : "< 20") : (alignMomentum ? "> 90" : "> 80")}`} />
        <Condition icon={Activity} label={long ? "MACD 水上死叉" : "MACD 水下金叉"} value={`DIF ${dif} ${long ? "<" : ">"} DEA ${dea}`} />
      </>}
    </dl>
  </div>;
});
