## 2026-12-31 Web 价格提醒新增备注悬停浮窗并将提醒弹窗统一为绿色系

- **备注功能与绿色主题统一**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[styles.css](frontend/trade-web/src/styles.css)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - 价格提醒新增可选「备注」字段，鼠标悬停到 K 线图提醒标签时立即在上方浮动展示备注内容，「手动提醒」列表与触发通知也同步展示备注；
  - 「手动提醒」管理弹窗、价格提醒浮动设置框与触发提示横幅的图标、页签高亮、选中行边框底色、频次徽章与确定按钮全部统一为品牌绿色系。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 顶栏提醒铃铛按钮略微缩小并调整为绿色系

- **样式微调**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 顶栏铃铛按钮由 `38×38` 略微缩小为 `34×34`（图标 `18px`），悬停/激活态与数量角标改为品牌绿色系。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 「手动提醒」管理弹窗改为无遮罩、标题栏可拖动且点击切换币种高亮不关闭

- **浮动可拖动管理弹窗**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 移除「手动提醒」弹窗后方遮罩，支持按住顶部标题栏自由拖动到浏览器窗口任意位置（自动夹紧边界防拖丢）；
  - 点击条目切换对应币种 K 线时不再关闭弹窗，并为当前选中条目增加琥珀色左边框与高亮底色选中效果。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 优化价格提醒已提醒状态展示与东八区设定时间格式

- **状态与时间格式调整**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - K 线图提醒字条：仅「一次」且已触发时显示「价格提醒，一次 · 已提醒」并置灰；未提醒与「每次」类型均不显示已提醒状态；
  - 「手动提醒」管理弹窗加宽至 `880px`，仅「一次」且已触发时在「一次」后方显示灰色「已提示」小标签并置灰，「每次」不显示是否已提醒；
  - 设定时间格式统一为东八区 `MM/DD HH:mm:ss`（例如 `12/31 11:45:32`）。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 「手动提醒」管理弹窗新增设定时间列并加宽窗口

- **管理弹窗增强**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 「手动提醒」弹窗宽度加宽至 `820px`，每条提醒新增设定时间展示（东八区 `YY/MM/DD(X天前 / X小时前 / X分钟前 / 刚刚)`，悬停显示完整时间戳）。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web K 线右键菜单文案优化（自动布局 / 刷新界面）

- **文案调整**（[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)）：
  - K 线右键菜单「自动」改为「自动布局」，「刷新」改为「刷新界面」。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 价格提醒新增备注悬停浮窗并将提醒弹窗统一为绿色系

- **备注功能与绿色主题统一**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[styles.css](frontend/trade-web/src/styles.css)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - 价格提醒新增可选「备注」字段，鼠标悬停到 K 线图提醒标签时立即在上方浮动展示备注内容，「手动提醒」列表与触发通知也同步展示备注；
  - 「手动提醒」管理弹窗、价格提醒浮动设置框与触发提示横幅的图标、页签高亮、选中行边框底色、频次徽章与确定按钮全部统一为品牌绿色系。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 顶栏提醒铃铛按钮略微缩小并调整为绿色系

- **样式微调**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 顶栏铃铛按钮由 `38×38` 略微缩小为 `34×34`（图标 `18px`），悬停/激活态与数量角标改为品牌绿色系。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 「手动提醒」管理弹窗改为无遮罩、标题栏可拖动且点击切换币种高亮不关闭

- **浮动可拖动管理弹窗**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 移除「手动提醒」弹窗后方遮罩，支持按住顶部标题栏自由拖动到浏览器窗口任意位置（自动夹紧边界防拖丢）；
  - 点击条目切换对应币种 K 线时不再关闭弹窗，并为当前选中条目增加琥珀色左边框与高亮底色选中效果。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 优化价格提醒已提醒状态展示与东八区设定时间格式

- **状态与时间格式调整**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - K 线图提醒字条：仅「一次」且已触发时显示「价格提醒，一次 · 已提醒」并置灰；未提醒与「每次」类型均不显示已提醒状态；
  - 「手动提醒」管理弹窗加宽至 `880px`，仅「一次」且已触发时在「一次」后方显示灰色「已提示」小标签并置灰，「每次」不显示是否已提醒；
  - 设定时间格式统一为东八区 `MM/DD HH:mm:ss`（例如 `12/31 11:45:32`）。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 「手动提醒」管理弹窗新增设定时间列并加宽窗口

- **管理弹窗增强**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 「手动提醒」弹窗宽度加宽至 `820px`，每条提醒新增设定时间展示（东八区 `YY/MM/DD(X天前 / X小时前 / X分钟前 / 刚刚)`，悬停显示完整时间戳）。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web K 线右键菜单文案优化（自动布局 / 刷新界面）

- **文案调整**（[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)）：
  - K 线右键菜单「自动」改为「自动布局」，「刷新」改为「刷新界面」。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 价格提醒弹出框默认左下对齐、实时预览线与标签上下拖动调价

- **价格提醒交互增强**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - 浮动设置框改为优先显示在点击位置左侧与下方，左侧空间不足时再翻至右侧、下方不足时再翻至上方；
  - 弹出设置框时立即在 K 线图上显示预览虚线、价格轴价签与右侧标签「价格提醒，一次 / 每次」，输入框改价与频次切换实时同步到线条；
  - 支持按住右侧标签文字卡片上下拖动实时调整提醒价（预览态同步更新弹窗输入框，已保存提醒松手即落盘更新），轻点标签仍打开编辑/删除框。
  - 验证：前端 `npm run build`、`npm test`（38 项单测）、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 优化价格提醒无遮罩跟随鼠标弹出与「手动提醒」集中管理大弹窗

- **交互与布局优化**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[App.tsx](frontend/trade-web/src/App.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - K 线右键选项文案改为「设置价格提醒」，点击后在当前鼠标位置无遮罩弹出设置框，按视口边界自动适配上下左右方向；
  - 顶栏铃铛按钮移至「实时连接延迟」左侧，点击弹出固定预置尺寸的较大「手动提醒」集中管理弹窗（空列表保持尺寸不塌缩），内部提供「价格提醒」「形态提醒」两个分类页签及条目管理。
  - 验证：前端 `npm run build`、`npm test`（38 项单测）、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 Web 新增顶栏手动监控铃铛与 K 线右键价格提醒（画线 / 编辑 / 删除）

- **手动监控与价格提醒**（[PriceAlerts.tsx](frontend/trade-web/src/PriceAlerts.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[App.tsx](frontend/trade-web/src/App.tsx)、[EquityPerpsPage.tsx](frontend/trade-web/src/EquityPerpsPage.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[styles.css](frontend/trade-web/src/styles.css)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - 顶部导航栏右侧新增偏大铃铛按钮（带运行中提醒数量角标）与手动监控弹窗，汇总全部已添加的价格提醒并支持一键跳转对应标的 K 线、编辑和删除；
  - K 线图右键菜单新增「设置提醒」，弹窗自动预填右键所处价位，右侧选择频次（`1 次` / `每次`），右上角关闭、左下角取消（二次打开编辑时切换为「删除」）、右下角确定；
  - 确认后在 K 线主图绘制水平虚线、右侧价格轴价签与可点击标签「价格提醒，一次 / 价格提醒，每次」，点击标签即可二次打开编辑或删除；实时价格触及后播放提示音并弹出提醒通知。
  - 验证：前端 `npm run build`、`npm test`（38 项单测）、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 修复黄金工作区 `no-rail` 模式下 CSS 网格列宽被覆盖

- **样式修复**（[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - 新增 `.workspace.bg-gold-body.no-rail`（`minmax(0, 1fr) 292px`）与 `.workspace.bg-gold-body.no-rail.without-insight`（`minmax(0, 1fr)`），修复 `bitget-gold.css` 后置加载覆盖 `styles.css` 中 `.workspace.no-rail` 导致黄金 K 线被挤到左列 220px、右侧下单面板撑满中列的问题。
  - 验证：前端 `npm run build`、`npm test`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-31 新增外部信号 Webhook 接入（先存库再结构化推送 Echobell）

- **后端外部信号接收与独立投递**（[models.py](server/web/models.py)、[0002_external_signal_event.py](server/web/migrations/0002_external_signal_event.py)、[external_signals.py](server/web/external_signals.py)、[urls.py](server/web/urls.py)、[settings.py](server/riskon/settings.py)、[tests.py](server/web/tests.py)）：
  - 新增 `ExternalSignalEvent` 数据表（`web_external_signal_event`）及版本化迁移，收到外部请求后先完整落库（原始报文、JSON、结构化字段、来源 IP、投递状态），事务提交后独立后台读取库记录拆解为结构化 `{title, body}` 推送到配置的 Echobell 通道；
  - 暴露 `POST /api/web/external-signals/<token>`（及 `POST /api/web/external-signals/ingest` + `X-Webhook-Token` / `Authorization: Bearer` / `?token=`），支持任意 JSON（含嵌套 `data`/`signal`/`payload`）、表单或纯文本，自动提取 `symbol`/`direction`/`interval`/`price`/`stop_loss`/`take_profit`/`message` 并保留自定义扩展字段；支持 `event_id` 幂等去重与 `GET` 连通性探测。
  - 验证：后端 `web.tests` 全绿、`makemigrations --check --dry-run` 无待迁移、`git diff --check` 通过。

## 2026-12-31 Web 多资产工作区常驻保活 + 交易抽屉独立切换（无刷新闪烁）

- **常驻左侧边栏与三工作区 `hidden` 保活**（[App.tsx](frontend/trade-web/src/App.tsx)、[EquityPerpsPage.tsx](frontend/trade-web/src/EquityPerpsPage.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[styles.css](frontend/trade-web/src/styles.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 将 `unifiedMarketRail` 抽离至外层 `.market-stage` 固定挂载，切换数字 / 美股 / 黄金时左侧列表不再卸载重建，滚动位置完整保留；
  - 美股（`EquityPerpsPage`）与黄金（`BitgetGoldWorkspace`）首次访问懒加载后通过 `hidden` 常驻保活，隐藏态自动暂停高频轮询，切回瞬间展示并后台刷新；
- **交易抽屉独立 `dockMarket`（方案 B）**：
  - 交易抽屉内点击 `数字 | 美股 | 黄金` 仅切换抽屉内的持仓 / 委托 / 历史数据，不刷新或切换当前主 K 线与右侧下单面板；点击抽屉内具体持仓或历史记录时再联动跳转对应标的。
  - 验证：前端 `npm run build`、`npm test`（38 项单测）、`staticAssets.test.mjs`（20 分包）与 `git diff --check` 全绿。

## 2026-12-31 Web 交易抽屉同行左侧新增资产类型切换（数字 / 美股 / 黄金）

- **交易抽屉单行双组切换**（[App.tsx](frontend/trade-web/src/App.tsx)、[PositionsDock.tsx](frontend/trade-web/src/PositionsDock.tsx)、[BitgetPositionsDock.tsx](frontend/trade-web/src/BitgetPositionsDock.tsx)、[EquityPerpsPage.tsx](frontend/trade-web/src/EquityPerpsPage.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 在交易抽屉顶部单行工具栏中，于「持仓 / 委托 / 历史」左侧直接增加「数字 | 美股 | 黄金」固定色值切换按钮（以竖分隔线隔开，不新增行）；
  - 统一提升抽屉开关状态与当前页签（持仓/委托/历史）到 `App.tsx`，在抽屉内切换资产类型时保持抽屉展开并保留当前页签，同时 `BitgetPositionsDock` 页签统一为「持仓 / 委托 / 历史」。
  - 验证：前端 `npm run build`、`npm test`（38 项单测）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-31 移除 Bitget 白银（XAG/USD）并将分类恢复为「黄金」

- **前后端下线白银并恢复黄金分类**（[App.tsx](frontend/trade-web/src/App.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitgetCfdApi.ts](frontend/trade-web/src/lib/bitgetCfdApi.ts)、[styles.css](frontend/trade-web/src/styles.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)、[client.py](server/bitget_cfd/client.py)、[candles.py](server/bitget_cfd/candles.py)、[services.py](server/bitget_cfd/services.py)、[views.py](server/bitget_cfd/views.py)、[tests.py](server/bitget_cfd/tests.py)）：
  - 左侧标的列表移除 `XAG/USD`（白银）行及后台白银行情/K 线同步；
  - 左侧分类筛选由 `金银` 改回 `黄金`，内部「信号 / 订单 / 账户」子页签由 `Bitget 金银` 改回 `Bitget 黄金`；
  - 保留 `services.py` 通过 `cfd_client.fetch_gold_ticker` 调用以保障单元测试隔离。
  - 验证：后端 `bitget_cfd.tests` 11 项全绿、`makemigrations --check --dry-run` 无待迁移、前端 `npm run build`、`npm test`（38 项单测）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 新增 Bitget 白银（XAG/USD）CFD 并调整分类为「金银」

- **后端 Bitget TradFi CFD 扩展支持白银**（[client.py](server/bitget_cfd/client.py)、[candles.py](server/bitget_cfd/candles.py)、[services.py](server/bitget_cfd/services.py)、[views.py](server/bitget_cfd/views.py)、[tests.py](server/bitget_cfd/tests.py)）：
  - 新增 `SILVER_SYMBOLS = ("XAGUSD", "XAGUSD.s", "XAGUSD.pro")` 与 `symbol_for_mode()`，支持按账户模式自动匹配 `.s` / `.pro` 后缀；
  - `fetch_gold_ticker` 按品种精度处理（黄金 `0.01`，白银 `0.001`），避免白银报价/点差被截断；
  - `sync_active_gold_tails` 同步保活 `XAUUSD` 与 `XAGUSD` 持久化 K 线缓存；`account/summary`、`market/ticker`、`market/klines`、下单及历史接口均支持显式 `symbol` 参数与白银合约规格自动解析。
- **Web 端加入 XAG/USD 并将分类改为「金银」**（[App.tsx](frontend/trade-web/src/App.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitgetCfdApi.ts](frontend/trade-web/src/lib/bitgetCfdApi.ts)、[styles.css](frontend/trade-web/src/styles.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 左侧统一标的边栏末尾（`XAU/USD` 之后）新增 `XAG/USD` 行，展示 3 位小数实时价、24H 涨跌幅与固定银灰色「白银」徽章；
  - 左侧分类筛选由 `黄金` 改为 `金银`，内部子页签由 `Bitget 黄金` 改为 `Bitget 金银`，右侧下单面板随选中品种动态切换「Bitget 黄金 / Bitget 白银 · TradFi CFD 账户」安全条及 3 位小数价格/点差精度。
  - 验证：后端 `bitget_cfd.tests` 12 项全绿、`makemigrations --check --dry-run` 无待迁移、前端 `npm run build`、`npm test`（38 项单测）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 Web 移除顶栏右上角冗余板块切换按钮

- **顶栏精简**（[App.tsx](frontend/trade-web/src/App.tsx)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 移除顶部右上角原 `WorkspaceSwitcher` 切换按钮组，统一由左侧标的边栏 `全部 | 数字 | 美股 | 黄金` 与「信号/订单/账户」内部子页签完成切换。
  - 验证：前端 `npm run build`、`npm test`（37 项单测）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 Web 升级为多资产统一终端（全部/数字/美股/黄金统一侧边栏 + 右侧交易联动 + 内部子页签）

- **Phase 1 交易安全隔离底座**（[tradeApi.ts](frontend/trade-web/src/lib/tradeApi.ts)、[TradeModeContext.ts](frontend/trade-web/src/TradeModeContext.ts)、[TradePanel.tsx](frontend/trade-web/src/TradePanel.tsx)、[PositionsDock.tsx](frontend/trade-web/src/PositionsDock.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[Pages.tsx](frontend/trade-web/src/Pages.tsx)、[AccountDialogs.tsx](frontend/trade-web/src/AccountDialogs.tsx)、[ApiBindingCard.tsx](frontend/trade-web/src/ApiBindingCard.tsx)、[CapitalSweepDialog.tsx](frontend/trade-web/src/CapitalSweepDialog.tsx)、[CapitalTransferHistory.tsx](frontend/trade-web/src/CapitalTransferHistory.tsx)、[CapitalAccountEditor.tsx](frontend/trade-web/src/CapitalAccountEditor.tsx)）：
  - 新增 `createTradeApi(mode)`、`ordinaryTradeApi`、`equityTradeApi` 与 `TradeModeContext` / `useTradeApi()`，消除模块级全局 `activeTradeMode` 竞态，确保数字货币与美股在同一终端共存时所有请求显式绑定对应 `X-Trading-Mode`。
- **Phase 2 & 3 多资产统一终端与右侧联动**（[App.tsx](frontend/trade-web/src/App.tsx)、[EquityPerpsPage.tsx](frontend/trade-web/src/EquityPerpsPage.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[styles.css](frontend/trade-web/src/styles.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 合并原三套独立顶层壳为单一终端；顶部板块切换新增「全部」按钮（`全部 | 币安数字 | 币安美股 | Bitget黄金`），并与左侧统一标的边栏实时联动；
  - 左侧统一标的边栏在「全部」视图同时展示数字货币、美股永续、Bitget 黄金（附绿/蓝/金资产徽章与实时价格/涨跌幅），点击任意标的自动切换中间 K 线、底部持仓抽屉与最右侧交易模块，并在右侧交易面板顶部展示醒目的彩色账户安全条（`币安数字 · 永续合约账户` / `币安美股 · 独立子账户` / `Bitget 黄金 · TradFi CFD 账户`）；
  - 顶部「信号」「订单」「账户」收口为统一入口，页面内部通过 `币安数字 | 币安美股 | Bitget 黄金` 子页签切换。
  - 验证：前端 `npm run build`、`npm test`（37 项单测）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 添加自选搜索已加自选置顶 + 币安数字合约缩减至前 50（美股与黄金不变）

- **添加自选弹窗排序优化**（[MarketWatchlistDialog.tsx](frontend/trade-web/src/MarketWatchlistDialog.tsx)）：
  - 搜索/列表展示时将「已加自选」合约稳定排在前面、未加自选合约排在后方，内部保持原有市值/搜索顺序；增删自选后实时重排。
- **币安数字合约池从前 100 缩减至前 50**（[catalog.py](server/market_stream/catalog.py)、[retention.py](server/market_stream/retention.py)、[test_symbol_catalog.py](server/market_stream/test_symbol_catalog.py)、[test_weekly_universe.py](server/market_stream/test_weekly_universe.py)）：
  - `BUSINESS_UNIVERSE_LIMIT` 由 `100` 调整为 `50`，美股（`equity_perps`）与黄金（`BITGET_UNIVERSE_LIMIT` / `bitget_cfd`）保持不变；
  - `purge_outside_universe` 同步清理池外币种的 `MarketCandle`、`MarketHistoryTask`、缓存及 `signal_engine` 4 张信号表（`PatternSignal`、`PatternScanState`、`PatternHistorySeries`、`PatternHistorySignal`），确保数据库仅保留前 50 数字合约数据。
  - 验证：后端 `market_stream` 87 项回归与 `makemigrations --check --dry-run`、前端 `npm run build`、`npm test`（37 项）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 全链路移除 3 分钟（3m）信号判断与相关行情数据

- **后端移除 3m 信号、行情采集/预热与缓存**（[constants.py](server/signal_engine/constants.py)、[ema.py](server/signal_engine/ema.py)、[multiframe_reversal.py](server/signal_engine/multiframe_reversal.py)、[core.py](server/market_stream/core.py)、[service.py](server/market_stream/service.py)、[equity_perps.py](server/market_stream/equity_perps.py)、[bitget.py](server/market_stream/bitget.py)、[client.py](server/bitget_cfd/client.py)、[candles.py](server/bitget_cfd/candles.py)、[snapshot_prewarm.py](server/trading/snapshot_prewarm.py)、[views.py](server/trading/views.py)、[validation.py](server/web/validation.py)）：
  - `ST_FLIP_DUAL_INTERVALS` 收窄为 `("5m", "15m", "1h", "4h", "1d")`，`ST_FLIP_INTERVALS` 收窄为 `("5m",)`，移除 `signal_engine.ema.INTERVAL_MS["3m"]`；
  - `market_stream` 的 `INTERVAL_MS`、`PREWARM_INTERVALS`、`RETENTION_DAYS`、`equity_perps.INTERVALS`、`bitget.GRANULARITY`、`bitget_cfd` 以及 `trading` 的 `MARKET_KLINE_INTERVALS` / `SNAPSHOT_PREWARM_CADENCE_SECONDS` 全部移除 `"3m"`；
  - `web.validation` 同步禁止在信号配置中保存 `"3m"`。
- **Web 端移除 3m 信号、多周期速览与周期定义**（[signals.ts](frontend/trade-web/src/lib/signals.ts)、[signalConfig.ts](frontend/trade-web/src/lib/signalConfig.ts)、[SignalMarketRail.tsx](frontend/trade-web/src/SignalMarketRail.tsx)、[stochOverview.ts](frontend/trade-web/src/lib/stochOverview.ts)、[analysisIndicators.ts](frontend/trade-web/src/lib/analysisIndicators.ts)、[App.tsx](frontend/trade-web/src/App.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)）：
  - 移除 `ST_FLIP_DUAL_INTERVALS` / `ST_FLIP_INTERVALS` / `SIGNAL_INTERVAL_LABEL` / `SignalMarketRail` 与数字货币、黄金工作区信号面板中的 `3m` 周期与说明文案；
  - 盘面速览 `STOCH_PERIODS` 改为 `["5m", "15m", "1h", "4h"]`，`knownIntervals` / `chartIntervals` 移除 `"3m"`。
  - 验证：后端 `signal_engine` / `web` / `market_stream` / `trading` 全量回归与 `makemigrations --check --dry-run`、前端 `npm run build`、`npm test`（37 项）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 Web 看盘周期固定为 5M / 15M / 1H / 4H / 1D 并隐藏周期配置入口

- **固定 5 个核心看盘周期**（[intervalPreferences.ts](frontend/trade-web/src/lib/intervalPreferences.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - K 线工具栏周期固定只展示 `5M`、`15M`、`1H`、`4H`、`1D`，移除 `3M` 等其他周期选项；
  - 隐藏工具栏上的「时间周期设置」入口按钮与配置弹窗，无需额外配置；
  - 若账号历史偏好里保存了已移除的旧周期（如 `1m`、`3m`），自动平滑回退到 `15m` 展示，不影响底层 1m 实时聚合。
  - 验证：前端 `npm run build`、`npm test`（37 项单测）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 Web 历史成交主图标记优化为纯点线（红绿方向三角圆点 + 盈亏连线）

- **纯点线高对比视觉升级**（[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - 移除 K 线图上入场/出场圆点旁的文字框，只保留干净的点线；
  - 圆点内部绘制方向实心三角：绿色圆环 + 绿色向上三角 `▲`（做多开仓 / 做空平仓），红色圆环 + 红色向下三角 `▼`（做空开仓 / 做多平仓），深色/浅色主题自适应高对比内底；
  - 入场与出场直线按盈亏结果配色（盈利绿色、亏损红色，附带防融合描边），左下角复盘清除条圆点同步匹配方向红绿色。
  - 验证：前端 `npm run build`、`npm test`（37 项单测）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-30 Web 交易历史点击跳转 K 线并标记黄色开平仓圆点与连线

- **主图一次性历史成交复盘叠加**（[tradeHistoryOverlay.ts](frontend/trade-web/src/lib/tradeHistoryOverlay.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[PositionsDock.tsx](frontend/trade-web/src/PositionsDock.tsx)、[Pages.tsx](frontend/trade-web/src/Pages.tsx)、[App.tsx](frontend/trade-web/src/App.tsx)、[EquityPerpsPage.tsx](frontend/trade-web/src/EquityPerpsPage.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)、[styles.css](frontend/trade-web/src/styles.css)、[tradeHistoryOverlay.test.ts](frontend/trade-web/tests/tradeHistoryOverlay.test.ts)）：
  - 在底部交易抽屉「历史」页签与顶部「订单 -> 历史仓位」页签中，点击任意历史成交单子自动切换至对应交易对主图 K 线并定位到开平仓所在时间窗口（若超出当前已加载范围则自动向前补拉历史 K 线并居中框选入场与出场区间）；
  - 直接在现有 `KlineChart` 主图叠加层绘制黄色圆形入场/出场标记（含 `开多/开空` 与 `平仓` 价格标签）并用黄色直线连接，左下角提供紧凑复盘条支持随时点 `×` 清除，纯前端一次性状态不落库，刷新页面自动清空。
  - 验证：前端 `npm run build`、`npm test`（37 项单测，含新增 `tradeHistoryOverlay.test.ts`）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-29 WebSocket 抗代理断连与鉴权自愈加固（短票据 + 看门狗 + REST 自动兜底）

- **后端单次有效 WS Ticket 鉴权**（[websocket.py](server/market_stream/websocket.py)、[views.py](server/web/views.py)、[urls.py](server/web/urls.py)、[tests.py](server/web/tests.py)）：
  - 新增 `POST /api/web/ws-ticket`（`WebSocketTicketView`），为已鉴权 Web 会话签发 45 秒有效、32 位高熵随机、单次消费即销毁的 opaque ticket（写入 Redis 缓存）；
  - `market_stream.websocket.authenticate()` 优先支持 `?ticket=<ticket>` 与 `Sec-WebSocket-Protocol: ticket.<ticket>` 鉴权，并完整保留既有 `Authorization: Bearer` 与 `bearer.<jwt>` 兼容路径，避免代理/浏览器扩展剥离或截断长 `Sec-WebSocket-Protocol` 头导致握手 `403`。
- **Web 端鉴权自愈、半开连接看门狗与 REST 降级兜底**（[account.ts](frontend/trade-web/src/lib/account.ts)、[realtime.ts](frontend/trade-web/src/lib/realtime.ts)、[binance.ts](frontend/trade-web/src/lib/binance.ts)、[App.tsx](frontend/trade-web/src/App.tsx)、[realtime.test.mjs](frontend/trade-web/tests/realtime.test.mjs)）：
  - `ensureFreshToken(force)` 在 `accessToken` 缺失或握手被拒（未 `onopen` 即关闭 / 状态码 `4401`）时自动通过 HttpOnly refresh cookie 刷新令牌，禁止发起无鉴权裸连，消除时钟偏差或旧令牌导致的 `403` 死循环；
  - Web 建连优先申请一次性 WS ticket 走 `?ticket=` 握手，并在老版本/非 401 异常时自动回退 `bearer.<jwt>` 子协议；
  - 新增 10 秒心跳/帧活跃超时看门狗与 `online` / `visibilitychange` 监听器，代理切换造成 TCP 半开假死时数秒内主动断开并立即重连；
  - WS 持续中断超过 5 秒时自动启用低频 REST 轮询兜底（行情与当前活跃标的 1m K 线，WS 恢复后自动关闭），并在顶部状态栏与连接诊断面板区分「鉴权刷新重连中 / 心跳超时重连中 / 线路断开重连中」与「REST 兜底更新中」。
  - 验证：后端 `web.tests` + `market_stream.tests`（96/96）、`makemigrations --check --dry-run`、前端 `npm run build`、`npm test`（36 项）、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-29 自动止盈策略预挂止盈改为 Post-Only Maker 限价单（`LIMIT + GTX`）

- **真 Maker 预挂止盈与全生命周期打通**（[binance.py](server/common/binance.py)、[services.py](server/trading/services.py)、[views.py](server/positions/views.py)、[cleanup.py](server/positions/cleanup.py)、[notifications.py](server/positions/notifications.py)、[test_strategy_maker_tp.py](server/trading/test_strategy_maker_tp.py)）：
  - 新增 `BinanceFuturesClient.place_strategy_maker_take_profit`：通过 `POST /fapi/v1/order` 提交 `type="LIMIT"` + `timeInForce="GTX"`（Post-Only）只减仓限价止盈单（单向持仓 `reduceOnly="true"`，双向持仓 `positionSide`），成交按 Maker 万 2（0.02%）收费而非此前 `TAKE_PROFIT_MARKET` 的 Taker 万 5（0.05%）；
  - 使用 `limit:<orderId>` 前缀复用 `strategy_tp_algo_ids` 字段（零数据库迁移，100% 向下兼容线上既有条件止盈单）；若极端行情下目标价已被越过触发 `-5022`（Post-Only 拒单），仅该层自动回退为条件止盈单确保不丢保护；
  - 同步打通策略止盈对账/补挂（`_rebuild_take_profit_orders`）、更换策略撤旧单与回滚、平仓后残余挂单清理（`cleanup.py`）以及平仓原因识别通知（`notifications.py`）。
  - 验证：后端 `trading.test_strategy_maker_tp`、`positions.test_strategy_switch`、`trading.test_closed_cleanup`、`positions.test_maker_close`、`common.tests`（154/154）、`trading.tests` + `positions.tests` 全量回归（216/216）与 `makemigrations --check --dry-run` 全绿。

## 2026-12-29 K 线右上角新增「复制最近 100 根 K 线与指标数据」按钮

- **一键复制 AI 结构化数据包**（[klineDataExport.ts](frontend/trade-web/src/lib/klineDataExport.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 在 K 线工具栏右上角相机截图按钮左侧新增表格图标按钮（`.kline-data-copy-btn`）；
  - 点击后一键将标的、周期、北京时间、当前精确指标快照（EMA21/55/144 与发散度、ST6、BOLL、MACD、StochRSI）、近期可见信号以及**最近 100 根 K 线与对应指标的紧凑 CSV 表**写入剪贴板，成功后按钮短暂切换为绿色对勾，可直接 `Cmd+V` 粘贴给 Gemini 等大模型做精确分析。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-29 K 线截图底部新增精确指标读数条（图文合一喂给 AI）

- **截图精确读数条**（[chartScreenshot.ts](frontend/trade-web/src/lib/chartScreenshot.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)）：
  - 在「AI 分析」与右上角「截图」导出的 PNG 底部新增两行高对比精确读数栏：
    - 第 1 行：当前 K 线 `OHLC`、`EMA21/55/144`、`发散度`、`ST6`（方向与轨价）；
    - 第 2 行：`BOLL`（上/中/下轨）、`MACD`（DIF / DEA / 柱）、`StochRSI`（%K / %D）以及最近一条可见信号。
  - 一张图同时提供完整视觉形态与零误差精确指标数值，点一次「AI 分析」+ 一次 `Cmd+V` 即可直接交给 Gemini 分析。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-29 完善「AI 分析」默认绑定专属 Gemini 会话、复用标签页并在截图顶栏补充现价与北京时间

- **开箱即用与体验完善**（[aiAnalyze.ts](frontend/trade-web/src/lib/aiAnalyze.ts)、[chartScreenshot.ts](frontend/trade-web/src/lib/chartScreenshot.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)）：
  - 预置默认链接 `https://gemini.google.com/app/022e2696f8391f52`，无需首次配置即可直接左键点「AI 分析」使用（右键仍可自定义覆盖，清空保存恢复默认）；
  - 改为具名窗口 `tradetools-gemini-ai` 复用同一 Gemini 标签页并自动聚焦，避免反复点击堆积多个标签页；
  - 截图顶栏右侧新增当前最新价与北京时间（UTC+8），帮助 AI 精准核对现价与时效。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-29 移除右下角「自动」按钮，原位替换为「AI 分析」（一键截图 + 直达 Gemini Gem）

- **AI 分析直达入口**（[aiAnalyze.ts](frontend/trade-web/src/lib/aiAnalyze.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 移除 K 线图右下角原「自动」按钮（自动/手动切换保留在右键菜单中），原位替换为「AI 分析」按钮；
  - 首次点击或右键点击「AI 分析」弹出配置窗口，填写并保存专属 Gemini Gem 链接（严格校验 `https://gemini.google.com/...` 并持久化至本地存储）；
  - 已配置链接后点击「AI 分析」自动截取当前 K 线、副图与时间周期合成高清图写入剪贴板，并在新标签页打开专属 Gem 页面，切过去直接 `Cmd+V` 即可发送分析（若浏览器拦截弹窗，右下角展示直达链接兜底）。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-29 K 线右键菜单新增「自动」切换，右上角按钮改为一键截图到剪贴板

- **右键菜单新增「自动」切换**（[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - 在 `.kline-click-menu` 顶部新增「自动」按钮（与右下角「自动」状态双向同步）：自动模式下呈现绿色选中框与右侧对勾；非自动模式下取消选中框与对勾，K 线可自由上下左右移动。
- **右上角按钮替换为「截图到剪贴板」**（[chartScreenshot.ts](frontend/trade-web/src/lib/chartScreenshot.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[App.tsx](frontend/trade-web/src/App.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 将 K 线工具栏右上角原拓展 K 线区域按钮替换为相机图标截图按钮（右侧面板默认保持展开）；
  - 点击后通过 `chart.takeScreenshot(true, false)` 合成高清 PNG（包含顶部标的名称与时间周期栏、K 线主图、全部可见副图及副图左上角图例文字、右侧价格轴与底部时间轴），直接写入系统剪贴板便于粘贴，成功后图标短暂切换为绿色对勾反馈。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-28 移除未配置 EchoBell 的全局兜底推送并补齐 Web 通知开关对页内弹窗的拦截

- **后端禁止未配置 EchoBell 时回落全局通道**（[signal_notifications.py](server/mobile/signal_notifications.py)、[push.py](server/mobile/push.py)、[test_signal_notifications.py](server/mobile/test_signal_notifications.py)）：
  - 移除 `sync_signal_notifications()` 中按 `SIGNAL_NOTIFICATION_ECHOBELL_URL` 对 `4h/1d` 信号发送市场级全局 EchoBell（`MARKET_SIGNAL_ECHO_TARGET`）的旧兜底逻辑；
  - `push.py` 对残留的 `MARKET_SIGNAL_ECHO_TARGET` 或空 `channelUrl` 的用户级 EchoBell 投递一律取消，仅在账号针对对应信号种类显式开启并配置合法 EchoBell Webhook 时才发送。
- **前端补齐 Web 通知开关对页面内通知浮卡与提示音的控制**（[useSignalNotifier.ts](frontend/trade-web/src/useSignalNotifier.ts)、[ChartSignalAlerts.tsx](frontend/trade-web/src/ChartSignalAlerts.tsx)）：
  - 关闭某个信号种类的「Web 通知」开关后，不仅屏蔽浏览器系统通知，也同步屏蔽页面内右上角通知浮卡与三音提示音（图表三角标记仍正常显示）。
- **验证**：后端 `mobile.test_signal_notifications`、`mobile.test_push`、`web.tests`（65/65）与 `makemigrations --check --dry-run` 全绿；前端 `npm test`（36 项）、`npm run build`、`staticAssets.test.mjs`（19 分包）与 `git diff --check` 全绿。

## 2026-12-28 一键清除划线工具确认弹窗锚定至清除按钮正下方

- **确认弹窗定位优化**（[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[styles.css](frontend/trade-web/src/styles.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 将 `.chart-clear-confirm` 二次确认弹窗改为 `createPortal(..., document.body)` + `position: fixed`，按清除按钮（`clearBtnRef`）实时坐标锚定在按钮正下方 `6px` 处并水平居中（自动防视口溢出、不被工具栏或画布裁切），同时支持点击外部或按 `Esc` 关闭。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-28 修复非 1h 周期下主图左上角隐藏「1H 排列回调」并支持一键切至 1h

- **根因**：[ChartSignalLegend](frontend/trade-web/src/ChartSignals.tsx) 原按 `chartSupportsRule(id, interval)` 过滤已添加信号；因 `1H 排列回调` 仅作用于 `1h` 周期，在 `3m / 5m / 15m / 4h / 1d` 等非 `1h` 周期下，即使已在信号列表中点击「显示在 K 线」，主图左上角也会将其静默隐藏。
- **修复**（[ChartSignals.tsx](frontend/trade-web/src/ChartSignals.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 主图左上角信号图例改为始终展示全部已添加到 K 线（`layers[id] !== "removed"`）的信号；
  - 当当前周期不支持该规则（如非 `1h` 周期查看 `1H 排列回调`）时，在名称右侧常驻显示可点击的 **`仅 1h`** 标签按钮，点击直接将 K 线图切换至 `1h` 周期查看信号标记与统计。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-28 做多/做空测量工具未选中时常驻显示中间信息栏

- **测量工具中间信息常驻**（[PositionToolOverlay.tsx](frontend/trade-web/src/PositionToolOverlay.tsx)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 移除 `.position-tool-stats`（「入场 / RR / 浮动盈亏」）对 `showDetails` 的显隐条件，使做多与做空测量工具在未选中状态下仍常驻显示中间信息栏，止盈/止损标签与拖拽手柄仍仅在选中或悬停时显示。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-28 精简 Web 信号列表：移除「最近/观察列表」分类与顶部「全市场历史」快捷按钮

- **左侧信号栏精简**（[SignalMarketRail.tsx](frontend/trade-web/src/SignalMarketRail.tsx)、[signalPage.test.mjs](frontend/trade-web/tests/signalPage.test.mjs)）：
  - 移除信号列表顶部的「全市场历史」快捷入口按钮（独立「信号」页中的「全市场历史」仍保留）；
  - 移除信号类型列表中的「最近/观察列表」分类项与「仅看星标」栏，默认直接选中首个信号规则（`1H 排列回调`），并可切换 `ST6 翻转双触`（币安数字 / 美股 / Bitget 黄金三端信号栏同步生效）。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-28 调整 Web 信号配色：ST6 翻转双触改为标准紫色、1H 排列回调改为柔和黄色

- **信号配色更新**（[signals.ts](frontend/trade-web/src/lib/signals.ts)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)、[signalMarkerView.ts](frontend/trade-web/src/lib/signalMarkerView.ts)、[chartSignals.test.ts](frontend/trade-web/tests/chartSignals.test.ts)、[signals.test.ts](frontend/trade-web/tests/signals.test.ts)）：
  - `ST_FLIP_DUAL_COLOR`（ST6 翻转双触）由亮紫色 `#D946EF` 调整为标准柔和紫色 `#A855F7`；
  - `ALIGN_MOMENTUM_COLOR`（1H 排列回调）由 `#A855F7` 调整为柔和黄色 `#D4A017`（不刺眼），并在 `candleSignalMarker` 中显式按 `ALIGN_MOMENTUM_TYPE` 绑定 `ALIGN_MOMENTUM_COLOR`，主图三角标记、图例、信号栏与统计面板徽章全部同步更新。
  - 验证：前端 `npm test`（36 项单测）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-28 Web 副图（MACD / StochRSI / KDJ）左上角图例按暗色/亮色主题自适应高对比度

- **副图图例高对比度适配**（[colorFormat.ts](frontend/trade-web/src/lib/colorFormat.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)、[colorFormat.test.ts](frontend/trade-web/tests/colorFormat.test.ts)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - `.pane-legend` 标题文字在暗色（深灰 `#212731`）画布下使用亮色 `#eef0f3`，在亮色（白色 `#ffffff`）画布下使用深色 `#181a20`，字号统一为 `500 11px/1.3` 并叠加背景色微阴影防曲线遮挡。
  - 新增 `paneLegendTextColor(color, theme)`：基于 WCAG 相对亮度对比度算法，保留各指标线（`DIF / DEA / MACD`、`%K / %D`、`K / D / J`）原有色相，同时自动保证暗色模式下所有图例文字对比度 ≥ `6.5:1`（提亮为高对比亮色，解决 `#71269C` 深紫在灰暗底上辨识度低的问题），亮色模式下所有图例文字对比度 ≥ `5.5:1`（压暗为高对比深色）。
  - 验证：前端 `npm test`（36 项单测含新增对比度与契约断言）、`npm run build` 与本地 `node tests/staticAssets.test.mjs` 18 分包校验全部通过。

## 2026-12-28 ST6 翻转双触指标升级至 v9：同轮先单独触及 EMA144 后，继续出现 EMA55+144 双触仍再次提醒

- **双阶段触发不漏双触（`rule_version: "9"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[test_st_flip_dual.py](server/signal_engine/test_st_flip_dual.py)）：
  - 在同一次 ST6 翻转机会（且 `EMA21` 穿越 `EMA144` 后 ≤ 30 根 K 线）内，若先出现单独触及 `EMA144`（如 K 线穿过 EMA21 与 EMA144，未触及 EMA55）触发一次（`touch_levels=[144]`）后，不提前结束本轮监听；后续若继续出现同时触及 `EMA55` 与 `EMA144`（或触及 `EMA55` 且距 `EMA144` ≤ `0.3%`）仍会再次触发提醒（`touch_levels=[55, 144]`），随后结束本轮翻转，避免重复刷屏。

## 2026-12-28 ST6 翻转双触指标升级至 v8：仅识别 ≤ 30 根内信号，右侧统计面板左移避让价格轴并去除页签

- **过滤超过 30 根信号（`rule_version: "8"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[SignalTooltip.tsx](frontend/trade-web/src/SignalTooltip.tsx)）：
  - `EMA21` 穿越 `EMA144` 超过 30 根 K 线仍未触线时自动失效，不再识别和标记超过 30 根的信号；前后端单测同步验证 > 30 根被过滤。
- **统计面板避让右侧价格条并简化为单列表**（[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - `.chart-signal-stats-panel` 的 `right` 由 `10px` 调整为 `84px`，完整露出主图右侧价格轴与最新价标签；
  - 移除顶部页签，直接以单列横向清单展示全部匹配信号（多/空 + 时间 + 穿越后 K 线根数），点击仍保持弹窗常驻并定位 K 线。

## 2026-12-28 ST6 翻转双触指标升级至 v7：消除未来函数，仅在 ST6 切换当根或之后触发

- **严格因果逻辑（`rule_version: "7"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[test_st_flip_dual.py](server/signal_engine/test_st_flip_dual.py)）：
  - 移除 v6 中回溯标记 `ST6` 翻转前 K 线的未来函数逻辑；保留允许 `EMA21` 在 `ST6` 切换前 10 根内已穿越 `EMA144`（历史可观测事实），但**仅在 `ST6` 切换当根或切换之后**的首次触线时触发（恒满足 `trigger_open_time >= supertrend_flip_time`），确保实盘与复盘 100% 一致。

## 2026-12-28 ST6 翻转双触指标升级至 v6：切换前 10 根内 / 切换当根 / 切换后统一计入首次触线

- **修复前 10 根触线遗漏（`rule_version: "6"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[SignalTooltip.tsx](frontend/trade-web/src/SignalTooltip.tsx)、[test_st_flip_dual.py](server/signal_engine/test_st_flip_dual.py)）：
  - 当 `EMA21` 在 `ST6` 趋势切换前 10 根 K 线内完成穿越 `EMA144` 时，同步记录该次穿越后的首次触线快照（同时接触 EMA55 与 EMA144 / 接触 EMA55 且距 EMA144 ≤ 0.3% / 单独接触 EMA144）。
  - 在 `ST6` 正式翻转当根，若上述 10 根窗口内（含翻转当根）已发生首次触线，立即在对应首触 K 线发出信号并结束本轮翻转（不再重复触发）；若尚未触线，则继续等待翻转后的首次触线。
  - 放宽前端 `validateRow` 对 `supertrend_flip_time` 与 `trigger_open_time` 的相对时间校验（允许最多提前 10 根），`SignalTooltip` 同步支持显示「翻转前第 N 根首触 / 翻转当根首触 / 翻转后第 N 根首触」。

## 2026-12-28 ST6 翻转双触指标升级至 v5：允许 ST6 切换前 10 根内穿越 EMA144，分色阈值改为 30 根

- **规则与分色升级（`rule_version: "5"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[signalMarkerView.ts](frontend/trade-web/src/lib/signalMarkerView.ts)、[SignalTooltip.tsx](frontend/trade-web/src/SignalTooltip.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)）：
  - **10 根回溯窗口**：`EMA21` 上穿/下穿 `EMA144` 不再强制要求在 `ST6` 翻转之后形成，放宽为 **`ST6` 切换往前数 10 根 K 线内或切换之后形成**均可计入有效翻转（超过 10 根前已穿越的仍过滤）；根数起点统一从该次 `EMA21` 穿越 `EMA144` 起算。
  - **30 根亮紫 / 黄分色**：分色、黄色标记上方根数标注、悬停提示与右侧「统计」弹窗切页同步从 `20` 根调整为 **`≤ 30 根（亮紫 `#D946EF`）` / `> 30 根（黄色 `#FACC15` + 根数标注）`**。

## 2026-12-28 扩展 ST6 翻转双触指标至全周期（3m / 5m / 15m / 1h / 4h / 1d）

- **全周期覆盖**（[constants.py](server/signal_engine/constants.py)、[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signal_notifications.py](server/mobile/signal_notifications.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[signalConfig.ts](frontend/trade-web/src/lib/signalConfig.ts)、[SignalMarketRail.tsx](frontend/trade-web/src/SignalMarketRail.tsx)、[App.tsx](frontend/trade-web/src/App.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)）：
  - `ST_FLIP_DUAL_INTERVALS` 由 `("5m",)` 扩展为 `("3m", "5m", "15m", "1h", "4h", "1d")`，后端 `bars_since_ema_cross` 按 `self.duration` 动态按对应周期计算根数。
  - 前端三大模块（币安数字、币安美股、Bitget 黄金）主图实时检测、左侧信号栏、信号配置与单币验证页同步支持全部 6 个周期，名称更新为「ST6 翻转双触」。

## 2026-12-28 5M 黄色标记上方新增根数标注与主图右侧「统计」悬浮面板

- **黄色标记上方数字标注**（[signalMarkerView.ts](frontend/trade-web/src/lib/signalMarkerView.ts)）：
  - 对 `st6-flip-ema55-144` 中超过 20 根 K 线的黄色三角标记，在标记正上方直接绘制从 `EMA21` 穿越 `EMA144` 起的 K 线根数（带暗底描边防遮挡，并自动预留顶部自动缩放空间避免裁切）。
- **左上角信号图例悬停新增「统计」按钮与贴右窄幅悬浮面板**（[ChartSignals.tsx](frontend/trade-web/src/ChartSignals.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)）：
  - 鼠标移至主图左上角信号名称后方显现「统计」按钮；点击在 K 线图右侧弹出 `224px` 宽的半透明贴右悬浮面板（三端主图自动通用）。
  - 顶部提供 **≤ 20 根（亮紫） / > 20 根（黄色）** 切换页签及各自计数；下方横向单行依次列出「方向（多/空） + 触发时间 + 穿越后 K 线根数」。
  - 点击任意信号行直接驱动 K 线图跳转定位到对应蜡烛，且保持统计弹窗常驻不关闭，方便连续逐条复盘。

## 2026-12-28 5 分钟 ST6 翻转双触指标升级至 v4：新增直接触及 EMA144 与 20 根 K 线亮紫/黄分色

- **规则与分色升级（`rule_version: "4"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[signalMarkerView.ts](frontend/trade-web/src/lib/signalMarkerView.ts)、[SignalTooltip.tsx](frontend/trade-web/src/SignalTooltip.tsx)）：
  - **触线条件扩展**：新增「或直接接触 `EMA144`（`low <= ema144 <= high`）」，即满足「直接接触 `EMA144`」或「接触 `EMA55` 且距 `EMA144` ≤ `0.3%`」均可触发。
  - **20 根 K 线分色**：记录 `ST6` 翻转后 `EMA21` 首次穿越 `EMA144` 的起始点（`ema_cross_time`）及间隔 K 线数（`bars_since_ema_cross`）：
    - 穿越后 **≤ 20 根 K 线**内触发的信号标记为 **亮紫色（`#D946EF`）**；
    - 穿越后 **> 20 根 K 线**触发的信号标记为 **黄色（`#FACC15`）**；
    - 图表悬停 `SignalTooltip` 同步展示穿越后根数与对应色标。

## 2026-12-28 5 分钟 ST6 翻转双触指标升级至 v3：EMA21/EMA144 须在 ST6 切换之后形成

- **规则收紧（`rule_version: "3"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)）：
  - 在 `ST6` 方向翻转当根 K 线校验 `EMA21` 与 `EMA144` 相对位置：
    - **空头（`up → down`）**：翻转时须尚未形成 `EMA21 < EMA144`（即翻转当根须满足 `EMA21 >= EMA144`），仅在翻转**之后**才下穿形成 `EMA21 < EMA144` 的波段才允许触发；若翻转前已处于 `EMA21 < EMA144`，本次翻转直接忽略。
    - **多头（`down → up`）**：对称要求翻转当根须满足 `EMA21 <= EMA144`，仅在翻转**之后**才上穿形成 `EMA21 > EMA144` 的波段才允许触发。
  - 同步更新前后端规则文案及单测（[test_st_flip_dual.py](server/signal_engine/test_st_flip_dual.py)、[chartSignals.test.ts](frontend/trade-web/tests/chartSignals.test.ts)），新增「翻转前已穿越时拒绝触发」回归用例。

## 2026-12-28 信号配置页重构：独立「信号说明」卡片、紧凑「通知方式」四卡与 EchoBell 配置弹窗

- 更新 [SignalConfiguration.tsx](frontend/trade-web/src/SignalConfiguration.tsx) 与 [signal-configuration.css](frontend/trade-web/src/signal-configuration.css)：
  - 页面顺序恢复为 **信号周期 → 信号说明 → 通知方式 → 扫描标的**。
  - 信号周期下方新增独立「信号说明」区块，以结构化卡片展示触发条件、做多/做空双栏标签说明与备注。
  - 「通知方式」改为四张紧凑横向卡片（宽屏 4 列、中屏 2×2）：App 通知与 Web 通知仅展示开关并通过悬浮提示展示说明；EchoBell 消息通知与语音电话展示可点击的「未配置 / 已配置」状态标签（点击弹出专属 `EchobellConfigDialog` 配置或清空 Webhook 地址），右侧排列「测试」（带 10 秒倒计时）与开关。

## 2026-12-28 EchoBell 开关下方新增「测试」按钮与 10 秒倒计时限频

- **后端测试接口**（[views.py](server/web/views.py)、[urls.py](server/web/urls.py)、[tests.py](server/web/tests.py)）：
  - 新增 `POST /api/web/signal-notifications/echobell-test`（登录鉴权 + `validate_echobell_url` 严格域名/路径校验防 SSRF + 按 `(user_id, channel)` 服务端 `cache.add` 10 秒限频，超频返回 `429`），分别支持 `message` 与 `call` 渠道即时发送测试通知。
- **前端测试按钮与 10 秒倒计时**（[account.ts](frontend/trade-web/src/lib/account.ts)、[SignalConfiguration.tsx](frontend/trade-web/src/SignalConfiguration.tsx)、[signal-configuration.css](frontend/trade-web/src/signal-configuration.css)）：
  - 在 EchoBell 消息通知与 EchoBell 语音电话的开关下方各新增一枚「测试」按钮，点击后立即发送测试通知并启动本机 10 秒倒计时（`10s`→`1s` 期间禁用防重复点击），下方展示发送成功/失败反馈。

## 2026-12-28 信号「通知方式」移至「信号周期」右侧并列 50/50 布局

- 更新 [SignalConfiguration.tsx](frontend/trade-web/src/SignalConfiguration.tsx) 与 [signal-configuration.css](frontend/trade-web/src/signal-configuration.css)：新增 `.signal-config-top` 两栏网格（`repeat(2, minmax(0, 1fr))`），将「信号周期」压缩至左半区、右侧以竖线分隔并列放置「通知方式」，大幅释放下方「扫描标的」纵向空间（窄屏 `≤ 1020px` 自动回退为上下布局）。

## 2026-12-28 信号「通知方式」改为三块统一纵向卡片布局

- 更新 [SignalConfiguration.tsx](frontend/trade-web/src/SignalConfiguration.tsx) 与 [signal-configuration.css](frontend/trade-web/src/signal-configuration.css)：将「通知方式」统一重构为 3 个纵向独立区域（App 通知 / Web 通知 / EchoBell 通知双层：消息通知 + 语音电话），全部采用一致的三栏对齐网格（左侧标题、中间说明或地址输入＋说明、最右侧统一开关）。

## 2026-12-28 信号配置新增「通知方式」（App / Web / EchoBell 消息与语音电话）及分组币种快捷移除按钮

- **分组币种快捷移除**（[SignalConfiguration.tsx](frontend/trade-web/src/SignalConfiguration.tsx)、[useSignalDetection.ts](frontend/trade-web/src/useSignalDetection.ts)、[signal-configuration.css](frontend/trade-web/src/signal-configuration.css)）：
  - 扫描标的各分组列表中每个币种行尾新增 `×` 移除按钮：默认分组与自定义分组直接从对应分组移除，自选衍生分组同步从自选移除，不再需要打开弹窗操作。
- **新增「通知方式」配置模块（位于信号周期与扫描标的之间）**（[SignalConfiguration.tsx](frontend/trade-web/src/SignalConfiguration.tsx)、[signalConfig.ts](frontend/trade-web/src/lib/signalConfig.ts)、[signalNotifications.ts](frontend/trade-web/src/lib/signalNotifications.ts)、[useSignalNotifier.ts](frontend/trade-web/src/useSignalNotifier.ts)）：
  - **App 通知 / Web 通知**：默认勾选，按信号类型独立开关；关闭 Web 通知后屏蔽该信号类型的浏览器系统通知（不影响图表标记）。
  - **EchoBell 通知**：拆分 **消息通知** 与 **语音电话** 两项独立配置，分别提供 `https://hook.echobell.one/t/...` Webhook 地址输入与独立启停开关（配置地址后仍需通过开关开启）。
- **后端校验与按账号通道投递**（[validation.py](server/web/validation.py)、[signal_monitor.py](server/web/signal_monitor.py)、[signal_notifications.py](server/mobile/signal_notifications.py)、[push.py](server/mobile/push.py)）：
  - `/api/web/settings` 校验并深合并 `signalConfigs.<type>.notifications`，校验 EchoBell Webhook 域名与路径防 SSRF。
  - `sync_signal_notifications` 按账号与信号类型读取 `app` 开关与 EchoBell 消息/语音开关，分别投递 APNs 与用户级 EchoBell Webhook（`echobell:user:<uid>:message|call`），并在 `push.py` 复验地址与 `excludedSymbols`。

## 2026-12-28 优化 5 分钟 ST6 翻转双触指标（`st6-flip-ema55-144` v2）：EMA144 放宽至接触或非常接近（≤ 0.3%）

- **规则升级（`rule_version: "2"`）**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)）：
  - 保留 K 线接触 `EMA55`（`low <= ema55 <= high`），将 `EMA144` 条件放宽为接触或非常接近（`low <= ema144 <= high` 或 K 线区间距 `EMA144` ≤ `0.3%`，即 `min(|low - ema144|, |high - ema144|) <= ema144 * 0.003`），兼顾 5m 加密货币与黄金 XAUUSD 波动。
  - 同步更新后端/前端单测（[test_st_flip_dual.py](server/signal_engine/test_st_flip_dual.py)、[signals.test.ts](frontend/trade-web/tests/signals.test.ts)）与规则说明文案，前后端全量单测与构建通过。

## 2026-12-28 新增 5 分钟 ST6 翻转双触指标（`st6-flip-ema55-144`）并同步至三大模块

- **规则定义**：仅作用于 `5m` 收盘 K 线，固定使用 `Supertrend(ATR 10, 倍数 6)` + `EMA21 / EMA55 / EMA144`，在每次 `ST6` 方向翻转后的首次满足条件时触发一次（每次翻转最多触发 1 次）：
  - **空头（`short`）**：`ST6` 从多头翻为空头后，首次 `EMA21 < EMA144`（含 `EMA21 < EMA55 < EMA144`）且该根 5m K 线同时接触 `EMA55` 与 `EMA144`（`low <= ema55 <= high && low <= ema144 <= high`）。
  - **多头（`long`）**：对称规则，`ST6` 从空头翻为多头后，首次 `EMA21 > EMA144` 且同时接触 `EMA55` 与 `EMA144`。
- **后端信号引擎与通知**（[st_flip_dual.py](server/signal_engine/st_flip_dual.py)、[constants.py](server/signal_engine/constants.py)、[patterns.py](server/signal_engine/patterns.py)、[monitor_targets.py](server/signal_engine/monitor_targets.py)、[signal_monitor.py](server/web/signal_monitor.py)、[signal_notifications.py](server/mobile/signal_notifications.py)）：
  - 新增 `StFlipDualDetector` 并在 `RULE_INTERVALS["st6-flip-ema55-144"] = ("5m",)` 注册，支持状态持久化与增量扫描；监控目标新增 `flip_dual_symbols` 同步；移动端推送标题新增 `5M ST6 翻转双触`。
- **Web 三大模块全量同步**（[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[signalConfig.ts](frontend/trade-web/src/lib/signalConfig.ts)、[SignalContractLabel.tsx](frontend/trade-web/src/SignalContractLabel.tsx)、[SignalMarketRail.tsx](frontend/trade-web/src/SignalMarketRail.tsx)、[App.tsx](frontend/trade-web/src/App.tsx)）：
  - **币安数字**：后端信号流 + 信号页 / 左侧信号栏 / 主图三角标记（青色 `#089DB5`）+ 监控分组配置继承与推送。
  - **币安美股**：`EquityPerpsPage` 与 `MarketSignalPage`（补齐 `5m` 周期筛选）+ 主图实时检测与标记。
  - **Bitget 黄金**：`BitgetGoldWorkspace` 左侧信号栏、`MarketSignalPage`（含 `5m`）+ 主图实时检测与标记，修正非 USDT 标的标签展示。
- **验证**：后端 `signal_engine.test_st_flip_dual`、`signal_engine.test_align_momentum`（7/7）、`web.tests`、`mobile.test_signal_notifications`（44/44）与 `makemigrations --check --dry-run` 全绿；前端 `npm test`（含新增 5m ST6 双触检测/配置/校验单测）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-27 修复数字货币/美股 K 线加载失败并拆分为三大独立板块（币安数字 / 币安美股 / Bitget黄金）及独立订单与交易显示

- **修复数字货币与黄金 K 线塌陷为 0px**（[styles.css](frontend/trade-web/src/styles.css)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)）：
  - 此前 `ContractAnalysisAssistant` 改为 `lazy()` 后，仅定义在 `contract-analysis.css` 中的 `.chart-underlay { display: flex; flex-direction: column; flex: 1; min-height: 0; }` 未随首屏加载，导致内部 `.kline-stage`（`height: 0; flex: 1 1 auto`）高度塌陷为 `0px`，K 线画布完全不可见。已将 `.chart-underlay` 布局规则迁移至首屏加载的 `styles.css` 与 `kline-chart.css`，并新增契约防回归测试；同时修正非 USDT 合约（如 `XAUUSD`）左上角标题不再拼接 `/USDT`。
- **修复美股永续行情与 K 线 503 同步失败**（[equity_ranking.py](server/market_stream/equity_ranking.py)、[equity_perps.py](server/market_stream/equity_perps.py)、[collector.py](server/market_stream/collector.py)、[test_equity_perps.py](server/market_stream/test_equity_perps.py)）：
  - 8.216.45.0（东京服务器）访问 `api.nasdaq.com` 发生 `ReadTimeout`，当 Redis 市值榜缓存过期或冷启动为空时 `equity_ranking.pool()` 返回空池，导致 `/api/equity-perps/quotes` 返回 503、前端提示「行情同步失败，点击重试」。
  - 新增 `FALLBACK_COMPANIES` 与 `seed_fallback()`：当 Nasdaq 超时且缓存无既有榜单时，自动以内置美股市值前 30 顺序兜底（30 分钟后再异步重试实时榜），已有实时榜时仍保持原榜不被覆盖；在 `_pool(cached_only=False)` 与 `collector.refresh_equity_ranking()` 补齐兜底触发。
- **Web 拆分为 3 个独立板块 + 独立订单与交易视图**（[App.tsx](frontend/trade-web/src/App.tsx)、[Pages.tsx](frontend/trade-web/src/Pages.tsx)、[EquityPerpsPage.tsx](frontend/trade-web/src/EquityPerpsPage.tsx)、[EquityOrdersPage.tsx](frontend/trade-web/src/EquityOrdersPage.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[BitgetGoldOrdersPage.tsx](frontend/trade-web/src/BitgetGoldOrdersPage.tsx)、[styles.css](frontend/trade-web/src/styles.css)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - 顶栏 `WorkspaceSwitcher` 替换原 `币安 / Bitget` 切换，改为 **`币安数字 | 币安美股 | Bitget黄金`** 三板块切换，移除币安数字主导航中的旧「美股」标签。
  - **订单与交易分别独立显示**：
    - **币安数字**：独立行情/交易区（右侧 `TradePanel` + 底部 `PositionsDock`）与独立顶栏 `订单` 页（`当前持仓 / 委托订单 / 历史仓位`，支持跳转 K 线、撤单、追单）。
    - **币安美股**：独立 `BinanceEquityShell`（独立连接与诊断、独立 `行情 | 订单` 导航）、右侧 `币安美股交易` 预览与独立 `EquityOrdersPage`（隔离只读状态，不混入币安数字或 Bitget 黄金订单）。
    - **Bitget黄金**：独立 `BitgetGoldShell`（独立 `行情 | 订单` 导航与底部状态栏），新增 `BitgetGoldOrdersPage` 全页管理黄金当前持仓、当前委托、历史订单与操作审计日志，与右侧双档下单卡及 `BitgetPositionsDock` 共享实时状态、与币安数据完全隔离。
- **验证**：后端 `market_stream.test_equity_perps`、`bitget_cfd`、`web` 共 75 项测试（74 通过，1 跳过需 Redis）；前端 `npm test`、`npm run build`、`staticAssets.test.mjs` 全绿；`8.216.45.0`（东京服务器）线上实测 `BTCUSDT 15m`（600 根）、美股行情池（60 个合约，含 `NVDAUSDT / AAPLUSDT / MSFTUSDT / AMZNUSDT / GOOGLUSDT`）、`TSLAUSDT 15m`（300 根）及公网静态资源均正常。

## 2026-12-28 移除 K 线图压力位与支撑位绘制逻辑及显示

- 删除 `PriceZoneLayer.tsx`、`useUpperZones.ts`、`lib/priceZones.ts`、`lib/priceZoneView.ts`、`price-zones.css` 及对应测试 `tests/priceZones.test.ts`、`tests/priceZoneReplay.test.mjs`。
- 清理 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[run-analysis-tests.mjs](frontend/trade-web/tests/run-analysis-tests.mjs) 与 [overview.browser.cjs](frontend/trade-web/tests/overview.browser.cjs) 中的全部引用，彻底移除图表支撑/压力带绘制与左上角支撑压力信息条。

## 2026-12-28 币安美股工作区全站控件统一蓝色主题

- 更新 [styles.css](frontend/trade-web/src/styles.css)：参考黄金工作区的金色主题方式，在 `.terminal-shell.is-equity-shell` 下将 `--green / --action-bg / --action-text` 统一切换为蓝色系（深色 `#3b82f6 / #2563eb`，浅色 `#2563eb` 配 `#eff6ff / #bfdbfe` 控件底色，主按钮白字），覆盖美股主导航、K 线周期/指标激活态、工具栏「交易」、左侧标的/信号栏、交易抽屉及弹窗按钮，同时保持 K 线蜡烛及涨跌/浮盈/多单标签语义绿红不变（同步为黄金页 `.positive` 补齐 `!important` 优先级）。

## 2026-12-28 黄金页去除「各周期近 300 根」提示并全站控件统一黄金色系

- **移除黄金信号栏误导文案**（[SignalMarketRail.tsx](frontend/trade-web/src/SignalMarketRail.tsx)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)）：为 `SignalRailList` 增加可选 `scopeLabel` 属性并在黄金页传入 `null`，移除原有的 `XAUUSD / USDT · 各周期近 300 根` 提示行（该数字仅是前端信号扫描窗口，黄金本地 MySQL 缓存已具备 1,000–3,000 根历史）。
- **黄金工作区全站按钮与控件统一为黄金色系**（[styles.css](frontend/trade-web/src/styles.css)）：在 `.terminal-shell.is-gold-shell` 下将 `--green` / `--action-bg` / `--action-text` 统一切换为黄金色（`#f0b90b` / `#14161a`），覆盖主导航、K 线顶部周期与指标激活按钮、划线激活态、工具栏「交易」按钮、左侧行情/信号切换与选中项、交易抽屉页签及下单/弹窗确认按钮；同时保持 K 线红绿蜡烛及涨跌/浮盈/买卖价语义绿红不变。

## 2026-12-28 修复黄金 K 线异常崩溃与左侧行情栏排版对齐

- **根因修复（黄金 K 线图表异常）**（[App.tsx](frontend/trade-web/src/App.tsx)）：上一版为黄金页接入 `<ChartSignalAlerts />` 时，`BitgetGoldShell` 未包裹 `<SignalAlertProvider>`，导致 `useContext(AlertContext)` 返回 `null` 解构抛出运行时异常并被 `ErrorBoundary` 拦截；现按数字货币/美股一致方式包裹 `<SignalAlertProvider key={`${user.id}:gold`}>`。
- **修复黄金左侧行情栏与右侧面板内边距缺失**（[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：为 `.bg-gold-body` 补齐 `workspace` 基类以继承 `--market-panel-inset: 12px`（恢复 `.rail-label-row`、`.market-row`、`.rail-footer` 与 `.trade-controls` 与数字货币一致的间距与排版），并补充左侧列表顶部留白与黄金选中态配色。

## 2026-12-28 统一三端导航按钮宽度与黄金页新增左侧标的栏 / 信号栏

- **三端顶部导航按钮等宽对齐**（[App.tsx](frontend/trade-web/src/App.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 为币安美股（`is-equity-shell`）与 Bitget 黄金（`is-gold-shell`）解除 `.main-nav` 整条拉伸，将每枚 `.nav-item` 宽度精确锁定为数字货币 5 枚按钮的单键公式 `calc((clamp(320px, calc((100vw - 480px) / 2), 860px) - 24px) / 5)`，实现数字货币 / 美股 / 黄金三端导航按钮在任意视口下像素级等宽。
- **黄金工作区新增左侧标的栏与信号栏**（[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - 改为与数字货币/美股一致的三栏网格（`var(--market-rail-width) minmax(0, 1fr) 292px`），左侧接入 `<MarketRailSwitch />`（「行情 / 信号」切换）：行情页展示 `XAU/USD` 标的（含账户模式、点差/休市、实时卖价与 24h 涨跌幅），信号页基于 `useIndicatorCandles()` + `detectChartSignals()` 实时扫描并展示 `<SignalRailList />`，支持点击定位 K 线、收藏关注与查看信号规则弹窗。
- **验证**：Web `npm test`（38 组测试）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-28 黄金顶栏导航、K 线左上角行情与独立黄金账户绑定页重构

- **顶栏导航统一固定宽度与黄金主色**（[App.tsx](frontend/trade-web/src/App.tsx)、[styles.css](frontend/trade-web/src/styles.css)）：
  - 统一所有工作区 `.nav-item` 固定宽度为 `72px`（居中对齐）；Bitget 黄金工作区主导航改为 **`行情` | `订单` | `账户`**，选中态采用黄金主色 `#f0b90b`。
- **精简黄金 K 线顶栏并去重**（[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - 移除 K 线上方冗余的 `.bg-gold-ribbon` 独立横条与右上角重复的 `MAX 500x` 徽标；将 `ECN / Zero-Fee / Pro`、卖价（Bid）、买价（Ask）、点差、24h 涨跌幅与休市标志合并放入 K 线画布左上角 `XAUUSD` 右侧，避免重复展示并释放纵向图表空间。
- **黄金订单页移除当前持仓**（[BitgetGoldOrdersPage.tsx](frontend/trade-web/src/BitgetGoldOrdersPage.tsx)）：
  - 仅保留「当前委托」与「历史与日志」两页签（当前持仓已在 K 线工具栏「交易」抽屉中管理）。
- **新增黄金独立「账户」页**（[BitgetGoldAccountPage.tsx](frontend/trade-web/src/BitgetGoldAccountPage.tsx)）：
  - 绑定入口统一收口至顶部导航栏「账户」，采用与币安 [AccountPage](frontend/trade-web/src/Pages.tsx) / [ApiBindingCard](frontend/trade-web/src/ApiBindingCard.tsx) 一致的卡片布局与绑定/解绑流程（含白名单 IP `8.216.45.0` 一键复制、内联表单、解绑确认弹窗、账户权益/保证金卡片、规格同步及止盈策略/止损金额入口），并配以黄金色系。
- **验证**：Web `npm test`（38 组测试）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-27 Bitget 黄金手数档位文案改为「方案 1 / 方案 2」并标注接近止损额的「推荐」标志

- 更新 [BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx) 与 [bitget-gold.css](frontend/trade-web/src/bitget-gold.css)：移除「保守 / 非保守」文案，统一改为 **`方案 1`** / **`方案 2`**；自动比较两档实际止损金额与预设止损额的差值，给更接近预设的那一项添加金色 **`推荐`** 徽标（若两档差值相等则优先标注 `方案 1`）。

## 2026-12-27 Bitget 黄金右侧交易区改为双档可选信息框 + 独立开仓按钮并精简文案

- **交互与信息密度精简**（[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - 将原先两枚下单按钮改为 **2 个并排可选信息框**（`保守` / `非保守`，分别展示手数、实损与保证金；保守档不足最小步进时自动回退选中非保守档），下方仅保留 **1 枚与数字货币同款的独立 `.trade-submit` 开仓按钮**（如 `市价开多 0.03 手` / `限价挂空 0.04 手`）。
  - 精简面板与弹窗中的浅显说明文字，保持干净紧凑的交易面板布局。
- **验证**：已修复 `BitgetGoldOrdersPage.tsx` 与 `bitgetCfdApi.ts` 的 10 处方法/字段名不匹配；后端 `makemigrations --check --dry-run` 与 `market_stream.test_equity_perps`（15 项，跳过 1 项）全绿；Web `npm test`（38 组测试）、`npm run build`、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-27 Bitget 黄金右侧交易面板像素级对齐数字货币样式与双档手数步进提示

- **右侧下单区完全复刻数字货币 `TradePanel` 格式**（[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - 右侧面板宽度对齐至 `292px`，完全采用数字货币 `.insight-card.trade-card` → `.trade-panel` 的原生 DOM 与样式（`.trade-type-row` 下划线切换「市价开仓 / 限价挂单」、`.trade-field.trade-static` 当前价格行、`.trade-field` 限价/止损价/止损金额、`.trade-paste-icon` 粘贴图标、`.trade-strategy-link` 止盈策略入口、`.trade-info` 汇总卡片与 `.pg-confirm` 下单确认弹窗）。
  - 在 `.trade-info` 卡片内直观展示**最小手数步进与每跳止损额**（如 `0.01 手 · $14.00/跳`）、止损距离/回撤与最高杠杆；底部改为两枚全宽堆叠的 `.trade-submit` 按钮（**保守开仓 `≤` 预设** vs **非保守开仓 `>` 预设**），清晰标注向下/向上一跳对应的手数、实损金额、与预设止损额的差额（`少 $X` / `超 $Y`）及预计保证金，供用户自主选择下单。
- **验证**：`npm test`（38 组测试）、`npm run build`（`tsc -b && vite build`）、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-27 Bitget 黄金工作区对齐数字货币终端（全套图表/指标/划线、自动判多空双档手数、止损规则、服务端策略守护与交易抽屉）

- **后端全周期合成、双档手数计算、止损纪律与 5 秒策略守护引擎**（[models.py](server/bitget_cfd/models.py)、迁移 [0003_bitgetcfdbinding_active_strategy_id_and_more.py](server/bitget_cfd/migrations/0003_bitgetcfdbinding_active_strategy_id_and_more.py)、[client.py](server/bitget_cfd/client.py)、[candles.py](server/bitget_cfd/candles.py)、[strategy_engine.py](server/bitget_cfd/strategy_engine.py)、[services.py](server/bitget_cfd/services.py)、[views.py](server/bitget_cfd/views.py)、[urls.py](server/bitget_cfd/urls.py)、[scheduler.py](server/trading/scheduler.py)）：
  - **14 周期全量支持**：`candles.py` 与 `client.py` 扩展至与数字货币一致的 14 个周期（原生 `1m / 15m / 1h / 4h / 1d` + 基于本地 MySQL 缓存实时合成 `3m / 5m / 30m / 2h / 8h / 12h / 16h / 3d / 1w`）。
  - **自动判多空 + 保守/非保守双档手数**：`calculate_gold_dual_sizing()` 依据止损价与入场参考价（市价用盘口、限价用委托价）自动推导 `buy`/`sell` 方向，使用品种最高杠杆计算保证金，并同时给出**保守档（`floor` 步进，实损 `≤` 预设止损额）**与**非保守档（`ceil` 步进，实损 `>` 预设止损额）**；`/v1/bitget-cfd/trade/open` 支持 `sizingVariant: "conservative" | "aggressive"`。
  - **对齐止损金额纪律**：新增 `GET/POST /v1/bitget-cfd/settings/stop-loss`，沿用 `30~50 USD` 保底、超 `50 USD` 按 Bitget 黄金权益 `20%` 封顶、单次调高不超 `1.5x` 及 `24h` 调高冷却（调低立即生效）。
  - **复用策略模板 + 5 秒服务端策略守护**：复用用户 `trading.Strategy` 模板但通过 `active_strategy_id` 与币安独立启停；新增 `BitgetCfdPositionPlan`、`BitgetCfdPendingOrderMeta` 表与 5 秒定时任务 `bitget_gold_strategy_engine`，解决 Bitget CFD 缺乏原生分批止盈与移动止损挂单的限制（自动促进限价成交接管、触发分批 `close-positions` 减仓并通过 `modify-order` 严格收紧硬止损）；新增 `GET /strategies`、`POST /strategies/set-active`、`POST /position/strategy/{cancel,rebind}`。
- **Web 黄金工作区与顶栏全面对齐**（[App.tsx](frontend/trade-web/src/App.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[bitgetGoldMarket.ts](frontend/trade-web/src/lib/bitgetGoldMarket.ts)、[bitgetCfdApi.ts](frontend/trade-web/src/lib/bitgetCfdApi.ts)、[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[BitgetPositionsDock.tsx](frontend/trade-web/src/BitgetPositionsDock.tsx)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - **顶栏与延迟诊断**：移除数字货币页右上角问号按钮；将平台切换按钮统一放至账户按钮左侧并缩略为 **`币安 | Bitget`**；Bitget 顶栏移植实时连接状态与毫秒延迟胶囊，并改造 4 项分层诊断（`域名 / TLS / 证书`、`Bitget 黄金报价`、`本地 K 线缓存库`、`Bitget 账户同步`）。
  - **完整复用 `<KlineChart />`**：通过 `MarketData.Provider`（`goldMarket`）与 `externalPositions` / `externalPendingLimits` 适配，黄金页直接获得全部 14 周期、周期设置弹窗、全套主副图指标与右侧 StochRSI/MACD 概览卡、全套划线/测量工具、K 线右键「设为止损价 / 复制价格」以及图上持仓/止损/策略止盈/手动止盈/限价挂单线。
  - **无手工多空按钮的双档下单卡**：移除做多/做空方向按钮，展示品种最高杠杆（`MAX xxx`），右键 K 线填入止损价即自动判多空，并在底部并排呈现**保守下单（`≤` 预设）**与**非保守下单（`>` 预设）**两枚按钮（分别标注手数、实损金额与保证金）；内置黄金单笔止损金额弹窗与自动止盈策略选择/新建弹窗。
  - **工具栏「交易」按钮 + 向下展开抽屉**：新增 [BitgetPositionsDock.tsx](frontend/trade-web/src/BitgetPositionsDock.tsx)（复用 `.positions-dock` 与 22px 底部高度调节热区），提供持仓/挂单/历史与日志三页签、盈利/亏损/总盈亏汇总、多空净敞口、**一键平盈利单 / 一键平亏损单 / 一键全平 / 一键全撤**、**一键推保本（含点差偏移）**、**修改 SL/TP**、**自动止盈策略启停与切换**以及**分批平仓（25%/50%/75%/100%）**。
- **验证**：后端 `makemigrations --check --dry-run` 与 `bitget_cfd` 11/11 单元测试全绿；Web `npm test`（38 组测试）、`npm run build`（`tsc -b && vite build`）、`staticAssets.test.mjs` 与 `git diff --check` 全绿。

## 2026-12-27 Bitget 黄金 K 线 MySQL 持久化缓存、左滚补载与画布塌陷修复

- **独立黄金 K 线持久化缓存表**（[models.py](server/bitget_cfd/models.py)、迁移 [0002_bitgetgoldcandle.py](server/bitget_cfd/migrations/0002_bitgetgoldcandle.py)、[candles.py](server/bitget_cfd/candles.py)）：
  - 新增隔离表 `bitget_cfd_candle`（不碰币安 `MarketCandle`），采用 MySQL/SQLite 自适应 `bulk_create(update_conflicts=True)` 批量落库；默认全周期预热深度为 `1m` 3,000 根、`15m` 2,000 根、`1h` 2,000 根、`4h` 1,500 根、`1d` 全量 1,148 根（约 4.2 年历史），`5m / 30m` 由本地库秒级聚合合成。
  - `/v1/bitget-cfd/market/klines` 改为优先读本地库并支持 `limit`（默认 500、最高 1500）与 `before` 向左翻页补载；新增预热命令 [sync_bitget_gold_candles.py](server/bitget_cfd/management/commands/sync_bitget_gold_candles.py) 与 [scheduler.py](server/trading/scheduler.py) 60 秒轻量增量尾根同步任务。
- **Web 黄金 K 线可见性与左滚历史补载修复**（[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)、[bitgetCfdApi.ts](frontend/trade-web/src/lib/bitgetCfdApi.ts)）：
  - 修复 `.bg-gold-main` 缺少 `grid-template-rows: minmax(0, 1fr)`、顶部栏缺少 `flex: none` 导致的画布高度塌陷；改用绝对定位 `.bg-gold-chart-canvas` + `lightweight-charts` `autoSize: true`。
  - 修复 `createChart` 重建后 `setData` 未重灌的空白缺陷（引入 `chartVersion` 依赖）；首屏默认拉取 `500` 根并按最新 140 根定位视口，监听左滚边界自动按 `before` 无缝续载更早历史并在工具栏实时显示已加载与本地库缓存根数。

## 2026-12-27 Bitget 黄金 TradFi 对标主流黄金 CFD 终端的全面体检与修补

- **实盘接口字段与必填参数修正**（[client.py](server/bitget_cfd/client.py)、[services.py](server/bitget_cfd/services.py)）：
  - 对照 Bitget CFD v3 线上路由探测与真实字段修正 `fund-detail` 解析（`marginFree / pnl / marginCall / marginStopOut / credit / frozen / status`），并为 `fund-detail` 加 2 秒按用户缓存（写操作自动失效）避免触发 `1/sec/UID` 限频。
  - 修正 `instruments` 解析（`minVolume / maxVolume / stepVolume / tickSize / tickValue / leverage / commissionType / commissionRate / tradeTime / currentTimezone`），由 `tickValue / tickSize` 精确推算合约乘数；新增 `POST /v1/bitget-cfd/binding/refresh` 重新同步规格。
  - 修正 `close-positions` 必填 `qty`（全平时自动回查实时持仓手数，并支持按步进部分平仓）与 `modify-order` 必传 `orderId`；新增 `POST /v1/bitget-cfd/trade/close-all`（一键全平）与 `POST /v1/bitget-cfd/trade/cancel-all`（一键全撤）。
  - 推保本前新增实时价格浮盈前置校验（多单按 Bid、空单按 Ask）；下单预览补充预计占用保证金、保证金充足判断、每 `$1` 波动盈亏与估算手续费。
- **Web 黄金工作区与通信完备性升级**（[BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)、[bitgetCfdApi.ts](frontend/trade-web/src/lib/bitgetCfdApi.ts)、[bitget-gold.css](frontend/trade-web/src/bitget-gold.css)）：
  - 补全 MT5 级账户风控栏（余额/净值/浮盈/已用与可用保证金/保证金比例与预警强平色标/杠杆/隔夜费/一键同步合约规格）。
  - 持仓/挂单完整闭环：多空净敞口汇总、按真实平仓价（Bid/Ask）实时估值及 SL/TP 预计盈亏、**分批平仓（25%/50%/100%）**、**一键全平**、**带点差偏移的推保本弹窗**、**修改未成交限价单（委托价 + SL/TP）**、**一键全撤**，并在 K 线图叠加未成交挂单价与 SL/TP 线。
  - 通信加固：最新报价实时驱动最后一根 K 线跳动、切周期/切标签 `AbortController` 防串包、页面切后台自动暂停轮询回前台立即刷新、全部写按钮加并发防重锁，以及黄金休市提示与官方交易时段展示。
- **同时修正顶栏平台切换**（[App.tsx](frontend/trade-web/src/App.tsx)）：改为独立本地状态 + `localStorage`（支持 `?exchange=bitget_gold`），解除 `AccountProvider` 云端偏好白名单拦截。

## 2026-12-27 带单模式隔离与独立 Bitget TradFi（`XAUUSD` 黄金）一期上线

- **带单模式全端隔离（不删除既有库表）**：
  - 后端 [scheduler.py](server/trading/scheduler.py) 与 [account_stream.py](server/mobile/account_stream.py)：在默认 `LEAD_TRADING_ENABLED=false` 时不再创建 `lead` 线程池、不注册 5 个 `lead_*` 定时任务、不拉起带单账户流。
  - iOS [USDTAccountViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTAccountViews.swift) 与 [USDTStore.swift](frontend/ios-app/TradeTool/Features/USDT/USDTStore.swift)：移除「切换带单模式」菜单入口与确认弹窗，并将切换逻辑强制归一到 `ordinary` 普通模式（本地 Simulator Debug 构建通过；未上传 TestFlight）。
  - Web [Pages.tsx](frontend/trade-web/src/Pages.tsx)：清理残留 `lead` 条件分支，保持纯普通合约路径。
- **独立 `bitget_cfd` 后端应用（专注 Bitget 黄金 TradFi，与币安物理隔离）**：
  - 新增 `server/bitget_cfd/`（[models.py](server/bitget_cfd/models.py)、迁移 [0001_initial.py](server/bitget_cfd/migrations/0001_initial.py)、[client.py](server/bitget_cfd/client.py)、[services.py](server/bitget_cfd/services.py)、[views.py](server/bitget_cfd/views.py)、[urls.py](server/bitget_cfd/urls.py)、[tests.py](server/bitget_cfd/tests.py)），挂载于 `/v1/bitget-cfd/*`。
  - 新增独立表 `bitget_cfd_binding`（AES-GCM 加密存储 `apiKey / secret / passphrase`、单笔风险额与合约规格）与 `bitget_cfd_action_log`（每次开仓/改单/推保本/平仓/撤单审计日志）。
  - 行情：免 Key 对接 Bitget `/api/v3/cfd/market/tickers` 与 `history-candlestick`（原生 `1m / 15m / 1h / 4h / 1d` + 服务端合成 `5m / 30m`），自动标注周末/结算休市状态；绑定 API 后调用 `/api/v3/cfd/account/instruments` 自动识别账户品种后缀（`XAUUSD` ECN / `XAUUSD.s` 零手续费 / `XAUUSD.pro` Pro）与合约乘数。
  - 交易：严格遵循 Bitget CFD `1/sec/UID` 写限频（内置按用户 1.12 秒节流锁）、纯 `Decimal` 风险金额算手数引擎，提供市价/限价开仓、改止盈止损、一键推保本、市价平仓、挂单撤单与历史查询；不包含币安的杠杆档位、Maker 追单、资金归集、带单与成交量等不适配项。
- **独立 Web Bitget 黄金工作区**：
  - 在 [App.tsx](frontend/trade-web/src/App.tsx) 顶栏新增「`币安合约 | Bitget 黄金`」一键切换胶囊；切至「Bitget 黄金」时完全卸载币安行情/WS/持仓轮询，按需加载独立分包 [BitgetGoldWorkspace.tsx](frontend/trade-web/src/BitgetGoldWorkspace.tsx)（`8.8 KB gz`）、[bitgetCfdApi.ts](frontend/trade-web/src/lib/bitgetCfdApi.ts) 与 [bitget-gold.css](frontend/trade-web/src/bitget-gold.css)，提供实时 Bid/Ask 点差条、轻量 K 线（支持点图取价、EMA 20/55/144、持仓/预设止盈止损线）、按风险额算手数下单、快捷 `1.5R/2R/3R` 止盈及持仓/挂单/审计面板。
- **验证**：后端 `makemigrations --check --dry-run` 与 31 项测试（`bitget_cfd` + `api_bindings.test_modes` + `market_stream.test_runtime_optimizations` + `trading.test_duplicate_open_guard`）全绿；Web `npm test`、`npm run build`、`staticAssets.test.mjs` 全绿；iOS 模拟器 Debug 构建通过。

## 2026-12-27 运行态深度性能优化（容器健康检查、事件唤醒、行情维护调度、MySQL/BBR/Nginx 与 Web 拆包）

- **轻量零 Django 容器健康检查**：扩展 [signal_health.py](server/signal_health.py) 支持 `worker`（`mobile:worker:heartbeat`）与 `trading-scheduler`（`ops:scheduler:heartbeat`），并在 [compose.integrated.yaml](compose.integrated.yaml) 中将 `market`、`worker`、`scheduler` 的 Docker healthcheck 由冷启动 Django 的 `manage.py integration_health` 替换为直连 Redis 心跳探针，消除每 30 秒 3 次完整 Django 冷启动的 CPU/内存尖刺（补充 [test_signal_health.py](server/test_signal_health.py) 断言）。
- **`mobile_worker` 事件驱动唤醒**：新增 [worker_wake.py](server/mobile/worker_wake.py)（基于 Redis `LPUSH` / `BLPOP` + `transaction.on_commit`），在 [account_events.py](server/mobile/account_events.py) 与 [commands.py](server/mobile/commands.py) 写入命令/收发箱后即时唤醒；[mobile_worker.py](server/mobile/management/commands/mobile_worker.py) 心跳写入节流至 5 秒，空闲时阻塞等待唤醒（2.5 秒兜底），消除原有 4 次/秒空轮询 MySQL。
- **`market_stream` 行情采集与历史维护去空转**：
  - [service.py](server/market_stream/service.py)：`repair_recent_minute_gaps()` 新增单条索引覆盖聚合快路径（`Count/Min/Max`），无缺口时不再每次拉取 1,440 行 `open_time` 到 Python；`GAP_SWEEP_INTERVAL_SECONDS` 由 `15s` 调整为 `30s`。
  - [collector.py](server/market_stream/collector.py)：`flush()` 与 `flush_tickers()` 改为前缘微批合并（`150ms` / `250ms`），`backfill()` 空闲等待由 `1s` 调整为 `5s`。
  - [repair.py](server/market_stream/repair.py)：修复 1,400 条 `maintenance` 任务（100 币种 × 14 周期）在健康态仍一律 `delay = 60s` 导致的永久逾期空转问题，改为 `_healthy_maintenance_delay()` 按下一根 K 线收盘时间动态退避（`1m` 保持 `60s`，长周期上限 `3600s`）；`_first_gap()` 对 `>= 200` 根大跨度区间增加聚合快路径，并将 `:deep` 已校验跨度缓存 TTL 延长至 6 小时。
- **MySQL 调优与过期 JWT 清理**：[compose.integrated.yaml](compose.integrated.yaml) 调整 MySQL 参数为 `--innodb-buffer-pool-size=384M` 与 `--performance-schema=OFF`（保留原有 2 年 `15m/1h/4h/1d` 留存策略不变）；[retention.py](server/market_stream/retention.py) 的 `purge_old_auth_artifacts()` 增加清理已过期 `OutstandingToken` 记录。
- **调度器空模式短路**：[scheduler.py](server/trading/scheduler.py) 为 `ordinary` / `lead` 双模式作业增加 15 秒缓存的 `_has_active_bindings()` 短路，无活跃绑定的模式跳过锁竞争与空表扫描。
- **Web 首屏拆包与 gzip 构建修正**：[App.tsx](frontend/trade-web/src/App.tsx) 对 `EquityPerpsPage`、`ContractAnalysisAssistant`、`PracticePage`、`SignalPage` 启用 `React.lazy` + `Suspense` 按需加载；[vite.config.ts](frontend/trade-web/vite.config.ts) 将预压缩 `.gz` 生成时机从 `generateBundle` 迁至 `closeBundle()` 以确保与最终落盘 chunk 字节完全一致。首屏传输体积由 `327.8 KB gz` 降至 `266.0 KB gz`（`-19%`）。
- **Nginx 现代化与测试覆盖**：更新 [nginx-domain.conf](deploy/integrated/nginx-domain.conf) 与 [nginx-site.conf](deploy/integrated/nginx-site.conf) 为 `listen 443 ssl; http2 on;`；新增 [test_runtime_optimizations.py](server/market_stream/test_runtime_optimizations.py) 覆盖聚合快路径、维护周期退避、Token 清理、调度短路与 Redis 唤醒。验证：`test_signal_health` 5/5、Django 289 项 + `market_stream` 134 项全绿；Web `npm test`、`npm run build`、`staticAssets.test.mjs`（本地及线上 12 个 chunk）全绿。

## 2026-12-26 iOS K 线持仓图补齐自动止盈策略止盈线

- 修复 [ChartOrderDrawingView.swift](frontend/ios-app/TradeTool/Features/Chart/ChartOrderDrawingView.swift)：`ChartPositionLine.lines(in:symbol:currentPrice:)` 原先仅在 `manual_take_profit_set == true` 时绘制手动止盈线，未渲染运行中的自动止盈策略层级（`strategy_status == 1` 且 `strategy_config` 含减仓档位），导致策略止盈（含移动止损至保本后）在 iOS 图表上无止盈线与右侧止盈价标。
- 对齐后端 `_calc_take_profit_trigger_price` 与 Web `KlineChart.tsx` 逻辑：使用 `initial_stop_price`（缺省回退 `stop_loss_price`）计算基准风险距离 `baseR = |open_price - initial_stop_price|`，按剩余未成交比例（`exchange_size / size`）逐档绘制 `.takeProfit` 止盈线及右侧 Metal 价格标签（`100%` 清仓显示「止盈」，分批减仓显示「减仓X%」，同步计算预计浮盈金额）；并让 `ChartPositionLinesOverlay.labelLayout` 在保留原有 `40pt / 80pt` 基准宽度前提下按较长文案自适应扩宽。
- 补充 [ChartEngineCoreTests.swift](frontend/ios-app/TradeToolTests/ChartEngineCoreTests.swift) 用例 `testStrategyTakeProfitLinesRemainVisibleAfterStopMovesToBreakeven`；本地 `xcodebuild test`（iOS 模拟器 `ChartPositionContextTests` 19/19 通过）、`test_chart_order_overlay.py`（1/1）与 `test_chart_order_axis_labels.py`（6/6）通过；已推送 GitHub `codex/integrated-ios`（未上传 TestFlight / 未实机验证）。

## 2026-12-26 Web 扩大交易抽屉底部高度调节热区

- 更新 [PositionsDock.tsx](frontend/trade-web/src/PositionsDock.tsx)、[PracticePositionsDock.tsx](frontend/trade-web/src/PracticePositionsDock.tsx) 与 [styles.css](frontend/trade-web/src/styles.css)：为抽屉内容新增 `.positions-dock-content` 承接 `overflow: hidden` 与 `container: trading-dock / inline-size`，释放 `.positions-dock` 的 `overflow: visible`（仅 `.dock-closing` 时裁切），使 `.positions-dock-resize-handle` 可居中跨越底部边框线，热区高度由原抽屉内侧 `8px` 扩展为居中跨线 `22px`（`bottom: -11px; height: 22px; z-index: 15`），并在悬停、聚焦及拖拽态通过 `::after` 高亮 `2px` 提示线；同时为 `.positions-dock-list` / `.positions-dock-cards` 增加 `10px` 底部留白避免遮挡末行按钮。
- 同步补充 [transactionDrawer.test.mjs](frontend/trade-web/tests/transactionDrawer.test.mjs) 契约断言；本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 与无头 Chrome `elementFromPoint` 逐像素命中及浮层层级验证通过。

## 2026-12-26 Web 修复一键清除划线工具确认弹窗被工具栏裁切

将 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) 中的 `.chart-clear-confirm` 确认弹窗从 `.chart-toolbar` 内部移至 `.kline-stage` 顶部，并将 [styles.css](frontend/trade-web/src/styles.css) 定位调整为 `top: 6px; left: 12px; z-index: 30`，既保留 `.chart-toolbar { overflow: hidden }` 的防挤换行效果，又保证点击一键清除按钮时确认框完整显示。

## 2026-12-26 开仓防重复、单活动订单不变量、Maker 超时自动撤单与端侧自动核对重构（已上线）

- **统一单币种敞口闸门**（[views.py](server/trading/views.py)）：重构 `check_duplicate_order(..., exclude_open_request_id=...)` 为市价 / Maker / 限价 / 追单共用入口，除原有本地持仓、交易所持仓与本地限价单外，新增拦截（1）同账户范围＋同币种未终态 `TradeOpenRequest`（支持只读核对交易所终态自动收敛，不误杀已撤单）与（2）交易所实时未成交开仓委托（自动排除 `reduceOnly` 与双向模式平仓单）。
- **单活跃本地 Order 所有者不变量**（[services.py](server/trading/services.py)）：`adopt_entry_execution` 在 `select_for_update` 事务内校验同 `(account_scope, symbol, side)` 是否已有活动 `Order`，若存在则合并仓位数量与加权均价并仅收紧止损价，不再新建第二个竞争 `Order`；`reconcile_open_orders_protection` 按 `(symbol, side)` 去重主单并告警，根治重复订单互删止损单死循环。
- **Maker 开仓有界生命周期**（[views.py](server/trading/views.py)）：`reconcile_open_requests` 对零成交在途 Maker 单新增冲突撤单（同币种已有活动持仓即撤）与超时自动撤单（默认 `MAKER_OPEN_AUTO_CANCEL_SECONDS=300` 秒），撤单后回查终态，撤单瞬间成交仍立即接管。
- **只读活动委托查询与客户端自动恢复**：[order_views.py](server/trading/order_views.py) 新增 `GET /v1/trade/order/list?active_symbol=<SYMBOL>`；[USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift) 与 [TradePanel.tsx](frontend/trade-web/src/TradePanel.tsx) / [tradeApi.ts](frontend/trade-web/src/lib/tradeApi.ts) 在网络异常 / `UNKNOWN` 或重进页面时不再盲目解锁允许重下，而是自动核对并恢复挂起的 Maker 委托弹窗。
- **验证**：新增 [test_duplicate_open_guard.py](server/trading/test_duplicate_open_guard.py)；后端 71 项 + 81 项定向测试全绿，Web `npm test` 与 `npm run build` 通过，iOS 模拟器 Debug 构建通过，`git diff --check` 通过（暂留本地，待确认后推送并部署至 `8.216.45.0（东京服务器）`）。

## 2026-12-26 iOS 横线 / 竖线划线工具及样式设置（对齐 Web）

- 新增 [ChartLineTool.swift](frontend/ios-app/TradeTool/Features/Chart/ChartLineTool.swift) 并注册至 `TradeTool.xcodeproj`：
  - 按币种持久化（上限 48 条），并持久化默认样式（颜色、粗细、线型），新建线条自动沿用上次设置。
  - 支持点击图表落点、点击选中（含 `28pt` 触控热区）、拖拽上下/左右平移、点击空白取消选中、与测量工具互斥选中。
  - 选中后弹出顶部浮动编辑条：支持 `1~6px` 粗细、`实线 / 虚线 / 点线` 线型、7 种 Web 同款预设颜色与删除。
  - 横线同步绘制右侧价格轴标签，并按 NTSC 亮度自动切换黑/白前景字色。
- [MarketChartView.swift](frontend/ios-app/TradeTool/Features/Chart/MarketChartView.swift)：激活下拉栏中的 `横线` / `竖线` 工具按钮，`清空` 同步清除所有划线与测量工具。
- **验证**：`xcodebuild` iOS Simulator Debug 构建通过；`git diff --check` 通过；直接推送 `origin/codex/integrated-ios`（未上传 TestFlight / 未实机验证）。

## 2026-12-26 iOS 测量工具栏改为 TradingView 风格矢量图标与实体按钮

- [MarketChartView.swift](frontend/ios-app/TradeTool/Features/Chart/MarketChartView.swift)：下拉横条改为以图标为主、文字为辅的 6 枚等宽实体卡片按钮（增强底色、描边与轻阴影），并绘制 TradingView 风格 `做多`、`做空`（红绿收益/亏损色块+入场中线+空心节点）、`横线`、`竖线` 与 `斐波那契` 矢量图标。
- **验证**：`xcodebuild` iOS Simulator Debug 构建通过；`git diff --check` 通过；直接推送 `origin/codex/integrated-ios`（未上传 TestFlight / 未实机验证）。

## 2026-12-26 iOS 测量工具栏改为标题栏下拉横条并支持点击空白取消选中

- [MarketChartView.swift](frontend/ios-app/TradeTool/Features/Chart/MarketChartView.swift)：点击顶部 `测量` 按钮后该按钮进入选中态（品牌色底+图标），从标题栏向下平滑弹出横条，直接覆压在 `指标栏 + 周期栏` 区域（不挤压 K 线高度）；横条内展示 `做多`、`做空`、`横线`（占位图标）、`竖线`（占位图标）、`斐波那契`（占位图标）与 `清空`；再次点击 `测量` 或点击下方任意区域自动收起。
- [ChartPositionTool.swift](frontend/ios-app/TradeTool/Features/Chart/ChartPositionTool.swift)：选中测量工具框后，点击图表其他空白区域自动取消选中（`selectedId = nil`）。
- **验证**：`xcodebuild` iOS Simulator Debug 构建通过；`git diff --check` 通过；直接推送 `origin/codex/integrated-ios`（未上传 TestFlight / 未实机验证）。

## 2026-12-26 iOS 开仓栏等高、开仓设置底部弹框、杠杆含当前项、测量工具与持仓平仓栏简化

- **持仓 K 线底部栏改为单行**：[USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift) 移除原 `设置止盈` 按钮，改为单行 `查看持仓`（92pt）+ 竖向勾选 `maker 平仓`（上勾下字）+ 右侧主平仓按钮（未勾选显示 `市价平仓`，勾选后切换为 `maker 平仓` 并调用 `/v1/position/close-maker`）。
- **开仓栏高度统一**：[USDTComponents.swift](frontend/ios-app/TradeTool/Features/USDT/USDTComponents.swift) 为 `WebOrderTypeSelector` 增加可选 `height` 参数（默认保持 `34pt`）；[USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift) 将 K 线底部 `开仓设置`、`市价 / 限价` 与右侧开仓按钮统一为 `44pt` 高度。
- **开仓设置底部弹出动画**：[MarketChartView.swift](frontend/ios-app/TradeTool/Features/Chart/MarketChartView.swift) 将 `USDTChartOrderSettingsView` 从 `navigationDestination` 改为 `.largeTradingSheet`（底部原生上滑弹出、下滑收起）；[USDTStrategyViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTStrategyViews.swift) 新增 `asSheet` 模式与标题关闭栏。
- **杠杆档位始终包含当前选择**：[USDTStrategyViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTStrategyViews.swift) `USDTLeverageBracketsView.options` 在取可开金额前三档后，若当前 `displayedLeverage`（如 `125×`）不在其中，则从完整档位补入（无档位记录时构造兜底项并显示 `--`），并标注「当前」徽标。
- **iOS 做多 / 做空测量工具（对齐 Web 逻辑并适配触控）**：
  - 拆解 Web [positionTools.ts](frontend/trade-web/src/lib/positionTools.ts) 与 [PositionToolOverlay.tsx](frontend/trade-web/src/PositionToolOverlay.tsx) 的数据坐标锚定、RR/盈亏/仓位计算、边线夹紧（`clampEntryToEdges`）与拖拽缩放模型。
  - [KlineChartSceneView.swift](frontend/ios-app/TradeTool/Features/ChartEngine/Host/KlineChartSceneView.swift) 为 `ChartPriceProjection` 补齐与 Metal 绘制一致的时间轴映射（`screenX(for:)` / `timeMs(atScreenX:)`）。
  - 新增 [ChartPositionTool.swift](frontend/ios-app/TradeTool/Features/Chart/ChartPositionTool.swift) 并注册至 `TradeTool.xcodeproj`：支持按币种持久化（上限 12 个）、点击图表快速落点（宽约 22% 可视根数、高约 1/3 主图跨度）、大触控区手柄独立拖拽止盈/止损/入场/左右时间边、整体拖动平移、实时计算 RR 与盈亏金额（复用当前账户止损金额）、详情栏与删除/清空。
  - [MarketChartView.swift](frontend/ios-app/TradeTool/Features/Chart/MarketChartView.swift) 顶部新增 `测量` 开关按钮，点击展开 `做多测量 / 做空测量 / 清空` 浮动胶囊。
- **验证**：`xcodebuild` iOS Simulator Debug 构建通过；`git diff --check` 通过；已直接推送 `origin/codex/integrated-ios`（未上传 TestFlight / 未实机验证）。

## 2026-12-26 iOS StochRSI 颜色、真实杠杆、持仓卡片与 K 线底部按钮优化（本地）

- **StochRSI 双线颜色设置**：在 [ChartIndicatorPlugin.swift](frontend/ios-app/TradeTool/Features/ChartEngine/Indicators/ChartIndicatorPlugin.swift) 新增 `StochasticRSIColorPreferences`（持久化 `integrated.chart.stochasticRSI.kColorHex` / `dColorHex`，默认 `#F0B90B` / `#8B68C4`）与 `.stochasticRSIK` / `.stochasticRSID` 色标；[TechnicalPanelIndicators.swift](frontend/ios-app/TradeTool/Features/ChartEngine/Indicators/TechnicalPanelIndicators.swift) 绑定图例与曲线颜色；[ChartIndicatorSettingsView.swift](frontend/ios-app/TradeTool/Features/Chart/ChartIndicatorSettingsView.swift) 增加 `K 线颜色` / `D 线颜色` 选择器与重置支持；[MarketChartViewModel.swift](frontend/ios-app/TradeTool/Features/Chart/MarketChartViewModel.swift) 增加 `forceRefresh` 确保仅改颜色也立即刷新图表。
- **顶部杠杆显示与预选真实倍数**：[USDTStore.swift](frontend/ios-app/TradeTool/Features/USDT/USDTStore.swift) `displayedLeverage(for:)` 优先使用 `selectedLeverages` → 当前持仓真实 `leverage` → `defaultLeverages`；[USDTStrategyViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTStrategyViews.swift) 进入杠杆页时按该真实倍数预选。
- **持仓卡片调整**：[USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift) 移除卡片主体冗余的 `杠杆：` 项，将 `保证金：` 移至 `市价止损：` 同行右侧；`手动止盈：` 更名为 `市价止盈：` 并保留手动设置入口，设置后底部 `自动止盈中` 按钮同步切换为 `已设手动止盈`（`autoRunning = strategy_status == "1" && !manual_take_profit_set`）。
- **K 线底部操作区调整**：[USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift) 持仓状态下将原 `立即平仓` 拆为 `市价平仓` 与 `Maker 平仓`（复用后端 `/v1/position/close-maker`）；未开仓状态下在 `市价 / 限价` 左侧新增圆角方形 `开仓设置` 按钮，并从 [MarketChartView.swift](frontend/ios-app/TradeTool/Features/Chart/MarketChartView.swift) 顶部栏移除原齿轮 `设置` 按钮。
- **验证**：`xcodebuild` iOS Simulator Debug 构建通过（未推送 GitHub、未上传 TestFlight、未实机验证）。

## 2026-12-25 Web StochRSI 与 MACD 卡片移至右侧开仓模块下方

更新 [App.tsx](frontend/trade-web/src/App.tsx)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[StochOverview.tsx](frontend/trade-web/src/StochOverview.tsx) 与 [stoch-overview.css](frontend/trade-web/src/stoch-overview.css)：主数字交易页在右侧 `.insight-panel` 的 `.trade-card`（开仓模块）下方新增 `.insight-overview-slot`，通过 `overviewTarget` + `createPortal` 将 StochRSI 与 MACD 两张独立卡片渲染到右侧面板内（宽度 100% 适配侧栏、说明浮层右对齐向上弹出、仍与副图开关实时联动）；无右侧开仓面板的页面（练习/美股永续）保持在副图上方 K 线区域。

## 2026-12-25 Web StochRSI 与 MACD 概览拆为 2 块置于副图上方并联动副图开关

更新 [StochOverview.tsx](frontend/trade-web/src/StochOverview.tsx)、[stoch-overview.css](frontend/trade-web/src/stoch-overview.css) 与 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)：将原顶部合并面板拆分为 **StochRSI** 与 **MACD** 两张独立卡片，横向排列在底部副图之上的 K 线区域（通过 `--position-tool-main-height` 定位，各带独立折叠按钮与向上弹出的说明浮层）；关闭对应副图开关（`settings.stoch.enabled` / `settings.macd.enabled`）时同步移除对应指标卡片，两者均关闭时不渲染容器。

## 2026-12-25 止损金额调整为 30～50 USDT 必定可选，超过 50 按权益 20% 封顶

- **后端**：更新 [services.py](server/accounts/services.py)，新增 `ALWAYS_ALLOWED_MAX_STOP_LOSS_AMOUNT = Decimal("50")` 并将 `MAX_STOP_LOSS_EQUITY_RATIO` 由 `0.10` 调整为 `0.20`；`build_stop_loss_state` 与 `validate_and_compute_stop_loss_mutation` 均使用 `effective_equity_max = max(Decimal("50"), equity_max)`，确保 `30～50 USDT` 始终可选，超过 `50 USDT` 时不超过合约总权益的 `20%`（并同步修正 `cap = min(single_raise_max, effective_equity_max)`）。
- **Web**：更新 [AccountDialogs.tsx](frontend/trade-web/src/AccountDialogs.tsx) 止损规则说明文案与后端对齐。
- **iOS**：更新 [USDTAccountViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTAccountViews.swift) 止损规则说明文案与后端对齐。

## 2026-12-25 Web 十字线右侧价格标签置顶显示

在 [kline-chart.css](frontend/trade-web/src/kline-chart.css) 将 `.kline-crosshair-tag` 的 `z-index` 由 `3` 提升至 `12`，确保十字光标对应的右侧价格标签始终位于当前价倒计时签、持仓/订单标签及「自动」按钮等图表浮层最顶层（仍低于弹窗/菜单等全局浮层）。

## 2026-12-25 持仓预估总手续费与含手续费保本改用真实开仓手续费 + 0.05% 预估平仓费（本地）

在 [views.py](server/positions/views.py) 新增 `_effective_estimated_total_fee`（`EXIT_FEE_RATE = TOTAL_FEE_RATE / 2 = 0.0005`）：当开仓手续费已确认（`entry_fee_status == "confirmed"` 且为 `USDT` 或 `0`）时，持仓接口下发的 `estimated_total_fee` 与 `POST /v1/position/break-even`（含手续费保本）均改按「**真实开仓手续费（如 Maker 0.02%）+ 预估平仓手续费（0.05%）**」计算（含部分减仓按剩余仓位实时价 + 已平部分开仓价估算）；未确认或非 USDT 币种时仍回退至原 `0.05% + 0.05%` 预估值，同时保留数据库原始预估字段不被覆盖。Web、iOS 保本弹窗与接口消费方自动生效。见[验证记录](development.md#预估总手续费改用真实开仓手续费-2026-12-25)。

## 2026-12-25 Web 工具栏防挤换行（提示文字空间不足时另起一行，再窄直接裁切）

在 [styles.css](frontend/trade-web/src/styles.css) 为 `.chart-workspace` 启用 `container-type: inline-size` 并将桌面端 `.chart-toolbar` 改为 `flex-wrap: nowrap; overflow: hidden;`；在 [chart-note.css](frontend/trade-web/src/chart-note.css) 将含 `.chart-note` 的工具栏改为 CSS Grid：宽屏（`> 1320px`）保持单行，空间不足（`<= 1320px`）时将 `.chart-note` 放到第 2 行占满全宽，`.toolbar-left` 与 `.toolbar-right` 始终保持在第 1 行且视窗再窄时直接裁切，不再把右侧指标工具栏挤到下方。

## 2026-12-25 调高止损金额冷却时间改为 24 小时（后端 + Web + iOS）

- 后端 [services.py](server/accounts/services.py) 将 `STOP_LOSS_RAISE_COOLDOWN` 由 `timedelta(days=7)` 调整为 `timedelta(hours=24)`，提示文案同步改为「24 小时内不可再次调高」。
- Web [AccountDialogs.tsx](frontend/trade-web/src/AccountDialogs.tsx) 与 iOS [USDTAccountViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTAccountViews.swift) 的规则说明及确认弹窗文案同步改为「24 小时冷却」。

## 2026-12-25 Web 端增加时间周期快捷选项与设置弹窗（对齐 iOS）

- 在 [analysisIndicators.ts](frontend/trade-web/src/lib/analysisIndicators.ts) 中将 `chartIntervals` 对齐到 `8.216.45.0（东京服务器）` `MarketCandle` 实际存在的全部 **14 个周期**（`1m`、`3m`、`5m`、`15m`、`30m`、`1h`、`2h`、`4h`、`8h`、`12h`、`16h`、`1d`、`3d`、`1w`），并补充中文标签 `chartIntervalLabels`（同步补齐 [priceZones.ts](frontend/trade-web/src/lib/priceZones.ts) 与 [candleMerge.test.ts](frontend/trade-web/tests/candleMerge.test.ts)）。
- 新增 [intervalPreferences.ts](frontend/trade-web/src/lib/intervalPreferences.ts)（复用与 iOS 一致的 `integrated.chart.favoriteIntervals`、`默认 3m,5m,15m,1h,4h,1d`、`最多 7 个 / 至少 1 个`、按时间升序排列）。
- 新增 [IntervalSettingsPanel.tsx](frontend/trade-web/src/IntervalSettingsPanel.tsx)，并在 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) / [kline-chart.css](frontend/trade-web/src/kline-chart.css) 的时间周期区域末尾新增与「指标」按钮一致的设置按钮，点击弹出「图表周期 / 备选周期 / 恢复默认周期」面板。见[验证记录](development.md#web-时间周期选项与设置弹窗2026-12-25)。

## 2026-12-25 止盈策略改为增量扫描 1m 最新成交价 K 线极值（本地，含迁移）

- `Order` 模型（[models.py](server/positions/models.py)）新增可空字段 `last_extreme_price_at` 与 `last_extreme_checked_open_time`（迁移 [0032_order_last_extreme_checked_open_time_and_more.py](server/positions/migrations/0032_order_last_extreme_checked_open_time_and_more.py)）。
- [binance.py](server/common/binance.py) 为 `get_candles` 增加可选 `start_time` / `end_time`（透传 `startTime` / `endTime`）。
- [services.py](server/trading/services.py) 新增 `_scan_order_extreme` 替换原 `_get_current_extreme(..., limit=1)` 的标记价格单根读取：
  - 改用**最新成交价 `1m` K 线**（`/fapi/v1/klines`）。
  - **增量游标**：从 `last_extreme_checked_open_time` 起往后拉取（重叠 1 根，正常仅 `1~2` 根），不再重复拉取旧历史；`last_extreme_price_at` 单独记录极值发生时间。
  - **收盘与未收盘一视同仁**：无论是否走完，只要 `high`（多）/ `low`（空）突破阈值即刻更新极值并触发移动止损；仅已收盘 K 线推进游标，并发下通过 `select_for_update()` 保持极值与游标单调。
  - **开仓当分钟防误触**：跳过开仓当分钟开仓前的影线（当分钟未收盘时仅用实时成交价跟踪，从下一根完整 `1m` 起纳入 `high/low`）。

见[验证记录](development.md#止盈策略增量扫描-1m-最新成交价极值2026-12-25)。

## 2026-12-25 权益 10% 低于 30 USDT 时允许设置保底 30 USDT 止损（本地）

更新 [services.py](server/accounts/services.py)：在 `build_stop_loss_state` 与 `validate_and_compute_stop_loss_mutation` 中使用 `effective_equity_max = max(MIN_STOP_LOSS_AMOUNT, equity_max)`，当合约总权益的 `10%` 低于 `30 USDT`（即权益 `< 300 USDT`）时，不再禁用提交（`can_update = True`，`maximum_amount = 30`），允许普通模式与带单模式在 Web / iOS 端直接确认设置为保底 `30 USDT`（大于 `30` 仍会被拒绝）。见[验证记录](development.md#止损金额低于-10-时允许保底-30-usdt-确认2026-12-25)。

## 2026-12-24 Web 与 iOS 当前价格线右侧标签增加周期收盘倒计时

- **Web**：在 [analysisIndicators.ts](frontend/trade-web/src/lib/analysisIndicators.ts) 新增 `formatCandleCountdown`（`<1h` 显示 `MM:SS`，`>=1h` 显示 `HH:MM:SS`）；在 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) 与 [kline-chart.css](frontend/trade-web/src/kline-chart.css) 中于实时模式下隐藏原生单行价格签（保留虚线价格线），改为双行 `.kline-live-tag`（上方价格、下方每秒刷新的收盘倒计时，随 K 线涨跌配色并低于十字线蓝底标签层级）；练习回放模式维持原单行价格签不显示倒计时。
- **iOS（本地）**：在 [ChartSceneBuilder.swift](frontend/ios-app/TradeTool/Features/ChartEngine/Scene/ChartSceneBuilder.swift) 中将 `latestPriceMarker` 增高至 `26pt`（`markerHalfHeight = 13 * scale`）双行绘制上方价格与下方收盘倒计时（直接基于 `latest.closeTime` 计算），并在 [KlineChartSceneView.swift](frontend/ios-app/TradeTool/Features/ChartEngine/Host/KlineChartSceneView.swift) 增加每秒刷新触发。见[验证记录](development.md#web-与-ios-当前价格线倒计时标签2026-12-24)。

## 2026-12-24 Web 练习模式切换周期保持时间对齐

在 [practiceSimulation.ts](frontend/trade-web/src/lib/practiceSimulation.ts) 新增 `alignReplayTimeForInterval(currentTimeSeconds, fromSeconds, toSeconds)`，并在 [PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx) 切换周期（同币种）时按当前回放收盘时刻 `closeEnd = currentTime + fromSeconds - 1` 计算目标周期桶：若已覆盖完整目标周期 K 线（`closeEnd >= bucketEnd`）则停在该根，否则回退 1 根目标周期 K 线（`bucketStart - toSeconds`），并按 `endTime = target + 200 * toSeconds` 拉取含足够前置预热与后续可回放空间的历史窗口；切换币种仍保持随机一段。见[验证记录](development.md#web-练习模式切换周期保持时间对齐2026-12-24)。

## 2026-12-24 1H 排列回调信号收紧为仅接触/接近 EMA144 并限制三线发散度（v3）

将 `ema-stoch10-macd` 规则版本由 `2` 升至 `3`（[align_momentum.py](server/signal_engine/align_momentum.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[SignalTooltip.tsx](frontend/trade-web/src/SignalTooltip.tsx)）：
- 移除 `EMA55` 接触条件，仅保留 K 线接触 `EMA144`（`low <= EMA144 <= high`）或极值距 `EMA144 <= 0.5%`。
- 新增三条均线发散度上限：`EMA_MAX_SPREAD_RATIO = 0.05`，即 `|EMA21 - EMA144| / EMA144 <= 5%`。
- Tooltip 展示「EMA 发散度」百分比与未触线时的「低点/高点接近 EMA144」距离。

见[验证记录](development.md#1h-排列回调信号收紧至-v32026-12-24)。

## 2026-12-24 1H 排列回调信号新增 EMA55/144 接触或接近 EMA144 条件（v2）

将 `ema-stoch10-macd` 规则版本由 `1` 升至 `2`，新增第 4 项准入条件（[align_momentum.py](server/signal_engine/align_momentum.py)、[signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)）：
- K 线与 `EMA55` 有接触（`low <= EMA55 <= high`），**或**
- K 线与 `EMA144` 有接触（`low <= EMA144 <= high`），**或**
- 极值距 `EMA144` 很近（做多 `|low - EMA144| / EMA144 <= 0.5%`，做空 `|high - EMA144| / EMA144 <= 0.5%`）。

[SignalTooltip.tsx](frontend/trade-web/src/SignalTooltip.tsx) 同步在未触及 `EMA55/144` 时显示「低点/高点接近 EMA144」及百分比距离。见[验证记录](development.md#1h-排列回调信号新增-ema55144-接触或接近-ema144-条件2026-12-24)。

## 2026-12-24 替换现有 4 条信号为 1H EMA 排列 + StochRSI + MACD 零轴侧交叉信号

移除原 4 条活跃信号（`ema-dual-cross`、`ema55-stoch-macd`、`ema-daily-dual-touch`、`st-flip-ema55`）的活跃注册、扫描与前端展示，保留历史常量与设置校验兼容性。新增唯一活跃规则 `ema-stoch10-macd`（`ALIGN_MOMENTUM_TYPE`，版本 `1`，名称「1H 排列回调」，颜色 `#A855F7`），仅在 `1h` 收盘 K 线上无冷却判定：
- 固定参数：`EMA(21, 55, 144)`、`StochRSI(14, 14, 3, 3)`、`MACD(12, 26, 9)`。
- 做多：`EMA21 > EMA55 > EMA144` 且 `StochRSI %K < 10` 且 `0 < DIF < DEA`（沿用项目既有「0 轴上方死叉状态」定义）。
- 做空：`EMA21 < EMA55 < EMA144` 且 `StochRSI %K > 90` 且 `DEA < DIF < 0`（镜像「0 轴下方金叉状态」定义）。

后端涉及 [constants.py](server/signal_engine/constants.py)、[align_momentum.py](server/signal_engine/align_momentum.py)、[patterns.py](server/signal_engine/patterns.py)、[monitor_targets.py](server/signal_engine/monitor_targets.py)、[signal_notifications.py](server/mobile/signal_notifications.py)、[validation.py](server/web/validation.py) 与 [signal_monitor.py](server/web/signal_monitor.py)（含旧配置 `st-flip-ema55` 校验容错修复）；Web 涉及 [signals.ts](frontend/trade-web/src/lib/signals.ts)、[chartSignals.ts](frontend/trade-web/src/lib/chartSignals.ts)、[signalConfig.ts](frontend/trade-web/src/lib/signalConfig.ts)、[SignalContractLabel.tsx](frontend/trade-web/src/SignalContractLabel.tsx)、[SignalTooltip.tsx](frontend/trade-web/src/SignalTooltip.tsx) 与 [SignalMarketRail.tsx](frontend/trade-web/src/SignalMarketRail.tsx)。见[验证记录](development.md#1h-ema-排列回调信号替换2026-12-24)。

## 2026-12-23 Web K 线完整区域显示（不再扣除左上指标与右上 StochRSI 占位）

更新 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)：移除 `autoRange` 中为右上 StochRSI 概览与通知预留的右侧水平推挤（恢复完整主图与标准 20% 右侧留白），同时移除 `signalScale` 中叠加左上指标说明区域高度 `studyBottom` 的顶部垂直扣减，使 K 线在完整图表区域内正常铺满展示。见[验证记录](development.md#web-k-线完整区域显示2026-12-23)。

## 2026-12-23 Web 信号提示音更换为经典三音短信提示音

移除原 `heaven.mp3` 与 `Heaven-LICENSE.txt`，新增本地合成的苹果经典风格三音短信提示音 [sms-tritone.m4a](frontend/trade-web/src/assets/sms-tritone.m4a)（C6-E6-G6 清脆钟琴三音，`13.77 kB`，AAC），同步更新 [useSignalChime.ts](frontend/trade-web/src/useSignalChime.ts)、[vite-env.d.ts](frontend/trade-web/src/vite-env.d.ts)、[staticAssets.test.mjs](frontend/trade-web/tests/staticAssets.test.mjs) 与 [chartAlerts.browser.cjs](frontend/trade-web/tests/chartAlerts.browser.cjs)。见[验证记录](development.md#web-信号提示音更换为经典三音短信提示音2026-12-23)。

## 2026-12-23 Web 自动模式下 K 线主图充分利用完整上方与右侧显示区域

在 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) 中移除 `autoRange` 对右上 StochRSI 概览卡片与信号通知宽度的水平扣减及 `signalScale` 中对左上指标区域高度 `studyBottom` 的顶部扣减，同时将主图 `rightPriceScale.scaleMargins` 由库默认的 `{ top: 0.2, bottom: 0.1 }` 调整为 `{ top: 0.06, bottom: 0.06 }`，使自动缩放模式下 K 线能够充分利用完整的上方与右侧显示区域，不再被顶部指标区和右侧 StochRSI 区压缩。见[验证记录](development.md#web-k-线自动模式完整区域显示2026-12-23)。

## 2026-12-23 Web K 线自动模式释放完整显示区域

在 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) 中移除自动模式下对左上指标区域高度（`studyBottom`）和右上 StochRSI 概览宽度的空间扣减，并将 `rightPriceScale.scaleMargins` 由默认的 `{ top: 0.2, bottom: 0.1 }` 收紧至 `{ top: 0.06, bottom: 0.06 }`，使自动缩放模式下 K 线能够充分利用顶部与完整画布区域。见[验证记录](development.md#web-k-线自动模式释放完整显示区域2026-12-23)。

## 2026-12-22 初始未减仓/未止盈持仓支持更换止盈策略（后端 + Web + iOS）

后端在 [views.py](server/positions/views.py) 新增 `_can_switch_strategy` 与 `_orders_with_executed_strategy_steps`，在持仓列表下发 `can_switch_strategy` 与 `strategy_id`，并扩展 `StrategyRebindView`（`POST /v1/strategy/rebind` / `strategy-rebind` 命令）：仅对处于初始未减仓、未触发任何止盈/移止损阶梯且无残留撤单的自动止盈持仓放行更换；在账户锁内先确认撤销旧策略止盈单（跳过止损单）、重核实时满仓后再新建快照并挂出新策略止盈单，全程保留现有止损位不变。Web（[PositionsDock.tsx](frontend/trade-web/src/PositionsDock.tsx)、[tradeApi.ts](frontend/trade-web/src/lib/tradeApi.ts)）与 iOS（[USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift)）均在点击「自动止盈中」弹出的策略弹窗中新增「更换止盈策略」按钮，点击后进入止盈策略选择界面完成切换。见[验证记录](development.md#初始持仓更换止盈策略2026-12-22)。

## 2026-12-22 iOS 持仓卡片与图表持仓栏支持设置止盈及策略切换手动止盈（本地）

更新 [USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift)：放开已绑定自动止盈策略持仓的「切换手动止盈 / 设置止盈」入口，同时在 K 线图表持仓操作栏新增「设置止盈」按钮；复用后端既有 `take-profit` 持久命令（`POST /v1/position/take-profit`）与取消手动止盈接口，弹窗明确提示切换手动止盈时将取消原自动止盈策略并保留现有止损位不变。见[验证记录](development.md#ios-持仓设置止盈与策略切换手动止盈2026-12-22-本地)。

## 2026-12-21 Web 十字线右侧价格标签改为蓝底白字并加大百分比字号

在 [kline-chart.css](frontend/trade-web/src/kline-chart.css) 与 [practice.css](frontend/trade-web/src/practice.css) 中将 `.kline-crosshair-tag` 调整为蓝色底（`#2563eb`）、纯白文字（含涨跌百分比 `.up` / `.down`）并添加 `min-width: max-content` 防止窄价格裁切；价格数字保持 `12px` 不变，百分比数字由 `11px` 加大 1 号至 `12px`。见[验证记录](development.md#web-十字线右侧价格标签样式调整2026-12-21)。

## 2026-12-21 iOS 登录界面接入确认码找回密码功能（本地）

更新 [LoginView.swift](frontend/ios-app/TradeTool/Features/Auth/LoginView.swift)：复用原生 `AuthForm`、`BinanceTheme`、`binanceInput` 与 `BinancePrimaryButtonStyle` 样式，将点击登录页「忘记密码？」弹出的找回密码界面升级为「账户名 + 8 位字母数字确认码 + 新密码 + 确认新密码」，直接对接后端 `POST /v1/auth/password-reset/code`，重置成功后展示完成提示并返回登录。见[验证记录](development.md#ios-登录界面接入确认码找回密码2026-12-21-本地)。

## 2026-12-21 登录界面新增管理员签发确认码找回密码功能

后端在 [models.py](server/users/models.py) 新增 `PasswordResetCode` 模型与迁移 [0011_passwordresetcode.py](server/users/migrations/0011_passwordresetcode.py)（8 位去易混字母数字确认码、1 小时有效期、单次生效后立即作废，支持限定指定账号或通用一次性签发），新增签发命令 [issue_password_reset_code.py](server/users/management/commands/issue_password_reset_code.py)、管理员签发接口 `POST /v1/auth/password-reset/issue` 及找回密码接口 `POST /v1/auth/password-reset/code` / `POST /api/web/auth/password-reset/code`（事务锁行防重放、防暴力限频、重设成功后使旧 Refresh Token 失效并清除登录失败锁）；Web 端在 [AccountDialog.tsx](frontend/trade-web/src/AccountDialog.tsx)、[account.ts](frontend/trade-web/src/lib/account.ts) 与 [account.css](frontend/trade-web/src/account.css) 的登录窗口新增「找回密码」视图（账户名、8 位确认码、两次相同新密码），重置成功后自动返回登录页提示。见[验证记录](development.md#登录界面找回密码功能2026-12-21)。

## 2026-12-21 Web 练习模式恢复做多/做空测量工具原色

在 [practice.css](frontend/trade-web/src/practice.css) 中为 `.practice-shell .position-tool-layer` 恢复 `--green: var(--practice-semantic-up)`（`#00a88f`），使 K 线上的做多/做空盈亏比测量工具（盈利区域、目标线、目标标签与盈亏比胶囊）保持原有绿/红配色，不随练习模式橙红主题变色。见[验证记录](development.md#web-练习模式恢复做多做空测量工具原色2026-12-21)。

## 2026-12-21 Web 练习模式 K 线区域中上方新增「模拟交易」大字背景水印

在 [PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx) 的 `.chart-workspace` 内新增 `.practice-chart-watermark`（「模拟交易」）并在 [practice.css](frontend/trade-web/src/practice.css) 中以浅橙红半透明超大号字体（深色 `rgba(249, 99, 50, 0.16)`、浅色 `rgba(232, 83, 36, 0.13)`，`pointer-events: none`，`z-index: 2`）置于 K 线主图正中上方，不拦截鼠标交互、不遮挡图例与菜单。见[验证记录](development.md#web-练习模式-k-线背景水印2026-12-21)。

## 2026-12-21 修复 Web K 线左滚补载串币污染缓存问题

修复 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) 中 `loadOlder` 的 `useCallback` 闭包捕获过期 `cacheSymbol` 的问题（切币后左滚加载历史时将当前币种 K 线误写入旧币种缓存，再被增量刷新拼接导致价格垂直跳变）：改为在 `loadOlder` 内基于实时 `symbolRef.current` 与 `chartKey` 计算目标缓存键。同时在 [klineStore.ts](frontend/trade-web/src/lib/klineStore.ts) 中将 IndexedDB `orbital-kline-cache-v1` 升级至 schema v2（升级时自动清空旧版可能受污染条目），并在 `mergeIncrementalCandles` 与 `putMemoryKlines` 增加相邻价格比例连续性校验（>5 倍断层拒绝合并并回退全量重拉）。见[验证记录](development.md#修复-web-k-线左滚补载串币污染缓存2026-12-21)。

## 2026-12-21 Web 练习模式切换为独立橙红色主题

在 [PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx) 根节点添加 `practice-shell` 作用域并在 [practice.css](frontend/trade-web/src/practice.css) 中为深浅双主题配置独立橙红色主题变量（覆盖品牌强调色、主操作按钮、播放条/倍速/持仓抽屉开关、市场选中态、徽章与暖调底色/边框），以直观区分模拟练习与正式交易版；同时保留 K 线主图、副图渲染以及行情涨跌、正盈利与多头方向的金融绿语义色不变。改动集中在练习模式单作用域，便于按需回退。见[验证记录](development.md#web-练习模式橙红色主题2026-12-21)。

## 2026-12-21 后端将 15m / 1h / 4h / 1d K 线历史保留窗口统一扩展至 2 年（本地）

在 [service.py](server/market_stream/service.py#L20-L24) 中将共享信号与看盘模式（`SHARED_SIGNAL_ENGINE=True`）下的 `15m`、`1h`、`4h` K 线保留天数由 `365` 天调整为 `730` 天（`1d` 已为 `730` 天，其余周期与独立信号模块均保持原配置不变），无需数据库迁移；复用 [repair.py](server/market_stream/repair.py#L20-L61) 既有的 `LONG_HISTORY_INTERVALS`、`deep_budget` 限速与带天数后缀的 `task_key`，上线后自动重开并静默补齐第 2 年历史。同步更新单测 [test_weekly_universe.py](server/market_stream/test_weekly_universe.py) 与 [test_deep_history_budget.py](server/market_stream/test_deep_history_budget.py)。见[验证记录](development.md#后端-15m1h4h1d-k-线保留扩展至-2-年2026-12-21-本地)。

## 2026-12-21 iOS 移动止损重算真实盈亏与标记线左侧卡片防重叠布局（本地）

在 [ChartOrderDrawingView.swift](frontend/ios-app/TradeTool/Features/Chart/ChartOrderDrawingView.swift) 与 [USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift) 中新增 `ChartPositionLine.activeStopPrice(in:)` 与 `ChartPositionLine.projectedStopLossPnL(in:currentPrice:)`：按当前生效止损价（优先 `market_stop_price`）、开仓价与剩余仓位（优先 `exchange_size` / `size`）实时重算止损触发时的真实盈亏金额，移动止损至保本显示 `0 U`、移入盈利区间显示 `+XX.X U` 并切换绿色，仅在价格或仓位缺失时回退历史 `stop_loss_amount`，同步更新 K 线止损标签、图表持仓止损金额与持仓卡片止损徽标。同时在 `ChartPositionLinesOverlay` 中落地统一防重叠布局规则（`开仓 > 止损 > 止盈 > 浮盈亏` 优先级；同行碰撞优先沿真实价格线横向右移错开；窄屏横向空间不足时按最小位移上下纵向让位，始终保留在主图内且虚线锚定真实价格），并补充对应单测 [ChartEngineCoreTests.swift](frontend/ios-app/TradeToolTests/ChartEngineCoreTests.swift)。见[验证记录](development.md#ios-移动止损重算与标记线卡片防重叠2026-12-21-本地)。

## 2026-12-21 Web StochRSI 右侧刻度改为原生格式 10.00 / 90.00

在 [indicatorPanes.ts](frontend/trade-web/src/lib/indicatorPanes.ts) 中为 StochRSI `%K` / `%D` 序列配置自定义 `priceFormat`（保留 2 位小数数值格式化，并通过 `tickmarksFormatter` 隐藏默认自动生成的 `0.00 / 40.00 / 80.00 / 120.00` 刻度文字），同时取消原先彩色底块标签，改为按图表原生右侧价格轴字体、颜色、左对齐与两位小数格式直接绘制 `90.00` 与 `10.00`。见[验证记录](development.md#web-stochrsi-右侧刻度改为原生格式-1000--90002026-12-21)。

## 2026-12-21 Web StochRSI 右侧标签统一为主图样式并调整紫色区间为 10–90

在 [indicatorPanes.ts](frontend/trade-web/src/lib/indicatorPanes.ts) 中为 StochRSI `%K` 序列启用 Lightweight Charts 原生 `lastValueVisible: true` 并移除自定义紫框轴标签，使右侧当前值标签与主图 K 线价格线右侧标签样式完全一致；将紫色背景带与虚线上下边界调整为 `10–90`（`STOCH_BAND_LEVELS = [90, 10]`），取消紫色区域内的数字绘制，改为在右侧价格轴上分别以玫瑰红（`90`）与紫色（`10`）显示。见[验证记录](development.md#web-stochrsi-右侧标签与-1090-区间2026-12-21)。

## 2026-12-21 Web K 线本地缓存新增新鲜度门控与同步状态提示

在 [klineStore.ts](frontend/trade-web/src/lib/klineStore.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) 与 [kline-chart.css](frontend/trade-web/src/kline-chart.css) 中增加 `isCacheFreshForInstantPaint` 新鲜度判断：缓存落后超过 2 根周期或距上次收盘超 30 分钟时，不提前渲染旧图、照常显示加载动画等待网络同步；短间隔命中缓存先出图后，若增量请求超过 300ms 未完成则在标题旁展示「同步最新中…」，重试耗尽后展示可点击的「同步失败（非最新）· 重试」，避免用户将旧缓存误判为最新行情。见[验证记录](development.md#web-k-线本地持久化与增量同步2026-12-20)。

## 2026-12-20 Web K 线接入 IndexedDB 本地持久化与增量同步

新增 [klineStore.ts](frontend/trade-web/src/lib/klineStore.ts) 并接入 [MarketData.ts](frontend/trade-web/src/MarketData.ts)、[klineCache.ts](frontend/trade-web/src/lib/klineCache.ts) 与 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)：已收盘历史 K 线持久化至浏览器 IndexedDB，切币及刷新时优先本地出图、网络仅拉取缺失增量（断档或校验异常自动回退全量），同周期并发读取合并为单次请求，已缓存的前置预热零网络命中。见[验证记录](development.md#web-k-线本地持久化与增量同步2026-12-20)。

## 2026-12-20 Web 添加自选弹窗已选按钮悬停切换取消自选

在 [MarketWatchlistDialog.tsx](frontend/trade-web/src/MarketWatchlistDialog.tsx) 与 [market-watchlist.css](frontend/trade-web/src/market-watchlist.css) 中将搜索币种列表内已加入自选合约右侧按钮的常驻文案更新为「已加自选」，鼠标悬停且可用时切换显示「取消自选」（固定按钮最小宽度 `90px` 保持布局稳定，数字合约与美股永续弹窗共用）。见[验证记录](development.md#web-添加自选弹窗已选按钮悬停切换2026-12-20)。

## 2026-12-20 Web 练习模式支持直接呼出时间选择并固定播放按钮宽度

在 [PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx) 与 [practice.css](frontend/trade-web/src/practice.css) 中将播放条内的时间控制改为直显 `datetime-local` 输入并在点击时调用原生 `showPicker()` 直接弹出日期小时分钟选择器，同时将「跳转到此时间」按钮直接放在播放条上；为 `.practice-play-btn` 设置固定最小宽度 `92px` 并居中对齐，避免「自动播放」切换为「暂停」后按钮和整个播放条收缩位移。见[验证记录](development.md#web-练习模式点击日期跳转时间点2026-12-20)。

## 2026-12-20 Web 练习模式支持点击播放条日期跳转指定时间

在 [PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx) 与 [practiceSimulation.ts](frontend/trade-web/src/lib/practiceSimulation.ts) 中将播放控制条的日期显示区域改为可点击按钮，点击后弹出精确到「年-月-日 小时:分钟」的本地时间选择浮层（`datetime-local`、`step=60`）；目标时间落在当前已加载片段内时直接跳转，早于本地窗口时自动通过 `/api/market/klines` 的 `beforeOpenTime` 分页向前补载（最多 4 页并保证足够前置 K 线），定位到目标或最接近的开盘 K 线并暂停播放。见[验证记录](development.md#web-练习模式点击日期跳转时间点2026-12-20)。

## 2026-12-20 Web 练习模式播放条定位至主 K 线区域右下角

在 [practice.css](frontend/trade-web/src/practice.css#L106-L110) 中将 `.practice-playback-bar` 的纵坐标由固定距底 `36px` 调整为 `max(36px, calc(100% - var(--position-tool-main-height, 100%) + 10px))`，使其随主 K 线区域高度锚定在主图显示区右下角，不再压在下方指标副图（MACD / StochRSI / KDJ）区域。见[验证记录](development.md#web-练习模式播放条定位2026-12-20)。

## 2026-12-20 后端恢复维护市值前 100 合约 K 线

将 [collection.py](server/market_stream/collection.py#L13-L16) 的 `uses_watchlist_collection()` 调整为返回 `False`，使共享采集器、后台历史补线、预热及 `/api/market/klines` 重新全量维护市值前 100 活跃 USDT 永续合约，解决打开未加自选的新币种（如 `DASHUSDT`）因不触发补线而长期返回空 K 线的问题；同时将 [signal_monitor.py](server/web/signal_monitor.py#L31-L32) 的排名分组自选限定与采集开关解耦，保持既有信号筛选范围不变。见[验证记录](development.md#前-100-合约-k-线全量维护2026-12-20)。

## 2026-12-19 Web 练习（模拟合约交易）独立页面

主导航移除「记事」入口，改为「练习」并在新浏览器标签页（`?practice=1`）打开独立「模拟合约交易」界面，防止与实盘界面混淆。练习页包含完整左侧币种列表、中间全功能 K 线图表及置于 K 线区域右下角的回放控制条（随机抽取当前周期历史片段，支持 0.3s／0.5s／1s 自动播放、暂停、单根推进与重抽片段）、右侧仅市价的「模拟开多／模拟开空」面板（开仓后下方提供「查看模拟开仓」：设止盈规则则展示平仓后结果，不设止盈则显示「未平仓」），以及顶部交易统计栏与顶部模拟仓位／订单／历史抽屉。见[验证记录](development.md#web-练习模拟合约交易2026-12-19)。

## 2026-12-18 iOS 内部信号列表适配四项现行规则（本地）

[USDTRecordsViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTRecordsViews.swift) 内部信号列表、类型筛选、周期联动、规则弹窗及 K 线跳转三角标记色由已停用的旧规则更新为后端现行的四项规则：`ema-dual-cross`、`ema55-stoch-macd`、`ema-daily-dual-touch` 与 `st-flip-ema55`，并使用含规则类型的去重标识。见[验证记录](development.md#ios-内部信号列表适配四项现行规则2026-12-18-本地)。

## 2026-12-18 Web K 线提高首屏拉取量与提前预加载

将 `KlineChart` 首屏历史拉取与 `klineCache` 预取由 300 根提高至 600 根（美股 `MarketData` 复用既有 1020 根快照切取后 600 根，不增加请求），并将向左滚动触发历史补载的阈值由距左边缘 24 根提前至 200 根、单次补载提升至 500 根，避免在正常视口与常见左拖范围内看到 EMA144 前 143 根未起算区域。见[验证记录](development.md#web-k-线首屏拉取与提前预加载2026-12-18)。

## 2026-12-18 Web 添加自选弹窗支持点击任意币种进入 K 线

「添加自选」弹窗（数字合约与美股永续共用 `MarketWatchlistDialog`）中，除已自选币种外，未加入自选的币种同样可点击直接切换并进入对应 K 线界面，同时保留右侧「加自选／已自选」切换按钮。见[验证记录](development.md#web-添加自选弹窗点击任意币种进入-k-线2026-12-18)。

## 2026-12-17 Web 币种分组管理三列布局

[币种分组管理](signals-and-notifications.md#信号监控币种搜索2026-12-13)弹窗改为三列布局：第一列为分组列表，第二列为当前分组已添加的币种（支持单条移出及空状态提示），第三列直接展示搜索框与合约列表，移除原顶部的已选择币种标签区。见[验证记录](development.md#web-币种分组管理三列布局2026-12-17)。

## 2026-12-15 紫色三角的三线排列

[EMA55/144 触线](signals-and-notifications.md#ema55144-触线2026-12-14)在说明中列出三线排列，悬浮时显示实际命中的多头或空头排列。同一根 K 线仍只提示一次。见[历史样本验证](development.md#紫色三角的三线排列2026-12-15)。

## 2026-12-15 Web 静态资源压缩

行情页按浏览器能力提供预压缩脚本和样式，带内容哈希的文件可长期缓存。站点图标由 915 KB 缩至 33 KB。交易计划页也开启文本压缩。见[验证方法](development.md#web-静态资源压缩2026-12-15)。

## 2026-12-15 Web 当前持仓入场标记

[K 线主图](market-data.md#web-当前持仓入场标记2026-12-15)按 iOS 规则在开仓 K 线上标注多仓绿底 B、空仓红底 S，平仓后移除。见[验证方法](development.md#web-当前持仓入场标记2026-12-15)。

## 2026-12-15 Web 信号列表整行高亮

[实时配置](signals-and-notifications.md#行情主图标记2026-12-14)移除左侧 K 线按钮，整行可选。[行情信号栏](market-data.md#web-主图信号2026-12-14)保留简化的双蜡烛图标。两处列表均改为整行悬停高亮。见[浏览器验证](development.md#web-信号列表整行高亮2026-12-15)。

## 2026-12-15 Web 币种分组管理

[币种分组管理](signals-and-notifications.md#信号监控币种搜索2026-12-13)将「确定」固定在独立底栏右侧，币种列表滚动时不再遮挡按钮。已选标签与搜索框之间留出 12 像素。见[浏览器验证](development.md#web-币种分组管理2026-12-15)。

## 2026-12-15 Web 支撑压力显示收窄

[支撑和压力区间](market-data.md#web-主图支撑和压力区间2026-12-15)改用本周期虚线和上一级实线标出中心价。浅色带总高最多 3 像素，深色带最多 5 像素。确认和失效继续使用完整区间。详见[浏览器验证](development.md#web-主图支撑和压力区间2026-12-15)。

## 2026-12-15 Web 主图划线优先级

工具栏选中[划线工具](market-data.md#web-k-线鼠标与划线2026-12-04)后，可以直接在旧图形上绘制新图形。画完只选中新图形，删除时保留下方原图。详见[浏览器验证](development.md#web-主图划线优先级2026-12-15)。

## 2026-12-14 Web 信号悬停卡片和列表联动

[主图](market-data.md#web-主图信号2026-12-14)左下角横排自定义信号条，报价下方保留 StochRSI 在上、MACD 在下的单面板。悬停三角可看该根 K 线的触发条件。[最近/观察列表](signals-and-notifications.md#最近观察列表2026-12-14)汇总最近 3 天的监控及已查看图表信号。单条记录仍可用「＋」和「×」操作，规则左侧的方形 K 线图标可直接切换整类信号的添加状态。填充表示已添加，空心表示已移除。切换时有短暂文字提示。Web 移除外部信号入口和轮询。主图仅绘制当前币种和周期的信号。

## 2026-12-14 Web 行情主图自动标记信号

[主图信号](market-data.md#web-主图信号2026-12-14)直接绘制蓝色与紫色多空三角。每条信号保留眼睛和叉号。移除后从信号列表重新添加，图上不保留恢复按钮。

## 2026-12-14 Web 主图指标面板与 iOS 已登录账号

Web 左上角的 [StochRSI 与 MACD](market-data.md#web-主图多周期-stochrsi2026-12-14) 在鼠标经过时保持清晰。点右上角箭头收起后，整行 `Stochrsi & MACD` 都可用于展开。

iOS「我的」列表底部新增[已登录账号](INTEGRATION.md#ios-多账号登录2026-12-14)。支持新增、快速切换、确认移除单个登录状态。

## 2026-12-14 Web 紫色信号扩展到 EMA55 或 EMA144

[紫色三角](signals-and-notifications.md#ema55144-触线2026-12-14)按触线时的 MACD 状态判断。交叉之后才触线也能识别，多空条件相反。列表标明接触的均线，同一根 K 线只提示一次。原蓝色信号不变。

## 2026-12-14 Web 账户页底部增加多账号管理

「止损金额」下方增加已登录账号列表，与右上角个人菜单共用[新增、切换和移除登录](INTEGRATION.md#web-多账号登录2026-12-14)功能。

## 2026-12-14 Web 新增 EMA55 触线共振

[紫色三角信号](signals-and-notifications.md#ema55-触线共振2026-12-14)允许影线恰好碰到 EMA55，同根检查 EMA21 与 EMA144 的相对位置、StochRSI %K 和 MACD 的水下金叉或水上死叉。原有蓝色双线穿越条件不变。两条规则可分别配置、查看实时和历史结果。

## 2026-12-14 Web 账户页 API 绑定卡片

[API 绑定卡片](INTEGRATION.md#web-账户页-api-绑定2026-12-14)右上角增加可复制的币安 IP 白名单提示。分开显示登录账号、交易类型、API 别名和脱敏 Key，按需展开绑定表单。详见[浏览器回归范围](development.md#web-账户页-api-绑定2026-12-14)。

## 2026-12-14 Web 本地多账号和切换币种修复

个人菜单增加本地登录账号列表、新增、切换与单独移除。各标签页保持自己的账号选择，刷新凭证按账号分开。行情页修复设置同步时自动跳回其他币种的问题。详见[登录与隔离](INTEGRATION.md#web-多账号登录2026-12-14)和[回归范围](development.md#web-账号切换和交易对保持2026-12-14)。

## 2026-12-14 Web 信号改为 EMA 双线穿越

移除交割截图回看和识别接口。实时列表、通知、单币验证和全市场历史统一使用 [EMA 双线穿越](signals-and-notifications.md#ema-双线穿越2026-12-14)。方向由 EMA21 与 EMA144 决定，已收盘的 K 线实体同时穿过 EMA55 和 EMA144 才触发。

## 2026-12-14 Web 持仓 Maker 平仓

持仓列表在市价平仓按钮右侧新增[Maker 平仓](trading-safety.md#web-持仓-maker-平仓2026-12-14)，按盘口挂只做 Maker 的限价止盈单。原「立即平仓」可撤销该单并按实时剩余仓位市价平仓。支持刷新恢复挂单提示和重复提交保护。

## 2026-12-14 Web 主图多周期 MACD

[主图 MACD](market-data.md#web-主图多周期-macd2026-12-14)与 StochRSI 五个周期对齐，显示柱值、水上或水下金叉与死叉，以及找多、找空和观察的优先级。说明浮层提供 DIF、DEA 和柱值明细。

## 2026-12-14 Web 主图个人文字

[主图工具栏](market-data.md#web-主图个人文字2026-12-14)新增账号私有的单行文字，可设置字体颜色和粗细。输入框利用剩余宽度并优先收缩，点击保存或按回车同步到个人设置。

## 2026-12-14 Web 主图报价

[行情主图](market-data.md#web-主图多周期-stochrsi2026-12-14)在交易对名称后单行显示币价和 24 小时涨跌幅。左上角 StochRSI 表格保留一位小数，判断规则不变。

## 2026-12-14 Web 主图与回看筛选

[主图左上角](market-data.md#web-主图多周期-stochrsi2026-12-14)新增五周期 StochRSI 数值和共振、分歧、交叉提示，修复历史拖动时 Supertrend 线错误延伸。桌面数据回看改为手动提交 AI，重复粘贴替换预览，按账号在本机保存上次成功识别的列表。列表按盈亏绝对值排序，可全选或批量选中前 50%、30%、10%，仅将确认勾选的记录绘到图上。移除回看专用手机布局。

## 2026-12-14 Web 数据回看

[行情主图](market-data.md#web-交割截图数据回看2026-12-14)支持粘贴交割截图，经千问 Flash 识别、核对列表并确认后，按时间和成交均价显示开平仓点及连线。任务条支持切换合约、逐笔定位和关闭清除。已发布到 8.216.45.0（东京服务器），[线上验收](operations.md#web-交割截图数据回看2026-12-14)覆盖样例四笔与全部八个历史端点。未执行真实交易或资金操作。

## 2026-12-10：Web K 线 StochRSI 与 MACD 副图悬停说明卡片

`frontend/trade-web` 为 K 线 StochRSI 与 MACD 副图右上角隐藏（眼睛）按钮左侧各新增一个信息按钮（`.pane-info-indicator`）：鼠标悬停（非点击）即通过门户弹出格式化浮卡 `.pane-info-popover`，动态展示当前参数下的「指标计算」分步公式（与 `chartIndicators.ts` 完全同源，包括 StochRSI 的 Wilder RSI + 随机化 + K/D 平滑与 MACD 的 DIF/DEA/`2×(DIF−DEA)` 柱公式）、「指标说明」及「使用方式」；移入浮卡期间保持显示不闪烁，且按钮与浮卡均绕过画线／测量工具拦截。`klineChart.test.mjs` 新增契约断言，`npm test` 与 `npm run build` 通过。纯前端展示增强，不涉及后端或交易链路。

## 2026-12-10：信号页移除日本探测机说明并新增自定义币种分组与默认分组

`frontend/trade-web` 与 `server/web` 完成信号扫描标的分组扩展：① 删除信号左栏底部的“信号由日本行情探测机独立计算，回发展示”提示。② 新增账号级 `signalSymbolGroups` 偏好设置（`server/web/validation.py` 校验最多 20 个分组、每组最多 200 个 USDT 永续合约，内置固定名称的 `default` 默认分组，自定义分组采用 `custom:*` 标识；删除自定义分组时同步清理 `signalConfigs` 失效引用）。③ 扫描标的默认显示**默认分组**（`getSignalDetectionConfig` 与后端 `merge_settings` 对未配置规则默认选中 `["default"]`，显式取消勾选后保存为空数组 `[]` 保持不勾选）；旧 `targetGroup` 遗留数据兼容性保留。④ `SignalConfiguration` 扫描标的区新增「币种分组」管理弹窗 `SignalSymbolGroupsDialog`（支持创建／重命名／删除自定义分组，以及在默认分组与自定义分组中搜索添加或移出币种），「设置扫描标的」弹窗同步列出「默认分组」、全部自定义分组与既有行情榜单（自选、市值前 20、涨幅榜、跌幅榜），并支持取消勾选默认分组；信号侧栏与浏览器新信号通知范围同步消费分组配置。无数据库迁移；`server/web` 32 项隔离测试、Web 全部单元测试与生产构建通过。

## 2026-12-10：止损金额动态上限（30 USDT～合约总权益 10%）、单次 2 倍上限与 7 天调高冷却

后端、Web、iOS 与鸿蒙全端同步上线新止损设定规则：① 范围调整为最低 **30 USDT**、最高不超过设定／调整时该模式**合约总权益的 10%**（向下取至两位小数；普通模式仅取普通合约总权益，带单模式仅取带单组合合约总权益，不纳入现货与资金钱包）；未绑定 API、无法读取合约总权益或合约总权益低于 **300 USDT**（10% 低于 30 USDT）时禁止设置并给出原因。② `users` 与 `accounts.LeadTradingSettings` 新增 `stop_loss_initialized` 与 `stop_loss_raise_cooldown_until` 字段（迁移 `users.0010_user_stop_loss_initialized_and_more`、`accounts.0004_leadtradingsettings_stop_loss_initialized_and_more`）：首次设置或带单从 0 配置不受 2 倍限制且不触发冷却；后续每次调高不得超过当前金额的 **2 倍**，确认后**立即生效**并触发 **7 天调高冷却**（冷却期内禁止再次调高）；任意时候调低立即生效且**不解除**正在进行中的冷却；设定完成后金额固定，不随后续账户余额变化。③ `GET /v1/account/stop-loss` 返回 `can_update`、`status_message`、`futures_balance`、`equity_max_amount`、`single_raise_max_amount`、`cooldown_active`、`cooldown_until`、`cooldown_seconds` 等字段，兼容保留旧 `pending_*` 字段；`StopLossUpdateSerializer` 下限改为 30 USDT 并移除写死的 300 USDT 上限。④ Web `StopLossDialog`、iOS `USDTStopLossView`（含 `TradeToolApp` 未绑定调试桩）与鸿蒙 `AccountFormPage` 同步更新动态范围展示、7 天冷却提示与提交校验。

## 2026-12-10：Web 开仓信息校验周期筛选、斐波那契扩展、评分机制与 StochRSI 20/80 固定标签

`frontend/trade-web` 完成四项优化：① `entryIndicatorGuard.ts` 的斐波那契校验选项新增 `小于 0.5` 与 `大于 0.786`（共 5 项：`小于 0.5`、`0.5`、`0.618`、`0.786`、`大于 0.786`），并新增百分制综合评分与建议引擎 `evaluateEntryChecklist`（StochRSI 20 分、MACD 20 分、关键位置 25 分含多重共振加分、反转 K 线 15 分、斐波那契 20 分；按开仓多空方向自动校验指标冲突并输出 S/A/B/C 评级、分项得分明细、操作建议与风险扣分项）。② `TradePanel.tsx` 的「开仓信息校验」弹窗顶部「开单周期」改为分类筛选器，下方 1. StochRSI、2. MACD、3. 关键位置仅展示当前选中开单周期的对应条目，弹窗底部新增实时评分与建议卡片（`.trade-checklist-score-card`）。③ `indicatorPanes.ts` 的 StochRSI 紫色带两条虚线（80 / 20）在副图最右侧固定位置（`mediaSize.width - 4`）新增不突兀的小字 `80`、`20` 数值标注，不随图表左右滑动消失。④ `entryIndicatorGuard.test.ts`、`indicatorPanes.test.ts`、`tradePanel.test.mjs` 补充对应单元测试与契约断言，本地 `npm test` 与 `npm run build` 全部通过。纯前端显示与开仓前校验增强，不涉及真实交易、后端或资金链路。

## 2026-12-09：Web 开仓信息校验弹窗右侧停靠与 K 线穿透操作

`frontend/trade-web` 的「开仓信息校验」弹窗（`.trade-checklist-dialog`）此前使用居中模态遮罩，打开后会遮挡中央 K 线图且阻止对图表的拖动、缩放与周期切换。现将弹窗外层 `.pg-confirm-backdrop.trade-checklist-backdrop` 设为 `justify-content: flex-end; align-items: center; background: transparent; pointer-events: none;`，使弹窗紧贴视口右侧边缘（`margin: 0; border-right: 0; border-top-right-radius: 0; border-bottom-right-radius: 0;`）且不拦截弹窗外区域的指针事件，用户可在保持校验弹窗打开的同时直接穿透操作后方 K 线图；弹窗本体保留 `pointer-events: auto` 与 `aria-modal="false"`，并移除遮罩点击关闭，避免操作 K 线时误关弹窗。`tradePanel.test.mjs` 新增右侧贴边与指针穿透契约断言，`npm test` 与 `npm run build` 通过。纯前端布局与交互改动，不涉及后端、交易与资金链路。

## 2026-12-02：交易抽屉取消按钮不换行、页签标题栏统一高度

委托卡片的「取消／撤单」点击后文案换成「处理中…」，按钮宽度变大而在 104px 的操作列里折行，整行高度从 38px 撑到两行；持仓页签顶部有盈亏汇总＋三个批量平仓按钮（高 43px），委托与历史页签顶部只有 28px 的页签，切换时抽屉内容区上下跳动。`styles.css` 给 `.order-action` 加 `white-space: nowrap` 与 `min-width: 60px`，并把委托卡片操作列由 104／96／96／84px 提到 128／122／122／112px（含 700px 断点，卡片表头同步），保证「取消」→「处理中…」宽度不变、不换行；`.positions-dock-topbar` 的 `min-height` 由 36px 提到 43px，即持仓页签的自然高度，三个页签共用同一条标题栏高度，`.positions-dock-body` 改用 `flex: 1 1 auto` 撑满剩余空间，不再写死 `calc(100% - 36px)`；≤900px 窄屏断点去掉原来的两行包裹（汇总整宽换行），页签固定、汇总与批量按钮改单行横向滚动（隐藏滚动条），宽窄屏下三个页签标题栏都恒为 43px。`transactionDrawer.test.mjs` 新增标题栏高度、主体弹性填充、按钮 nowrap／最小宽度、操作列宽与窄屏单行契约断言。纯布局样式，未提交任何撤单／追单指令，交易与资金链路零改动。发布与线上验证见[运维](operations.md)。

## 2026-12-02：K 线显示未成交 Maker 挂单

挂单成交前需要在 K 线上直接看到委托位置。`KlineChart.tsx` 复用现有价格线＋左端 `pos-label` 图层机制：既有的 5 秒订单轮询里新增过滤「当前币种＋`order_kind==="maker"`＋`status===0`（待成交/部分成交）＋有委托价」，按 `limit_price` 画虚线，标签 `` maker ${做多|做空} ${委托金额} ``（金额取与订单坞「委托金额」同口径的 `position_amount`，即数量×委托价、保留两位去尾零），做多品牌绿、做空红 `#F63C55`，右侧价格轴同步显示委托价签。合成在 `if (row)` 持仓块之外——挂单未成交时往往还没有持仓，无持仓也要出线；成交或撤单（状态离开 0）后下一轮轮询自动清线。`klineChart.test.mjs` 新增函数体级契约：maker 循环必须在持仓块外、双色口径、金额两位、轮询过滤条件与 `axisLabel`。纯显示功能，不改委托、撤单、追单与资金链路。发布与线上验证见[运维](operations.md)。

## 2026-12-02：修复登录频繁退出，免登录保障 3 天以上

用户反馈登录状态总是退出。根因是刷新链路的多窗口竞态：访问令牌 15 分钟到期时，页面并发请求各自触发一次 `/auth/refresh`（外加到期前 90 秒的主动定时器），后端开启轮换＋黑名单后第一个刷新把共享 HttpOnly 刷新 Cookie 换成新值，其余请求仍拿旧值命中黑名单 401，旧逻辑此时会直接下发删 Cookie 指令——浏览器 Cookie 是全窗口共享的，刚续上的新 Cookie 被连带抹掉，整个浏览器彻底退出登录。生产日志实证：72 小时内 84 次刷新里 5 次 401，且多为连续爆发后紧跟手动重新登录。免登录时限本身无需加长（刷新令牌 14 天、每次使用自动续期，远超 3 天要求），关键是修掉误清。

后端 `RefreshAccessTokenView`：刷新校验失败时先解出该令牌的 `jti` 查黑名单表，确认是“已被其他窗口轮换”则只返回 401（提示已在其他窗口刷新）且**不再删除 Cookie**，让持新 Cookie 的窗口继续可用；真正过期／无效的仍照旧清掉。前端 `account.ts`：`refreshToken` 改单飞（并发调用共用同一次请求），401 失败后等 800ms 重试一次（此时其他窗口的 Set-Cookie 已落到浏览器），且仅在确认 401 时才清本地访问令牌——请求被取消、网络错误不再误登出。`users.tests` 新增轮换竞态用例（输家 401 无 Set-Cookie、赢家新 Cookie 仍可续期）并给登出重放用例补“不删 Cookie”断言，26 项全过；`authRefresh.test.mjs` 锁定单飞／重试／限 401 清令牌契约。发布与线上验证见[运维](operations.md)。不改令牌时长、登出与密码重置语义，交易与资金链路零改动。

## 2026-12-02：新增 KDJ 指标附图

行情页 K 线新增 KDJ 副图，算法与配色对齐 iOS `advanceKDJ`：`chartIndicators.ts` 以周期 9、K 平滑 3、D 平滑 3 递推，窗口内高低算 RSV（区间为 0 时取 0），K/D 以 50 起步做 `next=(prev×(n−1)+值)/n` 平滑，J=3K−2D，warmup 前 8 根为空。附图固定 0–100 轴（同 iOS `yAxisPolicy .fixed(0,100)`），三线 K 绿 `#00A88F`、D 蓝 `#3860F6`、J 紫 `#71269C`（对应 iOS ema21/55/144 令牌），绘制顺序 J→D→K 让绿 K 压顶。工具条指标组加 KDJ 开关（沿用加粗绿选中态），指标设置面板新增 KDJ 页签（周期／K 平滑／D 平滑＋三线颜色）；实时 tick 走尾根 `update`，图例数值随十字线显示 K/D/J。为容纳第三个附图，自适应高度由 70/15/15 改为 70/12/12/12。`indicatorSettings.ts` 增 `KdjSettings` 与 `mergeKdj`（旧存档缺字段回落默认值）；`chartIndicators.test.ts` 断言 warmup、递推与自定义周期，`klineChart.test.mjs`／`indicatorSettings.test.mjs` 锁定 KDJ 系列、附图布线、开关与设置页签契约。`npm test`、`npm run build`、`git diff --check` 通过；本地 sqlite＋行情桩与线上真实 BTC/USDT 均实测三线绘制、开关折叠与设置页签。纯显示功能，交易与资金链路零改动。

## 2026-12-02：Maker 等待弹窗市价改为实时价

`MakerOpenStatusView` 两处 PENDING_MAKER 分支此前返回下单意图快照里冻结的 `maker_market_price`，弹窗“市价”整段等待不刷新。改为优先取 `binance_get_cached_last_prices()` 的实时 Last Price（缓存 TTL 3 秒、取不到时回退快照价），部分成交与完全成交两条分支同口径。属显示口径，不改委托、成交与资金链路。隔离 sqlite＋交易所替身 `trading.tests` 159 项通过。

## 2026-12-02：划线工具切换不再误生成划线

工具条的划线／测量监听挂在 window 上且不区分点击位置，点击另一个工具按钮时，pointerdown 会先被上一个已选中工具当作“K 线区真实点击”消费：切换瞬间即在工具栏坐标外推处生成测量框或横／竖线。修复后监听按 K 线主图矩形做几何包含判定（表面层 `pointer-events:none`，只能用矩形坐标）：选中工具期间，K 线区域内的按下才执行绘制；工具按钮自身的按下直接放行给按钮切换逻辑；其余任何区域（导航、面板、空白处）的按下取消当前工具选中且不生成划线；测量拖拽在区域外松手同样按取消处理。`klineChart.test.mjs` 契约新增 `inSurface`、工具按钮豁免与区域外取消断言，`npm test`、`npm run build`、`git diff --check` 通过；本地隔离 sqlite＋行情 fetch 桩下内置浏览器实测五场景：选中多头后切横线无残留框、K 线区单击生成横线并自动退出工具、选中工具点导航取消选中、K 线区拖按生成测量框（落库 1 条）后自动退出、多头切空头按钮互斥不冒线。未提交任何真实订单，交易与资金链路零改动。

## 2026-12-02：右侧价格卡片恢复两行布局

上一版把价格卡片压成「币名＋星标＋价格＋涨跌」同一行，实测格式错乱（长币名挤压价格、涨跌换行错位），按用户要求恢复为改版前的两行：第一行币名居左、自选星标居右（两端对齐），第二行左侧大号价格、右侧涨跌点数与百分比竖向两行右对齐。价格字号回到 `clamp(18px, 1.8vw, 26px)`、涨跌改回 `flex-direction: column`，卡片与下方交易卡片的 22px 间距保留。仅回退价格卡片内部布局，单页堆叠、卡片边框、列宽 280px 与其余模块不变。`klineChart.test.mjs` 契约同步回两行断言，`npm test`、`npm run build`、`git diff --check` 通过。

## 2026-12-02：持仓列表列合并与一键保本

持仓抽屉四项调整：① 当前选中的币种所在整行加浅绿色底（`color-mix` 绿 14%，悬停加深）。② “盈利单／亏损单／总盈亏”汇总行与后方三个批量平仓按钮整体加高一档（24→34px），文字与数字由 10px 提到 12px，与“持仓／委托／历史”页签字号一致。③ “仓位”“保证金”两列合并为“仓位/保证金”，“开仓价”“现价”合并为“开仓价/现价”，数值用 `/` 分隔显示；窄屏（≤900px）隐藏“手续费”“市价止损”两列。④ 止盈后新增“保本”列，行内“一键保本”按钮弹出与 iOS 同款「设置保本损」窗：显示当前浮盈与预估总手续费，“含手续费保本（净盈亏 0）”在浮盈不足以覆盖手续费时禁用，“不含手续费保本（净盈亏 -手续费）”始终可选；浮亏走挂止盈单回开仓价自动平仓，浮盈走止损移至开仓价。提交沿用 iOS 同一 `break-even` 持久命令与 `/v1/position/break-even-stop` 后端，零后端改动；手动仓与已绑定自动止盈的持仓由后端拒绝并原样显示原因。`transactionDrawer.test.mjs` 契约同步（合并表头、斜杠数值、选中行绿底、保本命令与 iOS 禁用口径），`npm test`、`npm run build`、`git diff --check` 通过；保本按钮仅打开弹窗，本轮未提交任何真实保本／止盈／平仓指令。

## 2026-12-02：手动止盈配色与悬停可点性修正

止盈相关不再使用紫色系：「设置止盈」弹窗的「只做 Maker／市价」选中态改为品牌绿描边＋淡绿底；持仓抽屉止盈单元格已设置值显示绿色并追加括号盈利金额（如 `120（+20.00 U）`），盈亏优先取接口 `manual_take_profit_pnl`，缺失按开仓均价、止盈价与仓位兜底；K 线手动止盈虚线与左端信息条芯片、右侧价格轴价签改用暗橙 `#D97706`。「未设置」单元格、自动止盈与立即平仓按钮统一在鼠标悬停时加下划线，提示可点击；已设止盈价点击仍可再次改价。`klineChart.test.mjs` 颜色契约同步为暗橙，构建与 `git diff --check` 通过；发布与线上哈希见[运维](operations.md)，止损与资金链路零改动，仍未执行真实挂单。

## 2026-12-02：Web 右侧盘面面板单页堆叠

右侧面板取消盘面／交易两个切页，只保留一页：顶部价格卡片独立显示，卡内币名、自选星标、最新价与涨跌点／涨跌百分比压缩为同一行；其下交易模块全部内容收入一张卡片；再下方盘面剩余内容（短线情绪、动能状态、关键位置）收入另一张卡片；合约分析助手按钮保持在最底部。面板列宽由 238px 扩到 280px（窄屏 205→250px）以抵消卡片边距，内容可用宽度不变，K 线区相应略收窄。交易面板轮询仅在其他导航页暂停，不再随切页隐藏。发布记录见[运维](operations.md)。

## 2026-12-02：Web 手动止盈设置流程与交易设置改名

持仓抽屉「市价止盈」列改名「止盈」，单元格改为可点按钮：未设置显示灰色「未设置」，已设置显示止盈价（配色后续修正为绿色带括号盈亏，见顶部条目）。点击弹出「设置止盈」窗：第一行为「只做 Maker／市价」二选一选择器（只做 Maker 走限价止盈单，市价走市价止盈单，沿用 iOS 同一 `take-profit` 命令与 `/v1/position/take-profit` 后端，无后端改动）；第二行为止盈价输入框，前端按方向校验——多单必须高于现价、空单必须低于现价，非法输入即时红字提示并禁用确定；确认走命令提交＋轮询，成功关闭并刷新持仓，失败保留输入。弹窗同时支持改价（重下自动替换旧单）与「取消止盈」（仅撤手动止盈 algo）。止损列与止损命令链路零改动。K 线上手动止盈以虚线标识（初版紫色，随后改为暗橙）：左端信息条芯片显示「止盈 价格（±盈亏 U）」，盈亏优先取接口 `manual_take_profit_pnl`，缺失时按开仓均价、止盈价与仓位兜底计算；右侧价格轴显示止盈价签。右侧交易面板「开仓设置」改名「交易设置」（按钮、无障碍标签与弹窗标题三处）。

Web 全套测试（`klineChart.test.mjs` 契约同步更新为按 spec 控制轴标签并新增手动止盈线断言）、`tsc -b`＋生产构建、`git diff --check` 通过；发布记录见[运维](operations.md)。test 账号当前无活动持仓，弹窗提单与止盈线以用户实仓验收为准；本轮未执行任何真实开平仓或挂单。

## 2026-12-01：Web 新信号 Chrome 浏览器通知

行情页左栏“信号”页签新增铃铛开关：用户授权 Chrome 通知后，只要标签页开着（含后台），每 30 秒按已配置周期与目标组读取最近信号，出现未见过的信号即弹系统通知（标题“新信号 · 币种 周期 规则名”，正文含方向／评级／触发价／时间）；点击通知切回页面并定位该币种周期 K 线。首次开启只通知最近 30 分钟内触发的信号，历史积压静默入名单；已通知名单记在本机 `localStorage`（7 天／2000 条上限），多标签页经 `navigator.locks` 去重。不改动日本扫描、首尔代理与任何交易／资金链路。

Web 测试（新增 `signalNotifications` 用例）、生产构建和差异检查通过。规则与边界详见[信号与通知](signals-and-notifications.md)，发布记录见[运维](operations.md)。

## 2026-12-01：Web 盈亏栏与手动仓历史信息修复

盈亏栏调整为数量位于类型前方，盈利单和亏损单显示“3 盈利单”“2 亏损单”，总盈亏隐藏单数并按金额正负显示绿／红颜色。历史页在本地快照后自动刷新完整历史，手动仓的成交价、盈亏、盈亏比、手续费和资金费使用接口返回值，缺少交易所事实时显示“待核对”。

Web 测试、生产构建和差异检查通过。

## 2026-12-01：Web 持仓盈亏汇总与批量平仓

持仓抽屉右侧新增“盈利单”“亏损单”“总盈亏”及对应数量、金额，实时沿用当前价计算浮盈亏。新增“一键平盈利单”“一键平亏损单”“一键平全部单”，一次确认后逐笔调用现有持仓平仓命令，完成后显示成功、失败和待确认数量。“无需确认”移到持仓／委托／历史共用顶栏末尾，统计数量、金额和按钮使用固定宽度。

Web 测试、生产构建和差异检查通过。未执行真实平仓、撤单、开仓或资金操作。

## 2026-12-01：Web 持仓列表整行打开 K 线与开仓失败即时反馈

持仓列表除自动止盈、立即平仓等功能按钮外，点击整行任意区域均打开对应币种 K 线，币种按钮继续支持单独点击，Enter／Space 也可触发。开仓前置校验失败时立即结束持久化开仓请求并保留原始原因，Web 直接显示“已有 2 个持仓，请先平仓后再开仓”等后端文案，避免请求进入 `UNKNOWN` 后延迟覆盖错误。

源码提交 **`aaf6cc1`** 已推送到 GitHub `codex/integrated-ios`。Web 测试、生产构建、交易后端和日本信号模块回归通过。未执行真实交易。

**发布**：47.80.22.243（首尔服务器）后端运行 `integrated-quick-63db17d`，健康检查 database／migrations／scheduler 全 true。Web 当前由并发会话以同一提交 `63db17d` 发布为 `trade-web-20261201-macd-reversal-63db17d`，其 JS `7d9ea7af78301cf33e0d5adb6852d0378f88c3dcc1e3420e5beb9e0de23e010c`、CSS `e69df7d98d5b19f4783b8bc27eeecfaa759a07de24131727233659d392a0d48d` 与本地构建逐字节一致，IP 与 `ba.wow211.com` 双入口均 200。8.216.45.0（日本服务器）运行 `integrated-signal-63db17d`，market／scheduler／api／MySQL／Redis 均 healthy。

部署前发现首尔有一条旧 `UNKNOWN` Maker 撤单命令。只读核对交易所返回 `canceled` 且已成交 `10.3`，与本地 `OGUSDT` 持仓一致后，将本地命令收敛为 `SUCCEEDED`，没有发送新交易请求。

## 2026-11-30：Web 交易抽屉改为下边缘拖动

删除标题栏下方的小横杠，将拖动区域移至全宽下边缘；悬停显示上下调整光标，向下拖增高、向上拖缩小，保留高度上下限和关闭重开后的高度。真实 App 本地替身已验证鼠标拖动方向、越界捕获、最小／最大高度及深浅主题。测试和发布范围见[开发](development.md#web-交易抽屉下边缘调整高度2026-11-30)与[运维](operations.md)。

## 2026-11-30：第二信号“翻多长影回踩”

新增 Supertrend 翻多后 EMA21／55／144 汇聚区长下影触及 EMA144 的独立识别，集中参数、收线过滤、每次翻多最早候选、持久化检查点与补线重放，保持历史／实时同一判定。Web 新增类型、独立配置和黄色向上三角，点击精确定位。计算只使用 **8.216.45.0（日本服务器）** 自采行情，**47.80.22.243（首尔服务器）** 反代读取信号；不接入自动交易。复用当前 EMA 与 Supertrend 10×6，规则与边界详见[信号](signals-and-notifications.md)。真实 BTC1h 样本及逐根回放已验证；原截图对应关系仍待验。部署与检查范围见[运维](operations.md)。

## 2026-11-30：Web 扫描列表等高与信号 K 线定位

扫描分组卡片按窗口剩余高度延伸到底部，短自选与长榜单同高，桌面和窄屏均在卡片内滚动；检测简述紧接时间周期右侧。行情信号点击完整传入触发点，历史验证也定位到实际周期的触发蜡烛，并绘制黄色三角。修复图表库逻辑序号／Unix 时间混用、原始 time 被剥离及空价格数组造成标记不显示或空图的问题；历史窗口隔离缓存、请求和实时更新，重复点击可再定位，自动按钮恢复最新。浏览器替身已覆盖窗口尺寸、最近信号、27 天历史、自动恢复、重复定位与跨周期预览边界；验证和发布范围见[开发](development.md#web-信号列表窗口高度与触发定位2026-11-30)及[运维](operations.md)。

## 2026-11-30：手动扫描分组卡片与验证信号下拉

周期右侧显示检测简述，“信号周期”和“扫描标的”标题统一样式。标的通过“＋”手动选择，默认空白，每组放入一张大卡片纵向展示币种，多个组从左到右横排；支持移除及清空，旧版单组不自动沿用。信号验证改为下拉选择现有信号，切换条件取消旧请求。Web 测试／构建、隔离后端 18 项与本地替身浏览器验收通过；已随 `9a67a65` 推送并同源部署到 **47.80.22.243（首尔服务器）**，资源哈希、只读配置校验及健康检查通过，详见[运维](operations.md)。

## 2026-11-30：Web 账号信号配置与扫描标的

信号模块右侧改为“信号周期”和“扫描标的”配置区：周期默认 15 分钟，通过加号勾选并确认后按时长排序；四个标的选项为自选、市值前 20、涨幅榜、跌幅榜，同名标题下用 230px 币种卡片横向排列。配置按登录账号保存，并作用于该账号行情信号栏的请求周期与标的集合。移除“最近信号／最新在前”等列表标题行，历史验证入口保留。Web 测试／构建、隔离 Web 后端 15 项及替身浏览器验收通过。已随 `fed3096` 推送并同源部署到 **47.80.22.243（首尔服务器）**，资源哈希和健康检查通过，详见[运维](operations.md)。

## 2026-11-30：Web 信号列表仅保留最近 4 小时

信号列表按触发时间采用 4 小时滚动窗口，行内仅显示币种和相对时间。左侧信号模式宽 198px，点击仍切换 K 线。历史验证用中性色圆点标记触发位置。已随 `4d74d3e` 推送并部署，**8.216.45.0（日本服务器）** 旧信号表清理后余 0 条，**47.80.22.243（首尔服务器）** Web 及四周期代理验证通过。

## 2026-11-30：Web 紧凑价格卡片与信号验证侧栏

右侧盘面价格移到币种名称下方，右侧展示涨跌额与涨跌幅，星标并入标题行以减少留白。信号验证栏参照行情信号栏的图标类型行和“全部／15m／1h／4h／1D”周期选择；保留币种搜索与历史验证。Web 全套测试、生产构建、差异检查和本地替身浏览器验收通过；发布结果见[运维](operations.md)。Web 改动验证后直接提交、推送和部署的持续授权已写入项目协作规则。

## 2026-11-30：修复 Web 中文合约信号报错

日本信号 API 返回的中文合约名被 Web 的 ASCII 校验拒绝，导致四周期列表整批报错。修复后可读入中文信号、按合约和周期打开主图，并保存所选币种。四周期线上数据回放、Web 构建及后端定向测试通过。已随 `f456cdb` 部署到 **47.80.22.243（首尔服务器）**，并验证「哈基米USDT」15m 历史读取。

## 2026-11-30：Web 左栏行情／信号

左栏新增简洁双段选择器；信号模式展示类型总数、分割线、全部及四周期筛选，最近信号按时间倒序，卡片包含币种及信号信息。点击在当前主图打开对应币种和周期。四周期同批成功后更新，失败保留旧列表，切页和浏览器后台暂停刷新。

Web 全套测试、构建、后端隔离 15 项、Django check／migration 漂移与差异检查通过；浏览器替身验证筛选、计数、ETH 4h 主图联动、空态、失败和深浅／窄屏样式。本次与上一轮自选一起以 `f172ec4` 推送 GitHub，并部署到 **47.80.22.243（首尔服务器）**：后端 `integrated-quick-f172ec4`，Web `trade-web-20261130-watchlist-signals-f172ec4`，资源哈希与 health 验证通过。发布范围见运维。

## 2026-11-30：Web 行情自选与价格卡片

行情左栏改名“行情”，移除山寨，新增位于“市值前 20”之前的“自选”。“添加自选”打开居中搜索弹窗，结果支持“加自选／已自选”；与 iOS 共用账号自选接口并保留空列表。盘面价格卡左侧显示币种及涨跌值／涨跌幅，右侧显示价格，右上角星标可添加和取消自选。后端偏好校验支持保存自选页签，并兼容旧设置。

Web 测试与构建通过，后端隔离回归 15 项通过；本地浏览器替身验证添加、取消、刷新、空态、关闭及深浅色布局。已随本日 `f172ec4` 的同源 Web／后端发布推送和部署到 **47.80.22.243（首尔服务器）**；真实账号跨设备联调未验收。

## 2026-11-30：Web 开仓成功反馈、Maker 标记与交易抽屉伸缩

- Maker 等待成交弹窗将绿色“只做 Maker”标记放到交易对摘要行，开仓价行只保留价格；仍以 `PENDING_MAKER` 作为等待状态。
- 普通开仓或 Maker 后续确认成交后显示“开仓成功”弹窗，左侧关闭、右侧“查看仓位”；查看操作切回行情、选中对应交易对、刷新持仓并展开顶部交易抽屉。限价待成交、Maker 等待、失败和未知结果不会误报成功。
- 交易抽屉新增可访问的上下拖动手柄，支持指针和键盘调整高度，最小高度沿用当前 182px（窄视口按原 CSS 下限），并保留关闭动画与列表滚动。

验证：`frontend/trade-web` 的 `npm test`、`npm run build`、`git diff --check` 通过；构建仅有既有包体积提示。已随 Web 静态 release `trade-web-20261130-trade-feedback-798c374` 部署到 **47.80.22.243（首尔服务器）**，双入口资源哈希一致，health 三项通过。未执行真实开仓、平仓、撤单、资金或保护单操作。

## 2026-11-30：Web K线工具栏指标移入浅底框，紧贴交易按钮左侧

- **布局**（`KlineChart.tsx`）：工具栏右侧原「交易 → 指标开关 → 指标设置 → 盘面速览」调整为「指标组（ST/EMA/BOLL/MACD/RSI＋指标设置）→ 交易按钮 → 盘面速览」，指标整体居右、紧贴交易按钮左侧（距划线工具最远侧），盘面速览仍最右。
- **样式**（`kline-chart.css`）：新增 `.indicator-group` 浅色底框（`var(--line)` 40% 半透明、圆角 6px、高 28px），与交易按钮（普通带边框/active 绿底）区分；`.indicator-toggle` 与 `.indicator-master` 去掉底色与边框只保留文字，未选中 muted 常规字重，选中（active）加粗并显示绿色（移除原选中浅绿底）；`toolbar-sep` 规则删除（JSX 中已无引用）。
- 验证：`npx tsc -b`＋全部测试通过（`klineChart.test.mjs` 工具栏顺序断言更新为「指标组→交易→速览」）；`npm run build` 通过；内置浏览器 DOM 实测：`toolbar-right` 子节点顺序 `indicator-group → chart-trade-toggle → insight-toggle`，指标组 x=689 w=249 包住 6 个按钮（692→935），交易按钮 x=941（间距 3px），组背景 `color(srgb 0.168627 0.176471 0.196078 / 0.4)`，开关无边框底色、active 绿色加粗（rgb(0,168,143) 600）。
- 已部署首尔 `https://47.80.22.243/integrated/market/`（静态 release `trade-web-20261130-indicator-group-d395e473`，symlink 原子切换）：线上 `index.html` 引用 `index-BgBr8Nfm.js`/`index-uM0Sb1b5.css`，服务器 JS sha256 `d395e473c0e8f9261368796d7e69c6738200d524e098ec0b98b580dc65187dc9` 与本地单链构建一致，线上 JS 含 `indicator-group` 标记。后端不切换。

## 2026-11-30：Web K线移除缠论功能（用户要求删除）

- **删除缠论全部代码**：`frontend/trade-web/src/lib/chanlun.ts`（Pine 移植的缠论算法）、`src/lib/chanlunView.ts`（自定义渲染器）、`tests/chanlun.test.ts`；`KlineChart.tsx` 移除「缠论」切换按钮、`preference.chanlun`、`CHANLUN_LIMIT=1500` 数据窗（开启/切币/刷新统一回 `HISTORY_LIMIT=300`）、开启时隐藏主图 EMA/布林带/超级趋势逻辑、实时 tick 与 renderData 的缠论分支、相关 refs/effect；`kline-chart.css` 移除 `.chanlun-master` 样式；`run-analysis-tests.mjs`/`klineChart.test.mjs` 移除 chanlun 引用（保留 kline-attempt-timeout 超时退避重试断言）。
- **信号标记类型更名**：`ChanlunSeriesData` → `MarkerSeriesData`（signalSeriesRef 复用的既有类型，与缠论无关，仅去语义化命名）。
- 验证：`npx tsc -b`＋`npm run build`（JS 633.44 kB）＋全部测试（contractAnalysis/analysisIndicators/chartIndicators/accountPreferences/networkReliability/candleMerge/priceFormat/positionTools/KlineChart 自绘契约/transactionDrawer/realtime/tradePanel）通过；src 与 tests grep 无 `chanlun`/`缠论` 残留。
- 已部署首尔 `https://47.80.22.243/integrated/market/`（提交 `5c44ff7`，静态 release `trade-web-20261130-chanlun-removed-cccb284a`，symlink 原子切换）：线上 `index.html` 引用 `index-CloF9wJv.js`，服务器文件 sha256 `cccb284a3d07fee46d16b51a82fbaf1cb5aef205188b319771ce5b5ec15a9c22` 与本地单链构建一致；nginx 仅暴露 `/integrated/market/`。诊断 release（probe/fix/final）已清理；并发会话临时入口 `web/market` 指向的 `trade-web-20261130-chanlun-debug-xY2NLp6` 保留未动。后端不切换。

## 2026-11-30：Web K线新增布林带（BOLL）＋指标开关上移工具栏＋设置面板标签化

- **布林带指标**（`frontend/trade-web/src/lib/chartIndicators.ts`）：SMA 中轨 ± 倍数×总体标准差（对齐 TradingView BOLL 口径，除 N 不除 N−1）；默认 20 周期 ×2 倍。主图三线（下轨红/中轨绿/上轨琥珀，`#F63C55`/`#2DBD85`/`#F0B90B`）随周期切换与实时尾根增量更新；参数与配色在设置面板 BOLL 标签可调并持久化（`frontend/trade-web/src/lib/indicatorSettings.ts` 新增 `BollSettings` 与宽松 merge）。
- **指标开关上移工具栏**（`KlineChart.tsx`）：原设置面板里的启用勾选全部移除，改为工具栏右侧五个开关按钮 **ST／EMA／BOLL／MACD／RSI**（RSI 即原 StochRSI 副图），普通显示＝未启用，加粗变绿＝启用，点击即时切换对应系列可见性并持久化；「指标」按钮保留为设置面板入口。
- **设置面板标签化**（`IndicatorSettingsPanel.tsx`）：顶部为五个指标名称标签（ST/EMA/BOLL/MACD/RSI），选中后才显示该指标参数详情；原整行大点击区（section 卡片＋勾选头部）删除，交互收窄为数字输入框与颜色块本身，标签文字不再可点击。
- **缠论模式联动**：开启缠论时主图隐藏范围由 EMA＋超级趋势扩展为 EMA＋布林带＋超级趋势。

验证：`npm test`（新增布林带单测：flat 三轨收敛、正弦对称、自定义周期/倍数生效）全绿；`npm run build` 通过；内置浏览器结构验证：五个开关渲染且默认全启用、点击 RSI 关闭后副图系列 `visible=false` 且开关取消高亮、主图 BOLL 三线配色正确、面板五标签切换显示对应详情、关闭按钮生效。

已部署首尔 `https://47.80.22.243/integrated/market/`（提交 `2e3c81e`，静态 release `trade-web-20261130-boll-2e3c81e`）：构建取自提交树 worktree 打包，tar sha256 `972d6128…` 上传前后一致；线上 index/JS/CSS 哈希 `96f53c99…`／`58d1cf57…`（`index-Dop_eIxk.js`）／`4c5c83dc…`（`index-DfR1zVIT.css`）与本地单链构建一致；IP 与 `ba.wow211.com` 双入口 `?cb=2e3c81e` 全部 200；线上 JS 含 `indicator-toggle`/`BOLL`、CSS 含 `.ind-tab`；`/integrated/v1/health` database/migrations/scheduler 全 true，scheduler 心跳正常。旧 release `trade-web-20261130-chanlun-probe-Dop_eIxk` 备份至 `backups/previous-web-market-20261130-boll-2e3c81e.tar.gz` 可回退。**注**：并发会话 02:22 发布的 `trade-web-20261130-chanlun-probe-Dop_eIxk` 已打包当时已提交的 BOLL 全套（与本次哈希逐字节一致），本次发布为同内容的正式记录版本；并发会话后续提交的 SignalPage 重构 `00e7597` 未含于本 release。后端不切换。

主图工具栏新增「缠论」切换按钮，位置在交易按钮右侧、指标按钮左侧（`frontend/trade-web/src/KlineChart.tsx`），点击进入缠论模式。算法移植自 TradingView Pine 脚本 `chanlun_professional`（2237 行缠论结构指标），未引入第三方依赖：

- **算法**（`frontend/trade-web/src/lib/chanlun.ts`）：K线包含处理→分型→笔（minBiGap=5）→递归线段/走势/大走势→中枢→买卖点（1/2/类2/3 买与卖，含「可能的2买/2卖」「可能的三买/三卖」尾部判定）→背驰（MACD 柱面积，顶/底背驰与离开段内部背驰）。
- **渲染**（`frontend/trade-web/src/lib/chanlunView.ts`）：lightweight-charts 自定义系列，中枢方框、四类折线（笔灰/线段蓝/走势黄/大走势紫）与标签（roundRect 背景＋文字）全在 renderer 绘制；价格域按可见区间极值供给 autoscale。
- **模式切换**：开启后隐藏主图 EMA 与超级趋势，副图 MACD/StochRSI 保留；关闭恢复。偏好写入 `preference.chanlun` 持久化。
- **数据窗口**：缠论上层结构（走势/中枢/买卖点/背驰）需要更长数据窗——300 根真实行情只能产出笔与线段，`CHANLUN_LIMIT=1500`（后端 limit 上限）才稳定产出走势与中枢。开启缠论/切币/刷新时按 1500 根加载，普通模式仍 300 根；缓存不足 1500 时不用旧缓存直接渲染（避免切回时走势/中枢缺失）；开启瞬间（300→1500）与关闭瞬间（1500→300）各触发一次重新加载。
- **实时路径**：实时尾根更新时增量重算并只 update 尾根触发重绘，不做全量 setData。

验证：`npm run build`（tsc＋vite 全量重建）通过；`npm test` 新增 `tests/chanlun.test.ts`（确定性箱体震荡数据：<30 根返回空、≥5 笔数值有效、1500 根产出走势＋中枢＋买卖点＋背驰标签、极端数据不抛异常）通过；内置浏览器实操验证（mock 行情源）：按钮位置正确、切换后按钮高亮、主图 EMA/超级趋势隐藏、缠论结构绘制（1500 根 mock 数据产出 79 笔/11 线段/1 走势/1 中枢/6 标签含 1买/2卖/类二卖/可能的2买/底背驰）、切周期后重绘正常、关闭恢复 EMA/超级趋势、副图保留；数据窗口专项验证：普通模式请求 limit=300、开启缠论请求 limit=1500（1500 根真实行情产出 117 笔/21 线段/3 走势/2 中枢/12 标签）、关闭请求 limit=300 并恢复 EMA/超级趋势。

已部署首尔 `https://47.80.22.243/integrated/market/`（提交 `b66899b`，静态 release `trade-web-20261129-chanlun-window-b66899b`，备份 `web/backups/previous-web-market-20261129-chanlun-window-b66899b`）：线上 index/JS/CSS 哈希与本地单链构建一致（`index-PCLJl9rM.js` sha256 `3082058369…`），IP 与 `ba.wow211.com` 双入口 `?cb=` 全部 200，`/integrated/v1/health` database/migrations/scheduler 全 true。发布时发现相对符号链接会被 nginx 解析到 `integrated/` 内的错误位置导致 500（try_files 重定向循环），已改用绝对路径符号链接修复。后端不切换。

## 2026-11-29：Web 测量工具初始高度改为视窗 1/3

多空测量工具（`frontend/trade-web/src/PositionToolOverlay.tsx`）单击落框的初始高度，由「约 2.5 根当前周期 K 线个子」改为「当前 K 线视窗高度的 1/3」：

- 止盈、止损各占一半，单向距离＝可视价格跨度 / 6（基于 priceScale 可视区间，回退到可视 K 线高低差）。
- 仍收进主图可视区间；价格锚定不变，缩放/切周期时工具随 K 线区域缩放。
- 修复大周期下初始工具过小难以操作的问题。

验证：`npx tsc --noEmit` 通过；`npm run build` 通过；已部署首尔 `https://47.80.22.243/integrated/market/`（备份 `web/backups/market-20261129-202747`），页面 200、JS 哈希 `index-DlgPRg7M.js` 与本地构建一致。

# 变更与验收记录

## 2026-11-29：Web 主导航「记事」功能（独立模块，便于后期整体移除）

主导航「账户」右侧新增「记事」入口（`frontend/trade-web/src/Notes.tsx`＋`notes.css` 两个独立文件，App.tsx 仅四处小改动：import、`NavItem` 类型与 `isNav` 校验、主导航数组追加「记事」、挂载点），与既有功能完全隔离：

- **输入框常驻顶部第一行**：空内容时「确认」按钮禁用；回车或点击确认新建一条（未完成）。
- **完成/未完成状态**：每条记事左侧圆点勾选切换（完成变实心勾＋删除线置灰），未完成排前、完成置后，新的在前。
- **删除**：每条提供删除按钮。
- **持久化**：`localStorage` 独立 key `orbital.notes.v1`（与账号/云端无关），刷新后保留。
- **移除成本**：删除 `Notes.tsx`、`notes.css` 两文件＋App.tsx 四处引用即可，不动其他模块。

顺带修复：主导航由 5 项增至 6 项后，窄窗口（≤1180px、nav 宽度 clamp 下限 320px）下按钮溢出容器与顶部连接状态重叠——`.main-nav .nav-item` 增加 `min-width: 0`，并新增 `@media (max-width: 1180px) and (min-width: 701px)` 档把 nav-item 内边距压至 10px，保证 6 项完整容纳。

验证：浏览器实操通过——登录后主导航出现「记事」（账户右侧）；输入＋回车/确认新建；勾选切换完成/未完成；刷新后两条记录（含完成状态）完整恢复；空状态与禁用态正常。Web `npm test` 全过（导航契约断言同步更新为 6 项数组、`min-width: 0` 规则），`npm run build`（tsc＋vite 全量重建）通过。未部署（等待发布指令）。



## 2026-11-29：Web K线鼠标移入右侧价格标尺时不显示十字线

自绘十字线（`kline-crosshair-v/h/tag`）在鼠标进入右侧价格标尺区域时不再显示：`onCrosshairMove` 在边界检查后追加 `priceScale("right", 0).width()` 判宽，`x > rect.width - axisWidth` 即清除十字线（判断与价格轴拖拽 `onPointerDown` 一致），价格轴区域由库独占呈现价格标签，移回图表区恢复。本地验证：Web `npm test`（新增契约断言锁定 `rect.width - axisWidth` 清除分支）与 `npm run build`（全量重建）通过。

## 2026-11-29：iOS 持仓页左右滑动期间忽略新触摸（不打断滚动）

持仓页（持仓/委托/历史三页）左右滑动时，点击页面控件会停止惯性减速并可能触发状态变化，导致滚动被打断退回起始页。修复：`PositionPagingScrollView` 重写 `hitTest`，当 `blocksTouches` 为真（拖动/减速进行中）时返回 `nil`，新触摸被忽略——既不会停止减速，也不会命中任何页面控件；`PositionPagerController` 用 `setPaging(_:)` 管理该开关：`scrollViewWillBeginDragging` 置真，`finishPaging`（拖动/减速/动画结束）置假恢复交互，`update(enabled: false)` 与 `stop()` 兜底释放防止卡死。效果：一旦开始滑动就不接受其他操作，滚动完成后再恢复。

验证：`xcodebuild build-for-testing` **TEST BUILD SUCCEEDED**（app＋测试 target 编译通过）；新增 2 个单元测试（滚动中 `hitTest` 返回 nil／settle 后恢复／禁用分页释放开关）。模拟器 XCTest 执行因 CoreSimulator testmanagerd 环境故障未能启动（与历史多轮记录一致），测试逻辑经审查正确，待环境可用重跑。未部署（iOS 改动，需重新打包上传 TestFlight）。

## 2026-11-29：market_stream 活跃查看者优先补缺口（并发会话功能）

有活跃 K 线订阅的品种在分钟缺口扫描批次中优先处理：fanout 订阅时把订阅币种写入 Redis sorted set `market:active-symbols`（90 秒窗口，最新优先），collector 的 `_sweep_batch` 让活跃品种排在批次前部，保证当前查看的币种缺口在一个扫描轮次（约 3.3 分钟）内闭合；Redis 故障时降级为原目录顺序。本地验证：新增 `ActiveViewerPriorityTests` 5 项通过（含主题解析、窗口读取、Redis 故障降级、批次前置与大小/游标约束）；market_stream 全量 128 项中该 5 项全绿（另有 1 项既有基线失败 `test_forming_bucket_survives_missing_source_minutes` 与 1 项本地缺 `MARKET_TEST_REDIS_BINARY` 环境性错误，均与本次改动无关）。

## 2026-11-29：PositionToolOverlay 类型修复与初始止盈/止损距离逻辑

修复接入遗留的类型错误：`estimateCandleRange` 接收 `candleSeries.data()` 联合类型（`CandlestickData|WhitespaceData`），`WhitespaceData` 无 `high/low`，调用前先按 `"high" in d` 过滤（该错误此前被陈旧 tsbuildinfo 掩盖，全量重建才暴露）。同提交还包含并发会话同期写入的初始止盈/止损距离逻辑（`estimateCandleRange` 可视窗口估算、`initialToolDistance` 按约 2.5 根个子计算初始距离、`sanitizeDraft` 支持 `minDistanceOverride`），该部分无配套测试与文档，待其会话补充。本地验证：Web `npm test` 全过、`npm run build`（tsc＋vite 全量重建）通过。

## 2026-11-29：Web 市价开仓 Maker 等待弹窗与委托撤单/追单（iOS 对齐）

实现 Web 端与 iOS 相同的市价开仓 Maker 流程（后端 maker 链路 `PENDING_MAKER`／`maker-status`／`maker-fallback` 此前已存在，本轮不改后端）：

- **开仓弹窗**：市价开仓且开启“市价开仓用 Maker”时，开仓命令返回 `PENDING_MAKER` 后在开仓面板弹出 Maker 委托等待弹窗，显示市价、开仓价（只做 Maker）、等待成交中；每 3 秒轮询 `maker-status` 更新价格与已成交数量，成交或终态自动关闭；弹窗提供“取消”（`maker-fallback`＋`cancel_only`）与“追单”（`maker-fallback`，按当前市价重算仓位后以市价成交剩余数量）。
- **委托界面**：历史页“委托”tab 与交易抽屉“委托”tab 修正为后端字段展示（`order_kind`／`limit_price`／`position_amount`／`average_price`），按委托类型提供操作：Maker 用 `client_request_id` 走 `maker-fallback`（取消/追单），限价用 `source_id` 走 `limit-cancel`/`limit-chase`；`OrderRow` 接口与 `pollCommand` 结果补齐后端字段与 `data`。
- **iOS 文案对齐**：Maker 等待弹窗标签改为“开仓价（只做 Maker）”“市价”，正文明确“等待成交中”，按钮顺序改为“取消→追单”（原有追单/取消/监控逻辑不变）。

本地验证：Web `npm test` 全过、`npm run build`（tsc＋vite）通过；iOS `TradeTool` 模拟器 Debug 编译通过（待复核）。**已部署**：后端随 `integrated-quick-4ecb9c0` 切换（本功能无后端改动）、Web 静态 release `trade-web-20261129-full-4ecb9c0` 已上线 **47.80.22.243（首尔服务器）**，双入口哈希与本地单链构建一致、health 三项 true（详见运维文档）。iOS 新包未上传 TestFlight，浏览器实操与实盘委托流程待验收。

## 2026-11-29：自动按钮宽度跟随价格轴（并发会话功能）

自动/手动按钮宽度跟随价格轴数字宽度，按钮左边缘与价格栏数字左对齐（并发会话提交 `4ecb9c0`，随本轮完整版本一并部署）。

## 2026-11-29：完整版本发布（maker＋活跃优先＋overlay 修复＋自动按钮）

提交 `4e2bf2f`（Maker 弹窗）、`e393551`（活跃优先）、`3160bbc`（overlay 修复）、`5027df8`（docs）与并发会话 `4ecb9c0`（自动按钮宽度）合为完整同源版本部署到 **47.80.22.243（首尔服务器）**：后端 release **`integrated-quick-4ecb9c0`**（四容器 healthy、切换前活动命令 0／持仓 1、health database/migrations/scheduler 全 true），Web 静态 release **`trade-web-20261129-full-4ecb9c0`** 原子切换（tar sha256 上传前后一致 `f330be8e…`；IP 与 `ba.wow211.com` 双入口 index/JS/CSS 哈希 `81578240…`／`8858210e…`／`4c7ca684…` 与本地单链构建一致）。旧 release `trade-web-20261129-axisbtn-smaller-37839bc` 备份至 `backups/previous-web-market-20261129-full-4ecb9c0` 可回退；旧后端 `integrated-quick-04c31e1` 保留。未推送 GitHub。

## 2026-11-29：精简无引用 app 与数据库保留窗口清理

按瘦身方案（2 核 4G 轻量化运行）执行：移除前端无引用且无路由的 `invites`／`experiences`／`plans`（INSTALLED_APPS、`/v1/experience/`、`/v1/plan/` 路由与目录全删），新增 `market_stream.0007_drop_legacy_apps_tables` 在生产库 DROP 3 张表（删除前 `trading_experience` 8 行已导出备份）。新增 `market_stream/retention.py` 保留窗口清理：K 线按周期保留（1m 7 天…16h 365 天，日线永久，按客户端图表 1500 根上限设定）、图表诊断 7 天、资金投递记录 90 天、过期 JWT 黑名单与 session；scheduler 每日北京时间 03:30 执行 `purge_retention` job，`manage.py purge_retention` 可手动触发，分批删除防锁表。本地验证：`manage.py check` 无问题、`makemigrations --check` 无漂移、退役回归＋scheduler 连接测试（含新 job）8 项通过、清理函数 sqlite 冒烟正常（users.tests 因本地 Redis 未启动环境性失败，与本次改动无关）。带迁移走受控发布：一致性备份（516M 校验通过）→ 新镜像 `migrate --noinput` 应用 0007 → 切换四容器，release **`integrated-quick-3953705`** 已上线 **47.80.22.243（首尔服务器）**，3 表计数 0、迁移记录存在、四容器 healthy、双入口 health 全 true，首次清理执行中，详见 [运维](operations.md)。提交 `3953705` 本地已提交，未推送 GitHub。

## 2026-11-29：信号研究功能彻底删除（目录与数据库表）

按用户要求彻底去掉信号研究：删除 `server/signal_research/` 目录（空包与 0001–0004 历史迁移），新增 `market_stream.0006_drop_signal_research_tables` 迁移，在生产库 DROP 4 张空表（`signal_research_strategy`、`signal_research_sample`、`signal_research_ai_model`、`signal_research_researchaimodelselection`，删除前核对均为 0 行；`researchaimodelselection` 有 FK 引用 `ai_model`，迁移按先删引用方顺序执行，修复提交 `d6ba62f`）。退役守卫测试 `common/test_retired_modules.py` 保留。本地验证：`manage.py check` 无问题、迁移在 sqlite 应用成功、退役回归 4 项通过、`makemigrations --check` 无漂移（market_stream 全量测试因本地 Redis 6387 未启动产生连接类错误，属环境问题与本次改动无关）。带迁移未走快速路径，发布为受控迁移流程：一致性备份 `integrated-before.sql.gz`（516MB 校验通过）→ 新镜像 `migrate --noinput` 应用 0006 → 切换四容器，release **`integrated-quick-d6ba62f`** 已上线 **47.80.22.243（首尔服务器）**，验证研究表计数 0、迁移记录存在、四容器 healthy、health 三项全 true，详见 [运维](operations.md)。提交 `b20f277`＋`d6ba62f` 本地已提交，未推送 GitHub。

## 2026-11-29：删除服务端行情/信号判断→推送触发（保留通知路径）

按用户确认的范围，仅删服务端"行情/信号判断→推送触发"：移除 `market_analysis/trend.py`（SuperTrend+EMA 收盘扫描、`_store_trend_signal` 入库、`enqueue_signal` 调用）、scheduler 的 `trend_signal_scan` job 与 `_trend_signal_scan_job`、以及 `market_analysis` 两个趋势测试；更新 `trading/test_scheduler_connections.py` job 清单。**保留**通知投递路径（`mobile/push.py`、NotificationEvent/Delivery、APNs dispatcher）、iOS 通知管理器与"开启通知"开关、信号历史页（只读旧记录）、交易/仓位通知。此后不再产生新的内部行情/信号推送。`manage.py check` 无问题；`trading.test_scheduler_connections mobile.test_push market_analysis` 22 项通过。发布见 [运维](operations.md)。

## 2026-11-29：Web 顶部交易抽屉与三页签

Web K 线工具栏移除刷新按钮，新增带图标的“交易”按钮和下箭头，自动缩放按钮也补充图标。交易抽屉改为插入工具栏下方的 K 线正常布局区域，展开时向下推移 K 线，不占用工具栏。顶部提供“持仓”“委托”“历史”三个页签，再次点击交易按钮收起。持仓沿用现有实时展示和操作，委托和历史按单行信息列展示，委托复用现有列表接口并支持撤单、追单，历史复用现有历史仓位接口。后端交易逻辑与接口未改动。Web 测试与构建通过。

提交 `3d1f707` 已发布到 **47.80.22.243（首尔服务器）** 的 Web 静态 release `trade-web-20261129-trade-drawer-3d1f707`。IP 与 `ba.wow211.com` 双入口页面和资源返回 200，index/JS/CSS hash 分别为 `a9f3ea13…`、`e5fe82d8…`、`544303b8…`。后端未切换，上一版 `trade-web-20261128-iosrt-22065f2` 保留回滚。

后续提交 `8cf25d7` 修正抽屉布局，将抽屉放入工具栏下方的 K 线正常流，单行化委托／历史信息列，统一操作列位置并为“交易”“自动”补充图标。静态 release 已更新为 `trade-web-20261129-trade-drawer-flow-8cf25d7`，上一版保留回滚。

后续调整统一委托／历史与持仓的单行字体和抽屉高度，最多显示 4 条委托或历史记录，移除抽屉右上角收起按钮，交易箭头按展开状态切换上下方向。该轮本地测试与构建通过，待静态发布。

提交 `26af399` 已发布到静态 release `trade-web-20261129-trade-drawer-rows-26af399`，IP 与 `ba.wow211.com` 双入口资源返回 200，后端保持不变。

## 2026-11-29：Web 交易抽屉历史分页与样式统一

历史页签改为每批读取 10 条，列表支持上下滚动，接近底部时继续请求下一页并追加到当前列表，直到后端 `pagination.has_next` 为 false。修正了前端误读 `has_more` 导致分页永远停止的问题，历史页面也同步使用后端真实分页字段。委托仍最多展示 4 条。持仓、委托和历史共用固定抽屉高度，委托操作列固定在单行末列。委托与历史的交易对改为左侧列表同款的主币种＋缩小 `/USDT` 显示，主币种字号与持仓对齐。后端接口和交易逻辑未改动。

提交 `05ad966` 已推送到 `codex/integrated-ios`，Web 静态 release `trade-web-20261129-trade-drawer-history-05ad966` 已部署到 **47.80.22.243（首尔服务器）**。IP 与 `ba.wow211.com` 双入口的 index/JS/CSS 哈希分别为 `c6efe8efbdb3e3e6`、`7b97002acc79aac2`、`057874dd24bcd9bb`，健康接口 database、migrations、scheduler 均为 true。后端保持上一版，旧 Web release 保留回滚。

## 2026-11-29：Web 交易抽屉侧标记、列标题与历史快照加载

持仓、委托、历史三类列表的多空标记统一为 18px 红绿圆角方块。持仓交易对改为主币种加缩小的 `/usdt`。委托和历史补充与持仓对应的列标题，并保持卡片内容与标题的响应式列布局。

历史加载慢的原因是抽屉原先调用完整历史接口，服务端会同步补查每条历史记录的 Binance 成交和账单，结算刷新也在同一 HTTP 请求内执行，浏览器 15 秒超时后会显示加载失败。抽屉改用已有 `snapshot=local` 路径，先读取本地已入库快照并继续分页，打开列表不再等待交易所补查。后端交易逻辑未改动。

提交 **`95dbd7a`** 已推送到 `codex/integrated-ios`，Web 静态 release `trade-web-20261129-trade-drawer-history-95dbd7a` 已部署到 **47.80.22.243（首尔服务器）**。IP 与 `ba.wow211.com` 双入口的 index/JS/CSS 哈希前 16 位分别为 `6c23189e3fe38ef5`、`87021bda44054f83`、`80462fbd31ef10cc`，健康接口 database、migrations、scheduler 均为 true。上一版 `trade-web-20261129-trade-drawer-history-05ad966` 保留回滚。

提交 **`a8f6f61`** 修正历史标题网格缺少“时间”列导致的错位和换行，标题列现在与历史内容列在桌面、窄屏和移动布局保持一致。Web 静态 release `trade-web-20261129-trade-drawer-history-a8f6f61` 已部署到 **47.80.22.243（首尔服务器）**，IP 与 `ba.wow211.com` 双入口资源返回 200，健康接口继续通过。

## 2026-11-28：Web 静态同步发布

提交 `22065f2` 对应的 Web 静态包已发布到 **47.80.22.243（首尔服务器）** 的 `trade-web-20261128-iosrt-22065f2`，原子切换 `/integrated/market/`。IP 与 `ba.wow211.com` 双入口返回 200，资源 hash 为 index `aec9d54a…`、JS `7ca4ae9b…`、CSS `e0fe3ed4…`，健康检查三项通过。上一版 `trade-web-20261128-linehit-97cda87` 保留回滚。

## 2026-11-28：iOS K 线实时链路改造上线

提交 `253f84b` 已部署到 47.80.22.243（首尔服务器）的后端 release `integrated-quick-253f84b`，四容器 healthy、health 三项通过。iOS 行情页将实时消费拆为控制／K 线／ticker 三条 lane；`MarketRealtimeStore` actor 做 symbol、eventTime 与重复包校验，forming 最新值优先、已收盘桶不被旧 forming 重开；`KlineIngressState` 兼容 `closedSequence` 收盘缺口恢复，旧无 `closedSequence` 包保持严格序列契约；`ChartFrameScheduler` 16ms 合并 forming 帧、收盘/恢复帧立即发布。验证：iOS 27.2 RefreshTest 模拟器编译通过，新增 `MarketRealtimeStoreTests`＋`ChartEngineCoreTests` 183 项 0 失败；Web 测试与构建通过。Web 静态沿用 `trade-web-20261128-linehit-97cda87`。全部提交已推送 GitHub（远程 HEAD 253f84b），客户端未上传 TestFlight、未实机验收。

## 2026-11-28：Web 划线工具命中区放大上线

提交 `97cda87` 已发布到 47.80.22.243（首尔服务器）的 Web 静态入口 `trade-web-20261128-linehit-97cda87`。划线的横／竖线元素零高／零宽，原来只有 1～6px 边框可点，现新增 14px 隐形 `::before` 命中条带，指针靠近线两侧约 6px 内即可选中／拖动，可见线位置不变。内置浏览器注入验证命中范围与事件派发，`npm test`／`npm run build` 通过；IP 与 `ba.wow211.com` 双入口资源一致，health 三项通过。

## 2026-11-28：iOS K 线实时链路全面改造（本地）

iOS 行情页现在将实时消息分为控制、K 线和 ticker 三条独立 lane。新增 `MarketRealtimeStore` actor 负责按交易对去重、forming 最新值优先和旧 ticker 丢弃，K 线仍保留收盘顺序；`closedSequence` 只用于收盘缺口恢复，旧后端没有该字段时继续使用原 sequence 兼容路径。新增 `ChartFrameScheduler` 将 forming 更新按显示刷新周期合并，收盘、指标切换和恢复帧立即提交，避免 ticker 高频更新阻塞 Metal 首帧。

新增 `MarketRealtimeStoreTests` 覆盖旧 K 线／ticker 丢弃、forming 合并语义和收盘序列缺口；该测试与 `ChartEngineCoreTests` 均通过。iOS `build-for-testing` 通过，未上传 TestFlight、未部署客户端或执行真实交易。物理 iPhone、弱网和后台长时间恢复仍需新包验收。

## 2026-11-28：Web 高周期最新 forming K 线缺失修复

提交 `6c50464` 已发布到 47.80.22.243（首尔服务器）的 Web 静态入口。根因是 1m 源 K 线第一次收盘就推进了高周期 `closedThrough`，导致当前 1h 桶后续 forming 更新被过滤。现在只有高周期桶的最后一根源 1m 收盘时才关闭该桶，IP 与 `ba.wow211.com` 双入口资源一致，health 三项通过。

## 2026-11-28：K 线 live Redis 发布分块上线

提交 `87da79d` 已发布到 47.80.22.243（首尔服务器）的 `integrated-quick-87da79d`。live K 线发布拆成每批 32 条，降低全市场 1m 事件批次对选中交易对的等待。Web 静态资源沿用 `trade-web-20261128-realtime-cf8756b`，health 三项通过。

## 2026-11-28：iOS K 线 sequence 兼容修复上线

首轮 Web 实时分流发布后发现 iOS ingress 依赖全局连续 sequence。提交 `cf8756b` 已发布到 47.80.22.243（首尔服务器）的 `integrated-quick-cf8756b`，恢复全局 K 线 sequence 并增加 `closedSequence` 给 Web 缺口恢复使用。Web 静态 release `trade-web-20261128-realtime-cf8756b` 已切换，IP 与 `ba.wow211.com` 双入口资源一致，health 三项通过。

## 2026-11-28：Web 实时行情分流与 ticker 批量发布上线

完整工作区提交 `744fb64` 已发布到 47.80.22.243（首尔服务器）的 `integrated-quick-744fb64`。Web 使用 `market.ticker.batch` 批量 ticker、独立 K 线 WebSocket、K 线优先出站队列和 closed sequence 缺口恢复。静态 release `trade-web-20261128-realtime-744fb64` 已切换，IP 与 `ba.wow211.com` 双入口资源哈希一致，health 三项通过。后续兼容修复保留原 K 线全局 sequence，并增加 `closedSequence`，部署在下一版 release。iOS 仍使用兼容展开的旧 ticker 协议，下一轮单独评估客户端 K 线链路重构。

## 2026-11-28：3 分钟图混入 1 分钟根致蜡烛重合——桶宽改由 intervalSeconds 全集驱动，静默回退删除

用户报 3m K 线重合。根因：`lib/analysisIndicators.ts` 的 `intervalSeconds` 缺 `3m`，`KlineChart` 两处 `intervalSeconds[selectedInterval] ?? 60` 静默按 60 秒取桶；实时层只订阅 1m（`lib/realtime.ts` 固定 `intervals: ["1m"]`，大周期由客户端聚合），于是同一 3m 桶内的 540/600 各成一根，180 秒历史间距右侧接上 60 秒间距＝蜡烛挤叠。修复：新增 `knownIntervals`/`chartIntervals`/`isChartInterval`，`intervalSeconds` 改 `Record<KnownInterval, number>` 并补 `"3m": 180`；`KlineChart` 的 `INTERVALS`/`ChartPreference.interval`/`intervalRef` 收为 `ChartInterval`（`VALID_INTERVALS` 由 `isChartInterval` 取代），两处 `?? 60` 删除；`analysisSnapshot` 的 `indicatorIntervals` 标注 `SourceInterval[]` 去掉冗余断言，`buildIndicatorRow` 参数收为 `KnownInterval`。新增周期漏配秒数自此是编译错误（样例实证 TS2741／TS2322＋TS7053），不再是运行时错桶。测试：`candleMerge.test.ts` 首次走派生路径——9 个图表周期桶宽逐一核对、540/600 同桶只留一根、3m/5m/15m 整桶 1m 只加一根且全部落边界＋时间严格递增、ticker 种子根同边界；`klineChart.test.mjs` 契约锁定新声明并禁止 `?? 60`；把 3m 故意改成 60 后测试报 `3m must map to 180s, got 60`（红灯确认）。`npm test` 全绿、`npm run build`、`tsc --noEmit`、`git diff --check` 通过；`klineCache` 为纯内存，刷新即清无残留脏桶缓存。iOS/鸿蒙用 Swift 枚举 rawValue 无此表，后端 `INTERVAL_MS` 原生含 3m，均不涉及。提交 **`e6d66fc`** 已推送，Web release **`trade-web-20261128-kline3m-e6d66fc`** 已原子切换上线 47.80.22.243（首尔服务器）：双入口 `?cb=` 哈希一致、线上 JS 含 `"3m":180`、health 三项 true、后端不切换（详见运维文档）。本地环境 WSGI 无 WSS，3m 尾根实时观感归线上验收。

## 2026-11-28：收起钮回抽屉内顶栏；面板默认盘面＋按钮换序带图标；自动/手动合并为单开关

`.positions-dock-topbar` 恢复为抽屉首行（居中、`padding:4px 0`，芯片仍 108px），浮动 `bottom:100%` 方案与 `.positions-dock` 的 `position:relative` 一并删除；`pulse-mode-toggle` 改「盘面｜交易」顺序、`insightMode` 默认 `"pulse"`、两钮加 `LayoutDashboard`／`ArrowLeftRight` 13px 图标（`inline-flex`＋gap 5）；`KlineChart` 右上角双按钮组合并为单个 `.view-mode` 按钮，选中＝自动（绿芯片＋resetView）、未选中＝手动（透明描边防漂移），`aria-pressed` 绑定 auto。实测 topbar 距抽屉顶 1px／中线 delta 0／列头在下，默认盘面态 TradePanel hidden，单按钮 37×28 且两态 title/边框正确翻转。契约测试同步（klineChart、tradePanel），`npm test` 全绿、`npm run build` 通过。本地提交 `3b968d4`（未推送）。Web release **`trade-web-20261128-autobtn-3b968d4`** 原子切换上线 47.80.22.243（首尔服务器），index/JS/CSS 哈希 `d49d9a0f…`／`d74c15da…`／`b27473e1…` 与本地单链构建一致，ba＋IP 双入口复核同哈希，health 三项 true；后端不切换，旧 release 保留可回退。

## 2026-11-28：持仓钮加长一倍并移出抽屉；右上角／开仓方式／盘面切换压缩改版

持仓钮 `min-width: 108px`（原约 54px，收起与展开两态同宽、内容居中）；展开态改为 `.positions-dock-open-toggle` 绝对定位 `bottom: 100%`，脱离抽屉落在 K 线／指标附图区，实测钮下缘距持仓区上边缘 1px、与抽屉同中线；topbar 独立行删除。右上角 `.view-mode`／`.indicator-master` 统一 28px 高、11px 字（图标 13px），实测组宽 110→70px、指标钮 67→46px，与右侧图标方块按钮同量级。市价开仓／限价挂单去边框改周期按钮式下划线（`.trade-type-row button.active::after` 2px 绿线），实测 68×29px。右侧面板顶部 MARKET PULSE／“交易”标题删除，`pulse-mode-toggle` 改为整宽“交易｜盘面”二段大按钮（实测 45px 高，选中沿用自动／手动同款绿芯片）；`aside` 改用 aria-label。契约测试同步更新（klineChart、tradePanel），`npm test` 全绿、`npm run build` 通过，Qoder 内置浏览器 720px 视口实测上述几何。本地提交 `333c1fc`（未推送）。Web release **`trade-web-20261128-uicompact-333c1fc`** 原子切换上线 47.80.22.243（首尔服务器），index/JS/CSS 哈希 `389cce6b…`／`125d0be5…`／`e8bc0e99…` 与本地单链构建一致，ba.wow211.com 与 IP 双入口复核同哈希，`/integrated/v1/health` 三项均 true；后端不切换，旧 release `trade-web-20261128-dockcenter3-f263e80` 保留可回退。宽屏桌面排列与四项观感归线上验收。

## 2026-11-28：持仓钮归位状态条（收起）/topbar（展开），关闭整体卸载

状态条渲染 statusbar-dock-toggle（left=workspace 实测中心，ResizeObserver）；PositionsDock !open 返回 null 去除 1px 残留；topbar 保留。实测收起/展开 delta 均 0，dock 残留消失。release dockcenter3-f263e80 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致（66d06ccb/cc61823d/f291175d）。

## 2026-11-28：交易输入框 40→34px；持仓钮 K 线居中（收起贴底边居中、展开抽屉外 topbar 居中）

closed-wrap left:50% bottom:2px；topbar 独立行在 head 上方；head 操作列复原。实测居中<8px、34px、topbar aboveHead。release dockcenter-04a444b 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：工具图标选中态改加粗变绿无背景，悬浮去背景，悬浮去背景

is-active 统一绿字透明底＋svg stroke-width 2.6；hover 无背景。实测 bg 透明/绿/2.6px。release toolactive-fd42c65 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-28：横线右轴价签对齐现价标签（12px/3-6内距/右缘flush/同分档数字格式）

实测与现价芯片同款同高同位。release linetag-f88b458 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-28：画线菜单点选即关、纵向 76px 长图例（11px 字）、粗细1-6/线型实虚点/颜色7色扩充

changeLineStyle 收尾关菜单；options column＋pd-line-sample-lg；LINE_WIDTHS/LINE_STYLES(含dotted)/LINE_COLOR_NAMES。实测 6 档/7 色、点选即关、defaults 同步。release linemenu-fe9b154 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：十字线时间轴标签条（中文周几＋日期＋时分，本站芯片配色，居竖线贴轴）

crosshair 增 time（吸附序号取 data 时间/越界外推）；.kline-crosshair-time bottom:2px translateX(-50%) clamp 78px。实测文本/居中/样式命中。release crosstime-f5e94c8 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：画线可拖动（pointer/grabbing 手形）、编辑条图例化（粗细px/实虚/色块）、设置持久化

lineDrag 入 liveRef；chart-line-tool cursor:pointer＋:active grabbing；三按钮带线段图例与色块；changeLineStyle 写 trade-web-chart-line-defaults，新建继承。实测拖动/持久化/继承/截图全过。release linedrag-758819b 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：收起态持仓钮归位 K 线区右缘（与展开态同 x=右缘4px，状态栏钮删除）

.positions-dock-closed 绝对定位 workspace 右下；实测两态 rightGap 均 4px。release dockalign-42322a8 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：清除全部按钮改用「自动清理」SVG（fill=currentColor 随钮色，替换 Brush）

viewBox 1024、16px；实测 currentColor/钮色一致/Brush 移除/截图目检。release clearicon-14edca2 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-28：持仓钮双位置右端化（展开＝标题行右端不撑宽、收起＝状态栏右端）

head 第9列 pd-op-head 放芯片钮（150px 列内不增列）；状态栏钮仅收起时显示且 right:12px。实测收起12/展开4px、headW=rowW 未变宽、展开时状态栏钮消失。release dockpos2-794e116 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：止盈/平仓改纯加粗文字（止盈#F5B942金黄、平仓绿；无边框底色；hover下划线）

主题 accent-strong 暗色为白故取图表金线同色 #F5B942。实测 700 字重/0 边框/透明底/黄绿字色。release textbtn-6673efd 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：持仓钮回最底状态栏（收起坞零占位）、自动止盈中绿框绿字、两按钮21px、4行预留136px

toggle 回 statusbar 居中绿底芯片；dock 收起不渲染；is-running 绿框无底；按钮 padding 2px；行高 34→预留 136。实测收起 1px、居中、绿框绿字、21px、6 行可见 4。release dockbtn-9c9c2e1 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：持仓钮并入标题行（同水平线）、标题行降高 27px、绿底无描边

删独立顶栏；toggle 入 head 第 9 列（pd-op-head 左右分布）；head 常显；toggle border 0＋green 14% 底绿字。实测同线<8px、headH 27、listH 176。release dockhead2-ea11cf8 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：抽屉固定预留4行（height:176）、芯片与行操作贴右缘（弹性列＋窄屏隐次列＋操作列min150）

窄屏横滚曾把按钮推出右缘（-601px）；改 fr 弹性列、≤900px 隐保证金/市价止盈、操作列 minmax(150px,1.7fr)、padding-right 4。实测 1 笔 listH 176、无横滚、右距 4、无重叠。release dockfit-99f6b04 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：持仓抽屉顶栏右芯片按钮（描边+底色）、列表限高4行内滚、状态栏旧钮移除

顶栏 26px 常显居右芯片；body 表头＋list max-height 176px（4×44）；实测右缘<20px、6 行可见 4、scrollable。release dockhead-c0df2f9 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：持仓坞信息白色（同币种）、浮盈浮亏红绿（补回丢失的 pd-up/pd-down）

行值 color var(--text)、杠杆同白；pd-up green/pd-down red 补回。实测行值=币种白、盈绿亏红。release dockcolor-476d594 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：表单顺序（止损价→止盈策略→止损金额→含手续费）、三预估三行左右、持仓按钮居右

市价/限价同顺序；trade-info 三行 row space-between；pd-actions flex-end（页 footer 原已居右）。实测 orderOk/三行同线左右/坞按钮居右。release formorder-38bc936 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：交易面板隐藏滚动条、分档价位、含手续费勾选条下移、三预估独立区、设置弹窗

insight-panel/pg-scroll 隐藏滚动条（切换宽度不变 705px）；当前价/确认限价止损价 priceScaleFormatter；trade-fee-row 于止损价下、trade-info 于提交钮上；开仓设置 pg-confirm 弹窗（含手续费移主表单）。实测顺序/弹窗/宽度全过。release tradeflow-369ec3d 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：修 wslive 订阅全拒（"*" 混入 kline filters 致后端整条拒绝→两路停刷）

klineSymbols 过滤 "*"（通配仅客户端）；假 WS 实证帧 symbols 全过后端 [A-Z0-9]{2,32} 校验。release wsfix-dfdd04f 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-28：持仓展开钮归位状态栏正中心，删独立条（K 线拿回 24px）

删 .positions-dock-bar；toggle 绝对定位状态栏中心；坞内容展开仍 30%。实测 stage 630→654、居中偏差<20px、bodyH 211 不变。release dockcenter-2411d1b 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：持仓坞居中正下方条＋标题列＋行操作（自动止盈/立即平仓）＋面板同黑

PositionsDock.tsx：内容＋24px 居中条；九列表头；行操作复用持仓页按钮与确认/快照弹窗（TpLevels 共享导出）；盈亏 WS 推算；背景 var(--panel) 与左 rail 同色；展开 30% workspace 高（ResizeObserver）。实测居中/同黑/211px/表头/操作齐全。release dockbar-855b988 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-28：实时层订阅变化不重连（修断续断档）、持仓坞盈亏 WS 实时推算

根因：subscribe 集合变化整条重连→断档。改活连接重发 subscribe 帧；App 订阅仅随登录一次（通配 kline＋ref ticker 列表）；坞盈亏=(WS mark−entry)/entry×名义×方向。假 WS 实证 opens 恒 1/closes 0。release wslive-d58775e 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-28：web 补「止损含手续费」开关（默认不含对齐 iOS，用户批准）

根因：web 硬编码 include_fee:true（iOS 默认 false 带开关）→含手续费分摊使触止损价格亏损<预设。TradePanel 加开关（localStorage 持久化默认 false）、预览/payload/确认文案随开关。实测 250U/2.01%：关 12441.73U／开 11851.90U。release inclfee-6a7d75c 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。旧含手续费单不受影响。

## 2026-11-27：K 线下方持仓坞（状态栏向上展开钮，展开≈两附图高，再点收回）

.positions-dock 收起 0/展开 30%（≈MACD+StochRSI），行含币种/多空/金额/开/现/盈亏/损，10s 轮询，点击行切币；状态栏 ChevronUp/Down 切换。实测 211px 展开、2 行、收回 0、截图。release posdock-eed325a 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：账户止损/策略行＋iOS 口径弹窗（交易复用）、导航芯片降高

AccountDialogs.tsx：StopLossDialog（滑杆/金额盒/当前芯片/三说明/pending 取消/完成横幅/确定禁用未变化）＋StrategyDialog（启用/编辑/删除/新建）＋AccountRow；账户两行开弹窗、新建滚动内联表单；TradePanel 复用；导航 padding 7px（芯片 41px）。实测全链路＋截图。release acctdlg-449f478 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：十字线穿透副图（pane 感知价签）、止损额保存改发 amount 字段

十字线竖线全高、横线/价签取鼠标所在 pane 价格轴（MACD 4dp/Stoch 2dp/主图分档＋pct）；setStopLoss 误发 stop_loss_amount 致后端必填报错，改 { amount: String }。实测副图价签与竖线全高、200 保存成功。release crosspane-0277255 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：横线右轴仿十字线价签、开仓按钮直接市价开多/开空且绿/红

horizontal 线渲染 chart-line-axis-tag（贴右标尺、线色底、分档价格、出主图隐藏）；删 trade-side-row 提示行；submit is-long/is-short（空＝红底白字）。实测价签 rightGap 0、多绿空红、提示行无。release axistag-170c6de 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：信息条去叉、工具条 46px 扁平去双层底、清除改刷子＋二次确认

测量详情仅留删除桶；工具组去边框底色（竖分隔保留）；高 46/周期 14/自动手动 12/指标 14/图标 30；Brush 16 正常色，点击弹确认层（确认/取消）后才 clearSignal。实测全过＋截图。release toolbar3-bbe4a2b 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：收盘水位拒绝迟到 ticker/forming 改写（修倒数第三根形状偏离原生）

三路比对证明服务器聚合==币安==OKX（差≤0.2），偏离只在 web WS 副本：已收盘桶被迟到推送改 close→实体拉长。closedThroughRef 水位：closed 1m 记水位，之后该桶及更旧的非 closed 写入拒绝；切币/周期/刷新重置。契约测试锁定。release closedwm-1e7cf7e 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：持仓标签左移一条宽、浮盈亏盒色按数值、价格线按相对前根收盘稳定着色

base 8+2strip→8+strip；labelColor 与线色分离（盒＝pnl 符号色）；方向参照改前一根收盘（删 prevCloseRef 逐 tick 比较＝红绿闪色根因）。实测 left 68/136、浮盈绿/浮亏红、截图稳定色。release poslabel2-6e0e254 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：尾根种子蜡烛实体恢复有效跨度（修零高度横线＝重合碎烛）

种子根 high/low 仅现价致 open≠close 时实体零高度渲染成 dash。恢复 max/min(前根收盘,现价) 跨度，seeded＋首根 1m 接管保留。单元测试锁定。release seedbody-c63cddf 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：交易侧栏松散规整版式（标签在上、40px 统一控件、行距字号上调）

字段改堆叠（标签上/控件整行），限价/止损/止损金额/止盈策略四控件同高 40px 同宽同圆角；面板 gap 14px；标签 13/输入 14/指标 14/11/提交 15/类型 13/设置 12/Maker 13。computed 与整页截图目检通过。release tradespace-042aaaf 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：测量信息条统一画线编辑条样式、选中互斥

详情条复用 chart-line-editor 容器＋字段改 chart-line-editor-item 芯片（标题加粗/删除红/关闭×）；clearLineSelection 在区域点击、beginHandle、新框落定三处清除画线选中。实测先选横线再点测量：editorGone true、样式 computed 一致、截图同款。release barmutex-f6a5e3d 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：中左滑点最小跨度一根K线、细条命中容错

夹持 60s 不在网格→取整后左右同根、宽塌 8px 贴右线＝"突破变无限长"；最小跨度改 timeGrid().interval（leftX/leftFree/rightX＋sanitizeDraft），命中测试 Math.max(x2,x1+8) 与渲染一致。实测旧细条可选中、拖 500px span 锁 900s。release minspan-3fe6f0d 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：测量工具跨周期三底层缺陷修复（快照闭包/重绘键/整数网格）

切高周期消失＋切回不可拖的根因：监听闭包捕获 data() 快照（改 timeGrid 实时读）、rAF 键缺数据身份（加 length＋首末时间）、logicalToCoordinate 非整数返回 0（timeToX Math.round 到最近根）。实测 1H 下 left=286/width=30、切回可选中可拖。契约测试锁定。release intgrid-7e5d9f1 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。遗留债备案：全局存储跨币种、价格轴 rAF 轮询。

## 2026-11-27：测量工具可移入右侧空白区、中线距边线5%锁死

根因：库 coordinateToTime/timeToIndex 只认有数据的根（空白返回 null／钳末根），拖不进空白。改按周期等差外推 coordinateToLogical↔logicalToCoordinate；clampEntryToEdges 把中线限制在两边线内缩 5% 区间（entryY/leftFree 共用）。实测右柄入空白超末根 26 根、中线精确停上限、整体平移同步。契约测试锁定。release whitesp-d51c50b 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：清除钮纯红垃圾桶图标、信息条统一样式顶部居中、工具栏+20%

清除钮去红底去文字（16px 红垃圾桶，aria-label 保留）；测量详情条（含删除钮）与画线编辑条统一 line-bright 圆角阴影 chip 样式，主图顶部居中（left:50%/top:8px/translateX(-50%)，仅选中显示——右上全量列表是上轮按"未选中不显示"指令移除的）；工具栏 53px 高、字体 16/14px、trigger 35px。实测 computed 全对、topGap=8/dx=0、截图目检通过。release toolstrip-af074b3 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：工具栏合并底框、信息条仅选中、选项条居中、一键清除所有划线工具

四图标（多/空/横/竖）合并单底框＋竖线分隔，右端浅红「一键清除所有划线工具」（clearSignal 清空测量＋画线＋选中态）；删除右上全量卡片列表，测量 stats chip 仅选中显示；测量详情条（补删除钮）与画线编辑条居中主图（50%/50% translate）。实测未选中零信息条、两编辑条 dx=dy=0、清除后图面与存储全空、截图目检通过。契约测试锁定。release toolgroup-cdae754 上线 47.80.22.243（首尔服务器）＋ba 三哈希一致。

## 2026-11-27：桶滚种子根开收盘错位根因修复（mergeBucketKline 重构）

根因：ticker 先种子新桶（open=现价）后真实 1m 只并 high/low/close 不纠正 open→开收盘错位＋实体重叠；种子 high/low 混前根收盘污染 hl2 填充锚→大块重叠区。重构合并为 lib/candleMerge.mergeBucketKline 纯函数：种子 open=前根收盘、high/low=现价、seeded 标记；首根 1m 整体接管 open/high/low；forming 不重复计 volume。单元测试＋浏览器内真实模块序列实证；崩溃段目检归线上（面板隐藏）。release candleopen-cc6f277 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：持仓/历史/委托多空徽标修正（整数 side 0=多 1=空）

根因：后端 side 整数，web 只比字符串 "0" 致全显空。tradeApi 统一 isLongSide（0/long/buy 归一化），三 Row 类型改 number|string，Pages 徽标与 KlineChart 持仓三线盈亏符号共用。替身实测持仓/历史/委托徽标 多/空 正确。契约测试锁定单源。release sidefix-0e82157 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：单击落初始尺寸测量框恢复、非整根时间渲染修复

单击（未拖动）落初始框：宽＝可见根数×18% 整根、高＝主图上下各 15%（RR 1.00）；渲染/命中改 timeToIndex(findNearest)＋logicalToCoordinate，修＋60s 非整根时间 timeToCoordinate null 致工具不渲染、右缘换算进留白 null 两层根因。实测中部/右半单击均落框选中、空头方向正确。契约测试锁定。release chart-lines-v2 上线 47.80.22.243（首尔服务器）＋ba 哈希一致（同源超集含画线工具）。

## 2026-11-27：新增横线／竖线工具与选中编辑条

周期栏后新增横线和竖线图标。点击工具后在主图再次点击即可创建一条对应线，绘制完成后工具自动失焦。选中线条时显示编辑条，可调整线条粗细、实线／虚线、颜色并删除，线条配置保存于浏览器 `localStorage`。Web release `trade-web-20261127-chart-lines-v2` 已部署到 47.80.22.243（首尔服务器），线上入口和 health 检查通过。

## 2026-11-27：十字线永远跟随鼠标（拖柄/拖工具期间不消失）

根因：拖拽起点 preventDefault 后兼容 mousemove 停发，容器 mousemove 驱动的自绘十字线拖拽期间消失。改 window pointermove 驱动＋document mouseleave 清除＋y<0 边界。实测拖柄/整体拖动期间横竖线＋价签在位、松手保留、区外清除。契约测试锁定。release crossdrag-ee0b856 上线 47.80.22.243（首尔服务器）＋ba 哈希一致。

## 2026-11-27：测量工具数据坐标同层锚定、标签字号减半 8px、主图裁剪

PositionTool 存时间+价格锚点（v2 存储键），渲染/拖拽/命中经库坐标换算；rAF 同步环补价格轴变化重排（库无价格轴订阅 API）；surface overflow:hidden 防溢入副图；line span/stats 16→8px、偏移 -22/4。实测横向×2 宽精确加倍、DOM 与库换算误差<0.01px、纵向压窗同比、三柄轴向语义不变、三标签 8px。契约测试改锁数据坐标标记＋8px。release toolanchor-ef0568a 上线 47.80.22.243（首尔服务器）＋ba/IP 哈希一致；含并发会话画线工具同源交付。

## 2026-11-27：止损/止盈/入场 chip 文字加倍 16px、条放大

line span 与 stats 字号 8→16、padding 3/6（chip 3/7 圆角 5）、target/stop 偏移 -32/6。实测 16px/chip 高 28。契约测试锁定。release labelsize-c0364e1 上线首尔＋ba 哈希一致。

## 2026-11-27：四柄最终规格（中左 move 光标＋仅左/中线不带动整体）

leftFree 去 target/stop 随移（仅 left＋entryY）；middle-left cursor move（四向箭头）。实测中左 30/25/0/0、左上仅 target25、右仅 width30。契约测试锁定。release handles2-bd8ab20 上线首尔＋ba 哈希一致。

## 2026-11-27：左柄 z3 解除边线遮挡／拖工具 preventDefault 阻断图表平移

左柄被 left-edge(z2) 遮挡只触发 leftX；柄提 z3 后 leftFree 四向生效。拖工具/绘制时真实 mousedown 启动图表 pan；down 命中分支与 beginHandle preventDefault 阻断兼容鼠标事件。实测左柄纯竖向 24、区内拖拽 +40 且图表视口稳定。契约测试锁定。release dragfix-c59d1eb 上线首尔＋ba 哈希一致。

## 2026-11-27：测量四柄轴向规则（左上/左下上下、右左右、左自由四向）

middle-right 改 rightX；middle-left 新增 leftFree（left＋entryY 联动）；光标 grab 不变箭头。实测四柄轴向位移符合规则。契约测试锁定。release handles-e1218f6 上线首尔＋ba 哈希一致。

## 2026-11-27：右键复制即关／设为止损价直填／右区提示全删

复制后 setClickMenu(null)、删 copied 态；新增"设为止损价"→onStopPrice→App stopPriceRequest{value,at}→TradePanel effect 填 stopInput；TradePanel notice 全链删（state/setNotice/pg-notice）。实测菜单三项/设值/即关/无 notice。契约测试锁定（submitOpen 仅确认按钮一次调用保 UNKNOWN 不重发）。release ctxstop-ec03da3 上线首尔＋ba 哈希一致。

## 2026-11-27：十字线中点跳变（自绘 round 替代库 ceil）

库 coordinateToIndex ceil＝到中心才跳；隐藏库十字线，容器 mousemove 自绘：coordinateToLogical→round→logicalToCoordinate 吸附中心＋竖/横虚线＋价格/百分比标签；mouseleave 清除。实测中点两侧分别吸附前/后根。契约测试锁定。release crosssnap-b8c1e54 上线首尔＋ba 哈希一致。

## 2026-11-27：favicon 与页头/门禁 logo 换用 iOS AppIcon

AppIcon-1024.png → public/favicon.png；index.html icon/apple-touch-icon；brand-glyph/account-page-glyph 三菱形改 img（26/34px 圆角）；旧 glyph CSS 删。实测 loaded 1024。release icon-acb6224 上线首尔＋线上 favicon 200＋哈希一致。

## 2026-11-27：测量选中仅区内／区外取消／去空态提示与悬停选中

window down 命中区间才 setSelectedId＋moveDrag，否则 setSelectedId(null)；interactive=selected（删 hoveredId 悬停手柄）；删 position-tool-empty JSX/CSS。实测区内 4 柄/区外 0 柄/空态无。契约测试锁定。release select-d30ee61 上线首尔＋ba 哈希一致。

## 2026-11-27：中线 chip 右端绿底白字（含入场/RR/浮盈亏、去多空字）＋中线柄上下移

stats chip right:0/translateY(-100%-2px)/绿底白字/圆角4/单行紧凑常显；入场 span 删除；target/stop span 绿/红底白字圆角3；middle-left/right 柄改 entryY（上下移中线），宽度调整保留左右边线。实测 chip 右对齐/线上/配色/无方向字、entry 移动 30px。契约测试锁定。release chip-3ea09da 上线首尔＋ba 哈希一致。

## 2026-11-27：测量工具区保留十字线（覆盖层 pointer-events:none＋window 指针监听）

覆盖层拦截鼠标致库十字线消失；合成转发不可靠（库 mouseenter 后才订阅 mousemove、挂 topCanvas）。改 surface/drawing pointer-events:none，真实事件直达图表；工具拖拽/绘制改 window pointerdown/move/up＋命中测试（liveRef 镜像）；手柄/边/线 auto。实测悬停/拖拽十字线 true、平移 40px。契约测试锁定。release crosshair-2ebd87b 上线首尔＋ba 哈希一致。

## 2026-11-27：测量工具中面板置分割线上方＋拖拽柄减半

.position-tool-stats transform 改 translate(-50%,calc(-100% - 4px))（不再压盈亏分割线）；resize-handle 22→11px、border 1.5、radius 3、offset -5.5。实测面板底 318≤分割线 322、柄 11×11。契约测试锁定。release postool-ed9da75 上线首尔＋ba 哈希一致。

## 2026-11-27：多空测量工具改为本地缓存与可平移绘制

多头／空头按钮移动到周期栏后方并改为图标，移除“交易测量”标题和设置按钮。新建测量区域设有最小高度，止盈／止损以入场线为中心初始保持 1:1，三条水平线显示抓手光标，测量区域支持上下左右拖动。测量状态改存浏览器 `localStorage`，删除 Web 账号设置中的 `positionTools` 字段和对应后端校验，避免记录用户数据。Web release `trade-web-20261127-local-b74be41` 与后端 release `integrated-quick-b74be41` 已部署到 47.80.22.243（首尔服务器）。

随后增加测量框编辑态。选中图形时显示四个圆角拖拽点，四条边均可调整，悬停或选中才显示方向和浮动盈亏，未交互时只显示 RR。止盈／止损标签移除百分比。Web release `trade-web-20261127-resize-fce2cb6` 已部署到 47.80.22.243（首尔服务器）。

## 2026-11-27：精简稳固批次（删游客/死代码/fee 单源/workers2/模式头）

用户授权自决架构推进。Web：游客入口与 guest 概念全删（server 本无 guest，共享账号登录生产 400 实证）；CompactIndicatorStrip 死链删；REST 显式 X-Trading-Mode ordinary。Server：common/fees.py 单源 TOTAL_FEE_RATE（trading/positions 导入＋内联字面量收敛）；uvicorn workers 2（饱和证据触发既有审查 P2）。web 测试全绿＋build；server 849 例定向复核。release lean-85bc0dc 上线首尔＋ba 哈希一致、游客 0 命中。

## 2026-11-27：接入 trade-web 新版多空测量工具

当前整合 Web 前端接入 `PositionToolOverlay`、`lib/positionTools` 和持久化设置面板，复用现有 `KlineChart` 主图容器。新版支持多头／空头绘制、入场／止盈／止损拖动、RR、数量、风险和浮动盈亏计算，测量对象通过 iOS 账号体系的 `positionTools` 偏好保存。当前 Django Web 设置接口增加对应字段校验和大小、数量、数值范围限制。旧 `KlineChart` 内的做多、做空、斐波那契测量状态、工具栏按钮、覆盖层和右键清除入口已删除。新增 positionTools 计算、前端契约和后端设置测试。部署前完成 Web `npm test`、`npm run build`、Django `web` 测试和 `git diff --check`。

## 2026-11-27：历史卡开平仓时间左下＋全量提交 b342a82

.pg-card footer.pg-times 提 specificity 覆盖 align-items:center → column/flex-start/justify-end＝左下。release histleft-b342a82 上线首尔＋ba 哈希一致。用户指令全量提交 b342a82（18 文件 732+/64-），未推送。

## 2026-11-27：导航芯片加高至近顶栏／去全部列表编号／币名 700＋USDT 9px

main-nav stretch＋4px 0、nav-item height:100%（芯片=栏高-8）；market-rank markup＋CSS 全删（所有筛选组）；.market-name strong 700、span 9px/500 muted。实测 bar56/chip47/ranks0/700/9px。契约测试锁定。release navlist-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：tiny 价格右轴无价格＝精度 4 位＋minMove 过粗，分档 8/6 位＋动态 minMove

lib/priceFormat：formatter <1e-4→8、<0.01→6、<1→4、<100→3、<1e4→2、else 1；minMoveFor 1e-8/1e-6/1e-4。renderData 全量按尾根量级 applyOptions 主图系列 priceFormat；持仓/测量/fib 标签改 formatter。priceFormat.test.ts 七组断言；stub 0.00012 实测 minMove=1e-6。release tinyprice-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：交易面板四项 UI（标签单行／粘贴图标入框／报错底部／整行可关闭）

.trade-field>span:first-child flex:none nowrap；粘贴改 ClipboardPaste 图标 absolute 输入框内 right6（同金额箭头位）；notice 移面板末（settings 块后）＋pg-notice-close 右上关闭。实测 nowrap/iconInWrap/rightGap6/notice isLast/close 生效/粘贴联动。契约测试锁定。release panelui-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：复制＝鼠标横线价／止损价输入框右加粘贴

clickMenu 增 price（contextmenu 时 coordinateToPrice(cursorY)）；copyCurrentPrice 用 menu.price 回退尾根；lib/priceClipboard 会话共享 set/get；TradePanel 止损 input 右「粘贴」按钮填入共享值＋重置 attemptKey＋notice。闭环实测 input=复制值＋提示。契约测试锁定。release paste-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：做多/做空/斐波那契三测量工具（TV 对齐）＋周期栏图标

MeasureDraw{kind,t1,p1,t2,p2}；setTool 激活期禁 handleScroll/handleScale；pointerdown/move/up  draft→commit（t 异且 p 异）；renderMeasure：多/空＝entry/stop/target(RR2) 线＋红/绿 zone＋中文标签（开仓/止损-%/止盈+% RR2）；fib 七档线＋价格标签；覆盖层 .measure-layer z2 pointer-events none；drawTick 于 onRange/resize/tail 触发重算；右键菜单「清除测量」。工具栏 toolbar-left divider 后三图标（aria-label 做多测量/做空测量/斐波那契测量）active 绿芯片。合成拖拽实测 RR 数值自洽（3.81→7.62）、fib 7 档、清除归零。契约测试锁定。release measure-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：切币空白第五层根因＝autoScale 冻结旧币价格窗，切币 effect 恢复

线索"点手动→自动即出图"指向 resetView 的 autoScale 恢复。手动竖拖/轴缩放 setAutoScale(false) 冻结旧币窗；切币只换数据不恢复→新币蜡烛窗外＝空白。修：数据 effect 内 panes.forEach priceScale("right",i).applyOptions({autoScale:true})。DEV-only __chart 钩子实证冻结(0.0014 级)→切 XMR 恢复(436–529)；生产 grep __chart=0。契约测试锁定≥2 处 autoScale 恢复。release autoscale-94b3ee3 上线首尔＋ba 哈希一致。五层根因闭环。

## 2026-11-27：菜单改右键触发／竖排／屏蔽原生右键

删左键开菜单（downAt 移除）；contextmenu preventDefault＋setClickMenu(clamp 130×76)；左键 down 仅关菜单；.kline-click-menu column＋按钮左对齐满宽。合成事件实测左键不开/右键 prevented＋column＋两按钮。契约测试锁定。release ctxmenu-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：切币挂起第四层根因＝同步单线程队列 hang，12s 超时退避重试；三框右移两条款

生产 api uvicorn 1 worker＋thread_sensitive 同步单线程：冷币补页占线程→后续 klines 请求挂起不返回（非空表），蒙层长转＝"加载不出来"。fetchHistory 每 attempt Promise.race 12s guard，超时/瞬断退避重试≤6 保留蒙层；guard settle 清计时器。三框 base=8+2*strip、pnl=base+strip+8、tp 1/6。stub 实测 AKE hang→veil→retry→ready；偏移 156/238。契约测试锁定。release hangretry-94b3ee3 上线首尔＋ba 哈希一致。后端线程模型未动（扩容另议）。

## 2026-11-27：MACD DIF 压 DEA／Stoch 绿 K 压紫 D／方框贴左缘＋浮盈亏条宽右移

系列添加顺序决定绘制层级：DEA 先/DIF 后、D 先/K 后。layoutPosLabels：entry/stop left=8；pnl left=8+strip(entry/stop offsetWidth 实测, fallback 64)+8；tp 保持 round(w/6)。stub 实测 8/8/90/82 @entryW74。契约测试锁定 indexOf 线序与偏移公式。release lineorder-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：持仓方框分组偏移（开仓/止损 1/8，浮盈亏/止盈 1/6）

layoutPosLabels 按 key 分组：entry/stop → round(w/8)，其余 → round(w/6)，错开避免方框重叠。stub 实测 62/82 @w492。契约测试锁定。release labeloffset-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：刷新＝完整重置／点击图面菜单（刷新＋复制当前价格）

refreshChart 成功后 resetView()（auto 模式＋autoScale＋autoRange），空表 error；修复手动缩放后刷新不复位。点击菜单：mount effect pointerdown 记录 downAt＋关旧菜单，pointermove 位移>5 关菜单（拖拽不弹），pointerup 位移≤5 且非菜单内→setClickMenu(clamp 坐标)；菜单 React 节点渲染于 kline-container 内（z6）；刷新按钮调 refreshChart；复制按钮 copyCurrentPrice（尾根 close→priceScaleFormatter；clipboard→execCommand 回退；ok 才显示已复制）。契约测试锁定 resetView 双调用与菜单文案。合成指针实测菜单定位=点击坐标。release clickmenu-94b3ee3 上线首尔＋ba 哈希一致；复制成功归线上验收。

## 2026-11-27：持仓线方框左 1/6／现价涨跌色／挂止盈单画线

syncPositionLines 重构：desired Map（entry/stop/pnl/tp-*）驱动 createPriceLine（axisLabelVisible:false）＋DOM 方框层；方框 left=containerWidth/6、top=priceToCoordinate(labelPriceRefs 价格)，layoutPosLabels 在 tail/全量/resize/onRange 调用；现价色=tickDir（close vs prevClose，首帧基线=前一根收盘）；止盈单来自 tradeApi.orders(1) 过滤 kind.endsWith("take_profit")&&can_cancel，逐单绿虚线＋L{n} 方框，撤单即移除。清理 removePriceLine＋el.remove＋maps 重置。stub 实测五方框 left=1/6、文案颜色正确；y 序隐藏面板不可判归线上。release poslabel-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-27：切币空白深查＝冷币空表(historyPending)无重试，退避重试修复

后端 load_history 冷币首请求同步补页失败/锁竞争时回 items:[]＋historyPending:true 异步修复；前端旧逻辑空表当成功→撤蒙层永久空白＋prefetch 缓存空快照。修：fetchHistory(attemptNo) 空表保留蒙层退避重试 1.2s×(n+1)≤6 次超限 error；空表不 putCachedKlines；prefetch 空表不入缓存；cleanup clearTimeout。stub 实测两次空表蒙层保留、第三次出图。契约测试锁定。release emptyretry-94b3ee3 上线首尔＋ba 哈希一致。切币链路三层根因（跨币污染世代令牌／尾根桶守卫／冷币空表重试）齐备。

## 2026-11-27：持仓卡 footer 重排＋K线开仓/止损/浮盈亏三线

Pages：删 pg-tp-module 与「止盈」标题；pg-tp-btn（11px、padding 5/10、muted）入 footer 左于 pg-close-btn。KlineChart：syncPositionLines(row, liveClose) 用 createPriceLine 画开仓（#3179F5 虚线＋轴框「开仓 价」）、止损（#F63C55 虚线＋轴框「止损 -亏损U」，亏损=notional×|entry-stop|/entry）、现价浮盈亏（点线＋轴框「浮盈/浮亏 ±U」，(close-entry)/entry×notional×方向）；tail 与全量 renderData 均刷新；symbol effect 5s 轮询 tradeApi.positions 过滤本币；清理 removePriceLine＋挂载重置 refs。side 语义同 Pages isLong（0/long/BUY）。契约测试锁定。release poslines-94b3ee3 上线首尔＋ba 哈希一致；观感待线上验收。

## 2026-11-27：自动视图右侧留白 1/5（最新根落 80% 视口）

用户期望自动复位后右侧留 1/5 空白而非顶满。autoRange：from=max(0,last-0.8*bars+0.5)、to=last+0.2*bars-0.5（bars=autoVisibleBars），跨度不变保密度；三处自动复位统一。测试含 fraction=0.8 与 span=bars 数值自检。release rightgap-94b3ee3 上线首尔＋ba 哈希一致；观感待线上验收。

## 2026-11-27：最新K线开收盘对不上＝ticker 改写已收盘根，桶守卫修复

mergeTicker(candles, price, bucketTime)：bucketTime= floor(eventTime/1000/width)*width；桶<尾根忽略、桶>尾根种子新根、桶=尾根才合成 close/high/low——桶滚间隙不再污染上一收盘根。KlineChart 聚合 volume 改 `event.closed ? last.volume+incoming.volume : last.volume`（forming 1m 不重复累加）。tests/candleMerge.test.ts 五组确定性断言入 runner；chartIndicators 旧 mergeTicker 调用补桶参；契约测试锁定桶守卫与成交量语义。release tailfix-94b3ee3 上线首尔＋ba 哈希一致；尾根实时观感待线上验收（本地无 WSS）。

## 2026-11-27：切币K线空白根因＝历史补载跨币污染缓存，世代令牌修复

loadOlder await 期间切币 → 旧币 older 批次 prepend 进新币 candlesRef 并写新币缓存 → 价格域混合压平蜡烛＝"完全加载不出来"，污染缓存令回切持续复现。修：loadGenRef（数据 effect/refreshChart +1），loadOlder 捕获 gen，await 后 `gen !== loadGenRef.current || symbolRef.current !== symbol` 即 return 丢弃。契约测试锁定。本地冒烟多币切币收敛 ready；冷门币冷 fetch 延迟属后端侧（SWR/预热 majors），与本竞态无关。release switchfix-94b3ee3 上线首尔＋ba 哈希一致；污染复现与修复效果待线上验收（隐藏面板不可驱动滚动/缩放）。

## 2026-11-27：持仓卡止盈模块／自动止盈策略弹窗／平仓绿色右下角／保证金弹窗／计数反色

参考外部 holdings 卡（自动止盈中/添加自动止盈语义）但仅只读展示：PositionRow 增 strategy_name/strategy_config（服务端 /v1/position/list 已带快照）；卡内 pg-tp-module「止盈」＋pg-tp-btn「自动止盈」（strategy_status===1 时「自动止盈中」is-running 绿芯片）→ TpLevels 弹窗逐档 L{n}/止盈RR/减仓%/止损类型（none/fixedRR/absoluteRR）；未绑定展示 activeStrategy 或引导。footer justify-content:flex-end；pg-close-btn 实底 var(--green) 深字（浅色白字）。pg-margin 改 button→保证金详情弹窗（margin 四字段＋liquidation_reached 警示）。.nav-item.active .nav-pos-count 反色＝color-mix(text 92%) 底＋green 字。契约测试锁定。本地 stub 实测反色/绿平仓/两弹窗全正确；未触发真实资金操作。release tpcard-94b3ee3 上线首尔＋ba 哈希一致。

## 2026-11-26：右侧价格标尺鼠标拖拽缩放恢复

ux4 误关 axisPressedMouseMove 致价格轴缩放消失。恢复 true（两模式）；图面拖动不缩放语义不变（pane drag 走 handleScroll）；手动竖向平移 onPointerDown 增守卫：clientX 落在 container 宽−右轴宽 之外即 return，轴区交还库缩放。测试断言改锁。release axiszoom-af642f7 上线首尔＋ba 哈希一致；轴拖拽手感待线上验收。

## 2026-11-26：主导航按钮长度恢复（拉伸半宽）

ux4 对齐改动误将 .main-nav 改 width:auto/flex:0 0 auto、.nav-item flex:0 0 auto → 选项按钮缩为自然宽，用户否决。恢复 ux3 规格：width clamp(320px,(100vw-480px)/2,860px)＋justify-content:space-between、.nav-item flex:1 居中；App 对齐 marginLeft 保留（首项仍与 K 线左缘对齐）。契约测试锁定拉伸规格。release navlen-af642f7 上线首尔＋ba 哈希一致。

## 2026-11-26：手动全向拖拽不缩放／历史左滚补载／列表 WS 持续刷新／字号升级／导航对齐与整行绿条

① 手动：pointerdown(button0)+pointermove 经 priceScale("right",0).setAutoScale(false)+setVisibleRange(start±dy*pricePerPx) 竖向平移，与库横向 pressedMouseMove 合成全向拖拽；manual handleScale.axisPressedMouseMove=false 保证拖动不缩放；pointerup 结束；切自动 resetView 恢复 autoScale。② 历史：subscribeVisibleLogicalRangeChange from<24 → loadOlder（getKlines beforeOpenTime=首根 time*1000，300/页，<300 停，上限 3000），prepend 后 renderData(preserveView=true)＋logical range +fresh.length 保持视口；symbol/interval/hasMore/loading refs 防并发与跨币串载。③ 列表刷新：BinanceStream 第四参 tickerSymbols；App 订阅 markets.all 全符号，ticker 入 pendingTickersRef，500ms interval 批 setMarkets；币安侧零新增负载（collector 单 !ticker@arr）。④ view-mode 12px、indicator-master 13px。⑤ App useLayoutEffect 实测 chart-workspace.left−nav.left 补 marginLeft（ResizeObserver+resize，<920 归零）；.main-nav flex-start 自然宽；.market-row.selected 整行 color-mix(green 26%)；.market-tabs button.active 绿描边+12% 底+600。契约测试锁定；本地 DOM 核对字号/芯片通过；对齐/拖拽/补载/WS 因隐藏面板视口 0 归线上验收。release ux4-2dd326e 上线首尔＋ba 哈希一致。

## 2026-11-26：图表自动/手动拖拽语义／去重置／交易面板跳转／卡片涨跌右上／导航去框底

① handleScroll/handleScale 按模式：自动 pressedMouseMove+mouseWheel+horzTouchDrag 开、vertTouchDrag 与价格轴 axisPressedMouseMove.price 关；手动全开；手动→自动 resetView 复位＋各 pane priceScale autoScale:true；删重置按钮与 wheel/pointermove 切手动监听（模式仅按钮切换）。② TradePanel：市价/限价 active 绿描边圆角芯片；止损价空→按钮「输入止损价」；止损金额=.trade-field input 同款框体＋ChevronRight→onNavigate("stop-loss")；删 adjusting 滑杆条/saveRisk；止盈策略行 trade-strategy-link→onNavigate("strategy")；开仓设置按钮移提交按钮下方 width:100% 更矮。App accountFocus{kind,at}→AccountPage focus+ready scrollIntoView；账户页 id=account-stop-loss/account-strategy、滑杆 step 1。③ price-card-top 币种左＋涨跌两行右对齐，下 label＋number。④ 主导航 clamp(320,(100vw-480)/2,860)、nowrap、容器 transparent/0 边/0 padding。契约测试全锁定；浏览器实测两跳转视口命中、重置消失、芯片/框体/文案 computed 正确。release ux3-04c6d13 与并行 connfix 同源同哈希上线。连接中断根因（ba 默认 server 回归＋WS subprotocol 鉴权忽略）由并行会话修复并部署后端 04c6d13，本轮复核线上状态正常。

## 2026-11-26：修复 iOS TLS 回归与 web WS subprotocol 鉴权（连接中断根因）

深度检查定位两个根因：① 新增 ba.wow211.com server block 后成为 443 默认 server，IP 直连（iOS）拿到域名证书→TLS 校验失败→"K线加载失败/连接中断"（加域名时引入的回归）。修：IP server 标记 `default_server`（80/443），IP 连接恢复 IP 证书。② web 的 bearer subprotocol 在 ASGI 位于 `scope["subprotocols"]`，后端只读 headers→web WS 永远 403（既有 bug，非本次改坏）。修：`websocket.py` 将 scope subprotocols 合并进 headers 供鉴权。服务器内直连验证：Authorization 头与 subprotocol 均 101；经 nginx 复测 subprotocol 通过。iOS 与 web 连接恢复。

## 2026-11-26：价格卡片三段式修正／涨跌右置／防溢出

用户否决并行会话的横排（币种左、价格右上）：右列数字超出卡片框体。按用户口径重排为竖三段：① 币种（13px/600）② 「当前价格」9px 弱标 ③ 价格数字行——数字左、增减数值＋百分比竖排右置（baseline 对齐、space-between）。防溢出组合：.price-card 块级；.price-card-row flex＋gap 8；数字 white-space:nowrap＋min-width:0（clamp 22–30px 保留）；涨跌列 flex:none＋nowrap。浏览器压测 296/260/232px 卡宽 row 无内部溢出、涨跌确在数字右侧；BTC 六位数价格解析核算 30px 上限亦在 268px 内宽内。契约测试改锁 price-card-row/label、禁 price-card-right/24H。并发同期演进：TradePanel 限价单（limit-create）、切换按钮标签改显示目标态、Pages 策略编辑在制品瞬时撕裂构建一次（其会话自行修复）；tradePanel 断言对齐演进后调用与文案，安全语义断言保留。release trade-web-20261126-pricecard2-3e1949b 上线首尔＋ba 域名哈希一致。

## 2026-11-26：工具栏按钮归位／自动手动圆角选中框

① 重置按钮从顶栏 portal 移入图表工具栏 toolbar-right 首位（自动/手动左侧）；insight-toggle（向右拓展 K 线）从顶栏移到「指标」右侧；KlineChart 删除 actionsContainer prop 与 createPortal，App 删除 chart-actions 容器与状态、account.css 删除 .chart-actions 规则。② 自动/手动选中态由纯绿字改圆角矩形芯片：基础按钮 1px 透明描边＋5px 圆角（防选中漂移），选中绿描边＋color-mix 12% 绿底＋绿字 600。契约测试锁定顺序与芯片样式。浏览器实测（本地隔离库验收户）：toolbar-right 顺序 重置/自动手动/指标/insight-toggle，选中框 border rgb(0,168,143)、radius 5px、12% 底；拓展按钮新位置收放面板正常。release trade-web-20261126-toolbar-3e1949b 上线首尔哈希一致；tt.wow211.com 验证时 DNS NXDOMAIN（记录缺失，服务器 SNI 自核正常），待用户恢复 A 记录。

## 2026-11-26：tt.wow211.com 域名接入＋盘面速览「交易/盘面」切换与开仓面板 v1

① 域名：nginx 新增 tt-wow211 server block（80 ACME＋301、443 复用 integrated snippet、根 308 到 /integrated/market/），certbot webroot 签 LE ECDSA 证书，续签单元改全量 renew；Django ALLOWED_HOSTS 加域名（server.env 备份后重建 api/market 容器）。② 盘面速览标题右侧切换按钮：默认「交易」、切换后「盘面」；交易态隐藏脉冲内容（hidden 保留状态不卸载）。③ TradePanel v1 复刻 iOS USDTEntryDraft：方向自动（止损<现价=多）、名义仓位=止损额/(ratio+0.001)、手续费=名义×0.001、回撤%=ratio×100；止损价手输、止损金额点击出 50–300 步长1 滑杆保存（/v1/account/stop-loss）；展示当前价/预估仓位/手续费/回撤/止盈策略名；开仓 payload 带 strategy 三件套（/v1/strategy/list is_active，未启用禁开并提示），action=open 走 /api/commands，幂等键每次开仓意图生成、重试复用、参数变作废；二次确认弹窗列全字段；UNKNOWN 不自动重发提示持仓页核对；游客禁交易。契约测试 tests/tradePanel.test.mjs 入 runner。浏览器核对计算与 iOS 手算一致、滑杆/切换/禁开正确；未真实下单。release trade-web-20261126-trade2-3b0207c 上线首尔（含域名入口）哈希一致。并发会话重建共享 dist 曾致首次上传错包，已改单链 build→上传→切换并标记复核。

## 2026-11-26：主导航加宽去闪烁／历史时间左下堆叠／十字线右价框百分比

① 主导航加宽（gap 6/padding 4、item padding 8x18/13px），并移除 `.nav-item` 的 color/background transition——切换时上一个选中项不再淡出闪烁；active 配色按主题（深绿底深字／浅深绿底白字）。② 历史持仓卡片开/平仓时间改左下角上下堆叠。③ K 线十字线右侧价格框：隐藏库自带横轴标签，自绘 overlay 显示十字线价格＋其下「距当前价百分比」，正绿负红带加减号（`subscribeCrosshairMove`+`coordinateToPrice`，仅主图 pane 显示）。合成事件无法驱动图表十字线，该项待线上真实鼠标验收。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：价格卡片重排（价格右上／涨跌后置上下／去 24H）

价格卡片改为单行：左侧币种名，右侧当前价格（右上角），涨跌额度与百分比置于价格后方并上下堆叠；移除无用的「24H」与冗余「当前价格」标签。浏览器实测 SOL 卡片：71.10 右上、+3.3902／+5.01% 上下后置。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：网格更细／副图左上角名称参数图例／价格卡片三段式

① 网格线视觉变细：lightweight-charts 网格无宽度参数，改低对比色 rgba(240,244,250,0.045)（深）／rgba(24,26,32,0.045)（浅）；MACD 零轴不随网格变淡，THEMES 增 zero 色保留原 #333B47／#EAECEF。② 副图 TradingView 式图例：renderData 内经 `pane.getHTMLElement()` 取 pane 画布 relative 容器（**返回值为 tr，直接挂绝对定位 div 会跑到图表顶部**，已踩坑修正），左上角 8/4px 挂 `.pane-legend`：`MACD(fast,slow,signal)`／`StochRSI(rsi,stoch,k,d)`，随设置联动、禁用 display:none、卸载清理。DOM 核对两图例 offset(8,4) 于各自 pane 内。③ 价格卡片：头部左币种（13px/600）右 24H，其下"当前价格"9px 弱标，再下大号数字（margin-top 4），涨跌行保留；删 price-card-symbol。契约测试新增图例/网格/卡片断言。`npm test`／`build` 通过；release `trade-web-20261126-legend-ffaa1e6` 上线 47.80.22.243（首尔服务器）哈希一致；视觉待用户线上验收。

## 2026-11-26：切币加载半透明浅白灰蒙层＋动画，不清空旧图

用户要求切币不要直接清空下方内容。原 `.kline-loading` 为不透明 `var(--chart-surface)` 底，视觉上等于清空旧图。改：深色 `rgba(240,243,247,0.1)`／浅色 `rgba(255,255,255,0.6)` 半透明浅白灰 veil＋`backdrop-filter: blur(2px)`＋`kline-veil .18s` 淡入；iOS 四竖条动画保留；`pointer-events: none` 不挡旧图交互。数据流不变：旧系列数据保留到新币 `setData`，成功即撤蒙层显示新图；SWR 缓存命中仍瞬时切币无蒙层。契约测试新增 veil 断言。探针元素核对双主题背景/模糊/动画参数。`npm test`／`build` 通过；release `trade-web-20261126-veil-ffaa1e6` 上线 47.80.22.243（首尔服务器）哈希一致；切币观感待用户线上验收。

## 2026-11-26：周期选中绿色短下划线＋加粗／自动手动绿色

主导航已用实底胶囊，周期选中态须区分：`.timeframe.active` 去 `#2DBD85` 实底（含浅色覆盖），改 `color: var(--text)`＋600＋`::after` 绿色短下划线（left/right 13px＝文字宽、2px、`var(--green)`，深浅主题各自绿）。`.view-mode button.active`（自动/手动）改 `var(--green)`＋600＋透明底。契约测试锁定下划线模式与绿色自动/手动。DOM 核对：深色下划线 #00a88f／浅色 #11765e，周期透明底加粗，自动绿色。`npm test`／`build` 通过；release `trade-web-20261126-tfline-ffaa1e6` 上线 47.80.22.243（首尔服务器）哈希一致；视觉待用户线上验收。

## 2026-11-26：主导航换胶囊分段样式／去编号／新顺序／账户去色系开关

用户嫌原导航（透明底＋细下划线＋01–06 编号）丑、不够突出。改：① 导航整体为圆角容器分段组（`var(--panel)` 底＋1px 边），每项 14px/600 胶囊 chip，选中实底 `#2DBD85` 深字（浅色 `#186a4e` 白字，与周期选中态同款），LIVE 徽标在选中态自适应反色；② 去掉 `nav-index` 编号，顺序按用户指定 行情／信号／引擎／持仓／历史／账户；③ 信号/引擎空态去掉 MODULE 05/06 编号眉题；④ 账户页删除颜色模式行与 `theme/onToggleTheme` props（外层顶栏主题切换保留）。响应式 700px 规则同步去 nav-index 引用。契约测试新增顺序／去编号／账户无色系断言。浏览器 DOM 核对深浅两主题选中对比与账户页结构。`npm test`／`build` 通过；release `trade-web-20261126-nav-ffaa1e6` 上线 47.80.22.243（首尔服务器）哈希一致；视觉待用户线上验收。

## 2026-11-26：撑压线尾部断线根因修复＋价格卡片币种名称

用户截图尾部几根 K 线"有填充、无撑压线"。根因：lightweight-charts v5 自定义系列 `update` 传入的 `visibleRange` 是 **bars 数组下标**（不含头部空白根），撑压线系列却存**逻辑序号**（`bar.time`，含 Supertrend 预热 9 根空白偏移）做 `a.index > range.to + 1` 右侧裁剪，尾部最新 9 根被误判屏外跳过；填充带绘制时直读 `getVisibleLogicalRange()`（逻辑语义一致）故尾部填充正常。修复对齐填充带 proven 模式：`SupertrendLineConfig` 增加 `visibleRange` 实时读取器（KlineChart 接 `liveRange`），绘制裁剪与 `visiblePriceRange` 改用实时逻辑范围；update 兜底范围按 `data.bars` 下标→逻辑序号换算。复现页（同渲染模块＋仪表化 update/draw＋canvas 像素探针）修复前尾部 9 根全缺、修复后 9 场景（自动／缩放右留白／左拖／tick／rollover／缩容／右拖空白／全量）屏内尾部全部有线；契约测试新增回归断言。盘面速览价格卡片现价前加币种名称（`price-card-symbol`，.55em 弱化），数字字号 clamp(25,2.2vw,34)→clamp(27,2.4vw,36)，DOM 核对同基线不溢出。`npm test`／`build` 通过；Web release `trade-web-20261126-sttail-ffaa1e6` 已上线 47.80.22.243（首尔服务器），哈希一致；视觉待用户线上验收。

## 2026-11-26：切币加载改 iOS 竖条动画＋顶部持仓／历史／账户标签

① 切币加载遮罩弃用圆形转圈，改 iOS `BinanceKlineLoadingIndicator` 同款：4 根底部对齐强调色竖条、正弦 smoothstep 波动、周期 .72s、逐条相位差、不透明背景盖住旧图。② 顶部导航新增 持仓／历史／账户 三标签（`Pages.tsx`＋`lib/tradeApi.ts` 走 `/v1` JWT）：持仓=列表+保证金率徽标+5s 刷新+立即平仓（confirm＋`/api/commands` position-close＋幂等键＋轮询）+未绑定/空态；历史=历史仓位/委托双 tab+全部/一天/三天/一周过滤+加载更多；账户=合约余额/今日盈亏/钱包/API 绑定/单笔止损额滑杆保存/颜色模式/退出。vite dev 补 `/v1` 代理。浏览器实测三页渲染与数据绑定正常（测试户未绑定显示绑定提示）。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：按用户 Pine 复原 Supertrend 平滑折线／hl2 填充／末根撑压

用户提供其 TradingView v6 Pine（`ta.supertrend(6,10)`、`plot.style_linebr`、`fill(趋势线, src=hl2, 85%透明)`）。据此：① 撑压线改**相邻同向点直线连接的平滑折线**（linebr 语义），替换逐根水平台阶（锯齿来源）；段末／最新根／孤立反转根向右延伸半根保证末尾始终有线；多空仍断开。② 填充锚由 close 改 **hl2 中价**（对齐 `fill(plot, src)`），透明度默认 0.16≈官方 85% 透明。浏览器实测 ETH 1H 撑压线平滑无锯齿、多空断开、末根有线。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：自动视图跨周期科学化＋Supertrend 对齐官方算法

用户选定「自绘＋对齐官方算法」路线。① 自动模式改 iOS 式按 bar 间距（7.6px，clamp 10–164 根）定可见根数，替代固定 64 根，跨周期蜡烛疏密一致；resize 时自动重_fit。② 自定义系列（填充带/撑压线）默认按全量数据 autoscale 会把屏外极值算进价格域（5M 出现大片空白）；现暴露 `visiblePriceRange` 并经 `autoscaleInfoProvider` 仅按可见范围参与主图价格域，价格域收紧到可见 K 线+撑压。③ Supertrend 翻转改用「前一根最终轨」判断（对齐 TradingView `ta.supertrend`），band 递推/ATR(RMA) 与官方一致。浏览器实测 5M 价格域收紧、无空白、撑压线到末根。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：反转首两根补填充／选中态深浅适配／撑压线补末尾

填充带此前在趋势反转后跳过 2 根（`isFlip(index)||isFlip(index-1)`）导致切换后两根无填充；现每根都填充，断开仅靠渲染器不跨方向连接保证。周期选中态原 `color:#fff + var(--accent-strong)` 在深色模式下白底白字不可见；改为按 `html[data-theme]` 分配：深色绿底(#2DBD85)深字、浅色深绿底(#186a4e)白字。撑压线末根（无后继 bar）此前不画线；渲染器改为逐根水平段＋同向相邻竖直台阶，末根必显示。浏览器实测深色 4H 选中绿底深字、SOL 三位小数、反转填充与末尾撑压线正常。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：右轴价格分档／撑压线真正断开／周期选中态加强

右轴价格标尺按值分档：<1 四位、1–99 三位、100–9999 两位、≥10000 一位（`priceScaleFormatter`）；主图右轴为共享 scale，须 candle/EMA/撑压线/填充带全部统一 custom priceFormat，否则被默认 precision 覆盖（实测 BTC 一位、XRP 四位）。撑压线「多→空→多连在一起」的根因是 lightweight-charts v5 LineSeries 的 whitespace **不断开**（最小复现证实相邻有效点仍被连线）；改用自定义系列 `supertrendLine.ts` 只描「原始序号相邻且同向」线段，空头区域必然断开（XRP 4H 实测粉色空头区内无多头支撑线）。周期选中态改为实底强调色＋白字加粗，明显可辨。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：消除超级趋势填充带首屏残影

首屏残影来自反转后前两根 bar 的远端撑压值（竖直窄带）与单根反向 dip 的灰色小块，叠加首屏布局未定时的绘制。修复：填充带跳过每段趋势的前两根 bar（`isFlip(index) || isFlip(index-1)` 留空），从第三根开始填充，窄带与短 dip 残影消除且断开更干净；首屏 `setStatus("ready")` 后 `requestAnimationFrame` 强制重绘一次，待 autoSize／面板比例稳定后再画自定义系列。`npm run build`／`npm test` 通过；浏览器面板隐藏未能截图，待线上首屏验收。静态 release 见 [运维](operations.md)。

## 2026-11-26：修复左拖时 MACD／超级趋势填充带左缘堆积

根因：自定义系列 renderer 依赖 update 传入的 visibleRange，拖动时陈旧／缺失，左侧序号裁剪失效，屏外 bar 的 x 被夹到左缘堆叠成竖直色块。修复：KlineChart 注入 `visibleRange` getter（绘制时直读 `chart.timeScale().getVisibleLogicalRange()`），MACD 与填充带 renderer 按实时范围双侧序号裁剪（保留 ±1 边界），叠加像素 x 裁剪。`npm run build`／`npm test`（含边缘堆积契约）通过；浏览器面板隐藏未能真实拖动截图，待线上左拖验收。静态 release 见 [运维](operations.md)。

## 2026-11-26：K 线切币提速（后端 SWR＋majors 预热＋客户端预取）

深排结论：切币等待几乎全在 `/api/market/klines` 冷/过期路径的请求内回源（本地实测 828–1322ms），渲染仅 6–10ms；真实后端已是 limit 无关热窗（`market:history:v4`，1500 超集按 limit 切片），故「统一缓存键」一项现状已满足。落地：① `load_history` SWR——已有本地历史时首请求立即返回旧快照＋异步 repair，仅空首屏才同步补一页（改写对应单测为新契约，另加空首屏同步用例）；② scheduler 新增 `prewarm_major_histories`（60s）为置顶＋成交量前 20 币种补 maintenance 预热任务（`repair.prewarm_majors`，不删其他任务）；③ 客户端 `lib/klineCache.ts` 共享 SWR 缓存，市场列表悬停预取＋就绪后空闲预取前 5，首屏 limit 500→300。浏览器实测悬停预取后点击 120ms 内无加载遮罩（瞬时）。`market_stream` 111 项仅余环境性 redis 缺失错误（本地无 redis 二进制）、0 失败；web `npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：修复 MACD 右侧能量柱缺失与超级趋势末段填充空白

根因：两个自定义系列（MACD 柱、Supertrend 填充带）用 `visibleRange.to + 1` 做右侧序号裁剪，误删最新 bar，导致右侧能量柱不显示、末段填充空白。改为左侧保留序号裁剪（防边缘堆积、满足契约测试）、右侧改用像素 x 裁剪；MACD 近零柱最小高度 2px 保证可见。StochRSI 核对无误：RSI14→Stoch14→K=SMA3→D=SMA3，0–100 固定区间双线图，与 iOS 参数一致。浏览器实测：能量柱全宽显示（增长实心/缩短空心）、末段填充恢复、StochRSI 正常。`npm run build`／`npm test` 通过。静态 release 见 [运维](operations.md)。

## 2026-11-26：MACD 按能量柱增减实心空心、超级趋势同向段彻底断开

MACD 柱改为能量柱增长（绝对值变大）实心、缩短空心，颜色仍按正负（原先按正负实心/空心不符合用户口径）。超级趋势填充带增加"原始序号相邻"守卫：仅连接序号相邻且同向的 bar，反转留空或单根反向趋势造成的缺口都断开，修复两段同向多头趋势被填充带边缘连成一条线的问题（上一轮反转留空后单根反向 bar 被过滤导致同向段变相邻）。`npm run build`／`npm test` 通过；浏览器面板隐藏未能截图，待线上验收。静态 release 见 [运维](operations.md)。

## 2026-11-26：修复切币瞬间超长 K 线（跨币合并守卫）

切币后旧币蜡烛仍留在 `candlesRef`，新币 ticker/kline 抢先合并进旧币尾根（open/high 为旧币、close 为新币）产生超长 K 线。新增 `candlesSymbolRef` 归属守卫：切币未加载完成前置 null，行情流与节流尾根渲染仅在归属等于当前币种时合并；SWR 缓存命中与 REST 到达时才置归属。浏览器实测加载期间最新价保持旧币、不被新币污染，加载后新币图正常。`npm test`／`build`／`git diff --check` 通过。

## 2026-11-26：超级趋势填充带在反转处断开

用户截图指出趋势切换处撑压线／填充带出现竖直连接段。根因：多头／空头线段虽在反转 bar 留空，但填充带自定义系列仍取反转 bar 的新方向远端撑压值，画出跨越反转的竖直窄带。修复：`bandPoint` 在反转 bar 同样返回 whitespace，填充带与线段一致断开，渲染器不再绘制跨反转四边形。`npm run build`／`npm test` 通过；浏览器面板隐藏未能截图，待线上／面板打开验收。静态 release 见 [运维](operations.md)。

## 2026-11-26：Web K 线左拖堆积／MACD 实心空心／切币提速／加载动画

左拖时左缘红绿堆积系 Supertrend 填充带绘制了可见范围外 bar（x 夹到边缘）；自定义系列现按 `visibleRange` 裁剪只画可见 bar，左拖左缘干净。MACD 柱改自定义系列：正柱实心、负柱空心描边，并自绘零轴。切币慢深排结论：耗时集中在 REST `/api/market/klines` 冷缓存回源（实测 828–1322ms），前端渲染仅 6–10ms；据此加客户端 SWR 缓存（回切瞬时出图、后台 14ms 级校正）并把实时 tick 改为节流 120ms 的尾根 `update`（不再每 tick 全量 setData）。加载期间显示 iOS 式居中 spinner 遮罩（实测冷切持续显示至就绪）。浏览器实测左拖无堆积、MACD 实心/空心、回切瞬时、遮罩出现；`npm test`／`build`／`git diff --check` 通过。本轮未部署。

## 2026-11-26：Web K 线顶部时间周期按钮加大

顶部周期切换（3M／5M／15M／1H／4H／1D）字号 10→13 px、内边距 6/7→8/13 px、圆角 3→4 px，按钮高约 34.5 px（工具栏 44 px 内），提升可点性。仅 `styles.css` 尺寸调整，不改周期逻辑与偏好。`npm run build`／`npm test` 通过，内置浏览器核对计算尺寸生效。静态 release 见 [运维](operations.md)。

## 2026-11-26：Web K 线尾根随实时报价跳动

最新 K 线此前仅依赖 `market.kline` 推送，推送间隙尾根静止。现 chart 行情流同时处理 `market.ticker`，用实时报价合成尾根 close/high/low（`lib/candleMerge.ts` 的 `mergeTicker`），kline 推送仍负责完整 OHLC 与新增收盘根。浏览器以模拟 WSS 报价实测尾根 close 连续变化（1702.22→1705.72→1706.61）且与价格卡一致；`mergeCandle`/`mergeTicker` 单测覆盖替换／追加／忽略旧根／无效报价／no-op。Web `npm test`、`npm run build`、`git diff --check` 通过。

## 2026-11-26：持仓下拉刷新手感、划转上限提示、开仓超限文案与 Web K 线交互

iOS 持仓／共用列表下拉刷新改回显式自定义组件：56 pt 短触发距离、松手才读、读取期间保持下压、指示器淡出后停留 0.2 s 再单次动画收回边距，深拉持手不再逐帧刷状态；回应真机偶发不触发、距离过远、回位偏卡反馈。划转页签确认按钮上方显示"合约资金上限 5000 USDT"。开仓资金超限时预检与命令路径统一提示"合约资金超出 5000 USDT，请将超出部分转出后，再开仓。"。Web K 线右上角加自动／手动二选一（手动缩放／拖动自动切手动，点自动恢复首屏缩放比），主图与副图、副图之间分割线加深，十字线去掉各序列小圆点。后端 223 项隔离回归通过、无新增迁移；Web `npm test`／`build` 与内置浏览器核对通过；iOS Debug 编译与 build-for-testing 通过，模拟器 XCTest 执行受 CoreSimulator 环境故障阻塞待重跑。未执行真实交易或资金操作。发布范围见 [运维](operations.md)。

## 2026-11-26：Web K 线 Supertrend 填充／断开、指标总设置与自适应高度

Supertrend 增加收盘价与撑压线之间的填充带（自定义系列插件，多／空填充色与透明度可配），多头／空头线段在反转处留空 bar 明确断开。首屏可见根数 32→64。副图高度改为自适应比例：主图 70%、MACD／StochRSI 各 15%（stretch 70/15/15），禁用某副图时主图自动吸收其份额。顶部新增「指标」总入口，弹出设置面板：EMA／Supertrend／MACD／StochRSI 各带启用勾选、参数编辑与颜色色值编辑，Supertrend 另含多／空撑压线色、多／空填充色与填充透明度滑杆；配置随 chart 偏好持久化。lightweight-charts 为基础图表库，不含 TradingView 官方左侧绘图工具栏，按用户要求不强行实现。浏览器实测：填充带与反转断开、70/15/15（实测 441/95/95）、禁用 MACD 后主图≈85%、透明度 16%→60% 填充加深、面板勾选／参数／色值均生效。`npm test`、`npm run build`、`git diff --check` 通过；本轮未部署。

## 2026-11-26：Web K 线改为 lightweight-charts 自建

Web K 线区域不再使用 TradingView 托管 iframe，改用 `lightweight-charts` v5 自绘（与 `work/Agu` 同库），指标参数、配色与副图布局对齐 iOS：主图蜡烛＋EMA 21/55/144＋Supertrend 10×6，副图 MACD 12/26/9（柱=2×(DIF−DEA)）与 StochRSI 14/14/3/3。两个副图固定 72px（约旧 108px 的 2/3，对齐 iOS 72pt），首屏可见 32 根（约旧 15m≈96 根的 1/3），切币／切周期只 `setData` 更新同一实例、单次加载。周期栏 3m/5m/15m/1h/4h/1d，默认 15m。新增 `chartIndicators` 单测与 `klineChart` 契约测试，移除 TradingView 组件与其契约测试。浏览器实测：主图／EMA／Supertrend／MACD／StochRSI 渲染、副图 72px、首屏约 32 根、切币与切周期各仅 1 条 klines 请求、深浅色主题、滚轮缩放均通过。Web `npm test`、`npm run build`、`git diff --check` 通过；本地浏览器验收使用隔离 SQLite 与只读行情。提交 `8472ec8` 已推送，静态 release `trade-web-20261126-lwcharts-8472ec8` 已部署到 **47.80.22.243（首尔服务器）**，线上资源哈希与 health 复核通过；未做真实交易或资金操作。实时推送依赖 ASGI 后端 WSS（本地 WSGI runserver 不提供 WebSocket）。

## 2026-11-26：压缩初始 K 线可见数量

初始可视时间范围按周期压缩到约原来的一半，减少 K 线过密和蜡烛过细的问题。调整只影响首次可视范围，用户仍可在 TradingView 中缩放和滚动。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

## 2026-11-26：修复切币时 K 线重复加载

TradingView Web Component 现在在交易对切换时保留现有实例，只更新 `symbol` 属性。移除了切币时的重复重建路径，避免同一个交易对请求两次 K 线。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

## 2026-11-26：移除自建周期栏并补满 K 线区域

K 线区域不再渲染页面自建周期栏，TradingView 官方周期栏保留在图表内部。重置和盘面速览展开按钮移动到页面顶部并排显示，图表容器取消底部安全留白并填充到状态栏上方。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

## 2026-11-26：Web 切回 TradingView Web Component

当前网络下 Web Component 复测通过，主图、EMA Ribbon、Supertrend、MACD、StochRSI、官方顶部工具栏、绘图工具栏和右下角设置按钮均能加载。Web Component 的 `interval` 和 `time-frame` 属性变化会回写到整合账号偏好，官方周期栏选择可以持久化。静态 release **`trade-web-20261126-tv-web-component-9a1b30a`** 已部署到 **47.80.22.243（首尔服务器）**，线上资源哈希和 health 均通过。

## 2026-11-26：恢复 TradingView 官方设置工具栏

定位到设置按钮缺失来自 `TradingViewWidget` 固定传入 `hide_top_toolbar: true`。可编辑账号现在保留 TradingView 官方顶部工具栏，游客只读模式继续隐藏绘图工具。自建周期栏、主图和附图 studies、右下角官方设置入口继续启用。新增官方 `header_settings` featureset 契约测试。静态 release **`trade-web-20261126-tv-settings-9945f7c`** 已部署到 **47.80.22.243（首尔服务器）**，线上资源哈希和 `/integrated/v1/health` 均通过。

## 2026-11-26：Web K 线区域跟随深浅色主题

TradingView 官方 iframe 继续使用 `theme: "dark"`／`theme: "light"`，外层 K 线 stage、周期栏、图表容器和 iframe 占位区新增统一的主题表面色变量，白色模式不再留下深色 K 线背景。主题变化会重建官方 iframe，确保图表内部背景和页面主题同步。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

静态 release **`trade-web-20261126-theme-35f7715`** 已部署到 **47.80.22.243（首尔服务器）**，线上 HTML、JS、CSS、TradingView loader 和健康接口均返回 200。浅色 TradingView 探针实际显示主图、MACD 和 StochRSI，未执行真实交易或资金操作。

## 2026-11-26：Web TradingView 底部控件与图表展开入口修复

TradingView iframe 底部增加 24px 控件留白，MACD 底部操作和官方设置齿轮保持在图表工作区内。原右上角盘面速览展开按钮移动到周期栏最右侧，继续使用原有展开／收起状态。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

静态 release **`trade-web-20261126-chart-controls-282787f`** 已部署到 **47.80.22.243（首尔服务器）**，线上资源哈希与本地构建一致，健康检查通过。

## 2026-11-26：Web TradingView 图表边界与周期栏修复

图表工作区现在使用独立的最小高度和溢出裁剪，TradingView iframe 的底部范围固定在全局状态栏之上，官方设置齿轮和 MACD 底部控件不会被信息栏覆盖。页面自建周期栏的文字调整为 13px，按钮点击区域同步放大。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

静态 release **`trade-web-20261126-chart-boundary-7139de3`** 已部署到 **47.80.22.243（首尔服务器）**，线上资源哈希与本地构建一致，健康检查通过。

## 2026-11-26：Web TradingView 日线切换错误修复

定位到 TradingView legacy embed 的日线参数限制。`interval: "D"` 同时携带 `range: "1y"` 会触发图表错误弹窗，移除日线的 `range` 后由 TradingView 使用原生历史窗口。对照页面中 `D/1y` 与 `1D/1y` 均复现错误，省略 `range` 的 `D` 与 `1D` 均正常显示主图、MACD 和 StochRSI。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

静态 release **`trade-web-20261126-tv-daily-range-6fdd457`** 已部署到 **47.80.22.243（首尔服务器）**，线上资源哈希与本地构建一致，健康检查通过。

## 2026-11-26：Web TradingView 原生附图默认加载修复

定位到 legacy embed 在对象形式的 MA Ribbon／Supertrend study 后，使用字符串别名声明 MACD 和 StochRSI 时会丢弃两个附图。两个 pane study 已改为完整对象描述并固定 `overlay: false`，TradingView 默认加载 MACD 和 Stoch RSI。对照探针中字符串配置不显示附图，对象配置同时显示两个附图；Web `npm test`、`npm run build` 和 `git diff --check` 通过。

静态 release **`trade-web-20261126-tv-native-panes-634e2db`** 已部署到 **47.80.22.243（首尔服务器）**，线上资源与本地构建哈希一致，健康检查通过。

## 2026-11-26：Web TradingView 原生附图与首次挂载修复

TradingView 主图使用一个 MA Ribbon study 聚合 EMA 21／55／144，并预置 Supertrend、MACD 和 StochRSI 原生 studies。移除页面自建设置按钮和自建附图渲染，K 线区域保留 TradingView 官方右下角设置齿轮，背景使用 Web 暗色画布。首次创建 iframe 前等待周期偏好和时间范围同步，避免账号设置回填造成第一次图表连接被中断。

Web `npm test`、`npm run build` 和 `git diff --check` 通过。

## 2026-11-26：Web TradingView 加载链路恢复为 legacy iframe

原始 `trade-web` 使用 TradingView legacy iframe，整合版后来改成 `widgets.tradingview-widget.com` Web Component。后者新增 module loader 和自定义元素初始化链路，当前浏览器网络下更容易在 TradingView 内部显示 `Something went wrong`。现将官方 legacy loader 原样放入本站静态包，由本站加载并生成 TradingView 官方 iframe，主图继续使用 TradingView，页面自建周期栏、底部附图和现有后端数据对接保持不变。

本地 Web `npm test`、`npm run build` 和 `git diff --check` 通过。最小浏览器探针已生成 TradingView iframe、Binance BTCUSDT 15 分钟 K 线、EMA 21／55／144 和画线工具。线上静态 release 已切换到 **47.80.22.243（首尔服务器）**，TradingView iframe 仍要求访问者浏览器允许 `www.tradingview-widget.com`。

## 2026-11-26：Web 自建周期栏与附图交互

顶部周期信息改为页面自建控件，支持 `3m / 5m / 15m / 1h / 4h / 1D`，主 K 线仍由 TradingView 绘制。自建 MACD 使用绿色快线、紫色慢线、正柱实心绿和负柱空心紫；StochRSI K／D 线为绿／紫。两个附图总高度可拖拽或用键盘上下箭头调整并持久化，主图 stage 与附图共享横向十字线索引。已验证官方 Web Component 不接受 MA Ribbon plot color override，故没有用自建主图线冒充 EMA；EMA 三色需求保留为后续 Charting Library 能力项。新增周期、附图高度和 TradingView-only 契约测试；Web `npm test`、`npm run build`、`git diff --check` 通过。

## 2026-11-26：Web K 线恢复为官方 TradingView（历史版本）

该版本使用 TradingView Web Component，已由上方 legacy iframe 修复替代。自建 SVG K 线回退仍已移除。

## 2026-11-26：Web K 线加载回退修复

（中间版本，已由上方 TradingView-only 修复替代。）曾临时增加本地 SVG 回退；现已从源码和线上 active 静态包移除。

## 2026-11-26：Web 首次线上发布

当前完整工作区已发布到 **47.80.22.243（首尔服务器）**：后端 release `integrated-20261125-aff69f5`、Web 静态 release `trade-web-20261125-aff69f5`。`web.0001_initial` migration 已应用，六个容器 healthy，Nginx `/integrated/market/` 静态路由和 SPA 回退通过验证。

线上入口：[https://47.80.22.243/integrated/market/](https://47.80.22.243/integrated/market/)。页面、JS/CSS、`/integrated/v1/health` 均通过；未认证行情 API 的 401 边界通过。未执行真实交易、资金或保护单操作。

## 2026-11-25：Web 前端与 Django 行情整合（本地）

复制 `/Users/apple/work/trade-web` 到 `frontend/trade-web/`，保留现有 React/Vite 界面和指标逻辑；认证改用整合 Django 的 JWT access token、HttpOnly refresh cookie，页面偏好改用新增 `web.0001_initial` 的 `/api/web/settings`。行情列表、K 线和分析助手统一读取 `market_stream` 的 `/api/market/*`，实时数据使用 `/ws/v1` 的浏览器 subprotocol 鉴权；原 Flask SQLite 账户和浏览器直连 Binance 均不再作为运行路径。

本地验证：Web `npm test`（5 组确定性测试）和 `npm run build` 通过；Django `check`、`makemigrations --check`、Web settings／浏览器 WSS 鉴权／移动认证定向测试通过。随后已按 [2026-11-26 线上发布](#2026-11-26web-首次线上发布) 部署 Web 静态产物；仍未进行 TestFlight、实机或真实交易／资金操作。

## 2026-11-25：手动前移止损保持交易所最新保护位

修复对账只按本地旧 `current_stop_price` 精确匹配的问题：同方向、全仓的实时 `STOP_MARKET` 中，只要交易所触发价比本地止损更有利，就先采纳该价格和最新 algo ID，再进行完整性判断或重建；`initial_stop_price` 继续作为原始风险基准，更差的止损不会覆盖已有保护。多仓 90→95、空仓 110→105、旧 ID 换新 ID 及更差值不覆盖回归均通过，交易所替身未执行真实保护单。后端已随 **`integrated-quick-6156709`** 部署到 47.80.22.243（首尔服务器）。

## 2026-11-25：清理现有信号提醒数据

按用户要求清空现有信号数据，为新信号系统留出干净起点。47.80.22.243（首尔服务器）清理前有 72 条 `TradingViewMessage`、364 条 `strategy.signal` App 通知事件和 813 条投递记录；`market_analysis_signal` 为空。暂停 scheduler／worker 后在事务中删除消息、分析信号及信号事件，通知投递随事件级联删除；交易开平仓、浮盈和保证金提醒保留。清理后四类信号记录均为 0，服务恢复 healthy，备份与线上核对见[运维](operations.md#信号提醒数据清理2026-11-25)。

## 2026-11-24：持仓卡片显示保证金与杠杆

持仓卡片在“市价止损”后显示保证金和杠杆倍数。后端复用已有交易所保证金投影，新增 `margin` 返回字段；缺失真实值时按名义价值／杠杆估算，客户端兼容旧响应。已完成提交并部署到 47.80.22.243（首尔服务器），不涉及迁移或交易流程。

## 2026-11-22：图表持仓平仓入口、策略日志与标签配色

当前币种持仓时，图表底部左侧“查看持仓”进入持仓页，右侧“立即平仓”打开所选仓位的原平仓确认；同币种多空选择保持明确目标。策略项可查看当前持仓策略详情和执行日志。未知平仓结果同命名空间关闭重开继续核对原请求，已确认成功后立即刷新图表持仓；不新增写接口或自动重试规则。

图内开仓、盈亏、止损、止盈及草稿标签统一改成对应色内描边、淡色底和同色文字，浅色加深文字、深色提亮文字。原生 66 项回归、helper 5 项、实际 UI 5 项及渲染 4 项通过；截图和交易边界见 [开发](development.md#k-线持仓操作与线框标签2026-11-22本地) 和 [交易安全](trading-safety.md#图表与标准开仓共用流程2026-11-02)。本轮按要求整批提交推送，无需更新 47.80.22.243（首尔服务器）。

## 2026-11-22：持仓线连续显示与浮盈位置调整

修复同账户图表监控暂停／重启时清空仓位、异常返回误判空仓的问题；暂停保留最后确认的显示快照，重新确认前仍禁止新开仓，确认空仓及解绑／范围切换继续清除。原浮盈文字随开仓价离屏而消失的路径也已复现，现拆为独立当前价格线标签：开仓线只写“开仓”，当前价线左侧以绿／红底白字显示合计浮盈／浮亏，和图表同帧价格保持一致。

原生受影响回归 59 项与生命周期／渲染 host 红绿验证通过；实际界面截图、前台延迟读取及已有入口验证见 [开发](development.md#持仓线保留与当前价格盈亏2026-11-22本地)。本轮用户要求整批提交并推送，交付包含此前尚未推送的本地提交；源码推送与手机安装分别验收，不追加后端部署或真实交易。

## 2026-11-22：iOS 前台恢复与划转界面

本地复现并修复后台旧 offline 快照阻止新连接、图表恢复下载被同轮 ready／长返 stale-cover 再次取消的问题。前台重新采集当前路径，保留仍在途的完整快照与 ack 后校对，隔离旧 socket ready；短返维持现有图表，长返维持原加载截止时间。普通断线和之后真正重连的恢复规则保留。资金／交易 POST 和轮换 cookie 的认证刷新不因前台恢复而自动重放。

此前“划转账户上下两行＋独立大金额／红字原因卡”的六张原生截图已获用户确认，一并纳入本轮本地提交。验证命令、失败对照、模拟器结果和实机边界见 [开发](development.md#ios-前台网络与图表恢复2026-11-22本地) 与 [行情](market-data.md#后台返回前台的网络与快照恢复2026-11-22本地验证)。本轮没有后端或独立 Mac 项目改动，不涉及部署、GitHub 推送、TestFlight 或实盘操作。

## 2026-11-22：合约余额上限调整为 3000 USDT

按最终要求，将普通／带单首仓资金上限、合约保留上限和补足目标从 1000 调整为 **3000 USDT**。普通归集只处理合约超过 3000 的部分，低于上限的补入仍限于来源钱包可用额。止损额范围 50～200、首仓下限 1.5 倍止损额和资金确认／回执恢复规则沿用现有实现。

资金定向隔离测试 **110 项通过**，固定止损及带单回归 **27 项通过**；本地禁外网完整后端 **889 项通过**，47.80.22.243（首尔服务器）的同源镜像隔离 MySQL／Redis **249 项通过**。覆盖 1000／2000／2999.99／3000 无合约超额、3000.01／3000.50 仅转超额、旧 1000 预检计划要求重新确认、已提交和已完成旧流水按原金额恢复且不重复转账。iOS Release 模拟器构建、Django check 和 migration 漂移检查通过，无新增迁移。部署结果另行记录在[运维](operations.md)。

北京时间 **09:48:05**，完整后端 **`integrated-20261122-full-1c1b0d6`** 已部署到 **47.80.22.243（首尔服务器）**。四服务运行阈值均为 3000，六容器健康，源码哈希一致，公网 health 三次全 true；数据库备份与校验完成，无迁移或真实资金操作。未推送 GitHub 或上传 TestFlight。

## 2026-11-21：API 绑定连接地址修复

确认 iOS 绑定 API 时显示“无法连接服务器”的主要原因是 `ServerSelectionStore` 读取了旧的 `selectedAPIOrigin`，真机可能继续使用开发地址 `http://127.0.0.1:8787/`。该地址指向手机自身，绑定请求无法到达服务器。线上整合入口 `https://47.80.22.243/integrated/v1/api/bind` 当前可达；服务器到 Binance 的绑定校验链路也正常，API Key 权限错误会返回具体业务提示。

Release/TestFlight 构建现在只提供构建配置指定的整合服务器，不再接受旧的本地服务器选择；Debug 仍保留本地开发服务器。当前安装包可在“设置 → 切换服务器”选择“整合服务器”，确认地址为 `https://47.80.22.243/integrated/` 后测试网络。iOS Debug Simulator `build-for-testing` 通过；本轮 XCTest 执行受 CoreSimulator 设备创建错误中断，非代码测试失败。

## 2026-11-15：iOS 冷启动会话恢复不再阻塞

确认启动画面卡住与独立 macOS 客户端无关：macOS 客户端位于同级目录 `/Users/apple/work/TradeTools-Binance-Mac/`，不属于本项目。回归来自 `31f0625` 接入的只读网络恢复链路。存在 Keychain 会话时，`AuthStore.restore()` 原先必须等待 `/api/auth/me` 完成；网络不可达、代理切换或设备保存了不可达的服务器选择时，`RootView` 会一直处于 `.restoring`。

iOS 现在先使用缓存会话进入主界面，再后台校验用户；退出或会话过期会取消后台校验，并以 token 代际检查防止旧响应覆盖新登录。`/api/auth/me` 的后台校验超时限制为 8 秒。新增挂起网络校验回归，`ServerSwitchingTests` 9 项全部通过，Debug iOS Simulator `build-for-testing` 通过；真实 iPhone / TestFlight 新包仍需单独验收。

## 2026-11-14：新增快速服务端发布路径

为日常后端改动新增 `deploy/integrated/quick_deploy.py`。它从已提交工作区打包服务端，复用旧应用镜像的 Docker cache，只切换四个 Python 服务；默认跳过数据库备份、隔离 MySQL／Redis 测试、自动 migration、bootstrap 和生产数据操作。仍保留发布锁、活动命令门禁、`migrate --check`、基础设施容器不替换、应用健康检查和一次 HTTPS health；失败只恢复旧应用容器，不恢复数据库。重大交易／资金／保护／migration 变更继续使用完整发布流程。

## 2026-11-14：固定资金规则、Maker 拒单与客户端恢复

止损设置改为直接提交固定 50～200 USDT；归集合约超过 1000 的部分，补足目标同为 1000，普通／带单独立及既有开仓最低线保留。iOS／鸿蒙配套改金额输入，旧百分比请求明确拒绝。Maker 明确 `-5022` 后最多 3 次 GTX 保守重报价，数量／止损冻结、未知结果只核对原 ID；市价及 Maker 共用成功弹窗的图标／交易对居中。

共用刷新改为系统进度、占位和回弹，等待 pan 结束才读取；委托只读当前列表，分页边界按业务 ID 去重。页签未选中字号 18、选中 20，间距 6 pt。实际手势新流程通过，旧版委托多读账户／资料已复现；旧版手机闪烁在模拟器未完整复现，早期受启动读取污染的位移结论已撤回，不能作为修复实证。

网络增加独立路径监听、无路径通知黑洞 watchdog、前台读连接池恢复及会话代际校验；只读 GET／HEAD 至多恢复一次，交易／资金写不重发。后端 **887 项**、iOS 受影响单测 **67 项**、实际 UI **9 个独立用例**、实际网络源码本地传输 **13 项**、鸿蒙 **122 项**均通过。详细验证及实机边界见 [开发](development.md#固定资金规则刷新及开仓反馈2026-11-14)、[网络](market-data.md#切网短暂断网与前台恢复2026-11-14本地验证)。发布状态按实际 [运维](operations.md)／[TestFlight](testflight.md) 记录。

全部源码以 **`31f0625`** 推送 GitHub；北京时间 **19:56:33** 完整后端发布到 **47.80.22.243（首尔服务器）** 的 `integrated-20261114-full-31f0625`。新镜像隔离 MySQL／Redis **223 项通过**；六容器健康、四服务运行文件一致，公网 health 三次全 true，备份校验通过、无迁移／数据库清理。该提交的 Xcode Cloud Test／Archive 均成功；TestFlight 分发、手机安装与实际弱网／滚动体验仍待新包验收。

## 2026-11-14：平仓后止损／止盈清理延迟修复（已部署）

针对用户确认的 ZEC 空单刚平仓时残留，只读日志核实原保护单在平仓约 1 分 52 秒后已自动清理，当时同币种新多仓的止损属于另一生命周期。根因是快速保护／策略对账在空仓时提前跳过完整成交关闭确认，只能依赖较慢的陈旧订单补偿扫描。

修复两条快速入口：目标方向空仓仍查完整成交锚点，证据充分后原子关闭并清理所属保护；证据不足保留状态并等待。空仓与有仓查证各限频 30 秒，重复事件不会无限查询；清理不影响同币种新仓／反向仓。新增 4 项隔离回归均从失败转为通过；完整 `trading positions mobile` **776 项通过、0 失败**，独立只读审查及 `git diff --check` 通过。

按用户后续“部署”指令，源码 **`f542783`** 已于北京时间 **18:16:17** 完整发布到 **47.80.22.243（首尔服务器）**，包含此前尚未上线的手动仓保护与 Maker 追单后端。新镜像在隔离 MySQL／Redis 上 **101 项通过**；六容器 healthy，四个 Python 服务运行文件一致，公网 health 三次全 true。已备份数据库，无迁移、数据库清理或人工交易操作，详情见 [运维](operations.md)。

<a id="20261114手动仓保护与maker追单"></a>

## 2026-11-14：手动仓保护边界与 Maker 追单流程（后端已部署，客户端待发布）

本轮修复五类手动仓风险：止损额度缺失或达到／超过仓位市值时进入 `config_required` 并立即告警，不挂必触发的近零止损或自动平仓；已有精确数量／全仓止损触价时先等待交易所触发，至少 3 轮且跨度至少 30 秒仍未退出则先确认撤销止损再走市价兜底；手动减仓后按实时数量换挂止损；历史“人工管理”持仓改为只读巡检并告警；保护扫描坏行、锁占用和绑定代际跳过均记录日志。新增止损数量、双退出、额度、带单缺省额度和历史豁免回归覆盖。

Maker 开仓成交前新增持续监控弹窗，显示 Maker 价、当前价和相对距离，支持“追单”“取消”和仅隐藏弹窗；隐藏后仍由 10 秒轮询监控，订单继续显示在“挂单”页。弹窗及挂单卡的“追单”都会先撤 Maker，再依据当前市价、原止损价／额度重新计算目标仓位，只提交未成交余量；“取消”只撤 Maker。追单成功复用市价开仓成功弹窗，终态卡片隐藏操作按钮。

隔离 SQLite／LocMem＋交易所替身：手动仓保护、发现、委托列表及 Maker／交易 API 定向回归共 **97 项通过**，当批完整 `trading positions mobile` **772 项通过、0 失败**；iOS `TradeTool` 与 `TradeTool Chart Calibration` 两个 scheme 的 generic simulator `build-for-testing` 均通过。后端现随 `f542783` 发布到 **47.80.22.243（首尔服务器）**；iOS 弹窗／按钮尚需新版客户端，未上传 TestFlight 或安装手机。测试与发布未执行人工交易或资金操作。

<a id="20261114止损自动平仓恢复部署"></a>

## 2026-11-14：止损触发自动平仓恢复并部署

确认并保留基线提交 **`2cdd280`** 的止损保护与止盈策略规则；`7cad9a5` 曾把系统平仓改成只告警，已由 **`6e3f452`** 完整回退。当前规则统一为：软件仓、Maker 成交仓和 Binance 手动仓，只要浮亏超过止损额度，或价格触及止损价，均提交该方向的市价平仓；结果未知时按原客户端订单号核对，不重复扩大仓位。止损缺失且已触价也进入紧急市价平仓闭环，确认成交后才关闭本地持仓记录。

验证：隔离后端全量 **1223 项通过、0 失败、6 项跳过**；Django `check` 无错误、`makemigrations --check --dry-run` 无漂移；远端隔离 MySQL／Redis 集成回归通过。源码已推送 `codex/integrated-ios`，完整同源后端 **`integrated-20261114-full-6e3f452`** 已部署到 **47.80.22.243（首尔服务器）**；六个容器健康、HTTPS health 三项检查通过、迁移计划为空、PENDING／RUNNING／UNKNOWN 命令均为 0。未执行真实开仓、撤单、止损或平仓。

<a id="20261113开仓强制止盈策略"></a>

## 2026-11-13：开仓强制止盈策略、策略不可手动取消（后端已部署，客户端本地）

按用户要求，软件开仓（市价／限价／Maker）必须绑定止盈策略，且策略不可手动取消。后端：新建开仓请求强制校验策略快照（缺失拒绝，历史请求恢复不受影响）；`set-active {manual:true}` 拒绝；`/v1/strategy/cancel` 保留路由一律拒绝；策略运行中的持仓禁止手动止盈与保本（两者原会取消策略），未绑定策略的历史持仓与外部手动仓保留手动止盈；换绑策略保留；平仓自动清理止盈单与止损保护不变。iOS：开仓表单必选策略（未选禁用提交）、策略页移除"手动止盈"选项与 manual 提交、持仓卡片对策略运行中持仓隐藏"设置手动止盈／设置保本损"按钮；测试夹具改为必选策略语义。鸿蒙：删除"取消自动止盈策略"按钮，手动止盈／保本区块对策略运行中持仓隐藏。

验证：iOS `build-for-testing` 通过，`StrategySelectionConfirmationTests`／`PositionStrategyPickerTests` 通过；后端受影响定向批次 **72 项通过**，完整 `trading positions mobile` **763 项通过**；migration 无漂移。未执行真实开仓、撤单、止损、平仓或资金操作；与前序可靠性加固一并本地提交，未推送、未部署（待用户指令）。

随后后端随 **`6e3f452`** 发布到 **47.80.22.243（首尔服务器）**。bug 6 的实际代码来源是 **`2cdd280`**；用户列出的 **`7cad9a5`** 实际为系统主动平仓变更，已被 `6e3f452` 回滚，不能作为 bug 6 的修复提交。策略修复的独立“预挂失败后保持 RUNNING 并由下一轮重试”断言尚未找到，现有定向策略回归和线上源码核对通过。

<a id="20261113手动仓保护链路可靠性加固"></a>

## 2026-11-13：手动仓保护链路可靠性加固（已部署）

线上只读取证（47.80.22.243 首尔服务器）确认：用户 19:17 在币安手动开的 ETH 多单 5.115 直到 21:13 打开 App 持仓页才被纳管挂止损，约 2 小时无保护。根因是两笔 16:45／18:35 已成交的 Maker 开仓请求停在 `submitted`——收敛只由客户端页面读取触发，无服务端周期任务——并按币种阻塞了同币种新手动仓的后台纳管。此前 11-12／13 的四次修复分别处理终态查询、可见性、UNKNOWN 总闸与投影合并，均未触及该组合缺口。

本轮按"可靠性可以分段，但任何一段不得静默卡死"的原则修复：新增 30 秒服务端开仓请求收敛（成交即接管挂止损、终态／确认不存在即释放，读取模糊保持幂等等待）；纳管阻塞按币种＋方向隔离；止损／平仓"待确认"在连续 ≥3 轮且 ≥30 秒精确确认不存在后有界收敛并重挂／重提；保护失败 ≥2 分钟、持仓 ≥2 分钟未纳管、UNKNOWN 命令 ≥10 分钟经既有 Echobell 通道电话告警（同类 10 分钟冷却）；扫描跳过补日志、坏持仓行不再中断整账户。幂等、绑定代际复核、未知写不盲目重发等既有安全边界不变。

隔离 SQLite／LocMem＋交易所替身：外部仓＋收敛定向 **79 项通过**（新增收敛／阻塞／有界收敛／告警／防幻影回归 21 项），完整 `trading positions mobile` **762 项通过**；migration 无漂移，`git diff --check` 通过。首次线上验收发现旧成交接管生成幻影仓，已补"接管前核对持仓仍存在"根因修复。按用户"提交并部署"授权，`3f46db4` 与 `dd072dd` 先后完整同源部署到 **47.80.22.243（首尔服务器）**（备份、哈希与验证见 [运维](operations.md#手动仓保护可靠性加固20261113)）；卡住的请求 13／14 部署后约 1 分钟自动收敛，真实持仓止损只读核实仍在。未执行真实开仓、撤单、止损、平仓或资金操作；未推送 GitHub。遗留幻影本地订单 24 已按用户要求通过既有生命周期关闭（估算结算并注明清理原因），其幻影止损经两次精确查询确认已不在交易所；只读复核账户活动条件单仅剩真实持仓止损 `4000002119913908`（SELL LONG 5.115 @ 1929.26），活动本地订单仅 22。

<a id="20261113经验页头精简"></a>

## 2026-11-13：交易经验页头精简（已部署）

经验页移除大标题区块，条数与「记录经验」按钮移入顶部标题行右侧（与计划页顶栏同一节奏），下方仅显示经验横条。静态页 v11 原子切换部署到 47.80.22.243（首尔服务器），未重启容器；线上验证计数实时更新、创建/编辑/删除正常、无控制台错误，临时账号已清理。

<a id="20261113交易计划账号制"></a>

## 2026-11-13：交易计划网站账号制（已部署）

网站新增独立登录／注册页并整体门禁：未登录只见登录页，登录后进入工作台。计划与经验改为按账号云端保存——后端新增用户隔离的 `plans` 应用与 `/v1/plan/` CRUD API（Decimal 价格、状态、图片 URL 数组），经验沿用既有接口；图片 URL 校验抽为 `common/images.py` 共享。前端计划行内可切换已做／未做、两步确认删除；经验弹窗支持编辑与删除；首次登录自动把旧本机记录一次性迁移到账号；侧栏显示当前账号并可退出登录。登录页含登录／注册页签、密码可见切换、协议弹窗与错误提示，品牌区有蜡烛图绘制与行情跑马灯动效。

修复登录请求缺少平台必填 `agreed` 字段导致的「该字段是必填项」错误。后端 `plans`+`experiences` 隔离测试 11 项通过、migration 漂移检查通过。线上端到端验收：注册、登录、带图计划直传 OSS、状态切换、筛选、经验 CRUD、删除、登出复登持久化全部通过；测试账号与对象已清理。本地提交 `dee9cae` 部署到 47.80.22.243（首尔服务器），静态页 v10；未推送 GitHub；无交易或资金操作。

<a id="20261113经验横条与oss启用"></a>

## 2026-11-13：交易经验整行横条与 OSS 真实上传启用（已部署）

交易经验列表从横向滚动卡片改为整行横向长条：左侧编号与时间、中部标题与两行摘要、右侧“查看全文”，窄屏自动折行，新增／编辑弹窗不变。新建计划页增加“云端图片”登录条与登录弹窗，使用整合平台账号登录（JWT + HttpOnly refresh cookie，401 自动续期一次）后图片直传阿里云 OSS；未登录或上传失败仍回退 Data URL 本地保存。

阿里云 OSS 在用户新授权账号下启用：专用 Bucket `tradetools-plan-images`（杭州）、受限 RAM 子账号仅授权该 Bucket `trade-plan/*` 前缀的对象读写（越权实测 403）、CORS 限定计划页来源。修复后端 OSS V1 签名 StringToSign 多空行导致 `SignatureDoesNotMatch` 的 bug，并加签名格式回归测试；`experiences` 隔离测试 6 项通过。端到端验证签名→直传→公共读全 200，临时验证账号与对象已清理。

本地提交 `34f7797` 完整同源部署到 47.80.22.243（首尔服务器），静态页 v8 原子切换；未推送 GitHub。无交易、资金或保护单操作；真实用户页面登录上传待用户验收。

<a id="20261113交易经验与计划图片"></a>

## 2026-11-13：交易经验栏目与计划图片功能（已部署，OSS 待凭证）

交易计划网页增加独立的“交易经验”栏目：主页以横向卡片显示标题、正文和时间，新增／编辑通过弹出框完成，内容持久化在当前浏览器。新建计划支持选择、拖放和复制粘贴图片，单条计划最多 5 张，卡片列表标记图片数量；后端新增短期 OSS PUT 签名接口，前端配置令牌后可直传阿里云 OSS，本地没有 OSS 配置时使用 Data URL 回退。

后端新增与交易域隔离的 `experiences` 应用、用户隔离模型、迁移和鉴权 API，保存标题、正文及最多 5 个图片 URL，避免经验记录混入订单、持仓或交易计划执行逻辑；网页默认 localStorage，带鉴权时可按接口契约同步。OSS 凭证只从服务器环境读取，不进入前端或 Git；服务器当前未提供 Bucket／RAM 凭证，上传接口保持关闭。后端测试、Django system check、迁移漂移检查和浏览器交互回归通过；代码已提交并部署到 47.80.22.243（首尔服务器），没有任何交易或资金操作。

<a id="20261113持仓刷新来源与页签显示修正"></a>

## 2026-11-13：持仓刷新、仓位来源与页签显示修正（本地）

持仓页下拉刷新现在只读取持仓快照和保证金，不再同时刷新账户资料、策略等无关数据，保留已显示卡片，减少回弹时的整页重绘、闪烁和卡顿。软件开仓与持仓读取同时发生时，后端会把同一条外部投影原地升级为软件持仓，绑定真实成交订单号和止损信息，避免软件仓被标成“手动仓”或生成重复持仓。杠杆为 1 时隐藏 `x1`，更高杠杆继续显示；顶部三个页签的未选中文字保持 20 pt，不再缩小，并微调左侧位置。

后端定向回归 **3 项通过**，交易模块全量回归 **444 项通过**（市价／Maker 投影合并、开仓、委托和保护）；iOS `PositionCardPresentationTests` 全部通过，包含 `x1` 隐藏和高杠杆格式；Debug 模拟器测试目标编译并运行成功，`git diff --check` 通过。仅使用隔离数据库、交易所替身和 iOS 模拟器，没有执行真实开仓、撤单、止损、平仓或资金操作；本轮未提交、推送或部署。

<a id="20261113unknown开仓命令收敛重构"></a>

## 2026-11-13：UNKNOWN 开仓命令收敛重构（已部署）

线上只读核对发现，47.80.22.243（首尔服务器）的一条旧 Maker 订单实际已成交并平仓，但本地缺少活动 `Order`，worker 只查本地事实，导致账户级 `UNKNOWN` 总闸永久拒绝新开仓。重构后，worker 按原交易所订单号只读核对并区分待成交、成交／部分成交、明确零成交终态和仍未知；新增 `TradeOpenRequest.completed` 作为已确认但无活动本地仓的终态，Maker 待成交／成交回执可直接进入统一委托列表。合法 `live/new` 缺少成交字段不再误判为 UNKNOWN；真实未确认写仍继续阻止新增风险。

新增回归覆盖旧 UNKNOWN 释放、精确成交核对、Maker 待成交解析、外部手动仓发现和委托终态展示。`mobile` 91 项、命令／Maker／委托定向回归 164 项、完整 `trading` 443 项、`common positions api_bindings` 412 项通过；migration 无漂移。提交 **`c6577ac20f91ff0ebbb7d4f72607b0332c33b9e8`** 已推送并部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261113-full-c6577ac`。发布前数据库 gzip 备份 **403544009 bytes**，SHA-256 为 `40d1457e2f318c766d1471f50ab97f7a5d8848f2194ec0cd9dee327224fa1bdf`，migration `trading.0017_alter_tradeopenrequest_status` 已应用；六容器健康，公网 health、源码清单和隔离 MySQL／Redis 回归通过。Worker 已只读核对旧订单，目标命令从 `UNKNOWN` 收敛为 `SUCCEEDED`，请求为 `completed`，未执行真实交易或数据库恢复。

<a id="20261112手动仓历史结算补齐"></a>

## 2026-11-12：手动仓历史结算补齐（本地）

线上只读核对发现，47.80.22.243（首尔服务器）当前账户的已关闭手动仓记录已经存在，但平仓价、盈亏和费用为空；原因是接管快照只记录开仓时点，平仓时没有交易所成交事实。已补上历史页的只读 Binance 成交／收入核对，匹配成功后保存估算结算，匹配失败继续保持未知，不把未知转成 0。线上只读诊断没有修改数据或执行交易；代码和测试暂未提交、推送或部署。

本地 `positions.test_external_api common.tests` **140 项通过**，覆盖匹配、未知保留、快照后续刷新和手续费边界，并验证歧义候选保持未知。整合工作区 iOS Debug 模拟器构建已修复 `entryDisabled` getter 缺少 `return` 的编译错误并通过。提交 `3a25bcd` 已推送并部署到 47.80.22.243（首尔服务器）；线上健康与迁移检查通过。

<a id="20261112xcode-cloud测试修复"></a>

## 2026-11-12：Xcode Cloud 测试失败修复（本地已验证）

修复最新 Cloud Build 67 的两项测试阻塞：共用确认弹窗测试不再用固定 500ms 判断系统 Sheet 已关闭，而是等待根控制器实际释放；止盈标签几何测试明确关闭市价止损覆盖，避免默认的 67100 止损价落在 `0...200` 测试投影之外。两项修复均只调整测试的等待条件和夹具，不改变交易、弹窗或图表生产逻辑。

本机 iPhone 18 Pro（iOS 27.2）模拟器完整 `TradeToolTests` **464 项通过、0 失败、0 跳过**；定向复验同样通过。当前只完成本地提交准备，未推送 GitHub、未触发新的 Xcode Cloud 构建、未上传 TestFlight，也未执行真实交易。

<a id="20261112失败提示统一弹窗"></a>

## 2026-11-12：失败提示改为通用确认弹窗（已提交部署）

失败结果现在统一通过 `AppToastCenter` 显示可停留的错误弹窗，保留错误标题和完整消息，并提供“知道了”按钮；按钮确认前不会自动消失，也不会被后续普通 Toast 覆盖。成功、普通提示和警告仍使用原短时 Toast。画中画不可用、未绑定 API 等失败路径已接入同一弹窗，避免提示一闪而过。

新增错误状态、关闭按钮和外部浮窗失败回归；主 App／Chart Calibration UI 测试目标 `build-for-testing` 通过，错误状态单测 **2 项通过**，外部浮窗失败 UI 回归 **2 项／0 失败**。完整工作区提交 **`5bedd7c4c54817cc34a1ca3aa44efcac49deb722`** 已推送，并将配套后端发布到 **47.80.22.243（首尔服务器）** 的 `integrated-20261112-full-5bedd7c4`；归档 SHA-256 为 `e91729d8c867d6688fe7c2f23ba6ca57b89653c092cb49738bc824876c4dfa1e`，公网健康、迁移检查和六容器 healthy。仅使用模拟器和内存替身，未执行真实交易、资金或保护单操作；iOS 源码已交付，实机／TestFlight 仍需单独验收。

<a id="20261112图表标记前台连接与止盈标签"></a>

## 2026-11-12：图表持仓标记、前台连接与止盈标签修复（已部署）

手动仓列表现在带出 Binance 仓位快照时间，B/S 开仓标记按实际开仓时间落到对应 K 线；App 回前台立即重建共享 WSS，绕过旧连接和 30 秒退避，恢复延迟测量与 K 线订阅；止盈左侧标签改为与止损一致的绿色实心、白色文字、80×20 尺寸，并显示剩余仓位按止盈价计算的预期盈亏。后端读投影字段已随完整同源提交 **`736a095`** 部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261112-full-736a095`。

本地后端 `positions` 回归 **204 项／0 失败**，iOS 定向 XCTest（图表标记、止盈标签、前台 WSS 重连及相关网络用例）通过；线上六容器 healthy，公网健康、数据库／migration／scheduler 只读验收通过。iOS 源码已推送，Xcode Cloud、TestFlight 和实机安装仍需单独验收；没有执行真实开仓、撤单、止损、平仓、资金或保护单操作。

<a id="20261112首尔服务器磁盘清理"></a>

## 2026-11-12：首尔服务器磁盘清理（已完成）

**47.80.22.243（首尔服务器）** 根分区此前约 **40 GB** 中已用 **37 GB／99%**，主要由约 **16 GB MySQL binlog** 和约 **7.1 GB 历史发布备份**占用。确认没有副本同步后，已回收旧 binlog、设置 3 天自动过期，删除早期发布备份／release／非运行镜像及可重建 Docker 缓存；当前发布和最近三个完整回滚版本、MySQL／Redis 数据卷保留。

清理后约 **24 GB 可用／36%**，六个容器 healthy，公网健康检查通过；没有执行真实交易、资金或保护单操作。详细保留与回滚边界见 [运维记录](operations.md#首尔服务器磁盘清理20261112)。

<a id="20261112手动仓条件单终态查询修复"></a>

## 2026-11-12：手动仓条件单终态查询修复（已部署）

修复手动仓保护在 Binance 条件单已经触发、取消或过期时返回 `API error order does not exist` 的问题。Binance 的条件单精确查询现在按正常终态归一为空结果；已确认的旧止损会自动进入恢复补挂，刚提交但结果仍未知的请求继续保持原有幂等等待，不重复提交。新增 Binance 适配层、活动手动仓恢复和原始错误不展示回归；本地相关后端回归 **341 项／0 失败**，未执行真实开仓、撤单、止损、平仓或资金操作。

提交 **`7ed091ff61dabf54fb0653d01c9af336913aadc3`** 已推送并部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261112-full-7ed091f`。六个容器 healthy，公网健康、数据库／migration／scheduler 只读验收通过；本次切换仍在同一台首尔服务器内完成，不代表 iOS 客户端已经获得新包。重新进入持仓页或下拉刷新后，已结束的条件单不应再显示原始 `order does not exist` 错误；真实 Binance 交易动作本轮未执行。

## 2026-11-12：手动仓读取与 Maker 投影合并（已部署）

修复持仓读取遇到旧的 `submitted`／`recovered` 开仓请求时完全隐藏交易所真实仓位的问题；读取路径现在仍显示 Binance 实际仓位并创建只读外部投影，同时继续阻止新增风险开仓。若该仓位随后被确认是同一 Maker 请求的成交，投影原地升级为 Web 持仓并绑定成交订单号，避免重复创建活动仓位。

新增手动仓可见性与 Maker 投影合并回归；定向后端 `trading.test_external_discovery trading.tests trading.test_order_list` **164 项／0 失败**，隔离 MySQL／Redis **53 项／0 失败**。完整同源提交 **`b85356f5b387e4a7ea412163ec1b7262b4dadbbd`** 已推送并部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261112-full-b85356f`。没有真实开仓、撤单、止损、平仓或资金操作。

<a id="20261112完整同源部署"></a>

## 2026-11-12：手动仓位与 Maker 状态收敛修复完成部署

本轮完整整合源码已提交为 **`06619e7`** 并推送 `codex/integrated-ios`，后端同源发布到 **47.80.22.243（首尔服务器）** 的 `integrated-20261112-full-06619e7`。本地后端 `mobile positions trading` **728 项通过**，隔离 MySQL／Redis 回归 **53 项通过**；切换后六容器 healthy，公网健康检查、数据库／migration／scheduler 和源码清单核对通过。未执行真实交易、资金或保护单操作；iOS 源码已随提交交付，Xcode Cloud／TestFlight／实机安装仍需单独验收。

<a id="20261112手动仓位与-maker状态收敛修复"></a>

## 2026-11-12：手动仓位与 Maker 状态收敛修复（本地）

从 Maker 引入前后的开仓路径对照后，修复三处回归：`maker-status` 只读查询不再被账户 UNKNOWN 风险命令阻塞；Maker 订单明确撤销、过期或拒绝且零成交时，`TradeOpenRequest` 进入失败终态并保留统一委托卡片；持仓列表复用本次 Binance 仓位读快照创建手动仓本地投影，不再等待后台 10 秒扫描。读取路径不提交止损、撤单或平仓，外部仓保护仍由串行对账任务处理。

新增命令、Maker 终态、委托列表和无本地订单手动仓发现回归；后端 `mobile positions trading` **728 项通过**，iOS `PositionPageReuseTests` **7 项通过**，主 App／Widget／单测 `build-for-testing` 通过。未执行真实开仓、撤单、止损、平仓、资金操作或服务器部署。

<a id="20261111完整源码提交部署"></a>

## 2026-11-11：完整源码提交与同源部署

全部待交付改动以 `4fc9e9b` 提交推送，覆盖独立项目目录、统一委托与 Maker 终态记录、图表限价提交冻结及导航。发布回归查明既有市价分支返回函数而未下单，仅补齐两侧 lambda 括号；原 13 个失败全部转绿。MySQL 首轮发现测试对自增 ID 和 UNION 括号的假设，以 `14e1182` 修正测试后重新完整打包，52 项全部通过，没有绕过失败或更改业务排序。

北京时间 **01:54:57**，完整后端 `14e1182` 已部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261111-full-14e1182`。六服务 healthy，333 个归档文件及四应用容器各 319 个运行文件与 Git 完全一致；HTTPS、两个有效绑定的统一委托只读 GET、K 线／统计和鉴权 WSS 验收通过。数据库备份、回滚、基础设施与配置不变的证据见 [运维](operations.md#完整同源发布20261111)。未执行迁移、真实交易／资金操作或重放原 UNKNOWN 命令。

完整后端 1166 项零失败、6 项跳过，隔离 MySQL／Redis 52 项通过；iOS 34 项 host 及 Release／build-for-testing 编译通过，本轮未启动模拟器或执行 XCTest／UI。生产 Swift 与自动 Cloud 的 `4fc9e9b` 相同；云端、TestFlight 和手机状态分别见 [客户端交付](testflight.md#统一委托源码自动构建20261111)，不以推送或后端成功代替新包安装。完整验证范围见 [开发](development.md#完整交付验证20261111)。

<a id="2026-11-10统一委托与-maker-成交记录"></a>

## 2026-11-10：统一委托与 Maker 成交记录（本地）

持仓页“限价委托”改为“委托”，同一列表展示普通限价及未成交／部分成交 Maker，保留已成交、已撤销等终态卡片。新增只读统一列表，沿用账户／模式／绑定代际隔离；成交数量与金额分开，缺证据保留待核对，终态不提供撤单／追单。查看列表不会触发交易所请求或成交接管，原限价接口及交易执行路径保持原规则。主说明见 [页面](ios-web-parity.md#统一委托卡片20261110)与 [交易安全](trading-safety.md#统一委托只读视图20261110)。

旧接口缺失与旧界面 Maker 不可见均已复现；后端新增 API 与相关既有回归 **49 项通过**，最终 iOS 卡片 host **8 项**、原分页／页头 **25 项**、浅深色及挂单导航 UI **3 项**通过，App／Widget／UI 目标构建通过，并已查看截图。更广的既有 **162 项中的 13 项原有失败**与 HEAD 基线对照见 [开发](development.md#统一委托回归20261110)，不宣称全套测试通过。

仅本地实现和文档更新，未提交、推送、部署或上传 TestFlight。新增 API 需要与新客户端配套发布；未执行真实交易／资金操作，手机新包及真实账户自然订单流仍待验收。

<a id="2026-11-10独立项目目录整理"></a>

## 2026-11-10：独立项目目录整理（本地）

按用户要求，将整根从原 USDT 项目内搬到 `/Users/apple/work/TradeTools-Binance-iOS`，旧位置不保留嵌套副本或链接。原独立 Git 元数据归位至根目录 `.git`，继续使用既有 GitHub 历史与 `codex/integrated-ios`；源码按后端、iOS、鸿蒙、部署和文档保留模块边界。

迁移前后 640 文件校验、HEAD／索引及原 11 个未提交文件状态一致，既有 Swift／测试编辑原样保留。修正本地虚拟环境和验证链接，归档可再生鸿蒙缓存；根 README、协作规则、来源索引、运维和开发说明同步更新，历史交接原稿保留迁移索引。新路径的 App＋Widget 编译、后端系统检查、鸿蒙配置／导入／资源检查与 Git 连通完整性检查通过，详见 [开发验证](development.md#独立项目目录验证20261110)。

本轮只完成本地结构整理，未提交、推送、部署或上传 TestFlight。旧来源仓库会出现嵌套路径删除，来源 Git 索引／配置及其他工作区状态保持原样，未替其提交或发布。用户随后在设置中修正 Codex 绑定；2026-11-10 项目列表已确认新独立根，Git 仓库、分支及关键文件检查通过。已有本聊天仍缓存旧执行目录，继续显式指定新根；编译检查不代替手机验收。

## 2026-11-10：下单栏切换稳定、挂单线锁定与限价页导航（本地）

移除 Maker 市价下方额外说明，市价／限价切换不再改变下单栏高度。限价发送后固定本次确认的建仓／止损价格，未知结果也保持锁定；后端确认成功后显示可点击的“已挂单”，进入持仓模块的“限价委托”。未新增界面说明或真实改单功能。规则见 [页面](ios-web-parity.md#k-线下单栏稳定与限价挂单2026-11-10本地)和 [交易安全](trading-safety.md#图表与标准开仓共用流程2026-11-02)。

旧版 UI 两项共 5 处失败已复现；最终浅深色 UI **7 项**、定向单测 **19 项**、绘图 host **1 项**全部通过，并已查看截图。证据与范围见 [开发](development.md#限价下单栏稳定与挂单导航20261110)。只使用无网络替身，未执行真实交易；本轮未提交、推送或部署，没有服务端变更，手机新包仍待验收。

## 2026-11-10：确认弹窗修复完整源码交付与发布核验

按用户“全部提交 部署”授权，将整合工作区全部 6 个待提交文件（共用弹窗、单测／UI 回归及主题文档）以 **`bc6f49b`** 提交推送至 GitHub `qoqkeep-create/binance` 的 `codex/integrated-ios`。没有修改父 Gitee、遗漏其他工作区改动或加入忽略的凭证／构建产物。验证沿用下节已完成结果，本轮只做交付与只读核验，不重复真实交易测试。

2026-11-10 **17:28～17:30（北京时间）** 核验 **47.80.22.243（首尔服务器）**：当前仍为 `integrated-20261109-maker-f1f8254`；发布目录内 329 个后端／部署文件与当前源码一致，四个运行中应用容器各 317 个 Python／requirements 文件也逐项匹配。六服务 healthy，公网 HTTPS 深度健康 200，database／migrations／scheduler 均通过。本次及此前尚未发布的提交均无新增后端差异，故无需重建／重启或切换 release；没有部署缺口，没有迁移、修改环境或操作既有持仓。

`bc6f49b` 已自动触发 Xcode Cloud 运行 `998edbdc-2572-4a58-aab9-bd14e4f6bfcb`，截至 **17:30** Test／Archive 均为 **in_progress**；客户端新包、TestFlight 分发和手机安装尚未确认，详见 [TestFlight](testflight.md#确认弹窗修复自动构建2026-11-10)。交付记录另以文档提交补齐；证据在忽略目录 `.integration-runtime/ModalDeliveryNov10/`。

## 2026-11-10：开仓二次确认越出屏幕修复（本地验证）

修复共用局部 overlay 将 K 线底部票据当作弹窗布局容器的回归。改用无系统动画的屏幕级透明宿主，保留卡片／蒙层 fade、环境、提交锁和嵌套；连续弹窗等待前一层关闭，排队中取消也释放透明层。根因、失败对照和验证证据见 [开发](development.md#确认弹窗屏幕宿主20261110)，当前规则见 [页面](ios-web-parity.md#共用确认与持仓操作弹窗2026-11-10本地)。

定向模拟器单测 **10 项通过**，独立 fade 渲染 host **2 项通过**；实际 UI 的 **4 个不同用例通过**，覆盖 iPhone 18 Pro 与 375×812 pt iPhone 13 mini，市价／限价确认浅深色、持仓止盈／保本损／立即平仓、嵌套策略确认与管理返回。最终源码的深色开仓和浅深色嵌套流程复验 **2 项通过**，不重复计数。已查看截图并确认完整操作行在屏幕内；没有把编译或 AX 元素存在当成布局验收。

本节记录本地验证阶段；用户随后授权全部提交部署，源码交付与服务器核验另记。没有服务端变更；未执行真实交易、撤单、资金操作或真机／最低 iOS 17 验收。

## 2026-11-10：K 线返回无闪烁恢复（本地）

完成短时间后台返回与 30 分钟恢复的加载交接调整：短返保留旧 K 线并静默后台更新；达到 1800 秒时保留旧图，在顶部播放小加载动画，待新 epoch 实际首帧呈现后再替换并滚到最新。移除正常恢复状态的额外文字提示，修复首次 ready 重复切 epoch 及恢复定时任务反复启动的问题。真实模型／管线 host 81 项回归和主 App Debug 模拟器构建通过。已提交 `d34be47` 并推送 GitHub `qoqkeep-create/binance` 的 `codex/integrated-ios`；本次没有服务端文件，因此未部署 47.80.22.243（首尔服务器），也未执行真实交易／资金操作。

## 2026-11-09：Maker 开仓链路部署到云能服务器

按用户明确要求，已将 GitHub `qoqkeep-create/binance` 的 `codex/integrated-ios` 提交 `f1f8254` 部署到 **47.80.22.243（首尔服务器）**。`current` 已切换到 `integrated-20261109-maker-f1f8254`，四个 Python 应用服务使用同一新镜像，MySQL／Redis 使用原有镜像和持久化卷。

部署前只读确认活动持仓 1、未完成命令 0、待成交限价 0；迁移检查、应用健康检查和公网 `/integrated/v1/health`（200）通过，部署后活动持仓仍为 1、未完成命令仍为 0。没有执行真实 Binance 开仓、撤单、资金划转或撤保护单。首次发布脚本因 release 环境链接缺失中止，修复后以不触碰基础容器的方式完成应用切换。详细发布与回滚边界见 [运维](operations.md#maker-开仓链路发布2026-11-09)。

## 2026-11-09：Maker 开仓真实执行链路（本地实现）

- 后端扩展 `execution_mode=maker`：按盘口和 tick 计算价格，以 Binance Futures `GTX` 提交 post-only 限价单；新增 Maker 状态查询、撤单后剩余数量市价补单命令。未知撤单不会继续发市价，成交确认后才接管本地持仓和止损。
- iOS 开仓页增加持续 Maker 状态弹窗、取消／市价切换按钮；普通市价开仓和 Maker 成交均改为持久“开仓成功”弹窗，并可查看持仓。
- 新增逻辑均保留注释说明 GTX、未知结果、部分成交和成交接管边界。已完成 Python 语法检查和 iOS 模拟器 Debug 构建；当前机器 Django 测试被环境 Django 版本不支持模型 `db_default` 阻断。未连接真实 Binance、未执行真实开仓／撤单、未部署或实机验收。

## 2026-11-09：持仓市价止盈预计盈亏展示（本地未提交）

持仓卡片已设置市价止盈时，在触发价后追加括号盈亏，例如 `120.00（+20 U）`；限价止盈继续只显示价格。优先读取现有接口 `manual_take_profit_pnl`，旧响应缺字段时由客户端按开仓均价、触发价和剩余仓位兜底计算。新增展示回归覆盖正负值、限价分支和兜底计算；本地 `test_position_fee_presentation.py` 16 项通过，iOS 测试目标 `build-for-testing` 通过。本轮按要求仅保留本地改动，未提交、推送、部署或执行真实交易。

## 2026-11-09：持仓弹窗原位淡入与 Maker 能力核对

持仓“添加自动止盈”“设置保本损”“立即平仓”统一使用当前页面的 overlay 弹窗宿主，移除 `fullScreenCover` 带来的系统上下移动画；自动止盈策略选择器改为带蒙层的居中卡片，选择确认继续使用嵌套 fade，策略管理保留系统 sheet。`test_modal_fade.py` 两项渲染回归和 App／测试目标 generic iOS `build-for-testing` 通过，未启动模拟器或进行真实交易，手机动态手感待新包验收。

只读核对确认当前 USDⓈ-M Futures 普通限价单可用 `timeInForce=GTX` 实现 Post Only，无法作为 Maker 时返回 `-5022 GTX_ORDER_REJECT`；当前代码仍使用 GTC／市价路径，Maker 选项未实现、未部署，待用户决定拒单重试和价格策略后再设计。

## 2026-11-07：后台恢复独立计时源码交付

用户同意补齐后台返回／重连的完整计时。新 trace 覆盖恢复入口至实际首帧，来源复用原 `load_started.value`；重复 ready 合并，后台结束未完成记录，手动重试／切周期隔离，20 秒恢复截止立即上报，保留失败请求证据。旧图、迟到 HTTP／场景／呈现及旧定时器不能结束或污染新 trace。当前规则见 [行情](market-data.md#chart-recovery-diagnostics-20261107)。

本批以 `337f125` 为基线，沿用本轮“改完后直接提交推送”的授权交付 GitHub `codex/integrated-ios`，包含上轮只读排查留存文档。原版新增回归明确失败；最终 **81 项 host、9 项既有后端契约及 App／Widget Release 构建通过**，五种来源通过原 serializer；本轮未启动模拟器，准确验证与初始失败见 [开发](development.md#chart-recovery-diagnostics-20261107)。没有后端改动／迁移／部署或手动 TestFlight 上传；新包分发、手机恢复报告及 5～8 秒根因仍待实际取样，不能将诊断完善写成提速验收。

## 2026-11-07：后台返回 K 线耗时只读排查

针对用户确认的后台返回场景，21:50～21:58（北京时间）只读查询 **47.80.22.243（首尔服务器）** 的诊断表、固定计时日志、访问状态与资源。没有改应用、数据库、缓存、网络配置或部署；当前 release 仍为 `integrated-20261106-full-7e29236`。已发现首帧后后台恢复未另建 trace 的缺口，实际模型隔离回放“读取两次／报告一份”明确复现，未实施修复。两次十多秒取消请求的 history 仅 335／70 ms；当日现有成功记录未达到 5 秒，不能据此否定未被完整记录的恢复等待。

样本分段、旧版慢记录与当前恢复的区别及建议统一见 [行情](market-data.md#background-chart-latency-20261107)，取证范围见 [运维](operations.md#图表加载诊断)，待办见 [已知事项](known-issues.md)。该只读阶段仅文档留本地、未提交／推送；用户随后确认实施，上方独立计时交付一并收录这些文档。没有用本地回放或容器瞬时状态代替手机后台恢复验收。

## 2026-11-07：30 分钟离线恢复与明确加载状态

用户将离线阈值最终确定为 30 分钟并确认其余方案。本批以 `7749754` 为基线，沿用本轮“改完后直接提交推送”的授权交付 GitHub `codex/integrated-ios`。未满 1800 秒保留旧图并提示恢复，达到阈值后遮住旧图、读取完整新快照，当前首帧真正呈现后再撤动画；离线／失败／20 秒恢复超时显示重试。保留历史、分页和 Metal 宿主；新连接、重试和切周期可重开恢复，普通数据就绪补读继续工作，旧回调不得污染新恢复。

最终 host **74 项**、完整 iOS 单测 **436 项**及 App／Widget **Release 构建**通过，已查看浅深色错误提示截图；初始失败与修正过程见 [开发](development.md#30-分钟离线恢复2026-11-07本地)，当前机制及边界见 [行情](market-data.md#30-分钟离线恢复2026-11-07本地)。本轮仅客户端源码交付，没有后端部署或手动上传 TestFlight；自动构建／分发和新包真机长时间离线、恢复速度与点击重试仍需分别验收。

## 2026-11-07：Live 固定状态与加载画面交接

按用户后续反馈，取消 Live 呼吸及转圈，活动创建成功后常驻黄色，关闭恢复未开启色。修复 K 线场景已生成、首帧尚未呈现时提前移除加载提示的空档；动画与遮挡改由同一宿主在当前首帧呈现后撤下，错误提示继续可见。共用页面／账户、行情和保证金重复刷新等待实际在途读取及必要跟随读取结束，保留请求合并和身份隔离；停止／重启后的晚行情、自选成功及失败回调不能覆盖新状态。

本批以 `2753242` 为基线，沿用本轮“改完后直接提交推送”的授权交付 `codex/integrated-ios`；实际验证、首次失败与最终结果统一见 [开发](development.md#加载交接与-live-普通切换2026-11-07本地)，当前规则见 [行情](market-data.md#首帧加载提示与画面交接2026-11-07本地)、[页面](ios-web-parity.md#标题栏设置与刷新2026-11-07)及 [浮窗](ios-floating-positions.md)。本次仅客户端源码交付，首次安装／升级后进入图表的真实耗时、自动构建分发及新包实机效果仍需分别验收。

## 2026-11-07：归集资金选择器圆角与主题底色

按本轮后续反馈，将归集资金顶部“划转／转账／记录”的选中项和轨道统一为 12 pt 圆角，与同面板底部提交按钮一致；未选中区域恢复浅色 `#E5E7EB`／深色 `#333B47` 底色。当前规范见 [页面](ios-web-parity.md#归集资金选择器2026-11-07)与 [资金](capital-and-transfers.md#原生划转与转账2026-11-02)。本批以 `1c3274a` 为基线，沿用用户“改完后直接提交推送”的授权交付 `codex/integrated-ios`。

资金生产方法 host **8 项／0 失败**、主 App／Widget 无签名 **Release 构建通过**；源码检查确认两处选择器圆角与提交按钮相同，轨道与页面底色的最大 RGB 通道差分别为 16／22。按简单调整不启动模拟器的已有偏好，中止了预备 UI 验证并撤回临时测试，本轮不记为模拟器截图或实机验收通过。日志位于忽略目录 `.integration-runtime/CapitalAppearanceNov7/`。资金读取、提交和待确认锁定逻辑未改动；本次仅源码交付。

## 2026-11-07：二级页转场、统一标题与刷新交互源码交付

按用户“改完后直接提交推送”授权，以 `2c121eb` 为基线交付当前整合工作区全部安全源码、回归和文档到 GitHub `codex/integrated-ios`。共用小弹窗的禁动画事务只作用于系统 cover 宿主；持仓、策略、指标等标题统一 44 pt，正文首块统一 16 pt，持仓状态栏底色连续；设置开关靠右对齐，注册开关与管理员标题同行。Live 启动使用呼吸亮度，历史补全不再插入重复文字，下拉刷新在请求完成、指示器收起后才让内容归位。

本轮验证涵盖完整 iOS 单测、生产方法 host、浅深色布局截图／像素检查，以及行情编辑、信号／持仓到 K 线、策略嵌套返回、指标往返、设置开关和共用刷新；实际结果、首次失败与验证限制见 [开发](development.md#导航统一标题与刷新停留2026-11-07本地)。当前实现见 [页面](ios-web-parity.md#标题栏设置与刷新2026-11-07)和 [持仓浮窗](ios-floating-positions.md)。本次仅源码提交推送，不部署后端、手动上传 TestFlight 或操作真实交易；自动构建、分发和新包实机结果仍需分别验收。

## 2026-11-06：系统组件与透明小圆角分段源码交付

按用户“完成后直接提交推送”授权，以 `ba5cca2` 为基线，将整合工作区全部待提交改动一并交付 GitHub `codex/integrated-ios`：系统大面板、原生开关、资金原生分段及配套回归和文档。资金选择器根据截图反馈改为 **4 pt 小圆角**，去掉后方灰色轨道与外层背景／描边，保留黄底、44 pt 高度、字号和原资金操作锁；系统继续负责选择与无障碍。

迁移阶段本地 **27 项 host、3 项模拟器单测、14 项不同 UI 用例及 App／Widget Release 构建通过**；最终分段样式又通过 **10 项 host、2 项 UI 和 Release 构建**，已逐一核对三种选中状态的浅深色六张截图。实际范围和证据见 [开发](development.md#系统大面板开关与资金分段迁移2026-11-06本地)，现行视觉见 [页面](ios-web-parity.md#大面板开关与资金分段迁移2026-11-06本地)。没有遗漏上一批本地组件迁移，凭证、构建产物和运行证据仍保持忽略。

本批仅客户端源码与文档交付，需要新客户端安装；自动构建结果、TestFlight 分发、手机效果和最低 iOS 17 兼容尚未验证。未部署后端、手动上传 TestFlight 或执行真实交易／资金操作。

## 2026-11-06：持仓原生分页与空仓灰态源码交付

交付提交 **`ba5cca2` 已推送**。按用户“先提交推送，再改系统组件”授权，以 `4bc7a5a` 为基线，将当前整合工作区全部未提交改动交付 GitHub `codex/integrated-ios`：持仓三页原生跟手分页、独立滚动位置和分页保留，空仓灰色 `0%`、盾牌缩小 10%，以及模拟器替身、回归和组件盘点文档。没有摘选或跳过其他改动。生产输入哈希仍与 **25 项 host、3 项原生容器单测、9 项不同模拟器 UI 和 App／Widget Release 构建**一致；范围与证据见 [开发](development.md#持仓原生分页与系统组件盘点2026-11-06本地)。

此次仅交付客户端源码与文档，未执行后端部署、手动 TestFlight 上传或真实交易。GitHub 推送、自动构建、TestFlight 分发和手机安装分别判断。用户随后授权的大面板／开关／资金页签系统组件改造属于后续工作，不包含在本次已验证交付中。

## 2026-11-06：持仓短滑与保证金空仓刷新源码交付

按用户“提交并推送”授权，以 `1adba3f` 为基线，将整合工作区全部待提交的盾牌放大／徽标加宽、按真实按下点累计 44 pt 即切页、空仓 30 秒／有仓及未知 2 秒刷新，以及回归和主题文档一并交付 GitHub `codex/integrated-ios`，没有摘选文件。已验证源码哈希仍与本地 **24 项 host、5 项模拟器 UI 和 App／Widget Release 构建**一致，链接及 `git diff --check` 通过；详细证据与首次失败原因见[开发](development.md#持仓短滑切页与空仓低频刷新2026-11-06本地)。

本次交付为 iOS 源码与文档；未执行后端部署、手动 TestFlight 上传或真实交易操作。推送后自动构建结果、TestFlight 分发与手机安装需分别确认，不能把源码交付写成手机生效。

## 2026-11-06：首屏提速上线实测验收（只读）

`bb5e53b` 的首屏同步补线／192 窗缓存／nginx gzip 已随 16:44 限定发布和 **17:43:52** 完整源码 `integrated-20261106-full-7e29236` 上线 **47.80.22.243（首尔服务器）**。19:26～19:29（北京时间）只读验收：SSH 核验 `current` 为完整发布、六容器 healthy、Redis `maxmemory` 实际 268435456（256MB）、宿主 snippet 含 gzip 配置、API 容器内 `MAX_WINDOWS = 192` 与 `SYNC_FILL_*` 常量在位。

公网独立探针（QA 鉴权 GET `/api/market/klines`，4 币种×12 样本）：TTFB 中位 147.8 ms、完整响应中位 401.4 ms、服务端 `history` 热窗 6.8～17.3 ms（首轮冷读最高 388.7 ms）；`stale` 0/12、`historyPending` 1/12（BTC 4h 首轮，次轮已消除）。identity 请求确认应用不再压缩，gzip（约 66～72 KB／423 KB）由 nginx 承担。部署后真机 `ChartLoadReport` 49 份 displayed 样本（18:13～19:19）对比部署前 49 份（14:46～16:20）：首帧中位 1119→**766 ms**（max 8901→4001）、服务端 history 中位 130.3→**20.6 ms**、TTFB 中位 291→209 ms、传输中位 219→199 ms、ready 后首帧中位 115→99 ms（max 7836→1454）、首屏多次请求 4/49→**2/49**。

归因限制：完整发布同时包含共享行情分发等其他改动，两组样本时段与用户行为不同且为蜂窝网络，不能把全部降幅单独归因于本轮三项；上述为观测对比，不是受控 A/B。证据在本机忽略目录 `.integration-runtime/SyncBackfillNov6/`（`wire-after.json`、`post-release/reports-summary.json` 及日志），基线为 `.integration-runtime/FirstScreenDeployNov6/` 的 `wire-before.json`、`reports-summary.json`。仅只读查询，无部署、缓存变更、交易／资金／保护单操作。实现与本地验证见[开发](development.md#首屏同步补齐与传输调整2026-11-06)，机制见[行情](market-data.md#首屏同步补齐与传输调整2026-11-06)。

## 2026-11-06：推送 App 入口说明以触发修复版自动构建

用户授权在 `ab37c98` 之后做少量文件修改并提交 GitHub，触发包含通知单测修复的新构建。主 App 入口仅补充通知责任说明注释，全部待提交 Build 49／50 核对文档一并交付；本地已通过的 402 项单测、15 项 host 与 Release 结果继续有效。自动启动、准确提交及新构建状态记录于[TestFlight](testflight.md#通知测试修复后的自动构建触发2026-11-06)，不把旧 `79f812b` 的重建结果当作修复版验收。

触发提交 **`3cf10c2`** 已推送；**19:10（北京时间）** 已通过该提交的 GitHub check 核实新 Cloud 运行 `411d8f9d-73b1-495f-a29f-186d8f3cd161` 自动建立，Test／Archive 均 queued。推送与自动触发已完成，尚不代表云端测试、TestFlight 分发或手机安装通过；本段验收后以纯文档提交补记。

## 2026-11-06：客户端 Cloud 通知测试失败排查（本地）

旧云端 Test 报告明确出现通知恢复 `XCTUnwrap` 失败，同轮 Archive 成功；原因是 USDT 通知校验已生效，测试样本仍为 BTCUSDC。本地修正样本，补实际导航、非法币种拒绝和规范化覆盖，快速脚本改用真实模型及 Xcode 通知载荷用例。临时签名模拟器 **402 项零失败／零跳过**，通知 host **15 项通过**，App／Widget Release 构建成功；磁盘耗尽、模拟器启动中断和首次无签名 Keychain 失败均独立记录，未算作通过。证据与复验方式见[开发](development.md#cloud-通知测试失败与本地-xcode-复验2026-11-06)。用户随后明确授权“提交全部改动到 GitHub”，本批以 `2426a3e` 为基线，将测试、快速脚本及全部四份排障文档共六个文件一并提交推送 `codex/integrated-ios`。未修改 Apple 工作流或追加后端发布；原客户端云端 Test 截至 18:42 仍运行中，本次修正的云端结果待新提交验证，见[TestFlight](testflight.md#cloud-通知单测阻塞排查2026-11-06)。

## 2026-11-06：全部源码提交推送与完整后端部署

按用户最新要求，将当前全部改动及此前已推送但尚未上线的配套后端一并交付：换根修复和完整交付规则 `79f812b`，MySQL 事务测试兼容修正 `7e29236`，均已推送 GitHub `codex/integrated-ios`。后续授权推送／部署默认覆盖整个整合工作区，规则已写入 `AGENTS.md`，不再静默使用限定包排除其他改动。

**17:43:52（北京时间）**已在 **47.80.22.243（首尔服务器）** 发布 `integrated-20261106-full-7e29236`，四个 Python 服务同源且全量来源哈希通过，六服务 healthy。数据库备份校验通过，仅新增四张通知相关表，保留 MySQL／Redis／AOF／环境与 nginx；此前共享分发、新增周期、账号权限／短 Key 及保证金／浮盈任务均随完整源码上线。三连接行情各收到实时数据且 Redis 仅 1 条 Pub/Sub 连接，公网历史／统计／gzip／WSS／新增 2h 读取通过。完整范围、备份和回滚见[运维](operations.md#完整同源发布2026-11-06)。

后端最终运行器 1141 项、零失败、6 项 opt-in 跳过，另 55 项独立 MySQL／Redis 全通过；iOS 64 项 host／Release 结果保留。Cloud、TestFlight 和手机状态分别记录于[客户端交付](testflight.md#换根修复与完整源码交付2026-11-06)；没有手动测试通知、真实交易、划转或撤保护。换根修复仍需要新客户端安装，手机多周期连续换根待验。

## 2026-11-06：K 线换根时旧尾线消失修复（本地）

已复现多个周期换根时旧尾线从帧中消失：ticker 直接覆盖唯一尾线，缺可信收盘时的 Socket 未确认屏障也被下一根覆盖。本地改为在有界显示历史保留 `.unverifiedClosed`，可信 close 原位校正；分页／旧快照不升格未确认数据，真实指标只提交可信前缀，临时显示指标使用缓存的值副本，乱序仍走原恢复流程。实现边界见 [行情](market-data.md#k-线换根时旧尾线连续保留2026-11-06本地)。

最小原版回放两项先失败；修复后新增六项与既有恢复／快速路径共 **64 项 host 回归通过**，覆盖 1m／5m／1h／周线实际场景图元及迟到数据；App／Widget Release 构建通过，证据见 [开发](development.md#k-线换根连续性回归2026-11-06本地)。本地修复阶段保留本地，没有服务器、交易或资金操作；后续提交推送和完整后端发布见本页上方记录，需要新客户端，手机换根效果待验。

## 2026-11-06：Qoder 首屏改动推送与后端发布

按用户授权交付 Qoder 已提交的 `bb5e53b` 和此前本地 `261cf59`，推送 GitHub `codex/integrated-ios`，由现有前端自动构建流程处理；未手动上传客户端，Cloud／TestFlight 和手机安装未核实。

16:44:27（北京时间）已将三项行情改动限定部署至 **47.80.22.243（首尔服务器）**：stale／缺口一次请求内有界补线、历史窗口 64→192、gzip 移交 nginx。Redis 正常停机后保留原 AOF 卷与二进制镜像重建，实际 `maxmemory=256 MiB`、容器 `320 MiB`；宿主 snippet 同步、检查与 reload 完成，API／market 配套更新。六服务健康，worker／scheduler／MySQL 容器与镜像、环境文件保持原样，数据库及停机后的 Redis 卷备份校验通过，仅检查迁移。版本、Compose 完整文件链及保留 Redis 扩容的回滚见 [运维](operations.md#首屏补齐redis-扩容与-nginx-压缩发布2026-11-06)。

当前 HEAD 定向 299 项、两个真实基线限定包各 277 项回归通过；16:45:12 公网健康、鉴权 WSS、实时 K 线／ticker、1500／2 根及统计通过，nginx gzip 69910 bytes／解压 JSON 423036 bytes。没有真实交易、资金、保护单或通知操作；手机首帧收益仍待发布后同条件 `ChartLoadReport`，本轮新增真实报告 0 份，不能以旧报告或健康检查替代。测试范围见 [开发](development.md#首屏同步补齐与传输调整2026-11-06)。

本次限定后端不含账号注册权限、短 Key 新字段、保证金 Echobell／新迁移、共享分发或新增周期。此前账号界面及通知导航源码随本轮推送，后台相关能力仍待后续发布；当前实现与待验状态已同步到配置、行情、认证、通知和已知事项。

## 2026-11-06：账户入口、注册权限与保证金通知

持仓三页签整体增加 8 pt 左内边距；头像固定账号首字母，解绑左侧显示最多 12 字符的 Key 脱敏标签。设置“开启注册”仅对 `qqqqqq@qq.com` 显示并允许后端写入，其他管理员也不能绕过。App 仓位通知使用结构化币种直达 K 线，支持模式和冷启动恢复，新增接收用户校验。界面／接口规则见 [认证](ios-authentication.md#账户标识与注册权限2026-11-06本地)及[页面](ios-web-parity.md#账户入口与页签对齐2026-11-06本地)。

新增独立后台保证金 Echobell 监控，按精确比例严格 >75% 触发，同一超限仅一次，回落重新武装；按有效账号／模式／绑定代际隔离，事件持久化，网络锁外发送，与浮盈共用冷却。只复用既有指定用户的通道，不广播其他账户，不改交易／资金／保护策略。支持范围、配置、迁移和时效限制见 [通知](signals-and-notifications.md#保证金-echobell-与-app-币种导航2026-11-06本地)。

后端隔离 164 项、通知 host 12 项、保证金 host 19 项（含 72 组页头布局）、系统 UI 4 项通过，主 App／Widget Release 构建通过；新增表迁移及无遗漏检查通过，已查看模拟器截图。

本任务当时只本地提交；后续已随本页顶部首屏批次推送 GitHub，但本次限定行情后端不包含这些服务端功能，新包构建／安装未核实。未发送真实 Echobell／APNs 通知，没有真实交易／划转／撤保护单。验证证据见 [开发](development.md#账户入口与保证金通知2026-11-06本地)。

## 2026-11-06：持仓紧凑切页与保证金双卡片

针对切页挪位和滚动宿主重建，固定紧凑标题宽度、保留原生滚动容器并惰性构建列表，返回近期成功持仓复用数据。确认空仓时显示 `0%`，详情仅显示“未开仓”；有仓保留本地计算明细，币安实时比例独立卡片置顶。前台读取间隔 5→2 秒、缓存 3→1 秒，交易事件绕过旧缓存并合并追读，风险／持仓刷新提前到通用资料请求之前。规则与当前支持范围见 [资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)，显示行为见 [页面](ios-web-parity.md#保证金徽标与手势切页2026-11-05本地)。

旧空账户回归已复现，当前 19 项客户端 host（含 72 组页头布局）、33 项后端及 63 项实际旧基线限定包回归通过，App／Widget Release 构建成功；6 项不同系统 UI 回归均已通过，截图与分轮结果见 [开发](development.md#持仓紧凑切页与保证金双卡片2026-11-06)。未量化实机切页改善，也没有真实开平仓／划转／撤保护单测试。客户端需新包，GitHub 交付与 API 限定发布状态在本节后续记录；不能把推送源码视为手机安装完成。

源码以 `ba4b9e0` 提交，按授权交付 GitHub `codex/integrated-ios`。2026-11-06 15:36:55（北京时间）将只读保证金接口限定部署至 **47.80.22.243（首尔服务器）**，只替换 API，其余五服务及环境不变；15:37:15 复核六服务健康、运行哈希、公网健康／匿名鉴权及禁 SQL／网络的进程内替身通过。数据库备份校验完成，仅检查迁移。实际版本、归档及回滚见 [运维](operations.md#保证金只读接口限定发布2026-11-06)。本轮未手动上传／分发 TestFlight 或核实手机构建，界面效果与真实更新延迟仍待新包实机验收。

## 2026-11-06：持仓界面 GitHub 与 Cloud 交付复核

用户怀疑字号、刷新及保证金样式漏提交。本次 fetch 后核对：三个实际生产 UI 文件与本地及已推送 `c96fcbc` 逐字一致，提交在当前 GitHub 分支历史中，未发现漏推／回退。公开 Xcode Cloud Required Test／Archive 均成功；准确构建号、TestFlight 分发与手机所装版本因 Apple 详情要求登录及缺少手机构建号未能确认。证据、字号现状和客户端更新边界见 [TestFlight](testflight.md#持仓界面源码交付核验2026-11-06)。

本轮仅修正文档中仍写“未提交推送”的旧状态，并提交推送核验记录；界面源码已有对应交付，不创建重复实现或空提交。没有新增 UI／Release 测试、服务器部署、TestFlight 上传／手动分发或交易操作。

## 2026-11-06：统计隔离与旧历史窗口回收

按授权完成第一批两项：六路后台统计复用最小时间上下文，不再完整读取或晋升前台历史缓存；闭合历史提交后原子回收同流旧 revision 窗口，写入时拒绝迟到的旧构建。保留缺失上下文退避、事务回滚、预热让位、冷读合并和 SQL 降级，未改变客户端／接口／配置／数据库结构。现行实现与剩余候选见 [行情](market-data.md#后台统计与历史缓存生命周期2026-11-06)。

修改前定向回归已复现问题；最终当前完整行情 114 项通过，两个实际旧基线限定包各 92 项通过，证据见 [开发](development.md#历史缓存生命周期与统计隔离2026-11-06)。核验 47.80.22.243（首尔服务器）发现 API／market 尚未运行共享分发，因此修正此前提速归因；本次使用两个限定行情包，发布状态见 [运维](operations.md#历史缓存与统计限定发布2026-11-06)。无真实交易／资金／保护单操作、TestFlight 上传或新手机延迟实测；源码已以 `a91850b` 提交推送至 GitHub `codex/integrated-ios`。

2026-11-06 02:14:01（北京时间）限定部署至 **47.80.22.243（首尔服务器）**，分别保留旧 API／market 基线，仅替换两服务；六服务健康，其他四服务容器／镜像及环境不变，数据库备份通过、迁移仅检查。2026-11-06 02:15:17（北京时间）完成公网 HTTPS、鉴权 WSS、订阅确认、实时 K 线／ticker、1500 根／2 根历史及统计响应验收，发布与回滚证据见 [运维](operations.md#历史缓存与统计限定发布2026-11-06)。无需更新客户端。共享分发仍是已推送未发布状态，不把本次限定发布写成它的上线，也不据此量化实机提速。

## 2026-11-06：共享分发后再次对照 USDC

只读比较整合版 `7e8a4ab` 与 USDC `104d7d7`，核对所选当前 16 个、来源 12 个源码／部署文件及 SHA-256。共享分发已经缩小实时重复处理差异；新增明确候选为后台统计／前台缓存隔离、旧 revision 管理、统计通知按 kind 处理，并复核调度、定期校对、当前桶与场景余量。当次对照阶段候选尚未实施；后续前两项已按授权实现，优先级和正确性限制见 [行情](market-data.md#与-usdc-再次对照与后续方向2026-11-06)，证据范围见 [开发](development.md#usdc-再次源码对照2026-11-06)。

本轮仅更新五份文档并保留上一轮复盘，无业务代码、新测试／运行时基准、47.80.22.243（首尔服务器）核验／部署或 TestFlight 上传。来源目录、父 Gitee 及现有改动保留；文档未提交推送。

## 2026-11-06：App 未更新时的提速反馈与复盘

用户反馈 K 线“速度明显加快，几乎无等待”，并明确手机 App 未更新。将该反馈与既有本机对照分开记录：共享分发减少重复接收／解码已有证据，忙时排队、订阅复用和历史缓存状态是可能解释；新客户端缓存／Metal 改动不算本次新增收益，尚不能把半秒改善全部归因于低负载下不足 1ms 的分发节省。证据与限制统一见 [行情复盘](market-data.md#用户反馈与提速归因2026-11-06)。

本轮仅核对源码、旧对照及心跳口径，更新三份文档；没有新增测试、47.80.22.243（首尔服务器）部署／运行版本核验或 TestFlight 上传，没有业务代码与交易动作。该记录属于用户体验反馈，非本轮量化首帧验收；新增文档保留本地，未提交推送。

## 2026-11-06：共享分发器源码交付

按用户“提交推送”的明确授权，以 `c96fcbc` 为基线，将本轮全部 12 个源码、测试与文档文件交付 GitHub `codex/integrated-ios`。包含 API 共享 Redis 接收／解码与内存分发、重叠订阅去重、生命周期与突发调度修复，以及 USDC 机制取舍说明；实现及已通过的 105 项隔离回归、本机对照见下节与 [开发](development.md#api-共享行情分发器2026-11-06本地)。

本次仅核对已测试输入哈希、差异、文档链接、敏感内容及未追踪文件，不新增业务改动或重复记作新一轮测试。凭证、运行证据、构建、来源目录及父 Gitee 不参与；没有新增 47.80.22.243（首尔服务器）部署或手动 TestFlight 上传，真实手机延迟仍待后端发布后验证。

## 2026-11-06：API 共享行情分发器（本地）

按用户授权完成 API 内共享接收／解码和内存分发：按连接订阅合并 Redis 主题，处理通配重叠去重、实际订阅确认、取消、慢连接隔离和最后连接／进程关闭释放；原用户／模式过滤、每连接有界队列与 Redis 故障后 WSS 重连恢复保留。独立采集和跨进程 Redis 保留，完整直达网关及采集端无订阅先返回仍未实现，边界与 USDC 取舍见 [行情](market-data.md#api-共享行情分发器2026-11-06本地)。

旧版同一三连接用例先复现解码 9 次而非 3 次；新实现完整行情 105 项通过（0 跳过）。本机 30 连接／100 事件对照中，Redis 订阅客户端 30→1、解码 3000→100、进程 CPU 约 89.815→37.142ms；仅为回环 Redis／ASGI 证据，非手机或生产延迟承诺，详情见 [开发](development.md#api-共享行情分发器2026-11-06本地)。本轮保留本地，未提交／推送、部署到 47.80.22.243（首尔服务器）或上传 TestFlight，无真实交易／资金／保护单操作。

## 2026-11-06：本轮改动源码交付

按用户“提交推送”的明确授权，以 `fcffac9` 为基线收录本轮全部 15 个待提交源码、测试与文档文件，交付分支为 GitHub `codex/integrated-ios`。范围包括公共行情编码复用、持仓整页手势与页签字号恢复、刷新图标及松手位移修复、紧凑整数保证金率和去除比较符号；具体实现与已有验证见下方两节及 [开发](development.md#刷新图标稳定与保证金紧凑展示2026-11-06本地)。

本次只做源码交付及差异／敏感内容／链接／未追踪文件核对，沿用已通过的行情 94 项隔离测试、客户端 host／UI 与 Release 结果，不重复记为新一轮测试。父 Gitee、来源目录、凭证、运行证据和构建产物不参与；没有新增 47.80.22.243（首尔服务器）部署或手动 TestFlight 上传，源码推送不等于手机已收到新包。

## 2026-11-06：刷新图标稳定与保证金紧凑展示（本地）

刷新图标由约 10 pt 恢复为 20 pt，拖动和刷新共用顶部覆盖层；去掉松手后插入 28 pt 内容行造成的列表跳动，保留 70 pt 释放阈值及原生滚动。保证金徽标改为较窄的系统压缩粗体数字、整数百分比和个位补零，例如 `03%`、`100%`、`121%`；按用户后续要求去掉比较符号，明细继续显示精确值，原始风险判断不变。规则见 [页面](ios-web-parity.md#账户设置与紧凑刷新2026-11-05本地)与[资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)。

已在旧版实际 UI 复现 +28 pt 位移，修复后同一锚点回归通过；客户端 host 11 项及 72 组页头布局、最终 3 项模拟器刷新 UI 回归和 Release 构建通过。各页刷新及构建结果见 [开发](development.md#刷新图标稳定与保证金紧凑展示2026-11-06本地)。本轮保留本地，未提交／推送、部署到 47.80.22.243（首尔服务器）或上传 TestFlight；iPhone 动态手感待新包验收，没有真实交易／资金／保护单操作。

## 2026-11-06：公共行情编码复用、持仓整页手势与字号恢复（本地）

借鉴 USDC 的一次编码分发，公共 K 线／ticker／历史通知在 ASGI 完成订阅筛选后复用发布端原字符串，去掉每个连接重编码；私有身份过滤、内部字段清理、序列和有界发送保留。三个连接／三种事件的重复编码从 9 次降至 0 次，完整行情 94 项隔离测试通过。采集与 API 仍跨 Redis；共享进程分发器及无订阅先返回尚未实现，未声称线上端到端已提速，见 [行情](market-data.md#公共行情编码复用与-usdc-思路2026-11-06本地)。

持仓页原只监听 ScrollView pan，现覆盖页头按钮、卡片和空白区，按水平方向和距离切页；页面隐藏／图表／弹窗时停用，竖向刷新仍走原容器。页签恢复原 20 pt 基础字号／未选中约 15 pt，按可见字宽排布，过窄时平移保持选中项可见。同一坐标操作已在旧版归档复现失败、修复版通过；最终 3 项真实模拟器 UI、10 项客户端 host（含 54 组页头布局）及 Release 构建通过，范围见 [开发](development.md#公共行情编码复用与持仓整页手势2026-11-06本地)。

本轮保留本地，未提交／推送、部署到 47.80.22.243（首尔服务器）或上传 TestFlight，没有真实交易或资金动作。手机观感和真实网络延迟仍待新包验收。

## 2026-11-05：USDC 前端与推送源码对照

先完成下节当前全部改动的提交推送：`dd4e5db`，GitHub `codex/integrated-ios`，54 个文件。随后只读对比 USDC `104d7d7`：确认 Metal 总体架构与核心指标沿用，当前增加缓存／宿主复用、恢复屏障及更多交互绘制；USDC 实时经过进程内 dispatcher，当前经过 live cache／Redis PubSub／ASGI；HTTP 同步补线／统计与当前后台 pending 通知也不同。完整差异、源码入口、SHA 清单和性能边界已归入 [行情](market-data.md#与-usdc-的前端和数据推送对照2026-11-05)及[验证](development.md#usdc-前端与推送源码对照2026-11-05)。

本次对比只增加文档，没有业务代码修改、后端同条件压测、生产读取或新包实机验收；没有追加 47.80.22.243（首尔服务器）部署、手动 TestFlight 上传或交易动作。源码推送与手机构建、后端运行版本继续分开验收。

## 2026-11-05：当前全部改动源码交付

按用户“先把未提交全部提交推送”的授权，以 `2c491c2` 为基线收录当前全部安全源码、测试及文档，包括 K 线恢复／周期缓存／Metal 宿主复用／百分比、刷新与启动交接、弹窗、只读保证金率及持仓手势切页，以及此前运维和费用只读核验记录。交付使用整合版独立 Git 元数据与 GitHub `codex/integrated-ios`；补充忽略 Swift `.build/`，构建、凭证、运行证据和原 USDT／USDC 来源目录不纳入。

各主题已有验证见本页对应记录与 [开发](development.md)，最终图表相关 Release 通过；本次交付只做差异、文件范围与敏感内容检查，不把源码推送描述为新包安装或后端上线。没有新增部署到 47.80.22.243（首尔服务器）、数据库迁移、TestFlight 手动上传或真实交易／资金／保护单操作。

## 2026-11-05：保证金率与持仓手势切页（本地）

Live 左侧新增盾牌＋币安保证金率，维持保证金 / 保证金余额为主比例，绿／黄／红底色与文字同步；fade 明细顶部显示初始保证金合计及占用比例，逐笔列出杠杆、初始／维持保证金和标记价格盈亏。新增独立只读接口，按用户／模式／绑定代际缓存隔离，不使用最新成交价或可用余额代替分母；失败／过期不显示绿色零值。当前精确支持单资产 USDT 全仓，逐仓及多资产等明确不可用。见 [资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)。

三个持仓页签增加轻量水平手势切换，观察原滚动手势、只显示活动列表，限价与历史独立保留分页状态；不预加载相邻重列表。后端 32 项、客户端 10 项（包含 18 组顶部离屏渲染）通过，Release 与测试编译通过；实际手势和新包手机观感待验，证据见 [开发](development.md#保证金率与手势切页2026-11-05本地)。保留本地，未提交／推送、部署到 47.80.22.243（首尔服务器）或上传 TestFlight，接口与客户端需配套发布。

## 2026-11-05：周期缓存、Metal 宿主复用与首帧优先（本地）

针对周期切换重复下载与重新创建 Metal 的共同成本，实现同图表会话内最近周期缓存：有效期 10 秒、同一收线桶、最多 3 个非活动周期；热返回先显示新 epoch 的完整缓存画面，后台只取最近 2 根校正真实 OHLC／成交量。保留历史、统计、指标对象与分页；通知、缺口或跨桶升级完整快照，切换／取消隔离旧响应。Metal 宿主和 renderer 在加载期间保留，清理旧交互后绘制新状态；实际 GPU 提交携带 stream／epoch，首帧和 live 统计不接受旧周期回调。

完整历史响应的查询入口 `serverTime` 用于剔除已覆盖的订阅确认／历史通知；不能证明覆盖的消息在当前首帧呈现后合并读取，500ms 超时仅兜底释放补读。有效短时缓存的单纯订阅确认不再触发完整下载；真实就绪与恢复机制保留。实现、测试与测量范围见 [行情](market-data.md#会话内周期缓存与宿主复用本地实现)和[开发](development.md#周期缓存宿主复用与首帧优先2026-11-05本地)。

模型／管线 58 项、完整核心／诊断 174 项通过；追加呈现水位修复后最终模拟器定向 10 项、独立健康检查 6 项通过，generic iOS Release 构建成功。相同 500ms HTTP 的受控单次模型对照，返回 1h 完整 frame 就绪从 566.26ms 降至 0.0716ms，请求 limit 从 1500／1500／1500 改为 1500／1500／2，指标历史保持同一对象。离线宿主用例三次新状态到 GPU completion 代理为 18.1／13.0／8.5ms，宿主构造一次且 renderer 不变；上述均不是手机真实网络首帧。

本轮保留本地代码与文档，未提交／推送、部署或上传 TestFlight；受控 HTTP／模拟器结果不代替新包手机及真实网络验收。没有新增数据库迁移或交易、资金、保护单操作。

## 2026-11-05：周期切换耗时排查与十字线百分比（本地）

十字线右轴距当前价的百分比改为固定两位小数，归零统一 `0.00%`。定位后台 maintenance 使用前台缓存优先级而挤出用户历史窗口，修复为原有预热模式；按需补线仍正常填缓存并通知。真实字形先失败后通过，6 项绘制回归、2 项真实 Redis／repair 链路回归及完整行情 93 项通过（0 跳过），generic iOS Release 构建成功。当前／11 月 1 日／USDC 三模型使用相同 500ms HTTP 替身的对照均约 550–570ms，未测得模型变化新增半秒等待；不能推广为完整旧新版本性能相同。

22:03:39（北京时间）最后只读核验 **47.80.22.243（首尔服务器）** 50 份 Build 44 既有诊断、历史 SQL 与 Redis 窗口：首帧中位1121ms，存在未命中缓存的慢查询、传输和场景后等待；49份记录有多次历史读取。当时客户端没有周期缓存、每次重新创建 Metal 宿主，后续本地改进见上节；统计lane、SQL 与网络波动仍待验证。详细证据和结论边界归入 [行情](market-data.md#周期切换耗时与十字线百分比2026-11-05)，命令见 [开发](development.md#周期切换排查与百分比回归2026-11-05本地)，只读与版本边界见 [运维](operations.md#周期切换只读测量2026-11-05)。

本轮保留本地源码与文档，未提交／推送、部署、迁移或上传 TestFlight，没有新包真机性能验收；不将缓存修复描述为线上已提速，没有交易／资金／保护单操作。

## 2026-11-05：强平费用与余额只读对账

21:49（北京时间）最后按用户授权只读查询 **47.80.22.243（首尔服务器）** 的两笔近期平仓及相同绑定的币安成交、强平单和收支。逐笔订单身份、数量及价差盈亏相符；确认另有 `INSURANCE_CLEAR` 扣费，资金变动与当前余额闭合，而平台历史已结算净盈亏未包含这类费用。余额标题与费用口径的现状、待修复项及历史标记价快照的限制已归入 [资金](capital-and-transfers.md#强平清算费用与历史净盈亏2026-11-05线上只读核验) 和 [已知事项](known-issues.md)，查询边界见 [运维](operations.md#强平与费用只读对账2026-11-05)。本次仅新增本地排查产物与文档，没有修改业务代码或生产数据、发起交易／划转／撤单、重启或部署；未提交推送。

22:06 后续仅补查公开清算费率，确认按名义仓位计算的费用超过剩余保证金，实收扣款与余额上限相符；查询时费率、计算结果和历史快照限制已补入上述主文档，未修复或部署结算逻辑。

## 2026-11-05：K 线恢复、弹窗与边缘填充（本地）

K 线首次 socket ready 保留已经开始的历史读取；真实重连及后台返回在新快照完成前保留原完整图，暂存实时 K 线和报价，指标／分页也不能提前发布新 epoch。后台恢复不再依赖 socket 必须重连。移除主图左侧 4 pt 空带，保持正方形；限价草稿建仓／止损间填充覆盖整个右轴。持仓“自动止盈中”和“设置保本损”使用卡片／蒙层同一层的 0.16 秒原位淡入淡出；卡片兼容过滤成功开仓／限价成交绑定策略提示，实际策略／保护错误和完整执行日志保留。

旧实现已复现首次握手重复请求、恢复中提前发布、右轴无填充、左侧 8／12 物理像素空带与卡片提示未过滤；修复后 58 项 host 定向测试通过，最终主 App／Widget Release 与 arm64 测试目标编译成功。未启动模拟器或进行手机动态验收；命令、失败证据及范围见 [开发](development.md#图表恢复弹窗与边缘填充2026-11-05本地)。

只读查看 **47.80.22.243（首尔服务器）** 的 12 份现有 Build 44 手机诊断，成功首帧 548–2417 ms，两份后端历史准备分别约 1564／1924 ms；还存在传输和场景至呈现等待，不能由本地修复推断线上已经提速。样本和待验范围见 [行情](market-data.md#首次握手与后台恢复2026-11-05本地)。本轮源码与文档保留本地，未提交／推送、部署或上传 TestFlight，没有真实交易、资金及保护单操作。

同日后续补充：“策略和执行日志”从当前持仓与历史仓位进入时均显式使用 fade，卡片与蒙层同步 0.16 秒渐入渐出；日志加载后增高也保持原位。3 项定向 host 回归、generic iOS Release 构建和 arm64 测试目标编译均通过，范围见 [开发](development.md#图表恢复弹窗与边缘填充2026-11-05本地)。改动仍只保留本地，未提交推送／上传新包。

## 2026-11-05：下拉刷新触发与动画恢复（本地）

修复上次紧凑刷新改动造成的共同回归：页面回调仍在，但旧布局偏好测得的下拉距离始终为 0，刷新和动画均无法触发。公共组件改为观察原滚动视图的真实偏移与松手事件，继续保留半尺寸转圈和 70 pt 释放阈值。覆盖行情、持仓／限价／历史、信号、我的、交易命令，以及归集／操作／策略日志和内嵌记录；行为规则见 [页面规范](ios-web-parity.md#账户设置与紧凑刷新2026-11-05本地)。

四项离线模拟器 UI 用例分轮通过，包含旧用例先失败后通过、全部容器动画可见／结束收起、短拖不刷新、信号新内容和原滚动保留；主 App／Widget Release 构建成功。验证命令、截图及范围见 [开发](development.md#下拉刷新触发与动画恢复2026-11-05本地)。本轮保留本地，未提交推送、上传 TestFlight 或部署；iPhone 手感待新签名包确认。

## 2026-11-05：SSH 与 HTTPS 连通性复测

14:05～14:07（北京时间）按用户要求重新检查 **47.80.22.243（首尔服务器）**。22／80／443 均可连接；默认 SSH 身份被拒，使用已有项目密钥及严格主机指纹校验后认证成功，只执行 `id -un`，返回 `root`、退出码 0。HTTPS 健康连续三次 200，约 0.46／0.26／1.34 秒，证书校验和 database／migrations／scheduler 检查均通过。此前 22 阻断仅为 13:54～14:00 时点结果；没有修改服务器配置、主机信任或凭证，也未重查容器／数据库内容、执行交易／资金动作、重启或部署。最新边界已同步 [运维](operations.md#公网访问边界与安全核验2026-11-05)和[已知事项](known-issues.md)，仅保留本地文档，未提交推送。

## 2026-11-05：关闭 SSH 后的公网访问与安全核验

13:54～14:00（北京时间）对 **47.80.22.243（首尔服务器）** 完成低频只读探测。用户说明已在云后台关闭 22；本机 SSH 未接入，抽查数据库／Redis／Docker 管理端口未连通。HTTPS 健康连续三次 200（约 0.40～0.46 秒），14:00 复查仍通过；六个业务 GET 均拒绝匿名、匿名 WSS 握手 403、消息 pending 未配置凭证时拒绝读取。Django 管理登录页公网可达，注册仍为开放。

结合本地代码记录后台独立登录防护、公开深度健康检查成本、注册后用户写入与 WSS 连接配额等待加固项；未证实匿名任意数据库读写或远程执行，也未用压力／写入测试验证资源耗尽。线上全局防护、依赖补丁和数据库权限未核实。实际证据、建议及限制见 [运维](operations.md#公网访问边界与安全核验2026-11-05)，待办已链接 [已知事项](known-issues.md)。本轮无生产配置／数据变更、重启或部署，文档保留本地，未提交推送。

## 2026-11-05：启动图标交接与 Key 排查澄清

启动图标轻微位移定位为系统启动页按整屏居中、会话恢复页按安全区居中。修复为整个恢复页忽略安全区并填满窗口，两阶段共用 96 pt 的 `LaunchBrandMark`。上下安全区 59／34 pt 的真实 SwiftUI 离屏布局先复现约 13 pt 下移，再验证修复后坐标一致；资源与布局规范见 [品牌与认证](ios-authentication.md)，验证范围见 [开发](development.md#启动图标交接2026-11-05本地)。

实际视图离屏渲染 8 组对照全部通过，旧版重放全部失败；最终主 App／Widget Release 构建及 arm64 测试目标编译成功。未启动模拟器或执行 iOS XCTest／UI，手机冷启动待新签名包验收。源码、回归与文档保留本地，未提交推送或上传 TestFlight；上一轮服务恢复记录保留。

API Key 排查期间仅在 **47.80.22.243（首尔服务器）** 只读核对接管记录及无缓存私有查询；用户随后确认币安官方 App 中的 Key 实际未删除成功，因此结束此项排查，没有修改绑定、订单、保护单或接管规则。

## 2026-11-05：重启后 Redis 恢复与开机自启核验

按用户要求恢复 **47.80.22.243（首尔服务器）** 业务并确认开机自启。现场 Docker／Nginx 与六个容器已经自动启动，实际阻塞为 Redis AOF 最后 2,014 个零字节导致循环退出；BASE 和此前完整记录有效。先停止故障依赖及四个 Python 写入进程、完整备份并校验，在副本修复、禁网络实例加载成功后，仅替换原 INCR 的完整前缀，再按依赖顺序启动原容器。

12:59（北京时间）核验六容器全部 healthy、公网 HTTPS 健康 200、Redis AOF 读写状态正常；Docker／containerd／Nginx／证书续期 timer 均 enabled/active，六容器重启策略持久为 unless-stopped。原容器 ID、镜像、环境和挂载保持一致，MySQL 未重启或还原，没有新代码发布、迁移、幂等／命令状态重置、手动交易、资金或通知测试；未再次重启宿主。受限备份位置、哈希、恢复边界及维护步骤见 [运维](operations.md#重启恢复与开机自启2026-11-05)。本轮运维已在线应用，文档保留本地，未提交推送。

## 2026-11-04：订单价格框与持仓费用源码交付

订单右轴价格框浅色白底、深色灰黑底，开仓／止损／已挂止盈与草稿线连接框左边，不再穿框或覆盖最新价及十字线。手续费主项未确认时标“估”、确认后使用真实开仓费，保留括号“估总”；手续费及持仓盈亏使用 U，其他实际费用资产保留原单位。估总使用已确认开仓费加按费率计算的其余费用，现行 API 未提供的已减仓真实费用仍明确估算；缺失数据不冒充零。

13 项费用、3 项 Metal、9 项 SwiftUI 标签及 5 项线条检查合计 30 项本地回归通过，最终主 App／Widget Release 和 arm64 测试目标编译成功。未运行模拟器／UI 或真机，实际触摸与手机外观待新签名包验收；命令、重放失败证据及估算限制见 [开发](development.md#订单价格框接线与持仓费用展示2026-11-04本地)。

按用户后续“提交推送”授权，以 `fda0063` 为基线，将本轮 iOS 源码、回归脚本及主题文档通过独立 Git 元数据交付 GitHub 的 `codex/integrated-ios`。原 `.build/` 产物、凭证、签名、日志、IDE 状态及父 Gitee 仓库不参与。未追加 **47.80.22.243（首尔服务器）** 部署、手动 TestFlight 上传或真实交易／资金／通知操作。

## 2026-11-04：周期收藏与手续费简写源码交付

周期设置只管理收藏，支持 0–7 项，上方收藏与下方备选即时互移，分别使用选中样式／实心黄星与未选中样式／空心星；不在面板内切换图表。外层快捷栏精确对应收藏，设置按钮紧随实际数量；超限点击在面板自身显示“最多可选 7 个周期”。开仓模块实际手续费将 USDT 简写为 U，保留原 Decimal 计算、最多两位展示和其他资产单位。

周期偏好实际模型 Host 5 项、费用实际方法 Host 2 项通过，旧偏好模型重放有 7 处断言失败；最终主 App／Widget Release 构建及 arm64 测试目标编译成功。UI 用例已同步并编译，未运行模拟器或真机，实际触摸体感待新签名包验收。命令与证据见 [开发](development.md#周期收藏与手续费简写2026-11-04本地)。

按用户后续“提交并推送”授权，以 `69c486c` 为基线，将本轮 iOS 源码、回归脚本和对应主题文档通过独立 Git 元数据交付 GitHub 的 `codex/integrated-ios`。原 `.build/` 产物、凭证、签名、日志、IDE 状态及父 Gitee 仓库不参与。未追加 **47.80.22.243（首尔服务器）** 部署、手动 TestFlight 上传或真实交易／资金／通知操作。

## 2026-11-04：浮窗自适应高度与图表细调源码交付

浮窗每页最多 3 笔、超出每 5 秒轮播；视频按当前页 1／2／3 行改为 640×240／322／404，空状态为 640×240。源视图同比缩放，并随真实入队画面更新；短尾页和持仓减少后收缩高度，页脚贴合新底边。复用原控制器、最新帧背压、报价估值及账户隔离，不重建窗口或强制清空图层。系统窗口最终尺寸、用户缩放与动态重排仍待真机验收。

本次也交付上轮尚未提交的图表细调：80×20 pt 持仓开仓／止损标签、72×20 pt 待开仓标签、固定字号与图内浮盈最多一位；右轴同色框白底价格低于最新价及十字线。费用最多两位并统一字号，已持仓止盈正文色；持仓红绿实心图标、黄条上移及指标详情项本机记忆。确认开仓绑定策略提示行已不存在，修正界面文档中遗留的旧标签尺寸描述。

真实视频缓冲／分页／生命周期等 Host 41 项通过，旧实现重放有 10 处断言失败；上轮标签 8 项、费用等显示 15 项、Metal 层级 3 项及原线条 5 项验证见 [开发](development.md#图表价格标签与持仓细调2026-11-04本地)。最终主 App／Widget Release 构建与 arm64 测试目标编译成功，未启动模拟器、进行实机验收或真实交易／资金／通知操作。命令和证据见 [本轮验证](development.md#浮窗自适应高度与源码交付2026-11-04)。

按用户“完成后和之前的一起提交推送”授权，以 `9a8e545` 为基线，将两轮 iOS 源码、回归与对应主题文档通过独立 Git 元数据交付 GitHub 的 `codex/integrated-ios`。原 `.build/` 产物、凭证、签名、日志、IDE 状态和父 Gitee 仓库不参与。未追加 **47.80.22.243（首尔服务器）** 部署或手动 TestFlight 上传；源码交付与手机安装分别验收。

## 2026-11-04：图表顶部、归集筛选与全部待提交源码交付

本次移除 K 线顶部独立设置按钮，指标／杠杆右移，星标下新增“自选”；行情标题改为“合约自选”。归集资金页签点击即选中，品牌色背景独立用 0.2 秒平移，数据异步读取；分离读取与提交忙碌状态，并以 UUID／页签／动作／账户／取消状态阻止旧成功、错误及清理覆盖新页面。真实提交、待核对锁定与原 request_id／plan_token 流程保留。

新增真实方法提取的资金页签 host：旧实现 8 项中 6 项失败，修复后 8／8 通过；最终主 App／Widget generic iOS Release `build` 与 generic Simulator arm64 `build-for-testing` 均成功，仅编译、未启动模拟器。鸿蒙现有 122 项测试、公开工程检查和 TypeScript strict 通过，正常源码同步后原生 HAP 构建成功（4.960 秒）。指标参考用实际 Swift 生成器重算，全部数值未变，仅同步金额展示源文件校验值。证据在 `.integration-runtime/HeaderCapitalPublish/`、`.integration-runtime/CapitalTabs/`，命令及边界见 [开发](development.md#图表顶部归集页签与整批源码交付2026-11-04)。

用户明确授权“完成后全部提交推送”，以 `194d1e7` 为基线，将本次与此前未提交的 iOS、鸿蒙前三批复刻／图表票据、测试及主题文档一起交付 `codex/integrated-ios`，通过既有独立 Git 元数据推送 GitHub。忽略的凭证、签名、日志、IDE 与构建产物不纳入，父 Gitee 仓库不变。源码交付不代表 TestFlight 分发或手机安装成功；本次未追加部署、平台上传、手机安装、真实资金／交易或通知发送。

## 2026-11-04：账户设置、持仓标签与外部多持仓浮窗（仅本地）

颜色开关移到“我的”设置上方，修复深色开关底色；设置增加沿原偏好的通知开关，带单资产卡恢复蓝色、普通保留黄色，红点扩大至 16 pt。持仓黄色短线固定长度，开仓／止损标签收至 96 pt 实心底白字，按原始盈亏变色并延伸到价格栏最右；金额只改展示位数，实际手续费不再混放估算，未知实际值显示待核对。移除卡片逆势监控和提示，保留手动操作；策略选择正常／缺失配色、圆角委托选择器和周期栏字号同步。

App 内浮窗已移除，入口直接请求外部 PiP，每页最多四笔、超出每五秒换页，各行独立过期。刷新指示器缩半，显式设计触发阈值为 70 pt，补齐隐藏页及执行前的取消保护；设置止盈和蒙层保持淡入淡出。旧浮窗／设置 UI 断言已同步当前规范。

84 项不同 host 用例通过，最终主 App／Widget Release 及测试目标编译通过；初次主题成员编译错误已修复。未启动模拟器、执行 UI／真机验收或真实交易／通知测试。PiP 系统启动、多行排版、后台持续性、权限与刷新体感仍需新签名包验收，证据和命令见 [开发](development.md#账户图表与外部浮窗调整2026-11-04本地)。本批验证结束时尚未收到新的提交指令，保留本地；后续用户授权整批交付见上方新记录。未追加部署或手动上传 TestFlight。

## 2026-11-04：Cloud live 扩展签名资产修复

用户截图中构建 39 的六项错误均位于三种 Archive 导出，Test 已通过。下载完整产物后确认：ad-hoc／App Store／development 均因 `com.waibao2025.trade.integrated.PositionLiveWidget` 未登记、找不到匹配描述文件而失败；37（`15b4784`）成功，38（`8593267`）首次嵌入 live 扩展，39（`482c0fb`）的工程配置未再变化。

已在 Apple Developer 同团队 `756Y5JKBUD` 登记并核验扩展 Explicit App ID，未新增 Push／App Groups 能力或扩大 APNs key 授权；主 App 仍负责 live token 与后台 topic。保留现有 Automatic 签名，不修改业务代码、不撤销证书或关闭测试。从 39 以同提交 `482c0fb` 手动重建 40，实际核验 328 项测试、三种导出及 App Store Connect 准备步骤均成功，原导出错误已消失；Apple 处理／内部分发和手机安装继续独立核验。完整排障入口与扩展登记规则归入 [TestFlight](testflight.md#live-扩展的-cloud-导出签名修复2026-11-04)。原始日志和截图留忽略目录 `.integration-runtime/CloudExportFix/`，不上传凭证或完整日志。本轮仅提交推送这三份排障文档，其他任务改动及暂存状态保留；不追加服务器部署。

## 2026-11-04：持仓策略半屏、淡入淡出与浮窗同步

- 持仓“添加自动止盈”改为共用半屏面板，仅列自动策略，保留二次确认；未知结果锁定原策略与幂等键并查询。保本损等普通弹窗与蒙层统一原位淡入淡出，大面板保留上滑。
- 持仓三页签仅保留黄色短线移动和单层文字缩放；点击交易对名称进入 K 线，市价止盈设置按钮紧随文字。
- 复现并修复浮窗直接显示 REST upl、持仓卡片按 ticker 估值造成的差异。持仓卡／App 浮窗／PiP 共用仓位事实、报价和 Decimal 估值；共享读取独立持有、订阅按 owner 合并，页面退出不取消其他消费者。PiP 即时报送最新帧，并按当前币种的行情／仓位时间判断过期。live 首帧和后台继续采用服务端 upl 投影。

2026-11-03 完成本地验证：17 项策略、37 项浮窗／估值／live、3 项动画状态 host 测试合计 57 项通过；最终主 App／Widget Release 及测试目标编译通过。差异与取消问题先复现再修复，验证范围和证据见 [开发](development.md#持仓交互弹窗与浮窗同步回归2026-11-03)。没有启动模拟器、执行真实交易或发送通知；页签／弹窗动态外观及 PiP 长时间后台同步仍待新包 iPhone 验收。

按用户本次授权，以 `8593267` 为基线提交推送本轮 iOS 源码、回归入口与对应主题文档到 `codex/integrated-ios`；独立临时索引排除其他任务的鸿蒙／TestFlight 改动，保留其工作区内容与暂存状态。未追加服务端部署或手动上传 TestFlight，GitHub 交付不代表手机已安装新包。

## 2026-11-03：开仓初筛退役、止盈显示与策略二次确认

- 十字线 OHLC 数据卡默认隐藏，保留全部绘制代码与显式恢复参数，价格／时间轴继续显示。
- 无自动策略默认手动止盈，选择区改为下划线／箭头，手动绿字、策略名黄字截断；策略失效时主按钮显示“请选择止盈方式”，保持全色。开仓模块结果统一公共浮字提示。
- 策略卡片选择恢复二次确认；K 线入口确认成功返回 K 线，设置入口确认后留列表，取消或失败不返回。独立编辑与左滑删除不变。
- 整体移除开仓 EMA 方向／周期初筛，单次点击直接走原资金预检、冻结确认和持久命令；后端 API 与命令 worker 分别基于自己的线上不可变来源限定删除门控。保留旧请求指纹归一化、账户／资金／持仓就绪检查及既有保护，不修改持仓或订单策略。

本轮策略 7 项、直接开仓方法 6 项、Draft 4 项及十字线场景 2 项 host 回归分别通过；最终主 App／Widget Release 与单测／UI 目标编译通过，没有启动模拟器或进行本轮 iOS UI／真机验证。完整证据及后端限定包回归见 [开发](development.md#开仓初筛退役止盈选择与策略确认2026-11-03)。23:31 核验 **47.80.22.243（首尔服务器）** 已分别限定更新 API／worker，六服务健康、HTTPS 200，其余四容器未变、无迁移／环境修改。两个进程的禁 SQL／网络视图替身均确认初筛已退役及旧字段指纹兼容，没有真实交易或通知；版本与回退见 [运维](operations.md#开仓周期初筛退役限定发布2026-11-03)。

按用户本次“与上次内容一并提交推送”的授权，以 `15b4784` 为基线交付本轮及下节 MACD 配色、Home 自动 PiP、取消提示过滤、行情图标与 ActivityKit live 客户端／后台源码到 `codex/integrated-ios`。独立 Git 元数据及临时索引只纳入本次 iOS／配套后端和对应文档，原有鸿蒙与 TestFlight 排障改动及暂存状态保留；不含凭证、构建、日志或父 Gitee 仓库。下节“本地／未提交”是当时完成记录，交付以本节与 Git 远端为准。未手动上传 TestFlight；手机行为和 live 后台实际送达仍待新签名包验收。

## 2026-11-03：MACD 操作色、自动画中画与 live 后台持仓卡片

- 开多、选止损提示及 auto 使用当前主题实际 MACD 绿色，开空使用 MACD 红色；去掉禁用态整体半透明，保留开仓安全校验。行情编辑图标缩至 20 pt、保留 44 pt 点击区，延迟靠近编辑。资料页正常请求取消按网络层错误类型过滤，真实错误仍提示。
- 内部浮窗开启后先准备系统 PiP，Home 退后台请求自动切出；外部播放时隐藏内部源视图的系统占位文字，保持图层挂载。十字线模式支持双指缩放接管并清除光标，同次长按的单指拖动仍可移动光标。
- 浮窗按钮左侧新增独立 `live` 入口，锁屏卡片和灵动岛显示当前模式币种、方向、浮盈浮亏、更新时间。前台创建 Activity，后台通过独立 token 与 APNs 更新；按账户／模式／绑定代际隔离，90 秒过期隐藏旧金额，最长 8 小时，系统按预算尽力投递。

12 项实际逻辑 host 回归通过，当前后端 54 项与线上基线限定快照 108 项隔离回归通过，后两组重叠不相加；新增表迁移往返兼容验证通过。主 App＋Widget 的最终 Release 编译、单测／UI 目标编译通过，未启动模拟器或执行本轮 iOS UI。375 × 157 pt 的共享 SwiftUI 卡片辅助视图已作 macOS 离屏外观检查，不能替代手机。DEBUG 两个 fixture 也补齐 live 控制器注入。验证及证据见 [开发](development.md#macd-操作色十字线缩放与-live-持仓卡片2026-11-03)。

22:49 核验 **47.80.22.243（首尔服务器）** 已限定发布 `integrated-20261103-position-live-activity-3a1a95e914ba`：新表迁移及 API／scheduler 更新完成，六服务 healthy、HTTPS 200；其余四容器不变，原三个通知／外部接收暂停开关继续 false。当前无 live 注册，未发送真实通知或执行交易／资金操作。版本、备份及回退见 [运维](operations.md#live-后台持仓卡片限定发布2026-11-03)；正式新包的 Home PiP、锁屏／灵动岛和实际后台 APNs 待 iPhone 验收。

已按“先提交和推送”核对前一批 `15b4784` 与远端一致；**本轮新改动保留本地，未追加提交／推送或上传 TestFlight**。同步浮窗、界面、通知、配置、开发、运维、已知事项和目录文档；其他并行任务的 staged／unstaged 内容保留。

## 2026-11-03：信号本地红点、黄色账户卡与通知渠道收口

- 持仓三项页签收至 248 pt；“我的”头像／余额卡浅深色统一黄色，标题与余额间距 4 pt、数字与钱包信息间距 18 pt，刷新保留独立 44 pt 点击区。模式切换图标采用当前模式颜色：合约黄、带单蓝。
- 信号底栏增加本地红点，按服务器／用户保存最新和已读 ID；进入清除，离开后新信号重新提示，后台／带单停读。旧外部 route／source 载荷拒绝展示与导航；App 交易通知携带账户模式，点击先准备当前会话、切换模式再打开持仓。
- **47.80.22.243（首尔服务器）** 已限定发布 `integrated-20261103-app-notification-routing-5f05a076af1a`，关闭外部 HTTP 接收；普通内部消息仅走 App，Echo 仅保留浮盈通道，浮盈自动任务未启用。原开平仓通知总开关及合作方开关继续关闭，不恢复发送或重试。

实际 Store 的 5 项与通知路由 3 项 host 回归、当前后端 87 项与线上基线限定快照 70 项隔离回归通过；后两组不相加。最终 iOS Release 编译及测试目标编译通过，未启动模拟器，红点／配色及新路由待实机新包。限定发布无迁移，仅更新 API／scheduler，六服务健康、HTTPS 200，线上开关与隔离替身入口核对通过，未发送测试通知或执行交易／资金操作。按本轮授权提交推送 `codex/integrated-ios`，保留其他并行任务的工作区改动；未手动上传 TestFlight。详见 [开发](development.md#信号红点与通知分流回归2026-11-03)、[通知](signals-and-notifications.md#本地未读红点与外部接收暂停2026-11-03)及[运维](operations.md#外部接收暂停与-app-通知分流2026-11-03)。

## 2026-11-03：云端构建 34／35 只读状态核验

用户反馈两次云端构建失败，本轮直接查看 Xcode Cloud 日志及 App Store Connect。构建 34、35 同为提交 `38e696c`，Test／Archive 均成功，App Store 导出与上传准备成功；构建 34 的错误筛选没有报错。核验时 Xcode 仍显示 Running／TestFlight 等待，Apple 后台「构建版本上传」却已显示两者均「完成」，版本列表中的构建 35 已关联「内部测试」组，构建 34 的群组栏为空。因此未发现这两次编译或上传失败的证据，Xcode 等待状态未同步的原因未确认。

用户随后澄清：构建 35 是其在查看期间手动加入内部测试组，添加后立即收到更新通知；这次不能记为 Cloud 自动分发成功，自动后续操作等待的原因仍待查。已在 [TestFlight 主文档](testflight.md#构建-3435-状态核验与日志入口2026-11-03)补充按阶段查日志、云端与本地归档上传的区别，以及手动加组流程。助手只读查看 Apple 后台，没有重建、取消任务、修改工作流、手动分发、代码提交／推送或服务器部署；手机安装和运行构建 35 仍待实机确认。

## 2026-11-03：鸿蒙复刻第三批，图表与嵌入式开仓（本地／Mate 80）

按当前iOS源码对齐13周期／快捷收藏、正方形主图、auto／手动价格域、同次触摸光标、限价／止损线、指标编辑与Super透明度；20类默认指标按实际Swift计算器的连续／缺口合成基准逐值校准。开仓改为图表底部固定票据，补齐杠杆／策略弹层、Decimal估算、持仓只读与失败阻断、冻结参数／账户／页面校验；移除旧独立开仓页。

122项无网络测试、strict、公开工程检查与正常ArkTS签名构建（7.740秒）通过。Mate 80离线深浅图表、周期收藏、指标校验与应用、单指光标／平移、限价多空联动、杠杆选择、确认取消及持仓只读已检查；持仓读取失败保持阻断。修复真机暴露的字号、提示按钮和界面旧值问题；测试结束恢复安装正常签名包，登录首屏及系统栏截图检查通过。正常包与证据归档于忽略目录 `.local-build/artifacts/2026-11-03/ios-parity-batch-3/`，完整边界见 [鸿蒙主文档](harmony-client.md)。

真实账户HTTP／WSS、手机双指缩放、性能长稳和较低系统兼容性待验，后续从批次4持仓／委托／历史继续。本次仅修改鸿蒙及对应文档，保留其他任务改动；未执行真实交易或资金操作，未部署、提交、推送或上传平台。

## 2026-11-03：鸿蒙 iOS 复刻首两批与登录黑边修复（本地／Mate 80）

以当前 iOS 源码制定 [七批计划](plans/2026-11-03-harmony-ios-parity.md)，实施窗口／认证及公共导航／自选行情。原生窗口背景延伸到透明系统栏，控件使用实际安全边距，修复登录上下黑边；认证品牌、字号、边距、输入及按钮对齐 iOS，注册／找回密码和协议改为底部弹层。主入口改为四项，行情使用实际 iOS SVG、60 vp行、完整目录搜索、三态排序和自选删除／置顶／拖动，补齐服务器自选顺序同步及旧响应隔离。

54项无网络核心／替身测试、strict与工程检查通过；两项自选会话竞争先在旧实现复现失败、修复后通过。Mate 80 深浅首屏黑边截图检查、认证校验／协议状态保留、固定行情报价原位更新、搜索及自选编辑已在隔离预览中验证，所有预览存储仅在内存且拒绝真实账户、交易和资金写请求。正常源码重新签名构建、更新安装并恢复登录页；正常包与截图备份在忽略目录 `.local-build/artifacts/2026-11-03/ios-parity-batches-1-2/`。

图表／开仓及后续五批仍待复刻，真实账户登录、HTTP／WSS联调、长列表性能和较低系统兼容性未验收；范围见 [鸿蒙主文档](harmony-client.md)。本次未改 iOS／后端、未执行真实交易或资金操作，未部署、提交、推送或上传平台；保留其他任务已有改动。

## 2026-11-03：策略选择、持仓标记与配色 iOS 源码交付

按用户明确“提交所有 iOS 相关未提交工作并推送”的要求，以 `9e20a57` 为基线，将当前 16 个 iOS 源码／测试文件和四份对应主题文档交付 GitHub `codex/integrated-ios`。包含卡片直接选策略／独立编辑、浅色绿色资产卡及统一开多绿色、持仓文字页签、当前持仓 B／S 标记和用户 SVG 行情编辑图标。下方两节“本地／未提交”保留任务完成时点，源码交付状态以本节及 Git 远端为准。

沿用已通过的两项策略及六项标记 host 回归、最终 Release 与单测／UI 目标编译结果，详情见 [策略验证](development.md#策略卡片选择与绿色统一2026-11-03) 和 [持仓界面验证](development.md#持仓文字页签方向标记与行情编辑图标2026-11-03)。本次只整理提交，不重复测试或启动模拟器；实机视觉及精确成交时间的已知边界保持原记录。凭证、构建、日志和父 Gitee 仓库不参与，鸿蒙代码与同文件中的鸿蒙验收小节继续留本地。本次不追加后端部署或手动上传 TestFlight。

## 2026-11-03：持仓页签、当前开仓标记与行情图标（本地）

持仓顶部改为文字＋圆角黄短线，选中 20 pt 粗体、未选中 15 pt 灰字，保留等宽 44 pt 点击区；行情编辑采用用户提供 SVG 的原始矢量路径及主题正文色。当前持仓的开仓 K 线按方向显示固定 10 pt 红 S／绿 B，随原生交互移动且避让价格标签；仅显示活动仓，平仓后移除，不保留历史交易标记。接口时间来源仍为本地订单创建时间，详细边界见 [行情](market-data.md#当前持仓方向标记2026-11-03本地)。

6 项 host 测试、最终 Release 及单测／UI 目标编译通过，范围与证据见 [开发](development.md#持仓文字页签方向标记与行情编辑图标2026-11-03)。已同步界面和行情主文档；没有启动模拟器或实机视觉验收，没有真实交易／资金操作。按用户要求继续保留本地，未提交／推送、部署或上传 TestFlight，其他会话的未提交内容保持原样。

## 2026-11-03：策略卡片选择与绿色统一（本地）

策略卡片点击即保存选择，仅右下角“编辑 ›”进入详情，移除“使用”按钮和选择确认弹窗，保留标题行黄勾及选中黄框；补齐首次手动选择保存、旧列表响应覆盖防护与账户隔离。“我的”浅色头像／余额卡统一绿渐变，深色不变；开多、选止损提示及 auto 使用同一主题绿色。

两项 host 回归、最终 generic iOS Release 及单测／UI 目标编译通过，UI 断言已同步；本轮未启动模拟器、未执行 iOS UI 或真机验收，证据与范围见 [开发](development.md#策略卡片选择与绿色统一2026-11-03)。已更新界面主文档；按用户最新要求保留本地，未提交／推送、部署或上传 TestFlight，无真实交易／资金操作。

## 2026-11-03：鸿蒙调试签名、Mate 80 安装与首屏验证（仅本地）

- 核对 DevEco Studio 26.0.0、API 26 SDK 和 IDE 自带 JBR 25.0.2 可运行，重新构建未签名 HAP 通过（5.814秒）；公开工程静态检查通过。
- 已解决初次 USB 仅提供 MTP 接口的连接阻塞，hdc 和官方 CLI 均识别唯一 Mate 80；设备报告 VYG-AL00、系统7.0.0.111／API 26。未修改 USB 权限或以管理员运行调试服务。
- 华为官方 CLI 登录已成功。CLI 1.3.10 在账号没有云端登记设备时阻止真机自动签名，已转入 IDE 的本地隔离工程配置；用户确认首次启动许可后接受协议，并关闭可选统计共享。
- 用户允许设备 UDID 登记和生成调试签名后，IDE 官方登录与自动签名成功。仅在忽略工程中关联 `default` 产品签名，签名构建通过（5.186秒），HAP 为2,797,006字节、版本1.0.0；签名材料保持私有，公开工程不含签名配置。
- 已通过 hdc 安装到 Mate 80，安装与启动均返回成功；应用进程存活，真机截图确认深色登录页正常显示。已签名包、校验和、元数据和截图保存于忽略的 `.local-build/artifacts/2026-11-03/`，仅供授权测试设备使用。
- 本次未输入账号，登录后功能、全量界面对照及较低系统版本兼容性待验。没有真实交易、服务器部署、提交、推送或平台上传；当前边界见 [鸿蒙客户端](harmony-client.md)。

## 2026-11-03：周期、主题与账户策略整批源码交付

按用户明确“全部的未提交的都提交推送”指令，以 `df77ba2` 为基线收录整合工作区全部客户端、行情后端、回归测试与主题文档，交付分支为 GitHub `codex/integrated-ios`。范围包含六种新增周期、周期分区／六项上限、auto 手动视窗与限价线、行情间距，以及 Super 双主题透明度、MACD 等粗边框、账户菜单／间距、止损显示、左对齐持仓页签和策略选中／编辑布局。下方两批“本地”记录保留为实现与验证时点，源码交付状态以本节和 Git 提交／远端分支为准。

本次仅整理源码交付，不修改业务实现、不重复运行已通过测试；沿用周期批次 184 项 iOS 分批回归、后端 84 通过／7 条件跳过、两项 UI 流程，以及后续主题批次 8 项 host 回归、Release 和单测／UI 目标编译证据，不把重叠范围相加。最新布局没有新增模拟器／实机验收。完整范围见 [开发](development.md#快捷周期与-auto-回归2026-11-03) 和 [主题回归](development.md#主题填充与账户策略界面回归2026-11-03)。

父 Gitee 仓库、忽略的凭证／构建／备份不参与交付。本次不追加后端部署、迁移或手动 TestFlight 上传，新增周期仍需配套后端交付，手机验收待新包；GitHub 推送不代表云端打包或手机安装完成。提交前检查差异、凭证模式、未追踪文件、文档链接与 `git diff --check`。

## 2026-11-03：Super 双主题、MACD 边框与账户策略界面（本地）

Super 的 0–100% 滑杆分别映射深色 80–100%、浅色 40–60% 实际透明度；保留现有偏好格式，在绘制配色层切换。MACD 空心柱边框加粗并取整到物理像素，修复 3 倍屏左右粗细不一致。账户信息／余额间距收紧，模式入口放在设置下方最后一项，持仓页签左对齐。止损顶部改同色表面、隐藏灰柄，金额最多 3 位小数去尾零、百分比整数；原计算／提交规则不变。策略新建恢复大黄色按钮，选中项显示黄框与标题行黄勾，“编辑 ›”按用户补充明确放在摘要下方右下角。

两项场景回归在旧实现复现失败；最终 host 8 项通过，Release 及单测／UI 目标编译通过。按用户偏好本轮未启动模拟器、未执行 iOS XCTest／UI 或实机验收，范围见 [开发](development.md#主题填充与账户策略界面回归2026-11-03)。主文档已同步更新，本批与此前周期／auto 修改继续留本地，未提交／推送、部署或上传 TestFlight；无真实交易、划转、撤保护单或通知发送。

## 2026-11-03：周期面板、auto 视窗与紧凑行情（本地）

已先完成用户要求的旧改动提交推送：`df77ba2`，GitHub 分支 `codex/integrated-ios`。随后本地实现周期设置紧随最多六项快捷栏、图表／备选分区、小字号上移恢复按钮、右侧 auto 胶囊开关。关闭 auto 固定价格域，主图允许上下平移与锚点缩放；仅限价止损草稿可拖到价格视窗之外。订单虚线和风险带横贯右侧价格栏，主图边缘标签保持完整；未选止损按钮改绿底白字，行情标题／表头／首行间距收紧。

同时补齐 30m、2h、8h、16h、3d、1w 的前后端目录与读取，16h 有界聚合原生 8h，周线统一 UTC 周一，保留原启动预热范围及独立历史修复路径。当前规则和未部署边界见 [行情](market-data.md#快捷周期与自动价格视窗2026-11-03)。最终 184 项相关 iOS 用例分批通过、后端 84 项通过／7 项 Redis 条件跳过、2 项浅深 UI 流程和 Release 编译通过；失败复现、断言修正与证据见 [开发](development.md#快捷周期与-auto-回归2026-11-03)。

本段新修改未提交／推送，未部署、未上传 TestFlight，iPhone 与新增周期线上验收待配套交付；不将旧 `df77ba2` 的推送当成本批已发布。没有执行真实交易、资金划转或保护单操作。

## 2026-11-03：通知暂停与页面保留源码交付

按用户“先提交推送当前改动，再做周期与 auto 调整”的要求，以 `9151efa` 为基线收录当前整合工作区全部安全改动：APNs 请求日志脱敏、开平仓等仓位事件通知总开关，以及 Super 细化透明度、模式菜单、居中持仓页签、交易对星标与持仓／信号状态保留。包含对应回归和主题文档，忽略的凭证、备份、构建与父仓库不参与。

本次源码交付沿用已完成的 39 项仓位通知、17 项 APNs、19 项客户端定向回归、4 项相关 UI 流程和 Release 编译证据；各组范围分别见下方记录，不把重叠用例相加。提交推送不重复部署或手动上传 TestFlight，实际运行与手机验收继续按各主题已验证状态处理；本次随后要求的周期／auto 内容不包含在本提交中。

## 2026-11-03：页面状态保留与模式菜单（本地）

- Super 滑杆显示 0–100%，实际透明度限定在 80–100%；默认 84% 实际透明度对应滑杆 20%，保留原参数存储兼容。
- “我的”移除顶部模式按钮和重复持仓浮窗菜单，下方改为“切换带单模式／切换合约模式”，分别使用蓝色带单和黄色 K 线图标；持仓三项页签居中，交易对自选采用与 K 线相同的实心黄星／次要色空心星。
- 同账户持仓价格、浮盈跨切页／重连保留，收到新报价原位更新；信号页面保留列表、稳定卡片 ID 和滚动位置，返回按上次读取时间继续校对。账户／绑定代际变化或解绑仍清理，旧响应不跨账户。

旧报价清空问题先复现，修复后 19 项定向单测通过；4 项相关模拟器 UI 流程最终分别通过，浅深截图已查看，Release 无签名编译通过。更新界面、行情、带单、浮窗、信号和已知事项主文档；详细范围及保留的早期失败证据见 [开发验证](development.md#页面保留模式菜单与-super-范围2026-11-03)。本轮未提交／推送、未上传 TestFlight 或部署后端；实机待新包验收。

## 2026-11-03：暂停开平仓等仓位事件通知

按用户要求，**47.80.22.243（首尔服务器）** 于 16:14 已发布 `integrated-20261103-trade-notifications-off-b14c8dea2898`，新增并关闭仓位事件通知总开关，合作方独立开关也保持关闭。普通／带单的开仓、平仓、止盈、止损、减仓通知不再发送或重试，事件及队列保留；普通信号 APNs 继续开启，浮盈配置不变、自动任务仍未上线。

三个新回归先失败，修复后限定包 39 项通过；仅 API／scheduler 重建、六服务 healthy、HTTPS 200。线上两个进程均核对开关 false，网络替身确认四个入口不发 HTTP、队列前后相同（内部 4 条 exhausted、外部 0 条），没有执行真实交易、资金或通知测试。配置备份、哈希及旧代码回退不识别总开关的边界见 [运维](operations.md#仓位事件通知关闭2026-11-03)，业务规则见 [通知](signals-and-notifications.md#仓位事件通知暂停2026-11-03)。本轮源码和文档留本地，未提交／推送或上传 TestFlight。

## 2026-11-03：回声铃单次通知测试

按用户明确指令，于 15:48:26（北京时间）从 **47.80.22.243（首尔服务器）** 向已有受限 Echobell 通道发送 **1 条**“回声铃通知测试”。接口 HTTP 200／success=true，用户随后明确确认 **收到提醒**，本次单次通道测试通过；安全结果和次数标记已保存，无自动重拨。没有部署、迁移、启用浮盈任务或执行交易／资金操作，普通自有信号仍走 App APNs。结果与审计位置见 [通知](signals-and-notifications.md#回声铃单次通知测试2026-11-03)。本次只补充测试记录，未追加提交或推送。

## 2026-11-03：普通 App 通知链路补发与真机送达验收

用户要求发送三条普通信号通知。实查 **47.80.22.243（首尔服务器）** 原运行版本没有设备注册接口／HTTP2，设备表为空；15:21～15:22 已限定发布 `integrated-20261103-app-push-d277ad4ed87a`，补齐 App 注册、登出停用、普通信号每 10 秒派发和 p8 只读挂载。旧 Echo 信号两条待发记录已取消、尝试为 0，浮盈任务未启用。16 项本机隔离回归、发布文件哈希、数据库备份完整性、六服务健康及 HTTPS 200 通过；仅 API／scheduler 替换，无 migration 或交易／资金操作，详情见 [运维](operations.md#app-普通信号通知限定发布2026-11-03) 与 [开发](development.md#app-通知限定包验证2026-11-03)。

15:26 用户重开 App 后设备已注册，15:27 三条测试通知入队，但苹果均未接受；安全诊断 HTTP 400／TopicDisallowed，已暂停测试重试。Apple 后台确认现有密钥仅允许旧 App。用户明确允许后于 15:42 保存新增整合 topic、保留旧 topic 的授权，后台确认 2 Topics / Production；恢复原三条测试后均获苹果 200／sent，15:44 用户明确确认 **3 条全部收到**，本次普通通知实机送达通过。浮盈外发和自然信号长稳不据此验收。另修复 HTTPX 请求路径进入日志的问题，17 项回归通过；仅日志配置追加发布为 `integrated-20261103-app-push-privacy-2c242c254dcb`，六服务健康，无迁移。详情统一记入 [通知](signals-and-notifications.md#普通通知真机测试2026-11-03) 与 [运维](operations.md#apns-拒绝定位与请求日志修正2026-11-03)。本轮不上传 TestFlight，源码和验收文档保留本地，未追加提交或推送。

## 2026-11-03：策略、指标交互与通知分流源码交付

- 杠杆默认显示后台最大倍数，手动确认后显示所选值，缩小面板标题和金额字号；只读默认值不改交易所或已有订单。Super 默认填充从 28% 调浅到 16%，历史／实时填充连续贴合趋势线，价格轴放大时保留精确裁剪；新增透明度滑杆及 schema 5 兼容。十字线在生成它的同一次触摸中持续跟踪，抬手后的新拖动取消十字线并平移。
- 模式切换和归集按钮统一 104×36 pt 并左对齐，带单页“转合约”保持蓝色；持仓筛选改等宽圆角矩形，止盈策略条用币安黄，移除划转页重复零金额提示及自有信号评分。
- 策略减仓勾选独立于数字，两种止损位分别保留草稿，减号独立黄色、剩余仓位整数；名称点击直接聚焦，摘要不补零。列表整行编辑、左滑删除、标题右侧独立使用状态；添加层级同一布局事务更新。指标设置顶部四列名称卡，每次只显示所选项详情。
- 普通信号只生成和派发 App APNs，旧的 Echo 信号待发记录取消，退役 `SIGNAL_ECHOBELL_ENABLED`；浮盈仍由独立 Echobell 链路派发。用户反馈信号页已有一条，不将其等同于后台推送验收。
- 本地最终 **158 项 iOS 单测、4 项实际 UI 流程、30 项后端隔离回归**及 generic iOS Release 编译通过，已查看截图；复现、修正及具体范围见 [开发](development.md#策略编辑指标设置与触摸归属2026-11-03)。同步更新界面、行情、通知、资金、配置、交易安全、整合及已知事项，临时计划结论归并后移除。
- 按用户“完成后直接提交并推送”授权，以 `dd4f048` 为基线交付整合工作区全部安全源码到 `codex/integrated-ios`；忽略的凭证、产物和父 Gitee 仓库不参与。本轮没有追加部署或手动上传 TestFlight，**47.80.22.243（首尔服务器）** 仍以 [运维](operations.md#信号入库与杠杆金额限定发布2026-11-03) 的信号／杠杆限定发布为准；手机新包和完整后台推送待配套验收。

## 2026-11-03：图表账户反馈与顶部控件整批源码交付

用户明确要求“把所有工作区的未提交全部提交推送”。本批以 `df1e032` 为基线，统一交付当前整合工作区 31 个客户端、测试与文档文件到 GitHub `codex/integrated-ios`，包含下方图表／账户反馈修复，以及其他会话留存的原生分段控件、持仓／信号顶栏、浮窗入口和紧凑周期／日期选项。下文“未提交／未推送”保留各任务结束当时的状态，本次统一纳入源码交付。

沿用各任务已有测试、UI 与构建证据，顶部控件仍以其编译验证范围为准；提交前检查全部差异、未追踪文件、敏感文件及 `git diff --check`。凭证、备份、构建和 IDE 用户状态保持忽略，父 Gitee 仓库不参与。本次源码交付不追加后端部署或手动上传 TestFlight；**47.80.22.243（首尔服务器）** 仍以本日信号／杠杆限定发布的实际范围为准，下一次自然信号入库、云端构建及手机新包验收仍待核实。

## 2026-11-03：K 线交互、主题、账户与信号修复

- 修复拖动时 MACD 空心变实心、Super 填充变条纹；当前价固定右轴并在拖动中保留，十字线可直接转平移；切周期时临时尾线与权威 OHLC 正确合并。Super 加深／加粗、MACD 快绿慢紫、下拉箭头放大、收藏星标明黄、止损提示绿字和新文案、止盈策略浅绿框均已调整。
- 杠杆入口显示当前已确认倍数，内部标题“杠杆”，前后端均最多三档并按实际可用余额计算。统一相关弹窗顶部背景；“带单／合约”按钮分别浅黄／浅蓝。“我的”余额改为进入及手动刷新，账户事件不再隐式重读余额；转账卡片简化为两行，合约卡片区分实际余额与保留额，删除指定资金限制和历史资金费说明。
- 本地 181 项 iOS 相关回归、3 项实际 UI 流程及 Release 无签名构建通过，已查看最终浅深截图。后端36项隔离回归与实际基线限定包26项回归通过，两组有重叠；详细证据和初轮失败修正见 [开发](development.md#图表账户反馈回归2026-11-03)。客户端改动未提交／推送或上传 TestFlight，手机效果仍待新包验收。
- **47.80.22.243（首尔服务器）** 已发布 `integrated-20261103-signal-leverage-0ead6851a38e`：基于实际线上源码限定更新信号独立保存／排队和杠杆 GET，应用仅新增表的 `mobile.0002`；仅 API／scheduler 重建，六服务 healthy，HTTPS／TLS 健康200、实际杠杆200／3档。数据库受限压缩备份317263357 bytes且完整性通过，旧代码与镜像保留；没有改订单执行／保护维护代码，没有真实交易、资金或外发通知。版本、哈希、备份与兼容回滚见 [运维](operations.md#信号入库与杠杆金额限定发布2026-11-03)。
- 旧信号扫描因缺旧通知 token 整轮跳过已修复。上线后自然扫描56路、失败0、当轮触发0，内部信号GET200／0条；没有插入伪造消息，真实触发后的生产入库／手机可见性待自然验证。完整 APNs／Echobell／浮盈发送任务尚未上线。现行规则归入 [行情](market-data.md)、[界面](ios-web-parity.md)、[资金](capital-and-transfers.md) 和 [通知](signals-and-notifications.md)，同步配置与已知事项。

## 2026-11-03：持仓线盈亏颜色、固定框宽与模式按钮

- 持仓开仓标签的文字、边框和虚线随 Decimal 浮盈正负变为绿／红，亏损使用止损同色；持仓标签统一固定 120 pt，数字位数和符号变化不再拉伸框体。
- 普通界面的模式入口改为双向切换图标＋“带单”，带单界面为图标＋“合约”；保留蓝灰外观、原确认与账户切换流程，纠正文档残留的目标模式配色描述。
- 真实渲染回归先复现 4 个失败断言；修正后持仓图表 **9 项**、界面 **2 项**及 Release 编译通过，已查看最终截图。范围及证据见 [开发](development.md#持仓线颜色固定宽度与模式按钮2026-11-03)。本批沿用前文源码交付授权，仅提交推送客户端、测试及对应主题文档；无后端发布，TestFlight／实机待验。

## 2026-11-03：持仓卡片与 K 线持仓显示

- 持仓卡片右上角增加浅底双蜡烛图标，替代左下角 K 线按钮；普通持仓剩余三项操作等宽，正文无独立开仓绑定策略名称。持仓操作和策略日志弹窗统一原位淡入淡出与蒙层。
- K 线页“正在持仓中”改为现有币安黄色与深色文字；持仓止损金额保持正常文字颜色，移除设置按钮语义、下划线及箭头。未持仓设置与原交易流程保留。
- 本地模拟器 UI **3 项**、外观单测 **7 项**及 generic iOS Release 编译通过，实际查看浅深色截图；测试失败修正、证据与范围见 [开发](development.md#持仓卡片与-k-线持仓显示2026-11-03)。未执行真实交易／资金操作，云端构建、TestFlight 与手机结果待验。
- 本次按用户“提交推送”要求，以 `a2eab48` 为基线，仅交付本任务客户端、现有 UI 用例及三份主题文档到 `codex/integrated-ios`；没有配套后端改动或发布操作。

## 2026-11-02：图表持仓、杠杆选择与通知源码交付

用户在本地验收完成后明确授权“提交推送”，本批以 `17a3eda` 为基线，将 51 个客户端、后端、测试及文档文件统一交付到 GitHub `codex/integrated-ios`。实际 Echo 地址、APNs 私钥、环境文件及构建产物保持忽略，不随源码上传。此次沿用下方既有本地验证结果，不重复运行测试、部署后端或手动上传 TestFlight；源码推送不能替代云端构建与手机验收。

- 限价标签按最长标题等宽缩短，移除框内价格；持仓标签显示实时浮盈和固定负止损额，底栏读取实际持仓字段并增加右箭头。模式按钮统一蓝灰；右轴透明、纵向适配及 MACD 实空心规则按本轮要求调整。
- 自动杠杆按可开金额仅返回前三档，支持选中、确认及市价／限价冻结请求；服务端重新校验，缓存键升级避免旧缓存结构报错。共用交易对、杠杆、归集、周期、止损及协议面板统一为 80% 高度，贴底并正确处理键盘，修复归集页签的无障碍标识继承。
- 内部信号改为独立入库和事件投递；接入 APNs 设备注册／注销、后台派发和通知点击导航，移植原 USDT 的 1R、1.5R、2R 至 8R 浮盈提醒与独立 Echobell 投递。用户后续提供 Echo 地址，已与现有 APNs 密钥一起准备到 47.80.22.243（首尔服务器）的受限配置；未重启服务或部署通知源码，手机真实投递仍待验收，不能据此称为通知已在线可用。
- 本地完整 iOS 267 项单测、四项 UI、Release 编译通过；后端 331 项广泛回归及相关定向补验通过，范围与失败修复证据见 [开发](development.md#图表持仓杠杆与通知回归2026-11-02)。更新原生界面、行情、通知、配置、整合、交易安全、运维和待验文档。后续源码交付范围见本节开头；未部署源码或上传 TestFlight，未执行真实交易／资金／通知发送。

此处保留值得长期维护的里程碑，不替代 Git 日志或全量聊天历史。每条说明来源和范围；历史通过不代表本轮重新测试。

## 2026-11-09：K 线 Maker 设置与真实开仓流程（本地）

- 恢复 K 线详情顶部“设置”按钮；设置页新增市价开仓、限价开仓、预挂止盈和止损四项执行说明，Maker 偏好仍保存于客户端 `AppStorage`。
- 市价开仓开启 Maker 后，确认即提交真实 GTX 订单；状态弹窗显示盘口价格和成交状态，支持取消或撤单确认后的剩余数量市价补单。普通市价和 Maker 成交均显示持久成功弹窗并可查看持仓。
- iOS Debug 模拟器构建、Python 语法检查和 `git diff --check` 通过；当前机器 Python 3.9／Django 版本无法运行项目现有 `db_default` 模型测试。未连接真实 Binance、未执行真实开平仓／撤单、未部署或实机验收。

## 2026-11-02：构建 25 反馈后的图表单测崩溃修复

- 在已推送的 `cafc053` 实际运行完整 `TradeTool`／Debug 单测，263 项中 2 项出现 `Index out of range`、其余 261 项通过。两项旧测试固定读取第二条价格虚线，但标记贴绘图区右边缘时仅需一段线；旧画布端点假设也未同步绘图区边界。
- 只修正测试断言为“虚线＋标记完整覆盖绘图区、同一水平、无缺口／重叠且不越界”，保留全部测试和 Cloud 必过门槛。修复后同设备／方案完整 **263 项通过（49.171 秒）**；没有生产代码、后端或真实交易改动。证据与边界见 [开发](development.md#构建-25-反馈后的测试越界修复2026-11-02)。
- GitHub 公开 check 确认 `cafc053` Archive 成功，读取时 Test 尚未结束；未取得构建 25 的准确 Cloud 映射或失败 annotations，不能把本地复现记成云端验收。用户随后明确授权提交推送，本次以 `cafc053` 为基线将测试修复和四份主题文档一并交付至 GitHub `codex/integrated-ios`；沿用上方已实际完成的 263 项全量单测结果，本次不重复运行测试、部署或手动上传 TestFlight。同步开发、TestFlight 与已知事项主文档。

## 2026-11-02：开仓面板、持仓缓存与十字光标整批源码交付

用户明确要求直接提交并推送全部改动，本批以 `d533b19` 为基线，统一交付工作区 21 个源码、测试与文档文件到 GitHub `codex/integrated-ios`，包含前两节任务及其他会话留存内容。范围为开仓信息区、图内订单标签与价格轴裁剪、持仓切页缓存、模式按钮配色、行情搜索焦点、划转方向对齐、十字光标标签、纵排杠杆卡片及接口路由回归；下文“本地／未提交”是各任务结束当时的状态，本次统一纳入交付。

本次提交前检查差异、未追踪文件、敏感标记及 `git diff --check`，没有新增凭证、构建或 IDE 状态文件。沿用下文已完成的 host／后端测试与 Release／测试工程编译证据，本次源码交付未重复运行测试、重新部署或手动上传 TestFlight；手机与云端构建结果仍待新包验收。**47.80.22.243（首尔服务器）** 的最后运行版本继续以 [自动杠杆限定发布](operations.md#自动杠杆只读接口补发2026-11-02) 为准。

## 2026-11-02：十字光标标签与自动杠杆接口修复

- 时间白条改为 20 pt 并垂直居中；右轴价格／百分比与普通价格刻度共用右对齐位置，去掉左侧加号图标及分隔条，统一完整 4 pt 圆角；长数字整体缩放，保留全部字形。自动杠杆改为满宽横向卡片纵排、底部固定“确定”。
- 生产场景两项回归先复现 91 个失败断言，修复后 host Swift Package 两项通过；后端当前工作区与限定发布包分别 31 项替身测试通过。iOS Release 与单测／UI 工程编译通过，未启动模拟器或进行实机验收；新增卡片布局／确定按钮的 UI 断言仅编译。证据与边界见 [开发](development.md#十字光标标签与杠杆面板回归2026-11-02)。
- 自动杠杆报错实证为旧线上缺少接口的 404。20:18 核验 **47.80.22.243（首尔服务器）** 已发布 `integrated-20261102-leverage-api-3fb1859`，只叠加杠杆只读接口及适配器档位字段，重建 API，其余五个服务容器保持。公网健康 200、匿名接口 401，当前绑定账户通过实际 HTTP 查询 BTCUSDT 返回 200／12 档；不设置交易所杠杆或执行开平仓、资金、保护单操作。备份、限定来源与回滚见 [运维](operations.md#自动杠杆只读接口补发2026-11-02)。
- 客户端及本轮新增源码／文档保留本地，未提交、推送或上传 TestFlight。更新页面、行情、开发、运维和本变更主文档。

## 2026-11-02：开仓信息区与持仓切页优化（仅本地）

- 开仓模块加高，信息区加浅底、两行细分隔和金色顶边；空止损额只显示 `-`，止盈策略条改浅绿色。持仓及待开仓线收细至 0.5 pt，名称和价格合并到带边框的图内标签，右轴不再显示订单价；Metal 时间轴图元与离屏当前价线约束在绘图区，避免遮挡价格轴。
- 持仓页首次访问后保留，按页签／筛选复用列表和分页；账户范围变化清理缓存，交易事件使其失效，手动／前台恢复仍核对。模式切换按钮使用目标模式颜色；只有行情顶部搜索自动聚焦；划转方向采用左侧文字和右侧固定箭头，切换时维持位置。
- host Swift 的持仓六项与图表场景三项共 **9 项通过**；此前分别复现九个和 23 个失败断言。generic iOS Release 与单测／UI 目标编译通过，未启动模拟器、执行 iOS UI 或进行实机验收。验证口径及证据见 [开发](development.md#开仓面板与持仓切页回归2026-11-02)。
- 本轮未提交、推送、部署或上传 TestFlight；没有真实资金和交易操作。更新页面、行情、资金、带单与开发主文档。

## 2026-11-02：云端测试失败修复

- 针对用户反馈的连续三次构建失败排查，构建 22 截图为 Archive 成功、Test 失败。当前 `3fb1859` 基线本地实际复现图例完整性和离屏当前价边界两项失败，底栏顺序已通过；未核实各云端构建的准确提交映射，不把历史本地签名日志归为本次原因。
- 实时与十字线图例共用整行字形适配，保留所有指标和数值、包含 atlas 留白，解决格式变长后尾项被跳过；离屏价格标记独立限制在绘图区，不再套用轴上标签的右侧内距。原有断言和 Cloud 必过测试保持启用。
- 新增两项真实场景回归，先复现 34 个断言失败，再验证 320／390／600 pt、2 倍／3 倍屏的字形数量／边界及两种历史视口。最终独立 iPhone 18 Pro／iOS 27.2 模拟器完整 **255 项 iOS 单测通过（43.307 秒）**，generic iOS Release 未签名构建通过；证据在忽略目录 `.integration-runtime/CloudBuild22/`，具体范围见 [开发](development.md#云端构建图表断言修复2026-11-02)。
- 本次修复继续交付既有 `codex/integrated-ios` 分支，供新 Cloud 运行验证；新云端 Test／Archive、Apple 处理、TestFlight 分发与实机仍待核实，没有后端发布或真实交易。更新行情、开发、TestFlight 和已知事项主文档。

## 2026-11-02：跨会话全部改动源码交付

- 用户明确授权提交、推送当前整合工作区全部改动，包含其他会话内容；以 `f155c95` 为基线，收录标准 K 线持仓线／自动杠杆、持仓实时估值／逆势建议及四项底栏、后端账户流与事件投递优化、调度清理、传输配置模板和对应文档。使用独立 GitHub 元数据与 `codex/integrated-ios` 分支，父 Gitee 仓库与来源目录不参与。
- 复用各任务既有验证：后端主链固定快照全量 1005 项通过、6 项集成条件跳过；杠杆定向 30 项通过；host Swift 的图表持仓六项、逆势建议八项、实时估值十项通过；iOS Release 与单测／UI 目标编译通过。源码交付阶段不重跑上述测试、不启动模拟器，不把编译和替身结果写成实机或真实交易通过；详细限制见 [开发验证](development.md)。
- 交付前检查全部安全文件、凭证模式、文档链接及暂存／未暂存 `git diff --check`，环境、密钥、备份、日志、构建与 IDE 用户状态继续忽略。本次仅交付源码，不执行新后端部署或手动 TestFlight 上传；原生杠杆新接口仍需配套后端发布。此前各条“本地／未推送”指该任务结束当时的状态，本批统一交付范围以本条为准。

## 2026-11-02：标准 K 线持仓线与自动杠杆（仅本地）

- 当前账户持仓币种显示开仓、止损及已挂止盈的只读虚线，沿用原 USDT Web 品牌色／红／绿、名称与右轴价格；支持已挂市价和限价止盈，视口外不夹边。持仓按钮改为“正在持仓中”并进入持仓页，首读未完成或失败时拦截新开仓，账户／页面代际拒绝旧响应。
- 开仓及持仓 K 线入口移除图表弹窗，统一标准导航；自动杠杆打开实际账户档位卡片，新增只读杠杆档位接口及 300 秒隔离缓存，无迁移。顶部设置清空，移除旧图表委托类型和持久化读取，市价／限价只由下方选择器控制。
- 本地后端 30 项和 host Swift 六项通过；iOS Release、单测与 UI 目标编译通过。没有启动模拟器或执行 iOS 测试，未作实机、TestFlight 或线上验收，也未执行真实交易。接口和验证限制见 [行情](market-data.md#图表持仓线与杠杆档位2026-11-02本地)、[开发](development.md#图表持仓上下文与杠杆回归2026-11-02)。
- 更新页面、行情、交易安全与开发主文档；本轮保留本地修改，未提交、推送或部署。新接口尚需配套发布，其他会话改动继续保留。

## 2026-11-02：账户归集、服务器自选与图表交互修正

- 加深账户资产卡黄色，删除菜单重复归集入口；归集刷新移至标题右侧，精简底栏；原生交易类、协议及止损弹窗在 iOS 26 共用贴边大档位，账号编辑器直接带入已读数据。
- 不足 1 的数字最多四位有效数字并去掉尾零：`0.01050098 → 0.0105`、`0.01000057 → 0.01`，零显示 `0`。K 线当前价虚线横贯主图，轴上标记缩小并对齐；市价估算随十字线消失清空。限价标签与轴上价格、两行三列开仓栏、固定手续费开关、策略选择与手动止盈按新要求调整。
- 自选与用户顺序加入服务器持久化，目录先自选、其余按市值降序。市值采集每周更新、失败保留旧快照；新增两张表，不改既有订单和保护策略。设计及范围见 [本轮计划](plans/2026-11-02-interface-refinement.md)，长期规则已归入原生界面、行情、资金、交易安全与浮窗主文档。
- 本地后端 100 项中 95 项通过、5 项独立 Redis 条件跳过；数字测试 5 项通过，前版同断言复现 8 个失败。Release、单测和 UI 目标编译通过；未启动模拟器或执行 iOS 测试，iPhone 16 Pro Max 实机显示待新版确认，没有上传 TestFlight。市值限流修正增加 429／永久错误／重试上限回归，相关目录、移动端和策略 34 项全部通过。
- 源码 `8a5c6ea` 与限流修正 `171be8d` 已提交推送。16:47（北京时间）核验 **47.80.22.243（首尔服务器）** 运行 `integrated-20261102-git-171be8d74c50`，六服务 healthy，migration `market_stream.0005` 已应用，受限备份及前版保留。自选服务器保存／读回、公网市值排序、BTC 3m 历史、WSS ready／ticker／ack／心跳通过；首份快照覆盖 505／522 个合约，其余无有效市值排末尾。没有真实交易或划转，来源、首次 429 处置和回滚边界见 [运维](operations.md#账户归集与服务器自选配套发布2026-11-02)。

## 2026-11-02：账户顶栏与统一数字精度

- “请先绑定 API”紧跟头像右侧，模式切换移到同一行最右；按钮与“归集余额”统一为 36 pt 高、12 pt 中等字重，模式切换保持单行。
- 价格、资金、仓位、费用、盈亏、涨跌幅及指标数值共用 Decimal 显示函数：绝对值 100 及以上两位小数、1 至不足 100 三位小数、非零且不足 1 四位有效数字。零、负值、缺失值及跨档进位有统一结果；行情 / 图表、开仓 / 确认、持仓 / 历史、资金 / 归集记录、策略摘要、浮窗与画中画均接入，输入和请求保留原始精度。
- 本机纯格式测试 5 项通过；任务源码快照的 Release 未签名构建、单测与 UI 工程编译通过。未启动模拟器、未执行 iOS 测试或实机验收。更新原生界面、行情、浮窗及开发文档；按原任务授权提交推送，客户端调整不发布后端或上传 TestFlight。

## 2026-11-02：图表底栏两行信息与交易对同屏宽

- 下单信息第一行为开仓价（市价或限价值）／止损价／仓位，第二行为止损金额＋原设置入口／手续费＋含手续费开关。开关接入原 USDT 状态、Decimal 估算与既有提交字段；市价／限价系统开关缩为 112 pt，方向按钮读取与 K 线相同的浅深主题涨跌色。
- 下单栏移除外部留白、圆角卡与阴影，底色铺满左右和底部安全区，顶部保留分割线；周期选中项略加粗，黄色线靠近文字且与文字等宽。选币列表四入口仍共用系统 sheet，iOS 26 使用贴边 large 档位，旧系统保持 85%，因此新版面板较原 85% 略高。
- 仅含本次三份源文件修改的隔离快照 generic iOS Release 未签名构建通过；未启动模拟器、未重跑单测／UI、未执行真实交易。更新页面、认证、开发、已知事项及本记录。按本任务持续授权提交并推送客户端；没有配套后端变更或服务器部署，TestFlight 新包及实机待验。证据位于忽略目录 `.integration-runtime/ChartTicketPolish/`。

## 2026-11-02：归集资金三页签与收款账号卡片

- 顶部改为适配现有主题的圆角矩形三页签“划转 / 转账 / 记录”，选中项使用品牌色；原归集统计、历史列表、分页与刷新放入记录页，隐藏资金操作底栏。菜单“资金归集”直接进入同一面板的记录页，资产卡仍默认划转。
- 收款账号集中在转账页：未配置主账户显示带 ＋ 的添加卡片，点击复用原填写弹窗；已配置时显示链、脱敏地址与管理入口。记录页去掉账号卡片、添加 / 管理流程及账号读取；进入记录不触发钱包预检。
- generic iOS Release 未签名构建和 UI 工程 `build-for-testing` 通过；按用户偏好未启动模拟器、未执行 UI 测试，交互 / 截图及实机验收待核。更新资金、原生界面和开发文档；本次源码按原任务授权提交推送至 `codex/integrated-ios`，仅客户端调整，不发布后端或上传 TestFlight。

## 2026-11-02：K 线共用开仓、正方形主图与快捷周期

- 工具移到币种与星标之间，指标栏在周期栏上方；扣除右侧价格轴的主图保持正方形，副图紧接主图，浮动下单卡显示止损价／仓位／止损金额／手续费。市价用十字线横线选止损并推断多空；限价保留两条可交叉拖动的价格线。
- 图表和标准页共用原 USDT 开仓逻辑与止损设置，Decimal 估算、EMA 初筛、资金预检、不可变确认、稳定幂等键和原持久命令均保留；所有测试只用替身并取消确认，未做真实交易。
- 快捷周期默认 3分／5分／15分／1小时／4小时／1天，原生编辑面板支持选择、星标启停、至少一个及恢复默认。后端新增 3m 的完整分钟聚合、历史维护与 HTTP／WSS 支持，保留 7 天；不为 3m 请求不支持的衍生统计，无迁移或交易执行变更。
- 162 项 iOS 单测通过；行情后端 73 项通过（5 项环境跳过）。首轮修复 DEBUG fixture 环境缺失和无障碍分组问题，随后修正浮点布局断言与资金 fixture；一次 runner 在模拟器关闭后启动超时。最终隔离源码后端 73 项／8.681 秒、三项 UI／121.981 秒及 Release 未签名构建通过；截图复核后统一确认框费用合计的两位金额显示，再补构建。未将本地验证写成手机或 TestFlight 通过。
- 源码 `e572896` 已提交并推送，配套发布到 **47.80.22.243（首尔服务器）** 的 `integrated-20261102-git-e57289609d41`；六服务 healthy、健康 200、BTC3m／300 根与 WSS 1m 实时／3m 收盘／ack／心跳通过。首个发布包因线上基线变化在变更前中止，重新核对当前版本后发布；跨桶验收修正了脚本的等待窗口和应用心跳，未改产品心跳。来源、备份、既有业务保留与验证限度见 [运维](operations.md#k-线三分钟配套发布2026-11-02)。
- 维护页面、行情、交易安全、开发、已知事项、运维和本记录，临时计划已归并移除；Apple 打包、TestFlight 新包及真实手机验收待核。

## 2026-11-02：账户与资金归集重设计

- 主 / 子账户标志移到币安用户名后方；模式切换入口始终显示并保留确认，服务端带单开关不变。
- 归集改为交易对同款 85% 原生大面板，固定“划转 / 转账”页签和底部金额 / 主按钮。划转默认将合约超额与资金钱包可用额转到现货，两个补合约方向可单独选择；转账只使用现货，不串联其他钱包。
- “资金归集账号”与历史合并成“资金归集”，顶部添加 / 管理沿用原账号弹窗；卡片显示链及地址首六尾四，子账户显示所属主账户。
- 新资金 API 复用原账户锁 / 回执状态机，增加动作与请求 UUID 的兼容 migration；金额变化需重看，未知结果核对原请求。旧待确认归集保留入口，打开和刷新不会自动提交后续步骤。
- 本地后端 128 项通过（33.806 秒，SQLite / LocMem / 交易所替身），三项 UI 通过并查看截图；首屏合计固定底栏后定向复验再次通过（126.091 秒），已检查金额与按钮同屏；旧链恢复入口复验通过（28.488 秒）。功能源码提交 `ac93920`，随共享分支交付到 `codex/integrated-ios`。iOS Release 未签名编译通过，未执行真实开平仓、划转或撤保护单，TestFlight / 实机待验。

- 14:03～14:07（北京时间）配套后端已发布到 **47.80.22.243（首尔服务器）**，运行 `integrated-20261102-git-ac939205db9d`；归档 / 来源 / 四个 Python 镜像对应提交，受限数据库备份和前版保留。`trading.0016` 完成，旧待确认归集仍为 1，新动作活动流水为 0；发布前确认交易所真实无持仓 / 挂单。六服务健康、HTTPS 200、无绑定 QA 的新接口绑定限制 / 带单拒绝及 WSS ready / ping-pong 通过。未调用有绑定账号的资金执行端点；细节与回滚边界见 [运维](operations.md#最新发布与核验2026-11-02资金界面配套)。

## 2026-11-02：交易对名称导航与图表下拉

- 共用交易对列表仅右侧＋／删除管理自选，两个状态的按钮下方均用 9 pt 小字标注“自选”；名称不再增删自选。行情搜索和编辑添加入口点名称，原生面板关闭后打开对应 K 线。
- K 线顶部币种／下箭头新增 44 pt 点击区，调起同一 85% 原生目录面板；选币关闭面板后切换图表，保留当前周期。复用目录与自选状态，查看未自选交易对不自动加入；开仓入口继续选择开仓币种。
- 追加名称导航、自选按钮隔离和图表下拉的 UI 回归，DEBUG 替身补齐实际图表导航与目录。generic iOS Release 未签名构建、generic iOS Simulator 的 UI 工程 `build-for-testing` 均通过；按用户“简单调整不启动模拟器测试”的偏好，本轮没有运行 XCTest／UI 或实机验证。证据保存在忽略目录 `.integration-runtime/PairRouting/`。
- 更新页面、行情、开发、已知事项及本记录，延续本任务“完成后直接提交推送”授权交付客户端源码；没有后端／配置变化或服务器部署。Apple 打包、TestFlight 新包及手机行为另验。

## 2026-11-01：共用列表与历史快照配套发布

- 功能源码提交 `b849f17`；22:16～22:22（北京时间）已发布到 **47.80.22.243（首尔服务器）**，当前 `integrated-20261101-git-b849f175f4a1`。迁移仅新增公共交易对目录表，已落库 522 个活动 USDT 永续合约；六服务 healthy，来源和受限备份已核对，MySQL 保持既定 1 GiB／含 swap 2 GiB。
- 无绑定 QA 的公网目录／默认自选／搜索分页兼容／历史本地快照通过；HTTPS 健康 200，鉴权 WSS ready／ack／ETH ticker／ping-pong 通过。目录 186.72 ms、空历史 325.05 ms 是经现有代理的单次 HTTP 样本；WSS 直连通过。本机直连 HTTPS 与代理 WSS 首次超时均保留在忽略证据中，不作为业务回归或手机性能结论。未执行真实交易、划转或撤保护单。
- 本轮 generic iOS Release 未签名构建最终通过；网络订阅顺序修复后 31 项 iOS 网络／快速路径／自选／风险回归通过（19.332 秒）。既有界面、177 项后端和历史验证范围见下方。客户端按用户授权交付分支 `codex/integrated-ios`，Apple 打包、TestFlight 分发、真实手机 UI／绑定账号耗时仍待核。
- 维护原生页面、认证、行情、历史读取安全、开发、已知事项、运维及本记录。

## 2026-11-01：共用交易对列表、自选编辑与开仓状态

- 行情搜索、编辑页“添加自选”、开仓币种下拉统一为同一个原生底部面板，85% detent 与协议／隐私一致。目录加载后本地筛选，已自选加粗并显示删除、未自选显示＋；管理入口点击名称同步自选，交易入口点击名称选币。
- 编辑页移除选择框、固顶和底部批量操作，只展示自选项，保留删除、移到顶部和 Apple `List.onMove` 原生排序手柄；删除有明确取消／删除二次确认，用户顺序持久化，旧固顶偏好兼容清除。
- 服务端新增公共目录表 migration `0004_marketsymbol`；由既有采集器同步 Binance USDT 永续交易对，列表 HTTP 仅查本地缓存／数据库。先用回归复现搜索响应少五个分页字段导致客户端解码失败，再补齐兼容旧客户端。
- 开仓标题、币种位置按要求调整；开仓／我的共用原生 `USDTStopLossView`。止损额直接显示常驻账户值，核对相同时不重新发布；报价改用常驻 WSS 选币订阅，删除三秒 REST 轮询，并在图表退订后恢复常驻行情。补查复现连续退订／恢复／切币种时并发发送可能最终覆盖为旧币种，已按连接顺序发送订阅变更，网络与行情扩展回归通过。协议和隐私去掉独立标题条与“完成”，用 X 关闭。“我的”默认头像始终显示，未绑定按钮缩为右侧紧凑样式。
- 本地后端组合 **177 项／57.324 秒通过，5 项独立 Redis 条件跳过**；客户端原生／历史／自选 12 项及追加风险缓存／真实 loopback WSS 两项通过。四个 UI 流程最终分别通过，已查看截图，包含实际长按拖动。首轮修正了测试搜索控件名称、父容器覆盖关闭标识，以及适配后无取消按钮的系统确认形式；最终改为显式二次确认警告框。迁移漂移检查通过，generic iOS Release 未签名构建通过，证据在忽略目录 `.integration-runtime/PairPicker/`。
- 本批同时交付下方已验证的历史仓位未绑定与快照加载修复；文档更新原生页面、认证、行情、开发和已知事项。源码提交／推送及 47.80.22.243（首尔服务器）的发布结果另记；TestFlight 上传、分发和真实手机功能验收分别待核。

## 2026-11-01：历史仓位未绑定判断与首次加载（仅本地）

- 复现历史页被排除在未绑定判断之外：模拟器定向 UI 在第三个页签找不到绑定入口。现将持仓、限价委托、历史统一为居中绑定入口，停止无绑定列表请求、隐藏历史筛选并清理旧加载／分页；晚到请求不能回写。
- 已绑定历史原接口会在响应前串行补查仓位、成交、账单和结算；最多两笔已平仓补偿不等于只调用一次交易所。新增可选本地快照读取和 `exchange_refresh_required`，客户端先展示已有记录、按需继续普通核对；保留部分平仓发现、待结算／失败／估算标记和原结算规则，无数据迁移。补查失败保留记录，可下拉重试。
- 隔离计时对两个补查环节各注入 200 ms：修复前普通／快照请求为 417.7／412.9 ms；修复后普通／快照为 419.6／6.1 ms。本地快照未调用交易所，普通补查照常执行。该样本证明等待解耦，不代表实际绑定账户或手机速度；原日志 `exchange_ms=0` 已改为补查阶段实际计时。
- 后端新增两项检查先失败，再验证快照无外部等待和无结算写入；后续补充退避、外部仓估算及日期／分页／用户／模式／Key 隔离。客户端 10 项定向单测通过，覆盖慢在途、兼容旧响应、解绑重置、切页、取消及更新失败保留记录。
- UI 初轮除预期的未绑定失败外，发现已绑定用例的断言误用了拼接文案，以及刷新任务被取消后结果遭丢弃。修正断言并将手动刷新读取放入独立任务，读取前仍复核账户、页签与筛选；临时定向日志已移除。最终三个 UI 流程全过（62.433 秒），覆盖三页签未绑定提示／绑定表单、三空列表下拉刷新和六秒补查期间先显示记录；已查看历史页三种关键状态截图。后端最终 **106 项／45.430 秒通过**，generic iOS Release 未签名编译通过，证据均在忽略目录 `.integration-runtime/PositionHistory/`。
- 更新原生页面、历史读取／交易安全、开发、已知事项和本记录。本轮没有提交、推送、部署或 TestFlight 上传；手机与真实绑定账号耗时仍待新版配套发布后验收。

## 2026-11-01：构建 15 真机诊断与 BBR 传输缓解

- 实际 iPhone `1.0.1 (15)` 的前两轮六次 BTC1h 首帧为 2.00～6.94 秒，history 9.56～46.95 ms、收到数据后呈现约 0.10 秒。用户明确第二轮为蜂窝网络、无 VPN；47.80.22.243（首尔服务器）按 trace 关联的连接出现大量 TCP 重传、发送窗口降至 1～5 个段和发送排队，确认当前主要慢点在传输。没有把手机／服务端墙钟直接相减或把 Nginx 写入缓冲区当作手机已收完。
- 临时只为已确认手机的网络出口设置 BBR 路由指标，保留全局 CUBIC、原网关及 HTTP/2，设置 10 分钟自动回退。用户关闭重开 App 后三次为 **503.60／433.48／453.03 ms**，内核确认对应连接是 BBR，用户同步反馈零点几秒显示。仍有重传，不能称已消除丢包；这三次达到约 1 秒目标，不构成所有网络的长期保证或构建 13／14 完整归因。
- 已在 **47.80.22.243（首尔服务器）**固化宿主 BBR 默认及开机模块／sysctl 文件，保留 `fq_codel`；新增两份无凭证模板。四个既有 Python 容器网络命名空间默认仍为 CUBIC，应用 release／镜像继续为 `integrated-20261101-git-7daa36228c9f`。未重启宿主或容器、未改变交易规则及数据库结构；开机恢复仍待实际验收。
- 撤销临时目的路由及操作状态、停止回退定时器与 TCP 采样，Nginx 恢复原文哈希且检查／平滑 reload 通过；六容器 healthy。撤销后独立新建 HTTPS 连接确认 BBR、健康 200；无绑定 QA 的鉴权 WSS ready、订阅 ack、BTC ticker／1m K 线及应用 ping-pong 通过。只读报告分析对旧慢样本明确返回 SLOW，对三条新报告按 1000 ms 阈值通过；这轮没有为配置或文档重复构建客户端和运行既有单测。
- 更新行情、运维、配置、开发、已知事项、TestFlight 及本记录。手机继续用构建 15，本次无需新客户端，源码模板与文档仅保留本地，**未提交、未推送或再触发打包**。原始诊断、配置备份与运行证据保持受限且忽略；完整阶段及回退方法见 [行情](market-data.md#构建-15-真机传输排查2026-11-01)与[运维](operations.md#https-传输拥塞控制2026-11-01)。

## 2026-11-01：K 线诊断交付与配套部署

- 后续复查暴露容量故障：47.80.22.243（首尔服务器）MySQL 接近旧 512 MiB 上限，PSI full avg10 89.79%、CPU 约 194.55%，接口和健康检查超时，无 OOM／数据库重启。暂停公共采集后在线提高内存至 1 GiB（含 swap 总限额 2 GiB），查询恢复，随后恢复采集。30 秒内无新增限额命中、内存等待 avg10 为 0；行情、诊断提交及 WSS 再验通过。固定 Compose 新限额并通过实际配置校验，详见 [运维](operations.md#mysql-内存限额与压力恢复2026-11-01)。这项发布后容量故障不作为手机最初回退的唯一根因；长期容量仍待观察。

- 用户明确授权本次需要手机测试时完成后直接推送；一般任务仍等用户批准。实现提交 **`7daa36228c9ff48637439da9d8e3cb5d229fdc4d`**，目标 `qoqkeep-create/binance`／`codex/integrated-ios`，复用用户说明的 Jenkins 调用 Apple 打包流程，本轮不修改工作流。
- 16:42～16:44（北京时间）已部署到 **47.80.22.243（首尔服务器）**，当前 **`integrated-20261101-git-7daa36228c9f`**。包含此前 `915aee0` 行情协调／公共出口保护及本轮冷读减量／诊断 API。仅新增诊断表 migration，发布前备份，旧版／镜像保留；不改交易规则、账号密码或已有订单。发布前只读核对绑定、活动仓位、待成交委托、未决命令均为 0。
- 六容器 healthy、HTTPS 健康 200；BTC1h／1500 根 gzip 单次 709.45 ms（history 277.84 ms），无 stale／pending，追踪及服务端时间头正确。鉴权 WSS ready、订阅 ack、BTC ticker／1m K 线与应用 ping-pong 通过。该样本不代表手机首帧或延迟分位数。
- 无绑定 QA 固定诊断样本（build 0／cancelled）两次提交 200、同 trace 数据库仅一条、匿名 401，注册仍开启。未做真实交易；GitHub 已接收 `7628111`，Apple 端 Test 和 Archive 初次为 in_progress，后续均 completed／success；后续资源／文档提交不改 iOS 源码。TestFlight 新构建号、分发、安装与手机上报仍待核实。既有本地 67 项后端、161 项 iOS、最终定向 9／5 项及隔离三次加载落库／Release 证据沿用下节，本轮没有无意义重复测试。
- 更新部署、行情、配置、已知事项、TestFlight 和本记录，说明本次单次授权与构建／实机边界。下节“仅本地”保留上次完成时的状态；以本节及 [最新运维](operations.md#最新发布与核验2026-11-01) 为当前发布状态。

## 2026-11-01：TestFlight 13／14 速度排查与冷读减量（仅本地）

- 用户实测 BTC1h 构建 13 约 1 秒，14 最初反馈约 3 秒，配合采样后补充首次超过 3 秒、后续 1～2 秒；Apple 登录失效，未核实构建与 commit 映射。对确定源码 `9091179`／`915aee0` 做同模拟器、BTC1h／1500 根的公网及固定历史响应对照，36 次均显示首帧，4 轮 UI 用例通过。公网连续进入 P50 为 771／655 ms，固定历史为 153／143 ms；未复现新增客户端固定多等两秒，不据此否定手机反馈或宣称稳定提速。重启时新 epoch 仍会取消旧读取，细分结果与限制见 [行情](market-data.md#构建-1314-速度回退排查2026-11-01)。
- 47.80.22.243（首尔服务器）只读核实仍为 `9091179`，没有部署上轮新增的后端锁／出口守卫。公网六次历史响应为 0.988～2.686 秒，内部 BTC1m 冷读 1564 ms、SQL 1526 ms，命中后 18 ms；还出现服务处理 84 ms、完整网络接收 2191 ms 的传输等待。这些是实测慢点，尚未证明构建 14 退化的唯一原因。
- 新增真实 `load_history` 路径回归，修复前 `3000 != 1500`。共享历史窗口由短周期 3000 收至全部周期 1500，避免先多读再丢弃；指标预热 1500 根、HTTP 内容、分页边界、保留天数、缓存限额／TTL 和后台补全继续沿用。内部临时窗口对照中两种读取返回的收盘数据哈希一致；没有清数据库缓存，不能按少量样本计算冷缓存提速倍数。
- 手机 build 14 定向计时显示：47.80.22.243（首尔服务器）响应头 72 ms、完整传送 4.62 秒，应用 history 52 ms；另有 0.818～1.963 秒样本。两包路径、1500 根及 gzip 相同，未请求额外统计。临时 Nginx 配置已恢复，检查／reload 通过；响应体等待已证实，具体链路根因待新包诊断。
- 按用户要求加入客户端请求开始／完成、URLSession 网络分段、解码、指标、场景、Metal 首帧和恢复事件，通过 trace／request UUID 关联，独立异步上报。新增鉴权限量诊断表、版本化 migration、幂等保存、过期／容量清理及只读查询。诊断失败不阻塞图表或发全局登出，清单同步新增诊断数据用途；不记录凭证、交易或错误正文。
- 本地 `market_stream` 67 项通过（含五项独立 Redis）；iOS 核心 136＋快速路径 21＋诊断 4，共 161 项通过。隔离回环 API／SQLite 上三次实际模拟器图表加载完成并落库，网络与图表阶段齐全，明确为 GPU completion 代理。完整验证和首次目标配置失误见 [开发](development.md#图表加载诊断回归)。最终新增字段／隐私清单后九项后端、五项 iOS 和隔离三次 UI 落库复验通过，只读 trace 查询通过，generic iOS Release 无签名编译及成品清单检查通过。
- 更新行情、开发、配置、运维、已知事项及 TestFlight。未提交、推送、部署或分发，没有真实交易操作。TestFlight 14 不含新埋点；真机重现、Cloud 映射和部署后延迟分位数待验。

## 2026-11-01：整批源码提交与 GitHub 交付

- 按用户“提交所有改动并推送”的本次授权，将整合工作区全部待交付源码、配置示例、测试和文档归入同一提交，目标为 `qoqkeep-create/binance` 的 `codex/integrated-ios`；提交前本地与远端基线均为 `fab71ee`。包含延迟保留读数、绑定按钮配色、原生止损面板、主图／MACD 连续纵轴适配，以及行情读取协调、缓存复用和公共出口保护。
- 本次复核既有验证证据：行情／限流／原生协议后端 196 项、协调与快速路径 iOS 151 项、最新图表核心 136 项、延迟与弹窗 9 项及对应模拟器 UI 通过，最终 generic iOS Release 未签名构建通过；各批次有重叠，不将数量相加，也没有为提交重复运行测试。范围、初次失败及真机待验项保留于下方对应记录。
- 交付前检查全部差异、暂存／未暂存 `git diff --check`、未追踪文件和凭证模式。真实环境、私钥、构建、日志、录屏和 IDE 状态保持忽略；来源目录与父 Gitee 仓库未操作。同步更新行情、开发和运维的源码交付口径，历史“仅本地”记录表示各任务完成当时的状态。
- 本次交付只执行源码提交和推送，没有部署到 47.80.22.243（首尔服务器）或手动上传 TestFlight；既有 Xcode Cloud 是否触发、云端完成和手机安装均须另行核对。

## 2026-11-01：K 线主图与 MACD 连续纵轴适配（仅本地）

- 用户同意实施后，横拖／捏合／惯性改为按显示帧发布最新视口，同一时刻保留一个交互场景请求。普通返回场景只重设绘制基准，保留累计位移、缩放锚点和惯性时钟；越缓冲区的重建也合并。主图／MACD／刻度／命中数据由同一场景更新，面板高度和手动价格倍率沿用现有规则；详见 [行情主文档](market-data.md#连续纵轴适配2026-11-01本地实现)。
- 先用真实宿主回归复现松手前不更新，再补上快速缩放、拖动、惯性与取消；收尾回归另发现回到起始比例时中间请求可能晚到，补最终提交逻辑后重跑。最终图表核心 **136 项通过**（20.986 秒，`ContinuousScaleCoreFinal.xcresult`，含新增 5 项宿主用例）；generic iOS Release 未签名构建通过（`continuous-scale-release-final.log`）。没有改指标算法、shader、交易规则或服务端。
- `TradeTools Web Review` 专用模拟器的固定行情缩放／横拖／十字光标 UI 单项通过（37.138 秒，`ContinuousScaleUI.xcresult`）；已检查截图及录屏抽帧，可见松手前范围变化，样本未见明显结束后二次整图跳位。此 UI 样本在最终“回到起始比例”边界修复前取得；该边界以最终核心回归验证。离线场景复测与评估的 29 份输入源码哈希全部一致，默认场景 P95 约 0.55–0.76 ms、10000 根约 0.73 ms、14 指标约 1.56 ms；这是 Mac 场景准备数据，不含 SwiftUI／GPU／呈现和真机功耗。
- 已更新行情、开发及图表架构入口，临时实施计划归并后移除。所有修改保留本地，没有提交、推送、部署或 TestFlight 上传；真实 iPhone 60／120 Hz、实时行情并发、温度和能耗仍待验证。

## 2026-11-01：K 线读取协调、缓存复用与出口保护（仅本地）

- iOS 首屏、校对、通知与异常恢复共用最新快照任务，删除独立恢复 HTTP 循环；保留旧分页及新 Socket 收线，相同历史复用历史／指标对象和 revision。pipeline 独占同步存储，安装检查取消和 epoch；historyPending 等待通知／15 秒校对，避免实时 tick 重复请求。
- 后端按窗口使用有界锁和 Redis owner lease 合并冷读；公共 WS 加共享建连间隔／滚动预算、429／418 冷却、jitter 和提前轮换。行情公共 REST 在共享预算失效时推迟，沿用原权重和关键请求预留，交易调用降级语义未变；补线不重复领取已知冷却任务。WSS 增加固定关闭原因及分钟计数，并修复超时取消时的清理等待。官方规则与同出口其他应用的边界见 [行情](market-data.md#读取协调与出口保护2026-11-01本地)，新参数见 [配置](configuration.md)。
- 回归先复现重复历史重建、旧页丢失及恢复重复读取；故障首轮发现关闭取消竞态，真实 Redis 验证发现冷却 Lua 语法问题，修复后重跑。最终 iOS 图表／快速路径 151 项通过（30.903 秒，`KlineCoordination/IOSVerified.xcresult`）；后端行情／限流／原生协议 196 项通过（8.807 秒，`KlineCoordination/backend-verified.log`），含专用临时真实 Redis；generic iOS Release 未签名构建通过（`KlineCoordination/release.log`），无 migration 漂移。
- 本轮没有提交、推送、部署或 TestFlight 分发；47.80.22.243（首尔服务器）仍为前次 `9091179` 发布。没有真实交易、保护单／资金改动或生产限频试验，未重新测量手机／模拟器首帧、全市场峰值、实际 NAT 总流量及长稳。原始 USDT／USDC 只读，其他会话的界面／延迟改动保留，未计为本轮实现。
- 已更新行情、架构、配置、开发和已知事项；临时实施计划归并主题文档后移除。新增安全源码与回归加入独立 Git 追踪，凭证／运行产物保持忽略；文档相对链接、凭证模式检查、Django check 与暂存／未暂存 `git diff --check` 均通过。

## 2026-11-01：连续纵轴适配性能评估（未实施）

- 按用户要求先评估、不立即修改，核对横拖／缩放的旧场景复用、缓冲区重建与松手提交，以及主图／MACD 数值范围、文字和 Metal buffer 路径。确认无需为纵轴变化重新计算指标或增加网络请求，但简单地逐手势事件发布视口会频繁完整重建。
- Apple M4／16 GB、优化编译的现有源码离线基准，每组预热 20 次并测 500 次。默认指标约 43／164 根的场景准备 P95 为 0.436／0.477 ms，连续改变范围为 0.454 ms；10000 根历史为 0.556 ms；14 个本地指标为 1.024 ms。默认完整静态实例约 103–187 KB／次，多指标约 528 KB／次，均为数据量估算，未量测 GPU／屏幕呈现和真机功耗。
- 建议按显示帧合并最新目标、保持面板高度固定并复用可见上下限，是否增加按面板的 GPU 纵轴变换待真机证据；评估当时尚未实施，后续经用户同意已在本地接入，尚未作真机候选版本 A/B。来源、测量限制和实施后门槛统一记录于 [行情主文档](market-data.md#连续纵轴适配2026-11-01本地实现)，开发文档增加验证边界。该次评估仅修改文档和忽略目录中的离线评估文件，没有修改产品／测试源码或执行提交、推送、部署、平台上传。

## 2026-11-01：延迟保留读数、绑定按钮配色与原生止损面板（仅本地）

- 行情下拉或点击重测时保留上次延迟，数字左侧显示固定占位的小型系统圆形进度，收到匹配 pong 后更新数值并结束进度。列表刷新复用健康 WSS，避免主动重连清空读数；自动采样频率和失败口径见 [行情](market-data.md#行情页延迟指示)。
- “我的”顶部绑定按钮改为与退出登录一致的浅红底、红字。用户明确闪烁发生于止损面板打开时：该入口改用 Apple 原生 sheet，由系统管理转场和拖动；表单可滚动，底部按钮固定在安全区内，使用原生比例滑杆，初次数据一次性无动画更新，待生效倒计时局部刷新。金额与提交规则沿用现有实现，细节见 [原生界面](ios-web-parity.md)。
- 真实回环 WebSocket 回归先复现手动重测丢失旧数值及刷新断开健康连接，修复后 `NetworkLatencyAndModalTests` 9 项全部通过（2.273 秒，`.integration-runtime/RefreshSheetUnit.xcresult`）。generic iOS Release 未签名编译通过（`refresh-sheet-release-final.log`），未加入真实交易操作。
- UI 首轮因延迟的辅助功能包装及旧自定义拖拽坐标失败；修正按钮语义并使用原生把手后，关闭／下拉回归通过（`RefreshSheetUIFinal.xcresult` 内该单项）。刷新断言曾在下拉回弹的自动等待结束后错过 2 秒替身窗口，将 DEBUG 专用慢响应延长至 6 秒后，点击／下拉保留读数、浅深色绑定按钮、滑杆与确认取消前后底部按钮位置均通过（55.725 秒，`RefreshSheetUIStable.xcresult`）。初次失败记录保留，没有将失败批次写成全通过。
- 已检查浅深色截图与入场录屏抽帧，样本中未见明显闪烁；未作真机流畅度测量或 TestFlight 分发。本轮仅保留本地改动，没有提交、推送、部署；其他会话的行情／后端改动保持保留。更新行情、原生界面、开发与本记录，验证范围以本条为准。

## 2026-11-01：全工作区源码推送、部署与图表性能评估

- 按本次明确授权，将工作区 123 个文件的全部安全源码提交为 `90911798159bd08d17fd369193bb83c7c0e7711b`，推送 GitHub `codex/integrated-ios`，包含 K 线修复、iOS 入口／配色／退役清理、原始交接材料、鸿蒙客户端及维护文档。忽略的密钥、环境、备份、日志、签名及产物未加入；父 Gitee 与原始 USDT／USDC 目录未修改。
- 14:20～14:22（北京时间）部署至 **47.80.22.243（首尔服务器）**，当前为 `integrated-20261101-git-90911798159b`。后端内容与此前 range 版相同，发布包从确定 commit 导出并添加 `source-release.json`；备份、版本映射与兼容回滚见 [运维](operations.md#最新发布与核验2026-11-01)。无待应用 migration，未改已有账号密码、订单、保护或交易规则。
- 六容器 healthy、HTTPS 健康 200、无绑定 QA 的鉴权 WSS ready、ack、ping／pong、BTC ticker 与 1m 事件通过，注册仍开放。BTC1h／1m 各 1500 根实际 gzip、升序、去重检查通过，单次完整网络响应分别 853.58／1369.92 ms，stale／pending 均 false；不将冒烟样本作为手机首帧或长稳结果。
- 本轮本地后端 69 项、鸿蒙 40 项及工程检查通过。iOS 使用先前同内容的 145 项回归与 Release 编译证据；没有重新分发 TestFlight 或签名安装鸿蒙 HAP，手机仍需新构建验收。用户提供的 TestFlight12 与源码关系继续待核对。
- 阅读当前图表及上游／缓存／补线／推送路径并核对官方 Python、Java 与 TradingView 资料。评估归入 [架构](architecture.md#python-与-java-的性能判断2026-11-01) 和 [行情](market-data.md#性能与可替换性评估2026-11-01)：渲染具备性能设计，数据／绘制已分层；记录重复快照重建、旧分页保留契约、恢复读取协调和关闭原因可观测性的改进空间。未重写运行逻辑，未接入 TradingView，未声称取得语言／插件同条件 A/B。

## 2026-11-01：执行 K 线首屏交接计划

- 复用上一轮已部署的 gzip／部分桶范围查询和本地在途请求合并。新增门控回归先复现重连不取消旧分页，以及分页在新快照之前恢复的顺序问题；修复为取消并隔离旧 epoch 任务，保留边界，等新快照及合并补读安装后恢复分页。补齐真实 ack、其他过滤范围、失败释放、晚到旧请求、真实 15 秒校对和切周期分页失效。新增只读 opt-in 首屏采样入口与准确的图表返回标识；原 USDT／USDC 目录只读，交易规则未改。
- 本地 `MarketFastPathTests` 18 项加 `ChartEngineCoreTests` 127 项全部通过（52.965 秒，`KlineFirstFrame/CorrectnessFinal.xcresult`）；行情后端 41 项全部通过（2.469 秒，含三项专用临时 Redis，没有跳过）。28 处临时计时探针已逐项清除，列表／网络／场景／宿主／Metal 源码哈希恢复；清理后的 generic iOS Release 未签名编译通过。
- 专用 iPhone 18 Pro／iOS 27.2 模拟器、Debug-Seoul、BTCUSDT1h、1500 根及默认指标：热进入 20 次点击→首个有效 GPU completion 的 P50／P95 为 467.63／756.49 ms，范围 343.61～1249.45 ms，普通通知取消为 0，每次一次首屏及一次 ack 补读。App 重启 6 次中，5 次成功进入，P50／P95 为 772.31／924.16 ms；原批次一次在 20 秒内没有出现行情列表，保留失败并补测一次。最初受系统保存密码弹窗影响的搭建轮次排除，测试补充延迟弹窗处理。原批次 UI 用例有启动超时，不能写成整批通过；补测单项通过。均不代表真机 presentedTime 或确认冷缓存，原 831 ms 缺口在本轮没有重现。
- 47.80.22.243（首尔服务器）仍为 `integrated-20261101-kline-range-6413a8768d2b`，本轮仅只读核对，无新部署。实际 gzip 约 66 KB／identity 423 KB；冷缓存 BTC1m 历史处理 164.02 ms、随后命中 10.12 ms，EXPLAIN 使用既有索引，不扩大缓存／渲染改造。八个币种1h、BTC1m／4h／1d、统计 pending 和历史排除边界有独立 HTTP 验证；ZEC／SOL 首次 stale，后续只读复查按需任务完成、最新闭合小时线补齐。保留首次 QA 登录 20 秒超时与较长周期 pending，不以最快样本代替稳定性。
- 维护结论、失败及未验范围归入 [行情](market-data.md#按首屏交接计划补验2026-11-01)，命令与用例入口更新 [开发](development.md)，运行状态更新 [运维](operations.md) 和 [已知事项](known-issues.md)。交接原稿作为用户提供且尚未提交的来源材料保留并标注执行结果，不作为现行运维手册。本轮没有提交、推送或上传 TestFlight，新增追踪文件为 0；其他会话及既有改动保持保留。


## 2026-11-01：BTC 长加载排障与 USDC 全链路对照

- 用户确认仅 K 线等待十多秒，交易对 BTC、TestFlight `1.0.1 (12)`，周期未提供，定向测默认 1h。逐段核对只读原 USDC `2ed33f7d2da9` 的入口、HTTP／WSS、MySQL／ZSET、分钟聚合、守护补线、并发统计、分页、epoch／sequence、指标／场景缓存和 Metal 资源链路，结论归入 [行情主文档](market-data.md#与原-usdc-实现的核对2026-11-01)。来源目录的其他任务手势修改与 HEAD 区别核对，本轮未写原始目录；原 Java 已退役，未做同设备 A/B。
- 新增受控慢响应回归：6 次 ready 通知会取消在途历史下载，修复前出现 4 次读取，首屏结果不能完成；修复后先显示第一响应，合并通知只补读一次，翻页同理。保留切周期／stop／新 epoch 的失效边界，请求 ID 阻止旧任务清理新状态。最终 10 项快速路径加 5 项快照／epoch／翻页单测全部通过（2.864 秒，`.integration-runtime/ChartHistoryRefreshFinal.xcresult`）。临时 GPU 日志和 chart-only UI 探针已移除。
- HTTP 实测原 BTC 1500 根约 423 KB 且无压缩；新增 gzip 回归先失败后通过，gzip 与 identity 解压后 JSON 完全一致。先部署压缩版，再发现冷请求仍慢：47.80.22.243（首尔服务器）分段测得 BTC1h 目标窗口 16.3 ms，额外 3000 根 1m 读取 2653.67 ms；原 Java 只取当前桶范围。补充回归先复现处理 62 根而实际仅需 2 根，改为范围查询并保留连续性／live 合并；缺开头分钟不伪造。最终行情后端 41 项（38 通过、3 项独立 Redis 未启用）通过，1.828 秒，`.integration-runtime/chart-history-backend-verified.log`。
- 通过 SSH 发布到 47.80.22.243（首尔服务器），最终 `integrated-20261101-kline-range-6413a8768d2b`，保留数据库备份、前版与镜像；无待应用 migration，不改开平仓、资金、订单维护、策略或账户资料。13:26（北京时间）六容器 healthy、HTTPS 深度健康 200、无绑定 QA 鉴权 WSS ready／六次心跳通过。
- 最终 BTC 后端分段处理 42.69 ms、当前桶 SELECT 19.58 ms；1500 根压缩至约 66 KB（减少约 84%）。公网 BTC1h 样本 942.14／226.48 ms，ETH／SOL1h 555.86／353.71 ms，1m 冷读 1338.33 ms；WSS RTT 中位 239.755 ms。独立 wire 探针仍有完整接收 6.338 秒的 identity 样本，但服务 history 44.11 ms；gzip 后也有 0.864～1.222 秒样本。完整数据在忽略的 `chart-range-after.json`、`chart-wire-range.json` 和阶段报告中，不仅报告最快值。
- 前期 Debug 模拟器记录图表启动到首个 GPU 命令完成约 2.816 秒，场景 2.423 ms、宿主 267.38 ms；AX 自动化的 6.7 秒含检测等待，不视为实际 GPU 时间。手机十多秒未在同设备复现，构建 12 对应 commit 因 Apple 会话过期未核实；不能宣布真机问题完全解决。当前客户端及源码未提交、未推送、未上传 TestFlight，更新行情、运维、开发、已知事项和本记录；保留其他并行任务改动。

## 2026-11-01：“我的”顶部信息卡恢复 USDT 配色

- 只读核对原 USDT `tools/src/pages/profile/index.tsx`、`theme.css` 和 Tailwind 4 色板，顶部信息卡使用浅黄至浅琥珀渐变，边框改为原版 `yellow-200`（`#FFF085`），分隔线取其 50% 透明度。深色恢复品牌黄 5%→10% 的渐变、20% 边框和 10% 分隔线；带单模式使用原版对应蓝色色值。配色说明归入 [原生界面](ios-web-parity.md)，本轮只改顶部卡片的颜色。
- 本地 Debug-Seoul 模拟器构建通过（`.integration-runtime/profile-palette-build.log`）；已安装到专用模拟器并实际查看浅色／深色无网络替身截图（`.integration-runtime/profile-palette-light.png`、`profile-palette-dark.png`）。本轮未执行 XCTest，未作实机验收。
- 原始工程保持只读，既有未提交修改与其他并行工作文件保留。没有提交、推送、部署或上传 TestFlight。

## 2026-11-01：鸿蒙工具链安装与首次 HAP 编译（仅本地）

- 已安装华为官方 ARM64 Command Line Tools 26.0.0.865（SDK 26.0.0.105／API 26）、官方 CLI 1.3.10 与独立 Zulu JDK 21；JDK 官方 SHA-256、hdc 代码签名和工具实际运行检查通过。DevEco Studio 桌面 IDE 仍由用户手动下载。
- 修复首轮实际 ArkTS 编译发现的组件成员重名、对象／SelectOption 类型和 catch 重抛类型；构建脚本同时支持 IDE 与独立工具链，签名仍隔离于忽略的 `.local-build/project/`。
- 真实 ArkTS 编译与 assembleHap 通过（44.909秒），生成2,745,307字节的 `entry-default-unsigned.hap`；包内 Ark 字节码、包名、版本、权限、target20／compatible12 与 ZIP CRC 已核对。40项替身测试、工程静态检查通过；SDK 警告与完整验证范围见 [鸿蒙客户端](harmony-client.md)。
- 用户选择稍后连接 Mate 80，先保留未签名构建产物；尚未完成调试签名或手机安装，不将编译通过视为全量复刻／真机验收。没有真实交易、部署、提交、推送或平台上传。

## 2026-11-01：鸿蒙客户端首轮源码（仅本地）

- 新建 `frontend/harmony-app/` 原生 ArkTS／ArkUI 工程，共用现有后端；目标测试机 Mate 80。源码覆盖认证、五个主入口、Canvas图表、账户、策略、资金和记录，包含稳定幂等命令、未知恢复、同流水归集与批量平仓队列。未恢复已退役页面。
- 本地40项隔离测试、核心TypeScript strict、配置／资源／导入检查与脚本检查通过；没有向真实交易接口提交订单、划转或撤保护。
- 首轮源码阶段因本机缺少工具链，HAP 构建在工具检查阶段退出2；这一构建阻塞已由上方“鸿蒙工具链安装与首次 HAP 编译”记录解除。系统浮窗、完整指标参数和通知能力仍待补齐，调试签名及真机验收仍未完成；当前功能矩阵与门槛见 [鸿蒙客户端](harmony-client.md)。
- 本轮没有部署、提交、推送或平台上传；仅新增鸿蒙文件和相关文档，保留并发的 iOS／后端工作区改动。

## 2026-11-01：持仓绑定入口、功能退役与未引用图表代码清理

- 持仓与限价委托未绑定 API 时，提示改为“请先绑定 Binance API”的下划线按钮及右向开口箭头，在页签下内容区水平／垂直居中；点击打开已有绑定界面。二级页面公共标题栏返回按钮改为左向开口箭头，保留 44 pt 点击区及现有返回手势。
- 删除手动“开仓理由/指标校验”菜单、页面及本机清单读写，删除看盘计划及编辑、评分、结果、复盘、专用校准问答、DEBUG 资料和专属 UI 场景。后端删除 `watch_plans` 运行模块与注册、CRUD 路由，以及认证校准接口／登录字段。新增 `users.0009_retire_watch_calibration`，只移除 ORM 字段状态，不执行物理删列或删表；历史 migrations 与数据保留，索引和回滚边界见 [功能退役](research.md)。
- 核对主 App 引用后删除未接入的通用图表标注、Signpost、旧杠杆页、旧订单状态和 Figure／Bar 描述，以及 932 行 Java 账户／风控／订单 API 适配。`Chart/` 与 `ChartEngine/` 从 49 文件／26,910 行变为 46 文件／25,652 行，净减少 1,258 行；其中 2,844 行压力工具仅在 Debug 编译，其他代码覆盖行情合并、指标、场景、交互和 Metal，不能把全部行数称为纯渲染。删除仅验证退休实现的 14 项旧单测，当前数据、指标、绘制和 GPU 验证代码继续维护，统计见 [行情](market-data.md#图表代码体积与引用清理2026-11-01)。
- 按用户此前安排不运行测试。本机 `TradeTool` 的 Debug-Seoul `build-for-testing` 编译通过（`.integration-runtime/retire-watch-checklist-build.log`，没有执行 XCTest）；generic iOS Release 未签名构建通过（`.integration-runtime/pruned-release-build.log`），UI 源码 Swift parser、工程 plist、Python AST、Django check 与 migration 漂移检查通过。同步更新现有退役／UI 断言，不据此声称功能或视觉测试已通过。
- 在部署前再次核对 API 绑定、活动仓位、待成交限价及未决命令均为 0；保存数据库逻辑备份和前版路径，通过 SSH 部署至 47.80.22.243（首尔服务器）的 `integrated-20261101-pruned-8ff1d7379c22`，迁移 `users.0009` 成功。12:31（北京时间）六个容器 healthy，HTTPS 健康 200、鉴权 WSS ready／一次心跳通过；未执行真实交易、资金划转、撤单或策略更改。客户端与本轮后端源码均未提交／推送，未上传 TestFlight，手机体验待用户验收。
- 更新整合、架构、原生页面、行情、图表维护入口、开发、运维、退役及已知事项文档；保留上一轮未提交改动与同时出现的无关工作文件。

## 2026-11-01：部署行情快速路径，客户端绑定与延迟交互留本地

- 用户要求停止进一步测试，先完成客户端修改、暂不推送，再部署后端供用户验收。“我的”未绑定 API 提示改为卡片内容区同宽的浅绿按钮，高 46 pt、圆角 10 pt、居中文字及 icon；暗色适配，模式入口独立占行。行情延迟可点击立即重测，等待显示三点动画，前台行情页每 2 秒自动采样，单个在途请求不被覆盖；断线／超时改为 `-- ms`，真实数值仍限制为 0–999 ms。
- 排查阶段确认 47.80.22.243（首尔服务器）原运行 `integrated-20261031-d2498172efa6`，上一轮确实只推送而未部署。旧版 6 次 1500 根历史 HTTP 的本机链路耗时为 309.74–2320.82 ms（没有 `Server-Timing`）；同期 WSS 握手返回 403，不能据此把手机约 5 秒全部归因于单一环节，也不能把旧 999 占位当作实测 RTT。用户收窄后未继续性能测试。
- WSS 鉴权增加同步线程前后的过期数据库连接清理，避免绕过 HTTP 生命周期后保留空闲 MySQL 连接；拒绝日志只记录异常类型。12:17（北京时间）通过 SSH 将提交 `74b8e5d` 的后端加此修正部署到 47.80.22.243（首尔服务器），版本 `integrated-20261101-74b8e5d-wss`。迁移 `market_stream.0002_markethistorytask` 成功，API / market / worker / scheduler 配套更新；账号初始化确认已有用户，不改密码。部署前绑定、活动仓位、限价及未决命令均为 0，数据库备份及旧 release / 镜像保留，位置见 [运维](operations.md)。未调用交易所写接口。
- 必要启动检查：六个容器均 healthy，HTTPS 健康 200，无绑定 QA 的鉴权 WSS ready 声明 `market.history`，一次应用层 ping / pong 成功。该范围不代表完整行情、长期稳定性、MySQL 并发或手机速度已验收；403 的完整根因仍需结合长稳结果确认。
- 本地 `Debug-Seoul` 模拟器目标编译成功（`.integration-runtime/profile-latency-build.log`）。本轮状态断言已同步，用户要求停止后未运行修改后的 XCTest、UI 或速度回归；手机体验由用户测试。客户端、本轮 WSS 修正和文档均未提交或推送，也未上传 TestFlight。更新行情、原生界面、整合说明、开发、运维及已知事项；Git 差异格式与文档链接另行检查。

## 2026-11-01：汇总全部工作区改动交付 GitHub

- 用户本轮明确授权将整合工作区全部未提交改动统一提交并推送至 `qoqkeep-create/binance` 的 `codex/integrated-ios`。交付覆盖 74 个文件（含 10 个新增文件）：行情关键路径与后台补全、返回手势与暗色主题、登录／账户／信号页面、弹窗与启动资源、真实延迟采样修复及研究模块退役；各项实现和原有验证见下方对应记录。
- 汇总源码在 iPhone 18 Pro／iOS 27.2 模拟器重新执行 192 项单测，全部通过，0 失败（36.156 秒，`.integration-runtime/WorkspacePublishUnit.xcresult`）；Django 系统检查和 migration 漂移检查通过。相关后端的 177 项回归、图表与业务 UI、Release 构建沿用本日各项记录，本轮没有将其描述为再次全量重跑。
- 已检查全部交付路径、敏感 Token／私钥特征、本地文档链接、Git 差异格式与未跟踪文件。忽略的凭证、日志、备份和构建目录不纳入交付；父 Gitee 仓库及原 USDT／USDC 来源不在本次提交范围。
- 本次仅交付源码，未部署到 47.80.22.243（首尔服务器）。推送可能触发既有 Xcode Cloud 流程，后续云端构建、TestFlight 分发和手机安装结果仍需分别核对。

## 2026-11-01：绑定窗口渐变与延迟数值修正

- 绑定 API／API 管理窗口固定为 0.16 秒原位淡入、0.14 秒淡出，覆盖自动按高度选择上滑的规则；键盘和账户模式不改变该选择。其他窗口继续沿用公共动画策略，见 [原生界面](ios-web-parity.md)。
- 行情延迟继续使用真实 WSS 应用层 ping / pong、单调时钟和最近三次中位数，前台可见时每 5 秒采样。显示限制为 0–999 ms，不再显示 `--` 或“测量中”；超上限截为 999，断线／3 秒超时用红色 999，等待首样本用黄色 999。占位值不代表成功测量，见 [行情](market-data.md#行情页延迟指示)。
- 新增真实回环 WebSocket 收发回归，先确认首个 pong 可完成 RTT 测量，并复现已有连接时再次 `connect()` 会把状态误置为 disconnected、后续心跳停止；修复为保留现有连接状态。改动前两项新增测试失败，修复后 `NetworkLatencyAndModalTests` 共 8 项通过（`.integration-runtime/LatencyBindingUnit.xcresult`），包含服务延迟 120 ms 回复、重复连接后继续发 ping、数值上限及大表单强制渐变。测试服务不使用生产账号。
- iPhone 18 Pro／iOS 27.2 模拟器两项 UI 流程通过（103.011 秒，`.integration-runtime/LatencyBindingUI.xcresult`），覆盖三色读数、超上限／不可用／测量中三种 999、编辑按钮位置、绑定窗口及其他弹窗。已实际查看绑定窗口、红／黄 999 截图及绑定淡入录屏帧；UI 使用无网络替身，不作为线上或物理手机验收。
- generic iOS Release 未签名构建通过（`.integration-runtime/latency-binding-release.log`），新增延迟替身参数未进入成品可执行文件。同步行情、原生界面、开发验证和本记录；本轮仅本地修改与验证，未提交、推送、部署或上传 TestFlight，未操作真实交易。

## 2026-11-01：对齐 USDC 行情关键路径，展示与下单分离

- 主界面同步准备账户范围后立即连接行情，再刷新业务资料；图表进入不预加载下单设置，用户点击交易入口后继续使用原 USDT 表单和规则。本轮未修改开仓、平仓、资金、保护单、订单维护或历史仓位规则。
- 去掉 live 固定 200 ms 合并等待，独立运行实时发布、收线存储／聚合、ticker、历史补全、6 路统计和预热。统一进程内 live 缓存比较与更新，锁不覆盖数据库；收线缓冲上限 10,000，超限公共行情由补全恢复。Redis 按订阅主题路由，Lua 原子分配 sequence 并发布，避免并发生产者反序交付，私有身份过滤保留。
- 共享热窗口启动／定时预热、不同 limit 复用，加入 onboardDate 边界及连续分钟部分桶；历史／统计任务提交后发送 `market.history`，订阅确认在 Redis 路由安装后返回。客户端单次响应即显示／合并分页，移除短轮询，以通知和 15 秒校对补齐；旧后端未声明能力时不发送新频道。依据 Compose 80 MB 配额，公共历史无损压缩后限制为 64 窗、每窗 256 KiB，只淘汰自身旧窗口；预热容量已满跳过数据库，按需读取可替换旧窗，不修改全局 noeviction 或账户锁。API 与 market 必须配套升级／回滚，本轮不新增迁移，前轮 `0002` 仍是发布前置，见 [行情主文档](market-data.md)。
- 旧实现先复现 pending 分页延后及统计重复读全快照，后续并发回归也确认无锁时晚到 live 会覆盖 closed。最终隔离后端 177 项通过（5.607 秒，`.integration-runtime/usdc-fast-path-backend-final.log`），包括本机临时无持久化 Redis 的 ASGI 协议、发布顺序及历史容量三项；Django check 与迁移漂移检查通过。未以 SQLite 或本机 Redis 代替生产 MySQL／缓存配置验收。
- iPhone 18 Pro／iOS 27.2 的 190 项单测通过（23.034 秒，`.integration-runtime/USDCFastPathUnit.xcresult`），含 6 项客户端关键路径回归。图表 UI 首次发现旧断言仍按 30 pt 收藏按钮计算，而既有产品代码为 44 pt；只修正断言，没有更改按钮布局。指标快捷设置与返回先通过，随后图表布局和快捷切币／切周期两项通过（76.955 秒，`.integration-runtime/USDCFastPathUIFinal.xcresult`）。已导出并实际查看图表、切换和指标截图，使用固定 OHLC 无网络替身，只验证交互／布局。
- generic iOS Release 未签名构建通过（`.integration-runtime/usdc-fast-path-release.log`）。仍保留 Python／Redis 跨进程、版本化窗口与持久化补全，未把 Java 服务逐行迁入；没有同设备／同网络 A/B、线上约 3 秒问题或物理手机速度结论。本轮仅修改整合目录，未提交、推送、部署或上传 TestFlight，未操作真实交易；新增历史缓存模块与回归测试共 2 个文件加入 Git 追踪，临时计划归入主文档后移除。

## 2026-11-01：USDC K 线源码链路核对

- 只读核对原 USDC `2ed33f7d2da9` 的 iOS、Java 历史接口、Socket 分发、缓存、补线和附加统计。图表引擎 44 个文件中 40 个字节相同，Metal shader 和绘制主体保留；客户端取 1500 根／显示 500 根／15 秒校对主流程保留。该数量只描述源码复用，不代表性能比例。
- 核对时存在 Socket 在账户初始化后连接、实时 200 ms 合并与 Redis 总线转发、补线窗口和上市边界、统计串行任务、冷数据及翻页固定轮询等差异，后续本地对齐结果见上条记录。原版同样使用 HTTP 历史 + WSS 增量，历史不足和附加统计也可能同步等待外部请求。当前实现及验收口径归入 [行情主文档](market-data.md#与原-usdc-实现的核对2026-11-01)。
- 本轮仅核对源码并更新维护文档，没有修改功能代码或重跑业务测试；没有同条件 A/B 测速，因此没有把结构风险认定为约 3 秒的实测根因。原目录保持只读，没有提交、推送或部署。

## 2026-11-01：后台行情补全、快照首屏与层级交互

- 历史 K 线 HTTP 只读取 MySQL / Redis 快照，移除请求内 Binance 补线与附加统计等待；新可选状态支持客户端先展示、后台补全后刷新。币种目录未就绪时返回可重试状态，不能退回请求内访问交易所。晚到快照保留更晚 Socket 数据及收盘状态，待补全空页不永久终止分页，见 [行情](market-data.md#后台自动补全与首屏读取)。
- 新增 `MarketHistoryTask` 与版本化迁移，由既有行情进程分批恢复全部交易合约的六个周期；覆盖尾部、内部缺口和保留窗口，任务去重、租约回收、失败退避及退市清理。外部请求继续使用 background 共享预算，1500 根 continuousKlines 权重修正为 10；落库事务提交后才更新快照版本。仅新增公共行情表，本轮未改开平仓、订单状态维护或结算规则。
- 层级页面统一使用公开 UIKit 交互返回，左侧 50 pt 起手，支持取消，避让输入框／滑杆并协调横向表格；指标编辑内部状态先回本页列表。暗色页面、Tab Bar、资产卡与普通卡片统一 USDC 配色，弹窗固定遮罩与内容分别转场，按钮、下拉及嵌套关闭共用退出动画，见 [界面说明](ios-web-parity.md#返回手势与弹窗本地改动)。
- 追加回归先复现 K 线图原 20 pt 手势预留会抢占 40／50 pt 返回起点，再将图表预留同步到 50 pt，并检查 51 pt 起手仍归图表横拖；该检查不等同于所有真机图表手势已验收。
- 本地隔离 SQLite／LocMem 的行情、移动端与请求权重测试 163 项通过（10.295 秒，`.integration-runtime/market-navigation-backend-final.log`）；Django check 与迁移漂移检查通过。图表边界修复后，iPhone 18 Pro／iOS 27.2 的 184 项单测通过（34.145 秒，`.integration-runtime/MarketNavigationFinalUnit.xcresult`）。两项业务交互 UI 流程通过（105.123 秒，`.integration-runtime/MarketNavigationMergedUI.xcresult`），覆盖多层返回、40 pt 起手、取消、表格与指标内部返回、暗色止损关闭；已实际查看止损弹窗、关闭后的我的页及设置截图。最终 generic iOS Release 未签名构建通过（`.integration-runtime/market-navigation-chart-edge-release.log`）。
- 可控延迟本地对照使用隔离内存 SQLite 与固定 300 ms 延迟的交易所替身：原请求路径 320.17 ms，新快照路径 9.67 ms，并返回 `historyPending=true`。这只验证外部等待被移出请求，不代表线上倍数或 GPU 首帧；用户反馈的约 3 秒仍待发布后同设备、同网络实测。
- 本轮仅本地开发和验证，未执行提交、推送、部署或 TestFlight 上传，未操作真实交易。MySQL／Redis 跨进程及物理手机验收仍待执行。主文档已合并实现、迁移和回滚兼容说明，临时计划移除。

## 2026-11-01：行情延迟、内部信号与弹窗动画调整

- 行情编辑按钮左侧增加“延迟数字 + 四格信号”指示，复用 WSS ping / pong，单调时钟测 RTT、最近三次取中位数。行情页可见且前台每 5 秒探测，3 秒超时清空旧值；进入页面、恢复前台和活动网络变化时重测，离开后恢复常规心跳。绿色低于 200 ms，黄色 200–499 ms，红色 500 ms 及以上或不可用。该数值仅表示 App 到后端的往返链路，见 [行情文档](market-data.md)。
- 信号页仅请求内部来源，统一为 18 pt 粗体“信号”标题，移除来源页签和黄色选中线，保留规则说明。账户卡删除“补资提醒”按钮，将归集按钮移至原提醒按钮位置；外部信号接入及后端提醒接口未删除。
- 系统启动与会话恢复图标由 64 pt 放大至 96 pt。启动 storyboard 的运行时圆角属性在模拟器加载测试中未生效，改为从发布图标预渲染连续圆角的专用资源；提供可重建的 Swift 脚本。资源与缓存边界见 [品牌文档](ios-authentication.md)。
- 大弹窗按实际高度判断（达到容器一半），0.18 秒从下方滑入；小弹窗 0.16 秒淡入，关闭均 0.14 秒。减弱动态效果下统一渐变，保留头部下拉关闭及嵌套遮罩处理。认证、图表、图表下单和策略管理统一使用共享大面板，见 [原生页面](ios-web-parity.md)。
- 本地 iPhone 18 Pro / iOS 27.2 模拟器的 `NetworkLatencyAndModalTests` 六项通过（57.4 秒，`.integration-runtime/MarketModalUnitFinal.xcresult`），覆盖延迟匹配、平滑、超时和重置、阈值、动画选择以及编译后启动页的 96 pt 尺寸和资源透明圆角。该结果不等于真实网络或物理手机验收。
- 六项无网络 UI 场景分批通过，覆盖三色延迟与编辑按钮的位置、内部信号及规则往返、归集按钮下移、退出确认连续开关、启动恢复页、认证输入校验和嵌套协议往返。首轮五项通过；认证下拉测试的旧固定坐标位于新面板外，改为从实际头部起手后，认证与公共弹窗两项复验通过（`.integration-runtime/MarketModalUI.xcresult` / `MarketModalRecheckUI.xcresult`）。已导出并实际查看行情三色、信号、账户、启动、认证与确认框截图；本轮未连接真实账户或执行交易操作。
- 最终源码的 generic iOS Release 未签名构建通过（`.integration-runtime/market-modal-release-verified.log`），包内显示名、Bundle ID 和启动 storyboard 核对正常，延迟 DEBUG 替身及页面替身参数未进入成品二进制。215 个本地文档链接、Git 差异格式和未追踪文件检查通过。
- 已同步行情、品牌认证、原生页面、开发验证和信号主文档，新增启动资源与生成脚本加入整合版独立 Git 追踪。改动保留本地，未提交、推送、部署或上传 TestFlight；真实网络切换、物理 iPhone 及新 TestFlight 构建仍待验收。

## 2026-11-01：登录与交易列表调整、信号研究退役

- 登录页移除“没有账号”，保留居中“注册账号”。全局浮字提示横向上限从 240 pt 缩短为 180 pt，纯文字上下内边距从 11 pt 增为 14 pt，最多显示两行。“我的”退出登录改为与内容同宽、最小高 48 pt 的浅红底红字按钮，保留确认弹窗。
- 持仓和限价未绑定 API 时只显示“请先绑定 Binance Api”，隐藏后端长错误与重载按钮。持仓、限价和历史页签的下拉刷新直接接到 ScrollView，空列表也可拉动；刷新先核对账户，再从第一页读取当前列表。历史记录和日期筛选继续可用。
- 信号研究的 iOS 入口、页面、研究图表、DEBUG 替身和专属 UI 场景，以及 Python 注册、路由、模型、后台、AI、采集、草稿发布、回测及专属测试已移除。凭证轮换改为仅处理 API 绑定；旧研究表和历史 migration 保留，历史模型密钥不再纳入轮换验证。删除前保留了原有未提交研究源码副本，历史基线和回滚边界见 [研究退役](research.md)。
- 本地退役与密钥轮换 5 项测试通过，退役测试已在修改前复现旧接口仍可解析和应用仍注册；补全全部旧路由后 3 项退役测试再次通过。Django check 与 makemigrations --check --dry-run 通过，无新增 migration。
- 后端在禁用 dotenv、独立 SQLite / LocMem、关闭调度与预热的测试环境运行 895 项，6 项跳过、无失败（453.2 秒，`.integration-runtime/account-cleanup-backend.log`）；涵盖剩余交易、账户、观察计划和内部扫描等回归。该结果不代表 MySQL / Redis 跨进程、线上或实盘验收。
- 模拟器 iPhone 18 Pro / iOS 27.2 的 4 项 UI 回归通过（100.5 秒，`.integration-runtime/AccountCleanupVerifiedUI.xcresult`），覆盖两个未绑定页签、三个空列表实际下拉取回记录、研究入口移除、退出按钮尺寸与确认、登录文案和两行提示条。已导出并实际查看提示条、未绑定与退出按钮等截图；DEBUG 数据均为无网络替身，不执行真实交易。
- generic iOS 的 Release 未签名构建通过（`.integration-runtime/account-cleanup-release.log`）；成品二进制未包含研究页面标识、旧研究接口或本轮 DEBUG 测试参数。主题文档链接、Git 差异格式与未追踪文件检查通过，新增退役测试已加入整合版独立 Git 追踪。本轮没有执行 Git 提交、推送、部署或 TestFlight 上传，未做真机与真实资金操作验收。当前界面口径见 [品牌与认证](ios-authentication.md) 和 [原生页面](ios-web-parity.md)。

## 2026-11-01：Binance Tools 名称、渐变图标与 USDC 认证界面

- 手机显示名在 Debug / Debug-Seoul / Release 统一改为 `Binance Tools`，Bundle ID 保留；使用内置 imagegen 设计橙红渐变与白色折带 B 标记，替换桌面及启动资源。已实际查看模拟器主屏，图标与完整名称显示正确。资源及最终生成提示词见 [品牌与认证](ios-authentication.md)。
- 登录 / 注册采用只读 USDC iOS 来源的品牌区、左对齐表单、字体、间距、输入框和主按钮；按新要求将注册、找回 / 重置密码、协议和隐私改为从底部展开的系统 sheet。使用现有整合接口，遵守协议同意与注册开关，读取失败可重试且禁止提交；保留重置参数解析。邮箱 / 密码统一使用稳定的 UIKit 编辑器与焦点桥接，密码显隐不替换编辑器，避免 SwiftUI 与 UIKit 焦点混用造成输入失焦；协议完成操作放在自定义标题区域，避免隐藏的系统 toolbar 丢失按钮。只修改整合目录，未修改原 USDT / USDC 文件及 Python 交易规则。
- 本地 SQLite / LocMem 的 `users.tests.AuthApiTests` 与 `mobile.tests.MobileAuthTests` 共 26 项通过，覆盖原有登录 / 注册协议、开关、限流及重置单次使用等；报告 `.integration-runtime/brand-auth-api.log`。测试不使用生产账号，邮件使用 locmem，不执行交易操作。
- 注册 UI 的快速密文输入会被系统复杂密码建议打断，按用户要求先绕过这一系统交互：测试先显示密码并核对完整文本，再隐藏并检查本地不一致提示；产品保留 AutoFill 和后端校验。四组认证 UI 最终全部通过，0 失败（80.6 秒，`.integration-runtime/BrandAuthCompletedUI.xcresult`），覆盖浅深色、注册开关及读取失败、密码显隐、注册校验、关闭 / 下拉 / 重开、协议往返和找回密码无效邮箱；已实际打开主要截图。`TradeTool` 全量 175 项单测通过，0 失败（25.9 秒，`.integration-runtime/BrandAuthUnit.xcresult`）。
- 按用户补充要求修复系统启动与会话恢复页：固定白底、新图标居中 64 pt；原字典式启动页在冷启动时仍显示旧资源，改为新 `BrandLaunchScreen.storyboard`，图集更名 `BrandMark` 并取消旧背景资源的引用。认证回归之后只调整了启动资源与图集身份，最终模拟器 Debug 与 generic iOS Release 未签名构建通过（`.integration-runtime/brand-launch-final-debug.log` / `brand-launch-final-release.log`）；没有把这一阶段写为再次全量运行单测。
- 启动截图检查发现同一本地构建号的资源缓存：替换、重装甚至模拟器重启后仍有旧图或白底无图。保持相同源码，以命令行临时构建号 4 编译后冷启动，已实际打开浅色和深色系统模式的截图确认均为白底、64 pt 新图标（`.integration-runtime/brand-launch-version4-dark/02.png`、`brand-launch-version4-light/02.png`）；工程发布编号与 Cloud 自动递增策略未修改。包内核对显示名、Bundle ID、启动 storyboard、Metal、隐私清单和许可，DEBUG 认证替身及诊断探针不进入 Release。
- 2026-11-01 03:04（北京时间）在 47.80.22.243（首尔服务器）通过已有 SSH 认证调用当前 API 容器的 `SystemSetting.set_open_registration(True)`，持久化开关从 false 改为 true。公网匿名 `/integrated/v1/auth/admin-settings` 返回 true，健康入口 200，六个整合容器 healthy；当前 release 仍为 `integrated-20261031-d2498172efa6`，本轮没有重建后端、迁移数据库或进行真实注册 / 邮件 / 交易操作。可由管理员关闭同一开关，详见 [运维](operations.md#注册开关)。
- 已在协作规则和运维主文档记录用户新偏好：后续改动等用户明确说“推送”再上传 GitHub，本轮整批获单次推送授权。新包的 Xcode Cloud / TestFlight 处理和手机安装需分别核对，不能用本地构建或源码推送代替。

## 2026-11-01：按补充要求接入跨 App 持仓画中画

- 用户明确浮窗需在其他 App 上方显示。新增公开 AVKit / AVSampleBufferDisplayLayer 画中画适配器，接入“我的”开关及卡片上的重开按钮，保留 App 内浮窗；外部窗口采用 640 × 320 的简略深色视频帧，包含币种、方向、市价、浮盈和更新时间，多仓每 5 秒轮播。iOS 控制实际窗口大小和系统按钮，不能把 App 内的 184 × 82 pt 直接当作外部窗口尺寸。配置及使用见 [持仓浮窗](ios-floating-positions.md)。
- 原有查询和身份隔离继续复用，只有前台或用户启动且有效播放的画中画继续查询；快照超过 12 秒或系统暂停时隐藏旧金额，关闭 / 登出 / 换身份时清空并停止。播放状态的同步查询使用锁，异步 UI 回调回到 MainActor；关闭重开时重新连接当前源图层，离开主界面解除回调引用。只新增 PiP 需要的背景配置与音频会话，不播放静音音轨，不申请麦克风 / 摄像头，不修改 Python 交易或资金规则。
- 本地 `TradeTool` 全量 175 项单测通过（`.integration-runtime/FloatingPiPUnit.xcresult`），包含新增轮播、暂停 / 过期隐藏和 IOSurface 视频帧生成；随后导出并实际打开帧渲染附件（`.integration-runtime/FloatingPiPFrame.xcresult`），币种、市价、盈亏及时间显示完整。
- 本机 iPhone 18 Pro / iOS 27.2 模拟器的 `AVPictureInPictureController.isPictureInPictureSupported()` 明确返回 false。最初跨 App UI 流程因此失败，检查测试录屏后确认是能力提示，未绕过能力检查；最终测试只在这一明确条件下跳过。提示关闭改为延后更新状态，修复 SwiftUI 视图更新期间发布状态的警告；最终 `.integration-runtime/FloatingPiPCheckedUI.xcresult` 为 App 内两项通过、跨 App 一项跳过、0 失败，77.1 秒，日志未再出现该状态警告，已实际打开浅色 / 深色及能力提示截图。不能将该跳过写为外部窗口或后台更新通过；物理 iPhone 的系统按钮、跨 App、后台长稳与本次 TestFlight 构建仍待验收。
- 最后源码的 generic iOS Release 未签名构建通过（`.integration-runtime/floating-pip-final-release.log`）；包内确认画中画文案、背景配置、Metal 库、隐私清单及 Lucide 许可存在，DEBUG 浮窗入口、视觉测试账号和偏好 suite 不存在。工程 / plist、56 个本地文档链接及差异检查通过。本轮交付新增 1 个 PiP 源码文件，其他均修改现有文件，使用独立 Git 元数据提交到 `codex/integrated-ios`；推送后的 Xcode Cloud / TestFlight 处理与手机安装结果需另行核对。

## 2026-11-01：同步最新配置与新增持仓浮窗

- 从指定 GitHub 的 `codex/integrated-ios` 拉取至 `8afaa9b`，保留 Cloud / TestFlight 配置、工程排序和云端压力测试规则；本地 Web 复刻先提交为 `fb2e14f`，再合并为 `409e059`。合并前后 13 个业务 / 认证 / 导航源码的 SHA-256 一致；文档冲突保留双方记录，工程同时保留图标许可资源。只使用整合目录的独立 Git 元数据，来源项目与父仓库保持原状。
- “我的”新增“持仓浮窗”开关，184 × 82 pt 的 App 内原生卡片显示交易对、方向、市价与浮盈，可拖动、关闭和点击切换多笔持仓，跨底部页面及导航详情显示。只调用已有持仓查询，使用 Decimal 和同一服务端快照；前台定时与账户事件刷新，关闭 / 后台 / 换身份废弃旧响应，失败不显示旧价格。UI 偏好与持仓数据分开，详情见 [持仓浮窗](ios-floating-positions.md)。
- 本地 `TradeTool` 全量单测 172 项通过，新增 8 项覆盖精度、空仓、失败、身份与请求隔离及拖动边界，结果为 `.integration-runtime/FloatingUnit.xcresult`。首次 UI 测试暴露 DEBUG 独立 UserDefaults 的多个实例无法同步 AppStorage，改为共享实例后，两项浮窗 UI 流程全部通过（42.7 秒），结果为 `.integration-runtime/FloatingUI2.xcresult`；已实际打开浅色多仓、持仓页、拖动后详情页、深色带单、无仓和未绑定截图。
- 最终代码的 8 项浮窗单测再次通过（`.integration-runtime/FloatingFocusedUnit.xcresult`）；generic iOS 的 Release 未签名构建通过，包内存在浮窗功能、Metal 库、隐私清单和 Lucide 许可，未包含 DEBUG 视觉 fixture 入口、测试账号或独立偏好 suite。工程语法、59 个本地文档链接及差异检查通过；新增源码、测试和主题文档 3 个文件纳入 Git。源码交付分支仍为 `codex/integrated-ios`，本次推送后的 Cloud 构建 / TestFlight 分发结果待另行核对，没有把源码推送或模拟器替身数据描述成 iPhone 或真实有仓验收。

## 2026-11-01：按原 USDT Web 重做原生业务页面

- 以原 Web 移动端源码、DOM、样式及 402 逻辑宽度截图为依据，重做认证、开仓、持仓 / 委托 / 历史、信号、我的、设置、策略、资金、日志、指标、看盘计划、交易前校准和信号研究页面及主要弹窗。对齐字体、间距、颜色、圆角、字段高度、固定底部操作和图标；Lucide 原路径用原生 Path 绘制，许可同时纳入源码和 App 资源。首个行情入口及 SwiftUI + Metal 图表沿用现有实现，研究历史图使用 Swift Charts。具体页面及平台差异见 [Web 原生复刻](ios-web-parity.md)。
- 复刻过程中修复首次持仓弹窗使用旧选择、资金预检仅补入资金被错误禁用、EMA 初筛后键盘遮挡主按钮、研究蜡烛实体 / 时间刻度，以及看盘评分区与底部按钮被长内容挤出的问题；复盘和结果弹窗按内容收缩，内容超高再滚动。批量平仓入口逐笔沿用既有持久化命令，按账户范围保存目标和幂等键，未知结果停止后续处理；本轮只查看预览和确认界面，没有执行真实资金操作，也没有修改 Python 后端交易规则。
- 本地 `TradeTool` XCTest 164 项通过，0 失败、0 跳过，结果为 `.integration-runtime/WebParityUnit2.xcresult`。包含止损金额 Decimal 分档与秒 / 毫秒时间解析回归；此后仅修整弹窗、图表、输入和资源打包，没有将早先全量单测描述成最后一次代码修改后的全量重跑。
- 本地 iPhone 18 Pro / iOS 27.2 的 8 个独立 `WebParityUITests` 流程分轮通过。`WebParityScreens4.xcresult` 的 7 组中 6 组通过；剩余组在启动回测页时 App 崩溃，缺少详细 crashlog，随后该模拟器也出现启动和显示超时，未据此判定根因为系统或代码。新建专用 `TradeTools Web Review` 模拟器后，`WebParityFinal6.xcresult` 的研究 / 资金 / 初筛及附属页面两组通过；新增评分组暴露真实布局问题，修复后 `WebParityWatch8.xcresult` 完整通过（34.5 秒），覆盖评分按钮可点击和滚动位置、复盘内容、结果金额及模型选择。已实际打开导出的核心页、浅深色、空态、带单和弹窗截图校对；没有把按钮存在的断言当作全部像素验收。
- DEBUG 视觉模式只使用隔离静态账号、数据与无网络 transport 的 API；允许资金预检 / EMA 的本地预览，其余写请求拒绝。最终 iOS 设备 Release 未签名构建通过，包内含隐私清单、Metal 库与图标许可，不含视觉 fixture 入口和样本标记。真机、TestFlight、邮件链接自动唤起、真实 AI / 通知发送与实盘仍需分别验收。本轮仅修改整合目录，未提交、推送、连接远程环境或上传 TestFlight。

## 2026-10-31：新应用 Cloud 自动构建与内部测试分发配置

- 已保存新 Cloud 产品 `f01be7a9-f719-4ecc-932e-17c7bac455a6` 的 `iOS TestFlight` 工作流，GitHub 授权仅选择 `qoqkeep-create/binance`，关联 App Store Connect `TradeTools USDT` / `6829222305`。发布身份、Push capability、工作流及编号细节见 [TestFlight](testflight.md)。
- 首次将 Next Build Number 保存为 4；同时发生的远端源码推送自动产生默认编译构建 4、5，均成功。保留并合并另一批服务器运维提交后，`e7734bb` 已推送，分支 SHA 与远端一致，自动触发完整流程构建 6。
- 构建 6 的 Metal 脚本、云端 Release Archive、app-store 导出与 App Store Connect 准备均成功；图表压力测试的 P95 为 426ms，超过本地模拟器 150ms 阈值。仅对 Apple 明确标识的 Cloud 环境改为记录耗时，保留覆盖率、帧并发、缓冲区和命令错误检查；本地仍执行原耗时断言。修改后本地常规模式与 `TEST_RUNNER_CI_XCODE_CLOUD=TRUE` 模式各 3 项压力测试通过，报告为 `/tmp/binance-cloud-setup/LocalStressBudget.xcresult` 与 `CloudStressMode.xcresult`。
- 修正提交 `509f2da` 已推送并自动触发构建 7：云端测试、Release Archive 和 TestFlight Internal Testing 后续操作全部成功，约 4 分钟完成。Apple 处理已结束，`1.0.1 (7)` 自动加入“内部测试”组并显示“正在测试”，1 名测试员状态“已邀请”；构建 6 被新推送自动取消，未人工将其分配到组。Cloud 构建与 TestFlight 页面链接见 [指南](testflight.md#本轮分发结果)。
- 手机接受邀请、安装和运行尚待测试者完成，不将后台“正在测试”表述为 iPhone 实机通过。工程语法、文档链接及差异检查通过，原有工程排序改动仍保持未提交；通过 OpenStep plist 转 JSON 比较确认剩余工程差异只有顺序变化。

## 2026-10-31：退役首尔旧 Java 环境，独立数据库与远程模拟器验收

- 用户确认唯一目标为 **47.80.22.243（首尔服务器）**，并授权删除旧 USDC Java 系统及其专属支撑环境。协作规则已记录：向用户提及目标机操作或状态时写 IP＋备注。本地 USDT 456 个、USDC 476 个来源文件哈希再次核对一致。
- 先完成远程无绑定 QA 账号的模拟器页面验证，再备份两套数据库与配置至本机受限忽略目录。退役前复查旧交易账户 / 持仓 / 订单及整合绑定 / 订单 / 限价单六项计数均为 0，全程未调用交易所开平仓、划转或撤单接口。
- 在 47.80.22.243（首尔服务器）发布 `integrated-20261031-d2498172efa6`：六个服务使用独立默认网络，新增固定 digest 的 MySQL 8.4 和命名卷，移除外部 `trade_network` 依赖；初始化与发布脚本同步更新。停止四个 Python 写入进程后，从旧引擎 MySQL 26.7.0 逻辑导出整合 schema，恢复到 MySQL 8.4.13。43 张表、458,367 行的行数与按主键排序的完整行输出 SHA-256 全部一致；应用密钥、账号数据及应用数据库密码保持原值。最终 dump 与本机副本哈希一致，当前配置也已保存到本机受限备份。
- 切换并验证后，47.80.22.243（首尔服务器）已删除旧 `trade_app` / `trade_redis` / `trade_mysql` 容器及对应镜像、整个 `/opt/trade-tool`（含旧数据库、Redis 数据和日志）、`trade_network`、旧 Nginx 路由 / 配置 / 日志、旧证书续期 units / webroot、过期整合发布及未使用构建缓存。宿主原本没有 Java / JDK / JRE / Maven / Jenkins / MySQL / Redis 安装包，Java 运行时随旧镜像删除。保留整合版需要的 Docker / containerd、Nginx、Certbot 与有效证书，保留云厂商基础 agent。
- 47.80.22.243（首尔服务器）最后资源检查为六个容器全部 healthy、三份使用中镜像、两个使用中数据卷、构建缓存 0。根盘占用从盘点约 12GB 降为 6.9GB，可用约 31GB；内存可用约 2.2GB。旧 8686 / 3306 / 6379 监听已消失，API 8787 仅本机监听；整合健康入口 200，旧根路径和 `/ws/v1` 404。
- 新增整合 Nginx 站点、证书续期 service / timer 与 reload hook 四份模板。47.80.22.243（首尔服务器）继续复用有效 IP 证书的历史 lineage 名称 `trade-tool-seoul-ip`，ACME webroot 已迁入整合版路径，新的每六小时 timer active。`nginx -t`、普通 renew、ACME staging `renew --dry-run --run-deploy-hooks` 与 Nginx 自动 reload 均通过。
- 47.80.22.243（首尔服务器）的 HTTPS 登录 / Secure refresh、只读业务接口、401 / 404 隔离、300 根 1m / 1h K 线及历史分页、真实 WSS K 线 / ticker 和 ping / pong 通过。清理后容器经公网 HTTPS / Nginx 的 522 合约列表五次读取中位数 13.7ms，300 根 1m / 1h 为 17.5 / 17.6ms；15 秒 49 条事件的 eventTime 延迟中位数 / P95 / 最大值为 172 / 384 / 922ms。仅为短样本行情链路，不能推论实盘成交速度或固定性能倍数。本机脚本使用自动代理时出现 TLS / WSS 握手偶发超时；显式直连后完整流程通过（27 条行情事件，中位数 / P95 / 最大值 267 / 723 / 838ms），代理路径波动待定位，见 [已知事项](known-issues.md)。
- 本地 Xcode / iOS 27.2 的专用 iPhone 18 Pro 模拟器连接 47.80.22.243（首尔服务器），22:05 及 22:07 两次完整 UI 流程通过（45.4 / 43.1 秒）：退出后重新登录、真实行情、Metal 图表、持仓、无绑定开仓禁用、信号、我的与 API 表单。失败截图发现测试在系统保存密码弹窗退场时点击行情；测试增加弹窗消失及可点击状态等待，临时导航探针已删除，产品页面代码无持久改动。实际查看截图，报告位于忽略目录 `.integration-runtime/RemoteUIFinal.xcresult` 与 `RemoteUIFinalRepeat.xcresult`；结束后在 Xcode Device Hub 显示专用 `TradeTools Integrated` 模拟器的已登录真实行情页面并保持运行。本轮验证范围为部署、数据迁移、脚本语法与定向 UI，没有扩大为 iPhone 实机、TestFlight 上传或真实交易通过。
- 推送时发现同分支已有独立 App 身份 / Cloud 准备提交，合并保留远端新 Bundle ID、隐私清单与签名记录，统一两类 Git 工作副本的操作说明。22:21 使用 `com.waibao2025.trade.integrated` 在同一专用模拟器再次完成远程登录和全部页面验收（57.0 秒），报告为 `.integration-runtime/MergedIdentityUIRecheck.xcresult`；首次网络请求在等待窗口内未到达 Nginx，复测通过，该链路波动仍按已知事项记录。合并后的工程 / plist 校验、Metal 准备脚本四项替身测试与文档链接检查通过，合并提交 `5c90f17` 已推送到 `codex/integrated-ios`。
- 同步维护运维、架构、配置、整合、开发、TestFlight 与已知事项主文档；临时退役计划已合入主文档并移除。源码交付仍使用独立 GitHub 分支，父仓库与原项目文件保持原状。

## 2026-10-31：独立 App 身份与签名接入

- 按用户指定，将主 App 的三个配置统一为 `com.waibao2025.trade.integrated`，测试目标使用同前缀的独立标识；同步当前原生 UI 启动入口和运行时 Bundle ID 回退。保留工程既有排序改动，未将其混入本次配置提交。
- 核实 Apple 团队 GUANGDONG ZHANG / `756Y5JKBUD`，新 App ID 已注册且 Push Notifications 已开启。用户明确要求本轮只预留 Push capability，暂不开发 Python APNs 投递功能。App Store Connect 已创建用户确认的 `TradeTools USDT`，App ID 为 `6829222305`，SKU 为 `waibao2025-trade-integrated-ios`；内部测试组已创建并加入当前 Apple 账号。
- 新身份的本地 Release Archive 成功，使用该 App ID 的 Xcode 自动管理开发描述文件；`codesign --verify --deep --strict` 通过，签名中的 application identifier 为 `756Y5JKBUD.com.waibao2025.trade.integrated`。这是本地开发签名归档，APNs entitlement 为 development，不代表已完成 TestFlight 分发签名或生产推送验收。
- 同身份在 Xcode 27.1 / iOS 27.0 的 iPhone 18 Pro 模拟器执行 `TradeTool` 单测，162 项全部通过，0 失败、0 跳过；结果位于本机 `/tmp/binance-cloud-setup/IdentityTests.xcresult`。本轮没有操作真实交易账户或开发 APNs 服务端投递。
- 提交 `bd2ea0d` 已推送到指定 GitHub 的 `codex/integrated-ios` 分支。本地旧 Cloud manifest 指向旧 `td0328/trade-tool` 产品，已移除本地关联以便为新应用设置工作流；旧产品、工作流和构建记录未改动。随后用户确认并完成 `qoqkeep-create/binance` 的独立 Xcode Cloud GitHub App 授权，新 Cloud manifest 已生成。保存 `iOS TestFlight` 工作流：仅交付分支的 iOS 目录变更触发，Xcode 27.1 / macOS 27.0.1 / Clean、iPhone 18 Pro 必过单测、Release 归档及内部测试组自动分发；首个 Cloud Build 已设为 4；后续完整云端与分发结果见本文上方的 Cloud 交付记录。

## 2026-10-31：Xcode Cloud / TestFlight 源码准备

- 核对已有共享 Scheme、Cloud 关联 manifest 和工程旁可执行的 Metal 准备脚本；补充主 App `PrivacyInfo.xcprivacy` 与资源引用，声明 UserDefaults `CA92.1` 和图表 systemUptime `35F9.1`，不据此宣称 App 不收集数据。保留工程文件原有改动。
- 发布指南增加 Cloud 分支触发、Test action 使用 `TradeTool`、Archive 使用 `TradeTool Release`、自动签名和 TestFlight 分发组配置。构建号采用 Cloud 原生递增，首次后台核对 Next Build Number；无需自增脚本或提交版本回 Git。同步更新开发、已知事项、整合说明及当前独立 Git clone 的维护方式。
- 本机 Xcode 27.1（27A9275）/ iOS 27.1 SDK，`TradeTool Release` 的 generic iOS 未签名 Archive 成功，核对包内隐私清单与源码一致、`default.metallib` 和可执行文件存在，Bundle ID 为 `com.oovso.trade.integrated`、Version / 本地 Build 为 `1.0.1` / `3`、API 指向首尔整合入口。首次沙箱内无法访问 Metal 组件，允许 Xcode 访问已安装组件和缓存后归档成功，未下载或替换工具链。
- Metal 准备脚本四项替身测试、plist / 工程语法、资源引用、文档链接、`git diff --check` 和未追踪文件检查通过；新增隐私清单加入追踪。本轮没有修改 Apple 后台、执行云端签名归档、推送源码、上传 TestFlight 或验收手机安装，也没有重跑 XCTest 或后端测试。

## 2026-10-31：清理旧项目副本，仅保留整合实现

- 按用户要求删除 526 个旧文件，包括 Java 后端、React Web、原部署 / Compose / Jenkins、历史文档和环境模板、网络对比材料，以及未接入导航的旧原生页面和 LAN Scheme。整合后端、原生业务 / 行情 / Metal、共享模型、迁移与测试保留；当前交付共 449 个文件。
- 原生工程移除对应源码引用和空分组，默认 Debug 使用整合入口。删除的旧持仓页面及专属模型对应 5 项测试不再适用于当前客户端；其余原有测试保留。源码查询统一见新增 [来源索引](sources.md)，清理前快照为 `7e3d166`。同步重写入口、架构、开发、配置、行情和维护文档，原项目历史发布记录从原目录查询。
- 本地 Python 3.11 系统检查、迁移漂移检查与全量回归通过：900 项，7 项跳过；测试阻断外部网络，仅使用隔离测试数据。iPhone 18 Pro / iOS 27.2 模拟器 XCTest 162 项通过，iOS 设备 Release 构建通过（未分发签名）。Metal Toolchain 构建脚本替身验证、发布脚本语法、103 个 Xcode 文件引用、文档链接和 Git 差异检查通过。
- 本地 USDT 456 个、USDC 476 个来源文件的清理前后 SHA-256 一致；本轮没有修改外部原目录或服务器运行环境，也没有上传 TestFlight、进行真实资金操作或补做实机验收。独立 GitHub 分支交付本次清理；父仓库保留原有配置及其他改动。

## 2026-10-31：整合版推送至独立 GitHub 仓库

- 用户指定 `https://github.com/qoqkeep-create/binance.git`，并为本机专用 Deploy key 开通写入权限。首次提交 `1118eaa` 已推送至 `codex/integrated-ios`，远程分支 SHA 与本地提交一致；独立 Git 记录的维护方式见 [运维](operations.md#github-源码交付)。
- 974 个文件以本整合目录为仓库根目录，包含 Python 后端、原生 iOS、保留的参考代码、测试与文档。生产环境文件、私钥和运行目录未纳入提交；原 USDT / USDC 来源文件、父 Gitee 仓库历史和其他未提交改动未混入，也未修改父仓库远程配置。
- 本轮仅交付源码和同步推送记录，执行 Git 差异、文件范围及远程 SHA 检查，没有重新部署服务器、上传 TestFlight 或重跑应用测试。既有运行验证和待办仍以对应日期的记录及 [TestFlight 指南](testflight.md) 为准。

## 2026-10-31：Python + 原生 iOS 整合版独立部署及验收

- 当前目录整合原 USDT Python / Django 交易后端与原 USDC SwiftUI / Metal 行情。新增独立行情 Socket 采集、收线 / 缺口修复、多周期与历史分页、鉴权 WSS、账户事件 Inbox / Outbox、持久化命令及账户 lease / fence。原交易精度、模式身份、绑定代际、保护与结算规则继续由 USDT 服务负责。原生导航为行情、持仓、开仓、信号、我的；其他业务页面映射见 [整合说明](INTEGRATION.md)。
- SSH 部署至用户指定 `47.80.22.243`，版本 `integrated-20261031-ddec4af96a86`，独立目录 `/opt/trade-tools-integrated`、Compose 项目、Redis、新 MySQL schema / 受限用户；执行 Django 迁移后启动 API、market、worker、scheduler。17:07（北京时间）复验五个容器均 healthy，API 深度健康的数据库、迁移、scheduler 均通过。新管理员仅初始化空库，没有真实 API 绑定。
- 新入口 `https://47.80.22.243/integrated/` 使用既有有效 TLS 证书，Nginx 仅新增前缀并通过检查 / reload；原根路径和 `/ws/` 继续指向旧 Java。HTTPS 登录、Secure cookie refresh、只读账户接口、未认证 401、未知命令 404、历史分页排除边界、真实 BTC K 线 / ticker WSS 和 ping / pong 均通过。线上临时私有事件验证不同用户及 ordinary / lead 隔离，没有写交易命令或调用交易所写接口。
- 当时行情覆盖 522 个 USDT 永续合约。首尔容器经 HTTPS / Nginx 的列表 5 次读取中位数 12.9ms，300 根 1m / 1h 分别 23.5 / 20.0ms；15 秒 45 条行情事件的 eventTime 到接收端中位数 239ms、P95 670ms、最大 857ms。本机链路短样本中位数 302ms、P95 1179ms，出现最大 18265ms 离群点，待定位；完整口径见 [性能范围](INTEGRATION.md#本次服务器验收与性能范围)。不将行情延迟当作实盘成交速度，也不宣称固定快于旧 Java 的倍数。
- Python 全量 897 项通过（7 项跳过），最后定向回归 62 项通过，迁移漂移检查通过。Xcode 27.2 / iOS 27.2 iPhone 18 Pro 模拟器 XCTest 166 项通过，随后真实 Keychain 读写回归通过；17:08 完整原生 UI 流程 1 项通过并查看实际截图，覆盖真实行情、Metal 图表、五个 Tab、禁用开仓及 API 绑定表单。修复“我的”菜单中间空白不能点击，使用整行矩形点击范围；测试处理系统保存密码提示。`Debug-Seoul` / `Release` 默认地址均为新入口。
- 原 USDT 470 个来源文件哈希均未变；原 USDC 1536 个基线中源码未变，仅另一个既有监测任务的 3 个运行产物变化，未回滚它们。首尔旧 `trade_app`、`trade_mysql`、`trade_redis` 的容器 ID、镜像和启动时间与部署前一致。配置和初始访问资料仅放受限文件，没有纳入 Git；未提交或推送父仓库，不触发原生产自动发布。
- 未进行真实开平仓、资金划转、撤保护单、修改旧订单策略或实机测试。SMTP、AI 私密模型、外部通知和 Python APNs 接入仍有配置 / 实现边界；真实绑定后的交易与订单维护需按受控业务验收。部署、回滚及限制以 [运维](operations.md) 和 [整合说明](INTEGRATION.md) 为准。
