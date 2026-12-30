import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/PositionsDock.tsx", import.meta.url)), "utf8");
const api = readFileSync(fileURLToPath(new URL("../src/lib/tradeApi.ts", import.meta.url)), "utf8");
const styles = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

assert(api.includes("/trade/order/list?dock=1") && source.includes("orderSnapshot?.active_count") &&
  source.includes('委托${activeCount > 0 ? ` ${activeCount}` : ""}') && source.includes("orderSnapshot?.items.map"),
  "Order tab uses the account-wide working count, hides zero and renders the same snapshot");
assert(source.includes("[active, open, reloadVersion, tradeRevision]") && source.includes("controller.signal.aborted") &&
  source.includes("window.setTimeout(refresh, 5000)"), "Refresh orders across tabs and reject obsolete responses");
assert(source.includes('tradeApi.history(filter, 1, signal, 10, true)'), "History drawer must use the local snapshot fast path");
assert(source.includes('tradeApi.history(filter, nextPage, undefined, 10, true)'), "History pagination must keep using the local snapshot fast path");
assert(source.includes("pagination.has_next"), "History drawer must follow the backend has_next pagination field");
assert(source.includes('const HISTORY_FILTERS = [["all", "全部"], ["day", "一天内"], ["three-days", "三天"], ["week", "一周"]] as const;'), "History drawer must mirror the iOS time-period chips and backend filter keys");
assert(source.includes('{tab === "history" && <div className="positions-dock-history-filters"'), "Time-period chips must sit on the right side of the history toolbar");
assert(source.includes("setHistoryFilter(value)") && source.includes("historyFilterRef.current") && source.includes("[historyFilter, loadHistory, open, tab]"), "Switching the period must refetch page one and discard stale pages from the previous period");
assert(source.includes("filter !== historyFilterRef.current"), "Paginated history must drop pages that finish after the period changed");
assert(styles.includes(".positions-dock-history-filters") && styles.includes(".positions-dock-filter.active"), "History period chips must use the compact right-aligned toolbar styles");
assert(source.includes('className="positions-dock-history-footer"') && source.includes('已加载 ${history.length}/${historyTotal} 条') && source.includes('"加载更多"'), "History drawer must pin an already-loaded/total footer with a manual load-more button");
assert(styles.includes(".positions-dock-history-footer { display: flex; align-items: center; justify-content: center") && styles.includes(".positions-dock-history-footer button { padding: 0; border: 0; background: transparent") && !styles.includes(".positions-dock-history-footer { flex: none"), "The already-loaded/load-more line must sit at the end of the scrolling list as plain text without a pinned box");
assert(source.includes("onScroll"), "History drawer must load additional pages while scrolling");
assert(source.includes("positions-dock-card-head is-order") && source.includes("positions-dock-card-head is-history"), "Orders and history need column headings");
assert(source.includes("<span>开仓时间</span><span>平仓时间</span><span>持仓时间</span>"), "History header must expose open time, close time, and holding duration columns");
assert(source.includes("formatEast8ShortTime(row.opened_at") && source.includes("formatEast8ShortTime(row.closed_at") && source.includes("formatHoldingDuration(row.opened_at, row.closed_at"), "History rows must render East-8 simplified open/close times and holding duration");
assert(styles.includes(".positions-dock-card-head.is-history") && styles.includes(".positions-dock-card.is-history"), "History heading and cards must share the compressed 10-column grid");
assert(source.includes("<small>/usdt</small>"), "Transaction drawer symbols must use the compact /usdt quote label");
assert(source.includes('className="pd-symbol"><em className={`pd-side') && source.includes('className="pd-card-symbol"><span className={`pd-side'), "Side badges must precede symbols in all transaction tabs");
assert(styles.includes(".pd-side.long") && styles.includes(".pd-side.short") && styles.includes("width: 18px; height: 18px"), "Long and short badges must be green/red rounded squares");
assert(styles.includes(".pd-side.long { color: var(--action-text); background: var(--action-bg); }"), "Long badges must use the theme's solid action colors");
const lightTheme = styles.match(/:root\[data-theme="light"\]\s*\{([^}]+)\}/)?.[1];
assert(/--action-text:\s*#fff(?:fff)?\s*;/i.test(lightTheme ?? ""), "Light-theme solid green actions must have white text");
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
assert(source.includes("exchange_refresh_required") && source.includes('tradeApi.history(filter, 1, signal, 10, false)'), "History must refresh the local snapshot to recover manual-order financials");
assert(source.includes("position_origin === \"exchange_external\"") && source.includes("nullableSignedPnl(row.pnl, missing)"), "History cards must label manual rows and preserve nullable pnl fields");
assert(source.includes('row.settlement_status === "failed" ? "无法核对" : "待核对"'), "Terminal manual history rows must read 无法核对 instead of 待核对");
assert(source.includes('type="checkbox"') && source.includes("checked={skipCloseConfirmation}") && source.includes("无需确认"), "Position actions heading must expose the no-confirm checkbox");
assert(source.includes("positions-dock-no-confirm-toggle") && source.includes('aria-label="无需确认"'), "No-confirm checkbox must sit in the shared transaction toolbar");
assert(source.includes('{tab === "positions" && <label className="positions-dock-no-confirm-toggle"'), "No-confirm checkbox must only render on the positions tab");
assert(source.includes("skipCloseConfirmation ? void closePosition(row) : setConfirmRow(row)"), "Checked no-confirm option must submit close without opening the confirmation dialog");
assert(source.includes('className={`positions-dock-row${row.symbol === selectedSymbol ? " is-selected" : ""}`} role="row" tabIndex={0}') && source.includes("onClick={openChart}"), "Position rows must open the matching chart from non-action cells");
assert(styles.includes(".positions-dock-row.is-selected { background: color-mix(in srgb, var(--green) 14%, transparent); }"), "The selected symbol row must keep a light green background");
assert(source.includes("event.stopPropagation(); setTpRow(row)") && source.includes("event.stopPropagation(); skipCloseConfirmation ?"), "Position action buttons must not trigger row chart navigation");
assert(source.includes("confirmRow &&"), "Unchecked close actions must keep the confirmation dialog");
assert(source.includes(">立即平仓</button>") && source.indexOf(">立即平仓</button>") < source.indexOf('"Maker 平仓"') &&
  source.includes('tradeApi.submitCommand("position-close-maker", { position_id: row.id })') &&
  source.includes('tradeApi.submitCommand("position-close", { position_id: row.id })'),
  "Post-only close must follow the independent market action and send only the position ID");
assert(source.includes("skipCloseConfirmation ? void submitMakerClose(row) : setMakerConfirm(row)") &&
  source.includes("已挂单[maker]") && source.includes("Maker 委托待核对") &&
  source.includes('className="pg-close-btn" disabled={closing}'),
  "Honor confirmation preference and keep market takeover enabled while the Maker order is working");
assert(styles.includes(".positions-dock-no-confirm-toggle") && styles.includes('input[type="checkbox"]'), "No-confirm checkbox must have compact toolbar styles");
assert(source.includes("positions-dock-resize-handle") && source.includes("setDockHeight") && source.includes("onPointerMove={moveResize}"), "Transaction drawer must expose a pointer-resizable height handle");
assert(source.includes('className="positions-dock-content"') && styles.includes(".positions-dock-content { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; overflow: hidden; container: trading-dock / inline-size; }"), "Drawer content must isolate overflow clipping and container queries so the resize hit zone can extend across the bottom divider");
assert(styles.includes(".positions-dock-resize-handle { position: absolute; z-index: 15; bottom: -11px; left: 0; right: 0; height: 22px; cursor: ns-resize; touch-action: none; }") && styles.includes(".positions-dock-resize-handle:hover::after, .positions-dock-resize-handle:focus-visible::after, .positions-dock.is-resizing .positions-dock-resize-handle::after { background: var(--green); }"), "Drawer resize handle must provide a centered 22px hit zone across the bottom edge with hover/active feedback");
assert(source.includes('role="separator"') && source.includes('aria-orientation="horizontal"') && source.includes("onKeyDown={keyResize}"), "Drawer resize handle must be keyboard accessible");
assert(source.includes("event.isPrimary") && source.includes('window.addEventListener("resize", constrainHeight)'), "Drawer resizing must ignore secondary pointers and clamp the saved height after viewport changes");
assert(source.includes("Math.min(DEFAULT_DOCK_HEIGHT, window.innerHeight * 0.58)") && styles.includes(".positions-dock { min-height: 0; }") && styles.includes(".positions-dock.is-resizing"), "Drag resizing must enforce the responsive floor without clamping the opening animation");
assert(styles.includes("transition: height .24s ease") && styles.includes("@media (prefers-reduced-motion: reduce) { .positions-dock { transition: none; } }"), "Both drawer directions must use the same height transition and honor reduced motion");
assert(source.includes("<span>仓位/保证金</span><span>开仓价/现价</span>") && source.includes("<span>保本</span><span>操作</span>") && !source.includes("<span>保证金</span>") && !source.includes("<span>现价</span>"), "Positions header must merge 仓位/保证金 and 开仓价/现价 and add the 保本 column");
assert(source.includes("{fmt(notional)} / {fmt(row.margin)} U") && source.includes("{fmt(entry, 4)} / {fmt(mark, 4)}"), "Merged position cells must divide the values with /");
assert(source.includes('className={`pd-be-set${isBreakEvenSet(row) ? " is-set" : ""}`}') && source.includes('"已设置保本" : "一键保本"') && source.includes("event.stopPropagation(); setBeRow(row)"), "Each position row must expose the 一键保本/已设置保本 button after 止盈 without triggering row navigation");
assert(source.includes('tradeApi.submitCommand("break-even", { position_id: row.id, mode })') && source.includes("设置保本损") && source.includes("含手续费保本") && source.includes("不含手续费保本"), "Break-even dialog must mirror the iOS 设置保本损 options through the durable break-even command");
assert(source.includes('onClick={() => { setSelectedMode("with_fee"); setError(""); }}') && source.includes('onClick={() => void submit(selectedMode)}') && source.includes(': "确定"}</button>'), "Break-even dialog must require clicking 确定 after selecting an option");
assert(source.includes("已挂止损单：") && source.includes("已挂止盈单：") && source.includes('aria-label="已设置保本"'), "Set break-even dialog must display stop-loss and take-profit order details");
assert(source.includes("当前由一键保本设置了止盈单：") && source.includes("重新设置止盈单将覆盖之前的一键保本止盈单！"), "Take-profit dialog must warn before overriding a break-even take-profit order");
assert(source.includes("const withFeeDisabled = busy !== null || withFeeUnavailable;") && source.includes("disabled={withFeeDisabled}"), "含手续费保本 must stay disabled while the floating pnl cannot cover the fees, matching iOS");
assert(source.includes("selectedSymbol: string"), "PositionsDock must receive the selected symbol for the row highlight");
assert(styles.includes(".be-metrics") && styles.includes(".be-option"), "Break-even dialog must ship its metric box and option-button styles");
assert(styles.includes(".positions-dock-topbar { min-height: 43px"), "Transaction toolbar must pin one shared height across 持仓/委托/历史 so tab switches stop jumping");
assert(styles.includes(".positions-dock-body { flex: 1 1 auto; min-height: 0; height: auto; max-height: none; overflow: hidden; background: var(--panel); }") && !styles.includes("calc(100% - 36px)"), "Drawer body must fill the remaining height instead of assuming the old 36px toolbar");
assert(styles.includes(".order-action { padding: 3px 9px; border: 1px solid var(--line); border-radius: 4px; background: transparent; color: var(--green); font: 11px var(--font-ui); white-space: nowrap; min-width: 60px; }"), "Cancel and chase buttons must never wrap and must keep a stable width while showing 处理中…");
assert(/minmax\(72px, \.75fr\) repeat\(6, minmax\(80px, 1fr\)\) minmax\(128px, \.8fr\)/.test(styles) && /minmax\(62px, \.72fr\) repeat\(2, minmax\(90px, 1fr\)\) minmax\(112px, \.8fr\)/.test(styles), "Order card action columns must reserve room for two nowrap buttons at every breakpoint");
assert(styles.includes("container: trading-dock / inline-size") && styles.includes("@container trading-dock (max-width: 950px) { .positions-dock-tabs { flex: none; }.positions-dock-overview { min-width: 0; margin-left: auto; justify-content: flex-start; gap: 8px; overflow-x: auto; scrollbar-width: none; }"), "Narrow trading drawers must keep the toolbar single-row with a hidden-scrollbar scrolling summary so tab switches never reflow the height");

console.log("transaction drawer: pagination, local snapshot, headings and side badges passed");
