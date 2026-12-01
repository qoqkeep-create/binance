import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/PositionsDock.tsx", import.meta.url)), "utf8");
const api = readFileSync(fileURLToPath(new URL("../src/lib/tradeApi.ts", import.meta.url)), "utf8");
const styles = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

assert(source.includes('tradeApi.history("all", 1, signal, 10, true)'), "History drawer must use the local snapshot fast path");
assert(source.includes('tradeApi.history("all", nextPage, undefined, 10, true)'), "History pagination must keep using the local snapshot fast path");
assert(source.includes("pagination.has_next"), "History drawer must follow the backend has_next pagination field");
assert(source.includes("onScroll"), "History drawer must load additional pages while scrolling");
assert(source.includes("positions-dock-card-head is-order") && source.includes("positions-dock-card-head\""), "Orders and history need column headings");
assert(source.includes("<small>/usdt</small>"), "Transaction drawer symbols must use the compact /usdt quote label");
assert(source.includes('className="pd-symbol"><em className={`pd-side') && source.includes('className="pd-card-symbol"><span className={`pd-side'), "Side badges must precede symbols in all transaction tabs");
assert(styles.includes(".pd-side.long") && styles.includes(".pd-side.short") && styles.includes("width: 18px; height: 18px"), "Long and short badges must be green/red rounded squares");
assert(styles.includes('html[data-theme="light"] .pd-side.long { color: #06281c; }'), "Light theme long badges must use the shared green button text color");
assert(styles.includes(".positions-dock-card-head.is-order"), "Order headings must share the order card grid");
assert(source.includes('row.order_kind === "maker" ? "maker-fallback"'), "Maker rows must route through the durable maker-fallback command");
assert(source.includes("client_request_id: row.client_request_id") && source.includes("cancel_only: true"), "Maker cancel must carry the client_request_id plus cancel_only");
assert(source.includes("limit_order_id: row.source_id"), "Limit rows must cancel/chase by the numeric source id");
assert(source.includes('row.order_kind === "maker" ? "取消" : "撤单"'), "Maker cancel button must read 取消 while limit reads 撤单");
assert(source.includes("row.limit_price") && source.includes("row.position_amount") && source.includes("row.average_price"), "Order cards must display the backend field names");
assert(source.includes("skipCloseConfirmation") && source.includes("useState(false)"), "Close confirmation bypass must default to off for each drawer session");
assert(source.includes("盈利单") && source.includes("亏损单") && source.includes("总盈亏") && source.includes("一键平盈利单") && source.includes("一键平亏损单") && source.includes("一键平全部单"), "Position drawer must expose pnl summary and batch close actions");
assert(!source.includes("<em>{profitRows.length}</em>") && !source.includes("<em>{lossRows.length}</em>") && source.includes("signedPnl(totalPnl)"), "Pnl summary must omit per-order counts and keep the total pnl");
assert(styles.includes(".positions-dock-pnl-summary { display: flex") && styles.includes("border: 1px solid var(--line)") && styles.includes(".positions-dock-pnl-item + .positions-dock-pnl-item") && styles.includes("border-left: 1px solid var(--line)"), "Pnl summary must sit in one boxed group divided by vertical rules");
assert(styles.includes(".positions-dock-pnl-summary { display: flex; align-items: center; height: 34px") && styles.includes("min-width: 92px") && styles.includes("justify-content: space-between") && styles.includes("min-width: 44px"), "Pnl fields must match the taller batch buttons with reserved digit room");
assert(source.includes("positionPnl(row, prices)") && source.includes("closePositions(targetRows)"), "Batch close actions must use the live mark pnl grouping and durable close command path");
assert(source.includes("exchange_refresh_required") && source.includes('tradeApi.history("all", 1, signal, 10, false)'), "History must refresh the local snapshot to recover manual-order financials");
assert(source.includes("position_origin === \"exchange_external\"") && source.includes("nullableSignedPnl(row.pnl)"), "History cards must label manual rows and preserve nullable pnl fields");
assert(source.includes('type="checkbox"') && source.includes("checked={skipCloseConfirmation}") && source.includes("无需确认"), "Position actions heading must expose the no-confirm checkbox");
assert(source.includes("positions-dock-no-confirm-toggle") && source.includes('aria-label="无需确认"'), "No-confirm checkbox must sit in the shared transaction toolbar");
assert(source.includes('{tab === "positions" && <label className="positions-dock-no-confirm-toggle"'), "No-confirm checkbox must only render on the positions tab");
assert(source.includes("skipCloseConfirmation ? void closePosition(row) : setConfirmRow(row)"), "Checked no-confirm option must submit close without opening the confirmation dialog");
assert(source.includes('className={`positions-dock-row${row.symbol === selectedSymbol ? " is-selected" : ""}`} role="row" tabIndex={0}') && source.includes("onClick={openChart}"), "Position rows must open the matching chart from non-action cells");
assert(styles.includes(".positions-dock-row.is-selected { background: color-mix(in srgb, var(--green) 14%, transparent); }"), "The selected symbol row must keep a light green background");
assert(source.includes("event.stopPropagation(); setTpRow(row)") && source.includes("event.stopPropagation(); skipCloseConfirmation ?"), "Position action buttons must not trigger row chart navigation");
assert(source.includes("confirmRow &&"), "Unchecked close actions must keep the confirmation dialog");
assert(styles.includes(".positions-dock-no-confirm-toggle") && styles.includes('input[type="checkbox"]'), "No-confirm checkbox must have compact toolbar styles");
assert(source.includes("positions-dock-resize-handle") && source.includes("setDockHeight") && source.includes("onPointerMove={moveResize}"), "Transaction drawer must expose a pointer-resizable height handle");
assert(source.includes('role="separator"') && source.includes('aria-orientation="horizontal"') && source.includes("onKeyDown={keyResize}"), "Drawer resize handle must be keyboard accessible");
assert(source.includes("event.isPrimary") && source.includes('window.addEventListener("resize", constrainHeight)'), "Drawer resizing must ignore secondary pointers and clamp the saved height after viewport changes");
assert(styles.includes("--positions-dock-min-height") && styles.includes("min-height: var(--positions-dock-min-height)") && styles.includes(".positions-dock.is-resizing"), "Drawer resizing must retain the existing minimum height and suppress transition jitter");
assert(source.includes("<span>仓位/保证金</span><span>开仓价/现价</span>") && source.includes("<span>保本</span><span>操作</span>") && !source.includes("<span>保证金</span>") && !source.includes("<span>现价</span>"), "Positions header must merge 仓位/保证金 and 开仓价/现价 and add the 保本 column");
assert(source.includes("{fmt(notional)} / {fmt(row.margin)} U") && source.includes("{fmt(entry, 4)} / {fmt(mark, 4)}"), "Merged position cells must divide the values with /");
assert(source.includes('className="pd-be-set"') && source.includes("一键保本") && source.includes("event.stopPropagation(); setBeRow(row)"), "Each position row must expose the 一键保本 button after 止盈 without triggering row navigation");
assert(source.includes('tradeApi.submitCommand("break-even", { position_id: row.id, mode })') && source.includes("设置保本损") && source.includes("含手续费保本") && source.includes("不含手续费保本"), "Break-even dialog must mirror the iOS 设置保本损 options through the durable break-even command");
assert(source.includes("const withFeeDisabled = busy !== null || (pnl > 0 && pnl <= fee);") && source.includes("disabled={withFeeDisabled}"), "含手续费保本 must stay disabled while the floating pnl cannot cover the fees, matching iOS");
assert(source.includes("selectedSymbol: string"), "PositionsDock must receive the selected symbol for the row highlight");
assert(styles.includes(".be-metrics") && styles.includes(".be-option"), "Break-even dialog must ship its metric box and option-button styles");

console.log("transaction drawer: pagination, local snapshot, headings and side badges passed");
