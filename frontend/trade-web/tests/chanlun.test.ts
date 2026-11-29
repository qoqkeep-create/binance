import { buildChanlun, EMPTY_CHANLUN } from "../src/lib/chanlun.js";
import type { Candle } from "../src/lib/binance.js";

// 确定性盒形震荡数据：多周期正弦叠加产生大量回调与重叠，缠论结构必然出现且可复现。
function synthBox(n: number, seedPrice: number, step: number): Candle[] {
  const candles: Candle[] = [];
  let price = seedPrice;
  for (let i = 0; i < n; i++) {
    const t = i * 60;
    const phase = Math.sin(i / 6) + 0.5 * Math.sin(i / 13) + 0.25 * Math.sin(i / 31);
    const drift = phase * step;
    const open = price;
    const close = open + drift;
    const wick = step * 0.5;
    const high = Math.max(open, close) + wick;
    const low = Math.min(open, close) - wick;
    candles.push({ time: t, open, high, low, close, volume: 100 });
    price = close;
  }
  return candles;
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

// 1) 数据不足时不产出结构
{
  const model = buildChanlun(synthBox(10, 50000, 120));
  assert(model.lines.length === 0 && model.boxes.length === 0 && model.labels.length === 0, "不足 30 根应返回空模型");
}

// 2) 正常数据产出笔，且全部结构数值/时间有效
{
  const model = buildChanlun(synthBox(300, 50000, 120));
  assert(model !== EMPTY_CHANLUN, "应返回非空模型");
  const biCount = model.lines.filter((line) => line.kind === "bi").length;
  assert(biCount >= 5, `应产出至少 5 条笔，实际 ${biCount}`);
  assert(model.lines.every((line) => Number.isFinite(line.y1) && Number.isFinite(line.y2)), "线段端点应为有限数值");
  assert(model.lines.every((line) => line.fromTime <= line.toTime), "线段时间应有序");
  assert(model.boxes.every((box) => box.up > box.lo && box.fromTime <= box.toTime), "中枢上下沿与时间应有效");
  assert(model.labels.every((label) => Number.isFinite(label.price) && label.time > 0 && (label.place === "above" || label.place === "below")), "标签价格时间与位置应有效");
}

// 3) 长周期数据应产出走势/中枢/买卖点/背驰标签（全链路：笔→线段→走势→中枢→买卖点→背驰）
{
  const model = buildChanlun(synthBox(1500, 50000, 120));
  const kinds = new Set(model.lines.map((line) => line.kind));
  assert(kinds.has("zs"), "应有走势级别折线");
  assert(model.boxes.length > 0, "应有走势中枢方框");
  assert(model.labels.length > 0, "应有买卖点/背驰标签");
  const texts = model.labels.map((label) => label.text).join(",");
  assert(texts.includes("买") || texts.includes("卖"), "标签应包含买卖点");
  assert(texts.includes("背驰"), "标签应包含背驰判定");
}

// 4) 极端数据不抛异常（含全部为同一价格、线性上涨）
{
  const flat: Candle[] = [];
  for (let i = 0; i < 300; i++) flat.push({ time: i * 60, open: 100, high: 100, low: 100, close: 100, volume: 1 });
  buildChanlun(flat);
  const up: Candle[] = [];
  for (let i = 0; i < 300; i++) up.push({ time: i * 60, open: 100 + i, high: 100 + i + 1, low: 100 + i - 1, close: 100 + i, volume: 1 });
  const upModel = buildChanlun(up);
  assert(upModel.lines.every((line) => Number.isFinite(line.y1) && Number.isFinite(line.y2)), "线性上涨数据不应产生非法线段");
}

console.log("chanlun tests passed");
