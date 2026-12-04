import { BRAND_GREEN } from "./indicatorSettings.js";
import { isLongSide, type PositionRow } from "./tradeApi.js";

type PositionSnapshot = Pick<PositionRow, "side" | "open_price" | "position_amount" | "current_price">;

export function projectedPositionPnl(row: PositionSnapshot, price: number): number | null {
  const entry = Number(row.open_price);
  const snapshotPrice = Number(row.current_price);
  const amount = Number(row.position_amount);
  if (![entry, snapshotPrice, price].every(value => Number.isFinite(value) && value > 0)) return null;
  if (row.position_amount == null || String(row.position_amount).trim() === "" || !Number.isFinite(amount) || amount < 0) return null;

  // 快照中的名义价值按同一快照的现价计算，已包含剩余张数与合约面值。
  const quantity = amount / snapshotPrice;
  const pnl = (isLongSide(row.side) ? price - entry : entry - price) * quantity;
  return Number.isFinite(pnl) ? pnl : null;
}

export function chartPnlLabel(kind: "stop" | "live", value: number | null) {
  const neutral = "#64748B";
  if (value === null) return { text: kind === "stop" ? "止损" : "现价", labelColor: neutral };
  const rounded = Number(value.toFixed(2));
  const heading = kind === "stop" ? "止损" : rounded > 0 ? "浮盈" : rounded < 0 ? "浮亏" : "持平";
  const amount = (rounded > 0 ? "+" : "") + rounded.toFixed(2);
  const labelColor = rounded > 0 ? BRAND_GREEN : rounded < 0 ? "#F63C55" : neutral;
  return { text: `${heading} ${amount}U`, labelColor };
}
