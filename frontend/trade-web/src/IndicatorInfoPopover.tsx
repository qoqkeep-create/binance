import { createPortal } from "react-dom";
import type { IndicatorSettings } from "./lib/indicatorSettings";

export type InfoPaneKey = "macd" | "stoch";

interface FormulaItem {
  label: string;
  expr: string;
}

interface TextItem {
  title: string;
  detail: string;
}

interface IndicatorGuide {
  title: string;
  params: string;
  formulas: FormulaItem[];
  notes: TextItem[];
  usages: TextItem[];
}

export function buildIndicatorGuide(key: InfoPaneKey, settings: IndicatorSettings): IndicatorGuide {
  if (key === "stoch") {
    const { rsi, stoch, k, d } = settings.stoch;
    return {
      title: "StochRSI",
      params: `${rsi}, ${stoch}, ${k}, ${d}`,
      formulas: [
        { label: "1. RSI", expr: `按收盘价计算 Wilder RSI(${rsi}) = 100 − 100 / (1 + 平均涨幅 / 平均跌幅)` },
        { label: "2. 随机值", expr: `Stoch = (RSI − min(RSI, ${stoch})) / (max(RSI, ${stoch}) − min(RSI, ${stoch})) × 100（无波动取 50）` },
        { label: "3. %K / %D", expr: `%K = SMA(Stoch, ${k})，%D = SMA(%K, ${d})` },
      ],
      notes: [
        { title: "取值区间（0～100）", detail: "衡量当前 RSI 在近期波动区间内的相对高低，比普通 RSI 对短线拐点更敏感。" },
        { title: "超买 / 超卖区", detail: "虚线标出 80 与 20：高于 80 为超买区，低于 20 为超卖区，20～80 为中性区。" },
      ],
      usages: [
        { title: "拐点交叉", detail: "%K 在 20 下方上穿 %D（低位金叉）偏多观察；%K 在 80 上方下穿 %D（高位死叉）偏空观察。" },
        { title: "顺势回调入场", detail: "多头趋势回踩时关注指标回落至 20 附近后拐头向上；空头趋势反弹时关注升至 80 附近后拐头向下。" },
        { title: "防钝化原则", detail: "强单边行情中指标易在 >80 或 <20 持续钝化，不宜单独逆势抄底摸顶，需结合均线与关键结构位确认。" },
      ],
    };
  }

  const { fast, slow, signal } = settings.macd;
  return {
    title: "MACD",
    params: `${fast}, ${slow}, ${signal}`,
    formulas: [
      { label: "1. DIF（快线）", expr: `DIF = EMA(收盘价, ${fast}) − EMA(收盘价, ${slow})` },
      { label: "2. DEA（慢线）", expr: `DEA = EMA(DIF, ${signal})` },
      { label: "3. MACD 柱", expr: "柱值 = 2 × (DIF − DEA)（≥ 0 实心柱，＜ 0 空心柱）" },
    ],
    notes: [
      { title: "趋势与动能", detail: "同时反映快慢均线的离散方向（0 轴上下）与多空动能变化（柱体伸长／缩短）。" },
      { title: "0 轴分界", detail: "DIF、DEA 位于 0 轴上方表示中期多头占优；位于 0 轴下方表示中期空头占优。" },
    ],
    usages: [
      { title: "金叉 / 死叉", detail: "DIF 上穿 DEA 为金叉，下穿为死叉。按主图的入场观察规则，做多优先看水上死叉，其次看水下死叉。做空优先看水下金叉，水上金叉只观察。" },
      { title: "柱体动能切换", detail: "实心柱连续缩短提示多头动能衰减，空心柱连续缩短提示空头抛压减弱，可辅助判断回调或反弹节奏。" },
      { title: "顶 / 底背离", detail: "价格创新高而 DIF 未创新高（顶背离），或价格创新低而 DIF 未创新低（底背离），提示原有趋势可能减速。" },
    ],
  };
}

export function PaneInfoPopover({
  paneKey,
  settings,
  anchorRect,
  onMouseEnter,
  onMouseLeave,
}: {
  paneKey: InfoPaneKey;
  settings: IndicatorSettings;
  anchorRect: DOMRect;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const guide = buildIndicatorGuide(paneKey, settings);
  const right = Math.max(12, window.innerWidth - anchorRect.right);
  const openAbove = anchorRect.bottom + 360 > window.innerHeight && anchorRect.top > 240;
  const style = openAbove
    ? { right, bottom: window.innerHeight - anchorRect.top + 6 }
    : { right, top: anchorRect.bottom + 6 };

  return createPortal(
    <div
      className="pane-info-popover"
      role="tooltip"
      aria-label={`${guide.title} 指标说明`}
      style={style}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <header className="pane-info-head">
        <strong>{guide.title}</strong>
        <span>参数 ({guide.params})</span>
      </header>
      <section className="pane-info-section">
        <h4>指标计算</h4>
        <div className="pane-info-formulas">
          {guide.formulas.map((item) => (
            <div className="pane-info-formula" key={item.label}>
              <span>{item.label}</span>
              <code>{item.expr}</code>
            </div>
          ))}
        </div>
      </section>
      <section className="pane-info-section">
        <h4>指标说明</h4>
        <ul>
          {guide.notes.map((item) => (
            <li key={item.title}>
              <strong>{item.title}：</strong>
              <span>{item.detail}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="pane-info-section">
        <h4>使用方式</h4>
        <ul>
          {guide.usages.map((item) => (
            <li key={item.title}>
              <strong>{item.title}：</strong>
              <span>{item.detail}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>,
    document.body,
  );
}
