import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/KlineChart.tsx", import.meta.url)), "utf8");
const indicators = readFileSync(fileURLToPath(new URL("../src/lib/chartIndicators.ts", import.meta.url)), "utf8");
const band = readFileSync(fileURLToPath(new URL("../src/lib/supertrendBand.ts", import.meta.url)), "utf8");
const macd = readFileSync(fileURLToPath(new URL("../src/lib/macdHistogram.ts", import.meta.url)), "utf8");
const stline = readFileSync(fileURLToPath(new URL("../src/lib/supertrendLine.ts", import.meta.url)), "utf8");
const positionOverlay = readFileSync(fileURLToPath(new URL("../src/PositionToolOverlay.tsx", import.meta.url)), "utf8");
const positionTools = readFileSync(fileURLToPath(new URL("../src/lib/positionTools.ts", import.meta.url)), "utf8");
const positionCss = readFileSync(fileURLToPath(new URL("../src/position-tools.css", import.meta.url)), "utf8");

if (source.includes("tv-advanced-chart") || source.includes("widgets.tradingview-widget.com") || source.includes("TradingViewWidget")) {
  throw new Error("Web K-line must be self-rendered, not the TradingView iframe widget");
}
for (const marker of ["createChart", "CandlestickSeries", "LineSeries", 'from "lightweight-charts"', 'from "./lib/macdHistogram"', 'from "./lib/supertrendBand"']) {
  if (!source.includes(marker)) throw new Error(`K-line chart must use lightweight-charts: ${marker}`);
}
if (!source.includes('buildChartIndicators, type ChartIndicatorSeries } from "./lib/chartIndicators"')) {
  throw new Error("K-line chart must reuse the shared indicator series");
}
for (const marker of ["ema21", "ema55", "ema144", "supertrend", "macd", "stoch", "kdj"]) {
  if (!indicators.includes(marker)) throw new Error(`Indicator series missing ${marker}`);
}
if (!indicators.includes("rsv = range > 0 ? (100 * (candles[index].close - lowest)) / range : 0") || !indicators.includes("3 * nextK - 2 * nextD")) {
  throw new Error("KDJ must mirror the iOS advanceKDJ (flat-range RSV=0, J=3K−2D)");
}
if (!indicators.includes("let kValue = 50;") || !indicators.includes("let dValue = 50;")) {
  throw new Error("KDJ K/D must seed at 50 like iOS");
}
if (!indicators.includes("2 * (dif[index]! - dea[index]!)")) {
  throw new Error("MACD histogram must follow the iOS 2×(DIF−DEA) convention");
}
if (!indicators.includes("multiplier = 6") || !indicators.includes("length = 10")) {
  throw new Error("Supertrend must mirror the iOS 10/×6 parameters");
}
if (!source.includes("const AUTO_BAR_SPACING = 7.6") || !source.includes("autoVisibleBars()")) {
  throw new Error("Auto view must size visible bars by bar spacing (iOS-like), not a fixed count");
}
if (!source.includes("autoscaleInfoProvider: () => visiblePriceScale(")) {
  throw new Error("Custom series must autoscale from the visible range only");
}
if (!indicators.includes("prevUpper !== null && candle.close > prevUpper")) {
  throw new Error("Supertrend flip must use the previous final band (TradingView ta.supertrend)");
}
if (!source.includes('from "./lib/supertrendBand"') || !source.includes("bandRef.current?.setData(")) {
  throw new Error("Supertrend must render a configurable fill band");
}
if (!band.includes("a.direction !== b.direction") || !stline.includes("style_linebr")) {
  throw new Error("Supertrend bull/bear segments must break at reversals and show the tail bar");
}
if (!source.includes("IndicatorSettingsPanel") || !source.includes("mergeIndicatorSettings(preference.indicators)")) {
  throw new Error("Indicator master settings panel must be wired to preferences");
}
const intervalPrefs = readFileSync(new URL("../src/lib/intervalPreferences.ts", import.meta.url), "utf8");
if (!source.includes("IntervalSettingsPanel") || !source.includes("readFavoriteIntervals()")
    || !intervalPrefs.includes('DEFAULT_FAVORITE_INTERVALS: readonly ChartInterval[] = ["3m", "5m", "15m", "1h", "4h", "1d"]')
    || !intervalPrefs.includes("MAX_FAVORITE_INTERVALS = 7")) {
  throw new Error("Interval picker must mirror the iOS favorites and settings panel");
}
if (source.includes("?? 60") || !source.includes("const width = intervalSeconds[selectedInterval];")) {
  throw new Error("Bucket width must come from intervalSeconds; a silent 60s fallback appends 1m bars onto larger periods (3m overlap)");
}
// The chart instance is created once; symbol switches only fetch + setData, never rebuild.
if (!source.includes("chartRef.current = chart;") || !source.includes("}, []);")) {
  throw new Error("The lightweight-charts instance must mount once");
}
if (!source.includes("}, [hydrating, symbol, selectedInterval, attempt, renderData]);")) {
  throw new Error("Symbol switches must reuse the mounted chart and load once");
}
if (!source.includes("candleRef.current.setData(") || source.includes("createChart(container") === false) {
  throw new Error("Symbol switches must update data on the existing series");
}

if (!band.includes("data.visibleRange") || !band.includes("range.from - 1")) {
  throw new Error("Supertrend band must clip to the visible range to avoid edge stacking");
}
if (!macd.includes("strokeRect") || !macd.includes("fillRect")) {
  throw new Error("MACD histogram must render solid positive and hollow negative bars");
}
if (!source.includes("renderData(candlesRef.current, false, true)") || !source.includes("candleRef.current.update(")) {
  throw new Error("Live ticks must update only the tail bar, not rebuild all series");
}
if (!source.includes("kline-loading") || !source.includes("kline-bars")) {
  throw new Error("An iOS-style equalizer-bar loading overlay must cover the chart while loading");
}
if (!source.includes('from "./lib/klineCache"') || !source.includes("getCachedKlines(cacheSymbol, selectedInterval)") || !source.includes("putCachedKlines(cacheSymbol,")) {
  throw new Error("Symbol switches must use the shared client SWR cache for instant revisits");
}
const app = readFileSync(fileURLToPath(new URL("../src/App.tsx", import.meta.url)), "utf8");
if (!app.includes("prefetchKlines(row.symbol, chartPreference.interval)")) {
  throw new Error("Market rows must prefetch klines on hover for instant switches");
}
if (!app.includes('(["行情", "信号", "历史", "账户"] as NavItem[])') || !app.includes('target="_blank"') || !app.includes(">练习</a>") || app.includes("记事") || app.includes("引擎") || app.includes("持仓") || app.includes("nav-index")) {
  throw new Error("Main nav must omit 引擎, 记事 and the standalone 持仓 page, keep the remaining order without index numbers, and open 练习 in a new tab");
}
const pages = readFileSync(fileURLToPath(new URL("../src/Pages.tsx", import.meta.url)), "utf8");
if (pages.includes("颜色模式") || pages.includes("onToggleTheme")) {
  throw new Error("Account page must not duplicate the outer theme toggle");
}
const styles = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");
const klineCss = readFileSync(fileURLToPath(new URL("../src/kline-chart.css", import.meta.url)), "utf8");
if (!styles.includes(".timeframe.active::after") || styles.includes(".timeframe.active { font-weight: 600; background: #2DBD85")) {
  throw new Error("Timeframe selection must use a green short underline + bold text, not the solid nav chip");
}
{
  const vmActive = klineCss.slice(klineCss.indexOf(".view-mode.active {"), klineCss.indexOf("}", klineCss.indexOf(".view-mode.active {")));
  if (!vmActive.includes("color: var(--green)") || vmActive.includes("border-color")) {
    throw new Error("自动/手动 selected state must be light-green text only (描边 removed), no green outline");
  }
}
{
  const vmBlock = klineCss.slice(klineCss.indexOf(".view-mode {"), klineCss.indexOf(".view-mode:hover"));
  if (!vmBlock.includes("position: absolute") || !vmBlock.includes("bottom:") || !vmBlock.includes("left: calc(100% - max(52px, var(--view-mode-axis-width, 70px) - 4px))") || !vmBlock.includes("right: 2px;") || !vmBlock.includes("z-index: 5")) {
    throw new Error("自动 must extend from the original price-axis anchor to the right chart inset");
  }
  if (!vmBlock.includes("height: 22px") || !vmBlock.includes("justify-content: center") || !vmBlock.includes("background: color-mix(in srgb, var(--line) 42%, transparent)")) {
    throw new Error("自动 must center its label in the compact price-axis button");
  }
  const toolbarBlock = source.slice(source.indexOf('<div className="toolbar-right">'), source.indexOf("</div>", source.indexOf('<div className="toolbar-right">')));
  if (toolbarBlock.includes("view-mode") || !source.includes("kline-stage")) {
    throw new Error("自动/手动 must move out of the top toolbar into the chart stage corner");
  }
}
{
  const autoBtn = source.match(/className=\{`view-mode \$\{viewMode === "auto" \? "active" : ""\}`\}/);
  const autoBtnLine = source.slice(source.indexOf('className={`view-mode'), source.indexOf('className={`view-mode') + 900);
  if (!autoBtn || source.includes(">手动</button>") || !source.includes('aria-pressed={viewMode === "auto"}')) {
    throw new Error("缩放模式 must be one 自动 button: pressed = auto, unpressed = manual, no separate 手动 button");
  }
  if (source.includes("Maximize2") || !autoBtnLine.includes("--view-mode-axis-width") || !vmBlockText().includes("font: 600 12px var(--font-ui)")) {
    throw new Error("自动 corner button must be text-only and anchor its left edge to the live price-axis width with slightly larger bold text");
  }
  function vmBlockText() {
    return klineCss.slice(klineCss.indexOf(".view-mode {"), klineCss.indexOf(".view-mode:hover"));
  }
}
if (source.includes(">重置</button>") || !source.includes('vertTouchDrag: mode === "manual"') || !source.includes("kline-screenshot-btn") || !source.includes("copyChartScreenshotToClipboard")) {
  throw new Error("Reset button removed; auto locks vertical drag/price-axis zoom while manual allows all; screenshot button rightmost in toolbar-right");
}
if (!source.includes("kline-click-menu-auto") || !source.includes('role="menuitemcheckbox"') || !klineCss.includes(".kline-click-menu button.kline-click-menu-auto.is-active")) {
  throw new Error("Context menu must expose an Auto mode toggle with green active box and checkmark");
}
if (!source.includes('chart.priceScale("right", index).applyOptions({ autoScale: true })')) {
  throw new Error("Switching manual->auto must reset price-axis zoom too");
}
if (!source.includes("scale.setAutoScale(false)") || !source.includes("setVisibleRange({ from: vdrag.from + shift, to: vdrag.to + shift })") || !source.includes("axisPressedMouseMove: true") || !source.includes("rect.width - axisWidth")) {
  throw new Error("Manual pane drag pans without zoom; right price scale must keep mouse drag-zoom in both modes");
}
{
  const upBlock = source.slice(source.indexOf("onPointerUp"), source.indexOf("onPointerUp") + 520);
  if (source.includes("axisDrag") || !source.includes('viewModeRef.current === "auto" && !chart.priceScale("right", 0).options().autoScale') || !upBlock.includes('viewModeRef.current = "manual"') || !upBlock.includes("setViewMode(\"manual\")") || !upBlock.includes("viewModeApplyRef.current(\"manual\")")) {
    throw new Error("Releasing the pointer with the right price scale off autoScale in auto mode must downgrade the 自动 button to manual (axis drag check only)");
  }
}
if (!source.includes("subscribeVisibleLogicalRangeChange(onRange)") || !source.includes("current[0].time * 1000") || !source.includes("preserveView")) {
  throw new Error("Scrolling left must load older history via beforeOpenTime without jumping the viewport");
}
if (!source.includes("const scheduleLayoutPosLabels = useCallback") || !source.includes("queueMicrotask(() =>") || !source.includes("tradeLayoutPendingRef.current = true")) {
  throw new Error("Range/zoom layout must defer to a deduped microtask so labels read the final price scale");
}
if (!source.includes("tradeSyncRenderer = { draw: () => layoutPosLabelsRef.current() }") || !source.includes("attachPrimitive({ paneViews: () => [tradeSyncView] }") || (source.match(/layoutPosLabels\(\);/g) || []).length !== 1) {
  throw new Error("Every chart paint must sync DOM trade labels after the final price scale; only the deduped microtask may call layout directly");
}
{
  const onRangeBlock = source.slice(source.indexOf("const onRange ="), source.indexOf("subscribeVisibleLogicalRangeChange(onRange)"));
  if (onRangeBlock.includes("layoutPosLabels();") || !onRangeBlock.includes("scheduleLayoutPosLabels();")) {
    throw new Error("onRange must schedule the deferred layout, not read price coordinates before the scale recalculation finishes");
  }
}
if (!source.includes("const gen = loadGenRef.current") || !source.includes("gen !== loadGenRef.current || symbolRef.current !== symbol")) {
  throw new Error("Older-history loads must be discarded across symbol/interval changes to avoid cross-symbol cache poisoning");
}
if (!source.includes("const series = i === 0 ? candle : paneApi.getSeries()[0]")) {
  throw new Error("Main-pane crosshair prices must remain available before the Supertrend band has data");
}
if (!source.includes("Math.round(logical) as Logical") || !source.includes("kline-crosshair-v") || !source.includes("vertLine: { visible: false, labelVisible: false }") || !source.includes('listenChartPointer("move", onCrosshairMove)')) {
  throw new Error("Crosshair must snap at bar midpoints (round), self-drawn, and follow pointermove even while dragging tools");
}
if (!source.includes("if (x > rect.width - axisWidth) { clearCrosshair(); return; }")) {
  throw new Error("Crosshair must hide while the pointer is over the right price axis (axis owns its labels)");
}
if (!source.includes("if (!candles.length)") || !source.includes("retryTimer = setTimeout(() => fetchHistory(attemptNo + 1)") || !source.includes("if (retryTimer) clearTimeout(retryTimer)")) {
  throw new Error("Empty cold-start history must keep the veil and retry with backoff, never render/cache empty");
}
const cacheSrc = readFileSync(fileURLToPath(new URL("../src/lib/klineCache.ts", import.meta.url)), "utf8");
if (!cacheSrc.includes("if (candles.length) putCachedKlines")) {
  throw new Error("Prefetch must not cache empty cold-start snapshots");
}
if (!source.includes("closedThroughRef.current = Math.max(closedThroughRef.current, bucket)") || !source.includes("if (bucket <= closedThroughRef.current) return;") || !source.includes("const bucketClosed") || !source.includes("mergeBucketKline(candlesRef.current, incoming, bucket, bucketClosed)")) {
  throw new Error("Closed-bucket watermark must close larger periods only after their final source minute");
}
const merge = readFileSync(fileURLToPath(new URL("../src/lib/candleMerge.ts", import.meta.url)), "utf8");
if (!merge.includes("mergeTicker(candles: Candle[], price: number, bucketTime: number)") || !merge.includes("if (bucketTime < last.time) return candles;") || !merge.includes("bucketTime > last.time")) {
  throw new Error("Ticker merge must target the current time bucket only and seed a new bar at roll, never mutate closed history");
}
if (!source.includes("mergeBucketKline(candlesRef.current, incoming, bucket, bucketClosed)") || !source.includes("Math.floor(ts / 1000 / width) * width") || !merge.includes("volume: closed ? last.volume + incoming.volume : last.volume") || !merge.includes("if (last.seeded)") || !merge.includes("open: last.close")) {
  throw new Error("Bucket merge must count closed 1m only, seed open at previous close, and let first real 1m take over seeded open/high/low");
}
if (!source.includes("last - bars * 0.8 + 0.5") || !source.includes("last + bars * 0.2 - 0.5")) {
  throw new Error("Auto/reset view must leave 1/5 right blank with unchanged bar density");
}
{
  const bars = 131; const last = 299;
  const from = Math.max(0, last - bars * 0.8 + 0.5);
  const to = last + bars * 0.2 - 0.5;
  const fraction = (last - from + 0.5) / (to - from + 1);
  if (Math.abs(fraction - 0.8) > 1e-9 || Math.abs((to - from + 1) - bars) > 1e-9) {
    throw new Error("Auto range math must place last bar at 80% and keep span = bars");
  }
}
if (!source.includes("chart-trade-line") || !source.includes('chartPnlLabel("stop", projectedPositionPnl(row, stop))') || !source.includes("开仓 ") || !source.includes("浮盈") || !source.includes("chart-trade-axis-tag")) {
  throw new Error("Chart must draw entry/stop(loss box)/live-PnL price lines for open positions");
}
if (!source.includes("const leftEdge = 8") || !source.includes("const base = leftEdge + strip;") || !source.includes("base + strip + 8") || !source.includes("tradeContainerWidthRef.current / 6") || !source.includes("tradeLayerRef.current") || !source.includes("chart-trade-axis-tag") || !source.includes("tickDirRef.current = close >= refClose ? 1 : -1") || !source.includes("paneEl.getBoundingClientRect()") || !source.includes("kline-crosshair-time") || !source.includes("formatCrosshairTime") || !source.includes('crosshair.pane === "main"') || !source.includes('chartPnlLabel("live", projectedPositionPnl(row, close))') || !source.includes("spec.labelColor ?? spec.color") || !source.includes('order.order_kind.endsWith("take_profit")')) {
  throw new Error("Entry/stop at left edge+2 strips, PnL one strip right of them, TP at 1/6; tick-colored price line; TP orders drawn");
}
if (!source.includes('desired.set("manual-tp"') || !source.includes("#D97706") || !source.includes("manual_take_profit_price") || !source.includes("manual_take_profit_pnl")) {
  throw new Error("Manual take-profit draws a dark-orange dashed line whose left chip shows projected PnL and whose right-axis label shows the take-profit price");
}
if (!source.includes("strategy-tp-") || !source.includes("减仓 ${percentText}%浮盈") || !source.includes("initial_stop_price") || !source.includes("exchange_size") || !source.includes("executedPercent >= cumulativePercent - 1")) {
  throw new Error("Strategy reduce levels must draw dashed lines from initial stop/size, label 减仓 N%浮盈 XU, and hide executed levels by remaining position");
}
if (!source.includes("kline-attempt-timeout") || !source.includes("Promise.race([getKlines(symbol, selectedInterval, HISTORY_LIMIT, controller.signal), guard])")) {
  throw new Error("Each history attempt must time out (backend sync-thread queue hang) and retry with backoff");
}
{
  const fnStart = source.indexOf("const syncPositionLines = useCallback(");
  const fnEnd = source.indexOf("\n  useEffect(() => {", fnStart);
  const fn = source.slice(fnStart, fnEnd);
  const rowBlockEnd = fn.indexOf('    for (const [key, el] of [...lines.entries()])');
  const makerLoop = fn.slice(fn.indexOf("if (row) {"), rowBlockEnd);
  if (fnStart < 0 || fnEnd < 0 || makerLoop.indexOf("makerOrdersRef.current.forEach") < 0) {
    throw new Error("Maker pending-order lines must be composed outside the `if (row)` position block (order with no position still draws)");
  }
  if (!makerLoop.includes('order.long ? BRAND_GREEN : "#F63C55"') || !makerLoop.includes("axisLabel: true") || !makerLoop.includes("order.long ? \"做多\" : \"做空\"") || !makerLoop.includes("order.amount.toFixed(2)")) {
    throw new Error("Maker line: green long / red short, dashed, price-axis label, text `maker 做多|做空 <委托金额>` with amount trimmed to 2dp");
  }
  const wiring = source.slice(source.indexOf('tpOrdersRef.current = (orders.items ?? [])'));
  if (!wiring.includes('order.order_kind === "maker" && String(order.status) === "0"') || !wiring.includes("Number(order.limit_price) > 0") || !wiring.includes("makerOrdersRef.current =")) {
    throw new Error("Poll must refresh makerOrdersRef from open maker orders of the current symbol (status 0, priced)");
  }
}
if ((source.match(/priceScale\("right", index\).applyOptions\(\{ autoScale: true \}\)/g) || []).length < 2) {
  throw new Error("Symbol switch must restore price-scale autoScale (manual drag freezes old symbol price window => blank chart)");
}
for (const marker of ["syncIndicatorPanes(chart, indicatorPanesRef.current, settings", "pane: kdj?.k.getPane()", 'aria-label="KDJ"', "KDJ(${settings.kdj.period},${settings.kdj.k},${settings.kdj.d})"]) {
  if (!source.includes(marker)) throw new Error(`KDJ sub-pane wiring missing ${marker}`);
}
if ((source.match(/resetView\(\);/g) || []).length < 2 || !source.includes("kline-click-menu") || !source.includes("复制当前价格") || !source.includes("copyCurrentPrice")) {
  throw new Error("Refresh must fully reset (mode+price axis+viewport); click menu offers 刷新 and 复制当前价格");
}
if (!source.includes('container.addEventListener("contextmenu", onContextMenu)') || !source.includes("event.preventDefault();") || source.includes("downAt") || !klineCss.includes(".kline-click-menu { position: absolute; z-index: 6; display: flex; flex-direction: column;")) {
  throw new Error("Menu must open on right-click only (native context menu suppressed) and stack vertically");
}
if (!source.includes("import PositionToolOverlay") || !source.includes('from "./PositionToolOverlay"') || !source.includes("<PositionToolOverlay") || !source.includes("api={chartRef.current}") || source.includes("MeasureKind") || source.includes("FIB_LEVELS") || source.includes("measure-layer") || source.includes("清除测量")) {
  throw new Error("KlineChart must use the shared position tool overlay and remove the old long/short/fib implementation");
}
for (const marker of ["calculatePositionMetrics", "localStorage", "coordinateToPrice", "coordinateToLogical", "logicalToCoordinate", "Math.round(grid.lastIdx", "timeGrid", "clampEntryToEdges", "position.endTime - minSpan", "bars * interval", "getVisibleRange", "coordinateToPrice(paneHeight - 1)", "pressPxRef", "Math.abs(event.clientX - press.x) <= 4", "isClick ? 0 : toolMinDistance", "requestAnimationFrame(sync)", "setMoveDrag", "position-tool-resize-handle top-left", "position-tool-resize-handle bottom-left", "position-tool-resize-handle middle-left", "position-tool-resize-handle middle-right", "position-tool-edge left-edge", "position-tool-edge right-edge", "position.id === hoveredPositionId", "showDetails && !readOnly && !previewPosition", "ChartLineOrientation", "LINE_STORAGE_KEY", "chart-line-editor", "pd-line-sample", "pd-line-sample-lg", "pd-color-swatch", "LINE_WIDTHS", "LINE_STYLES", "dotted", "setLineMenu(null);\n  }", "LINE_DEFAULTS_KEY", "grabbing", "lineDrag", "LINE_COLORS", "function inSurface", 'closest(".position-tool-trigger")', "if (!inSurface(event)) { pressPxRef.current = null; setDraft(null); onActiveToolChange(null); return; }"]) {
  if (!positionOverlay.includes(marker)) throw new Error(`Position tool overlay is missing ${marker}`);
}
for (const marker of ["position-tool-trigger long", "position-tool-trigger short", "position-tool-trigger guide-line", "TrendingUp", "TrendingDown", "Minus", "MoveVertical", "activePositionTool", "activeLineTool", "activeLineTool={activeLineTool}"]) {
  if (!source.includes(marker)) throw new Error(`KlineChart is missing ${marker}`);
}
for (const marker of ["PositionDirection", "defaultPositionToolDefaults", "startTime", "entryPrice", "riskReward", "profitPnl", "lossPnl"]) {
  if (!positionTools.includes(marker)) throw new Error(`Position tool calculations are missing ${marker}`);
}
for (const marker of [".position-tool-layer", "position-tool-trigger.is-active svg { stroke-width:2.6; }", ".position-tool-surface", "--position-tool-main-height", "cursor:grab", "pointer-events:none", ".chart-line-editor", ".chart-line-menu", ".chart-line-tool.horizontal", ".chart-line-tool.vertical"]) {
  if (!positionCss.includes(marker) && !source.includes(marker)) throw new Error(`Position tool styling is missing ${marker}`);
}
if (!positionCss.includes(".chart-trade-layer { position:absolute; inset:0; z-index:5;") || !positionCss.includes(".chart-line-tool { position:absolute; z-index:3;") || !positionCss.includes(".chart-line-editor { position:absolute; z-index:8;")) {
  throw new Error("Open/stop/PnL/TP lines must stack above horizontal/vertical guide lines but below the line editor");
}
if (!positionOverlay.includes("<div className=\"chart-trade-layer\" ref={tradeLayerRef} />") || !source.includes("tradeLayerRef={showTradeLevels ? tradeLayerRef : undefined}")) {
  throw new Error("Trade lines must render inside the shared overlay above guide lines");
}
if (positionOverlay.includes('usePreference("positionTools"') || positionOverlay.includes("position-tool-settings-panel")) {
  throw new Error("Position tools must stay in browser cache without the old account settings panel");
}
if (positionOverlay.includes("metrics.profitPercent.toFixed") || positionOverlay.includes("metrics.lossPercent.toFixed")) {
  throw new Error("Position tool annotations must omit target/stop percentages");
}
const pasteSrc = readFileSync(fileURLToPath(new URL("../src/TradePanel.tsx", import.meta.url)), "utf8");
if (!source.includes("price: pRaw === null ? null : Number(pRaw)") || !source.includes("setCopiedPrice(text)") || !pasteSrc.includes("粘贴") || !pasteSrc.includes("getCopiedPrice")) {
  throw new Error("Copy must capture the cursor horizontal-line price; stop-loss input needs a 粘贴 button fed by it");
}
if (!source.includes('from "./lib/priceFormat"') || !source.includes("minMove: minMoveFor(candles[last].close)")) {
  throw new Error("Tiny prices must widen decimals and minMove per symbol or the right scale shows no prices");
}
const pagesSrc = readFileSync(fileURLToPath(new URL("../src/Pages.tsx", import.meta.url)), "utf8");
if (pagesSrc.includes(">止盈</span>") || pagesSrc.indexOf("pg-tp-btn") > pagesSrc.indexOf("pg-close-btn")) {
  throw new Error("Take-profit button must sit left of 立即平仓 without a 止盈 title");
}
const tradeApiSrc = readFileSync(fileURLToPath(new URL("../src/lib/tradeApi.ts", import.meta.url)), "utf8");
if (!tradeApiSrc.includes('export const isLongSide = (side: number | string) => ["0", "long", "buy"].includes(String(side).toLowerCase());') || !pagesSrc.includes("isLongSide(side)") || !source.includes("isLongSide(row.side)") || pagesSrc.includes('side === "0"')) {
  throw new Error("Side badges must treat backend integer 0 as long (0=long 1=short), not string-only compare");
}
if ((klineCss.match(/font: 11px var\(--font-ui\);/g) || []).length < 2 || klineCss.includes("font: 14px")) {
  throw new Error("Indicator controls must keep compact toolbar typography");
}
if (!styles.includes(".chart-underlay { display: flex; flex-direction: column; flex: 1; min-height: 0; }") || !klineCss.includes(".chart-underlay {")) {
  throw new Error(".chart-underlay flex layout must live in eagerly loaded CSS so lazy ContractAnalysisAssistant never collapses .kline-stage to 0px");
}
if (!app.includes("WorkspaceSwitcher") || !app.includes("币安数字") || !app.includes("币安美股") || !app.includes("Bitget黄金") || !app.includes("BinanceEquityShell") || !app.includes("BitgetGoldShell")) {
  throw new Error("Web must expose 3 independent workspaces: 币安数字, 币安美股, Bitget黄金");
}
if (!styles.includes(".market-row.selected { background: color-mix(in srgb, var(--green) 26%, transparent)") || app.includes("market-tabs") || !app.includes(">添加自选</span>")) {
  throw new Error("The selected watchlist row must stay highlighted and the rail must open the add dialog without market tabs");
}
const realtimeSrc = readFileSync(fileURLToPath(new URL("../src/lib/realtime.ts", import.meta.url)), "utf8");
if (!realtimeSrc.includes("sendSubscribe(kind, socket)") || !realtimeSrc.includes('.filter((symbol) => symbol !== "*")') || !realtimeSrc.includes("readyState === WebSocket.OPEN") || !realtimeSrc.includes('sub.symbol !== "*" && sub.symbol !== symbol') || !realtimeSrc.includes('private sockets: Record<SocketKind, SocketState>') || !app.includes('symbol: "*"') || !app.includes("tickerSymbolsRef") || !readFileSync(fileURLToPath(new URL("../src/PositionsDock.tsx", import.meta.url)), "utf8").includes("projectedPositionPnl(row, mark)")) {
  throw new Error("Subscription changes must use separate ticker/K-line sockets; dock pnl computed from WS mark price");
}
const dockSource = readFileSync(fileURLToPath(new URL("../src/PositionsDock.tsx", import.meta.url)), "utf8");
if (!source.includes("pos-label is-manual-tp") || !klineCss.includes(".pos-label.is-manual-tp { pointer-events: auto;") || !source.includes("function beginManualTpDrag") || !source.includes("onEditManualTpRef.current?.(positionRow, price)") || !source.includes("Math.max(price, current + step)") || !source.includes("Math.min(price, current - step)") || !app.includes("onEditManualTakeProfit=") || !app.includes("markPrice={priceMap[selectedSymbol]}") || !source.includes("markPriceRef.current") || !app.includes("manualTpEdit={manualTpEdit}") || !dockSource.includes("initialPrice={tpInitialPrice}") || !dockSource.includes("setTpInitialPrice(manualTpEdit.price)") || !dockSource.includes("initialPrice?: number | null") || !dockSource.includes("projectedPositionPnl(row, price)")) {
  throw new Error("Manual TP chip must drag only inside the current-price side, open the prefilled TP dialog, and derive PnL from exchange-average entry and quantity");
}
if (!(app.includes("const tradeDrawer = <PositionsDock") && app.includes("tradeDrawer={tradeDrawer}")) || !app.includes("chart-trade-toggle") || app.includes("chartCenterX") || app.includes("statusbar-dock-toggle") || dockSource.includes("positions-dock-closed") || !styles.includes(".positions-dock { position: relative; flex: none;") || !styles.includes(".positions-dock-tabs") || !styles.includes(".positions-dock-tab.active") || styles.includes(".positions-dock-close") || !styles.includes(".positions-dock-card") || !dockSource.includes("role=\"tablist\"") || !dockSource.includes('value === "orders" ? `委托') || !dockSource.includes("limit-cancel") || !dockSource.includes("limit-chase") || !dockSource.includes("positions-dock-head")) {
  throw new Error("Positions dock must be a top transaction drawer with positions/orders/history tabs and order actions");
}
if (app.includes("nav.style.marginLeft") || !styles.includes("calc(var(--market-rail-width) - var(--header-inset) - var(--header-gap))")) {
  throw new Error("Main nav first item must align vertically with the chart left edge");
}
if (!styles.includes(".main-nav .nav-item { flex: 1; min-width: 0; justify-content: center; }") || !styles.includes("width: clamp(320px, calc((100vw - 480px) / 2), 860px)")) {
  throw new Error("Nav items must stay stretched long (half-width clamp), not shrink to natural width");
}
const realtime = readFileSync(fileURLToPath(new URL("../src/lib/realtime.ts", import.meta.url)), "utf8");
if (!realtime.includes("typeof sub.tickerSymbols === \"function\" ? sub.tickerSymbols() : sub.tickerSymbols") || !app.includes("pendingTickersRef")) {
  throw new Error("Left market list must refresh continuously from the shared WS ticker fanout, throttled");
}
if (!styles.includes(".main-nav { align-self: stretch; display: flex; align-items: stretch; gap: 4px; padding: 7px 0; border: 0;") || !styles.includes("white-space: nowrap; }")) {
  throw new Error("Main nav must sit on the topbar background without its own box and keep buttons single-line");
}
if (!klineCss.includes("background: rgba(240, 243, 247, 0.1)") || !klineCss.includes('.kline-stage[data-chart-theme="light"] .kline-loading')) {
  throw new Error("Symbol-switch loading must veil the old chart with a translucent light-gray overlay, not clear it");
}
if (!source.includes("pane-legend") || !source.includes("getHTMLElement()") || !klineCss.includes(".pane-legend")) {
  throw new Error("Sub-panes must show TradingView-style name+params legends at their top-left");
}
if (!source.includes("paneLegendTextColor(") || !klineCss.includes('.kline-stage[data-chart-theme="light"] .pane-legend')) {
  throw new Error("Sub-pane legends must adapt text colors to high-contrast light/dark tones per chart theme");
}
if (!source.includes("toggleIndicator({ [key]: { ...settings[key], enabled: false } })") || !source.includes("controls.push({ key: spec.key, element: host })") || !klineCss.includes("tr:hover .pane-hide-indicator { visibility: visible; }") || !positionOverlay.includes('target.closest(".pane-hide-indicator,')) {
  throw new Error("Only the hovered indicator row may reveal its close control and its press must bypass drawing tools");
}
const infoPopover = readFileSync(fileURLToPath(new URL("../src/IndicatorInfoPopover.tsx", import.meta.url)), "utf8");
if (!source.includes("pane-info-indicator") || !source.includes('key === "macd" || key === "stoch"') || !source.includes("onMouseEnter={(event) => openPaneInfo(key, event.currentTarget)}") || !klineCss.includes("tr:hover .pane-info-indicator { visibility: visible; }") || !infoPopover.includes("指标计算") || !infoPopover.includes("指标说明") || !infoPopover.includes("使用方式") || !infoPopover.includes("StochRSI") || !infoPopover.includes("MACD")) {
  throw new Error("StochRSI and MACD panes must expose a hover-triggered info button left of the eye icon with formatted calculation, explanation and usage");
}
if (!source.includes('grid: "rgba(240, 244, 250, 0.045)"')) {
  throw new Error("Chart grid must stay finer than the pane separators");
}
const quote = readFileSync(fileURLToPath(new URL("../src/ContractQuote.tsx", import.meta.url)), "utf8");
const equities = readFileSync(fileURLToPath(new URL("../src/EquityPerpsPage.tsx", import.meta.url)), "utf8");
if (![app, equities].every(page => page.includes("<ContractQuote ") && page.includes("ticker={selected}"))
    || !["24h 最低", "最高", "24h 成交额", "contract-range", "priceScaleFormatter"].every(key => quote.includes(key))) {
  throw new Error("Both market pages must use the same perpetual price, daily range and turnover card");
}
if (!source.includes("candlesSymbolRef.current !== symbol") || !source.includes("candlesSymbolRef.current = null")) {
  throw new Error("New-symbol ticks must never merge into the previous symbol's candles");
}
if (!source.includes('from "./lib/supertrendLine"') || !stline.includes("b.direction === a.direction") || !stline.includes("段末")) {
  throw new Error("Supertrend support/resistance must break across opposite-direction regions and show the tail bar");
}
if (!stline.includes("(config.visibleRange ? config.visibleRange() : null) || range") || !source.includes("stLineConfigRef.current.visibleRange = liveRange")) {
  throw new Error("Supertrend line must clip against the live logical visible range; update-time item indices drop the tail bars");
}
const priceFormatSrc = readFileSync(fileURLToPath(new URL("../src/lib/priceFormat.ts", import.meta.url)), "utf8");
if (!source.includes("priceScaleFormatter") || !priceFormatSrc.includes("abs < 0.0001 ? 8 : abs < 0.01 ? 6 : abs < 1 ? 4")) {
  throw new Error("Right price scale must use tiered decimals incl. tiny-price tiers");
}
if (app.includes("market-rank") || !styles.includes(".nav-item { display: flex; gap: 7px; align-items: center; height: 100%;") || !styles.includes(".market-name strong { overflow-wrap: anywhere; font-weight: 700; }") || !styles.includes("font-size: 9px; font-weight: 500; }")) {
  throw new Error("No rank numbers in market lists; nav chip near-full bar height; coin name bold with smaller USDT");
}
if (!styles.includes(".pg-card footer.pg-times { flex-direction: column; align-items: flex-start;")) {
  throw new Error("History open/close times must sit at the card bottom-left");
}
const positionToolsCss = readFileSync(fileURLToPath(new URL("../src/position-tools.css", import.meta.url)), "utf8");
const chartSignalsSrc = readFileSync(fileURLToPath(new URL("../src/ChartSignals.tsx", import.meta.url)), "utf8");
if (!chartSignalsSrc.includes('SIGNAL_TYPES.filter(({ id }) => layers[id] !== "removed")') || !chartSignalsSrc.includes("chart-signal-interval-hint") || !source.includes("onSwitchInterval={selectInterval}")) {
  throw new Error("ChartSignalLegend must display all attached signals and offer a one-click interval switch for period-specific rules");
}
if (positionOverlay.includes("(showDetails || position === previewPosition) && <div className=\"position-tool-stats\"")) {
  throw new Error("Position tool middle stats bar must remain visible even when unselected");
}
if (!source.includes("clearBtnRef") || !source.includes("rect.bottom + 6") || !styles.includes(".chart-clear-confirm { position: fixed;")) {
  throw new Error("Clear-all confirmation dialog must anchor directly below the clear button via fixed portal positioning");
}
if (!source.includes("chart-tool-group") || !source.includes("tool-sep") || !source.includes("chart-tool-clear") || !source.includes("一键清除所有划线工具") || !source.includes("clearSignal={clearToolsTick}") || !positionOverlay.includes("clearSignal") || !positionOverlay.includes('<div className="position-tool-stats"') || positionOverlay.includes("position-tool-list") || !positionOverlay.includes("chart-line-editor-center") || !positionOverlay.includes("chart-line-axis-tag") || !positionOverlay.includes("clearLineSelection()") || !positionOverlay.includes('className="chart-line-editor position-tool-detail"') || !positionToolsCss.includes(".chart-tool-group") || !positionToolsCss.includes(".chart-line-editor { position:absolute") || !positionToolsCss.includes(".chart-line-editor-center { left:50%; top:8px; transform:translateX(-50%); }") || !positionToolsCss.includes(".position-tool-detail { left:50%; top:8px; transform:translateX(-50%); white-space:nowrap; z-index:8; }") || !positionToolsCss.includes(".chart-line-axis-tag, .chart-trade-axis-tag { position:absolute; right:0; transform:translateY(-50%); z-index:3;") || !positionToolsCss.includes(".chart-line-editor .chart-line-editor-item { display:inline-flex; align-items:center; min-height:24px; padding:4px 6px; border:1px solid var(--line); border-radius:3px; color:var(--muted); font-size:9px; }") || !positionToolsCss.includes(".chart-tool-clear { display:grid; place-items:center; width:30px; height:32px; border:0; background:transparent; color:var(--muted); }") || !positionToolsCss.includes(".chart-tool-group { display:flex; align-items:stretch; height:34px; padding:0 3px; border-radius:6px; border:0; background:color-mix(in srgb,var(--line) 40%,transparent); }") || !styles.includes(".chart-toolbar { position: relative; height: 46px") || !styles.includes("font: 14px var(--font-ui)") || !styles.includes(".chart-clear-confirm") || !klineCss.includes("font: 12px var(--font-ui)") || !source.includes("viewBox=\"0 0 1024 1024\"") || !source.includes("setClearConfirmOpen(true)") || !source.includes("chart-clear-confirm") || positionOverlay.includes('aria-label="关闭测量详情"')) {
  throw new Error("Flat tool group with brush clear + confirm; no close X on measurement bar; toned-down 46px toolbar");
}
{
  const indicatorMasterAt = source.indexOf('className="indicator-master"');
  const clearAt = source.indexOf("chart-tool-clear");
  const toolbarRightAt = source.indexOf('className="toolbar-right"');
  const indicatorGroupAt = source.indexOf('className="indicator-group"');
  const tradeToggleAt = source.indexOf("{tradeToggle}");
  if (!(clearAt < toolbarRightAt && toolbarRightAt < tradeToggleAt && tradeToggleAt < indicatorGroupAt && indicatorGroupAt < indicatorMasterAt)) {
    throw new Error("交易 button must sit left of the indicator bar in toolbar-right; 指标 settings button must be the first item inside the indicator bar");
  }
  if (!source.includes('className="timeframe-group"') || !klineCss.includes(".timeframe-group {") || !klineCss.includes("height: 34px") || !klineCss.includes(".timeframe-group .timeframe + .timeframe::before, .timeframe-group .timeframe + .timeframe-settings-btn::before, .indicator-group .indicator-toggle + .indicator-toggle::before, .indicator-group .indicator-master + .indicator-toggle::before")) {
    throw new Error("Timeframe group must share the indicator-bar box (34px) with vertical dividers inside timeframe and indicator groups, including after the 指标 master");
  }
  if (positionToolsCss.includes(".chart-tool-group .indicator-master") || positionToolsCss.includes(".chart-tool-group .chart-trade-toggle")) {
    throw new Error("Drawing tool group must no longer contain the 交易 button or 指标 settings button");
  }
}
if (!positionToolsCss.includes("transform:translateY(calc(-100% - 2px))") || !positionToolsCss.includes("width:11px; height:11px;") || !positionToolsCss.includes(".position-tool-line.stop-line span { background:var(--red); color:#ffffff; border-radius:3px; }") || !positionToolsCss.includes("font-size:8px")) {
  throw new Error("Stats chip right-aligned green/white rounded; stop label red/white; handles half size; label text 8px");
}
if (!positionToolsCss.includes("background:var(--green); color:#ffffff; font-size:13.6px; line-height:1.4;")) {
  throw new Error("Measurement entry-line stats text must be 13.6px (16px reduced by 15%)");
}
if (!positionToolsCss.includes(".position-tool-line span { position:absolute; right:4px; padding:3px 7px; background:var(--bg-elevated); color:var(--muted); font-size:13.6px; line-height:1.4; white-space:nowrap; pointer-events:none; }") || !positionToolsCss.includes(".position-tool-line.label-above span { top:auto; bottom:calc(100% + 3px); }") || !positionToolsCss.includes(".position-tool-line.label-below span { top:calc(100% + 3px); bottom:auto; }") || !positionOverlay.includes('topHandle === "targetY" ? "label-above" : "label-below"') || !positionOverlay.includes('topHandle === "stopY" ? "label-above" : "label-below"')) {
  throw new Error("Long and short measurement labels must share the middle text size and stay outside their geometric top/bottom edges");
}
if (!positionToolsCss.includes(".chart-line-editor.chart-line-editor-center { gap:0; }") || !positionToolsCss.includes(".chart-line-editor-center > button { min-height:31px; padding:5px 9px; border:0; border-radius:0; background:transparent; color:var(--muted); font-size:12px; gap:4px; }") || !positionToolsCss.includes(".chart-line-editor-center > button + button { border-left:1px solid var(--line); }") || !positionToolsCss.includes(".chart-line-editor-center > button > svg { width:16px; height:16px; }") || !positionToolsCss.includes(".chart-line-editor-center .pd-line-sample { width:23px; }") || !positionToolsCss.includes(".chart-line-editor-center .pd-color-swatch { width:16px; height:16px; }") || !positionToolsCss.includes(".position-tool-detail { gap:0; }") || !positionToolsCss.includes(".position-tool-detail .chart-line-editor-item { min-height:31px; padding:5px 9px; border:0; border-radius:0; background:transparent; font-size:12px; }") || !positionToolsCss.includes(".position-tool-detail .chart-line-editor-item + .chart-line-editor-item, .position-tool-detail .chart-line-editor-item + button { border-left:1px solid var(--line); }") || !positionToolsCss.includes(".position-tool-detail > button { min-height:31px; padding:5px 9px; border:0; background:transparent; font-size:12px; }")) {
  throw new Error("Both line and measurement settings bars must keep the outer rounded panel, flatten inner items, use vertical separators, and 30% larger text/controls");
}
const overlaySrc2 = readFileSync(fileURLToPath(new URL("../src/PositionToolOverlay.tsx", import.meta.url)), "utf8");
if (overlaySrc2.includes("浮动盈亏") || !overlaySrc2.includes("入场 {formatPrice(metrics.entryPrice)} · RR") || !overlaySrc2.includes('aria-label="自由移动左点"') || !overlaySrc2.includes('"leftFree"') || !overlaySrc2.includes('beginHandle(event, position.id, "rightX")')) {
  throw new Error("Handles: top/bottom-left vertical only, right horizontal only, left free 2D drag");
}
if (!positionToolsCss.includes(".position-tool-resize-handle { position:absolute; z-index:3;") || !overlaySrc2.includes("event.preventDefault();") || !positionToolsCss.includes(".position-tool-resize-handle.middle-left { left:-5.5px; transform:translateY(-50%); cursor:move; }")) {
  throw new Error("Handles above edges (z3); tool drag preventDefault; middle-left cursor move (4-arrow)");
}
if (!overlaySrc2.includes("const hit = positionAtPointer(event);") || !overlaySrc2.includes("positionAtPointer(event, 6)") || overlaySrc2.includes("position-tool-empty")) {
  throw new Error("Click selects within the box; hover also matches the protruding handles");
}
const overlaySrc = readFileSync(fileURLToPath(new URL("../src/PositionToolOverlay.tsx", import.meta.url)), "utf8");
if (!overlaySrc.includes('listenChartPointer("move", handlePointerMove)') || !positionToolsCss.includes(".position-tool-drawing { position:absolute; top:0; bottom:0; pointer-events:none; }")) {
  throw new Error("Overlay must not intercept chart mouse events (crosshair survives hover/drag); tool drag via window pointer listeners");
}
if (!source.includes("设为止损价") || source.includes("已复制") || !source.includes("onStopPrice(clickMenu.price)") || pasteSrc.includes("pg-notice") || pasteSrc.includes("setNotice")) {
  throw new Error("Right-click menu: copy closes menu, 设为止损价 fills stop directly; right panel shows no notices");
}
const practiceCss = readFileSync(fileURLToPath(new URL("../src/practice.css", import.meta.url)), "utf8");
const practiceSrc = readFileSync(fileURLToPath(new URL("../src/PracticePage.tsx", import.meta.url)), "utf8");
if (!practiceCss.includes("var(--position-tool-main-height") || !practiceCss.includes(".practice-playback-bar")) {
  throw new Error("Practice playback bar must anchor to the main K-line pane bottom via --position-tool-main-height, above subcharts");
}
if (!practiceCss.includes("min-width: 92px;") || !practiceSrc.includes("跳转到此时间") || !practiceSrc.includes("showPicker")) {
  throw new Error("Practice playback bar must keep fixed play/pause width, show 跳转到此时间 inline, and trigger native datetime picker directly");
}
const watchlistDialogSrc = readFileSync(fileURLToPath(new URL("../src/MarketWatchlistDialog.tsx", import.meta.url)), "utf8");
const watchlistCss = readFileSync(fileURLToPath(new URL("../src/market-watchlist.css", import.meta.url)), "utf8");
if (!watchlistDialogSrc.includes("已加自选") || !watchlistDialogSrc.includes("取消自选") || !watchlistCss.includes(".watchlist-add.is-added:hover:not(:disabled) .watchlist-add-hover")) {
  throw new Error("Added watchlist rows must show 已加自选 at rest and swap to 取消自选 on hover");
}
if (!source.includes("isCacheFreshForInstantPaint") || !source.includes("同步最新中") || !source.includes("同步失败（非最新）")) {
  throw new Error("KlineChart must gate instant cache paint by freshness and show syncing/stale indicator while refreshing");
}

console.log("KlineChart self-rendered contract tests passed");
