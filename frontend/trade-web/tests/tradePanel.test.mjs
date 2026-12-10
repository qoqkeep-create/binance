import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const panel = readFileSync(fileURLToPath(new URL("../src/TradePanel.tsx", import.meta.url)), "utf8");
const api = readFileSync(fileURLToPath(new URL("../src/lib/tradeApi.ts", import.meta.url)), "utf8");
const app = readFileSync(fileURLToPath(new URL("../src/App.tsx", import.meta.url)), "utf8");
const dock = readFileSync(fileURLToPath(new URL("../src/PositionsDock.tsx", import.meta.url)), "utf8");

if (!panel.includes("const FEE_RATE = 0.001") || !panel.includes("risk / (ratio + (includeFee ? FEE_RATE : 0))")) {
  throw new Error("Position estimate must mirror iOS: risk / (ratio + fee only when include-fee on)");
}
if (!panel.includes("const isLong = stop < entry")) {
  throw new Error("Side must auto-derive: stop below entry = long, above = short");
}
if (!panel.includes("include_fee: includeFee") || !panel.includes("止损含手续费") || !panel.includes("ratio + (includeFee ? FEE_RATE : 0)") || !panel.includes("return raw === null ? false : raw === \"true\";")) {
  throw new Error("Include-fee toggle must default off (iOS parity) and drive both preview sizing and payload");
}
if (!panel.includes("trade-risk-box") || !panel.includes("setStopDialogOpen(true)") || !panel.includes("<StopLossDialog") || !panel.includes("<StrategyDialog") || panel.includes('onNavigate("strategy")')) {
  throw new Error("Stop-loss box and strategy row must open the shared dialogs; strategy create/edit stays in the dialog");
}
const pages = readFileSync(fileURLToPath(new URL("../src/Pages.tsx", import.meta.url)), "utf8");
if (!pages.includes('id="account-stop-loss"') || !pages.includes('id="account-strategy"') || pages.includes('id="account-strategy-editor"')) {
  throw new Error("Account page must host the 50-300 step-1 stop-loss slider and strategy anchors; the old inline strategy editor is removed");
}
if (!panel.includes("输入止损价") || panel.indexOf("trade-settings-btn") < panel.indexOf("trade-submit")) {
  throw new Error("Open button must read 输入止损价 before stop entry; settings button sits below it");
}
if (!panel.includes("trade-paste-icon") || !panel.includes("trade-input-wrap") || panel.includes("pg-notice") || !panel.includes("stopPriceRequest")) {
  throw new Error("Paste icon inside stop input; no notices in right panel; stop price injectable from chart right-click");
}
const apiSrc = readFileSync(fileURLToPath(new URL("../src/lib/tradeApi.ts", import.meta.url)), "utf8");
if (!apiSrc.includes('setStopLoss: (amount: number) => post<unknown>("/account/stop-loss", { amount: String(amount) })')) {
  throw new Error("Stop-loss save must post the backend-required amount field, not stop_loss_amount");
}
const cssSrc = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");
if (!panel.includes("trade-info") || !panel.includes("trade-fee-row") || panel.indexOf("trade-input-wrap") > panel.indexOf("trade-strategy\">") || panel.indexOf("trade-strategy\">") > panel.indexOf("trade-risk-box") || panel.indexOf("trade-risk-box") > panel.indexOf("trade-fee-row") || panel.indexOf("trade-info") > panel.indexOf("trade-submit") || !panel.includes("trade-settings-popover") || panel.includes('settingsOpen && <div className="pg-confirm-backdrop"') || !panel.includes("priceScaleFormatter(price)") || !cssSrc.includes(".insight-panel, .pg-scroll { scrollbar-width: none; }") || !cssSrc.includes(".trade-info > div { display: flex; flex-direction: row; align-items: center; justify-content: space-between;") || !cssSrc.includes(".pd-actions { display: flex; gap: 6px; justify-content: flex-end; }") || !cssSrc.includes(".trade-settings-popover { position: fixed;")) {
  throw new Error("Fee row under stop price; estimates block above submit; settings in dialog; tiered prices; hidden scrollbars");
}
const dialogsSrc = readFileSync(fileURLToPath(new URL("../src/AccountDialogs.tsx", import.meta.url)), "utf8");
const pagesSrc2 = readFileSync(fileURLToPath(new URL("../src/Pages.tsx", import.meta.url)), "utf8");
if (!dialogsSrc.includes("单笔止损金额") || !dialogsSrc.includes("立即生效") || !dialogsSrc.includes("cooldown_active") || !dialogsSrc.includes("pending_amount") || !dialogsSrc.includes("step={1}") || !dialogsSrc.includes("min={minimum} max={maximum}") || !pagesSrc2.includes("<AccountRow label=\"止损金额\"") || !pagesSrc2.includes("<AccountRow label=\"止盈策略\"") || !pagesSrc2.includes("<StopLossDialog") || !pagesSrc2.includes("<StrategyDialog") || !pagesSrc2.includes("onChanged={() => void load(false)}") || !panel.includes("<StopLossDialog") || !panel.includes("<StrategyDialog") || !cssSrc.includes(".acct-dialog { width: min(420px, 92vw);") || !cssSrc.includes("padding: 7px 0;")) {
  throw new Error("Account rows open iOS-parity stop-loss / strategy dialogs reused by trade panel; nav chip slightly shorter");
}
if (!dialogsSrc.includes("export function StrategyEditorDialog") || !dialogsSrc.includes("<StrategyEditorDialog") || !dialogsSrc.includes("说明：R 是指基准止损金额") || !dialogsSrc.includes("剩余仓位") || !dialogsSrc.includes("当盈利达到") || !dialogsSrc.includes("不减仓") || !dialogsSrc.includes("不移动止损位") || !dialogsSrc.includes("移动到") || !dialogsSrc.includes("当前浮盈 −") || !dialogsSrc.includes("累计减仓不能超过 100%") || !dialogsSrc.includes("strategySave({") || !cssSrc.includes(".strategy-level-card") || !cssSrc.includes(".strategy-radio") || !cssSrc.includes(".strategy-editor-dialog")) {
  throw new Error("Strategy create/edit must use the iOS-structured popup: name, R note, L1-L5 cards, reduce/stop radios, validation and save");
}
if (!dialogsSrc.includes('className="strategy-move-badge">一次') || !dialogsSrc.includes('className="strategy-move-badge">持续') || !cssSrc.includes(".strategy-move-badge { display: inline-flex; align-items: center; padding: 1px 6px; border: 1px solid var(--line); border-radius: 4px; background: var(--bg-elevated);")) {
  throw new Error("止盈移动方式的 一次/持续 文字必须带文字底和边框");
}
if (!dialogsSrc.includes("strategyLevelText") || !dialogsSrc.includes("acct-strategy-card") || !dialogsSrc.includes("acct-strategy-card-levels") || !dialogsSrc.includes("删除策略") || !dialogsSrc.includes("acct-strategy-edit") || dialogsSrc.includes("acct-strategy-card-actions") || !dialogsSrc.includes("确认使用策略") || !dialogsSrc.includes("确定使用“") || !cssSrc.includes(".acct-strategy-dialog { width: min(640px, 94vw); }") || !cssSrc.includes(".acct-strategy-card-levels") || !cssSrc.includes(".acct-strategy-edit") || !cssSrc.includes(".strategy-use-backdrop { z-index: 75; }")) {
  throw new Error("Strategy list must show iOS-style cards with title/details, left delete and top-right edit icons, no enable button, and a use-confirmation dialog on card click");
}
if (panel.includes("trade-side-row") || panel.includes("止损价低于现价为多") || !panel.includes('className={`trade-submit ${isLong ? "is-long" : "is-short"}`}') || !cssSrc.includes(".trade-submit.is-short { background: var(--red); color: #ffffff; }")) {
  throw new Error("No long/short hint row; submit button itself shows 市价开多/开空 and colors green/red");
}
if (!cssSrc.includes(".trade-field > span:first-child { flex: none; white-space: nowrap; }")) {
  throw new Error("Stop-price label must stay on one line");
}
if (!cssSrc.includes(".trade-field { display: flex; flex-direction: column; align-items: stretch; gap: 6px; color: var(--muted); font: 13px var(--font-ui); }") || !cssSrc.includes(".trade-field input { width: 100%; height: 34px;") || !cssSrc.includes(".trade-risk-box { display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; height: 34px;") || !cssSrc.includes(".trade-strategy .trade-strategy-link { display: flex; align-items: center; justify-content: space-between; gap: 4px; width: 100%; height: 34px;") || !cssSrc.includes(".trade-panel { display: flex; flex-direction: column; gap: 14px;")) {
  throw new Error("Trade panel must use stacked labels with uniform full-width 40px controls and looser rhythm");
}
const styles = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");
if (!styles.includes(".trade-type-row button.active::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: 2px; height: 2px; border-radius: 1px; background: var(--green); }")) {
  throw new Error("Market/limit selection must use the timeframe-style green underline, not a bordered chip");
}
if (!dock.includes("pg-tp-btn") || !dock.includes("自动止盈") || !dock.includes("TpLevels") || !dock.includes("strategy_config")) {
  throw new Error("Transaction drawer position tab must expose 自动止盈 button (left of 立即平仓) showing the bound strategy levels");
}
for (const marker of ["strategy_id", "strategy_name", "strategy_config", "include_fee: includeFee", "payload, attemptKeyRef.current)", "pollCommand(id)"]) {
  if (!panel.includes(marker)) throw new Error(`Open command payload/flow missing ${marker}`);
}
if ((panel.match(/void submitOpen\(\)/g) || []).length !== 1) {
  throw new Error("UNKNOWN open outcome must not auto-resubmit (submit only via confirm button)");
}
if (!panel.includes("确认继续？") || !panel.includes("pg-confirm-backdrop")) {
  throw new Error("Real open submission requires a second confirmation dialog");
}
if (!api.includes("idempotencyKey?: string") || !api.includes('"/strategy/list"')) {
  throw new Error("tradeApi must support stable idempotency keys and the strategy list");
}
if (app.includes("pulse-mode-toggle") || app.includes('useState<"trade" | "pulse">') || !app.includes("<TradePanel symbol={selectedSymbol}") || !app.includes('visible={activeNav === "行情"}') || app.indexOf('className="price-card"') > app.indexOf("insight-card trade-card") || app.indexOf("insight-card trade-card") > app.indexOf("insight-card pulse-card") || !styles.includes(".insight-card { margin: 0 0 18px;") || !styles.includes(".price-card { margin: 0 0 22px;") || !styles.includes("grid-template-columns: 256px minmax(450px, 1fr) 280px")) {
  throw new Error("Insight panel must be one stacked page: standalone price card, then trade card, then pulse card, with a wider column and no mode toggle");
}

for (const marker of ["makerPending", "maker-status", 'maker-fallback', 'cancel_only: true', "等待成交中", "只做 Maker", "runMakerAction(\"cancel\")", "runMakerAction(\"chase\")", 'state === "PENDING_MAKER"', "makerPending && (() => {", "市价", "开仓价"]) {
  if (!panel.includes(marker)) throw new Error(`Maker pending open flow missing ${marker}`);
}
for (const marker of ["OpenSuccess", "openSuccess", "hasConfirmedPosition", "开仓成功", "查看持仓", "onOpenSuccess", "onViewPosition", "viewOpenedPosition"]) {
  if (!panel.includes(marker)) throw new Error(`Successful open receipt is missing ${marker}`);
}
if (!panel.includes("completeMaker") || !panel.includes('status: "filled"') || !panel.includes("maker-fill-progress") || !panel.includes("viewMakerPosition")) {
  throw new Error("Maker partial/full fill must morph the same dialog to success with a live quantity progress, not pop a separate success dialog");
}
if (!panel.includes("makerPending.status === \"filled\"") || !panel.includes("fmtQty(filled)") || !panel.includes("fmtQty(total)")) {
  throw new Error("Maker dialog must keep polling while pending and always show filled/total quantity");
}
if (!app.includes("handleOpenSuccess") || !app.includes("handleViewPosition") || !app.includes("setDockOpen(true)") || !app.includes("void refreshPositions()")) {
  throw new Error("App must refresh positions after entry and open the transaction drawer for 查看仓位");
}
if (!api.includes("client_request_id: string") || !api.includes("result?: CommandResult")) {
  throw new Error("tradeApi must expose client_request_id on order rows and command result data");
}
if (!styles.includes(".maker-pending-prices") || !styles.includes(".maker-waiting::before") || !styles.includes(".maker-only-badge") || !styles.includes(".pg-order-actions") || !styles.includes(".open-success footer { display: grid; grid-template-columns: 1fr;") || !styles.includes(".maker-fill-track")) {
  throw new Error("Maker waiting popup and order action styles missing");
}
if (!panel.includes('className="maker-only-badge">只做 Maker</em>') || panel.includes('<strong>{makerPending.makerPrice ? priceScaleFormatter(Number(makerPending.makerPrice)) : "—"}<em>只做 Maker</em></strong>')) {
  throw new Error("Maker-only badge must sit beside the order summary, not the entry price");
}
if (!panel.includes("trade-checklist-row") || panel.indexOf("trade-checklist-row") > panel.indexOf("trade-submit") || panel.includes("trade-indicator-box") || panel.includes("checkEntryCondition") || !panel.includes("trade-checklist-dialog") || !panel.includes("trade-checklist-backdrop") || !panel.includes('aria-modal="false"') || !panel.includes("开仓信息校验") || !cssSrc.includes(".trade-checklist-row")) {
  throw new Error("开仓信息校验 trigger row must replace the inline 3m indicator card above submit button and open the 5-item checklist dialog");
}
if (!cssSrc.includes(".pg-confirm-backdrop.trade-checklist-backdrop { justify-content: flex-end; align-items: center; background: transparent; pointer-events: none; }") || !cssSrc.includes("pointer-events: auto;") || !cssSrc.includes("border-right: 0;")) {
  throw new Error("开仓信息校验 dialog must dock flush to the right edge and allow pointer passthrough to the chart behind it");
}
if (!panel.includes("trade-checklist-score-card") || !panel.includes("evaluateEntryChecklist") || !cssSrc.includes(".trade-checklist-score-card")) {
  throw new Error("开仓信息校验 dialog must render the scoring and recommendation card at the bottom");
}
if (!panel.includes("没有交易计划，无法开仓") || !panel.includes("findAnalysisRecord(loadAnalysisRecords(user?.id), symbol)")) {
  throw new Error("Opening a position without a saved trade plan must be blocked with 没有交易计划，无法开仓");
}

console.log("TradePanel v1 contract tests passed");
