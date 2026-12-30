## Web 价格提醒备注悬停浮窗与提醒弹窗绿色系上线（2026-12-31）

北京时间 02:31，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `1ceed08`，价格提醒新增可选备注与 K 线标签悬停浮窗展示，「手动提醒」大弹窗、浮动设置框与触发提示横幅统一改为品牌绿色系，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertnote-1ceed08`**（`index-C6DE4jwe.js`、`index-C7MhBMkP.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 顶栏提醒铃铛按钮略微缩小并改为绿色系上线（2026-12-31）

北京时间 02:28，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `8cc4b91`，顶栏铃铛按钮缩为 `34×34` 且悬停/激活态与角标改为品牌绿色系，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-greenbell-8cc4b91`**（`index-Cxe5y9LX.js`、`index-B4VW0aob.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 「手动提醒」管理弹窗无遮罩、标题栏可拖动且点击高亮不关闭上线（2026-12-31）

北京时间 02:25，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `fa53d5e`，移除「手动提醒」弹窗后方遮罩，支持按住标题栏自由拖动到窗口任意位置，点击条目切换币种 K 线时保持弹窗打开并高亮当前选中条目，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertdragwin-fa53d5e`**（`index-CNes5cRa.js`、`index-D1z9Bc2d.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 价格提醒已提醒/已提示状态区分与东八区设定时间格式上线（2026-12-31）

北京时间 02:21，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `f743d3f`，仅「一次」且已触发时在 K 线字条显示「已提醒」并在管理弹窗「一次」后方显示「已提示」小标签且置灰，「每次」不显示；设定时间改为东八区 `MM/DD HH:mm:ss` 且弹窗加宽至 `880px`，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertstatus-f743d3f`**（`index-DUDuq-aT.js`、`index-CIk-AKIF.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 「手动提醒」管理弹窗新增设定时间列并加宽窗口上线（2026-12-31）

北京时间 02:16，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `1888827`，弹窗加宽至 `820px` 并新增东八区设定时间 `YY/MM/DD(X天前)` 列，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alerttime-1888827`**（`index-iAq0V7Op.js`、`index-CPekS2RV.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web K 线右键菜单文案更新（自动布局 / 刷新界面）上线（2026-12-31）

北京时间 02:10，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `9b0e346`，K 线右键菜单「自动」改为「自动布局」、「刷新」改为「刷新界面」，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-menulabels-9b0e346`**（`index-BvLA7Ybv.js`、`index-C6g7mBB5.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 价格提醒弹出框左下对齐、实时预览线与标签上下拖动调价上线（2026-12-31）

北京时间 02:09，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `c353a4f`，价格提醒设置框优先显示在点击位置左侧与下方、打开即渲染实时预览线且支持按住右侧标签文字卡片上下拖动调价，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertdrag-c353a4f`**（`index-C1jCvyMB.js`、`index-C6g7mBB5.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 价格提醒无遮罩跟随弹出与「手动提醒」集中管理大弹窗上线（2026-12-31）

北京时间 02:04，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `712d019`，K 线右键改名「设置价格提醒」、无遮罩按鼠标坐标自适应上下左右弹出、顶栏铃铛移至连接延迟左侧并升级为固定预置尺寸的「手动提醒」集中管理弹窗，含「价格提醒」「形态提醒」分类，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertui-712d019`**（`index-x29X8BiC.js`、`index-Bme5OgDQ.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 顶栏手动监控铃铛与 K 线右键价格提醒上线（2026-12-31）

北京时间 01:52，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `79f9801`，新增顶栏偏大铃铛按钮与手动监控弹窗、K 线右键「设置提醒」新建/二次编辑删除弹窗、图表水平虚线与可点击价签及实时触发提醒，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-pricealerts-79f9801`**（`index-WRoYBXa_.js`、`index-xTvRbbko.css`、`EquityPerpsPage-CLhrcp7T.js`、`BitgetGoldWorkspace-Dp-zdpPN.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 修复黄金工作区 `no-rail` 网格列宽覆盖上线（2026-12-31）

北京时间 01:08，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `a447d0e`，修复 `bitget-gold.css` 后置加载覆盖 `.workspace.no-rail` 导致黄金 K 线被挤压至 220px 的问题，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-goldgrid-a447d0e`**（`index-QOs49bVW.js`、`index-DyPl8WVW.css`、`BitgetGoldWorkspace-Dr_3TOg8.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## 外部信号 Webhook 接入与结构化 Echobell 推送上线（2026-12-31）

北京时间 01:02，8.216.45.0（东京服务器）完成后端部署（对应提交 `a555c30`，新增 `web.0002_external_signal_event` 迁移，保留原有 `MySQL` 与 `Redis` 容器零停机，Web 保留 `trade-web-20261231-keepalive-d4346f5`）：
- **后端**：执行 `migrate web` 创建 `web_external_signal_event` 表，并在 `/opt/trade-tools-integrated/server.env`（`600` 权限，不入库）配置 `EXTERNAL_SIGNAL_WEBHOOK_TOKEN` 与 `EXTERNAL_SIGNAL_ECHOBELL_URL`；通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-a555c30`**，`/integrated/v1/health` 全项 `true`。
- **线上验收**：非法 Token 返回 `403`；有效 Token 的 `GET` 探测返回 `200`；实测 `POST` 自检信号先落库（`id=1`）并在后台读取库记录结构化推送至 Echobell，数据库投递状态更新为 `sent`。

## Web 多资产工作区常驻保活与交易抽屉独立切换上线（2026-12-31）

北京时间 00:47，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `d4346f5`，仅前端工作区常驻保活与交易抽屉独立 `dockMarket` 切换更新，后端保留 `integrated-quick-10db2e8`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-keepalive-d4346f5`**（`index-fWOD_9VT.js`、`index-DyPl8WVW.css`、`EquityPerpsPage-uxgoAfWe.js`、`BitgetGoldWorkspace-DeHbw3Sb.js`、`BitgetPositionsDock-BIvXaBIB.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 交易抽屉同行左侧新增资产类型切换（数字 / 美股 / 黄金）上线（2026-12-31）

北京时间 00:34，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `c95682a`，仅前端交易抽屉单行顶部工具栏更新，后端保留 `integrated-quick-10db2e8`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-dockmarkets-c95682a`**（`index-C15sRWHo.js`、`index-CMMyWwEu.css`、`EquityPerpsPage-BOCpiTia.js`、`BitgetGoldWorkspace-C52MNxK-.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs`（19 分包）全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## 移除 Bitget 白银（XAG/USD）并恢复「黄金」分类上线（2026-12-31）

北京时间 00:31，8.216.45.0（东京服务器）完成后端与 Web 同源发布（对应提交 `10db2e8`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-10db2e8`**（移除白银品种与后台 K 线保活，保留 `services.py` 单测隔离修复），并在数据库清理历史缓存的 `5,304` 条 `XAGUSD*` K 线；`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-goldonly-10db2e8`**（`index-CM6XoJ_F.js`、`index-Bi5FPrg8.css`、`BitgetGoldWorkspace-DaP51GNy.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs`（19 分包）全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`。

## Bitget 白银（XAG/USD）CFD 接入与「金银」分类上线（2026-12-30）

北京时间 23:42，8.216.45.0（东京服务器）完成后端与 Web 同源发布（对应提交 `4382ef0`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-4382ef0`**（扩展 `bitget_cfd` 支持 `XAGUSD` / `XAGUSD.s` / `XAGUSD.pro` 3 位小数行情、K 线缓存保活、品种规格解析与下单）；线上容器实测 `fetch_gold_ticker("XAGUSD")` 返回 3 位小数实时报价（`bid=40.886`、`ask=40.909`、`mid=40.898`、`spread=0.023`），`load_cached_gold_candles("XAGUSD", "15m")` 成功落库返回 50 根 K 线；`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-silver-4382ef0`**（`index-BwXzHWWn.js`、`index-C1Rv8OP8.css`、`BitgetGoldWorkspace-CcncKB-s.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs`（19 分包）全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`。

## Web 修复统一侧边栏美股自选未读取已保存 `equityWatchlist` 偏好上线（2026-12-30）

北京时间 23:25，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `63e6b15`，仅前端 `App.tsx` 直接读取账号 `equityWatchlist` 偏好而非在美股页挂载前退回默认前 20，后端保留 `integrated-quick-c3acae4`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-equitywatch-63e6b15`**（`index-CM6XoJ_F.js`），Nginx 配置检查与重载通过；本地 `npm test` 及 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 价格提醒备注悬停浮窗与提醒弹窗绿色系上线（2026-12-31）

北京时间 02:31，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `1ceed08`，价格提醒新增可选备注与 K 线标签悬停浮窗展示，「手动提醒」大弹窗、浮动设置框与触发提示横幅统一改为品牌绿色系，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertnote-1ceed08`**（`index-C6DE4jwe.js`、`index-C7MhBMkP.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 顶栏提醒铃铛按钮略微缩小并改为绿色系上线（2026-12-31）

北京时间 02:28，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `8cc4b91`，顶栏铃铛按钮缩为 `34×34` 且悬停/激活态与角标改为品牌绿色系，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-greenbell-8cc4b91`**（`index-Cxe5y9LX.js`、`index-B4VW0aob.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 「手动提醒」管理弹窗无遮罩、标题栏可拖动且点击高亮不关闭上线（2026-12-31）

北京时间 02:25，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `fa53d5e`，移除「手动提醒」弹窗后方遮罩，支持按住标题栏自由拖动到窗口任意位置，点击条目切换币种 K 线时保持弹窗打开并高亮当前选中条目，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertdragwin-fa53d5e`**（`index-CNes5cRa.js`、`index-D1z9Bc2d.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 价格提醒已提醒/已提示状态区分与东八区设定时间格式上线（2026-12-31）

北京时间 02:21，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `f743d3f`，仅「一次」且已触发时在 K 线字条显示「已提醒」并在管理弹窗「一次」后方显示「已提示」小标签且置灰，「每次」不显示；设定时间改为东八区 `MM/DD HH:mm:ss` 且弹窗加宽至 `880px`，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertstatus-f743d3f`**（`index-DUDuq-aT.js`、`index-CIk-AKIF.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 「手动提醒」管理弹窗新增设定时间列并加宽窗口上线（2026-12-31）

北京时间 02:16，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `1888827`，弹窗加宽至 `820px` 并新增东八区设定时间 `YY/MM/DD(X天前)` 列，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alerttime-1888827`**（`index-iAq0V7Op.js`、`index-CPekS2RV.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web K 线右键菜单文案更新（自动布局 / 刷新界面）上线（2026-12-31）

北京时间 02:10，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `9b0e346`，K 线右键菜单「自动」改为「自动布局」、「刷新」改为「刷新界面」，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-menulabels-9b0e346`**（`index-BvLA7Ybv.js`、`index-C6g7mBB5.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 价格提醒弹出框左下对齐、实时预览线与标签上下拖动调价上线（2026-12-31）

北京时间 02:09，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `c353a4f`，价格提醒设置框优先显示在点击位置左侧与下方、打开即渲染实时预览线且支持按住右侧标签文字卡片上下拖动调价，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertdrag-c353a4f`**（`index-C1jCvyMB.js`、`index-C6g7mBB5.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 价格提醒无遮罩跟随弹出与「手动提醒」集中管理大弹窗上线（2026-12-31）

北京时间 02:04，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `712d019`，K 线右键改名「设置价格提醒」、无遮罩按鼠标坐标自适应上下左右弹出、顶栏铃铛移至连接延迟左侧并升级为固定预置尺寸的「手动提醒」集中管理弹窗，含「价格提醒」「形态提醒」分类，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-alertui-712d019`**（`index-x29X8BiC.js`、`index-Bme5OgDQ.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 顶栏手动监控铃铛与 K 线右键价格提醒上线（2026-12-31）

北京时间 01:52，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `79f9801`，新增顶栏偏大铃铛按钮与手动监控弹窗、K 线右键「设置提醒」新建/二次编辑删除弹窗、图表水平虚线与可点击价签及实时触发提醒，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-pricealerts-79f9801`**（`index-WRoYBXa_.js`、`index-xTvRbbko.css`、`EquityPerpsPage-CLhrcp7T.js`、`BitgetGoldWorkspace-Dp-zdpPN.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 修复黄金工作区 `no-rail` 网格列宽覆盖上线（2026-12-31）

北京时间 01:08，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `a447d0e`，修复 `bitget-gold.css` 后置加载覆盖 `.workspace.no-rail` 导致黄金 K 线被挤压至 220px 的问题，后端保留 `integrated-quick-a555c30`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-goldgrid-a447d0e`**（`index-QOs49bVW.js`、`index-DyPl8WVW.css`、`BitgetGoldWorkspace-Dr_3TOg8.css`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## 外部信号 Webhook 接入与结构化 Echobell 推送上线（2026-12-31）

北京时间 01:02，8.216.45.0（东京服务器）完成后端部署（对应提交 `a555c30`，新增 `web.0002_external_signal_event` 迁移，保留原有 `MySQL` 与 `Redis` 容器零停机，Web 保留 `trade-web-20261231-keepalive-d4346f5`）：
- **后端**：执行 `migrate web` 创建 `web_external_signal_event` 表，并在 `/opt/trade-tools-integrated/server.env`（`600` 权限，不入库）配置 `EXTERNAL_SIGNAL_WEBHOOK_TOKEN` 与 `EXTERNAL_SIGNAL_ECHOBELL_URL`；通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-a555c30`**，`/integrated/v1/health` 全项 `true`。
- **线上验收**：非法 Token 返回 `403`；有效 Token 的 `GET` 探测返回 `200`；实测 `POST` 自检信号先落库（`id=1`）并在后台读取库记录结构化推送至 Echobell，数据库投递状态更新为 `sent`。

## Web 多资产工作区常驻保活与交易抽屉独立切换上线（2026-12-31）

北京时间 00:47，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `d4346f5`，仅前端工作区常驻保活与交易抽屉独立 `dockMarket` 切换更新，后端保留 `integrated-quick-10db2e8`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-keepalive-d4346f5`**（`index-fWOD_9VT.js`、`index-DyPl8WVW.css`、`EquityPerpsPage-uxgoAfWe.js`、`BitgetGoldWorkspace-DeHbw3Sb.js`、`BitgetPositionsDock-BIvXaBIB.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs` 全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 交易抽屉同行左侧新增资产类型切换（数字 / 美股 / 黄金）上线（2026-12-31）

北京时间 00:34，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `c95682a`，仅前端交易抽屉单行顶部工具栏更新，后端保留 `integrated-quick-10db2e8`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-dockmarkets-c95682a`**（`index-C15sRWHo.js`、`index-CMMyWwEu.css`、`EquityPerpsPage-BOCpiTia.js`、`BitgetGoldWorkspace-C52MNxK-.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs`（19 分包）全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## 移除 Bitget 白银（XAG/USD）并恢复「黄金」分类上线（2026-12-31）

北京时间 00:31，8.216.45.0（东京服务器）完成后端与 Web 同源发布（对应提交 `10db2e8`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-10db2e8`**（移除白银品种与后台 K 线保活，保留 `services.py` 单测隔离修复），并在数据库清理历史缓存的 `5,304` 条 `XAGUSD*` K 线；`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261231-goldonly-10db2e8`**（`index-CM6XoJ_F.js`、`index-Bi5FPrg8.css`、`BitgetGoldWorkspace-DaP51GNy.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs`（19 分包）全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`。

## Bitget 白银（XAG/USD）CFD 接入与「金银」分类上线（2026-12-30）

北京时间 23:42，8.216.45.0（东京服务器）完成后端与 Web 同源发布（对应提交 `4382ef0`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-4382ef0`**（扩展 `bitget_cfd` 支持 `XAGUSD` / `XAGUSD.s` / `XAGUSD.pro` 3 位小数行情、K 线缓存保活、品种规格解析与下单）；线上容器实测 `fetch_gold_ticker("XAGUSD")` 返回 3 位小数实时报价（`bid=40.886`、`ask=40.909`、`mid=40.898`、`spread=0.023`），`load_cached_gold_candles("XAGUSD", "15m")` 成功落库返回 50 根 K 线；`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-silver-4382ef0`**（`index-BwXzHWWn.js`、`index-C1Rv8OP8.css`、`BitgetGoldWorkspace-CcncKB-s.js`），Nginx 配置检查与重载通过；本地 `npm test`（38 项）及 `staticAssets.test.mjs`（19 分包）全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`。

## Web 修复统一侧边栏美股自选未读取已保存 `equityWatchlist` 偏好上线（2026-12-30）

北京时间 23:25，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `63e6b15`，仅前端 `App.tsx` 直接读取账号 `equityWatchlist` 偏好而非在美股页挂载前退回默认前 20，后端保留 `integrated-quick-c3acae4`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-equitywatch-63e6b15`**（`index-CM6XoJ_F.js`），Nginx 配置检查与重载通过；本地 `npm test` 及 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 交易历史东八区精简时间与开仓/平仓/持仓时间列上线（2026-12-30）

北京时间 23:21，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `6e7833d`，仅前端交易抽屉历史与历史仓位页东八区时间精简、开仓/平仓时间与持仓时间列及紧凑列宽调整，后端保留 `integrated-quick-c3acae4`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-historytime-6e7833d`**（`index-CRu3I37_.js`、`index-Bi5FPrg8.css`），Nginx 配置检查与重载通过；本地 `npm test`（含 `historyTime.test.ts` 与 `transactionDrawer.test.mjs`）及 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 固定左侧列表资产小标签（数字/美股/黄金）配色上线（2026-12-30）

北京时间 23:18，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `9455f49`，仅前端 `.asset-tag` 固定独立色值不再随主题变量变化，后端保留 `integrated-quick-c3acae4`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-assettag-9455f49`**（`index-DbpfJIiQ.js`、`index-mQa6Autn.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与样式分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 移除顶栏右上角冗余板块切换按钮上线（2026-12-30）

北京时间 23:17，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `6c897e1`，仅前端顶栏精简，后端保留 `integrated-quick-c3acae4`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-notopswitcher-6c897e1`**（`index-BSXT0h36.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 多资产统一终端（全部/数字/美股/黄金统一侧边栏 + 右侧联动 + 内部子页签）上线（2026-12-30）

北京时间 23:02，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `feebe7b`，纯前端架构重构与交易模式上下文隔离，后端保留 `integrated-quick-c3acae4`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-multiasset-feebe7b`**（`index-CSgLMtNL.js`、`EquityPerpsPage-pO8DA2E3.js`、`BitgetGoldWorkspace-CSvrdMi7.js`、`index-Cmf8XeR1.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## 添加自选搜索已加自选置顶 + 币安数字合约缩减至前 50 及存量清理上线（2026-12-30）

北京时间 22:03–22:37，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（对应提交 `c3acae4`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机），并完成前 50 之外合约的存量清理：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-c3acae4`**（`BUSINESS_UNIVERSE_LIMIT` 由 `100` 缩减为 `50`，美股与黄金不变；`purge_outside_universe` 同步清理池外信号表）；切换前活动命令、持仓与挂单均为 `0`，`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-top50watchlist-c3acae4`**（`index-pA8bzdHg.js`），添加自选弹窗已加自选置顶、未加自选置后；Nginx 配置检查与重载通过，本机 HTTPS 校验入口与核心分包均返回 `200`。
- **存量池外数据清理（8.216.45.0 东京服务器）**：清除前 50 之外的 `MarketCandle` 5,199,145 条（含采集器并行清理与脚本清理）、`PatternHistorySeries` 5,480 条、`PatternScanState` 5,291 条、`PatternHistorySignal` 3,513 条、`PatternSignal` 30 条、`ChartLoadReport` 2 条及对应 Redis 缓存；清理后 7 张表池外残留全部归零，`MarketCandle` / `MarketHistoryTask` / `PatternScanState` / `PatternHistorySeries` 均精确保留 50 个合约。

## 全链路移除 3 分钟（3m）信号判断与相关行情数据上线及存量清理（2026-12-30）

北京时间 20:02–20:04，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（对应提交 `20a1ede`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机），并完成线上存量 3m 数据清理：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-20a1ede`**（`signal_engine`、`market_stream`、`bitget_cfd`、`trading` 与 `web.validation` 全部移除 `3m` 信号判断、K 线采集/预热/留存与配置校验）；切换前活动命令、持仓与挂单均为 `0`，`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-no3m-20a1ede`**（`index-BzAOkPfv.js`、`KlineChart-DirNhoqU.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`。
- **存量 3m 数据清理（8.216.45.0 东京服务器）**：分批清除 `MarketCandle` 337,800 条、`PatternHistorySignal` 4,825 条、`PatternHistorySeries` 800 条、`PatternScanState` 296 条、`PatternSignal` 109 条、`MarketHistoryTask` 100 条、`ChartLoadReport` 82 条以及 Redis 缓存键 821 个，7 张业务表残留 `interval='3m'` 全部归零。

## Web 看盘周期固定为 5M / 15M / 1H / 4H / 1D 并隐藏周期配置入口上线（2026-12-30）

北京时间 03:49，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `dcb730c`，仅前端 K 线周期栏固定为 `5m/15m/1h/4h/1d` 并隐藏设置入口，后端保留 `integrated-quick-1454f2d`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-fixedintervals-dcb730c`**（`index-CqzW9WGZ.js`、`KlineChart-BLSCBvc3.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 历史成交主图标记优化为纯点线（红绿方向三角圆点 + 盈亏连线）上线（2026-12-30）

北京时间 03:18，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `d5a3a9d`，仅前端主图叠加点线样式更新，后端保留 `integrated-quick-1454f2d`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-historydots-d5a3a9d`**（`index-KKMyQVMm.js`、`KlineChart-BUcydkKa.js`、`KlineChart-uxXDodzj.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 交易历史点击跳转 K 线并标记黄色开平仓圆点与连线上线（2026-12-30）

北京时间 02:46，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `dead233`，仅前端一次性复盘叠加层与跳转逻辑新增，后端保留 `integrated-quick-1454f2d`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261230-historyoverlay-dead233`**（`index-D40CoIcT.js`、`KlineChart-CN06uFQQ.js`、`KlineChart-CrEjxEao.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## WebSocket 抗代理断连与鉴权自愈加固（短票据 + 看门狗 + REST 自动兜底）上线（2026-12-29）

北京时间 22:07–22:08，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（对应提交 `1454f2d`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-1454f2d`**（新增 `POST /api/web/ws-ticket` 签发 45 秒单次有效 opaque ticket，`market_stream.websocket` 优先支持 `?ticket=` / `ticket.<id>` 并兼容既有 `Authorization` / `bearer.<jwt>`）；切换前待处理/运行中/未知命令与待成交限价单均为 `0`（活动持仓 `1`）；本机 HTTPS 校验 `/integrated/api/web/ws-ticket` 未鉴权返回 `401`，`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261229-wsresilience-1454f2d`**（`index-BnWRIDfc.js`、`KlineChart-CR3wdCDD.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`。

## 自动止盈策略预挂止盈升级为 Post-Only Maker 限价单（`LIMIT + GTX`）上线（2026-12-29）

北京时间 16:11，8.216.45.0（东京服务器）完成后端应用发布（对应提交 `4dd3fb5`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机，Web 保留 `trade-web-20261229-klinedata-045efa8`）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-4dd3fb5`**（策略预挂止盈优先使用 `LIMIT + timeInForce=GTX` Post-Only 挂单按 Maker 万 2 收费，兼容旧条件止盈单、对账补挂、更换策略撤单、平仓后清理与止盈成交识别；极端价格已越过目标价触发 `-5022` 时自动回退条件止盈单）；切换前待处理/运行中/未知命令、活动持仓与待成交限价单均为 `0`，`/integrated/v1/health` 全项 `true`。

## Web K 线右上角新增「复制最近 100 根 K 线与指标数据」按钮上线（2026-12-29）

北京时间 14:28，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `045efa8`，仅前端数据复制按钮与格式化工具新增，后端保留 `integrated-quick-e0115ad`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261229-klinedata-045efa8`**（`index-DSDBclmE.js`、`KlineChart-BAitIhTN.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web K 线截图底部新增精确指标读数条上线（2026-12-29）

北京时间 14:10，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `5d04e0b`，仅前端截图指标读数条增强，后端保留 `integrated-quick-e0115ad`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261229-aistrip-5d04e0b`**（`index-vxYxeOvS.js`、`KlineChart-BC4akxQh.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 完善「AI 分析」默认专属 Gemini 链接、标签页复用与截图现价时间戳上线（2026-12-29）

北京时间 14:03，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `6076ff4`，仅前端交互与截图头信息完善，后端保留 `integrated-quick-e0115ad`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261229-aianalyzev2-6076ff4`**（`index-U9gsqM8-.js`、`KlineChart-6yKg9ebP.js`、`KlineChart-CFI9j_n0.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 移除右下角「自动」按钮并替换为「AI 分析」（直达 Gemini Gem）上线（2026-12-29）

北京时间 13:42，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `620597b`，仅前端按钮与 Gem 链接配置更新，后端保留 `integrated-quick-e0115ad`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261229-aianalyze-620597b`**（`index-8l0SE9Gs.js`、`KlineChart-t4v3CrXv.js`、`KlineChart-CFI9j_n0.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web K 线右键菜单「自动」切换与右上角一键截图到剪贴板上线（2026-12-29）

北京时间 13:25，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `90b71b5`，仅前端交互与截图功能更新，后端保留 `integrated-quick-e0115ad`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261229-screenshot-90b71b5`**（`index-_YvC3o1Y.js`、`KlineChart-2qR--pJz.js`、`KlineChart-DKCID2nD.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## 禁止未配置 EchoBell 的全局兜底推送并补齐 Web 通知页内拦截上线（2026-12-28）

北京时间 23:07，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（对应提交 `e0115ad`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-e0115ad`**（移除 `sync_signal_notifications` 与 `push.py` 的全局 `SIGNAL_NOTIFICATION_ECHOBELL_URL` 市场级兜底推送，仅按账号+信号种类显式配置且开启的 EchoBell 通道发送）；切换前待处理/运行中/未知命令与待成交限价单均为 `0`（活动持仓 `1`）；`/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-notifyfix-e0115ad`**（`index-BqPl5_92.js`、`BitgetGoldWorkspace-CfzxZGXv.js`、`EquityPerpsPage-aaegs8c3.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`。

## Web 一键清除划线工具确认弹窗锚定至清除按钮正下方上线（2026-12-28）

北京时间 22:33，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `41017af`，仅前端确认弹窗定位调整，后端保留 `integrated-quick-4c2efeb`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-clearpos-41017af`**（`index-Bthplr_Q.js`、`index-BTwvfOIg.css`、`KlineChart-BjilfwkB.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 修复非 1h 周期主图左上角隐藏「1H 排列回调」并支持一键切至 1h 上线（2026-12-28）

北京时间 22:21，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `20e1bd5`，仅前端主图信号图例展示与周期切换优化，后端保留 `integrated-quick-4c2efeb`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-legend1h-20e1bd5`**（`index-D5Q0qRni.js`、`KlineChart-BtkvNKYf.js`、`KlineChart-DRurF_lx.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 做多/做空测量工具未选中时常驻显示中间信息栏上线（2026-12-28）

北京时间 22:15，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `4be17e1`，仅前端图表测量工具展示调整，后端保留 `integrated-quick-4c2efeb`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-postoolstats-4be17e1`**（`index-Dl8aFhaG.js`、`KlineChart-B0eEyP7g.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 信号列表移除「最近/观察列表」与顶部「全市场历史」按钮上线（2026-12-28）

北京时间 22:07，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `1966d12`，仅前端信号列表精简，后端保留 `integrated-quick-4c2efeb`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-signalrail-1966d12`**（`index-CuwXOsIx.js`、`BitgetGoldWorkspace-CziZVGnY.js`、`EquityPerpsPage-CSF4fDyh.js`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 19 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验入口与核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`。

## Web 信号配色调整（ST6 翻转双触改为标准紫色、1H 排列回调改为柔和黄色）上线（2026-12-28）

北京时间 21:56，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `4b69f41`，仅前端信号配色更新，后端保留 `integrated-quick-4c2efeb`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-signalcolors-4b69f41`**（`index-BvLA2QFg.js`、`KlineChart-Bn3ktxro.js`、`KlineChart-EQCjhHOd.css`），Nginx 配置检查与重载通过；本地 `staticAssets.test.mjs` 18 分包全过，8.216.45.0（东京服务器）本机 HTTPS 校验新版入口、核心分包均返回 `200`，`/integrated/v1/health` 全项 `true`（本机跨境直连公网执行 `staticAssets.test.mjs` 时个别分包偶发网络超时）。

## Web 副图（MACD / StochRSI / KDJ）左上角图例高对比度主题适配上线（2026-12-28）

北京时间 21:52，8.216.45.0（东京服务器）完成 Web 原子更新（对应提交 `933dfe1`，仅前端样式与图例配色调整，后端保留 `integrated-quick-4c2efeb`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-panelegend-933dfe1`**（`KlineChart-C2CTjWoG.css`、`KlineChart-DHB3BO81.js`），Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过，公网 `/integrated/v1/health` 全项 `true`。

## ST6 翻转双触指标 v9（先单触 EMA144 后继续双触 EMA55+144 再次提醒）上线（2026-12-28）

北京时间 18:39–18:40，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `4c2efeb`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-4c2efeb`**（`st6-flip-ema55-144` 升级至 `rule_version="9"`，支持同轮内先触 EMA144 提醒后，继续出现 EMA55+144 双触再提醒一次）；公网 `/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6v9-4c2efeb`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## ST6 翻转双触指标 v8（过滤 > 30 根 + 统计面板避让价格轴去页签）上线（2026-12-28）

北京时间 15:52–15:53，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `a4f215b`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-a4f215b`**（`st6-flip-ema55-144` 升级至 `rule_version="8"`，超过 30 根 K 线不再识别）；公网 `/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6v8-a4f215b`**（右侧统计面板左移至 `right: 84px` 露出价格轴并移除页签），Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## ST6 翻转双触指标 v7（无未来函数因果触发）上线（2026-12-28）

北京时间 15:41–15:42，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `637913a`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-637913a`**（`st6-flip-ema55-144` 升级至 `rule_version="7"`，消除回溯前 K 线的未来函数，仅在 ST6 切换当根或之后首次触线触发）；公网 `/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6v7-637913a`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## ST6 翻转双触指标 v6（切换前 10 根/当根/切换后统一首触）上线（2026-12-28）

北京时间 15:36–15:37，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `4ce3dee`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-4ce3dee`**（`st6-flip-ema55-144` 升级至 `rule_version="6"`，补齐 ST6 翻转前 10 根内与翻转当根首触捕获）；公网 `/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6v6-4ce3dee`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## ST6 翻转双触指标 v5（前 10 根内穿越 + 30 根分色）上线（2026-12-28）

北京时间 14:56–14:57，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `541817f`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-541817f`**（`st6-flip-ema55-144` 升级至 `rule_version="5"`，支持 ST6 翻转前 10 根 K 线内或翻转后形成 EMA21/144 穿越，分色阈值调整为 30 根）；公网 `/integrated/v1/health` 全项 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6v5-541817f`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## ST6 翻转双触扩展全周期（3m / 5m / 15m / 1h / 4h / 1d）上线（2026-12-28）

北京时间 14:50–14:51，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `5ef45dd`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-5ef45dd`**（`st6-flip-ema55-144` 覆盖 `3m / 5m / 15m / 1h / 4h / 1d` 全周期，按周期动态计算 `bars_since_ema_cross`）；公网 `/integrated/v1/health` 全项 `true`，6 个周期 `/integrated/v1/signal/list` 均返回 `200`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6all-5ef45dd`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 5M 黄色标记根数标注与主图右侧「统计」悬浮面板上线（2026-12-28）

北京时间 14:45，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端图表绘制与统计面板更新，后端保留 `integrated-quick-2785a00`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-signalstats`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 5 分钟 ST6 翻转双触指标 v4（直接触及 EMA144 + 20 根亮紫/黄分色）上线（2026-12-28）

北京时间 14:37–14:38，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `2785a00`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-2785a00`**（`st6-flip-ema55-144` 升级至 `rule_version="4"`，新增直接触及 EMA144，输出 `ema_cross_time` / `bars_since_ema_cross`）；公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`，`/integrated/v1/signal/list?interval=5m` 返回 `200`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6v4-2785a00`**（EMA21 穿越 EMA144 后 ≤ 20 根标记亮紫色 `#D946EF`、> 20 根标记黄色 `#FACC15`），Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 5 分钟 ST6 翻转双触指标 v3（EMA21/144 须翻转后形成）上线（2026-12-28）

北京时间 14:27–14:28，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `f4fb81d`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-f4fb81d`**（`st6-flip-ema55-144` 升级至 `rule_version="3"`，要求 `EMA21 < EMA144` / `EMA21 > EMA144` 在 ST6 翻转之后才形成）；公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`，`/integrated/v1/signal/list?interval=5m` 返回 `200`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6v3-f4fb81d`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 信号配置「信号说明」卡片与 EchoBell 配置弹窗上线（2026-12-28）

北京时间 14:22，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端布局与弹窗交互更新，后端保留 `integrated-quick-7b4d5fc`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-signalpolish`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## EchoBell 测试按钮与 10 秒倒计时限频上线（2026-12-28）

北京时间 11:57–11:58，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `7b4d5fc`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-7b4d5fc`**（新增 `POST /api/web/signal-notifications/echobell-test`，含 EchoBell URL 校验与按 `(user_id, channel)` 10 秒限频）；公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-echotest-7b4d5fc`**（`SignalPage-B5212Y9-.js`、`SignalPage-C1QfvFJ8.css`），Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 信号周期与通知方式并列 50/50 布局上线（2026-12-28）

北京时间 11:23，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端布局更新，后端保留 `integrated-quick-cd847cf`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-notifysplit`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 信号「通知方式」三块统一纵向布局上线（2026-12-28）

北京时间 11:20，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端布局与样式更新，后端保留 `integrated-quick-cd847cf`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-notifycards`**（`SignalPage-cu_Rzd9k.js`、`SignalPage-DgmSxujJ.css`），Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 信号配置「通知方式」（App / Web / EchoBell）与分组币种快捷移除上线（2026-12-28）

北京时间 11:15–11:16，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `cd847cf`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-cd847cf`**（支持 `signalConfigs.<type>.notifications` 校验与按账号/信号类型独立投递 APNs 与 EchoBell 消息/语音电话 Webhook）；公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-signalnotify-cd847cf`**（`SignalPage-C5-f4l_o.js`、`SignalPage-DHusPps1.css`、`index-KlGsmnaN.js`），Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 5 分钟 ST6 翻转双触指标 v2（EMA144 ≤ 0.3%）上线（2026-12-28）

北京时间 11:07–11:08，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `a045eb5`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-a045eb5`**（`st6-flip-ema55-144` 升级至 `rule_version="2"`，保留 EMA55 触碰，EMA144 放宽至触碰或距 EMA144 ≤ `0.3%`）；公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6flipdualv2-a045eb5`**，Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 新增 5 分钟 ST6 翻转双触指标（`st6-flip-ema55-144`）三模块同步上线（2026-12-28）

北京时间 10:58–10:59，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `d6908c6`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-d6908c6`**（含 `StFlipDualDetector` 5m 增量扫描、`flip_dual_symbols` 监控同步与移动端推送标题）；切换前待处理/运行中/未知命令、活动持仓与待成交限价单均为 `0`；公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`，`/integrated/v1/signal/list?interval=5m` 返回 `200`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-st6flipdual-d6908c6`**（`index-CvPtwP82.js`、`KlineChart-clxqWpY8.js`、`SignalPage-mvdYJTtJ.js`、`MarketSignalPage-k5GFkWvP.js`、`BitgetGoldWorkspace-DRIE7tH9.js`）；Nginx 配置检查与重载通过，公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## Web 三板块拆分（币安数字 / 币安美股 / Bitget黄金）与数字/美股 K 线修复上线（2026-12-27）

北京时间 22:57–22:59，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `0d5de13`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-0d5de13`**（含美股永续 Nasdaq 超时兜底与 `seed_fallback`）；切换前待处理/运行中/未知命令、活动持仓与待成交限价单均为 `0`；8 个容器全部 `healthy`，公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-3workspaces-0d5de13`**（`index-Dt73c2qb.js`、`index-CYG5DURQ.css` 含首屏 `.chart-underlay`、`KlineChart-C_eWvRQ9.css`、`BitgetGoldWorkspace-DlwgZ1kL.js`、`EquityOrdersPage-Bwp3gKrb.js`）；Nginx 配置检查与重载通过。
- **线上实测验收（8.216.45.0 东京服务器）**：
  - 数字货币：`service.load_history('BTCUSDT', '15m', 600, None)` 返回 `600` 根最新 K 线（`historyPending=False`）；首屏 `index-CYG5DURQ.css` 包含 `.chart-underlay` 弹性布局规则，修复画布 0px 塌陷。
  - 美股永续：`equity_perps.quotes()` 返回 `60` 个活跃美股与 ETF 合约（`NVDAUSDT #1`、`AAPLUSDT #2`、`MSFTUSDT #3`、`AMZNUSDT #4`、`GOOGLUSDT #5` 等），`equity_perps.klines('TSLAUSDT', '15m', 300)` 返回 `300` 根实时 K 线，消除 503「行情同步失败」。
  - 公网 `staticAssets.test.mjs https://ba.wow211.com/integrated/market/` 全部分包及 `.gz` 校验通过。

## 移除 K 线压力位与支撑位上线（2026-12-28）

北京时间 10:40，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端改动，后端保留 `integrated-quick-9347352`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-nozones`**，本地与公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 币安美股全页蓝色主题上线（2026-12-28）

北京时间 10:30，8.216.45.0（东京服务器）完成 Web 原子更新（仅样式更新，后端保留 `integrated-quick-9347352`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-equityblue`**，本地与公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## 黄金页去除 300 根提示与全页黄金主题色上线（2026-12-28）

北京时间 10:24，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端改动，后端保留 `integrated-quick-0d5de13`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-goldtheme`**，本地与公网 `staticAssets.test.mjs` 16 分包及 `.gz` 校验全部通过。

## 修复黄金 K 线异常与行情栏排版上线（2026-12-28）

北京时间 10:18，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端修复，后端保留 `integrated-quick-0d5de13`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-goldfix`**，本地与公网 `staticAssets.test.mjs` 16 分包及 `.gz` 校验全部通过。

## 三端等宽导航与黄金左侧标的/信号栏上线（2026-12-28）

北京时间 10:09，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端改动，后端保留 `integrated-quick-0d5de13`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-goldrail`**（`index-NuhXIkEW.js`、`index-BfZePFLf.css`、`BitgetGoldWorkspace-CNP2p2r5.js` `21.4 KB gz`），本地与公网 `staticAssets.test.mjs` 16 分包及 `.gz` 校验全部通过。

## 黄金顶栏导航、K 线左上角报价与黄金账户页上线（2026-12-28）

北京时间 10:03，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端改动，后端保留 `integrated-quick-0d5de13`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261228-goldaccount`**（`index-B4G13T8P.js`、`index-ZI7oBc-t.css`、`BitgetGoldWorkspace-D8gUFtxm.js` `19.7 KB gz`），本地与公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## Bitget 黄金「方案 1 / 方案 2」与推荐标志上线（2026-12-27）

北京时间 23:05，8.216.45.0（东京服务器）完成 Web 原子更新（后端保留 `integrated-quick-0d5de13`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-bitgetplans`**（`index-wJk_OpTH.js`、`BitgetGoldWorkspace-DQI3Liqo.js` `19.1 KB gz`），公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## Bitget 黄金双档可选信息框 + 独立开仓按钮与订单页修复整仓上线（2026-12-27）

北京时间 22:57–22:59，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `0d5de13`，含并行会话的美股永续更新及订单页修复，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-0d5de13`**；切换前待处理/运行中/未知命令、活动持仓与待成交限价单均为 `0`；公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-bitgetcards-0d5de13`**（`index-Dt73c2qb.js`、`index-CYG5DURQ.css`、`BitgetGoldWorkspace-DlwgZ1kL.js` `19.0 KB gz`），公网 `staticAssets.test.mjs` 18 分包及 `.gz` 校验全部通过。

## Bitget 黄金右侧交易面板对齐数字货币样式上线（2026-12-27）

北京时间 22:47，8.216.45.0（东京服务器）完成 Web 原子更新（仅前端样式与交互调整，后端保留 `integrated-quick-e589f52`）：
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-bitgetpanel`**（`index-NK4NcKY1.js`、`BitgetGoldWorkspace-CJhhjzFX.js` `17.1 KB gz`、`BitgetGoldWorkspace-B99JOIwd.css` `2.3 KB gz`），本地与公网 `staticAssets.test.mjs` 16 分包及 `.gz` 校验全部通过。

## Bitget 黄金工作区对齐数字货币终端上线（2026-12-27）

北京时间 22:39–22:43，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（提交 `e589f52`，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **迁移与后端**：先通过临时容器应用向下兼容迁移 `bitget_cfd.0003_bitgetcfdbinding_active_strategy_id_and_more`（在 `bitget_cfd_binding` 新增 3 个可空/默认字段并新建独立表 `bitget_cfd_position_plan`、`bitget_cfd_pending_order_meta`，不碰任何币安表），再通过 `deploy/integrated/quick_deploy.py` 复用镜像切换至 **`integrated-quick-e589f52`**。切换前待处理/运行中/未知命令、活动持仓与待成交限价单均为 `0`；8 个容器全部 `healthy`，公网 `/integrated/v1/health` 返回 `database / migrations / scheduler` 全 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-bitgetv2-e589f52`**（`index-CE18mC9g.js`、`index-ClsEzsJX.css`、`BitgetGoldWorkspace-CWejNq0c.js` `16.6 KB gz`、`BitgetGoldWorkspace-DBxv7B2A.css` `2.1 KB gz`），本地与公网 `staticAssets.test.mjs` 16 个静态分包及 `.gz` 校验全部通过。
- **线上验收**：
  - `tradetools-integrated-scheduler-1` 日志确认 `Bitget 黄金止盈与移动止损守护`（5 秒间隔）与 `增量同步 Bitget 黄金 K 线缓存`（60 秒间隔）均已正常调度执行成功。
  - 公网 `/integrated/v1/bitget-cfd/{market/klines,settings/stop-loss,strategies,strategies/set-active,position/strategy/cancel,position/strategy/rebind}` 未登录均返回 `HTTP 401`（路由注册与 JWT 鉴权正常）。
  - 容器内验证 `bitget_cfd_candle` 全部 14 个周期（含 9 个合成周期 `3m / 5m / 30m / 2h / 8h / 12h / 16h / 3d / 1w`）均正常返回历史 K 线数据（真金白银实盘下单与策略推进待用户绑定自身 Bitget TradFi API Key 后实测验证）。

## Bitget 黄金 K 线持久化缓存与画布修复上线（2026-12-27）

北京时间 22:21–22:26，8.216.45.0（东京服务器）完成后端与 Web 更新（提交 `3d4dc60`、`b25ee6f`，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **迁移与后端**：先应用纯新增表迁移 `bitget_cfd.0002_bitgetgoldcandle`（新建 `bitget_cfd_candle`），再通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-b25ee6f`**；健康检查 `database / migrations / scheduler` 全 `true`。
- **线上预热实测**：在 `tradetools-integrated-api-1` 执行 `python manage.py sync_bitget_gold_candles --symbol XAUUSD --side buy`，已一次性落库 **`9,648` 根**历史黄金 K 线（`1m: 3,000`、`15m: 2,000`、`1h: 2,000`、`4h: 1,500`、`1d: 1,148`），后续由调度器每 60 秒增量同步尾根。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-bitgetkline-3d4dc60`**（`index-SkWEM-uB.js`、`BitgetGoldWorkspace-B4G0r0zi.js` `12.4 KB gz`），公网校验均返回 HTTP 200。

## Bitget 黄金 TradFi 完备性修补与 Web 切换修复上线（2026-12-27）

北京时间 22:00–22:13，8.216.45.0（东京服务器）完成后端与 Web 同步更新（提交 `b9f1e17`、`2b12974`，无新增数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 切换至 **`integrated-quick-2b12974`**，健康检查 `database / migrations / scheduler` 均为 `true`；公网 `/integrated/v1/bitget-cfd/{binding/refresh,trade/close-all,trade/cancel-all}` 均返回 `401`（路由注册与 JWT 保护生效）。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-bitgetaudit`**（`index-C-hlg18g.js`、`BitgetGoldWorkspace-CCPbxUBk.js` `11.9 KB gz`、`BitgetGoldWorkspace-tEYMBW6T.css` `1.8 KB gz`，本地 15 分包及公网入口验证均返回 HTTP 200）。

## 带单隔离与独立 Bitget 黄金 TradFi（`XAUUSD`）一期上线（2026-12-27）

北京时间 21:55–21:58，8.216.45.0（东京服务器）完成带单后端隔离与独立 `bitget_cfd` 模块及 Web 黄金工作区上线（对应提交 `7442222`，保留原有 `MySQL` 与 `Redis` 容器零停机；iOS 移除带单入口已推送至 GitHub，未上传 TestFlight）：
- **迁移与后端**：先通过临时容器应用纯新增表迁移 `bitget_cfd.0001_initial`（新建 `bitget_cfd_binding`、`bitget_cfd_action_log`，不影响任何既有币安表），再通过 `deploy/integrated/quick_deploy.py` 复用镜像切换至 **`integrated-quick-7442222`**。切换前待处理/运行中/未知命令、活动持仓与待成交限价单均为 `0`；健康检查 `database / migrations / scheduler` 均为 `true`。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-bitgetgold-7442222`**（含独立懒加载分包 `BitgetGoldWorkspace-CIVAA6qS.js` `8.8 KB gz` 与 `BitgetGoldWorkspace-CHAWMHEl.css` `1.7 KB gz`）。
- **线上验收**：
  - `tradetools-integrated-scheduler-1` 日志确认 `ZERO_LEAD_JOBS`（零带单定时任务与零带单线程池）。
  - `8.216.45.0（东京服务器）` 容器内直连 Bitget CFD 实测拉取 `XAUUSD` 报价（`bid=3636.67 / ask=3636.84 / spread=0.17 / marketClosed=True`）与 `15m` K 线成功；公网 `/integrated/v1/bitget-cfd/market/ticker` 未登录返回 `401` 鉴权拦截正常；公网 `staticAssets.test.mjs` 15 个静态分包及 `.gz` 校验全部通过（真金白银 Bitget 绑定与实盘下单待用户绑定自身 Bitget TradFi API Key 后实测验证）。

## 运行态全面性能优化上线与前后实测对比（2026-12-27）

北京时间 21:26–21:43，8.216.45.0（东京服务器）完成应用、Web 与主机侧全面性能优化上线（无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器零停机）：
- **后端**：通过 `deploy/integrated/quick_deploy.py` 依次切换至 `integrated-quick-048048d` → **`integrated-quick-3615037`**（对应提交 `048048d`、`3615037`）；切换前待处理/运行中/未知命令、活动持仓与待成交限价单均为 `0`；`market / worker / scheduler` 健康检查已切换为 `python /app/signal_health.py ...` 且 8 个容器全部 `healthy`，公网 `/integrated/v1/health` 返回正常。
- **Web**：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 **`trade-web-20261227-perfopt-048048d`**（首屏 `index-B3jCtx1q.js` `235.4 KB gz` + `index-B9ysssL4.css` `30.6 KB gz`，合计 `-19%`），公网 `staticAssets.test.mjs` 12 个分包及 `.gz` 字节校验全部通过。
- **主机与在线数据库调优**：
  - 持久化启用 TCP BBR（`/etc/modules-load.d/tradetools-bbr.conf`、`/etc/sysctl.d/99-tradetools-bbr.conf`），实测 `net.ipv4.tcp_congestion_control = bbr`。
  - 在线执行 `SET GLOBAL innodb_buffer_pool_size = 402653184`（`128 MiB -> 384 MiB`，无重启完成扩容；`--performance-schema=OFF` 已写入 `compose.integrated.yaml`，待下次计划维护重启 MySQL 时生效并预计再释放 `~200-250 MiB` 内存）。
  - 立即执行 `purge_old_auth_artifacts()` 清理 `8,511` 条过期认证记录，`token_blacklist_outstandingtoken` 由 `11,280` 行降至 `2,871` 行。
  - 更新 `/etc/nginx/sites-available/{ba-wow211,tradetools-integrated,tt-wow211}` 为 `listen 443 ssl; http2 on;`，`nginx -t` 零弃用告警通过并重载。
- **前后稳态实测对比（8.216.45.0 东京服务器）**：
  - 维护队列逾期任务（`due_now`）：`~1,130 / 1,400` → **`5 / 1,400`**（`-99.6%`）
  - 1 分钟负载（Load Average）：`1.12–1.36` → **`0.29`**（`-74%~79%`）；20 秒整机平均 CPU：`~65-70%` → **`14.54%`**
  - MySQL QPS：`~98.1/s` → **`36.33/s`**（`-63%`）；临时表：`~8.37/s` → **`1.03/s`**（`-88%`）；磁盘读（`Innodb_buffer_pool_reads`）：`~73/s` → **`0.33/s`**（`-99.5%`，Buffer Pool 命中率 **`99.978%`**）
  - 容器资源：`market` `62.89% / 136.6 MiB` → `4.3-6.5% / 104.1 MiB`；`scheduler` `86.90% 尖刺 / 165.3 MiB` → `0.3-5.2% / 84.0 MiB`；`worker` `1.87% / 107.6 MiB` → `0.02-0.42% / 72.5 MiB`；主机可用内存 `1,098 MiB`（Swap `0`）。

## Web 扩大交易抽屉底部高度调节热区上线（2026-12-26）

北京时间 20:12，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261226-clearconfirm` 原子切换至 `trade-web-20261226-dockresize`（`index-DQjMV0n9.js`、`index-ChCaX_0q.css`；后端保留 `integrated-quick-acbc2b1`），Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 弃用提示）。

## Web 修复一键清除划线工具确认框裁切上线（2026-12-26）

北京时间 19:42，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261226-entryguard-acbc2b1` 原子切换至 `trade-web-20261226-clearconfirm`（`index-PbwWUie3.js`、`index-BGtkVBML.css`；后端保留 `integrated-quick-acbc2b1`），Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 弃用提示）。

## 开仓单一敞口防重、单活跃 Order 不变量、Maker 超时自动撤单及杠杆档位上线（2026-12-26）

北京时间 18:33，8.216.45.0（东京服务器）完成后端与 Web 完整同源发布（对应提交 `acbc2b1`，同步纳入 `182b65b` 的 `include_leverage` 杠杆档位接口，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器；iOS 改动已同步推送至 GitHub，未上传 TestFlight）：
- 后端：通过 `deploy/integrated/quick_deploy.py` 切换至 `integrated-quick-acbc2b1`。切换前待处理、运行中、结果未知交易命令、活动持仓与待成交限价单均为 `0`；健康检查 `database / migrations / scheduler` 均为 `true`。
- Web：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 `trade-web-20261226-entryguard-acbc2b1`（`index-BOnZbQgJ.js`、`index-c7LWdmos.css`），Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 弃用提示）。

## Web StochRSI 与 MACD 移至右侧开仓模块下方上线（2026-12-25）

北京时间 12:20，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261225-overviewsplit` 原子切换至 `trade-web-20261225-overviewpanel`（`index-CTBhYHR1.js`、`index-BMlrONcz.css`；后端保留 `integrated-quick-d49dac3`），Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 弃用提示）。

## Web StochRSI 与 MACD 概览拆分上线（2026-12-25）

北京时间 12:18，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261225-stoploss20` 原子切换至 `trade-web-20261225-overviewsplit`（`index-B-OWT4ee.js`、`index-2I8Nj6AY.css`；后端保留 `integrated-quick-d49dac3`），Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 弃用提示）。

## 止损金额 30～50 必定可选、超过 50 按权益 20% 封顶上线（2026-12-25）

北京时间 12:14，8.216.45.0（东京服务器）完成后端与 Web 双端部署（对应提交 `d49dac3`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器；iOS 文案改动已同步推送至 GitHub，未上传 TestFlight）：
- 后端：通过 `deploy/integrated/quick_deploy.py` 从 `integrated-quick-5809dce` 切换至 `integrated-quick-d49dac3`。切换前待处理、运行中、结果未知交易命令与待成交限价单均为 `0`（活动持仓 `1`）；健康检查 `database / migrations / scheduler` 均为 `true`。
- Web：`/opt/trade-tools-integrated/web/integrated/market` 原子切换至 `trade-web-20261225-stoploss20`（`index-D4QiK3Iy.js`、`index-CBO1pL5C.css`），Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 弃用提示）。

## Web 十字线右侧价格标签置顶上线（2026-12-25）

北京时间 23:53，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261225-toolbargrid` 切换至 `trade-web-20261225-crosshairztop`（对应提交 `7196368`；后端保留 `integrated-quick-3c5e19d`）。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market` 与 `index-BTcAaody.js` 检查通过。

## 止盈增量 1m 最新成交价极值扫描、24h 调高冷却与真实开仓手续费上线（2026-12-25）

北京时间 20:11，8.216.45.0（东京服务器）先通过临时容器应用 `positions.0032_order_last_extreme_checked_open_time_and_more`（新增可空字段 `last_extreme_price_at`、`last_extreme_checked_open_time`，向下兼容运行中服务），再通过 `deploy/integrated/quick_deploy.py` 将后端切换至 **`integrated-quick-3c5e19d`**（对应提交 `3c5e19d`，保留原有 `MySQL` 与 `Redis` 容器；Web 保留 `trade-web-20261225-toolbargrid`；iOS 24 小时冷却文案已同步推送至 GitHub，未上传 TestFlight）。切换前待处理、运行中、结果未知交易命令与待成交限价单均为 `0`（活动持仓 `1`）；后端健康检查 `database / migrations / scheduler` 均为 `true`，线上 `health` 与 `market` 均返回 HTTP 200。

## Web 工具栏防挤换行上线（2026-12-25）

北京时间 18:26，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261225-cooldown24h` 切换至 `trade-web-20261225-toolbargrid`（对应提交 `b3f0b2b`；后端保留 `integrated-quick-5809dce`）。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market` 与 `index-1R5C-I-m.js` 检查通过。

## Web 调高止损冷却 24 小时文案上线（2026-12-25）

北京时间 13:50，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261225-intervalsettings` 切换至 `trade-web-20261225-cooldown24h`（对应提交 `0a5bb00`；后端 `STOP_LOSS_RAISE_COOLDOWN = 24h` 与止盈增量 `1m` 极值扫描及 `positions.0032` 迁移、iOS 24 小时文案保留在本地待确认后统一推送部署）。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market` 与 `index-h0cgR-26.js` 检查通过。

## Web 时间周期选项与设置弹窗上线（2026-12-25）

北京时间 13:44，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261224-livecountdown` 切换至 `trade-web-20261225-intervalsettings`（对应提交 `964d3b3`；后端保留 `integrated-quick-5809dce`，止盈增量 `1m` 极值扫描及 `positions.0032` 迁移保留本地待确认后上线）。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market` 与 `index-yoWc5uEn.js` 检查通过。

## 止损金额低于 10% 时允许保底 30 USDT 确认上线（2026-12-25）

北京时间 11:28，8.216.45.0（东京服务器）通过 `deploy/integrated/quick_deploy.py` 将后端从 `integrated-quick-3d4e890` 切换至 `integrated-quick-5809dce`（对应提交 `5809dce`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器；Web 保留 `trade-web-20261224-livecountdown`；iOS 倒计时标签代码已同步推送至 GitHub，未上传 TestFlight）。切换前待处理、运行中、结果未知交易命令与待成交限价单均为 `0`（活动持仓 `1`）；健康检查 `database / migrations / scheduler` 均为 `true`，线上 `health` 与 `market` 均返回 HTTP 200。

## Web 当前价格线右侧标签增加收盘倒计时上线（2026-12-24）

北京时间 18:58，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261224-practicetimealign` 切换至 `trade-web-20261224-livecountdown`（对应提交 `beec9e0`；后端保留 `integrated-quick-3d4e890`；iOS 改动已通过模拟器构建并按规则保留在本地）。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market` 与 `index-CK4I3dRK.js` 检查通过。

## Web 练习模式切换周期保持时间对齐上线（2026-12-24）

北京时间 17:00，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261224-alignmomentumv3-3d4e890` 切换至 `trade-web-20261224-practicetimealign`（对应提交 `83c4501`；后端保留 `integrated-quick-3d4e890`）。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market` 与 `index-BcnT-_Op.js` 检查通过。

## 1H 排列回调信号 v3（仅接触/接近 EMA144 + 发散度 ≤ 5%）上线（2026-12-24）

北京时间 15:55，8.216.45.0（东京服务器）通过 `deploy/integrated/quick_deploy.py` 将后端从 `integrated-quick-38a15d5` 切换至 `integrated-quick-3d4e890`，并将 Web 从 `trade-web-20261224-alignmomentumv2-38a15d5` 切换至 `trade-web-20261224-alignmomentumv3-3d4e890`（对应提交 `3d4e890`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器）。切换前待处理、运行中、结果未知交易命令及活动持仓、待成交限价单均为 `0`；后端健康检查 `database / migrations / scheduler` 均为 `true`；Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market`、`index-BkrwXsje.js` 与 `GET /integrated/v1/signal/list?interval=1h` 检查通过。

## 1H 排列回调信号 v2（EMA55/144 接触或接近 EMA144）上线（2026-12-24）

北京时间 15:30，8.216.45.0（东京服务器）通过 `deploy/integrated/quick_deploy.py` 将后端从 `integrated-quick-8444703` 切换至 `integrated-quick-38a15d5`，并将 Web 从 `trade-web-20261224-alignmomentum-8444703` 切换至 `trade-web-20261224-alignmomentumv2-38a15d5`（对应提交 `38a15d5`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器）。切换前待处理、运行中、结果未知交易命令及活动持仓、待成交限价单均为 `0`；后端健康检查 `database / migrations / scheduler` 均为 `true`；Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 指令弃用提示），线上 `health`、`market`、`index-DRmw3bKQ.js` 与 `GET /integrated/v1/signal/list?interval=1h` 检查通过。

## 1H EMA 排列回调信号替换上线（2026-12-24）

北京时间 15:20，8.216.45.0（东京服务器）通过 `deploy/integrated/quick_deploy.py` 将后端从 `integrated-quick-5355acd` 切换至 `integrated-quick-8444703`，并将 Web 从 `trade-web-20261223-smstritone-92da421` 切换至 `trade-web-20261224-alignmomentum-8444703`（对应提交 `8444703`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器）。切换前待处理、运行中、结果未知交易命令及活动持仓、待成交限价单均为 `0`；后端健康检查 `database / migrations / scheduler` 均为 `true`；Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/v1/health`、`https://ba.wow211.com/integrated/market/`、`index-DbbssPit.js`、`index-DMfXkWU3.css`、`GET /integrated/v1/signal/notifications` 及 `GET /integrated/v1/signal/list?interval=1h` 均返回 HTTP 200（`items: []`，等待新规则在后续 `1h` 收盘后产出信号）。

## Web 信号提示音更换为经典三音短信提示音上线（2026-12-23）

北京时间 18:42，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261223-klinefullarea-0a490af` 切换至 `trade-web-20261223-smstritone-92da421`（对应提交 `92da421`）；后端保留 `integrated-quick-5355acd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-ChuUHekB.js`、`index-DMfXkWU3.css` 与 `sms-tritone-DD9VifGH.m4a`，`content-type: audio/x-m4a`、`immutable` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过。

## Web K 线自动模式释放完整显示区域上线（2026-12-23）

北京时间 18:33，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261222-strategyswitch-5355acd` 切换至 `trade-web-20261223-fullkline-5cccf95`（对应提交 `ec2e227`、`0a490af`、`5cccf95`）；后端保留 `integrated-quick-5355acd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-DEieIEi_.js`、`index-DMfXkWU3.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## Web K 线自动模式完整区域显示上线（2026-12-23）

北京时间 18:33，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261222-strategyswitch-5355acd` 切换至 `trade-web-20261223-klinefullarea-0a490af`（对应提交 `ec2e227`、`0a490af`）；后端保留 `integrated-quick-5355acd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-DEieIEi_.js`、`index-DMfXkWU3.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## 初始持仓更换止盈策略上线（2026-12-22）

北京时间 14:01，8.216.45.0（东京服务器）通过 `deploy/integrated/quick_deploy.py` 将后端从 `integrated-quick-a8041a9` 切换至 `integrated-quick-5355acd`，并将 Web 从 `trade-web-20261221-crosshairblue-c6cefc2` 切换至 `trade-web-20261222-strategyswitch-5355acd`（对应提交 `5355acd`；iOS 改动已同步推送 GitHub，未上传 TestFlight）。切换前待处理、运行中、结果未知交易命令与待成交限价单均为 `0`（活动持仓 `1`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器）；Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-BzFOrdvU.js`、`index-DMfXkWU3.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。

## Web 十字线右侧价格标签蓝底白字上线（2026-12-21）

北京时间 23:07，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-pwdreset-a8041a9` 切换至 `trade-web-20261221-crosshairblue-c6cefc2`（对应提交 `c6cefc2`）；后端保留 `integrated-quick-a8041a9`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index--G5FAgNI.js`、`index-DMfXkWU3.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## 登录界面找回密码功能上线（2026-12-21）

北京时间 21:51，8.216.45.0（东京服务器）应用 `users.0011_passwordresetcode` 迁移（仅新建 `password_reset_code` 表），将后端从 `integrated-quick-6d728ab` 切换至 `integrated-quick-a8041a9`，Web 从 `trade-web-20261221-postoolcolor-8288478` 切换至 `trade-web-20261221-pwdreset-a8041a9`（对应提交 `a8041a9`）。切换前待处理、运行中、结果未知交易命令以及活动持仓和待成交限价单均为 `0`，保留原有 `MySQL` 与 `Redis` 容器；Nginx 配置测试与重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-BuK1MWvJ.js`、`index-CMzsBrSN.css` 均返回 HTTP 200）、`/integrated/v1/health` 及 `POST /integrated/api/web/auth/password-reset/code` 参数校验探针均通过。

## Web 练习模式恢复做多/做空测量工具原色上线（2026-12-21）

北京时间 16:24，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-practicewatermark-80cf55e` 切换至 `trade-web-20261221-postoolcolor-8288478`（对应提交 `8288478`）；后端保留 `integrated-quick-6d728ab`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-BeGBIhON.js`、`index-CEAqNV36.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## Web 练习模式恢复做多/做空测量工具原色上线（2026-12-21）

北京时间 16:24，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-practicewatermark-80cf55e` 切换至 `trade-web-20261221-postoolcolor-8288478`（对应提交 `8288478`）；后端保留 `integrated-quick-6d728ab`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-BeGBIhON.js`、`index-CEAqNV36.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## Web 练习模式 K 线背景水印上线（2026-12-21）

北京时间 16:22，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-klinecachefix-1dacfaa` 切换至 `trade-web-20261221-practicewatermark-80cf55e`（对应提交 `80cf55e`）；后端保留 `integrated-quick-6d728ab`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-DZaAWDK_.js`、`index-C-lafgXb.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## 修复 Web K 线左滚补载串币污染缓存上线（2026-12-21）

北京时间 16:20，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-practiceorange-977a749` 切换至 `trade-web-20261221-klinecachefix-1dacfaa`（对应提交 `1dacfaa`）；后端保留 `integrated-quick-6d728ab`（已先在 `8.216.45.0（东京服务器）` 的 `MarketCandle` 与 API 快照中核实服务端 `ETHUSDT / BTCUSDT / SOLUSDT` 1h 数据均正常）。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-fC7aXwqr.js`、`index-DCacqr66.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## Web 练习模式橙红色主题上线（2026-12-21）

北京时间 16:16，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-stochticks-93e832c` 切换至 `trade-web-20261221-practiceorange-977a749`（对应提交 `977a749`）；后端保留 `integrated-quick-6d728ab`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-Cdm6CjK4.js`、`index-DCacqr66.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## 后端 15m / 1h / 4h / 1d K 线两年历史保留上线（2026-12-21）

北京时间 16:00，8.216.45.0（东京服务器）通过 `deploy/integrated/quick_deploy.py` 将后端从 `integrated-quick-db6f3bd` 切换至 `integrated-quick-6d728ab`（对应提交 `6d728ab`，同时将 iOS 移动止损重算与防重叠改动推送至 GitHub）；Web 保留 `trade-web-20261221-stochticks-93e832c`。切换前待处理、运行中、结果未知的交易命令以及活动持仓和待成交限价单均为 `0`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器；外网健康接口 `https://ba.wow211.com/integrated/v1/health` 返回正常。上线后在 `8.216.45.0（东京服务器）` 的 `tradetools-integrated-market-1` 容器内实查 `service.RETENTION_DAYS` 确认 `15m / 1h / 4h / 1d` 均为 `730` 天。

## Web StochRSI 右侧刻度改为原生格式 10.00 / 90.00 上线（2026-12-21）

北京时间 15:48，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-stochaxis-d686a83` 切换至 `trade-web-20261221-stochticks-93e832c`（对应提交 `93e832c`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-BDsRjHVX.js`、`index-BX_-Zrqx.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## Web StochRSI 右侧标签与 10–90 区间上线（2026-12-21）

北京时间 14:39，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261221-klinefresh-ca6a3f8` 切换至 `trade-web-20261221-stochaxis-d686a83`（对应提交 `d686a83`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-DS4mTdNx.js`、`index-BX_-Zrqx.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器视觉截图测试。

## Web K 线缓存新鲜度门控与同步提示上线（2026-12-21）

北京时间 00:47，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261220-klinestore-62e7cb9` 切换至 `trade-web-20261221-klinefresh-ca6a3f8`（对应提交 `ca6a3f8`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-CUvE2yiv.js`、`index-BX_-Zrqx.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行弱网浏览器视觉测试。

## Web K 线本地持久化与增量同步上线（2026-12-20）

北京时间 22:44，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261220-watchlisthover-d7f371b` 切换至 `trade-web-20261220-klinestore-62e7cb9`（对应提交 `62e7cb9`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-D6Qw01sT.js`、`index-CYC90WOX.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`（含新增 `klineStore.test.ts`）、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行真实浏览器 IndexedDB 刷新回归。

## Web 添加自选弹窗已选按钮悬停切换上线（2026-12-20）

北京时间 22:18，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261220-replaybar-c95f664` 切换至 `trade-web-20261220-watchlisthover-d7f371b`（对应提交 `d7f371b`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-DT0Ks0IM.js`、`index-CYC90WOX.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行浏览器悬停与交互测试。

## Web 练习模式内联时间选择与固定播放按钮上线（2026-12-20）

北京时间 11:08，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261220-timejump-a2a272a` 切换至 `trade-web-20261220-replaybar-c95f664`（对应提交 `c95f664`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-mSS7oXtw.js`、`index-XdeegokF.css` 均返回 HTTP 200）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行真实浏览器视觉与交互测试。

## Web 练习模式点击日期跳转时间点上线（2026-12-20）

北京时间 10:50，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261220-replaymain-92db246` 切换至 `trade-web-20261220-timejump-a2a272a`（对应提交 `a2a272a`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-CvqXRatw.js`、`index-B1tRMbTT.css` 均返回 HTTP 200 与 `gzip` 预压缩）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行真实浏览器交互验证。

## Web 练习模式播放条定位上线（2026-12-20）

北京时间 10:39，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261219-replaycorner-e39bd5d` 切换至 `trade-web-20261220-replaymain-92db246`（对应提交 `92db246`）；后端保留 `integrated-quick-db6f3bd`。Nginx 配置测试及重载通过（仍有原有 `listen ... http2` 指令弃用提示），`https://ba.wow211.com/integrated/market/` 入口、新版构建资源（`index-T4gSWciT.js`、`index-D2OhE_0Y.css` 均返回 HTTP 200 与 `gzip` 预压缩）及 `/integrated/v1/health` 检查通过。本地 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 通过，未在本机安装 `playwright` 执行真实浏览器视觉/交互回归。

## 前 100 合约 K 线全量维护上线（2026-12-20）

北京时间 09:18，8.216.45.0（东京服务器）通过 `deploy/integrated/quick_deploy.py` 将后端从 `integrated-quick-39923d4` 切换至 `integrated-quick-db6f3bd`（对应提交 `db6f3bd`）。切换前待处理、运行中、结果未知的交易命令均为 `0`，无数据库迁移，保留原有 `MySQL` 与 `Redis` 容器；六个应用容器全部健康，外网健康接口 `https://ba.wow211.com/integrated/v1/health` 返回正常。

上线后实查 `8.216.45.0（东京服务器）`：`uses_watchlist_collection()` 为 `False`；`market` 采集容器已订阅 `100` 个 USDT 合约的 1m 实时行情并刷新全部 `100` 个合约的 24h 日区间；`MarketHistoryTask` 共生成 `100` 个合约、`1,400` 条全周期维护任务（含此前未加自选的 `DASHUSDT` 且已开始落库首根收盘 K 线），单分钟最高 Binance REST 权重 `216`。

## Web 信号通知移至 K 线主图左下角（2026-12-17）

北京时间 21:27，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261217-entrysync-2e2b9f9` 切换至 `trade-web-20261217-alertleft-b994185`，后端保留 `integrated-quick-e9172ab`。Nginx 检查、重载和域名及 IP 入口的 10 份资源哈希、gzip、缓存、计划页和健康检查通过。

本地构建、单元测试、静态资源和主图拖动回归通过。Chrome 在本地与发布后的页面以模拟账户和行情检查数字及美股的深浅主题、宽窄窗口、主图左下角定位、向上展开、滚动、关闭补位、跳转和提示音。未真实下单或发送外部通知。

## 开仓校验面板跟随主图切换周期（2026-12-17）

北京时间 19:56，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261217-touchgap-e9172ab` 切换至 `trade-web-20261217-entrysync-2e2b9f9`。后端和部署配置未改动，保留 `integrated-quick-e9172ab`。SSH 直连握手超时后，使用本机已配置的代理和原 SSH 凭证完成发布。Nginx 检查、重载通过，仍有原有 HTTP/2 指令弃用提示。域名与 IP 入口均通过 10 份静态资源哈希、gzip、缓存、计划页及健康检查。

本地构建、单元和静态资源测试通过。Chrome 使用模拟账户及行情在本地与线上网页验证深浅主题，覆盖 3m、5m、15m、1h、4h、1d 的周期同步、指标和总分、快速切换、保留方向、手选周期、确认和取消。模拟市价、限价和 Maker 流程正常，美股行情回归通过。未使用真实账户下单。

## 紫色三角按均线间隔十根 K 线（2026-12-17）

北京时间 01:34，8.216.45.0（东京服务器）将后端从 `integrated-quick-7652261` 切换到 `integrated-quick-e9172ab`，Web 从 `trade-web-20261216-advance-d35d5b9` 切换到 `trade-web-20261217-touchgap-e9172ab`。切换前待处理、运行中和结果未知的交易命令均为零，无数据库迁移，保留原 MySQL 和 Redis。六个应用容器均健康。域名和 IP 入口通过健康检查及 10 份静态资源哈希、gzip、缓存和计划页检查。Nginx 测试及重载通过，保留原有 HTTP/2 指令弃用提示。

隔离测试中，信号模块 162 项通过 160 项，跳过 2 项。主应用相关测试 363 项通过 362 项，跳过 1 项。Web 构建、单元及静态资源测试通过。Chrome 在本地和线上网页使用模拟行情，深浅主题分别验证数字合约和美股的连续 3m 触线、列表和卡片、刷新、补发、声音、跳转和其他规则。BTCUSDT 的四个后台周期共 952 条单币历史记录通过逐线间隔及 Web 解析检查。推送使用模拟 APNs 和 Echobell，未发送真实测试通知或下单。

北京时间 01:38，8.216.45.0（东京服务器）第 3 版归档完成 400/400 组。分页读出全部 648 条并逐条核对触线范围、间隔、版本及 Web 解析。仅 EMA55 有 372 条，仅 EMA144 有 131 条，双线有 145 条。四个周期合并实时与历史的 210 条近期记录也通过间隔检查。

## Web 主图通知淡出与向上补位（2026-12-16）

北京时间 18:32，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-catchup-da25034` 切换到 `trade-web-20261216-advance-d35d5b9`。后端与部署配置未变，沿用 `integrated-quick-7652261`。Nginx 测试和重载通过，保留原有 HTTP/2 指令弃用提示。域名和 IP 入口通过 10 份资源哈希、gzip、缓存、计划页及健康检查。

Chrome 在旧版复现了点击定位后下层卡片重复下滑。本地构建、单元测试、静态资源和主图回归通过。使用模拟行情，在本地及发布后的数字与美股页面分别以深浅主题记录动画事件，核对补位前后的坐标和宽度。验证点击定位、原位淡出、向上补位、最后一张关闭、减少动态效果、半小时补发、标签页恢复及声音。未使用真实账户、下单或发送外部通知。

## Web 主图补发最近半小时的未读信号（2026-12-16）

北京时间 18:22，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-dismiss-113c066` 切换至 `trade-web-20261216-catchup-da25034`。后端和部署配置与 `integrated-quick-7652261` 一致，沿用该后端。Nginx 测试和重载通过，仍有原有 HTTP/2 指令弃用提示。域名和 IP 入口均通过 10 份资源哈希、gzip、缓存、计划页和健康检查。

本地构建、单元和静态资源测试通过。Chrome 在本地及发布后的 Web 上分别使用深浅主题和模拟行情，验证恰好 30 分钟的边界、后台不记已读、切回立即补发、刷新去重、前台折叠卡片自动已读及未关闭卡片静默恢复。数字合约覆盖同刻命中、监控延迟、跨页面及账号隔离，美股覆盖 3m 和 5m 同批补发。音频、定位、关闭及窄屏指标对齐也已回归。未使用真实账户、下单或发送外部通知。

## Web 单条提醒和定位后关闭（2026-12-16）

北京时间 16:51，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-rotation-f383a58` 切换至 `trade-web-20261216-dismiss-113c066`。后端与部署配置没有变化，继续使用 `integrated-quick-7652261`。Nginx 测试和重载通过，保留现有 HTTP/2 指令弃用提示。域名和 IP 入口均通过 10 份资源哈希、gzip、缓存、计划页和健康检查。

Chrome 加载发布后的 Web，模拟数字合约及美股行情，深浅主题均验证单条隐藏操作区、两条减到一条、单条关闭、点击和回车跳转、展开列表中选择旧提醒、试听和全部关闭。模拟延迟加载 ETHUSDT 时，卡片在图表成功定位后才消失。未使用真实账户或发送外部通知。

## Web 顶部个人文字随机起点（2026-12-16）

北京时间 16:10，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-stack-6f0557f` 切换到 `trade-web-20261216-rotation-f383a58`。后端和部署配置未变化，继续运行 `integrated-quick-7652261`。Nginx 测试和重载通过，保留原有 HTTP/2 指令弃用提示。域名与 IP 两个入口均通过 10 份静态资源哈希、gzip、缓存、计划页和健康检查。

本地模拟三条文字，在第 20.07、40.04、60.47 秒按原顺序切换。Chrome 加载发布页面，使用模拟账号和行情在深浅主题下复测随机起点、序号、循环、刷新、报价变化和周期切换，未修改真实账号数据。

## Web 通知叠放、方向底色和文字记录宽度（2026-12-16）

北京时间 15:47，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-notes-7652261` 切换到 `trade-web-20261216-stack-6f0557f`。后端和部署配置与 `7652261` 一致，保留 `integrated-quick-7652261`。Nginx 测试和重载通过，保留原有 HTTP/2 指令弃用提示。域名和 IP 入口均通过 10 份资源哈希、gzip、缓存、独立计划页及健康检查。匿名读取个人设置均返回 401，包含 private 与 no-store。

Chrome 加载发布页面，使用模拟账号、行情和交易接口验证深浅主题。验证多绿空红、5 条通知最多两层露边、展开滚动、逐条及按市场全部关闭、按合约和周期跳转、提示音和试听、窄窗口指标位置。验证 760 像素文字弹窗及自适应收缩、多条保存与清空、旧记录加载和轮播。数字及美股常规回归通过。未写入真实用户设置、下单或发送外部通知。

## Web 个人文字轮播与信号提醒跳转（2026-12-16）

北京时间 15:31 至 15:40，8.216.45.0（东京服务器）将后端从 `integrated-quick-785080d` 切换到 `integrated-quick-7652261`，Web 从 `trade-web-20261216-tone-a6dc919` 切换到 `trade-web-20261216-notes-7652261`。未发现待处理、运行中或结果未知的交易命令。没有新迁移，MySQL 和 Redis 未替换。健康检查、Nginx 测试和重载通过，保留原有 HTTP/2 指令弃用提示。外部域名读取首次超时，重试后域名与 IP 的 10 份资源哈希、gzip、缓存、计划页和健康检查全部通过。

## Web 信号提醒改用 Android Heaven（2026-12-16）

北京时间 14:24，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-alert-4cd9fee` 切换到 `trade-web-20261216-tone-a6dc919`，后端和部署配置无变化，继续运行 `integrated-quick-785080d`。域名与 IP 入口均通过 10 份静态资源哈希、gzip、缓存、计划页及健康检查。Nginx 测试和重载正常，保留现有 HTTP/2 指令弃用提示。

新增 Heaven 音频（29,115 字节）及许可文件。Chrome 加载发布页面，模拟数字与美股行情，深浅主题共测得 16 次完整播放（含手动试听），单次 2.013 秒。抽样峰值 0.257，播放中重复点击不会叠加。每次浏览器测试只下载一次音频，退出后重新进入市场不会重放旧提醒。没有下单或发送外部通知，未测设备扬声器音量。

## Web 主图红色信号卡片与提示音（2026-12-16）

北京时间 14:19，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-score-3106f3f` 切换到 `trade-web-20261216-alert-4cd9fee`。后端与部署配置无变更，继续运行 `integrated-quick-785080d`。Nginx 配置测试和重载通过，保留原有 HTTP/2 指令弃用提示。IP 和域名均通过 8 份资源哈希、gzip、图标缓存、独立计划页和健康检查。

Chrome 使用发布页面、模拟账户与行情验证深浅主题。每个主题中数字主图连续命中三次，加一条监控空单，美股两轮收盘产生三张卡片，同批 3m 与 5m 合并一次提示音。验证手动启用、自动双音、试听波形、排除未监控标的、重复数据去重、滚动关闭及跨市场静默恢复。另通过开仓校验与模拟下单、美股隔离、信号图层与支撑压力回归。未使用真实订单或对外通知，未测设备扬声器音量。

## Web 开仓信息单方向评分（2026-12-16）

北京时间 13:48，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-entry-e0cfb5d` 切换至 `trade-web-20261216-score-3106f3f`。后端和部署配置无变化，继续使用 `integrated-quick-785080d`。Nginx 配置检查与重载通过，仍有原 HTTP/2 指令弃用提示。域名和 IP 均通过 8 份资源哈希、gzip、图标缓存、独立计划页和健康检查。

已发布页面在 Chrome 深浅主题下用模拟行情与账户验证。手选做多或做空仅显示一列分数和一项 EMA 结果。5m 做空样例在外层和弹窗均显示 60 分，箭头可重新展开，弹窗关闭时外层分数跟随行情更新。验证取消回退、方向差异提示、模拟市价、限价、Maker、交易参数和美股隔离，未发起真实交易。

## Web 数字合约开仓自动校验（2026-12-16）

北京时间 13:38，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-signalnav-64747ab` 切换至 `trade-web-20261216-entry-e0cfb5d`。后端及部署配置与 `785080d` 一致，保留 `integrated-quick-785080d`。Nginx 检查、重载、健康检查、域名和 IP 入口 8 份静态资源哈希、gzip、图标缓存及独立计划网页均通过。Nginx 仍提示旧 HTTP/2 指令弃用。

深浅主题下，Chrome 使用已发布资源、模拟账户、行情和交易接口复测主图计划移除、五周期开仓校验、实时读数与右上角同步、市价和限价确认、Maker 等待、取消确认、手动止盈保留止损、持仓 B/S 标记、美股交易隔离。未连接真实交易账户，未发起真实订单。

## Web 顶部信号按钮和统一价格卡片（2026-12-16）

北京时间 13:25，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261216-profiles-785080d` 切换到 `trade-web-20261216-signalnav-64747ab`。与 `785080d` 对比，后端和部署配置无变化，保留 `integrated-quick-785080d`。域名和 IP 入口的 8 份静态资源哈希、gzip、图标缓存、计划页与健康检查均通过。Nginx 检查及重载通过，保留原有 HTTP/2 指令弃用提示。

Chrome 使用模拟账户和拦截行情接口验证已发布资源。顶部「信号」按钮移除 LIVE。深浅主题下分别用相同的示例名称、价格、涨跌幅、高低价、指针和成交额比较「数字」与「美股」卡片，920、960、1120、1190、1440 像素宽度的截图逐像素一致。960 至 1440 像素四个测试宽度下，模拟美股行情延迟 280 毫秒，导航与卡片各行在切换过程中最大位移均为 0。未操作真实交易账户。

## 美股补充清单与标的简介（2026-12-16）

北京时间 13:18，8.216.45.0（东京服务器）将后端从 `integrated-quick-48b551c` 切换至 `integrated-quick-785080d`，Web 从 `trade-web-20261216-quote-48b551c` 切换至 `trade-web-20261216-profiles-785080d`。切换前没有待执行、运行中或结果未知的交易命令。8 个容器健康，MySQL 和 Redis 未替换。Nginx 配置检查及重载通过，保留原有 HTTP/2 指令弃用提示。域名和 IP 入口通过 8 份资源哈希、gzip、图标缓存、计划页和健康检查。

8.216.45.0（东京服务器）使用模拟登录读取公开行情。市值前 30 与指定清单重合 12 个，补入 21 家公司和 12 只 ETF。当次共 63 个不重复的合约，全部有报价和中文简介。清单 45 个合约逐一验证 3m 历史。STXXUSDT、SQQQUSDT 验证六个主图周期及 1w 历史、实时 1m 和 24h 批次。STXUSDT、BTCUSDT、IBITUSDT 和当时池外的 BACUSDT 美股 K 线请求均返回 400。

已发布页面在 Chrome 两种主题下用模拟账户与拦截接口复测两个市场。另用上述行情快照回放希捷和 SQQQ 的六个主图周期，确认右侧简介随标的更新，交易区禁用，模拟账号既有 22 个自选保留，搜索 ETF 得到 12 个结果。未改写真实个人自选，未发起交易。

## Web 合约价格卡片与导航简化（2026-12-16）

北京时间 13:05，8.216.45.0（东京服务器）将后端从 `integrated-quick-38b6c73` 切换至 `integrated-quick-48b551c`，Web 从 `trade-web-20261216-equity30-38b6c73` 切换至 `trade-web-20261216-quote-48b551c`。切换前无待执行、运行中或结果未知的交易命令。八个容器健康，MySQL 和 Redis 保持不变。Nginx 检查及重载通过，仍有原有的 HTTP/2 指令弃用提示。域名和 IP 两个入口通过 8 份资源哈希、gzip、图标缓存、计划页和健康检查。

8.216.45.0（东京服务器）进程内模拟登录读取公开行情。100 个数字合约和 30 个美股合约均有有效的 24 小时高低价、最新价、涨跌幅与成交额。BTCUSDT、ETHUSDT、TSLAUSDT、NVDAUSDT 的实时行情批次通过相同字段检查。Chrome 使用模拟账户和拦截接口复测已发布页面的两种主题，确认「引擎」已移除、旧偏好回到「数字」、右侧区间标记与成交额更新、切换币种后无上一币种残值、合约分析助手可打开关闭。复测原数字交易表单和美股禁用交易区，未发起真实交易。

## Web 美股市值前 30 与导航切换（2026-12-16）

北京时间 12:49，8.216.45.0（东京服务器）完成美股自选池和导航更新。后端从 `integrated-quick-0b51e2e` 经 `integrated-quick-45cb3c8` 切换至 `integrated-quick-38b6c73`。Web 从 `trade-web-20261216-equity-perps-0b51e2e` 直接切换至 `trade-web-20261216-equity30-38b6c73`。最终切换前无待执行、运行中或结果未知的交易命令。八个容器健康，MySQL、Redis 容器未替换。域名和 IP 两个入口的 8 份资源哈希、gzip、图标缓存、计划页和健康检查均通过。Nginx 配置检查通过，仍有原有的 HTTP/2 指令弃用提示。

8.216.45.0（东京服务器）的美股排名、报价和行情初始快照各有 30 项，30 项均有币安永续报价。已删除 1 条池外历史 K 线缓存，复查报价、历史缓存和实时订阅均无池外记录。币安全量候选代码仅用于重算排名。进程内模拟登录测试确认当时排名第 31 的 ORCLUSDT、ETF 和数字合约的美股 K 线请求均返回 400，匿名行情和 K 线请求均返回 401。TSLAUSDT 的六个主图周期和 1w 均无缺口，15m 历史分页连续。TSLAUSDT 和 NVDAUSDT 的实时 1m 和 24h 行情分发验证通过。

已发布页面使用 Chrome 模拟登录及拦截业务接口，在深浅两种主题、四种窗口宽度下逐帧检查「数字」切换「美股」，导航位置和尺寸最大变化均为 0 像素。原数字合约回归通过。用本次 30 个报价和 TSLAUSDT 的公开 K 线快照回放，验证默认自选 20 个、六周期图表及指标，四条规则合计显示 87 条信号。美股交易区保持禁用，未操作真实交易账户。

## Web 美股永续行情（2026-12-16）

北京时间 12:14，8.216.45.0（东京服务器）将后端从 `integrated-quick-72dcbe9` 切换至 `integrated-quick-0b51e2e`，Web 从 `trade-web-20261215-flip-touch-72dcbe9` 切换至 `trade-web-20261216-equity-perps-0b51e2e`。应用和基础服务健康，MySQL 与 Redis 容器未替换。域名和 IP 两个入口均通过 8 个文件哈希、gzip、图标缓存、计划页及健康检查。Nginx 配置测试通过，保留现有 HTTP/2 指令弃用告警。

8.216.45.0（东京服务器）的行情服务实测返回 212 个有报价的美股 USDT 永续，与原合约目录无交集。通过进程内模拟登录请求核对真实公开行情。TSLAUSDT 的 3m、5m、15m、1h、4h 各 1020 根，日线 323 根，周线 47 根，均无缺口且覆盖当前时间桶，15m 历史分页首尾连续。另查 NVDAUSDT 和 AAPLUSDT 的 3m。通过行情分发层切换 TSLAUSDT 和 NVDAUSDT，两个合约均收到实时 1m 及全市场 24h 批次。两项行情 HTTP 接口匿名请求均返回 401。

Chrome 使用模拟登录与拦截接口复测已发布页面的深浅主题和原行情回归。另用上述 212 个报价和 TSLAUSDT 真实行情快照回放六周期图表，四条规则共检出 90 条记录。没有操作真实交易账户，未接入正股或更改原生客户端。

## ST6 翻转首触 EMA55（2026-12-15）

北京时间 22:39，8.216.45.0（东京服务器）将后端从 `integrated-quick-00cbbd0` 切换至 `integrated-quick-72dcbe9`，Web 从 `trade-web-20261215-split-column-f423407` 切换至 `trade-web-20261215-flip-touch-72dcbe9`。切换前无待执行、运行中或结果未知的交易命令。八个容器健康，数据库、迁移和调度检查通过，MySQL 和 Redis 容器保持不变。Nginx 检查和重载通过，仍有原有的 HTTP/2 指令弃用提示。域名与 IP 入口的八份 Web 资源摘要、gzip 和健康检查通过。

已发布页面使用 Chrome 模拟行情复测深浅主题。只读查询 BTCUSDT 和 ETHUSDT 的 3m、5m 单币验证接口，共 100 条记录与本地回放逐条一致。其他周期未混入新规则，15m 查询该规则时列表、验证和归档均拒绝。两个周期各有 18 个实时监控合约推进至首根收盘。北京时间 22:42，全市场首次归档完成 200 个合约周期任务，其中 68 个有可用历史，处理 161,268 根 K 线，命中 1,349 条，无延迟重试。其余任务没有可用历史，不能推断为规则零命中。Web 解析最近列表 3m 的 295 条和 5m 的 177 条，以及归档各 100 条，按合约与周期核对翻转去重、方向和三角位置。未发起真实交易或测试推送。

## Web 指标分段高亮（2026-12-15）

北京时间 22:27，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261215-compact-column-dc15922` 切换至 `trade-web-20261215-split-column-f423407`。后端保持 `integrated-quick-00cbbd0`。域名与 IP 入口的静态资源摘要、gzip 和健康检查通过。已发布页面使用 Chrome 和模拟行情复测六个周期，深浅主题下的上下两段均对齐当前列，MACD 标题和参数整行留空。

## Web 当前周期底色微调（2026-12-15）

北京时间 22:24，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261215-manual-tp-00cbbd0` 切换到 `trade-web-20261215-compact-column-dc15922`，后端保持 `integrated-quick-00cbbd0`。域名与 IP 的八份静态资源摘要、gzip 和健康检查均通过。Chrome 使用模拟行情在深浅主题复测六个周期的底色尺寸、对齐及窄窗口显示。

## 持仓手动止盈与指标列高亮（2026-12-15）

北京时间 22:18 至 22:19，8.216.45.0（东京服务器）将后端从 `integrated-quick-a62387e` 切换到 `integrated-quick-00cbbd0`，Web 从 `trade-web-20261215-daily-touch-a62387e` 切换到 `trade-web-20261215-manual-tp-00cbbd0`。前后端同源提交 `00cbbd0`。切换前无等待、运行中或结果未知的交易命令。八个容器健康，数据库、迁移和调度检查通过，未替换 MySQL 或 Redis。Nginx 检查和重载通过，保留既有 HTTP/2 指令弃用提示。

8.216.45.0（东京服务器）的域名及 IP 入口均通过健康检查、八份静态资源摘要和 gzip 校验。对已发布页面使用深浅主题 Chrome 与模拟业务接口，验证当前周期整列高亮、日线窄窗口、手动止盈确认、拒单、原止损显示和策略停用、撤单待核对状态。交易逻辑使用本地隔离测试验证，未向交易所提交真实订单或撤单。详见[开发验证](development.md#持仓手动止盈与主图周期高亮2026-12-15)。

## 日线双触与 iOS 会话恢复（2026-12-15）

北京时间 21:59，8.216.45.0（东京服务器）从 `integrated-quick-0be948b` 切换至 `integrated-quick-a62387e`，Web 从 `trade-web-20261215-purple-ema-17064c0` 切换至 `trade-web-20261215-daily-touch-a62387e`。两者同源于 `a62387e`。八个容器健康，未替换 MySQL 或 Redis，无新增迁移。Nginx 检查和重载通过，仍有原有 HTTP/2 指令弃用提示。域名和 IP 的健康检查、静态资源摘要及 gzip 校验通过。

在 8.216.45.0（东京服务器）的已发布页面用 Chrome 和模拟行情复测浅色做多、深色做空、三信号叠放、悬浮说明、显隐和周期切换。只读查询线上 BTCUSDT 和 ETHUSDT 单币验证，近 365 天各 3 条，触发时间、方向与独立重放相同。非日线列表未混入日线双触，显式指定该信号和 4h 周期的列表、历史和归档请求均被拒绝。

北京时间 22:02，8.216.45.0（东京服务器）完成 100 个合约的日线历史回算。近 7 天归档 4 条，均为做空，与各自单币验证逐条对齐。近 3 天列表中有 2 条日线双触。回算未向用户补发历史通知。

同批上线的 [iOS 访问凭证](ios-authentication.md#ios-访问凭证与自动续期2026-12-15)在密码登录或注册后有效 2 小时，旧会话需要重新登录一次。客户端自动重连修复需要安装新构建。iOS 签名、分发和实机验收独立于 Web 与后端发布。

## 紫色三角三线排列验收（2026-12-15）

北京时间 18:37，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261215-static-gzip-0823a71` 切换为 `trade-web-20261215-purple-ema-17064c0`。后端保留 `integrated-quick-0be948b`，Nginx 配置和信号版本均未变更。八个容器健康，域名与 IP 两个入口的健康检查和八份静态文件的 SHA-256 校验通过。

8.216.45.0（东京服务器）的页面通过 Chrome 深浅主题回归。使用模拟行情验证多头排列与空头排列提示，蓝色三角仍独立显示，未触发真实交易或通知。另见[历史数据比对](development.md#紫色三角的三线排列2026-12-15)。

## Web 静态资源压缩验收（2026-12-15）

北京时间 08:43，8.216.45.0（东京服务器）从 `trade-web-20261215-entry-markers-b7c9f7b` 切换到 `trade-web-20261215-static-gzip-0823a71`。08:44 应用 `ad1df6f` 的图标缓存配置。Nginx 配置检查和重载通过，保留原有 HTTP/2 指令弃用提示。后端仍为 `integrated-quick-0be948b`，八个容器健康，未修改 5 Mbps 带宽套餐。回退时一并恢复上一版 Web 软链接及 `0823a71` 上一提交的 `deploy/integrated/nginx-location.conf`，检查后重载 Nginx。

8.216.45.0（东京服务器）域名和 IP 的 HTTPS 健康检查、八份静态文件的 SHA-256、gzip 和 identity 响应校验通过。行情入口 HTML、JS、CSS 和图标各取一次，响应体从 2,037,058 字节减至 339,188 字节，减少 83.35%，不含响应头和数据接口。交易计划页 HTML、JS 和 CSS 合计从 70,413 字节降至 18,349 字节。详见[验证方法](development.md#web-静态资源压缩2026-12-15)。

在 8.216.45.0（东京服务器）发布的页面上用 Chrome 验证，初次加载时图标只下载一次，同一浏览器再次打开时 JS、CSS 和图标的网络传输量均为零。入口 HTML 仍重新验证。主图深浅主题和持仓标记回归使用模拟数据，未发起真实交易。

## 5 Mbps 公网带宽评估（2026-12-15）

8.216.45.0（东京服务器）按用户提供的 5 Mbps 公网出带宽评估。北京时间 12 月 14 日 08:30 至 15 日 08:30，主网卡 eth0 的 144 段约 10 分钟采样中，出站平均 0.30 Mbps，P95 为 0.82 Mbps，最高 9.74 Mbps。03:08 至 03:47 有云备份运行，日志指向东京 OSS 内网端点。去掉 03:00 至 04:00 的 6 段后，其余 138 段出站平均 0.18 Mbps，P95 为 0.50 Mbps，最高 1.60 Mbps。以上含内网，无法直接换算成公网使用率。口径见[阿里云 ECS 公网与内网带宽](https://help.aliyun.com/zh/ecs/user-guide/network-bandwidth)和[OSS 内网端点](https://help.aliyun.com/zh/oss/user-guide/access-oss-via-bucket-domain-name)。

8.216.45.0（东京服务器）08:37:28 至 08:38:58 逐秒采样，出站平均 0.11 Mbps、最高 0.73 Mbps，网卡错误和丢包计数未增长。5 次 Binance 合约公开 ping 用时 21–39 毫秒。过去一天的 502 集中在 4 次后端发布窗口。只读验证未进行并发压测、真实交易或套餐变更，未获取云监控的公网秒级峰值。

8.216.45.0（东京服务器）Web 版本 `b7c9f7b` 的主脚本和样式实测共 1.12 MB，均未压缩，本地 gzip 级别 5 试算合计约 0.31 MB。站点图标另有 0.92 MB。当前负载下优先优化静态文件，扩容判断应结合高峰期公网出带宽与用户端延迟。

## Web 当前持仓入场标记验收（2026-12-15）

北京时间 07:38，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261215-signal-row-35c8f22` 切换到 `trade-web-20261215-entry-markers-b7c9f7b`。后端和部署配置无变更，保留 `integrated-quick-0be948b`。八个容器健康。Nginx 检查和重载通过，仍有既有的 HTTP/2 指令弃用提示。域名和 IP 两个 HTTPS 入口的健康检查均返回 200，6 个 Web 文件的 SHA-256 分别与构建清单一致。

本地构建与 8.216.45.0（东京服务器）发布的页面均通过 Chrome 深浅主题[入场标记与主图回归](development.md#web-当前持仓入场标记2026-12-15)。两套主题的入场截图分别与本地逐字节一致。使用模拟账号、行情和持仓，未进行真实交易。

## Web 信号列表整行高亮验收（2026-12-15）

北京时间 06:19，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261215-signal-groups-0289e2c` 切换到 `trade-web-20261215-signal-row-35c8f22`。Web 改动在 `73d1699`。同一版本包含独立提交的 iOS 会话修正，本次仅部署 Web。后端与部署配置无差异，保留 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查与重载通过，保留既有 HTTP/2 指令弃用提示。域名和 IP 两个 HTTPS 入口的健康检查均返回 200，六个静态文件的 SHA-256 均与本地构建一致。

在 8.216.45.0（东京服务器）发布的页面用模拟账号、行情和交易接口完成 Chrome 深浅主题[列表回归](development.md#web-信号列表整行高亮2026-12-15)。实时配置和行情规则的四张截图与本地构建一致。另用两个模拟账号核对切换与刷新后各标签页分别显示自己的持仓列表。没有操作真实账号或修改持仓逻辑。

## Web 币种分组管理验收（2026-12-15）

北京时间 06:09，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261215-zone-clarity-3288796` 切换至 `trade-web-20261215-signal-groups-0289e2c`。弹窗改动在 `4388a5d`，同批提交的 iOS 启动修复单独记录，未发布 iOS 客户端。后端和部署配置无差异，保留 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查和重载通过，仍有既有 HTTP/2 指令弃用提示。域名与 IP 两个 HTTPS 入口的健康检查均返回 200，六个 Web 静态文件的 SHA-256 均与本地构建一致。

使用模拟账号和行情对 8.216.45.0（东京服务器）发布的页面执行[分组管理回归](development.md#web-币种分组管理2026-12-15)，Chrome 浅色和 WebKit 深色各四种窗口尺寸通过。搜索 BTC 在旧版 1280×800 窗口会让按钮上移 60 像素。新版筛选、滚动、切换分组、增删币种和显示错误提示时「确定」均保持原位。Chrome 另用 20 个分组、默认分组 200 个币种检查五种窗口尺寸，含 320×568。未修改真实账号数据。

## Web 支撑压力窄色带验收（2026-12-15）

北京时间 05:51，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261215-drawing-priority-bba4d2c` 切换至 `trade-web-20261215-zone-clarity-3288796`。后端和部署配置未变，保留 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查和重载通过，仍有既有 HTTP/2 弃用提示。域名和 IP 两个 HTTPS 入口的健康检查均返回 200，六个静态文件的 SHA-256 与本地构建一致。

8.216.45.0（东京服务器）发布的页面通过深浅主题 Chrome 回归。用模拟账号和行情检查六档主图及上一级的虚实线、色带高度、中心对齐、价格与确认次数、完整判定区间说明、历史回看和手动画线。BTCUSDT 历史样本在 15m 和 1h 两档的四张深浅主题截图与本地构建逐一一致。未改变识别规则，未操作真实账户。

## Web 主图划线优先级验收（2026-12-15）

北京时间 05:34，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-price-zone-levels-96cbc36` 切换至 `trade-web-20261215-drawing-priority-bba4d2c`。后端与部署配置无差异，仍使用 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查和重载通过，保留既有 HTTP/2 指令弃用提示。域名和 IP 两个 HTTPS 入口健康检查均返回 200，六项静态资源逐一核对 SHA-256，与本地构建一致。

8.216.45.0（东京服务器）发布的 Web 页面在 Chrome 深浅主题下均通过[划线交互验证](development.md#web-主图划线优先级2026-12-15)。五种工具在旧图形上落点时优先绘制，画完只选中新图形，按 Esc 后恢复拖动。验证使用模拟账号、行情和交易接口，未操作真实账户。

## Web 两个周期的多档支撑压力验收（2026-12-14）

北京时间 20:50，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-price-zones-971c930` 切换至 `trade-web-20261214-price-zone-levels-96cbc36`。后端及部署配置无差异，沿用 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查和重载通过，保留原有 HTTP/2 弃用提示。域名和 IP 两个 HTTPS 入口健康检查均返回 200，六个静态文件的 SHA-256 与本地构建一致。

8.216.45.0（东京服务器）发布的页面通过 Chrome 深浅主题回归。模拟行情验证从 3m 到 1d 的六档主图分别叠加上一级，包括日线上叠加周线。检查每周期支撑和压力各三处、深浅填充、宽屏十二个带确认次数的标签、窄窗口、说明弹窗和历史回看。以 BTCUSDT 历史样本另验证 15m 叠加 1h、1h 叠加 4h 的价格与确认次数。使用模拟账号、行情和交易接口，未操作真实账户或发送通知。

## Web 主图支撑和压力区间验收（2026-12-14）

北京时间 20:39，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-signal-rule-info-6b25f40` 切换至 `trade-web-20261214-price-zones-971c930`。后端与部署配置无差异，保留 `integrated-quick-0be948b`。八个容器均健康，Nginx 配置检查和重载通过，仍有原有的 HTTP/2 弃用提示。域名和 IP 两个 HTTPS 入口健康检查返回 200，六个静态文件的 SHA-256 均与本地构建一致。

8.216.45.0（东京服务器）发布的静态页面通过 Chrome 深浅主题回归。模拟账号、行情、WebSocket 和交易接口，核对确认后的色带起点、左右拖动回看、恢复自动视图、规则说明、标签避让、显隐、切周期、窄窗口和原有信号操作。另在相同页面注入历史 BTCUSDT 15m 和 1h 样本，核实区间、标签与价格轴对应。未使用真实账户下单或发送通知。

## Web 主图单条信号规则说明验收（2026-12-14）

北京时间 20:15，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-signal-legend-e00ea1a` 切换至 `trade-web-20261214-signal-rule-info-6b25f40`。后端和部署配置无差异，沿用 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查和重载通过，仍有原有 HTTP/2 弃用提示。域名及 IP 两个 HTTPS 入口健康检查均为 200，六个静态文件的 SHA-256 与本地构建一致。

8.216.45.0（东京服务器）发布的静态资源通过 Chrome 深浅主题复验。以模拟账号和行情核对主图说明按钮的位置、两条信号各自的多空规则、隐藏信号查看说明、窄窗口操作、三种关闭方式及侧栏全部规则。未改变检测条件，未操作真实交易或通知。

## Web 主图信号纵排与悬停操作验收（2026-12-14）

北京时间 20:02，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-optional-plan-a15c054` 切换至 `trade-web-20261214-signal-legend-e00ea1a`。后端和部署配置无差异，沿用 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查和重载通过，保留已有的 HTTP/2 弃用提示。域名和 IP 两个 HTTPS 入口健康检查均为 200，六个静态文件的 SHA-256 与本地构建一致。

8.216.45.0（东京服务器）发布的静态资源通过 Chrome 深浅主题及十种桌面宽度复验。验证左上角两条无框信号纵排、圆角方形图标、悬停单行显隐、移出收起、十字线避让、键盘焦点与空格操作、主图移除及侧栏重新添加。使用模拟账号、行情与交易接口，未操作真实交易或通知。

## Web 交易计划改为选填与主图布局验收（2026-12-14）

北京时间 19:49，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-signal-toggle-965d4e0` 切换至 `trade-web-20261214-optional-plan-a15c054`。后端与部署配置无差异，沿用 `integrated-quick-0be948b`。八个容器健康，Nginx 检查和重载通过，仍有原有 HTTP/2 弃用提示。域名和 IP 两个 HTTPS 入口健康检查均返回 200，六个静态文件的 SHA-256 与构建产物一致。

8.216.45.0（东京服务器）发布的静态资源已通过 Chrome 深浅主题复验。使用模拟账号、行情、交易命令和轮询响应，检查无计划的市价开仓和限价挂单、有计划的市价开仓、止损、开仓信息校验和最终确认。十种桌面宽度下复验左上角信号、右上角指标、右下角交易计划向上展开及副图关闭后的布局，另测矮窗口表单滚动。未操作真实交易或通知。

## Web 信号方形按钮与浮字验收（2026-12-14）

北京时间 19:07，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-signal-bar-7a40783` 切换至 `trade-web-20261214-signal-toggle-965d4e0`。后端与部署配置无差异，沿用 `integrated-quick-0be948b`。八个容器健康，Nginx 检查和重载成功，保留原有 HTTP/2 弃用提示。域名与 IP 两个 HTTPS 入口健康检查均为 200，六个静态文件的 SHA-256 与构建产物一致。

8.216.45.0（东京服务器）发布的静态资源通过 Chrome 深浅主题验证。模拟账号、接口及行情下，复验行情和实时配置的方形 K 线按钮、填充与空心、独立筛选、键盘操作、眼睛显隐、主图叉号、连续点击和浮字自动消失。确认 Web 不再显示或请求外部信号。外部接收接口及历史数据未变，未操作真实账户、交易或通知。

## Web 主图左下角信号条与规则按钮验收（2026-12-14）

北京时间 19:03，8.216.45.0（东京服务器）由 `trade-web-20261214-signal-titles-86da8d9` 切换至 `trade-web-20261214-signal-bar-7a40783`。后端与部署配置无差异，沿用 `integrated-quick-0be948b`。Nginx 配置检查及重载成功，保留已有 HTTP/2 弃用提示。八个容器健康。域名和 IP 两个 HTTPS 入口均通过健康检查，六个静态文件的 SHA-256 均与本地构建一致。

8.216.45.0（东京服务器）发布的正式静态资源在 Chrome 深浅主题和八种桌面宽度下通过验证。模拟账号和行情复验了信号条位于蜡烛主图左下角、关闭副图时避开图表标识、全部移除后无恢复按钮、选中规则下方通栏按钮的双色状态、逐条添加与移除、实时配置和列表操作、悬停及跨周期隔离。未操作真实账户、交易或通知。

## Web 报价右侧信号标题与指标布局验收（2026-12-14）

北京时间 18:49，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-signal-hover-ec3ebde` 切换至 `trade-web-20261214-signal-titles-86da8d9`。后端及部署配置无差异，沿用 `integrated-quick-0be948b`。八个容器健康，Nginx 配置检查与重载通过，保留已有 HTTP/2 弃用提示。域名、IP 双入口健康检查均为 200，六个文件的 SHA-256 与构建产物一致。

8.216.45.0（东京服务器）的正式 Web 资源通过 Chrome 深浅主题验证。模拟账号和行情下，在 1024 至 1920 像素八种宽度检查两条信号标题并排在报价右侧，报价下方的单面板上方为 StochRSI、下方为 MACD。两份指标组件与样式文件均与 `6d2bab2` 一致。复验收起展开、信号显隐与移除、悬停卡片、列表定位及跨周期隔离。未操作真实账户、交易或通知。

## Web 主图周期隔离、悬停卡片与列表联动验收（2026-12-14）

北京时间 18:43，8.216.45.0（东京服务器）由 `trade-web-20261214-chart-signals-e0cdf42` 切换至 `trade-web-20261214-signal-hover-ec3ebde`。本次前端源码为 `ec3ebde`，与在用 `integrated-quick-0be948b` 的后端及部署配置无差异。八个容器健康，Nginx 检查、重载成功，保留已有 HTTP/2 指令弃用提示。域名和 IP 两个 HTTPS 入口健康检查均为 200，六个 Web 文件的 SHA-256 均与本地构建一致。

8.216.45.0（东京服务器）的公开列表在发布前抽样时有 15m 424 条、1h 132 条、4h 6 条、1d 0 条，前端逐条校验通过。发布后使用 Chrome 加载正式静态资源，模拟账号、接口、行情和 WebSocket，复验深浅主题、1024 至 1920 像素宽的双表、最近列表、星标、单条与整类显隐、主图切换周期隔离、单币验证和历史归档。以 BTCUSDT 1h 历史样本复验上影线和下影线触及 EMA144 的卡片及列表去重。未操作真实交易、账号设置或通知。

## Web 行情主图信号验收（2026-12-14）

北京时间 18:24，8.216.45.0（东京服务器）将 Web 从 `trade-web-20261214-ema-touch-0be948b` 切换至 `trade-web-20261214-chart-signals-e0cdf42`。与 `integrated-quick-0be948b` 比较，后端和部署配置无差异，沿用该版本。八个容器健康，Nginx 配置检查和重载成功，已有 HTTP/2 指令弃用提示保留。域名与 IP 两个 HTTPS 入口的健康检查及六个 Web 文件 SHA-256 校验均通过。

8.216.45.0（东京服务器）发布的静态资源通过 Chrome 深浅主题验证。模拟账号、业务接口、行情和 WebSocket 下检查了[主图信号](market-data.md#web-主图信号2026-12-14)的默认绘制、同根错开、名称位置、逐项显隐、移除、恢复、切币切周期清空、指标框收起与展开。另验证列表点击定位、单币验证和全市场历史。未发起真实交易、配置写入或通知。

## Web EMA55/144 触线第二版验收（2026-12-14）

北京时间 18:02，8.216.45.0（东京服务器）从 `0be948b` 发布 `integrated-quick-0be948b` 和 `trade-web-20261214-ema-touch-0be948b`。前版为 `integrated-quick-40ee329` 和 `trade-web-20261214-account-card-5685abf`。八个容器健康，域名及 IP 两个 HTTPS 入口的健康检查和六项资源哈希校验均通过。Nginx 配置检查和重载成功，仍有 HTTP/2 旧指令弃用提示。

8.216.45.0（东京服务器）已完成 400 / 400 个合约周期组合的 7 天回算，其中 120 个有行情。[第二版紫色信号](signals-and-notifications.md#ema55144-触线2026-12-14)共 1,337 条，做多 602 条、做空 735 条。仅触及 EMA55 的有 779 条，仅触及 EMA144 的有 168 条，同时触及两线的有 390 条。1,247 条属于交叉延续，637 条仅影线触线。旧版验收的 72 条均保留。逐条检查方向、时间、价格范围、均线、%K、DIF 和 DEA、版本、去重与前端标记，均通过。

8.216.45.0（东京服务器）的 BTCUSDT 1h 单币验证从 11 条增至 320 条。以模拟登录和只读历史行情在 Chrome 回放北京时间 5 月 8 日 17:00 做空、10 月 12 日 18:00 做多两例，均在交叉之后仅以影线触及 EMA144，紫色三角和列表方向正确。没有真实交易或测试通知。

## Web 主图指标面板验收（2026-12-14）

8.216.45.0（东京服务器）在整合版本 `0be948b` 中发布指标面板改动 `6da2886`。后端为 `integrated-quick-0be948b`，Web 为 `trade-web-20261214-ema-touch-0be948b`。域名和 IP 两个 HTTPS 入口健康检查通过，六份资源的 SHA-256 均与本地重新构建一致。Chrome 在正式页面上以模拟账号、行情和 WebSocket 验证悬停、两处说明、收起、切换交易对和键盘展开。

## Web 账户页底部管理已登录账号（2026-12-14）

北京时间 17:47，8.216.45.0（东京服务器）上线 `trade-web-20261214-account-card-5685abf`，前版为 `trade-web-20261214-api-card-40ee329`。后端源码无变化，沿用 `integrated-quick-40ee329`。域名和 IP 两个 HTTPS 入口健康检查通过，六份静态资源与本地构建 SHA-256 一致。Chrome 加载线上页面并拦截业务接口，验证卡片位于「止损金额」下方，新增登录、注册、切换、单独移除、余额异常和两处入口同步通过。未变更真实登录和 API 绑定。

## Web EMA55 触线共振验收（2026-12-14）

8.216.45.0（东京服务器）从 `40ee329` 启用[紫色三角信号](signals-and-notifications.md#ema55-触线共振2026-12-14)。北京时间 17:47，7 天归档已完成 400 / 400 个合约周期组合，其中 120 个有行情。新规则共 72 条，做多 31 条、做空 41 条，其中 32 条只有影线触及 EMA55。最近 3 天两种规则共 109 条，新规则 25 条。BTCUSDT 1h 单币验证共 11 条，其中 4 条只有影线触线。

8.216.45.0（东京服务器）的只读查询结果通过了时间、去重、方向、触线、均线、%K、当根交叉、三角颜色和定位验证。另取 CCUSDT 与 1000SHIBUSDT 各 1,200 根 1h 行情，用网页指标复算并在 Chrome 模拟账号下回放，确认下影线做多和上影线做空均能标出。后续账户页版本 `5685abf` 沿用同一套信号代码，已复测蓝紫标记、信号筛选、单币验证、归档和配置。未提交交易或测试通知。

## Web 账户页 API 绑定与同期信号更新（2026-12-14）

北京时间 17:41，8.216.45.0（东京服务器）已从同一提交 `40ee329` 发布 `integrated-quick-40ee329` 和 `trade-web-20261214-api-card-40ee329`，包含 API 绑定卡片 `fe5928c` 与并行开发的 EMA55 触线共振。前版为 `integrated-quick-860b616` 和 `trade-web-20261214-accounts-860b616`。发布前待处理、执行中及结果未知命令均为 0。Django 检查与迁移检查通过，保留原 MySQL、Redis，八个容器均健康。Nginx 配置检查和重载成功，仍有旧版 HTTP/2 指令的弃用警告。

8.216.45.0（东京服务器）的域名与 IP 两个 HTTPS 入口均通过健康检查，六份静态文件的 SHA-256 逐一匹配本地构建。Chrome 加载域名入口的发布资源，以模拟业务接口验证[绑定卡片](development.md#web-账户页-api-绑定2026-12-14)，没有修改真实绑定或币安白名单。双标签页回归首轮加载超出 8 秒，指定解析直连并将时限调到 30 秒后，多账号切换、移除、延迟回执与 ETH、ZEC 冲突测试通过。

## Web 多账号登录与交易对保持（2026-12-14）

8.216.45.0（东京服务器）于北京时间 17:21 从 `860b616` 发布 `integrated-quick-860b616` 和 `trade-web-20261214-accounts-860b616`。前版为 `integrated-quick-d8f935c` 和 `trade-web-20261214-ema-cross-d8f935c`。发布前待处理、执行中及结果未知命令均为 0。Django 检查和迁移检查通过，保留原 MySQL 与 Redis，八个容器健康。Nginx 检查和重载通过，沿用现有 HTTP/2 配置的弃用提示。

8.216.45.0（东京服务器）的域名、IP 两个 HTTPS 入口健康检查均返回 200，六个 Web 文件的 SHA-256 分别与本地构建一致。两个入口均确认新登录路径拒绝 GET，未携带登录凭证时续期与个人设置返回 401 且禁止缓存。Chrome 加载已发布资源，以模拟业务接口复测 ETH、ZEC 设置冲突、延迟回执、双标签页切换与单独退出。真实登录接口的多账号验证仅在本地隔离环境完成，见[回归范围](development.md#web-账号切换和交易对保持2026-12-14)。没有使用实盘凭证或提交交易、资金请求。

回退时先恢复旧 Web，新后端仍保留旧认证协议。旧 Web 无法识别已分开的刷新 Cookie，已迁移用户可能需要重新登录。

## Web EMA 双线穿越与移除数据回看（2026-12-14）

8.216.45.0（东京服务器）已从提交 `d8f935c` 发布 `integrated-quick-d8f935c` 和 `trade-web-20261214-ema-cross-d8f935c`。此前版本为 `integrated-quick-00a73b8` 和 `trade-web-20261214-maker-capital-6b8732f`。Django 检查及迁移检查通过，无数据库结构变更。切换期间旧截图路径曾短暂返回 502，切换后八个容器健康，两个 HTTPS 入口健康检查均返回 200，六项 Web 文件哈希均一致。旧截图接口返回 404，按旧规则查询归档返回 400。

8.216.45.0（东京服务器）上的 Web 静态资源通过 Chrome 验证。模拟账号和行情下，已确认回看入口移除，信号说明、周期筛选、图表定位、单币验证和历史列表可用。另用只读公开接口核对 BTC 1 小时历史结果，37 条中有 10 条在比较 EMA21 与 EMA55 时会被漏掉。此次按 EMA21 与 EMA144 判断。未提交交易命令或测试通知。

8.216.45.0（东京服务器）的 7 天归档任务完成 400 / 400 个合约周期组合，其中 120 个有行情数据。验收时归档共 217 条，做多 112 条、做空 105 条。合并最近 3 天返回 85 条。全量核对各组结果的类型、版本、去重、开收盘时间、方向、收盘价、双线穿越和 Web 三角标位置，均通过。无行情的组合不产生信号。

## Web 持仓 Maker 平仓（2026-12-14）

8.216.45.0（东京服务器）已发布 `trade-web-20261214-maker-capital-6b8732f`，按钮首字母改为大写，显示「Maker 平仓」。后端未变。两个 HTTPS 入口健康检查和静态文件哈希校验通过，Chrome 模拟持仓复核文案和位置通过，未提交交易命令。

8.216.45.0（东京服务器）随后发布 Web 文案更新 `trade-web-20261214-maker-label-3922a4c`，按钮改为「maker 平仓」。后端保持 `integrated-quick-00a73b8`。两个 HTTPS 入口健康检查均为 200，六项文件哈希均与本地构建一致。Chrome 加载发布后的页面，使用模拟持仓和交易命令复测通过。

8.216.45.0（东京服务器）已从同一提交 `00a73b8` 发布 `integrated-quick-00a73b8` 和 `trade-web-20261214-maker-close-00a73b8`。原版本为 `integrated-quick-f561c3f` 和 `trade-web-20261214-note-55b01d4`。在发布锁内确认无待处理、执行中和未知命令，备份 `order` 与 `django_migrations` 两表到受限目录 `/opt/trade-tools-integrated/backups/maker-close-00a73b8/`，gzip 和 SHA-256 校验通过。迁移计划仅含 `positions.0031_order_maker_close_request`，已先应用并核对，无历史订单回填。

保留 MySQL 与 Redis，六个应用容器更新后共八个容器健康。Nginx 配置检查与重载通过。域名与 IP 的 HTTPS 健康检查均为 200，各六项 Web 文件 SHA-256 与本地构建一致。两个入口匿名读取两种平仓及持久化命令接口均返回 401。Chrome 使用已发布页面和模拟行情、持仓、交易命令复测[持仓操作](development.md#web-持仓-maker-平仓2026-12-14)，未提交真实订单或撤单。回退应用前应先核对仍在途的 Maker 平仓单，旧后端不识别该字段，不能直接接管这类挂单。

## Web 个人文字与五周期 MACD（2026-12-14）

8.216.45.0（东京服务器）已发布后端 `integrated-quick-f561c3f` 和 Web `trade-web-20261214-note-55b01d4`，前一 Web 版本为 `trade-web-20261214-quote-c6bad5f`。两个提交之间后端和部署配置一致。复用个人设置 JSON，无新增迁移，保留 MySQL 和 Redis，八个容器均健康。Nginx 配置检查和重载通过。

域名和 IP 两个 HTTPS 入口健康检查均为 200，各六个 Web 文件的 SHA-256 与本地构建一致。两个入口匿名读取个人设置均返回 401，带有 `private` 和 `no-store`。Chrome 加载发布后的页面，使用模拟账号、个人设置接口和行情复测[五周期 MACD](development.md#web-主图多周期-macd2026-12-14)与[个人文字](development.md#web-主图个人文字2026-12-14)。未写入真实用户的设置，未操作交易或资金。

## Web 主图报价与显示精度（2026-12-14）

8.216.45.0（东京服务器）已发布 `trade-web-20261214-quote-c6bad5f`，前一版本为 `trade-web-20261214-stoch-9401056`。后端与部署配置无变化，继续使用 `integrated-quick-a1edc2a`。Nginx 检查和重载通过，域名和 IP 两个 HTTPS 入口健康检查均为 200，各六个文件的 SHA-256 与本地构建一致。Chrome 加载发布后的页面并用模拟行情复测[报价和指标精度](development.md#web-主图报价与显示精度2026-12-14)，结果通过。

## Web 主图与回看筛选（2026-12-14）

8.216.45.0（东京服务器）从 `9401056` 发布 `trade-web-20261214-stoch-9401056`，前一版本为 `trade-web-20261214-review-a1edc2a`。已核对后端及部署配置与当前 `integrated-quick-a1edc2a` 无差异，保留现有容器，无迁移。校验包与解包文件哈希后切换 Web 软链，Nginx 检查及重载成功。域名和 IP 的两个 HTTPS 入口健康检查均为 200，各六个 Web 文件与本地构建 SHA-256 一致。

Chrome 加载已发布的页面，使用隔离账号、模拟行情和模拟识别接口复测[主图与回看交互](development.md#web-主图与回看筛选2026-12-14)。另只读检查 BTCUSDT 的 3m、5m、15m、1h、4h 最近各 300 根已存 K 线，均连续且最新一根距检查时刻小于两个周期。本次未新增模型调用或真实交易。

## Web 交割截图数据回看（2026-12-14）

8.216.45.0（东京服务器）已从提交 `a1edc2a` 发布 `integrated-quick-a1edc2a` 和 `trade-web-20261214-review-a1edc2a`。百炼密钥由受限运行配置提供。无数据库迁移，原 MySQL、Redis 容器保留，八个容器健康。域名和 IP 两个 HTTPS 入口的健康检查通过，Web 的六项文件 SHA-256 均与本地生产构建一致。

线上识别接口拒绝匿名请求（401），登录测试经百炼千问 Flash 成功识别样例全部四笔（200，`Cache-Control: no-store`）。核对每笔交易对、方向、开平仓时间和均价。鉴权 15 分钟历史行情覆盖两组合约的全部八个端点。交互验证范围见[开发验证](development.md#web-交割截图数据回看2026-12-14)。

## K 线前 100 范围与榜外清理（2026-12-13）

8.216.45.0（东京服务器）部署后端 `integrated-quick-161ebae`，八个容器健康。依据已发布的 100 个合约名单执行清理并复核，库内榜外 K 线、榜外补线任务以及旧版接口的榜外 Redis 快照均为 0。实时维护集合为榜内 13 个合约。

从公网入口验证榜外 1INCHUSDT 的旧版公开、旧版鉴权强制刷新和当前鉴权 K 线接口均返回 400。BTCUSDT 的当前与旧版接口均返回含 K 线的 200 响应。验证使用只读行情请求。

### 生产容量复核（北京时间 14:52）

8.216.45.0（东京服务器）为 2 vCPU、3.54 GiB 内存。12 月 11 日 19:40 至 12 月 13 日 14:50 共 260 条约 10 分钟的系统采样。CPU 实际计算占用平均 27.7%、P95 31.8%，磁盘 I/O 等待平均 3.2%。最低可用内存 1.32 GiB，采样期间 Swap 使用为 0，迁移后内核日志没有 OOM。根盘使用率 20%，余 63 GiB，设备采样利用率 P95 9.2%。

主网卡入站、出站流量 P95 分别为 0.37、0.23 Mbps，出站 10 分钟区间均值最高 14.9 Mbps，采样未记录网卡错误或丢包。5 次 Binance 合约 API 公共探测全部成功，耗时 22–35 毫秒。近 24 小时的 Nginx API 日志中 61 条 502 集中在两次部署切换，最新切换完成后的本次观察窗口内为 0。

复查时八个容器健康，13 个维护标的均已保存最近收盘的 1 分钟 K 线，图表补线及未收敛交易命令均为 0。现有余量的判断基于现网流量和当前维护范围。

## Web 自选与前 100 候选池（2026-12-13）

8.216.45.0（东京服务器）由同一提交 `cf08b1f` 发布后端 `integrated-quick-cf08b1f` 和 Web `trade-web-20261213-watchlist-cf08b1f`，无需数据库迁移。八个容器健康，Web 公网入口返回的六项文件与本地生产构建 SHA-256 一致。

发布前的市值候选池为 30 个，发布后公网 `/api/market/universe` 和鉴权自选接口均返回 100 个合约。收线订阅和后台维护任务现场一致，覆盖 12 个合约，信号扫描标的 9 个。第 100 名 ARUSDT 可读取 K 线接口，未纳入维护时读取前后均无补线任务。新增和移除自选的写路径使用隔离数据库验证。详见 [开发验证](development.md#web-自选与-k-线采集2026-12-13)。

## 东京生产迁移（2026-12-11）

整合版已于 2026-12-11 19:25（北京时间）切换至 **8.216.45.0（东京服务器）**，此后生产与发布均以该机为目标。本次按用户确认迁移 **47.80.22.243（首尔服务器）** 的现有 Binance 生产环境，沿用账户身份、密钥、策略、交易历史、信号、通知配置和共享行情库。以下旧发布记录按当时地点保留。

| 项目 | 路径或入口 |
| --- | --- |
| 应用、发布版本、静态页面 | `/opt/trade-tools-integrated`、`current`、`web` |
| 受限配置 | `server.env`、`signal.env` 和 `secrets/` |
| 数据卷 | `tradetools-integrated_integrated-mysql`、`tradetools-integrated_integrated-redis` |
| Web 和交易计划 | [行情终端](https://ba.wow211.com/integrated/market/) 与 [交易计划](https://ba.wow211.com/plan/) |
| API 基址 | `https://ba.wow211.com/integrated/`，客户端也可直连 `https://8.216.45.0/integrated/` |
| 默认发布 | `python3 deploy/integrated/quick_deploy.py`，使用已有东京部署 SSH 密钥 |

### 切换与回退

1. 在 8.216.45.0（东京服务器）停用原 Bitget 服务，原目录隔离到只允许 root 访问的 `/opt/tradetools-cutover-20261211/original-bitget`，两个旧 Bitget 数据卷保留。新 Binance 环境使用新建的整合数据卷。
2. 确认预期启用的 Binance API 绑定可经 8.216.45.0（东京服务器）出口认证。用户指定暂时停用的绑定保留记录，确认无活动仓位、委托和保护单后仅改状态。保持 47.80.22.243（首尔服务器）生产入口开放，提前预传数据库文件。预传副本只用于缩短最终同步时间。
3. 短暂关闭 47.80.22.243（首尔服务器）写入入口。先停止 API，再停止账户工作进程、交易调度和其他应用。确认交易命令队列已收敛，正常关闭 MySQL 与 Redis，再同步最后差异并校验。
4. 在 8.216.45.0（东京服务器）恢复数据卷，核对迁移状态、绑定、行情池和调度健康。完成后启用新入口。切换期间由 47.80.22.243（首尔服务器）的 HTTPS 入口临时转发旧 IP 及仍使用旧 DNS 缓存的请求。
5. 8.216.45.0（东京服务器）开始写入后成为唯一生产数据源。若须回迁，从现役环境重新冻结写入、同步数据并核对交易所状态，再启用单一交易执行端。

### 当前状态

8.216.45.0（东京服务器）已停用并隔离旧 Bitget，已接收并核对原生产镜像 `integrated-quick-64ad093` 的镜像 ID，准备了新 MySQL／Redis、Nginx、Web 和交易计划页。两个域名通过指定解析验证 HTTPS 静态资源，Web 及交易计划首页、脚本、样式和图标共七项 SHA-256 与 47.80.22.243（首尔服务器）一致。证书续期定时器已启用，公网 IP 证书模拟续期通过。OSS 保留原入口并加入新 IP 与两个域名，四个来源的浏览器 OPTIONS 校验均通过。

最终切换前确认 47.80.22.243（首尔服务器）的未收敛命令为 0。停写后完成 MySQL 和 Redis 文件级最终同步，再于 8.216.45.0（东京服务器）恢复。原生产镜像 `integrated-quick-64ad093` 的 8 个容器健康，迁移检查通过，核对到 7 个账户、30 个行情标的。绑定 ID 4 经交易所查询确认无持仓、未成交委托和保护单。按用户指示保留凭证及历史，标记暂停使用。两组启用绑定从 8.216.45.0（东京服务器）通过 Binance 配置、持仓和普通委托的只读核对。验收未提交真实订单、资金操作或通知测试。

`ba.wow211.com` 的权威 DNS、公共解析均指向 8.216.45.0（东京服务器）。过渡期间三个入口均通过 HTTPS 健康、行情池、信号、Web 和交易计划检查，并完成带鉴权的 WebSocket ping／pong 与 BTC 15m K 线查询。迁移首次运行发现脚本输入提前退出，拦下目标启动后补充源端停写标记和容器状态校验，按完整流程重新执行。两枚临时传输密钥已撤销，已清除目标机本次重复传输材料。

### 原生产环境退役（19:34，北京时间）

退役前将 47.80.22.243（首尔服务器）的停止状态生产卷复制到隔离实例做只读比对。两端镜像、Web 与交易计划静态资源、生产配置及通知密钥校验一致，配置差异为迁移入口所需。两端均有 7 个账户、3 个 API 绑定、89 条订单、4 条限价委托记录、5 条策略和 3 台推送设备，绑定密文及指纹摘要一致。切换快照包含 341,992 条历史信号与 69,363 条实时信号。迁移后 8.216.45.0（东京服务器）的分钟 K 线继续更新。

47.80.22.243（首尔服务器）已移除整合业务容器、生产数据卷、应用镜像、部署目录、Nginx 入口及兼容证书续期任务，释放 80、443 等业务端口。系统、SSH 和 Docker 继续运行，磁盘可用 25 GiB。仅在 root 专用的 `/var/backups/tradetools-retired-20261211` 保留 4.0 GiB 冷归档，最终快照的压缩完整性与 SHA-256 已校验。OSS 已撤销旧 IP 的跨域许可。

退役后复核 8.216.45.0（东京服务器）的 Web、交易计划、鉴权行情 WSS、入场信号、两组在用 Binance 绑定以及 TradingView 路由。TradingView 验收只检查路由响应。仍使用旧 DNS 缓存时可用东京 IP 直连。固定使用旧 IP 的客户端需改址或升级。新 iOS Release 和鸿蒙默认地址已在源码中切换至 8.216.45.0（东京服务器），iOS 已核对构建设置，尚未归档、上传或实机安装。

### 入场信号一次性清理（19:35，北京时间）

在 8.216.45.0（东京服务器）按触发时间分批清理两个入场规则。以北京时间 2026-12-04 19:35:38 为界，删除历史归档 339,760 条、实时记录 68,610 条。清理后现场复查保留 2,232 条归档、753 条实时信号，两个表的超期入场记录均为 0。规则与自动清理见 [信号与通知](signals-and-notifications.md#入场信号保留期2026-12-11)。

19:41 在 8.216.45.0（东京服务器）发布 `integrated-quick-47006d4`，六个应用容器和原 MySQL、Redis 均通过健康检查。快速发布首次被 Nginx 配置校验拦下，核对唯一差异为路径归属注释，更新注释并通过 `nginx -t` 后完成发布。历史接口已应用 7 天窗口并返回当前版本的有效记录数，单币验证接口仍按 K 线保留期计算。19:42 首次定时清理成功，删除新过期的两条归档，再次复查超期入场记录为 0。无新增数据库迁移。

## Web StochRSI / MACD 副图悬停说明发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线 Web 静态版本 `trade-web-20261210-pane-info-29aaac7`（同源提交 `29aaac7`，纯前端展示增强，复用既有后端 `integrated-quick-64ad093`）：`index.html`、`assets/index-BfVTUJxQ.css`、`assets/index-Cm3xPXKW.js` 三项文件 SHA-256 与本地构建逐字节一致，`https://47.80.22.243/integrated/market/` 与 `https://ba.wow211.com/integrated/market/` 双入口均已返回新资源。

## 信号扫描币种分组、默认分组与移除日本探测机说明发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线同源提交 `64ad093`：
- 后端通过 `quick_deploy.py` 切换至 `integrated-quick-64ad093`（无新增迁移），`/integrated/v1/health` 返回 `database`/`migrations`/`scheduler` 全 `true`，MySQL/Redis 未替换。
- Web 行情端原子切换至 `trade-web-20261210-symbol-groups-64ad093`（`index.html`、`assets/index-CpEBNYU0.css`、`assets/index-B2FFVy3C.js`），`https://47.80.22.243/integrated/market/` 与 `https://ba.wow211.com/integrated/market/` 双入口全部文件 SHA-256 与本地构建一致，均返回新入口资源。

## 止损动态上限、单次 2 倍限制与 7 天冷却规则发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线同源提交 `119ddc3`：
- 已在生产 MySQL 上应用迁移 `accounts.0004_leadtradingsettings_stop_loss_initialized_and_more` 与 `users.0010_user_stop_loss_initialized_and_more`（新增字段含 `db_default=False`／可空），随后通过 `quick_deploy.py` 切换至后端 `integrated-quick-119ddc3`。`/integrated/v1/health` 返回 `database`/`migrations`/`scheduler` 全 `true`，MySQL/Redis 未替换。
- Web 行情端原子切换至 `trade-web-20261210-stop-loss-119ddc3`（`index.html`、`assets/index-DOeFb9Sn.css`、`assets/index-yXXO08K6.js`），`https://47.80.22.243/integrated/market/` 与 `https://ba.wow211.com/integrated/market/` 双入口全部文件 SHA-256 与本地构建一致，均返回新资源。
- 配套 iOS 与鸿蒙端源码已随 `119ddc3` 推送至 GitHub `codex/integrated-ios`（未触发 TestFlight 上传或鸿蒙 HAP 打包）。

## Web 开仓校验评分、StochRSI 20/80 标签与整批同源发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线同源提交 `a1a3e0e`（含基线整批提交 `28b1d2c` 及 MySQL DDL 迁移 `atomic=False` 修复）：
- 后端发布 `integrated-quick-a1a3e0e`，已应用幂等迁移 `experiences.0002_restore_table` 与 `plans.0002_restore_table_and_5m_timeframe`，`/integrated/v1/health` 返回 `database`/`migrations`/`scheduler` 全 `true`，MySQL/Redis 未替换。
- Web 行情端原子切换至 `trade-web-20261210-checklist-score-a1a3e0e`（`index.html`、`assets/index-DOeFb9Sn.css`、`assets/index-Irfu-kP8.js`），`https://47.80.22.243/integrated/market/` 与 `https://ba.wow211.com/integrated/market/` 双入口全部文件 SHA-256 与本地构建逐字节一致。
- 交易计划静态端原子切换至 `trade-plan-20261210-v13-a1a3e0e`（`index.html`、`app.js`、`styles.css`），`https://47.80.22.243/plan/` 三项文件 SHA-256 与本地一致，`nginx -t` 通过。
- 工作区其余 iOS 源码改动随 `28b1d2c`/`a1a3e0e` 同步推送至 GitHub `codex/integrated-ios`（未触发 TestFlight 上传）。

## Web 开仓信息校验弹窗右侧停靠发布（2026-12-09，北京时间）

47.80.22.243（首尔服务器）上线 Web 静态版本 `trade-web-20261209-checklist-right-9745d92`，复用同源提交 `9745d92` 构建产物。六项静态资源在服务器与本地构建包 SHA-256 逐一校验一致，`https://47.80.22.243/integrated/market/` 返回新入口资源（`assets/index-YnN4P5JK.js`、`assets/index-D8HWUm6a.css`）并响应 200。

## Web 行情栏铺满按钮、市值展示与 30 币种日刷发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线同源提交 `245e173`：后端 `integrated-quick-245e173`（`database`/`migrations`/`scheduler` 健康检查均通过）与 Web 静态版本 `trade-web-20261210-cap30-245e173`（六项静态资源 SHA-256 与本地一致，`https://47.80.22.243/integrated/market/` 响应 200）。行情池上限由 20 扩展到 30，CoinGecko 市值刷新周期由 7 天调整为 1 天，并已将线上 `universe` 扩展至 30 个合约且确认 `tradetools-integrated-market-1` 已订阅 30 个 USDT 合约；Web 左侧「自选」「全部」按钮改为两列等宽铺满，并在合约交易量前展示 `市值`。

## Web 行情分类精简为自选与全部发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线 Web 静态版本 `trade-web-20261210-market-tabs-0d4a4bd`（同源提交 `0d4a4bd`）。左侧行情栏分类精简为「自选」与「全部」（默认「全部」），移除「市值前 20」「涨幅榜」「跌幅榜」「顶部」「底部」筛选及对应的日线区间轮询。六项静态资源与本地构建包 SHA-256 逐一校验一致，`https://47.80.22.243/integrated/market/` 响应 200 并返回新入口资源。

## Web 移除排除币种功能发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线 Web 静态版本 `trade-web-20261210-remove-excluded-80a84cd`（同源提交 `80a84cd`）。移除 Web 端账户页「排除币种」入口、弹窗模式、行情与信号过滤逻辑及偏好键；经确认 iOS 端未实现排除币种功能，无需修改。六项静态资源与本地构建包 SHA-256 逐一校验一致，`https://47.80.22.243/integrated/market/` 响应 200 并返回新入口资源。

## Web 交易设置无遮罩上方浮层发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）上线 Web 静态版本 `trade-web-20261210-settings-popover-74dc794`（同源提交 `74dc794`）。交易设置面板改为点击「交易设置」按钮后在按钮上方靠右展示的无遮罩浮层，支持点击外部或按 `Esc` 关闭。六项静态资源与本地构建包 SHA-256 逐一校验一致，`https://47.80.22.243/integrated/market/` 响应 200 并返回新入口资源。

## 交易计划网页增加 5 分钟周期发布（2026-12-10，北京时间）

47.80.22.243（首尔服务器）更新交易计划静态站点 `/opt/trade-tools-integrated/web/trade-plan-20261210-v12`（`/opt/trade-tools-integrated/web/plan` 软链已原子切换，保留 `v11` 可回退）。新建计划的时间周期下拉框、计划列表周期筛选与 `timeframeLabels` 均新增 `5m`（5 分钟），`app.js`、`index.html`、`styles.css` 三项资源 SHA-256 与本地一致，`https://47.80.22.243/plan/` 响应 200 并包含新选项。

## Web 3 分钟开仓指标显示与条件提醒发布（2026-12-08，北京时间）

47.80.22.243（首尔服务器）上线 Web 静态版本 `trade-web-20261208-entry-indicators-52cde5f`，复用同源提交 `52cde5f` 构建产物。六项静态资源在服务器与本地构建包 SHA-256 逐一校验一致，`https://47.80.22.243/integrated/market/` 返回新入口资源并响应 200。

## Bitget 独立信号部署（2026-12-07，北京时间）

经确认，8.216.45.0（日本服务器）删除旧的五个容器、两个旧卷、两个项目网络、旧应用镜像以及整个 `/opt/trade-tools-integrated` 目录（含旧备份和配置）。系统和 SSH 保留。此前记录的旧卷回切步骤已失效。47.80.22.243（首尔服务器）保持原 Binance 交易和信号服务，无本次发布。

8.216.45.0（日本服务器）新目录 `/opt/trade-tools-bitget`，项目名 `tradetools-bitget`，当前版本 `bitget-17ca489b00`。新卷为 `tradetools-bitget-mysql` 和 `tradetools-bitget-redis`。全新密钥由本机生成，仅存于权限 0600 的 `server.env`，无需交易所私钥。配置中显式设置 `SIGNAL_ENV_FILE`、`SIGNAL_MYSQL_VOLUME`、`SIGNAL_REDIS_VOLUME`、`SIGNAL_MODULE_ONLY=true`、`MARKET_PROVIDER=bitget` 和空的 `MARKET_UNIVERSE_SOURCE_URL`、`SIGNAL_MONITOR_SOURCE_URL`。未配置外发通知、交易或配置写入密钥。

在 8.216.45.0（日本服务器）查看状态时使用下方命令。后续升级使用同一项目名和卷，在独立 releases 子目录以仓库根为构建上下文，按版本构建应用镜像，执行迁移后再替换三个应用容器，同步更新 current 和 release.env。旧版 quick_deploy_signal 脚本的路径与卷均不适用。

```sh
cd /opt/trade-tools-bitget/current
docker compose --profile pro -p tradetools-bitget --project-directory "$PWD" \
  --env-file /opt/trade-tools-bitget/server.env --env-file /opt/trade-tools-bitget/release.env -f deploy/integrated/compose.signal.yaml ps
curl -fsS http://127.0.0.1:8000/v1/signal/universe
curl -fsS 'http://127.0.0.1:8000/v1/signal/history?symbol=XAUUSD&interval=1h'
```

8.216.45.0（日本服务器）23:32 验收时 5 个容器健康，51 个标的 × 7 个周期全部取得最新收盘线，357 个维护任务已完成首轮、失败数为零。两种信号均监控 51 个标的。修复历史接口在换线时返回旧快照的问题后，重取并校正 4,794 条记录，复核已有 AVAXUSDT 3m 信号。抽查 BTCUSDT 与 XAUUSDT 各七个周期，开盘时间、开高低收、基础和报价成交量全部与 Bitget 一致。长历史继续按保留窗口回填，未宣称全量历史回算完成。

## 共享行情复查和清理（2026-12-07，北京时间）

47.80.22.243（首尔服务器）23:01 上线修复版 `2d47616`。15m、1h、4h 补线按新保留天数重新建立维护进度，深度回填每 8 秒最多一页，避开每刻钟收线前 10 秒和后 90 秒。23:16 清理完成，公开市值榜、MarketCandle 实存币种和补线任务三个集合逐个匹配，均为 50 个。8 个容器健康，23:00 和 23:15 均有本机新信号；收尾时可用内存约 1,189 MiB，根分区可用约 20 GiB。该数值是瞬时观测。

清理 58 个不再使用且可从 GitHub 重建的快速发布镜像标签和约 34 MiB 重复上传归档，保留最近五个快速发布版本及在用镜像、旧数据卷和受限迁移备份。8.216.45.0（日本服务器）已移除本次导出的重复传输包，未销毁实例或原库。并行会话随后将 Web 更新至 `c57ba0e`，该提交与 `2d47616` 后端源码相同。

## Web 添加自选紧凑布局发布（2026-12-07，北京时间）

47.80.22.243（首尔服务器）上线 Web 静态版本 `trade-web-20261207-compact-watchlist-c57ba0e`。两入口的六项资源与构建一致，线上 Chrome 在宽窄两种尺寸验证搜索框几何、同排说明及收藏交互。当前应用后端 `2d47616` 与交付提交的后端及部署源码一致，静态发布复用已上线后端。

## 共用行情与信号迁移（2026-12-07，北京时间）

47.80.22.243（首尔服务器）22:56 切换至 `6371cc8`，交易与信号共用同一份前 50 合约行情、MySQL 和 Redis。六个应用加两个基础服务健康。Nginx 只转发信号请求到本机 127.0.0.1:8788，禁止注入旧写入密钥。Web 两入口六项资源一致。

切换前单独备份非 K 线数据，确认旧分析表为空后执行 signal_engine 0001–0007。8.216.45.0（日本服务器）源数据只读导出，传输按来源 IP、命令及过期时间限制，校验两份 SHA-256 并撤销临时密钥。导入 341,992 条归档、69,029 条实时记录、7,002 项扫描进度及关联任务。处理 15m、1h、4h 分别 1,565,043、319,260、52,940 根历史 K 线，重复键保留现有值。历史任务沿用启动时固定范围，已完成的旧归档保留。实时接口六个周期未返回榜外合约。22:40–22:56 前 50 共同范围内的六条信号标识一致。

8.216.45.0（日本服务器）22:59 停止原有五个容器并保留数据卷，未释放实例。回切须先确认目标名单和数据追平，再恢复旧反代，保持通知投递单一来源。47.80.22.243（首尔服务器）原入口配置及迁移材料位于受限目录 `backups/merge50-20261207`，禁止整库覆盖实时交易记录。

## 趋势翻转首次回踩 v13 发布（2026-12-07，北京时间）

同源提交 `f4567bd` 已推送。47.80.22.243（首尔服务器）上线 `integrated-quick-f4567bd` 和 `trade-web-20261207-top10-touch-f4567bd`，两个入口各六项资源校验一致，数据库、迁移与调度健康检查通过。8.216.45.0（日本服务器）上线 `integrated-signal-f4567bd`，v13 全市场归档已启动并持续推进，3m 双周期仍为 v2。

从公网单币历史接口逐个核对市值榜前 11 名的 1h 信号，全部 2401 条通过 Web 校验。前十均返回 100 根窗口，HYPE 实测命中第 100 根，第 10 名 XMR 最远第 93 根。第 11 名 LINK 返回 30 根窗口，最远第 30 根。iOS 规则说明随源码提交，未发布新安装包。

## Web 账户排除币种发布（2026-12-07，北京时间）

同源提交 `f4567bd` 已推送。47.80.22.243（首尔服务器）上线 `integrated-quick-f4567bd` 和 Web `trade-web-20261207-top10-touch-f4567bd`，两个入口的六项静态资源校验通过。8.216.45.0（日本服务器）上线 `integrated-signal-f4567bd`，历史查询支持按排除名单分页。

Chrome 使用线上资源及隔离账号验证添加、刷新、恢复和各处过滤。公网历史接口对同一排除条件验证两页均补足且不出现排除币种；不带排除条件仍能查询该币种。未改动真实账号的排除配置、持仓和保护订单。

## 最近/观察列表与平仓确认偏好发布（2026-12-07，北京时间）

同源提交 `b4f25de` 已推送。47.80.22.243（首尔服务器）16:40 上线后端 `integrated-quick-b4f25de` 和 Web `trade-web-20261207-close-preference-b4f25de`。两个入口的六项静态资源与构建一致，数据库、迁移和调度健康检查通过，无迁移。

Chrome 使用上线资源及隔离账号数据，通过「无需确认」刷新、跨会话恢复、账号隔离和取消勾选，以及「最近/观察列表」五分钟到期、周期筛选、去重和加星保留验证。未执行真实平仓。iOS 深蓝色信号三角随同源提交推送，已通过模拟器图表定位和截图验证。

## iOS 实时信号推送与回声铃发布（2026-12-06，北京时间）

源码 `e7b3425` 已推送。8.216.45.0（日本服务器）23:50:56 切换到 `integrated-signal-e7b3425`，实时通知接口经 HTTPS 反代返回 200 及 `Cache-Control: no-store`，3m 历史归档仍为 100/100 完成。47.80.22.243（首尔服务器）23:52:30 切换到 `integrated-quick-e7b3425`，已加载独立的回声铃通道和原 APNs 签名配置。受限环境文件变更前的备份位于 `backups/signal-notifications-e7b3425/server.env`（0600）。两地健康检查通过，无新增迁移，MySQL／Redis 保留原实例。

通过调度日志和 HTTPS 访问日志核对每 15 秒成功同步，读取到最近 10 分钟内的一条自然 15m 信号。APNs 接受一笔真实信号推送，未做真机接收确认。验收时没有此窗口内的 4h 或日线触发，回声铃已配置并通过本地替身测试，实际送达待自然信号验证。发布过程中未注入测试信号或发送测试通知。

## 双周期逆势回踩统一等待 EMA55（2026-12-06，北京时间）

同源提交 `f4eb634` 已推送。47.80.22.243（首尔服务器）22:39 切换后端 `integrated-quick-f4eb634`，Web `trade-web-20261206-multiframe-touch-f4eb634` 两入口六项静态资源逐项校验通过。8.216.45.0（日本服务器）22:40 切换至 `integrated-signal-f4eb634`，启用规则版本 2，五个容器通过健康检查。两地均无迁移，MySQL 和 Redis 保留。

3m ST6 反向翻转与 3m EMA 反向排列都进入等待，后续首根触及 3m EMA55 的收盘 K 线才生成信号。Chrome 使用上线资源与真实单币验证接口复核 BTCUSDT 15 条命中，逐条确认 EMA55 位于触发 K 线振幅内，并验证点击打开 3m 图。iOS 模拟器通过深浅主题下 3m 计数、筛选与信号卡片回归。

8.216.45.0（日本服务器）新版历史回算已完成 100/100 个合约，共处理 336,000 根 K 线，生成 1,693 条，其中多头 1,070 条、空头 623 条。通过 47.80.22.243（首尔服务器）分页逐条验证所有归档记录均触及 EMA55，起始时间早于触发时间，且同币种同根无重复。同期最近三天接口返回 709 条。隔离信号套件运行 142 项，4 项按环境跳过，其余通过。Web 测试、生产构建与迁移漂移检查通过。

## 双周期逆势回踩发布（2026-12-06，北京时间）

同源提交 `88ae42a` 已推送。47.80.22.243（首尔服务器）上线 `integrated-quick-88ae42a` 和 `trade-web-20261206-multiframe-reversal-88ae42a`，两个入口六项静态资源一致，健康检查通过。8.216.45.0（日本服务器）上线 `integrated-signal-88ae42a`，保留原规则和原归档。

8.216.45.0（日本服务器）完整回算 100 个合约的 3m 历史，命中 1,944 条。BTCUSDT 7 天单币验证命中 17 条，覆盖多空和两种触发，所有 15m 背景均在触发时已收盘。Chrome 使用上线静态资源及真实信号接口验证 3m 锁定、单币验证、点击信号打开 3m 图。iOS 模拟器通过周期统计、3m 卡片筛选及已有信号图表定位回归。验收期间新规则尚无账号标的订阅，实时监控在保存标的后生效。

## Web 活跃委托计数发布（2026-12-06，北京时间）

47.80.22.243（首尔服务器）21:43 上线同源提交 `6fca134`，后端 `integrated-quick-6fca134`，Web `trade-web-20261206-order-count-6fca134`。双入口六项静态资源与构建一致，数据库、迁移及调度健康。无新增迁移。

只读核对 3 个有效绑定范围下的 25 条记录，活跃数均为零，与完整分页结果一致。Chrome 加载生产资源并使用隔离的委托数据，验证持仓、委托、历史页签间从 6 笔到 1 笔再到零笔隐藏数字，撤销记录仍可见，读取故障后自动恢复，收起抽屉后暂停请求。未执行真实交易。发布快照之后的并行信号开发改动未进入该版本。

## 待成交限价委托的图表点线发布（2026-12-06，北京时间）

同源提交 `cb82ff9` 已推送。47.80.22.243（首尔服务器）21:03 上线后端 `integrated-quick-cb82ff9`，21:04 上线 Web `trade-web-20261206-pending-limit-lines-cb82ff9`。两入口六项静态资源一致，数据库、迁移及调度健康检查通过，无新增迁移。

只读核对覆盖三个有效绑定范围，均无待成交限价委托。使用生产静态资源和隔离样本的 Chrome 验证委托及止损点线、屏外自动缩放、网络故障和撤单刷新。iOS 27.2 模拟器验证两条持久点线和原有已确认挂单导航，iOS 随同源源码推送。

## 实时信号按账号标的订阅发布（2026-12-06，北京时间）

同源提交 `77400cc` 已推送。47.80.22.243（首尔服务器）20:08 上线后端 `integrated-quick-77400cc`，20:10 上线 Web `trade-web-20261206-signal-monitor-77400cc`，两入口六项静态资源一致，数据库、迁移及调度健康检查通过。8.216.45.0（日本服务器）20:12 上线 `integrated-signal-77400cc`。两端均无新增迁移，MySQL／Redis 保留，变更前的受限环境文件另行保存。

线上接口对无服务密钥请求返回 403。由 8.216.45.0（日本服务器）读取到的 100 个标的，经本地目录校验后与实际调度范围完全一致。Chrome 使用上线资源和隔离账号数据，验证旧周期配置显示五个已选且禁用的复选框，保存自选后侧栏的 5m 只显示自选标的。全市场归档接口返回 500／500 条序列已完成。上次已通过模拟器验收的 iOS 信号定位随同源提交推送。

## 5 分钟 ST6 信号发布（2026-12-06，北京时间）

提交 `b2bebff` 已推送。8.216.45.0（日本服务器）19:21:04 上线 `integrated-signal-b2bebff`，启用版本 12 的五周期扫描和归档，无数据库迁移。5m 复用已有行情表与 14 天保留策略，切换时核对 BTCUSDT 有 4,032 根 5m 收线。47.80.22.243（首尔服务器）后端 `integrated-quick-b2bebff` 支持保存 5m 周期，Web `trade-web-20261206-st6-5m-b2bebff` 的六项静态文件在两入口一致，健康检查通过。

线上 BTCUSDT 5m 单币验证返回 29 条 ST6。19:31 核验期间，近期接口已返回 626 条 5m，来源均为 ST6，归档进度仍在推进。Chrome 使用生产静态文件和真实信号接口，确认旧账号周期配置下也有 5m 筛选，点击卡片切到 5m 和 ST6，并验证全市场历史和单币验证的 5m 入口。iOS 27.2 模拟器分别在深浅主题通过「5m」计数、筛选及 `5m·ST6` 卡片校验。手机需安装包含改动的版本。

## 15 分钟信号只启用 ST6（2026-12-06，北京时间）

提交 `a314c23` 已推送。47.80.22.243（首尔服务器）上线 Web `trade-web-20261206-st3-exclude-15m-a314c23`，两入口六项静态文件一致。8.216.45.0（日本服务器）上线 `integrated-signal-a314c23`，启用版本 11，无数据库迁移。

通过公网列表、BTC 四周期单币验证和归档抽样核对，15 分钟来源只有 ST6，1 小时、4 小时和日线仍返回 ST3。切换前的 270 条近期 15 分钟 ST3 独立命中不再显示，37 条双参数命中只保留 ST6 的触线，另有 40 条原 ST6 信号。Chrome 用真实列表接口和隔离账号核对 77 条 15 分钟徽标均为 `15m·ST6`。新版全市场归档开始回算。

## Web 的 ST3 与 ST6 发布（2026-12-06，北京时间）

47.80.22.243（首尔服务器）部署提交 `65bbf19`，后端 `integrated-quick-65bbf19` 接收独立的 ST3 偏好，网页 `trade-web-20261206-st-profiles-65bbf19` 提供两套指标和信号定位切换。域名与 IP 入口的六项静态文件校验一致，数据库、迁移和调度健康。未添加数据库迁移。8.216.45.0（日本服务器）继续运行原信号算法和归档。

Chrome 用隔离账号、信号与行情核对生产静态包，实测两套趋势线绘制、手动清空及键入、保存后的参数独立，以及行情信号、单币验证和全市场历史的自动切换。跨周期查看信号时仍显示原信号对应的 Supertrend 参数。

## 双参数升级后的近期信号列表恢复（2026-12-06，北京时间）

版本 10 启用时，最近 3 天列表立即排除了版本 9 的记录。新版全市场归档按时间向前回放，15 分钟和 1 小时尚未回放到最近 3 天时返回了空列表，较快完成的 4 小时和日线已有结果。

8.216.45.0（日本服务器）14:18:17 部署 `integrated-signal-00e2abb`，保留同一版本 10 归档进度及基础设施，无迁移。47.80.22.243（首尔服务器）沿用已兼容两版列表的网页与反代。通过公网接口及 Chrome 筛选复核，修复后 15 分钟显示 79 条、1 小时显示 59 条。同根记录未重复，通知读取接口未返回过渡期归档记录。回算继续逐步接替旧记录。

## 四周期 Supertrend 双参数发布（2026-12-06，北京时间）

源码 `a8d927a` 已推送。47.80.22.243（首尔服务器）先切换 Web `trade-web-20261206-st6-st3-a8d927a`，域名与 IP 入口的六项静态文件哈希一致，数据库、迁移和调度健康。网页可读取版本 9 和 10，因此能在计算服务切换前显示原来已有的记录。首尔行情与交易应用继续使用 `integrated-quick-12ee71c`。

8.216.45.0（日本服务器）14:09:43 完成切换到 `integrated-signal-a8d927a`，五个容器健康，数据库及 Redis 保留原容器，无迁移。通过首尔反代对 BTCUSDT 四周期分别运行只读单币验证，均读到版本 10 和 ST3 单独命中，三种日内周期同时读到同根合并记录。Chrome 用隔离数据验证实时栏及历史归档的 ST6、ST3、双参数徽标，归档在 390 / 320 像素下不遮挡方向列。

全市场历史按新版从本机行情回算。最近 3 天接口已返回 NEARUSDT 12 月 3 日 08:00 开盘的日线 ST3 空头信号，以及同日 STRKUSDT 的日线 ST6 空头信号。

iOS 27.2 模拟器在深浅主题通过周期数量、筛选和三种来源徽标验证。手机需安装含此改动的构建。

## TradingView 接收与外部信号发布（2026-12-05，北京时间）

47.80.22.243（首尔服务器）已部署 GitHub 提交 `12ee71c`，应用版本 `integrated-quick-12ee71c`，Web 版本 `trade-web-20261205-tv-12ee71c`。先备份入口配置和受限环境文件，单独校验并重载 Nginx，再发布同源应用、核验静态包并原子切换 Web。上一版 Web 指针及入口备份保存在 `backups/tv-12ee71c/`。复用消息表，无迁移。旧入口保持暂停。[接入说明](api/external-signals.md)仅列地址格式。

公网 POST 纯文本和 JSON 均返回 200，核对原文、交易对、外部来源和已处理状态。相同事件编号重试命中同一记录。两条探测记录已按 ID 和原文限定清理。错误凭证 403，未登录读取 401。抽查 Nginx 和 API 最近日志未发现写入密钥。域名和 IP 两个入口的六项静态文件均与构建逐字节一致，数据库、迁移、调度健康。

本地隔离信号测试 15 项、Web 全套测试与生产构建通过。Chrome 模拟数据验证分类位置、文本转义、无匹配时只读、ETH 行情请求和返回观察列表。iOS 27.2 模拟器两项 UI 测试通过，覆盖内部周期、切换、外部原文、只读卡片及打开图表。未上传 TestFlight，未做实机或 TradingView 账户实际触发验收，未执行真实交易。

## Web 多空测量框悬停发布（2026-12-05，北京时间）

47.80.22.243（首尔服务器）已切换到 `trade-web-20261205-measurement-hover-f79f796`。从 GitHub 已推送源码 `f79f796` 独立构建，解包校验、原子切换和 Nginx 配置检查通过。IP 与域名入口的六项静态文件均返回 200，哈希与构建一致，数据库、迁移和调度健康检查通过。运行中的后端 `integrated-quick-c1b9d4f` 与发布提交的后端源码一致。

本地 Chrome 验证多空框悬停均显示三条说明和四个拉伸点，支持从悬停直接拖动右侧点调整宽度。Web 全套测试与生产构建通过。

## 榜单并发与日线维护发布（2026-12-05，北京时间）

源码 `c1b9d4f`。8.216.45.0（日本服务器）20:42:39 切换到 `integrated-signal-c1b9d4f`，47.80.22.243（首尔服务器）20:44:42 切换到 `integrated-quick-c1b9d4f`。无迁移，双机均保留原 MySQL 和 Redis。20:46 核对双机名单摘要一致，各 100 个标的均有近期分钟收线，榜外 K 线和补线任务均为 0。8.216.45.0（日本服务器）已处理 20:45 的 100 个标的 15 分钟收线，仍在处理的历史归档组合均在榜内。

MySQL 8.4.13 隔离验证通过两个收线事务的共享锁并行，以及换榜事务的独占等待。47.80.22.243（首尔服务器）的 MySQL 语句历史已观察到新版本的共享锁读取。双机每日调度的首轮日志仅包含诊断、业务流水及认证清理三项。K 线继续由采集器按原保留期清理。

47.80.22.243（首尔服务器）日线快照的 100 个标的及内容摘要在发布前后相同。20:44:52 启动重算分 7 批读取 65,500 行，至 20:51:10 未再次执行日线极值聚合。公网健康、榜单和 15 分钟信号列表均已读通。

47.80.22.243（首尔服务器）20:44:34–35 切换期间，入口日志记录 7 次 502，涉及 1 次登录续期、2 次委托或持仓列表读取和 4 次 WebSocket 握手。20:45–47 这些入口均重新观察到成功响应，应用健康检查通过。

## 前 100 计算范围与 K 线空间回收（2026-12-05，北京时间）

8.216.45.0（日本服务器）部署 `integrated-signal-5f1a4ce`。实时队列、延迟重试和历史归档在领取计算时复核当期榜单。线上监控 100 个币种，榜外监控及待计算归档均为 0。隔离 SQLite 与 Redis 的信号测试通过 126 项，另 2 项需 MySQL。47.80.22.243（首尔服务器）继续由 `integrated-quick-97c3305` 提供行情与交易。

双机 K 线表重建按主键顺序只复制当期榜内数据，同步镜像线上新增、修订和清理。切换前逐币比较行数、主键合计及行内容校验值，复核榜单后以 `RENAME TABLE` 同时交换表名。隔离 MySQL 8.4 实测覆盖在线插入、修订、删除和榜外过滤。保留上一轮发布时校验的迁移前数据库备份及现行 24 小时 binlog 保留窗口。

旧表逐行删榜外 K 线与在线重建并行时，部分分钟收线写入延后。8.216.45.0（日本服务器）19:32、47.80.22.243（首尔服务器）19:36 临时暂缓仅针对榜外记录的逐行删除，将这批数据的回收交给表重建。19:37 抽查双机各 100 个标的，均有两分钟内的收线。8.216.45.0（日本服务器）19:36 的信号检查点已处理最新一轮 15 分钟收线，覆盖 100/100 个标的。

- 47.80.22.243（首尔服务器）19:54:51 完成换表，逐币校验约 287.5 万根保留数据。19:56 核对 100 个榜内标的、0 个榜外 K 线标的及 0 个榜外补线任务，切换后的分钟收线持续写入，数据库、迁移及调度健康。随后移除临时保护触发器并在 19:56:42 删除旧表。K 线表物理文件从 4,726,980,608 字节降至 956,301,312 字节，净减 3.51 GiB。卸除旧副本前后文件系统可用空间分别为 17,118,494,720 和 21,845,413,888 字节。
- 8.216.45.0（日本服务器）20:12:06 完成换表，逐币校验约 527.3 万根保留数据。20:14 核对 100 个榜内标的、0 个榜外 K 线标的及 0 个榜外补线任务。切换后的分钟收线持续写入，最近一轮 15 分钟信号检查点覆盖 100/100 个标的。数据库、迁移及调度健康。移除临时保护触发器后在 20:14:24 删除旧表。K 线表物理文件从 9,533,652,992 字节降至 1,723,858,944 字节，净减 7.27 GiB。卸除旧副本前后文件系统可用空间分别为 54,233,837,568 和 63,767,506,944 字节。

20:15 后复核的 K 线表物理文件分别为 985,661,440 字节（47.80.22.243，首尔服务器）和 1,723,858,944 字节（8.216.45.0，日本服务器）。8.216.45.0（日本服务器）随后上线的 `integrated-signal-88ec666` 包含 `5f1a4ce`，新规则启动后的实时范围与待回放范围均无榜外标的。公网榜单与信号列表读取通过，两个数据库中的榜单摘要一致。

### 后续 I/O 优化项

- 在双机在线清理期间，MySQL 锁采样观察到多个事务等待同一条榜单记录。47.80.22.243（首尔服务器）的一次采样显示，分批删除 K 线的事务正在持有该锁。可评估将榜单发布的独占锁与正常收线的范围校验分开，保持换榜边界并进一步降低清理对写入的影响。
- 47.80.22.243（首尔服务器）的行情采集器按小时清过期 K 线，交易调度器每日再清部分重叠周期。8.216.45.0（日本服务器）同样存在两条清理入口。做一套周期窗口及批量清理入口，每日调度继续负责业务日志和认证记录。
- 47.80.22.243（首尔服务器）当前每五分钟重算近两年日线高低点。19:26 完成的一轮分 7 批读取 65,500 行，累计 SQL 耗时 8.34 秒，采样时正进行空间回收。可在 UTC 日线收盘、日线回补或榜单变化后更新对应标的，并保留低频自检。已有快照继续提供给图表。
- 8.216.45.0（日本服务器）二进制日志占用高于 47.80.22.243（首尔服务器）。先在本轮存量清理的写入滚出既有 24 小时窗口后测稳态空间，再评估恢复演练是否支持减少行镜像的写量。

## 每周市值前 100 发布（2026-12-05，北京时间）

源码 `97c3305878dd256650142d4ddf63cdd0264ea9a0`。47.80.22.243（首尔服务器）18:45:15 启用 `integrated-quick-97c3305`，8.216.45.0（日本服务器）18:51:43 启用 `integrated-signal-97c3305`。两地均应用 `market_stream.0010_marketcapitalization_universe`，MySQL 和 Redis 容器保持原实例。切换后两地数据库、迁移及调度健康检查通过。

- 47.80.22.243（首尔服务器）迁移前备份为 `/opt/trade-tools-integrated/backups/integrated-quick-97c3305/database.sql.gz`，557,433,890 字节，SHA-256 `3a7d08e9967bb95263794e70df36f2a7dd6acf5ee6577b73db16bbca5636211c`。
- 8.216.45.0（日本服务器）迁移前备份为 `/opt/trade-tools-integrated/backups/integrated-signal-97c3305/database.sql.gz`，1,179,873,252 字节，SHA-256 `db12929e6b792723fa7492bb88faf6c888d3c3755696889dd3e604228185a086`。

47.80.22.243（首尔服务器）的域名和 IP 入口发布相同的有序名单。8.216.45.0（日本服务器）已从该入口同步，名单 SHA-256 均为 `a6a0e2e4c4d0c2864d8bdc6c01ca19aca86d6c762b6dd13a9d4783324a440dec`。两台采集器均订阅榜内 100 个活跃 USDT 永续合约，100 个合约均有已存 K 线和维护补线任务，榜外补线任务均为零。两台独立数据库按批清理榜外历史，首尔验收时已有部分币种的榜外历史清空，清理仍在后台进行。

## 收线事件、历史归档与生产复核（2026-12-05，北京时间）

8.216.45.0（日本服务器）已切换到 `integrated-signal-b2e956d`，47.80.22.243（首尔服务器）的 Web 已切换到与当前工作区同源的 `trade-web-20261205-signal-period-hit-8acac5e`。首尔交易服务仍运行 `integrated-quick-70426e9`，切换 Web 未重启交易容器。两台基础设施容器均未替换。

实时计算按币种和周期收线唤醒，400 个币种同时收线的进度可以分批追平。02:15 与 02:45 两个实测边界均最终处理 400/400。收线到检查点写回的平均时间从旧版约 58 秒降到新版约 17 秒。新版 5 秒窗口宿主峰值为 1.52 核，较旧版 1.19 核高点更高，原因核实为三个容器的 Docker 健康检查子进程在同一 5 秒窗口启动。已部署轻量探针版本 `integrated-signal-565b267`：行情与调度只读现有 Redis 心跳，API 只访问本容器回环就绪接口，保留原有时效、数据库和迁移检查。隔离基准显示旧 Django 探针约 0.14–0.18 秒，新探针约 0.04–0.05 秒；生产容器三项探针均返回成功。收线峰值需在下一次自然边界继续观察。

历史归档按规则版本建立 1,600 个币种周期组合，实时任务优先，收线保护时暂停。首轮上线后发现倒序索引排序导致读取放大，已使用现有 `market_candle_identity` 唯一索引修复。8.216.45.0（日本服务器）02:39:19–02:42:19 生产窗口处理 665,528 根，平均 3,692 根/秒。抽样 265 页共读取并返回 232,200 行，零额外排序，页耗时中位 16.89 ms、P95 24.43 ms。归档于 09:50 完成 1,600/1,600 组合，共处理 10,708,158 根本机已有收盘行情，产生 48,244 条历史命中。实时列表、通知与交易接口不读取这些历史命中。

历史归档网页支持按币种、周期、方向筛选、稳定翻页和历史 K 线定位。两入口资源哈希和健康状态核验通过，线上浏览器隔离验证未产生交易或观察列表写入。发布窗口 02:24–02:39 的入口日志有 6 条信号读取 502，交易和账户路径没有 5xx。没有执行真实开平仓、划转或撤保护单。数据库精确浮点读写、旧 JSON 兼容和 InnoDB 行锁由独立 MySQL 8.4.11 完成验证，信号测试 127/127 通过。

## 优化后的双机余量复核（2026-12-05 02:01，北京时间）

使用 `70426e9` 上线后的宿主 sysstat 和同步容器工作集，两个独立实例各有 2 vCPU。01:30–02:00 三段十分钟采样中，47.80.22.243（首尔服务器）CPU 平均计算占用 34.92%、空闲 62.65%，8.216.45.0（日本服务器）分别为 22.12%、70.97%，其余主要在等磁盘。02:01:36 同秒可用内存分别为 1,505 和 1,641 MiB，根盘可用约 17.4 与 47.2 GiB。

原样同机折算，半小时平均约 1.14 核。用 01:26:02–01:38:12 对齐的 146 个五秒窗口核实时，01:30 收线瞬间合计最高 2.79 核，最忙的连续一分钟平均 1.69 核。若保留两个业务栈、只加 8.216.45.0（日本服务器）约 1,204 MiB 的容器工作集，47.80.22.243（首尔服务器）约余 302 MiB。8.216.45.0（日本服务器）MySQL 当前物理卷 20.95 GiB，其中 binlog 13.02 GiB，超出 47.80.22.243（首尔服务器）根盘可用量。逻辑迁移的体积另计。这些是保留现有服务的估算。本轮生产只读，未合并、未压测；窗口短于一天。

8.216.45.0（日本服务器）旧规则启用后，全市场历史首轮曾用 19 分 27 秒。新监控在首次两周期收线时预热约 93 秒，随后两轮补齐；最终版 01:30、01:45 的 15 分钟增量扫描分别用 23.05、22.45 秒，02:00 两周期同时收线用 38.91 秒。多个没有收线和修订的分钟轮次只用 0.02–0.05 秒。历史回测按人工选择的单个币种、单个周期运行。上述是不同实际工作量的耗时，不能换算成该方案对整机 CPU 或磁盘的独立节省比例。

## MySQL 内存、行情 I/O 与实时信号（2026-12-05，北京时间）

47.80.22.243（首尔服务器）与 8.216.45.0（日本服务器）继续独立运行。首轮应用源码为 `2070ff6`。

### 47.80.22.243（首尔服务器）的内存故障与在线修复

内核从 12 月 1 日至 12 月 5 日 00:13:32 记录 33 次 mysqld 被 1 GiB cgroup 硬限额终止。33 次故障时匿名内存为 1,012.6–1,019.1 MiB，文件缓存中位数仅 0.18 MiB，swap 使用为零。12 月 4 日 20:31:17、12 月 5 日 00:13:32 两次 OOM 均打断了每五分钟执行的两年日线极值查询，后一次还使交易 worker 因失去数据库连接而自动重启。

旧 SQL 用 `market_candle_interval_recent` 聚合全市场日线，每轮受检约 307,734 行，生成内存临时表。两轮自然执行期间，SQL 最高受控内存 64.45 MiB，mysqld 匿名内存瞬间增加约 42 MiB。语句结束，临时表释放，匿名堆映射仍分别多驻留约 27 和 29 MiB。31 个故障周期的工作集中位数从重启后第 5 分钟的 65.7% 升至第 90 分钟的 96.3%。固定的 Performance Schema、InnoDB 内存及短连接增加了基线。现有数据可以确认定时查询的触发作用，无法将所有历史匿名内存都归给一条 SQL。

00:30:04 在线调整 MySQL 内存硬限额至 1,536 MiB，内存加 swap 上限 2,560 MiB。00:31 在线持久化 TempTable 全局 RAM 上限 128 MiB。下次 MySQL 自然启动后，语句摘要槽位 2,048、长历史槽位 1,000 才会生效。数据库进程、容器身份与业务卷在调整期间保持连续。原参数与回退材料存放在 `/opt/trade-tools-integrated/backups/mysql-memory-20261205T003004+0800/`。

队列索引迁移前在线完成一致性全库备份（528 MiB），校验 gzip、导出结束标记及 SHA-256，存放在 `/opt/trade-tools-integrated/backups/pre-online-indexes-20261205-j3cP1h/`。在无待处理、执行中或状态未知的交易命令时用 Django 迁移新增三个索引，MySQL 指定 `ALGORITHM=INPLACE LOCK=NONE` 并将会话锁等待限制为 3 秒。00:39:52 完成交易侧应用切换，切换前未平仓、待成交限价单和未收敛交易命令计数均为零。MySQL 与 Redis 均未替换。

新日线极值查询每组 16 个币种，沿已有复合索引读取。00:39、00:44、00:50 三轮各 25 组，每轮受检 242,312 行，未产生临时表，单条 SQL 的 Performance Schema 总内存峰值最高 0.23 MiB。新旧快照的 400 个币种及每一个最高／最低价格完全一致。每轮 SQL 合计耗时 7.08、3.51、8.72 秒，旧版五轮平均 3.76 秒。HTTP 在后台计算期间仍读取上一张完整快照。第二、三轮结束时，相对本轮起点的匿名内存增量为 0.67、0.01 MiB。截至 01:05:56 六轮共 150 批，临时表仍为零，单条 SQL 的最大总内存为 0.40 MiB。旧、新语句的受控内存峰值分别为 64.45 和 0.21 MiB。

空投递队列由每轮约 9,002 行、9.1 毫秒降至零行、0.155 毫秒。00:39:52–00:47:54 的 1,886 次轮询合计检查 6 行。固定后台线程复用数据库连接后，每秒新连接从 23.7 降至 2.8。行情统计队列的 1,896 次空轮询共检查零行，原来每轮约 3,636 行。历史补线队列领取平均检查 4.46 行，原来约 3,126 行。519 币种、3,633 任务的已初始化队列，在隔离测试中每五分钟补建由逐任务读取、更新降至一次读取、零写入。

**交易切换期间。** 47.80.22.243（首尔服务器）的公网 Nginx 在 00:39:41–43 记录 4 次持仓／订单列表读取及 4 次 WebSocket 握手返回 502。检索 00:37–51 的整合入口日志，写请求返回码均为 200。8.216.45.0（日本服务器）备份及切换期间，另有 20 条信号列表 GET 在 00:37、00:47–48 返回 502。00:50 已从公网重新读通四种周期。验收没有提交真实交易，接入日志的范围限于这些入口。

### 8.216.45.0（日本服务器）的实时信号和历史验证

00:49:37 发布 `integrated-signal-2070ff6`。变更前一致性备份 `/opt/trade-tools-integrated/backups/integrated-signal-2070ff6/database.sql.gz` 为 932,038,460 字节，经 gzip 和 SHA-256 校验后应用 `market_stream.0009`、`signal_engine.0005`。MySQL 和 Redis 保留原容器，三个应用及两个数据服务均通过健康检查。47.80.22.243（首尔服务器）的 Web `trade-web-20261205-live-capacity-2070ff6` 与后续图表发布 `trade-web-20261205-verify-period-22b6c37` 均包含单合约、单周期、点选后才回测的入口。

规则 6 在 00:49:16.141 首次保存 400 币种的监控起点。各周期只在收到第一根启用后收盘的 K 线时初始化，读取最多 720 个先前周期预热指标，后续按检查点逐根推进。修订收线只在有限窗口修正指标，已经发布的实时信号保留原结果。历史验证单独用选定币种和选定周期回看一年。Chrome 通过生产入口查 SOLUSDT 1 小时，共返回 17 条，前后保存的实时行数及检查点完全相同。01:00 前四周期的实时列表均为空。未收线的三个一分钟调度轮次耗时 9–15 毫秒。业务池有中文标的，运维核对要使用 utf8mb4 连接与匹配排序规则。

北京时间 01:00 首次同时收 15 分钟线和小时线。15 分钟及 1 小时各 400 个币种的原始收线均到齐，至 01:03:21 两周期的 800 个检查点全部推进到对应新收线。首轮含初始化预热耗时 93.36 秒，后两轮补齐分别耗时 33.19 秒、0.28 秒，本根符合触发条件的实时信号为零。4 小时、日线在该整点尚未收盘。

### 磁盘吞吐与恢复窗口

8.216.45.0（日本服务器）只消费已收盘行情。实测约一分钟的同类非整点窗口，Redis AOF 从 245 降至 1.8 KiB/s，入站从 313.5 降至 4.4 KiB/s，InnoDB 物理读从 14.88 降至 3.18 MiB/s，写从 1.88 降至 1.46 MiB/s。校验窗口避开了备份压缩和初次整点预热，全天均值需另行取样。信号行情保留期、MySQL 24 小时 binlog、事务刷盘及 Redis AOF 持久化保留。

8.216.45.0（日本服务器）在校验完整备份、核实无复制订阅、保护所有已封口的 binlog 后，于 00:52:38 执行一次标准 `FLUSH BINARY LOGS`。MySQL 按原 24 小时设置自动移出四个到期文件。00:57:30 完成低优先级压缩，逐文件解压并与原 SHA-256 比对。原文件共 4,295,090,789 字节，压缩件共 769,504,033 字节，按实际磁盘分配块净省 **3.28 GiB**。同期根分区可用空间从 44.34 增至 47.59 GiB，MySQL 卷从 24.61 降至 20.64 GiB。四份压缩件、原摘要和恢复说明在 `/opt/trade-tools-integrated/backups/integrated-signal-2070ff6/binlog-expiry-20261205/`。

47.80.22.243（首尔服务器）的 50 GiB 云盘仍使用原 40 GiB GPT 几何，未纳入根分区的盘尾约 10 GiB，根文件系统为直接挂载的 ext4。00:52 根分区对普通进程可用 17.54 GiB。在线数据库和备份占用分别约 6.55 GiB 和 2.35 GiB。本次优先减少在线 I/O。利用盘尾需要单独制作整盘快照、校正备用 GPT 并扩分区和文件系统，适合维护时段处理。

### 第二次磁盘调优的依据

47.80.22.243（首尔服务器）01:02:22–01:03:06 没有执行日线极值查询。其间 14 秒出现 23 次整窗行情读取，行情表实读约 438 MiB，另 30 秒全盘只读 48 MiB。按 MySQL 线程和来源容器交叉核对的 100 次 1,500 根查询全由后台行情进程发起。这些查询用于提前生成展示缓存。整点还有同一币种为多个到期周期重复读取相同分钟线。后续版本按真实需求重建窗口，并为同一次收线复用源数据。

8.216.45.0（日本服务器）归档完成后，00:58:20–00:59:27 仍写入 40,029 根行情，其中 37,970 根（94.9%）比各自最新 1,500 根更早。从 binlog 的实际提交记录核对，主要开销来自填补过去的真实行情。后续版本对远期原始行情补齐做跨币种节流，保留实时与近期收线优先，手工回测按本机已有收线计算。样本中 MySQL 的 doublewrite、redo 与行情表均有写入，事务刷盘和恢复能力保留。

第二轮完整行情源码 `adc8d45`，47.80.22.243（首尔服务器）01:16:46 验收、8.216.45.0（日本服务器）01:17:36 验收，均保留原 MySQL 与 Redis。47.80.22.243（首尔服务器）切换前仍为零持仓、零待成交限价单、零未收敛命令。该次公网日志在 01:16:38–41 有 5 次 WebSocket 握手 502，常规读写 API 未记录 5xx。519 个市场、2 个真实活跃币的情况下，实际预热目标由 3,633 个降至 24 个币的 58 个窗口，BTC 的默认 15m 和 1h 均保留。

8.216.45.0（日本服务器）从 binlog 实际提交的 K 线行数对比两个 165 秒窗口。01:14:02–01:16:47 与 01:18:01–01:20:46 相比，超过 721 周期的旧行情写入由 51,946 根降到 18 根，新窗口另有 1,990 根最近三个周期的行情落库。宿主写入 13.86→3.38 MiB/s、IOPS 1,684→697，InnoDB 写入 6.47→1.46 MiB/s。两个窗口跨越的收线点不同，结果只反映采样期间；放行上限与实际能取到多少缺失行情是两项指标。

### 实时信号复核发现的历史断档

8.216.45.0（日本服务器）01:15 的 SQDUSDT 15 分钟实时列表出现一条空头信号。单独用最新行情验证该币种和周期时，结果没有这次触发。逐根复现表明，12 月 2 日至 3 日期间的 115 根原始行情在 01:10:11 已经补入，两处相应 binlog 提交位置为 `binlog.000087` 的 73013267（补行情）和 101508272（01:15:44 写实时信号）。实时算法存有缺口前的指标，回补区间又早于当时的检查点起点，更新被漏掉。移除同样 115 根能重现线上误报，补回后全量与 720 根预热的结果一致。

已备份该币种记录和检查点，在事务中仅将误报退出实时列表，原始行及其内容保留。备份和审计记录存放在 `/opt/trade-tools-integrated/backups/sqd-live-review-20261205-ofd44eo8/`。已经送达的浏览器通知无法收回。该次处理针对触发前已存在、但计算漏用的数据，区别于信号发出后交易所才修订历史行情。

最终修复使用 `70426e9`。47.80.22.243（首尔服务器）01:25:24 验收，8.216.45.0（日本服务器）01:25:41 验收。此版定点识别回补跨过检查点的情况，按该币种与周期有界恢复指标，待处理的新收线再依序判断。它还统一清理与补线的 K 线保留边界，并在核实近期收盘时优先点查预期的唯一键，异常时回溯。47.80.22.243（首尔服务器）切换前无未收敛交易命令、未平仓和待成交限价单，公网日志在 01:25:16–18 有 3 次 API 读取和 5 次 WebSocket 握手 502。

8.216.45.0（日本服务器）最初排查有 27 个候选，实际执行时有 28 个 15 分钟序列已有新填入的断档数据。按检查点逐个加锁，只回放到原先已观察的最后一根，与独立读取原始收线所得的翻转、触线和 EMA 状态比较，28 个均通过。修复前后实时行数均为 0，已撤下的 SQDUSDT 行保持原状。完整的修复前状态与核对结果存放于 `/opt/trade-tools-integrated/backups/signal-anchor-review-20261205-8hjz9m_g/`。复核中另有 27 处真实行情仍存在断档，查询确认这些断档之间目前没有已补回而被漏用的收线。

01:26 验证，公网 SQDUSDT 15 分钟实时列表与手工回测均没有该误报，回测仍有其他 9 条历史信号。Chrome 再次点击 SOLUSDT 1 小时验证，只向历史接口请求一次，已收录行情算得 21 条，最早从此前的 8 月 2 日前移至 6 月 11 日，最近仍为 12 月 4 日。前后实时行数、游标和旧存量记录均相同。回测使用当时已入库的收线，随着旧区间补齐，历史结果可能变化。

8.216.45.0（日本服务器）此前有 5 根位于一年保留边界的行情，补入后又被定时清理删除。修复后 01:25 和 01:27 两次真实清理分别删除 3,996、996 根已经整根过期的行情。四根抽样的 1h、4h 跨界行情在两条清理路径完成后均仍在，其前一整根已清除。

47.80.22.243（首尔服务器）旧版与第二版窗口各 460 秒，1,500 根热窗的实际查询数 242→45，按两秒分桶的宿主物理读 P95 66.05→29.84 MiB/s；整窗平均 11.64→12.60 MiB/s。新旧窗口内收线、榜单与缓存冷启动不同。最终版 `70426e9` 将常规已收盘核对改为带实际收盘校验的唯一键点查，缺失时回溯。切换后首批 202 次点查共受检 202 行，平均 1.12 毫秒。

两台服务器使用最终版后，对 01:30 真实收线抽取相同的 12 个币种（含 3 个中文合约），按各机本地 1 分钟原始收线独立计算 3m、5m、15m 的开高低收、成交量与计价成交量，47.80.22.243（首尔服务器）与 8.216.45.0（日本服务器）均为 36/36 项一致。

8.216.45.0（日本服务器）01:30 的 400 个 15 分钟实盘检查点均跟上，修复后未触发新信号。01:29:50–01:31:30 的保护时段内，实际新增 5,422 根近期行情和零根超过 721 周期的旧行情。01:31:30 旧行情恢复写入，01:31:38 再放行一页。01:28:01–01:29:41 的 100 秒窗口内宿主读写为 1.86／2.52 MiB/s，298 IOPS。此前基线的 165 秒包含一次 15 分钟收线，测得的是采样区间内的变化。

**最终版的实机读数。** 47.80.22.243（首尔服务器）截至 01:33:17 完成 12 轮、300 批日线极值查询，临时表零张，单条语句最高 0.40 MiB。1,905 次最新收盘点查中 1,892 次直接命中，平均 0.60 毫秒。第一轮优化、第二轮优化、最终版各自 460 秒窗口内，1,500 根图表热窗查询分别有 242、45、73 次。磁盘平均读分别为 11.64、12.60、5.42 MiB/s，平均写 3.70、3.33、3.83 MiB/s，平均 IOPS 1,015、1,044、620。两秒峰值读仍分别达到 79.01、68.97、82.21 MiB/s。各窗包含的收线、缓存预热和榜单次数不同。01:33 可用内存约 1,409 MiB，数据库工作集约 810–817 MiB，六个容器健康。

8.216.45.0（日本服务器）01:28:01–01:46:01 连续 18 分钟，binlog 确认新增 30,926 根 K 线，其中 16,089 根在最近三个周期，14,747 根距今 4–721 周期，90 根更早。宿主平均物理读／写 2.72／2.98 MiB/s、430 IOPS。01:30、01:45 两轮各有 400/400 个 15 分钟检查点跟上，各轮触发数为零。深历史队列在自然推进，一项确有 1,662 根缺口的任务从第 564 位升到第 289 位；观察窗内实际看到的远期事务各补一根，尚未实测持续返回 1,500 根满页时的磁盘吞吐。

**最后复核。** 北京时间 01:48:13，47.80.22.243（首尔服务器）MySQL 的原 PID 3261062 已连续运行 94 分 40 秒。自 00:30:04 在线调整以来约 78 分钟没有新 OOM 或重启，硬限额命中累计数维持 348。容器计费内存 970.32 MiB、工作集 812.02 MiB、匿名内存 784.37 MiB，swap 为 0，宿主可用 1,462.9 MiB。完整榜单累计 15 轮、375 批，零张临时表，单条 SQL 受控内存最高 218,800 字节（0.21 MiB），总内存最高 418,310 字节（0.40 MiB）。原进程运行时间略过历史最短约 94 分钟的故障间隔，历史中位数约 152 分钟，尚未覆盖完整一天。47.80.22.243（首尔服务器）六个容器、数据库／迁移／调度健康检查通过；8.216.45.0（日本服务器）五个容器正常。最终后端源码 `70426e9`。

## Web 行情信号分类样式（2026-12-05，北京时间）

47.80.22.243（首尔服务器）上线 `trade-web-20261205-watchlist-muted-be41b70`，域名与 IP 入口各 6 项静态资源均与构建包一致，健康检查通过。观察列表采用暗砖红 `#883431`，白字对比度为 8.13:1。Chrome 在桌面和 390px 宽度、深浅主题下检查了独立浅灰周期按钮、单一选中下划线和按周期筛选结果。截图位于 `.integration-runtime/RailBrickDec5/`。

47.80.22.243（首尔服务器）上线 `trade-web-20261205-watchlist-red-d0ae2ab`，两个入口的 6 个静态文件均与构建包一致，健康检查通过。观察列表选中底色为 `#BF072C`，白字对比度为 6.40:1。Chrome 深浅主题截图位于 `.integration-runtime/RailDarkerDec5/`。

47.80.22.243（首尔服务器）上线 `trade-web-20261205-watchlist-star-tone-4233219`。Chrome 截图确认未选中和悬停时星标与名称同色，深色主题为 `#E55A76`，浅色主题为 `#CB082F`。选中底色为 `#D80832`，白字对比度为 5.25:1。两个入口资源校验及健康检查通过。截图位于 `.integration-runtime/RailWatchToneDec5/`。

47.80.22.243（首尔服务器）上线 `trade-web-20261205-watchlist-icon-colors-4744a7f`。正式入口的 Chrome 截图中，观察列表选中背景与 favicon 的 (920, 920) 像素均为 `#E60935`，白字对比度为 4.71:1。深浅主题、390px 窄屏及键盘切换均通过。域名和 IP 入口的 6 个文件与发布包一致。截图位于 `.integration-runtime/RailBrandColorDec5/`。

47.80.22.243（首尔服务器）随后上线 `trade-web-20261205-signal-group-border-79cd1cd`，两个入口各 6 个静态文件均与构建包一致，服务健康检查通过。线上 Chrome 在深浅主题、桌面和 390px 窄屏逐像素核对共用的 1px 外框和行间分隔线，并验证键盘焦点和星标计数。截图位于 `.integration-runtime/RailOutlineDec5/`。

47.80.22.243（首尔服务器）上线 `trade-web-20261205-signal-category-7a977c1`，域名和 IP 两个入口各 6 个文件的 SHA-256 与发布包一致，健康检查通过。Chrome 在公开入口使用隔离账号、行情和 12 条测试信号，验收深浅主题、390px 窄屏、键盘焦点、分类切换和星标计数。裁图与读数位于本地忽略目录 `.integration-runtime/RailSelectorDec5/`。

## Web 信号验证图表周期切换（2026-12-05，北京时间）

47.80.22.243（首尔服务器）上线 `trade-web-20261205-verify-period-22b6c37`。域名和 IP 入口各 6 个静态文件与发布包 SHA-256 一致，数据库、迁移和调度健康检查通过。

Chrome 读取线上 SOLUSDT 一小时历史接口的 17 条信号，在隔离会话回放看盘端原始 OHLC。六个图表周期、快速切换和 390px 窄屏均验证通过。点击相邻信号能沿用 5 分钟图表，返回行情页仍为原先的 4 小时周期。截图和逐项读数位于本地忽略目录 `.integration-runtime/VerifyIntervalsDec5/`。

## Web 信号验证图表发布（2026-12-05，北京时间）

47.80.22.243（首尔服务器）上线 `trade-web-20261205-flat-verify-28f3a04`。域名和 IP 入口各 6 个静态文件的 SHA-256 与发布包一致，数据库、迁移和调度健康检查通过。

Chrome 从线上历史接口读取 SOLUSDT 一小时的 17 条信号，在隔离账号会话回放看盘端原始 OHLC，点选 12 月 4 日 05:00 和 06:00 的结果并恢复全部标记。桌面深浅主题和 390px 窄屏验证通过，覆盖图表边界、十字光标、指标和划线。截图与日志保存在本地忽略目录 `.integration-runtime/FlatVerifyDec5/`。

## 空头 EMA144 首触提醒发布（2026-12-05，北京时间）

源码 `9dadddc`。8.216.45.0（日本服务器）在完整备份并校验本机信号数据库后执行 `signal_engine.0004`，上线 `integrated-signal-9dadddc`。47.80.22.243（首尔服务器）上线 `trade-web-20261205-dual-touch-9dadddc`，域名与 IP 入口各 6 个静态资源的 SHA-256 与发布包一致。

SOLUSDT 一小时线上历史共 17 条，其中 12 月 3 日 13:00 同一轮翻空在 12 月 4 日 05:00、06:00 分别触发 EMA55、EMA144。分别查询历史与最近信号列表，重复请求结果一致。Chrome 读取线上历史接口，在隔离会话用看盘端真实 OHLC 验证两个结果与对应黄色倒三角。用模拟浏览器通知验证，重复轮询仅为这两根分别投递一次，同根双触样本只投递一条并列出两条均线。

## SOLUSDT 一小时漏报与行情修复（2026-12-05，北京时间）

截图中的 42 根蜡烛与 47.80.22.243（首尔服务器）的 SOLUSDT 一小时图匹配。8.216.45.0（日本服务器）缺失 11 月 30 日 18:00 的 1 根和 12 月 2 日 08:00 至 12 月 3 日 13:00 的 30 根。后一段包含 Supertrend 翻空当根，缺口后的首触时刻只有 16 根连续小时线，EMA144 尚未完成预热。

8.216.45.0（日本服务器）从币安公开永续连续合约接口自行补入 31 根收盘小时线。写入前已把 SOLUSDT 一小时行情、版本 5 信号和检查点备份至本机 `/opt/trade-tools-integrated/backups/sol-hourly-20261205.pzN6wXWS/before.json.gz`。从原固定起点重新计算后，12 月 4 日 05:00 的第 16 根首次触及 EMA55，历史结果从 12 条增至 13 条，原有 12 条的触发时间一致。06:00 同时触及 EMA55 和 EMA144，归于同一次翻空。线上历史接口及 Chrome 验证页均核对到 05:00 对应记录。图表标记验收在隔离会话回放看盘端原始行情。

## 交易与信号同机容量评估（2026-12-05，北京时间）

**47.80.22.243（首尔服务器）现有 2 vCPU / 4 GiB 不适合原样承接 8.216.45.0（日本服务器）的信号栈。** 两机目前各自采集行情，前者还负责 API、WebSocket、交易 worker 和调度，后者独立运行行情、信号调度、API、MySQL 与 Redis。

两端通过 SSH 只读获取宿主 sysstat、容器与内核指标。以 12 月 5 日 00:10 为截止，过去 24 小时按北京时间对齐 143/144 个十分钟时段（缺 00:00 的共同样本）。CPU 忙取实际执行时间，扣除 idle、iowait 与 steal。表内 P95 按时段计算。

| 最近 24 小时配对指标 | 47.80.22.243（首尔服务器） | 8.216.45.0（日本服务器） | 原样同机的算术估算 |
| --- | ---: | ---: | ---: |
| CPU 使用率均值 / P95，各机以 2 核为 100% | 44.9% / 51.8% | 77.4% / 86.0% | 122.3% / 136.7% |
| 实际使用核数均值 / P95 | 0.90 / 1.04 | 1.55 / 1.72 | 2.45 / 2.73 |
| 一分钟 load 均值 / P95 | 1.83 / 2.79 | 5.16 / 7.57 | — |
| CPU 等待 I/O 均值 / P95 | 2.9% / 4.5% | 15.7% / 20.1% | — |
| 宿主可用内存最低值（MemAvailable） | 1.14 GiB | 1.44 GiB | — |
| 系统盘 IOPS 均值 / P95 | 767 / 1,152 | 1,889 / 2,120 | 2,656 / 3,121 |

143 个配对时段的 CPU 之和全部超过 2 核，最轻 2.13 核，最重 2.83 核。更长的共同记录从 11 月 29 日 15:10 开始，769 个配对时段内 652 个超过 2 核，最高 3.03 核。两机的实例型号不同，直接相加近似保留现有业务工作量，也包含两份宿主开销。同机后的排队与延迟需要在目标规格上验证。

另在 00:14:16–00:20:21 连续同步采集 73 个五秒区间，两端时差小于 0.4 秒。47.80.22.243（首尔服务器）平均 CPU 忙 49.5%，8.216.45.0（日本服务器）68.8%，合计平均 2.37 核、P95 3.08 核、峰值 3.27 核。后者最耗 CPU 的三个容器为行情采集（平均 0.60 核）、MySQL（0.28 核）及信号调度（0.21 核）。若以双核生产机保留 30% CPU 为目标，按近一天 P95 需省约 1.33 核，共享行情的净节省量仍待验证。

[查看最近 24 小时双机 CPU 叠加图](assets/capacity-20261205-paired-cpu.png)

- **内存与交易可靠性。** 47.80.22.243（首尔服务器）的分钟观测覆盖 11 月 28 日至 12 月 4 日全部 10,080 分钟，宿主可用内存最低 1,116 MiB。12 月 1–4 日内核分别记录 9、8、6、9 次 mysqld 被其 1 GiB cgroup 内存上限触发的 OOM 杀死，12 月 5 日 00:13:32 又发生一次。12 月 4 日的 1,440 次健康轮询全部通过，内核同期记录了 9 次终止。若扩宿主机，仍需核实 MySQL 用量构成并调整容器与数据库的内存预算。8.216.45.0（日本服务器）的五容器工作集在 00:15 合计约 1.18 GiB，其中 MySQL 约 854 MiB。两机按各自 MemTotal 减 MemAvailable 同时相加，近一天均值约 4.08 GiB，含两份系统开销。
- **磁盘容量与带宽。** 47.80.22.243（首尔服务器）云盘 50 GiB，根分区 39.8 GiB，可用约 18 GiB。8.216.45.0（日本服务器）云盘 80 GiB，可用约 46 GiB。信号 MySQL 卷实占 24.49 GiB，其中业务目录 7.43 GiB、binlog 16.80 GiB，另有约 1.3 GiB 备份。binlog 的一天过期配置已生效。按物理卷搬迁空间不足。逻辑迁移能省去旧 binlog，运行后仍会生成新日志。两机合计读写吞吐在近一天 P95 为 45.2 MiB/s、最高 59.9 MiB/s。更长共同记录的十分钟峰值约 6,950 IOPS、106 MiB/s。47.80.22.243（首尔服务器）为经济型 `ecs.e-c1m2.large`，使用共享 CPU 调度，该规格的实例级云盘基础带宽为 0.4 Gbit/s（约 47.7 MiB/s），实际还受所挂盘限制。见[阿里云实例规格](https://help.aliyun.com/en/ecs/user-guide/shared-instance-families)。
- **网络与峰值任务。** 两机网卡进 / 出流量在近一天同期相加后的 P95 分别为 2.30 / 0.87 Mbit/s，出流量最高 27.90 Mbit/s。这组数据来自网卡计数器，公网购买带宽待核。8.216.45.0（日本服务器）12 月 4 日在线压缩备份时健康探测曾超时。23:50 启动的新版规则首轮全市场回算耗时 19 分 27 秒，期间 19 次分钟触发因前一轮仍运行被跳过，随后四轮分别耗时 92、51、57、46 秒。回算、备份与交易维护重叠时需要单独验证。

**决策与验证范围。** 优先保留双机并修复交易库 OOM。若必须单机，稳定算力 4 vCPU / 8 GiB 可作为隔离验证起点，磁盘可从合计 100 GiB 评估，同时核实实例与云盘的持续 IOPS、吞吐和备份空间。原样同机按 4 核折算，近一天平均约 61%、P95 约 68%。实际 API 延迟、交易命令等待与信号新鲜度仍需实测。影子验证应覆盖整点收线、完整 400 币 × 4 周期回放、备份，并比较 API P95、交易队列等待、行情及信号延迟、磁盘时延与 OOM。使用隔离数据库和交易所替身，保留原信号链路可回切。单机故障会同时影响交易和信号。

**共享行情的替代方案。** 47.80.22.243（首尔服务器）看盘的 15m、1h、4h 默认只保留 30、90、180 天。8.216.45.0（日本服务器）信号需要一年原始收线、固定回放起点、历史修订通知及版本检查点。整合需迁入缺失历史、逐币逐周期比对结果，并统一同一公网 IP 的交易所请求权重。若在一台宿主上先保留两个栈，须分开环境文件、持久卷和发布指针。现有部署脚本使用相同的项目根与 `current` 名称。本次验证为生产只读观测和容量估算，未进行合机压测、线上迁移或变更。

## Web 信号类型与观察列表（2026-12-05，北京时间）

47.80.22.243（首尔服务器）已发布 `trade-web-20261205-signal-list-39baf1f`。域名及 IP 入口各 6 个静态文件的 SHA-256 与发布包一致，数据库、迁移与调度健康检查通过。上一 Web 版本 `trade-web-20261204-bear-touch-70c7654` 保留可回退。

Chrome 载入生产页面，使用隔离账号和行情响应，验证了深浅主题、桌面与 390px 窄屏下的观察列表切换、星标、规则说明、通知开关和检测周期显示。

## 「趋势翻转首次回踩」多空双向发布（2026-12-04，北京时间）

8.216.45.0（日本服务器）已发布 `integrated-signal-70c7654`，规则版本为 5。本机行情用于检测及历史回算，新版本独立记录检查点。47.80.22.243（首尔服务器）已发布 `trade-web-20261204-bear-touch-70c7654`。域名及 IP 入口的 6 个静态文件分别与发布包一致，数据库、迁移和调度健康检查通过。

线上 BTCUSDT 一小时历史查询得到 7 条多头和 6 条空头。逐条核对触发 K 线高低价与目标均线、EMA21 与 EMA144 的位置及翻转后的根数，使用 Chrome 点击空头信号可定位到对应 K 线。23:50 检查时全市场新版本首轮回算进行中。

## Web 移动止损盈亏与全市场首轮回算核对（2026-12-04，北京时间）

47.80.22.243（首尔服务器）已发布 Web `trade-web-20261204-stop-pnl-470e6fa`，源码 `470e6fa`。域名与 IP 入口各 6 个静态文件的 SHA-256 与发布包一致，健康检查通过。线上 Chrome 使用隔离行情和持仓响应，核对了多仓减仓后移动止损、保本、空仓止损以及现价独立浮盈亏。旧静态版本可回退。

8.216.45.0（日本服务器）20:20:54 记录全市场首轮结束。本机 400 个币种、4 个周期共 1,600 个检查点均已提交。20:31:13 按触发 K 线收盘时间回查过去 72 小时，15m、1h、4h、1d 分别入库 112、102、4、0 条。后续 7 个 15m 序列因历史修订等待重算，固定起点为 2025-12-04 19:45，本机可读数据从 20:00 开始。112 条中有 2 条来自这 7 个币种，重算可能改变该周期计数。20:32:47 对照各周期应有的最近一根已收盘 K 线，检查点已跟上的币种数分别为 393、398、399、323。1h 有 2 个、4h 有 1 个、1d 有 77 个币种在本机行情库缺该根 K 线。

## 唯一信号「翻多首触 EMA144」发布（2026-12-04，北京时间）

源码 `93a7bed` 已推送 GitHub。8.216.45.0（日本服务器）已切换至 `integrated-signal-93a7bed`，采集、调度、API、MySQL 和 Redis 通过健康检查。47.80.22.243（首尔服务器）已切换至 `trade-web-20261204-first-touch-93a7bed`，域名及 IP 入口各 6 个静态文件与发布包一致。

8.216.45.0（日本服务器）在迁移前在线备份本机信号模块的整个 MySQL 数据库并校验，备份位于 `/opt/trade-tools-integrated/backups/integrated-signal-93a7bed/database.sql.gz`，约 693 MiB。压缩期间容器健康探测曾超时，降低此次备份进程的 CPU 优先级后直接检查了行情与调度心跳。后续沿用有待执行迁移时先备份并校验的发布流程。

迁移前抽查共 9,149 条旧形态记录，迁移后按四种退役规则及版本核对，旧记录和旧检查点均为 0，并已逐项确认三代列表缓存的 12 个键全部为空。新调度器已开始按币种回算。公网历史接口实测 BTCUSDT 的 15m、1h、4h、1d 分别返回 6、7、3、1 条新版记录。Chrome 通过线上页面打开真实 1h 历史信号和 K 线。2026-11-05 22:00 的 BTCUSDT 1h 触发线是翻多后第 24 根，按日本原始 OHLC 从同一起点独立回算，确认之前 23 根均未同时满足条件。

## Web 资金归集与账户同步发布（2026-12-04，北京时间）

源码 `cbec1e941f69a117699ba7289b37e57fe6e305f7` 已推送 GitHub `codex/integrated-ios`。47.80.22.243（首尔服务器）19:30 完成后端快速同源发布，四应用从 `integrated-quick-b7b2f8e` 切换为 `integrated-quick-cbec1e9`；随后 Web 从 `trade-web-20261204-light-controls-f04cbf6` 原子切换至 `trade-web-20261204-capital-account-cbec1e9`。静态资源取固定提交快照单独构建；发布同时锁定后端／Web，并校验前一 Web 和新后端版本。旧 release 保留可回退。

交付包含账户资产卡的资金三页签、三个划转方向、主账户收款管理、子账户自动归属、历史统计／分页／显式同步、原 UUID 与旧流水恢复；账户退出登录行移除，策略和止损金额整行可点击，多空工具上下文字条移至框外。后端补齐六个导航值与 KDJ／jColor 设置契约，消除进入账户后“个人设置选项无效”和完整指标设置被拒绝的问题。完整同源版本也纳入此前已推送的 MACD 唯一最高评级代码；首尔仍按普通整合模式运行。

本地 Web 全套测试及生产构建、设置 26 项、资金 110 项、信号 85 项隔离测试、Django check／migration 漂移检查和 `git diff --check` 通过。浏览器使用真实组件与网络替身完成交互、深浅色、计划变更及原编号恢复验收，范围见 [开发](development.md#web-资金归集与账户交互2026-12-04)。本次无新增迁移，快速发布保留 MySQL／Redis 实例。六容器 healthy，数据库／迁移／调度检查均为 true。

域名 `ba.wow211.com` 与 IP 两入口各 6 个静态文件，12 项 SHA-256 全部与发布包一致；tar SHA-256 为 `bff86814af3ba6e2af529c75d18c70b949957018614f1a24181f4b6d172c02c9`。运行中的 API 容器额外执行纯设置校验，接受账户导航、BOLL 关闭和 KDJ 字段，未写用户偏好。部署／浏览器／资源证据位于忽略目录 `.integration-runtime/WebCapitalDec4/`，预检在 `.integration-runtime/CapitalSweepDec4/`。未执行真实开平仓、划转或撤保护单，真实资金到账不在本次验证范围内。

收尾时并行会话“实现 EMA 回踩信号检测”已开始下一轮信号规则改写，`scan.py`、`scheduler.py`、`views.py` 等出现新的未提交改动，仍处于实现中，尚未具备完整验证结果。这些新增改动保留原位，未混入上述已验收发布快照；后续信号交付应在该会话完成验证后统一提交发布。本轮已完成的 Web／账户功能不受此待完成范围阻塞。

## Web 行情浅色主题发布（2026-12-04，北京时间）

源码 `f04cbf6` 已推送到 GitHub 的 `codex/integrated-ios`，47.80.22.243（首尔服务器）已将 Web 从 `trade-web-20261204-chart-pointer-8cb31cd` 切换至 `trade-web-20261204-light-controls-f04cbf6`。域名和 IP 入口各 6 个静态文件与构建包的 SHA-256 一致，数据库、迁移和调度健康检查通过。

Chrome 从线上域名加载发布资源，使用隔离行情和评级样本复验顶部导航、两种左栏选中状态、周期栏、助手与止损价按钮，并核验侧栏、历史验证和弹窗三处「优」的文字颜色。桌面和 390 像素宽度的周期栏均为白底。

## Web K 线十字线与划线修复发布（2026-12-04，北京时间）

`8cb31cd` 已推送至 GitHub 的 `codex/integrated-ios`。47.80.22.243（首尔服务器）已从 `trade-web-20261204-signal-bell-grade-5740c79` 原子切换至 `trade-web-20261204-chart-pointer-8cb31cd`。线上域名和 IP 入口的 6 个文件与发布包逐项一致，数据库、迁移及调度健康检查通过。

Chrome 通过线上 QA 登录读取真实行情，验证十字线跟随、横线与竖线放置、拖动已有横线、多空测量和右键菜单。同一线上静态版本再用 ETHUSDT 行情回放，对图层截断冒泡、仅有鼠标事件两种环境分别验收，均能跟随并单击放置一条横线。浏览器会话隔离，交易写请求使用替身。

## MACD 评级与信号通知开关发布（2026-12-04，北京时间）

源码 `5740c79` 已推送至 GitHub 的 `codex/integrated-ios`。8.216.45.0（日本服务器）于 17:46 切换至 `integrated-signal-5740c79`，行情采集、调度、接口、MySQL 和 Redis 均健康。此次发布没有待执行的数据库迁移，旧记录在读取时统一输出最高评级。47.80.22.243（首尔服务器）切换至 Web 版本 `trade-web-20261204-signal-bell-grade-5740c79`，继续反代日本信号。域名和 IP 两个 Web 入口的 6 个静态文件均与发布包哈希一致。

线上最近信号接口中 `COLLECTUSDT` 的 15 分钟记录从双评级变为单一「优」。使用独立 Chrome 会话加载线上静态页面，注入测试行情，确认点顶部铃铛可开启、侧栏可关闭、拒绝授权时有提示；浏览器系统通知记录含单一「优」。本地 Web 测试、生产构建和 85 项隔离信号模块测试通过。

## 止盈策略卡片使用确认发布（2026-12-04，北京时间）

源码提交 **`f725c4b`** 已推送 GitHub `codex/integrated-ios`。策略列表卡片进一步对齐交互：点击卡片内容弹出“确认使用”二次确认，确认后调用 set-active；右上角改为编辑图标，左侧为删除图标；去掉单独的“启用”按钮。启用中的卡片继续使用绿色边框和标题右侧“启用中”标签作为使用中状态，点击其内容不再弹确认。卡片仍显示标题与层级详情，列表宽度保持加宽。

**验证与发布**：本地拦截策略列表返回一条启用、一条未启用策略，实测两张卡片均有左侧删除、右上编辑、无启用按钮；点击未启用卡片内容弹出“确认使用‘保守策略’策略吗？”并可取消关闭；点击编辑图标打开编辑弹窗并回填名称。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。Web 静态 release **`trade-web-20261204-strategy-use-confirm-f725c4b`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-strategy-tp-lines-2778c54`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `f09f329fc4673e61925e886dc6821dea15386832ec8fe954b7b7b377d2638b29`；双入口 index `2d485fbf253a9f88e61cb132e286c1f37790d8c5857d3233d00ca6ff60fc9ada`、JS `index-BZY9z3A2.js` `5097946d445994e5e5a9fb595402d7f9258a9d21ed09b6836085e124c0460c20`、CSS `index-DCW42Plb.css` `bc97181e8277d98a588f95422d5eecab4418726ac1a81e423b8ba40133b42c31` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。未执行真实开平仓、划转或撤保护单；因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-strategy-tp-lines-2778c54` 保留可回退；证据在忽略目录 `.integration-runtime/StrategyUseConfirmDec4/`。

## K 线策略减仓委托线发布（2026-12-04，北京时间）

源码提交 **`2778c54`** 已推送 GitHub `codex/integrated-ios`。K 线新增策略减仓层级线：仅对运行中的策略、且 `reducePosition > 0` 的层级绘制绿色虚线，触发价按“开仓价 ± profitRR × 初始R（初始止损到开仓价）”计算，盈亏按“原始仓位 × 减仓百分比 × 价格差”计算，文案为用户指定格式 `减仓 50%浮盈 30U`。已执行层级按原始仓位与交易所剩余仓位比例自动隐藏，避免执行后的止盈单仍显示；策略取消或未运行时全部不显示。开仓绑定策略时后端已预挂 reduce-only 止盈算法单，本轮只补 Web K 线展示，不改下单/资金逻辑。

**验证与发布**：本地注入策略持仓，实测生成 `减仓 50%浮盈 7.50U` 线条与文案；将交易所剩余仓位改为 50%、配置两档减仓后，只保留 `减仓 25%浮盈 5.63U`，已执行 L1 自动隐藏。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。Web 静态 release **`trade-web-20261204-strategy-tp-lines-2778c54`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-strategy-cards-abacd76`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `0504473cdae652edb885d63fb3f7d87b03fd21f598b46766a4c4d9fb453cdaf2`；双入口 index `bf56b7be6365b6fdfdae87aff061e4a861526136378ed48da6a1072011956d3b`、JS `index-BcBLGM9R.js` `58525b171f2f8aee9bcde3ceef5b8b44db7ded379811ec1acbb654466918cf51`、CSS `index-xVBiNF9a.css` `63377e0a0be2942cdbef56bb336f41082ee4fa0acace623ac74dcef6ef847120` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。未执行真实开平仓、划转或撤保护单；因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-strategy-cards-abacd76` 保留可回退；证据在忽略目录 `.integration-runtime/StrategyTpLinesDec4/`。

## 止盈策略列表 iOS 卡片化发布（2026-12-04，北京时间）

源码提交 **`abacd76`** 已推送 GitHub `codex/integrated-ios`。策略列表改为 iOS 卡片结构：标题在上，层级详情直接显示在卡片下方，文案对齐 iOS（如 `L1：当 RR≥2，卖出 50%，止损位移动到浮盈- 1R 处`）；删除移到卡片右上角只保留图标，去掉“编辑”按钮；未启用卡片只保留当前样式的“启用”按钮，启用中卡片显示“启用中”标签且不再显示启用按钮；点击卡片内容区域直接打开编辑弹窗。列表弹窗宽度改为 `min(640px, 94vw)`，旧的内联行式列表样式不再使用。

**验证与发布**：本地拦截 `/v1/strategy/list` 返回一条启用、一条未启用策略，实测两张卡片均显示标题、层级详情和右上角删除图标，均无编辑按钮；启用卡显示“启用中”且无启用按钮，未启用卡显示启用按钮；点击启用卡内容后编辑弹窗打开，名称与 `2 / 50% / fixedRR 1R` 字段正确回填。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。Web 静态 release **`trade-web-20261204-strategy-cards-abacd76`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-strategy-badges-305c9a4`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `179db005c245b15b39e7350735084909bce5eb426141b6a899dc0250c4be8277`；双入口 index `607daf5356928dcf01379b26e4fdc472653ee2005c24c821ded2bb83a6ecb554`、JS `index-BHL8t4Wh.js` `6fe375445ece082de67f6d92c7d8bbd27c117f49181b3053e7d2b700c4138d0e`、CSS `index-xVBiNF9a.css` `63377e0a0be2942cdbef56bb336f41082ee4fa0acace623ac74dcef6ef847120` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。未执行真实开平仓、划转或撤保护单；因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-strategy-badges-305c9a4` 保留可回退；证据在忽略目录 `.integration-runtime/StrategyCardsDec4/`。

## 止盈策略移动标签样式与线上逻辑核对（2026-12-04，北京时间）

源码提交 **`305c9a4`** 已推送 GitHub `codex/integrated-ios`。止盈策略编辑弹窗的“移动到 xR”和“当前浮盈 −xR”行，为“一次”“持续”两个词增加文字底和 1px 边框（背景 `var(--bg-elevated)`、圆角 4px、字号 11px），其余布局不变。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。

**策略逻辑核对（只读）**：代码中 `fixedRR` 不是只移动一次。策略引擎每 10 秒运行，读取 1 分钟标记价 K 线最高／最低价，并与持仓期间持久化的 `last_extreme_price` 取更优极值；达到层级盈利 R 后先按 `extreme ± 1R` 计算止损并移动，之后 `trail_completed_fixed_rr_level` 每轮继续用最新极值推进，`_move_stop_loss` 仅在候选价优于当前止损至少一个 tick 且未越过现价时提交。减仓 50% 是开仓时预挂的 reduce-only 止盈算法单，达到 2R 触发。结论：用户描述的“2R 减仓 50%，并把止损移动到浮盈 −1R，按 1 分钟 K 线极值持续移动”与实现一致；首个止损移动可能比触发晚最多约 10 秒（引擎周期）。

**线上订单实测**：订单 73 为 ETHUSDT 空单，开仓 1603.71，初始止损 1628.51（R=24.80），策略快照为 `2R / 减仓 50% / fixedRR 1R`；交易所存在预挂止盈算法单：buy 1.017（50%）触发价 1554.11（2R），以及止损算法单 buy 2.035 触发价 1628.51。该单最新极值 1589.64（约 0.57R），标记价约 1590.82（约 0.52R），尚未达到 2R（1554.11），因此减仓与止损移动均未触发；`last_extreme_price` 在连续查询间继续更新，证明策略引擎正在运行。未做任何写操作或真实交易。

**发布**：Web 静态 release **`trade-web-20261204-strategy-badges-305c9a4`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-strategy-editor-cd25293`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `c0933d249e2ed9b8c8b7b2a63fab6ed7d25b645101de1db85c1e1446e8221977`；双入口 index `0e023366cf1603b8e375fc53e7cfe3286d6575016aa88751f3cf5808f4d77f15`、JS `index-BgqfhFYe.js` `142d6f61d9aa7d3264b89bd0bc0ea56c5fa9fdd809fc8dcd4bac69c53593c20a`、CSS `index-DyJfvc52.css` `28468913c87710fd66f932227787444b98edb7d75c6c770c66195e49b54a1591` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。旧 Web `trade-web-20261204-strategy-editor-cd25293` 保留可回退；证据在忽略目录 `.integration-runtime/StrategyBadgesDec4/`。

## 止盈策略新建/编辑弹窗发布（2026-12-04，北京时间）

源码提交 **`cd25293`** 已推送 GitHub `codex/integrated-ios`。账户页和交易面板的“止盈策略”列表弹窗不再跳回账户页内联编辑，而是叠加打开新的编辑弹窗，结构对齐 iOS：顶部可编辑策略名称、R 基准止损金额说明条、L1–L5 层级卡片（剩余仓位、盈利 R、减仓/不减仓、移动/不移动止损位、移动到 N R 一次或当前浮盈 −N R 持续）、添加层级和底部保存。校验沿用 iOS 口径并对齐后端限制：名称必填且≤100 字、盈利 R 严格递增、减仓为 0–100 整数且累计≤100%、fixedRR 大于 0、absoluteRR 大于 -1。原账户页内联编辑器和相关状态/样式已移除；保存、启用、删除后统一刷新策略列表并通知账户页更新启用名称。

**验证与发布**：本地浏览器打开账户页策略列表后新建，实测 R 说明显示当前止损金额 120 U，L1 默认盈利 1R/减仓 20%/剩余 100%，新增 L2 默认 2R/20%/剩余 80%，移动止损位后出现“移动到”“当前浮盈 −”两组单选项；通过拦截 `/v1/strategy/save` 核对载荷为 `name + levels[{profitRR,reducePosition,stopLossType,stopLossAbsoluteRR|stopLossRR}]`，保存后编辑弹窗关闭、列表保留，未向真实后端写入策略。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。Web 静态 release **`trade-web-20261204-strategy-editor-cd25293`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-settings-panel-3cbafe0`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `dc021edadee88609d32fd32bac9e8bc6215f9ada51f40a31e9d05d099028e59d`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `bba6bd8c9b42c7f1c625274e7b4ab3a7607ea14696ab568fd5193f909687017e`、JS `index-BrDvHYGn.js` `29863af96445c847dab4f2dac1302fac0cdeca9454ed9498800d602487ed7acb`、CSS `index-CZvK3oq2.css` `df83306fd44e9bd4226dd704e3ac11d70dcc5733a5f7ea50228fd7adf2887682` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。未执行真实开平仓、划转或撤保护单；因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-settings-panel-3cbafe0` 保留可回退；证据在忽略目录 `.integration-runtime/StrategyEditorDec4/`。

## 设置条大圆角底板与内部扁平修正（2026-12-04，北京时间）

源码提交 **`3cbafe0`** 已推送 GitHub `codex/integrated-ios`。修正上一版误把整条设置条底色和描边去掉的问题：横线／竖线设置条与做多／做空测量设置条都恢复外部大圆角矩形底板（`var(--bg-elevated)` 背景、1px 描边、5px 圆角、阴影，实测 computed `rgb(24,26,29)`、`1px`、`5px`），只移除内部每个按钮／文字块自己的圆角小底框；内部控件保持透明、无边框、无圆角，按钮和文字块之间用 1px 竖线分隔。两类设置条的文字与控件继续保持放大 30%（字号 12px、最小高度 31px、内边距 5/9px、按钮间距 0）。横竖线设置条图标 16px、线样 23px、色块 16px；测量设置条删除按钮图标 17px。

**验证与发布**：浏览器 DOM 实测横竖线设置条与外层测量设置条容器均有底色、描边、圆角和阴影，内部按钮背景透明、无内框，仅相邻控件间有 1px 左边框；测量文字块与按钮同高 31px、字号 12px。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。Web 静态 release **`trade-web-20261204-settings-panel-3cbafe0`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-measure-136-b0f8e51`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `4a0aa6e83f2551542faa6c12e50750821250a1f782124d36f0c08a38462c0d80`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `a4e6d3fac11cb15d8b72829b920bc327ba68d158b4a8bdc5a075c1a83711d069`、JS `index-BN3ERdbr.js` `6684c412d92639c544f31fcc63bf03557681b81f919e64e95b8f8095584ef887`、CSS `index-RaLiIxDD.css` `dc678cc0250e1ed9111446e0746241f9525bdfd8e23ecc75e3688caf49bbdbff` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。未执行真实开平仓、划转或撤保护单；因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-measure-136-b0f8e51` 保留可回退；证据在忽略目录 `.integration-runtime/SettingsPanelDec4/`。

## 测量工具上中下文字统一字号发布（2026-12-04，北京时间）

源码提交 **`b0f8e51`** 已推送 GitHub `codex/integrated-ios`。中间“入场 · RR · 盈亏”从 16px 缩小 15% 到 **13.6px**；上方止盈、下方止损两处价格标签由 8px 同步放大到 **13.6px**，并统一 `padding:3px 7px`、`line-height:1.4`，三处文字高度一致（实测均为 25px）。上方止盈标签改用 `bottom:calc(100% + 2px)` 定位，避免字号变大后压住止盈线。未改测量和划线计算逻辑。

**验证与发布**：浏览器探针实测中间与上下文字 computed 字号均为 13.6px、行高 19.04px、高度 25px，止盈标签与线的间距为 2px。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。Web 静态 release **`trade-web-20261204-measure-136-b0f8e51`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-measure-flat-962d95a`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `06e8f2f15f448cef93fb3eda7a248f304bc03ca2236af42a3d68a46bd6fb8379`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `618dae1624c679fc90fd2eaca453ec2456fb5dd7df40a3b579ba8bb7579a4754`、JS `index-D8Wlt9il.js` `6684c412d92639c544f31fcc63bf03557681b81f919e64e95b8f8095584ef887`、CSS `index-Bk_84NLv.css` `a8743faf41270a5486fd97e85865961351f99113f974a9895bdc66330c9da1c4` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。未执行真实开平仓、划转或撤保护单；因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-measure-flat-962d95a` 保留可回退；证据在忽略目录 `.integration-runtime/Measure136Dec4/`。

## 测量文字显隐与划线设置条扁平化发布（2026-12-04，北京时间）

源码提交 **`962d95a`** 已推送 GitHub `codex/integrated-ios`。做多／做空测量工具不再要求选中才显示开仓线的说明条：未选中时只保留中间“入场 · RR · 盈亏”一行，选中时同时显示止盈行、开仓行、止损行三处文字。划线工具设置条改为无容器底色、无描边、无圆角和无阴影，按钮之间只用 1px 竖线分隔；文字、按钮高度、内边距、图标、线样和色块整体放大 30%（字号 9→12px、按钮最小高度 24→31px、内边距 4/6→5/9px、图标 16px、线样 23px、色块 16px），下拉菜单下移避免被加高后的按钮遮挡。未改测量与划线计算逻辑。

**验证与发布**：本地 DOM 实测未选中测量工具时 `.position-tool-stats` 为 1 条、`.position-tool-line span` 为 0 条；选中划线的设置条容器 computed 背景透明、边框 0、阴影 none、按钮高 31px、字号 12px，按钮间左边框为 1px 分隔线。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。Web 静态 release **`trade-web-20261204-measure-flat-962d95a`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-stats-16px-e4f32e8`、`expectedBackend` 为 `integrated-quick-b7b2f8e`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `bf24b6c73684fde9b09289030013357ee4eb66b6e5e9c9719f88a7b466e06622`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `42e4e41071c28a98308bd373219fdd9c7c13cf4810008ae23663a61c94b23ede`、JS `index-CRT4hOsR.js` `6684c412d92639c544f31fcc63bf03557681b81f919e64e95b8f8095584ef887`、CSS `index-D79oQTCj.css` `8c2d87e2c94d5aeaf366f47228d70bb6fe5d37a67d8cf913bf520ba1e0e5a493` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。未执行真实开平仓、划转或撤保护单；因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-stats-16px-e4f32e8` 保留可回退；证据在忽略目录 `.integration-runtime/MeasureFlatDec4/`。

## 测量工具说明文字放大发布（2026-12-04，北京时间）

源码提交 **`e4f32e8`** 已推送 GitHub `codex/integrated-ios`。做多／做空测量工具放置并选中后，开仓线上方的说明条（入场价 · RR · 盈亏，`.position-tool-stats`）字号由 8px 放大一倍到 16px；止盈／止损行的价格标签仍保持 8px，未改布局、拖拽或计算逻辑。Computed 实测字号 16px、行高 22.4px、高度 28px。

**发布与并发处理**：首次发布被 Web 版本守卫拒绝，因为并发会话已上线 **`trade-web-20261204-grade-watch-b7b2f8e`** 与后端 **`integrated-quick-b7b2f8e`**。确认这两个提交均包含在本轮 HEAD `e4f32e8` 的祖先中后，基于当前 HEAD 重新打包，`expectedPrevious` 改为该 Web release、`expectedBackend` 改为该后端 release 再切换，未覆盖并发改动。Web 静态 release **`trade-web-20261204-stats-16px-e4f32e8`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；发布包 tar SHA-256 `b74f6685bb9aed036c03f66ad22436380e9d7ee8172b4782c991d4f2958f6465`。双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `5bab16df7626d2dc000c9e6c818cd4cf8b7c3802c996e2c765934a9a12c3f3ac`、JS `index-Dz3F-1Pr.js` `535efa392276043f12558ebf44aa4da679171498794cdddc63d80d615b473e94`、CSS `index-CRzS3iYy.css` `6205d50fd61c618864583cc27823164b61c41807ed027a43f51e9953aa4eecbb` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过；未执行真实开平仓、划转或撤保护单。因浏览器面板未展开，未做截图像素级验收。旧 Web `trade-web-20261204-grade-watch-b7b2f8e` 保留可回退；证据在忽略目录 `.integration-runtime/Stats16Dec4/`。

## 手动止盈线拖拽与盈亏口径修复发布（2026-12-04，北京时间）

源码提交 **`47a8079`** 已推送 GitHub `codex/integrated-ios`。K 线手动止盈线（暗橙 `manual-tp`）的左侧文字卡片改为可上下拖动：只允许多单向上、空单向下，拖动中实时预览新价格和盈亏，并以行情现价（与设置弹窗同一 `priceMap` 值）为边界，价格按价格轴精度取整；松手后恢复真实止盈线并弹出原“设置止盈”弹窗，预填拖动价格，继续保留只做 Maker／市价选择、现价方向和后端二次校验。弹窗确认后走既有止盈命令与幂等链路；取消或关闭不改变真实止盈。抽屉关闭时也能从 K 线打开该弹窗。未新增资金接口，未改自动平仓或止损逻辑。

**盈亏口径**：原后端手动止盈盈亏用本地 `order.open_price` 计算，而止损盈亏用交易所均价；持仓手动加仓后两者可能不同，导致 K 线数值小于平台。现改为交易所平均开仓价 `financials.average_price` × 交易所持仓数量 × 方向系数，本地开仓价仅兜底；前端兜底同步改为 `position_amount / current_price` 推导数量，避免按当前价折算名义价值造成的偏差。

**发布**：后端经 `quick_deploy.py` 快路径发布 **`integrated-quick-47a8079`**（同源提交 `47a8079e7e8bf378dd653025d61e4257a9bc9da5`，归档 SHA-256 `3f5d3097a3103917f8af9b544710f9cbf92368ecca190f4b4cf434e768f4ef20`，无新 migration，未替换 MySQL／Redis，部署前活动命令 pending／running／unknown 均 0）。Web 静态 release **`trade-web-20261204-tp-drag-47a8079`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-paint-sync-662c267`、`expectedBackend` 为 `integrated-quick-47a8079`，守卫实测匹配。发布包 tar SHA-256 `572304504bfcd8266947523e0581d5a61e7262682794cdd943e83d841f904adc`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `5ab4f28aba9a5f37a9e30a43cd33e4b0951099d2cfae76683259f1e877e0ac44`、JS `index-BW0AIkV4.js` `5b62d2aa3a26c715d0cb5ee031180c1e16cd7f5db37b81362a4f2519162f5890`、CSS `index-CCAdg7xO.css` `c878cc86ecbfec802d1203068bd3941eb16a1f7ef7af349b91ad7bab9cd41211` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。

**验证**：后端 `positions` 全套 216 项测试、`manage.py check`、`makemigrations --check` 通过，新增“交易所均价与本地开仓价不同”用例；前端 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过。本地浏览器注入多空持仓替身，实际拖卡验证：多单向下拖动被现价上边界卡住、空单向上拖动被现价下边界卡住，松手弹窗价格与拖动预览一致且方向校验通过；抽屉关闭时弹窗仍可打开；取消后止盈线恢复原值。未点击确认提交真实止盈，未执行真实开平仓、划转或撤保护单。因浏览器面板未展开，未做截图像素级验收。旧后端 `integrated-quick-b1ab7cd` 与旧 Web `trade-web-20261204-paint-sync-662c267` 保留可回退；证据在忽略目录 `.integration-runtime/TpDragDec4/`。

## 交易线标签绘制期同步修复发布（2026-12-04，北京时间）

源码提交 **`662c267`** 已推送 GitHub `codex/integrated-ios`。上一版把范围变化后的标签布局延后到微任务，但快速大幅拖动停手后仍会闪动：范围事件只覆盖逻辑视野变化，停手后的价格轴自动缩放、实时行情更新或画布重绘可能在**没有范围事件**的情况下继续改变纵向刻度，标签仍会停在旧坐标，下一次事件再跳回。仅靠事件驱动的微任务无法覆盖这些绘制。

**彻底修复**：给主蜡烛系列挂一个不绘制内容的 `ISeriesPrimitive`，在其 `paneViews` 渲染器的 `draw` 中调用交易层布局。该回调在图表完成价格刻度重算、正式画布绘制时执行，因此每一帧标签都使用本帧最终刻度；同时把容器宽度与标签条宽度缓存在 ref 中，`syncPositionLines` 与窗口缩放时更新，避免绘制期读 `offsetWidth` 触发回流。所有直接布局调用已收口到去重微任务，绘制回调作为最终兜底；交易和资金逻辑未改。

**验证与发布**：本地用强制逐帧绘制验证，连续 20 帧平移加变宽缩放，开仓标签与真实 `priceToCoordinate` 最大差 **0.00042px**，绘制回调每帧均被调用，无可视显隐抖动。Web 静态 release **`trade-web-20261204-paint-sync-662c267`** 已原子切换（双 flock＋逐文件哈希＋`nginx -t`＋`os.replace`）到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-label-sync-e29b3aa`、`expectedBackend` 为 `integrated-quick-b1ab7cd`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `fb85752bbdf7786e43c968d0ec86d89e658a62d8488520c15a79989ca21112e1`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `2f13d8c5a9379f7352eb416c7f6d83ad643015e5a78e0a9d5b22a3e61c46a50b`、JS `index-Bq2HngHN.js` `4a8f8dd163f6cd1b971d6b685e89a6763ae7331fd6bc98f5072632605e581a0b`、CSS `index-j6YNckaT.css` `7a2150f9997ce127900300856e34b09cbb85d09b0c13f3de46d40a2974ccba9c` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。本地 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过；真实鼠标快速拖动无法在无面板环境合成复现，未做截图像素级验收；未执行真实开平仓、划转或撤保护单。旧 Web `trade-web-20261204-label-sync-e29b3aa` 保留可回退；证据在忽略目录 `.integration-runtime/PaintSyncDec4/`。

## 交易线标签与价格刻度同步修复发布（2026-12-04，北京时间）

源码提交 **`e29b3aa`** 已推送 GitHub `codex/integrated-ios`。现象为拖动或缩放 K 线时，止盈止损等交易线的文字标签强烈闪烁，快速拖动尤甚。根因在图表库 `lightweight-charts` 的更新顺序：`setVisibleLogicalRange` 先在 `_recalculatePriceScaleImpl` 内调用 `visibleStrictRange()`，此时触发 `subscribeVisibleLogicalRangeChange`，但新价格刻度要到返回后才由 `_recalculatePriceRange` 应用；原代码在该事件里同步调用 `layoutPosLabels`，读到的 `priceToCoordinate` 始终是上一帧刻度，连续拖动时标签逐帧来回跳。之前“线先动、文字后动”也是同一时序问题（当时线由画布绘制、文字由 DOM 绘制）。

**修复**：新增去重的 `scheduleLayoutPosLabels`，在范围变化、缩放、价格轴拖动、主图/窗口尺寸变化时用 `queueMicrotask` 延后一次布局；微任务在本轮价格刻度重算和画布绘制结束后、浏览器正式绘制前执行，因此线与全部标签用最终刻度在同帧提交，不再使用旧坐标，也没有额外一帧延迟。数据刷新仍即时布局，交易和资金逻辑未改。

**验证与发布**：本地开发环境用真实 `priceToCoordinate` 做逐帧比对，连续 40 次平移加变宽缩放，开仓标签与真实坐标最大差 **0.00035px**，无显隐抖动。Web 静态 release **`trade-web-20261204-label-sync-e29b3aa`** 已原子切换（双 flock＋逐文件哈希＋`nginx -t`＋`os.replace`）到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-auto-chip-14067ce`、`expectedBackend` 为 `integrated-quick-b1ab7cd`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `a94062ea8c68fb0c885a4a42a10567b09b1c54d06e213197406c6dab85f48ad7`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `272947cca7f25e4e842a7ea8f3d3deaa3bc7df51d4a43ee0112234350991d9e3`、JS `index-CkNoKFSt.js` `3a49e79560410c214077e602841a70c31eb3f64afcafe9ccbd1bd13e64c3b0b2`、CSS `index-j6YNckaT.css` `7a2150f9997ce127900300856e34b09cbb85d09b0c13f3de46d40a2974ccba9c` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。线上注入持仓替身并连续滚轮缩放后，交易线 4 条与左侧标签 `top` 完全一致。本地 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过；因浏览器面板未展开，未做截图像素级验收；未执行真实开平仓、划转或撤保护单。旧 Web `trade-web-20261204-auto-chip-14067ce` 保留可回退；证据在忽略目录 `.integration-runtime/LabelSyncDec4/`。

## 自动缩放按钮灰色底与价格轴对齐发布（2026-12-04，北京时间）

源码提交 **`14067ce`** 已推送 GitHub `codex/integrated-ios`。用户要求 K 线右下角“自动”按钮未启动（手动缩放）时增加灰色底色，高度略降、长度略增，并让左边缘与上方价格轴的左侧分界线对齐。本次将 `.view-mode` 从 `right:6px` 改为 `left: calc(100% - var(--view-mode-axis-width, 70px))`，按钮 `style` 注入由 `chart.priceScale("right",0).width()` 维护的 `axisW`（未取到轴宽时回退 70px），缩放或窗口变化时随价格轴左线同步；高度 `28px→26px`、左右内边距 `10px→12px`（宽度 44px→48px）、圆角 `5px→4px`；未激活背景改为灰色 `color-mix(in srgb, var(--line) 42%, transparent)`，激活态仍为绿色 12% 底与绿色文字。无后端改动，资金行为未变。

**发布与验收**：Web 静态 release **`trade-web-20261204-auto-chip-14067ce`** 已原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-trade-line-layer-f6a780a`、`expectedBackend` 为 `integrated-quick-b1ab7cd`，守卫实测匹配，后端未切换。发布包 tar SHA-256 `7f405416c1183541c276dc0d14b69f0fddbadb3212353881dbfb02089f69c713`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `20301aa367645fd6634a077b08bd70662fad2c792e84061013a45c531a9b07a3`、JS `index-BnVMIsPI.js` `dc436fa1a3ee21d6986456882fdff3bcd9582327fa467a6511feb949720a9ab6`、CSS `index-j6YNckaT.css` `7a2150f9997ce127900300856e34b09cbb85d09b0c13f3de46d40a2974ccba9c` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。本地 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过；浏览器实测按钮 computed 高 26px、宽 48px、圆角 4px，未激活底色 `rgba(43,45,50,0.42)`、文字 `var(--muted)`；生产页价格轴 canvas 左缘 `434px`、按钮左缘 `435px`（1px 亚像素差），左缘与轴分界线对齐。因浏览器面板未展开，未做截图像素级验收；未执行真实开平仓、划转或撤保护单。旧 Web `trade-web-20261204-trade-line-layer-f6a780a` 保留可回退；证据在忽略目录 `.integration-runtime/AutoChipDec4/`。

## K 线交易价格线层级高于划线工具发布（2026-12-04，北京时间）

源码提交 **`f6a780a`** 已推送 GitHub `codex/integrated-ios`。用户要求 K 线上的止损、开仓、浮盈／浮亏、止盈线、开仓点线层级高于横线／竖线划线工具。原实现用 lightweight-charts `series.createPriceLine` 把价格线画在库 canvas 内，而横竖线是 `.position-tool-surface` 内的 DOM（`z-index:3`），所以价格线总被划线压住。本次把开仓、止损、浮盈／浮亏、止盈单、手动止盈与 maker 挂单价格线全部改为 DOM：新增 `.chart-trade-layer`（`position:absolute; inset:0; z-index:5; pointer-events:none`），作为 `.position-tool-surface` 首个子元素；线体 `.chart-trade-line`、右侧价格轴标签 `.chart-trade-axis-tag`、左侧信息条 `.pos-label` 都挂在其中，整体高于 `.chart-line-tool`（`z-index:3`），低于划线编辑器 `.chart-line-editor`（`z-index:8`）和菜单（`z-index:9`），编辑器与菜单仍可正常操作。线体右端按 `chart.priceScale("right",0).width()` 实时收进价格轴，轴标签底色与文字色沿用库的 NTSC 灰度对比规则；持仓或挂单更新、图表缩放、主题切换时统一经 `layoutPosLabels` 重算坐标。无后端改动，资金行为未变。

**发布与验收**：Web 静态 release **`trade-web-20261204-trade-line-layer-f6a780a`** 已原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；`expectedPrevious` 为 `trade-web-20261204-history-converge-b1ab7cd`、`expectedBackend` 为 `integrated-quick-b1ab7cd`，守卫切换前实测匹配，后端 release 未切换。发布包 tar SHA-256 `eba76823bb92c5dbe971aa8e4610e7ea7665feec9aec471f899e8c0009f90a60`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `323527e061f1e4553b35cacbce21afb88b7a3b161345aff01319887ad8d7afab`、JS `index-DzV98Rle.js` `654898fd65a15d13f1c164d68e018173061afdb33dd0df4624d4b32dc06add67`、CSS `index-BeBuXkbC.css` `c7fe41254506d3010a4e18510a7553e7a861f67b016f5a943b1777bbb9956fa4` 与本地构建逐字节一致，`/integrated/v1/health` 的 database／migrations／scheduler 均为 true。本地 `npm test`、`tsc -b`、`npm run build`、`git diff --check` 通过；浏览器内注入 K 线、持仓与挂单替身后实际渲染开仓／止损／浮盈／手动止盈线，手工绘制横线与竖线并与开仓线同坐标重叠，得 `.chart-trade-layer` computed `z-index:5`、`.chart-line-tool` `3`、`.chart-line-editor` `8`，交易线、左侧标签与轴标签全部可见。因浏览器面板未展开（`activate` 报“tab did not become visible”），未做截图像素级验收；未执行真实开平仓、划转或撤保护单。旧 Web `trade-web-20261204-history-converge-b1ab7cd` 保留可回退；证据在忽略目录 `.integration-runtime/TradeLineLayerDec4/`。

## 手动仓历史核对收敛（2026-12-04，北京时间）

源码提交 **`b1ab7cd`** 已推送 GitHub `codex/integrated-ios`。**47.80.22.243（首尔服务器）** 后端经 `quick_deploy.py` 快路径发布 **`integrated-quick-b1ab7cd`**（同源提交 `b1ab7cdaff7f2fc0abeae5b450790ac4dd8f37dc`，归档 SHA-256 `2d8ae59c2ce89d796dbc48528220feae957cbfdd63c64b0a75f7f42f84e9d239`，无新 migration、不备份数据库、MySQL／Redis 不替换）；切换前活动命令 pending／running／unknown 均 0，四应用容器 healthy，`/integrated/v1/health` 的 database／migrations／scheduler 全 true。Web 静态 release **`trade-web-20261204-history-converge-b1ab7cd`** 已原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261204-history-more-text-27da591`、`expectedBackend` 为 `integrated-quick-b1ab7cd`，守卫切换前实测匹配。**8.216.45.0（日本服务器）** 信号模块未变更，未部署任何信号代码到首尔。

**根因**：①`get_positions_history` 全局查询默认只覆盖最近约 7 天，旧手动仓平仓早已不在窗口；②原核对要求数量差 ≤25%，纳管后加仓／快照滞后（如 GENIUS 本地 3290 vs 交易所 5914）会被永久拒绝；③无失败终态与定时收敛，历史页每次打开都重试且永远显示“待核对”。

**修复口径（用户 2026-12-04 拍板“时间+价格为准，取交易所全额”）**：手动仓按平仓时间与开仓价核对，开仓价差 ≤2% 且平仓时间差 ≤5 分钟即接受，数量／盈亏／手续费／资金费按交易所完整生命周期分段取全额；保留 6 小时＋25% 数量的宽松档以容忍检测滞后；按币种对旧仓开 24／72／162 小时窗口回查（`get_user_trades` 带 `inst_id`，避开 7 天查询上限）；超过 90 天或多次失败标记 `settlement_status=failed` 终态并显示“无法核对”；失败按 10／30／120／360／1440 分钟退避；调度器每小时执行 `converge_pending_external_history`，不再依赖用户打开历史页。属报表核对，未改变开平仓、划转或保护单资金行为。

**验证**：本地 `positions` 全套 215 项、`trading.test_external_positions`＋`accounts.test_transfer_history_cache`＋`common.tests` 共 183 项、`manage.py check`、`makemigrations --check`、`git diff --check` 通过；前端 `npm test`、`tsc -b`、`npm run build` 通过，干净 worktree 构建与主树 dist 全哈希一致。线上收敛前 3 条待核对；执行收敛后 GENIUSUSDT（order 63，平仓 `2026-12-03 12:01:21 UTC`）由交易所分段落库：`realized_pnl=-85.4391`、`realized_fee=-0.81852060`、`realized_funding_fee=-0.99640827`、`position_amount=1414.35`，`settled_at=2026-12-03 20:16:37Z`；当前绑定代际可见的 28 条已平手动仓 `realized_pnl` 空值为 **0**。ZECUSDT（order 6）与 ADAUSDT（order 4）属旧绑定指纹 `d2c543df…`（当前无活动绑定、历史页不可见），不参与当前代际收敛。调度器“手动仓历史核对收敛”作业已注册并在 20:16:56Z 首次执行成功。发布包 tar SHA-256 `c57385b4ad44a1e8572ede645fd53cbb749dfbd422f56734f0b8a2f2b1e47118`；双入口 `https://ba.wow211.com/integrated/market/` 与 `https://47.80.22.243/integrated/market/` 的 index `8bf602af167a1c2cf70eb15bc5c3a3f0a55f2a876025de75a2cb13172ca8e82c`、JS `index-BbHvWNGx.js` `c4918c97eab7d2a15605bbc1120481488ef433d73d85083a4d011274aa503c1b`、CSS `index-DJFfYqWO.css` `fc78c07f0e4a084dd30d0a42efbc24a4cafe4ba318dd7e2d32615a863819beba` 与本地构建逐字节一致。内置浏览器结构快照确认新包已加载、页面正文无“待核对”；因浏览器面板未展开（`NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`），未做抽屉指针级截图验收。旧后端 `integrated-quick-751a9aa` 与旧 Web `trade-web-20261204-history-more-text-27da591` 保留可回退；证据在忽略目录 `.integration-runtime/ConvergeHistoryDec4/`。本轮未执行真实开平仓、划转或撤保护单。

## Web 持仓历史加载更多改为列表尾部纯文字（2026-12-04，北京时间）

源码提交 **`27da591`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261204-history-more-text-27da591`** 已原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261204-history-more-196ed97`、`expectedBackend` 为 `integrated-quick-751a9aa`，守卫切换前实测匹配。后端容器、Nginx 与 **8.216.45.0（日本服务器）** 信号模块未切换。

**内容**：按用户要求，把“已加载 X/Y 条”与“加载更多”从抽屉固定底栏移入滚动列表末尾，随列表滚动；二者均为纯文字，无边框、无底色、无按钮框，仅“加载更多”为绿色可点击文字并在悬停时下划线，请求中显示“加载中…”。列表滚到底自动加载保留。

**验证**：`npm test`、`npm run build`（干净分离 worktree `27da591` 构建与主树 dist 全哈希一致）、`git diff --check` 通过。发布包 tar SHA-256 `89cf9a2dbdd4eb64fa5c3dffe665b29b1a6d51549209008315d6db9f000179b6`；双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `3c131b487168ecb9ef709ab9d0c861d49bcae7fe7485273029a26abfe36dcd9b`、JS `index-D3rLF2Nt.js` `24b32a8419afb44cc1921b3ec9af5756813e05d6f9dc11d7fe274ccc6da1687a`、CSS `index-DJFfYqWO.css` `fc78c07f0e4a084dd30d0a42efbc24a4cafe4ba318dd7e2d32615a863819beba` 与本地构建逐字节一致。内置浏览器以 test@qq.com 实测（页面内注入模拟历史响应）：文字行为列表子节点、首屏在可视区外（footerTop 669.5 > listBottom 456.5），滚到底后出现并触发自动加载；按钮计算样式 `border 0px`、背景透明、绿色文字；从“已加载 10/70 条”无滚动点击“加载更多”后变“已加载 20/70 条”、卡片 10→20，滚到底自动加载把“已加载 10/20 条”更新为“已加载全部 20 条”。旧 Web `trade-web-20261204-history-more-196ed97` 保留可回退；证据在忽略目录 `.integration-runtime/HistoryMoreTextDec4/`。本轮未改动交易、资金与信号链路，未执行真实开平仓、划转或撤保护单。

## Web 持仓历史底栏加载更多（2026-12-04，北京时间）

源码提交 **`196ed97`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261204-history-more-196ed97`** 已原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261204-ema144-touch-751a9aa`、`expectedBackend` 为 `integrated-quick-751a9aa`，守卫切换前实测匹配。后端容器、Nginx 与 **8.216.45.0（日本服务器）** 信号模块未切换。

**内容**：交易抽屉历史页签在滚动列表下方新增固定底栏：左侧显示“已加载 X/Y 条”（全部加载后显示“已加载全部 Y 条”），右侧“加载更多”按钮（请求中显示“加载中…”并禁用）；列表仍保留滚到底自动加载，抽屉高度自由拖动后即使滚动不易触发也可用按钮翻页。后端核对：主账号近一周真实平仓 20 条，接口分页 10＋10 去重 20、`has_next` 正确，币安只读持仓历史同窗口同为 20 段且逐条对应（一天内 7、三天内 14、全部 70），非漏数或分页 bug。

**验证**：`npm test`（新增底栏文案与按钮契约）、`npm run build`（干净分离 worktree `196ed97` 构建与主树 dist 全哈希一致）、`git diff --check` 通过。发布包 tar SHA-256 `fa104060facf8ab09b8b93b23517eccb67f9b0ed494b40d03af52d8535b652e7`；双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `00f9b5500164efc1f7a1fef3519bebe825e017cb611420c0b77a7cb89887ceba`、JS `index-BF7rJiB6.js` `20e717077c18f98d8ff5754d0bead12b557ec78c8a606a45b43eb1f956796637`、CSS `index-C-YgxuCS.css` `17b871d04cd4861e2b9f858b8f4611fd3427b77d9a10942c61dcbe6e4b2bcb7a` 与本地构建逐字节一致。内置浏览器以 test@qq.com 在历史页签实测（页面内注入模拟历史响应，仅前端展示、不改后端数据）：全部筛选底栏“已加载 10/70 条”，切一周变“已加载 10/20 条”，点“加载更多”后卡片 20 条、底栏变“已加载全部 20 条”且按钮消失；底栏底缘与抽屉内容区底缘重合（313px）、高 25px、工具栏仍 43px、列表可滚动。test 账号真实历史为空，空态不显示底栏属预期。旧 Web `trade-web-20261204-ema144-touch-751a9aa` 保留可回退；证据在忽略目录 `.integration-runtime/HistoryMoreDec4/`。本轮未改动交易、资金与信号链路，未执行真实开平仓、划转或撤保护单。

## Web 持仓历史时间周期筛选（2026-12-04，北京时间）

源码提交 **`702ae1c`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261204-history-filter-702ae1c`** 已原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261204-tool-init-2bc3cd4`。发布期间并发会话将后端 `current` 从 `integrated-quick-2d8b3d0` 切到 `integrated-quick-702ae1c`，发布脚本按实测指针更新 `expectedBackend` 后重试，守卫切换前匹配。后端容器、Nginx 与 **8.216.45.0（日本服务器）** 信号模块未切换。

**内容**：交易抽屉历史页签工具栏右侧新增时间周期芯片“全部／一天内／三天／一周”，与 iOS 同源键 `all`／`day`／`three-days`／`week`；切换即重拉第一页（本地快照快路径＋按需交易所刷新），翻页沿用当前周期，旧周期仍在途的翻页回包按周期代际丢弃，避免串页。另修正独立“历史”页筛选芯片误用的 `1d`／`3d`／`1w` 键（后端只识别 day／three-days／week，旧键实际等同全部）为同一组正确键。工具栏高度保持 43px，窄屏芯片单行可横向滚动、不换行。

**验证**：`npm test`（`transactionDrawer.test.mjs` 更新为按筛选参数快路径、新增周期芯片与代际丢弃契约）、`npm run build`（干净分离 worktree `702ae1c` 构建，与主树 dist 全部文件哈希一致）、`git diff --check` 通过。发布包 tar SHA-256 `850eab48c2c73bb703e7cfd64e4d81fc9bca3e29f424b71b500951222d5d0945`。双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `aeaedef0d3341666b4b62d7c4520ad1203d77102bb7e0e9e15c2954531f6284f`、JS `index-h2taH76L.js` `b5d47fcef82c5736f6a5e9f036bd070213a138916b8c6138142e1e36c7444e5d`、CSS `index-DzfdWSYF.css` `6655f4d8fe7bb373c3a36ebbe0b700b931ccb788d5cce60706133bbc519258f1` 与本地构建逐字节一致。内置浏览器以 test@qq.com 实测：抽屉历史工具栏芯片右缘距栏右 10px、芯片高 22px、选中态深底白字加粗，工具栏在 持仓／委托／历史 三页签均为 43px；抽屉内 全部→一天内→一周→全部 对应 `filter=all`／`day`／`week`／`all` 请求均 200，独立历史页 全部／一天内／三天／一周 四键请求均 200。test 账号无历史仓位，空态属数据现状。旧 Web `trade-web-20261204-tool-init-2bc3cd4` 保留可回退；证据在忽略目录 `.integration-runtime/HistoryFilterDec4/`。本轮未改动交易、资金与信号链路，未执行真实开平仓、划转或撤保护单。

## Web 测量工具初始尺寸＝整窗高度 1/3（2026-12-04，北京时间）

源码提交 **`2bc3cd4`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261204-tool-init-2bc3cd4`** 已原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261202-dock-40bc3bc`、`expectedBackend` 为 `integrated-quick-2d8b3d0`，守卫指针切换前实测匹配。后端容器、Nginx 与 **8.216.45.0（日本服务器）** 信号模块未切换。

**内容**：做多／做空测量工具单击落点原先生成尺寸随周期漂移。根因有二：其一，单击判定要求按下与松开的时间、价格严格相等，鼠标 1px 抖动或按住期间行情跳动改变自动缩放价格窗都会落入拖拽分支，生成约 1 根 K 线的框（线上实测 5M 22.9px、1H 14.7px、1D 24.8px）；其二，价格轴默认上边距 20%＋下边距 10%，`getVisibleRange()` 价格跨度只对应窗高 70%，即使完美单击初始框高也仅整窗 23.2%。修复：按下即用主轴像素反算整窗价格跨度（`coordinateToPrice(0)` 与 `coordinateToPrice(窗高-1)` 之差），单向距离＝跨度/6，框高＝整窗 1/3；按下到松开位移 ≤4px 视为单击并直接采用按下时预建的初始框（超过 4px 才跟手拖拽）；边缘夹取改按整窗边界，靠近上下缘时框自动收缩保证完整可见；按下预览即显示最终尺寸。创建后的框仍按价格／时间锚定、随 K 线缩放与切周期联动，存储与渲染锚定未改。

**验证**：`npm test`（`klineChart.test.mjs` 契约更新为整窗像素映射、4px 容差与单击取值）、`npm run build`（干净分离 worktree `2bc3cd4` 构建，与主树 dist 全部文件哈希一致）、`git diff --check` 通过。双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `f2ce4227348142cb3d3900344f271217b086007536e76730ebb51d55444597c1`、JS `index-CjwQDXHA.js` `c6250f1ad4a3c5b91d585ab820cb2485dc422e101958781603e0e1bca5062d7b`、CSS `index-C_e1eZsi.css` `a70488a9c665ff2fdc1b5f3c3b3c1d7ba5cc4b55a88e913378aa6d4f5a6aec54` 与本地构建逐字节一致，发布包 tar SHA-256 `bc2c2c51e4c56c4d8845aa680f9476dedfa6eece6b94e1ee11799fcf53e89e71`。内置浏览器以 test@qq.com 在 15M BTC（窗高 281px）实测：纯单击框高 93.3px（0.332）、抖动 2px 仍为 93.3px、拖拽 40px 得 80px 跟手、靠近上缘单击 40px 且 boxTop=0 完整可见、价格轴可视区间缩半后同一工具 93.3→186.7px 而止盈价标签不变（价格锚定缩放联动），恢复自动缩放后回 93.3px；测试后已删除临时框并恢复自动缩放与 15M 周期。旧 Web `trade-web-20261202-dock-40bc3bc` 保留可回退；证据在忽略目录 `.integration-runtime/ToolInitDec4/`。本轮未改动交易、资金与信号链路，未执行真实开平仓、划转或撤保护单。

## 业务标的池 400＋衡量币排除＋日本磁盘满处置（2026-12-03，北京时间）

### 日本磁盘满根因与修复

日本 **8.216.45.0（日本服务器）** 磁盘 100% 满导致 Redis `MISCONF stop-writes`、market 心跳中断、发布门禁拦截。**根因**：K 线保留窗口只覆盖 MySQL 业务表，不覆盖 MySQL binlog；日本沿默认 30 天 binlog 保留（64 个文件约 63G，占 79G 盘），而首尔早已设 1 天。非 root 的 mysql 用户可用字节为 0（ext4 保留块死锁），先 `tune2fs -m 1 /dev/vda3` 释放保留块（可用 2580M），再 `SET PERSIST binlog_expire_logs_seconds=86400`＋PURGE 至 1 天前（binlog 降至约 1G，磁盘 19%），`redis-cli BGSAVE` 恢复，`docker restart tradetools-signal-market-1` 后采集恢复订阅 522。Docker 旧构建器缓存被磁盘满损坏，`--cache-from` 恢复失败，新增无缓存构建回退（`quick_deploy_signal_remote.py`）。

### 业务池 400＋衡量币排除发布

用户要求：池上限 200→400；排除 USDT 之类标准衡量币，目录不入库，存量数据清理。源码提交 **`3b8b28f`**（feat）＋**`dfc29be`**（fix，见下）已推送 GitHub `codex/integrated-ios`。首尔 **47.80.22.243（首尔服务器）** 后端经 `quick_deploy.py` 快路径发布 **`integrated-quick-3b8b28f`**→**`integrated-quick-dfc29be`**；日本信号模块经 `quick_deploy_signal.py` 发布 **`integrated-signal-dfc29be`**（同源提交，`server/` 与首尔零差异）。切换前活动命令 0、openPositions 2→3、pendingLimits 0；四应用容器健康，`/integrated/v1/health` database/migrations/scheduler 全 true。

**内容**：`market_stream/catalog.py` `BUSINESS_UNIVERSE_LIMIT=400`；新增 `MEASURE_BASES`／`is_measure_symbol()`，美元衡量币（USDC、FDUSD、TUSD、BUSD、DAI、USDP、USDE、USD1、PYUSD、USDD、GUSD、LUSD、FRAX、USTC、USDK、HUSD、OUSD、USDN、SUSD、MIM、DOLA、USDX、USD0、USR、DEUSD，含 1000 前缀捆绑识别）在目录三条返回路径直接过滤不入库；`business_universe` 池内排除衡量币（市值再大也排除）、取市值前 400；`TickersView` 搜索／分页按池过滤；`collector.daily_ranges` 只算池内；信号侧 `ema._scope_symbols("all")` 返回池、三条规则扫描与最近记录只在池内。存量清理 `retention.purge_measure_symbols()` 删 MarketSymbol／MarketCandle／MarketHistoryTask／PatternSignal／PatternScanState 并从自选剔除，绝不碰订单、持仓与资金表，挂入 collector 保留循环（每小时重试）与 `purge_all()`（每日，键 `measure_symbols`）。交易篮 `trading/constants.py` 移除 FRAXUSDT。

**极值修复（dfc29be）**：首轮验收发现每日顶部/底部极值一直为空——`collector.daily_ranges` 在异步事件循环里直接查市值快照，触发 `SynchronousOnlyOperation`，刷新持续被 defer；整个计算移入 `asyncio.to_thread` 后恢复。

**验证**：隔离 sqlite＋替身，目录/信号池 48 项、`signal_engine`（SIGNAL_MODULE_ONLY）75 项、`market_stream` 138 项（仅 2 项既有基线问题）、`trading` 全量 502 项全部通过；Django `check`、`makemigrations --check` 通过。只读验收：首尔目录 519（原 522 减 3 个衡量币）、池 400、ticker 视图池内 400、每日极值 400 且全部在池内（修复后 `asOf` 正常）、MarketSymbol/K线/任务/自选衡量币 0、交易篮 198 无衡量币；日本目录 519、池 400、`_scope_symbols("all")` 400、信号扫描池内 400、存量清理后衡量币目录 0／K 线 0／信号 0（首次撞锁超时，幂等重试成功）。旧 release 保留可回退；本轮未执行真实开平仓、划转或撤保护单。

源码提交 **`40bc3bc`** 已推送 GitHub `codex/integrated-ios`（首版 `00c5d0e` 上线后追加窄屏单行修复），Web 静态 release **`trade-web-20261202-dock-40bc3bc`** 原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261202-dock-00c5d0e`、`expectedBackend` 为 `integrated-quick-d84e162`，守卫指针切换前实测匹配（`current` → `integrated-quick-d84e162`）。后端容器、Nginx 与日本信号模块（8.216.45.0）未切换，未部署任何信号代码到首尔。

**内容**：`styles.css` 给 `.order-action` 加 `white-space: nowrap; min-width: 60px`，并把委托卡片与卡片表头的操作列最小宽度按断点由 104／96／96／84px 提到 128／122／122／112px，「取消／撤单」→「处理中…」不再折行也不再撑高行；`.positions-dock-topbar` 的 `min-height` 由 36px 改为 43px（等于持仓页签自然高度），`.positions-dock-body` 改用 `flex: 1 1 auto; min-height: 0` 取代写死的 `calc(100% - 36px)`；≤900px 断点去掉原来的两行布局（`flex-wrap: wrap`＋汇总行整宽），页签 `flex: none`、汇总与批量按钮改单行横向滚动并隐藏滚动条，三个页签在宽窄屏共用同一标题栏高度。仅样式，撤单／追单指令与资金链路零改动。

**验证**：`npm test`（含 `transactionDrawer.test.mjs` 新增标题栏 43px、主体弹性填充、按钮 nowrap＋60px 最小宽度、操作列宽与窄屏单行契约断言）、`npm run build`、`git diff --check` 通过。本地 127.0.0.1:8000＋5173（sqlite 隔离账号 mkverify，订单／历史 fetch 桩，视口 509×593）实测持仓／委托／历史标题栏高度恒为 `43/43/43/43`（切回持仓仍 43）；委托卡片按钮「取消」「追单」宽度各 60px、高度 23px，换成「处理中…」后宽度、高度与卡片行高 38px 均无变化，窄屏汇总区出现横向滚动。线上 `https://ba.wow211.com` 同视口实测三页签标题栏同为 43px 且不再变高；该会话未绑定 Binance API，委托列表返回「请先绑定 Binance API」，所以按钮文案切换只在本地桩数据上量测。双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `4c353a89377263e7b6249c7e960e143fe1df3c4912b63da3ed88ae476e186a9f`、CSS `index-C_e1eZsi.css` `a70488a9c665ff2fdc1b5f3c3b3c1d7ba5cc4b55a88e913378aa6d4f5a6aec54`、JS `index-BmkwoR-m.js` `107d9f5a146fc0e27a80062855472cfb5f6e49489f7ea3c0befaa728db7205fe`（沿用）与本地构建逐字节一致，发布包 tar SHA-256 `7dcd35085889cbc712e4414de101d4a7331ce4846fddd3f3b98bf7bdb53e9b7a`。回退链 `trade-web-20261202-dock-00c5d0e` → `trade-web-20261202-maker-4217e41`；证据在忽略目录 `.integration-runtime/DockWebDec2/`、`.integration-runtime/DockWeb2Dec2/`。

## Web K 线 Maker 挂单线发布（2026-12-02，北京时间）

源码提交 **`4217e41`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261202-maker-4217e41`** 原子切换（双 flock＋逐文件哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261202-auth-d84e162`、`expectedBackend` 为 `integrated-quick-d84e162`，守卫指针切换前实测匹配。后端容器、Nginx 与日本信号模块未切换。

**内容**：K 线复用持仓价格线图层显示未成交 Maker 挂单——过滤当前币种 `order_kind==="maker"`＋`status===0`＋有委托价，按 `limit_price` 画虚线，标签 `maker 做多|做空 <委托金额>`（`position_amount`，数量×委托价、两位去尾零），多绿 `#00A88F`／空红 `#F63C55`，价格轴显示委托价；合成在持仓块之外，无持仓也出线，成交／撤单后随 5 秒轮询自动清线。纯显示，不改委托、撤单、追单与资金链路。

**验证**：`npm test`（含 `klineChart.test.mjs` 新增 maker 函数体级契约：持仓块外合成／双色／金额两位／轮询过滤／axisLabel）、`npm run build`、`git diff --check` 通过。本地 127.0.0.1:8000＋5173（sqlite 隔离账号 mkverify，行情／持仓／订单 fetch 桩）实测：无持仓下渲出「maker 做空 1180」（红）与「maker 做多 950」（绿，价格出视野时按既有机制隐藏），`status=1` 已成交单不画线；把订单置空模拟成交后下一轮轮询标签全部清除。双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `c852c0599e3d74a94a41e491b97924b5419392caa47b9088f4d0f5299bdca5c9`、JS `index-Til42S_-.js` `107d9f5a146fc0e27a80062855472cfb5f6e49489f7ea3c0befaa728db7205fe`、CSS `index-BC6Mzzeh.css` `16f369138bd5572e33af58558da74b167f9ef3317e1eaabf74015b80c0c5a4dd`（沿用）与本地构建逐字节一致，线上 JS 内确认含 `maker ${...做多...做空}` 模板与 `order_kind===\`maker\`&&String(t.status)===\`0\`` 过滤；发布包 tar SHA-256 `8b7df642bf76566389f196de94fee051461f1fefad3d9f780730abbb6709d867`。旧 Web `trade-web-20261202-auth-d84e162` 保留可回退；证据在忽略目录 `.integration-runtime/MakerLineWebDec2/`。已知边界：挂单线数据源为订单列表第一页（20 条），超出页深的陈旧挂单不显示；本轮未提交任何真实委托。

## Web 与后端登录态保活修复发布（2026-12-02，北京时间）

源码提交 **`d84e162`**（`fix(auth): keep session through refresh rotation races`）已推送 GitHub `codex/integrated-ios`。**47.80.22.243（首尔服务器）** 后端经 `quick_deploy.py` 快路径发布为 **`integrated-quick-d84e162`**（同源提交 `d84e1621292a571268f391533e1d6c253f731409`，无新 migration、不备份数据库、MySQL／Redis 不替换），`/opt/trade-tools-integrated/current` 已指向该版本；发布前活动命令 pending／running／unknown 均 0、openPositions 5、pendingLimits 0，四应用容器已切换，健康检查 database／migrations／scheduler 全 true，调度心跳 `2026-12-02T12:58:43Z`。Web 静态 release **`trade-web-20261202-auth-d84e162`** 原子切换（双 flock＋逐文件哈希校验＋两次 `nginx -t`＋`os.replace`）到 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为 `trade-web-20261202-kdj-06b4264`、`expectedBackend` 为 `integrated-quick-d84e162`，守卫指针切换前实测匹配。**8.216.45.0（日本服务器）** 信号模块与 Nginx 未变更，未部署任何信号代码到首尔。

**内容**：修复“登录状态总是退出”。根因是访问令牌 15 分钟到期时多路并发 `/auth/refresh` 触发轮换黑名单竞态，输家的 401 响应会下发删 Cookie 指令，把赢家刚续上的共享 HttpOnly 刷新 Cookie 一并抹掉，导致整浏览器硬登出；生产日志 72 小时内 84 次刷新出现 5 次连续 401 后紧跟重新登录。后端 `RefreshAccessTokenView` 对“令牌已被其他窗口轮换”只返回 401 且不清 Cookie；前端 `account.ts` 刷新改单飞共用一次请求、401 后 800ms 重试一次，并仅在确认 401 时才清本地访问令牌。免登录时长本身不变（刷新令牌 14 天且每次使用自动续期，已覆盖 3 天要求）。

**验证**：隔离 sqlite 下 `manage.py test users` 26 项全过，含新增轮换竞态用例（重放旧 Cookie 返回 401 且响应不含 `Set-Cookie`，换用新 Cookie 仍可 200 续期）与登出重放补断言；`npm test` 全套（含新增 `authRefresh.test.mjs` 契约）、`npm run build`、`git diff --check` 通过。线上 47.80.22.243（首尔服务器）以生产账号走 `https://ba.wow211.com/integrated/api/auth/*` 实测同一链路：登录 200 拿到 `integrated_refresh`，首次刷新 200 得到新 Cookie，重放旧 Cookie 返回 `{"code":401,"message":"登录状态已在其他窗口刷新"}` 且响应头 `Set-Cookie` 数量为 0，再用新 Cookie 刷新返回 200。内置浏览器在 `https://ba.wow211.com/integrated/market/` 把 `trade-web.access-token` 置为无效值后强制不用缓存重载，`performance.getEntriesByType("resource")` 统计本次加载 `/auth/refresh` 仅 1 次、`/auth/me` 两次（先 401 后 200），访问令牌被重新写回且页面停留在市场观察台未跳登录。双入口 `index.html` `80cc6d824430d14dbd7d8ec43b30736a938128a73bf2df4d11c3ceebbdc47b5e`、JS `index-eQl1X6W7.js` `f405de5400e411c1f650158b541d91d1fa51f30a1a6750ac7eac0610673aee23`、CSS `index-BC6Mzzeh.css` `16f369138bd5572e33af58558da74b167f9ef3317e1eaabf74015b80c0c5a4dd`（沿用上一版）与本地构建逐字节一致；发布包 tar SHA-256 `e577f5e4ffba3d229ac5f8fe5bfdedbc9b4b310068fae02c983898b95ae7af3c`。旧 Web `trade-web-20261202-kdj-06b4264` 与旧后端 `integrated-quick-06b4264` 保留可回退；证据在忽略目录 `.integration-runtime/AuthWebDec2/`。本轮未执行真实开平仓、划转或撤保护单，登出、密码重置与令牌时长语义不变。

## Web KDJ 指标附图＋后端 Maker 实时市价发布（2026-12-02，北京时间）

源码提交 **`485007e`**（后端 Maker 实时市价）＋**`06b4264`**（Web KDJ 附图）已推送 GitHub `codex/integrated-ios`。**47.80.22.243（首尔服务器）** 后端经 `quick_deploy.py` 快路径发布为 **`integrated-quick-06b4264`**（同源提交 `06b4264`，无新 migration、不备份数据库、MySQL／Redis 不替换），`/opt/trade-tools-integrated/current` 已指向该版本；Web 静态 release **`trade-web-20261202-kdj-06b4264`** 原子切换（flock＋哈希校验＋`nginx -t`＋`os.replace`）到 `/opt/trade-tools-integrated/web/integrated/market`，`expectedPrevious` 为并发会话的 `trade-web-20261202-line-tool-aa3737d`、`expectedBackend` 为 `integrated-quick-06b4264`，守卫指针实时匹配。日本信号模块未变更。

**内容**：KDJ 副图算法对齐 iOS `advanceKDJ`（周期 9／K 平滑 3／D 平滑 3，RSV 平盘取 0，K/D 以 50 起步平滑，J=3K−2D，固定 0–100 轴，K 绿／D 蓝／J 紫，warmup 前 8 根为空），工具条新增 KDJ 开关、指标设置新增 KDJ 页签，自适应高度改 70/12/12/12；后端 `MakerOpenStatusView` 两处 PENDING_MAKER 分支的 `market_price` 改取 `binance_get_cached_last_prices()` 实时 Last Price，取不到回退快照价。均为显示口径，交易命令与资金链路零改动。

**验证**：`npm test`（KDJ 系列／附图布线／开关／设置页签契约＋递推与 warmup 断言）、`npm run build`、`git diff --check` 通过；后端隔离 sqlite＋交易所替身 `trading.tests` 159 项通过。本地 sqlite＋行情桩与线上真实 BTC/USDT 均实测：KDJ 附图三线绘制（线上 `KDJ(9,3,3) K 56.84 D 52.99 J 64.52`）、开关折叠附图高度归零且图例隐藏、设置页签周期／平滑／三色齐全。切换前活动命令 pending／running／unknown 均 0、openPositions 5、pendingLimits 0；四容器 healthy，`/integrated/v1/health` database／migrations／scheduler 全 true。双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `45dd3c36941690bda992d613d49a25e9d1feeac419536b62fa137796b7976d45`、JS `index-DtgQ4Dw0.js` `224f294d7ea8573feb8a91e5a8a2db49ffe37e771b593c6da09f8a5b03878b58`、CSS `index-BC6Mzzeh.css` `16f369138bd5572e33af58558da74b167f9ef3317e1eaabf74015b80c0c5a4dd` 与本地构建逐字节一致；发布包 tar SHA-256 `c902a5979703ca055525c788a7c1d3f5aec3505109a3f98208f7474437648b86`。线上 api 容器 `/app/trading/views.py` `live_market_price` 命中 4 处，确认 Maker 实时市价在线。旧 Web `trade-web-20261202-line-tool-aa3737d`、旧后端 `integrated-quick-3ee1fad` 保留可回退；证据在忽略目录 `.integration-runtime/KdjWebDec2/`。本轮未执行真实开平仓、划转或撤保护单。

## Web 划线工具切换误生成划线修复发布（2026-12-02，北京时间）

源码提交 **`aa3737d`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261202-line-tool-aa3737d`** 已原子切换（flock＋哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。根因：`PositionToolOverlay` 的 pointerdown 监听挂在 window 上，选中工具后点击另一工具按钮，按钮坐标被外推成图表数据点，切换瞬间生成上一个工具的测量框／横线。修复按 K 线主图矩形做几何包含判定：区域内按下才绘制，工具按钮自身按下放行给切换逻辑，其他区域按下取消工具选中；测量拖拽在区域外松手同样取消。后端容器、Nginx 与日本信号模块未切换，后端沿用 `integrated-quick-3ee1fad`。

**验证**：`npm test`（新增 `inSurface`、`.position-tool-trigger` 豁免与区域外取消契约断言）、`npm run build`、`git diff --check` 通过。本地隔离 sqlite＋行情 fetch 桩（`{code:200,data}` 信封）下内置浏览器实测五场景：选中多头后切横线无残留框（drawings=0）、K 线区单击生成横线并自动退出工具、选中工具点导航后 `aria-pressed` 归 false 且不出图、区域内真实 down→up 生成测量框落库 1 条后自动退出、多头切空头按钮互斥不冒线；测试产物 localStorage 已清理。双入口 `https://ba.wow211.com` 与 `https://47.80.22.243` 的 index `b87e83989a6e992403415ac73fb8f5b8351956afc0d15ec2cb088a66e97125f0`、JS `index-a7eUNfKi.js` `9ef6fc93e28f20317ffd3107471bb878cb5eca74222af2e70becb40b10f2f996`、CSS `index-BC6Mzzeh.css` `16f369138bd5572e33af58558da74b167f9ef3317e1eaabf74015b80c0c5a4dd` 与本地构建逐字节一致。发布包 tar SHA-256 `67d1c12428fd5aec5c66084374e05da348d1c690baca84fa38cdfd471bb31372`。旧 Web `trade-web-20261202-signal-3day-d5f4666` 保留可回退；证据在忽略目录 `.integration-runtime/LineToolGuardDec2/`。本轮未执行真实挂单，交易与资金链路零改动；`server/trading/views.py` 的 Maker 状态实时市价改动原留本地，已于本轮随 KDJ 发布上线（见本页顶部 `integrated-quick-06b4264`）。

## 后端开仓入口守卫有限等待修复（2026-12-02，北京时间）

功能提交 **`493cc31`** 已推送 GitHub `codex/integrated-ios`，后端 release **`integrated-quick-493cc31`** 已部署到 **47.80.22.243（首尔服务器）**。根因：用户单次 HYPE 市价开仓（13:35:20）被入口守卫判 `FAILED`「请求处理中，请勿重复提交」，无开仓请求记录、无交易所委托、无 maker 弹窗；当时并无第二笔开仓命令，持锁者为后台例行维护（保护恢复／缺单复核／策略止盈／回执刷新共用账户活动锁）。原 [entry_guard.py](../server/trading/entry_guard.py) 对账户活动锁非阻塞取锁，撞见瞬时持锁即误杀单次正常开仓。修复：`distributed_cache_lock`／`trading_activity_lock` 新增 `blocking_timeout`（默认 0 保持原非阻塞），入口守卫对账户活动锁有限等待 `ENTRY_ACTIVITY_LOCK_WAIT_SECONDS`=3 秒再判定；按币种提交锁保持非阻塞，同币种重复提交仍立即拦截，其余调用方语义不变。无新增迁移，不动 Nginx、Web 与日本信号模块。

**验证**：隔离 sqlite `trading` 全套 502 项通过（含新增有限等待瞬时释放取锁成功、持续持锁超时拒绝、同币种重复提交立即拒绝三例）。本地无 Redis/docker，改在首尔 api 容器内以独立 db15＋临时键验证 redis-py 有限阻塞取锁原语：瞬时持锁 0.3 秒后取锁成功、持续持锁按 0.3 秒超时拒绝，临时键已清理，不碰生产 db0。为避开并发会话瞬时脏在 `493cc31` 干净 worktree 执行快速部署；部署前 pending／running／unknown 均 0、openPositions 5，四应用健康检查通过，MySQL／Redis 未替换。线上 api 只读核验：`ENTRY_ACTIVITY_LOCK_WAIT_SECONDS`=3、守卫源码含有限等待、提交锁仍非阻塞。旧后端 `integrated-quick-3ee1fad` 保留可回退。**口径**：仅改锁竞争判定等待，不改任何资金／保护／下单语义；等待超时仍拒绝并保留原文案。本轮未执行真实开平仓。

## Web 信号列表前端 3 天保留补齐发布（2026-12-02，北京时间）

源码提交 **`d5f4666`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261202-signal-3day-d5f4666`** 已原子切换（flock＋哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。根因：后端窗口改 3 天后 Web 仍空白，前端 `signals.ts` 独立持有 4 小时 `RECENT_SIGNAL_WINDOW_MS`，`SignalMarketRail.tsx` 用 `signalsWithinFourHours` 把后端 3 天数据二次截回 4 小时，配置标的信号全部超窗时列表为空。本次把前端列表窗口同步为 3 天，函数改名并参数化为 `signalsWithinRetentionWindow(rows, now, windowMs = RECENT_SIGNAL_WINDOW_MS)`；列表与观察列表计数用默认 3 天，浏览器新信号通知 `fetchScopedSignals` 显式传 `NOTIFY_FRESH_WINDOW_MS`（4 小时）保持原预过滤不刷屏。后端容器、Nginx 与日本信号模块未切换，后端沿用 `integrated-quick-3ee1fad`。

**验证**：`npm test`（`signals.test.ts` 边界改 3 天）、`npm run build`（tsc）、`git diff --check` 通过。为避开并发会话瞬时弄脏与 dist 污染，在 `d5f4666` 上建干净分离 worktree（软链 node_modules）构建，产物 JS `index-CvmNRhMh.js` 与主树构建一致。发布包 tar SHA-256 `57798991fca4b011c5a755645aab05e08de72df50ac593ff9c0ad791d31d840e` 传输前后一致；线上 `https://47.80.22.243/integrated/market/` 的 index 引用 `index-CvmNRhMh.js`，JS 哈希 `b36e52e51a443bb7b81a63a294b31ad9eca8662bf0093d5dcab1471b4894f692`、CSS `16f369138bd5572e33af58558da74b167f9ef3317e1eaabf74015b80c0c5a4dd` 与本地构建逐字节一致。经首尔公网反代实证 `/integrated/v1/signal/list?interval=1h` 返回 111 条、最老 **2.828 天**，落在新 3 天窗口内。旧 Web `trade-web-20261202-pricecard-restore-aec5d60` 保留可回退；证据在忽略目录 `.integration-runtime/Signal3DayDec2/`。信号栏实际渲染条数仍取决于登录账号配置的扫描标的，本轮未执行真实开平仓。

## 信号列表保留窗口 4 小时改 3 天发布（2026-12-02，北京时间）

功能提交 **`5e8015f`** 已推送 GitHub `codex/integrated-ios`，日本独立信号 release **`integrated-signal-5e8015f`** 已部署到 **8.216.45.0（日本服务器）**。根因：`signal_engine/ema.py` 的 `RECENT_SIGNAL_WINDOW_MS` 写死 4 小时，列表三源（EMA 多头回踩缓存、翻多回踩EMA144 与 MACD 反转的 DB 记录）共用此窗口做截止过滤，条目触发 4 小时即淡出。形态/MACD 信号记录按 flip 身份持久累积、每日保留清理只删 K 线／图表报告／账户流水而不删信号，数据一直在，仅被窗口挡住。本次把窗口改为 3 天（`3*24*60*60*1000`），一处常量三源共用，并同步硬编码 4h 的边界回归测试为 3 天；无新增迁移。

**验证**：`SIGNAL_MODULE_ONLY=true` 隔离 sqlite 下 `signal_engine` 全套 73 项通过。为避开并发会话瞬时弄脏触发 porcelain 门禁，在 `5e8015f` 上建干净分离 worktree（复制忽略的 0600 日本凭证）执行 `quick_deploy_signal.py`，完成后清理 worktree 与凭证副本。经首尔公网反代实证：`https://47.80.22.243/integrated/v1/signal/list?interval=1h` 返回 code 200、75 条，最老条目 **2.871 天**（修复前最多约 0.167 天＝4 小时），`/integrated/v1/health` 的 database／migrations／scheduler 全 true。MySQL／Redis 容器保留，首尔交易后端与 Web 静态未切换。**口径说明**：翻多回踩EMA144／MACD 反转改后所有周期完整保留 3 天；EMA 多头回踩是“每币种最新一条”的状态扫描，只查最近约 222 根 K 线，1h／4h／1d 扫描窗口远超 3 天故满 3 天，15m 扫描窗口仅约 2.3 天故最多约 2.3 天，本轮未加宽该周期扫描窗口。旧信号 release 保留可回退；未执行真实开平仓。

## Web 右侧价格卡片恢复两行布局发布（2026-12-02，北京时间）

源码提交 **`aec5d60`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261202-pricecard-restore-aec5d60`** 已原子切换（flock＋哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。上一版单行价格卡片格式错乱，恢复为改版前两行：第一行币名左、星标右（space-between），第二行左侧大号价格（`clamp(18px,1.8vw,26px)`）、右侧涨跌竖向两行右对齐（`flex-direction: column`）；22px 卡片间距、单页堆叠、列宽 280px 与其余模块不变。后端容器、Nginx 与日本信号模块未切换，后端沿用 `integrated-quick-3ee1fad`。

**验证**：`npm test`（`klineChart.test.mjs` 契约同步回两行断言）、`npm run build`、`git diff --check` 通过。发布包 tar SHA-256 `11b679ecb2d3564c05cf0466ab53213d964a24985cc645610059a7a8d383132c` 传输前后一致；线上 index `67042be7cbd5d4fb8be079921a2c25df285c993ddb16da7254accf0905cc4d68`、JS `b796aba9d9a732006d7de2c6082cc1ec64c29c3ced3408ee52b476272fb064df`、CSS `16f369138bd5572e33af58558da74b167f9ef3317e1eaabf74015b80c0c5a4dd`，`ba.wow211.com` 与 `https://47.80.22.243/integrated/market` 双入口 `?cb=` 哈希与本地构建逐字节一致；health database／migrations／scheduler 全 true。内置浏览器合成 DOM 量测确认 `.price-card-heading` space-between／center、`.price-card-top` flex space-between、`.price-card-change` flex-direction column／align flex-end、价格字号回到 24px、卡片 margin-bottom 22px。旧 Web `trade-web-20261202-dock-breakeven-39f03bf` 保留可回退；证据在忽略目录 `.integration-runtime/PriceCardRestoreDec2/`。未改动任何交易、资金与信号链路。

## Web 持仓列合并与一键保本发布（2026-12-02，北京时间）

源码提交 **`39f03bf`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261202-dock-breakeven-39f03bf`** 已原子切换（flock＋哈希校验＋`nginx -t`＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。持仓抽屉：选中币种整行浅绿底、盈亏汇总与批量按钮加高至 34px／字号 12px、“仓位/保证金”“开仓价/现价”斜杠合并、止盈后新增“保本”列（一键保本弹窗沿用 iOS 同源 `break-even` 命令与 `/v1/position/break-even-stop`，含手续费保本在浮盈不足覆盖手续费时禁用）。后端容器、Nginx 与日本信号模块未切换，后端沿用 `integrated-quick-3ee1fad`。

**验证**：`npm test`（`transactionDrawer.test.mjs` 新增合并表头／is-selected／break-even 契约）、`npm run build`、`git diff --check` 通过。发布包 tar SHA-256 `d195ee277f3ee6f41c997ddd2439518e2d719f05ed02f0f60fe7b6321b26876d` 传输前后一致；线上 index `a5799095bab0d174f972c8e899b330517451ca6bfecd60fc204ff9893806e534`、JS `0acaa40b260c0a462b967c9367346c146f77f5164511cdbfff58428f42109783`、CSS `25eb2978b35df48204df054cda5fd1ababc250ac3fcce53e5c25a664b139b585`，`ba.wow211.com` 与 `https://47.80.22.243/integrated/market` 双入口 `?cb=` 哈希与本地构建逐字节一致；health database／migrations／scheduler 全 true。发布后复查软链仍指向新 release。内置浏览器合成 DOM 量测：桌面 9 列／窄屏 7 列且隐藏“手续费”“市价止损”，汇总框与批量按钮 34px、盈亏与页签同为 12px，选中行绿底 `color(srgb 0 0.66 0.56 / 0.14)`、普通行透明，保本弹窗样式解析正常。旧 Web `trade-web-20261202-insight-stack-fc2e451` 保留可回退；证据在忽略目录 `.integration-runtime/DockBreakEvenDec2/`。test 账号无活动持仓，保本命令实单提交留待用户实仓验收，本轮未执行真实开平仓或挂单。

## 后端移除全局两笔持仓上限（2026-12-02，北京时间）

按用户要求移除“同时最多两笔持仓”的全局开仓笔数上限。功能提交 **`6a32f72`** 已推送 GitHub `codex/integrated-ios`，配套后端 **`integrated-quick-3ee1fad`**（同源提交 `3ee1fad`，含 `6a32f72` 及并发会话已推送的 Web／文档提交）已部署到 **47.80.22.243（首尔服务器）**。删除 `trading/constants.py` 的 `MAX_CONCURRENT_POSITIONS` 常量、`check_duplicate_order` 中本地兜底计数与交易所持仓＋增险挂单计数两处拦截，以及随之失效的 `_pending_order_increases_risk` 辅助函数；**保留不变**：同币种去重（同一交易对仅 1 单）、首仓资金预检、交易所对账失败时的保守拦截。无新增迁移，不动 Nginx 与日本信号模块。

**验证**：隔离 sqlite＋交易所替身 `trading.tests` 全套 122 项通过（`ConcurrentPositionEntryTests` 改为断言跨币种多持仓不再阻止开新仓）。为避开并发会话瞬时弄脏触发 porcelain 门禁，在 `3ee1fad` 上建干净分离 worktree 执行快速部署；部署前 activityBefore 的 pending／running／unknown 均为 0、openPositions 4，四个应用容器健康检查通过，MySQL／Redis 容器未替换，`/integrated/v1/health` 的 database／migrations／scheduler 全 true。线上 api 容器只读核验：`hasattr(constants, "MAX_CONCURRENT_POSITIONS")` 为 False、`check_duplicate_order` 源码不含“同时持仓上限”文案、`_pending_order_increases_risk` 已不存在。旧后端 `integrated-quick-04cceb6` 保留可回退。**风险口径**：原两笔上限把“最坏情况同时止损＝2×止损额”约束在 5×资金缓冲可吸收范围内；移除后同时持仓总笔数不再受全局约束，极端行情下多仓同时止损的总敞口可能超出该缓冲设计，同币种去重与资金预检仍在。本轮未执行真实开平仓。

## Web 手动止盈去紫改绿／暗橙上线复核（2026-12-02，北京时间）

止盈配色与悬停下划线改动（提交 **`fc2e451`** 的一部分）已推送 GitHub `codex/integrated-ios`，并随并发会话的同源 release **`trade-web-20261202-insight-stack-fc2e451`** 上线 **47.80.22.243（首尔服务器）**：本地重新 `npm test`＋`npm run build` 后与线上产物逐字节一致，故未再切换软链、未新建 release 目录。线上复核（`?cb=` 破缓存）：`ba.wow211.com/integrated/market` 与 `https://47.80.22.243/integrated/market` 双入口 index `068d775b24466885cd7cb76ab3b8105d5eda76b16c7e210e7ab1b5e9e60cd158`、JS `9dc0f7281195b2a56e7d2d53982619ca264967c81ab0eab8aecc8d67d2d5609b`、CSS `9c2b3b844a25c2e5ef476bd80adc78c4dc9a9ff5c05b3842e9fdb76459a527fc`，与本地 `dist` 三哈希完全相同。后端容器、Nginx 与日本信号模块未切换；test 账号无活动持仓，弹窗提单与暗橙止盈线仍以用户实仓验收，本轮未执行真实开平仓或挂单。

## Web 右侧盘面单页堆叠布局发布（2026-12-02，北京时间）

源码提交 **`fc2e451`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261202-insight-stack-fc2e451`** 已原子切换（`ln -sfn` 绝对路径＋`os.replace`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。右侧面板删除盘面／交易双切页，改为单页堆叠：价格卡片独立置顶（币名、收藏星标、价格、涨跌一行显示）、交易模块整卡、剩余盘面信息（短线情绪／动能状态／关键位置）整卡、合约分析助手按钮收尾；面板列宽 238→280px（≤1180px 窄屏 205→250px），K 线区相应略缩。同批纳入并发会话已完成的手动止盈线改暗橙 `#D97706` 与持仓抽屉止盈单元格盈亏展示。后端容器、Nginx 与日本信号模块未切换。

**验证**：`npm test`（`tradePanel.test.mjs`／`klineChart.test.mjs` 契约同步为单页堆叠与一行价格卡片）、`npm run build`、`git diff --check` 通过。发布包 tar SHA-256 `ecf79d2ccad643c9e2fd477d1502ef936beeacf593b4c1d43da937acad7a9feb`；线上 index `068d775b24466885cd7cb76ab3b8105d5eda76b16c7e210e7ab1b5e9e60cd158`、JS `9dc0f7281195b2a56e7d2d53982619ca264967c81ab0eab8aecc8d67d2d5609b`、CSS `9c2b3b844a25c2e5ef476bd80adc78c4dc9a9ff5c05b3842e9fdb76459a527fc`，`ba.wow211.com` 与 `https://47.80.22.243/integrated/market` 双入口 `?cb=` 哈希与本地构建逐字节一致。内置浏览器以 test@qq.com 实测线上 DOM：面板顺序为价格卡片→交易卡片→盘面卡片→助手按钮，价格卡片内币名／星标／价格／涨跌同一行且无横向溢出，价格卡片与交易卡片间距 22px；`grid-template-columns` 量测在窄视口下走响应式列。旧 Web `trade-web-20261202-manual-tp-34690f5` 保留可回退；证据在忽略目录 `.integration-runtime/InsightStackDec2/`。未改动任何交易、资金与信号链路，未执行真实开平仓。

## Web 手动止盈设置与交易设置改名发布（2026-12-02，北京时间）

源码提交 **`272001e`**（功能）＋**`34690f5`**（止盈回填价去尾零修复）已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261202-manual-tp-34690f5`** 已原子切换（`ln -sfn` 绝对路径）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。持仓抽屉「市价止盈」列改名「止盈」并接入设置弹窗（只做 Maker／市价二选一＋止盈价输入，多单须高于现价、空单须低于，命令沿用 iOS 同源 `take-profit`，支持改价与取消）；K 线紫色虚线标识手动止盈，左端信息条芯片显示止盈盈亏、右侧价格轴显示止盈价签；交易面板「开仓设置」改名「交易设置」。后端容器、Nginx 与日本信号模块未切换。

**验证**：`npm test`（含 `klineChart.test.mjs` 契约更新）、`tsc -b`＋`vite build`、`git diff --check` 通过。发布包 tar SHA-256 `ae4b20aa622fb3e149808ceb5eba155fc1b7d42f0db0d1bd7495ef12a562c3dc` 传输前后一致；线上 index `730d05ad1b09bf47cbc045e312686a09b7fa069bd299cd6b9e4fc71e827749f5`、JS `fcd038f7b41b1276f8157e8431a83262a6dc1a1a5c2185a17a9c71ac579e63f8`、CSS `233a8bd6403c16bb93af65af38a0ca9ad52cf558f3656c86370fc37e6db1d8cd`，`ba.wow211.com` 与 IP `https://47.80.22.243/integrated/market` 双入口 200（http 为 301→https），线上 JS 已含「设置止盈」与紫色标记；health database／migrations／scheduler 全 true。内置浏览器以 test@qq.com 实测：持仓抽屉表头为「止盈」、交易面板按钮与弹窗标题为「交易设置」；该账号无活动持仓，止盈弹窗提单与紫色止盈线留待用户实仓验收（编号清单见交付消息）。旧 Web `trade-web-20261201-signal-notify-2b57f18` 保留可回退；证据在忽略目录 `.integration-runtime/ManualTpDec2/`。未改动止损与任何资金链路，未执行真实开平仓。

## Web 新信号 Chrome 通知发布（2026-12-01，北京时间）

源码提交 **`2b57f18`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261201-signal-notify-2b57f18`** 已原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。信号栏新增铃铛开关＋App 层常驻 `useSignalNotifier`，授权后标签页在后台也按配置轮询信号接口并弹 Chrome 系统通知，点击通知定位 K 线；`localStorage` 记偏好与 7 天已通知名单，`navigator.locks` 多标签页去重。后端与日本信号模块未切换。

**验证**：`npm test`（新增 `signalNotifications` 用例：口径过滤／引导轮静默／去重轮次／名单保留与文案）、`npm run build`、`git diff --check` 通过。发布包 SHA-256 `8cba3fafdc849ea66b724b8445bae5f47371919dc19d8532768319c32056a3e1` 传输前后一致；线上 index `114146168bd9146b78dfcecc327c4afb3c24e69a7dc459b804a446bd85c45328`、JS `0f18cf661f155f1808abc36b5288138e60f3d1f422e9b0b26ed910a870fb3ab5`、CSS `a314bd73b828641d56175b616b122a6231857b7c0dc6e86b1ae36264f32446f6`，`ba.wow211.com` 与 IP `https://47.80.22.243/integrated/market` 双入口 `?cb=2b57f18` 哈希一致（http 入口为 301→https），线上 JS 含 `signalNotify` 标记；health database／migrations／scheduler 全 true。内置浏览器以 test@qq.com 实测：信号栏渲染铃铛按钮，`Notification.permission=denied` 时按钮置灰并提示到 Chrome 网站设置允许，符合拒绝态设计；系统授权弹窗与真实通知横幅需在用户 Chrome 验收（编号清单见交付消息）。旧 Web `trade-web-20261201-signal-ema144-5c28919` 保留可回退；证据在忽略目录 `.integration-runtime/SignalNotifyDec1/`。未改动信号计算、交易与资金链路，未执行真实开平仓。

## 手动仓历史核对全额数量与真实平仓时间（2026-12-01，北京时间）

源码提交 **`04cceb6`** 已推送 GitHub `codex/integrated-ios`，配套后端 **`integrated-quick-04cceb6`** 与 Web 静态 release **`trade-web-20261201-manual-reconcile-04cceb6`** 已同源部署到 **47.80.22.243（首尔服务器）**。修复手动仓（`exchange_external`）分批成交后历史长期停留“待核对”：①持仓期间每轮把实时全额数量写进 `size`（原仅更新 `exchange_size`，`size` 冻结在纳管时的部分成交量）；②历史核对匹配数量改用实时全额——持仓时即 `exchange_size`，平仓清零后由保留的全额名义价值 `position_amount/open_price` 反推，使已平仓旧单也能对上；③匹配时间窗由 15 分钟放宽到 6 小时容忍检测滞后，匹配成功后把 `closed_at` 改写为交易所真实平仓时刻（价格 2%／数量 25%／歧义放弃三道身份保护保留）；④前端历史翻页同样触发核对刷新，未完结持续处理。止损保护仍读交易所实时仓位，本次仅报表口径，未改资金与交易命令链路，无新增迁移。

本地隔离 sqlite＋交易所替身：`positions.test_external_api`＋`trading.test_external_positions` 共 65 测试通过，含 2 个新回归（冻结部分量 0.4／全额 1 的分批成交核对成功、检测滞后 1 小时仍按真实平仓时刻对齐）与歧义保护用例；前端持仓抽屉／tradePanel 契约测试、`tsc -b`、`git diff --check` 通过。为排除并发会话工作区内未提交的 K 线半成品（其 `klineChart.test.mjs` 当时失败），本次在 `04cceb6` 上建干净临时 worktree 构建发布，提交态全部契约测试通过；发布包 SHA-256 `8e6e40d79ad92d8cd326e0acacc39c226ad584a6ca2831fd8194b388257be693` 传输前后一致，IP 与 `ba.wow211.com` 双入口 5 项资源均与构建哈希一致（index `493fb5f9…`、JS `bb5dfcc2…`、CSS `3508c235…`），health 的 database／migrations／scheduler 全 true，3 个持仓保留、基础设施未替换。旧 Web `trade-web-20261201-signal-type-gap-071a441` 与旧后端 `integrated-quick-6a39ef9` 保留可回退；证据在忽略目录 `.integration-runtime/ManualReconcileDec1/`。说明：发布后并发会话又上线了更新的 Web `trade-web-20261201-indicator-bar-merge-141dc22`（复用本后端 `04cceb6`），本 Web release 被其覆盖，但 `04cceb6` 的前端翻页修复已在其 ancestry 中保留，后端核对修复持续在线。未执行真实开平仓。

## Web 信号行观察星标移至行尾（2026-12-01，北京时间）

源码提交 **`db21da2`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261201-star-to-end-db21da2`** 已原子切换到 **47.80.22.243（首尔服务器）**；后端沿用并发会话的 `integrated-quick-04cceb6`，未变更。信号列表每行的“加入观察列表”星形按钮由行首（信息条最左）移到信息条末尾（时间右侧、行最右），点击切换观察的逻辑、选中态与橙红配色不变；观察列表空态提示同步改为“点击条目右侧星标加入观察”。

本地 `tsc --noEmit`、`npm test`、`npm run build`、`git diff --check` 通过；行序为纯 JSX 换位、CSS 与顺序无关（`.signal-market-row` flex 布局，星标 `flex:none` 靠右），本地无信号数据且浏览器脚本世界隔离致接口桩不可用，未附行渲染截图。发布包 SHA-256 `45246e4767f8f9aa1e878ac6feb1fcea4dc782fa7dddb027325f6f919be7ab89` 传输前后一致；IP 与 `ba.wow211.com` 双入口资源与构建哈希一致（index `c01bb315…`、JS `c6627860…`、CSS 与上版相同 `c85640e1…`），health 的 database／migrations／scheduler 全 true，生产 JS 已含新提示文案。本次 bundle 为含并发提交 `aa9c9e3` 的同源前端。旧 Web `trade-web-20261201-indicator-bar-merge-141dc22` 保留可回退；证据在忽略目录 `.integration-runtime/StarToEndDec1/`。信号计算、交易与资金链路未改动，未执行真实开平仓。

## Web 指标条合并指标入口与交易按钮独立（2026-12-01，北京时间）

源码提交 **`141dc22`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261201-indicator-bar-merge-141dc22`** 已原子切换到 **47.80.22.243（首尔服务器）**；后端沿用并发会话刚上线的 `integrated-quick-04cceb6`，未变更。图表工具条按用户澄清重排：「交易」按钮脱离划线工具组、独立放在指标条左侧（toolbar-right 首项，88px 宽不变）；「指标」设置按钮（图形＋“指标”文字）并入指标条作为首项，指标条＝图形＋指标文字＋ST／EMA／BOLL／MACD／RSI 开关整体一组；入口与首个开关之间及其后各开关之间全部使用同款 1px×18px 竖线分割；划线工具组恢复为四图标＋刷子＋一键清除收尾。

本地隔离 sqlite＋内置浏览器 DOM 量测：toolbar-right 顺序＝交易按钮→指标条→洞察入口，指标条 34px 高、首项 indicator-master（“指标”文字）＋五个 32px 开关、各相邻项 ::before 竖线 1px×18px，交易按钮 88px、划线组末项为一键清除；浏览器面板不可见致截图未附，以几何量测为准。`tsc --noEmit`、`npm test`（`klineChart.test.mjs` 契约改为“交易独立并置指标条左侧＋指标入口并入指标条＋master 后竖线分割”，并禁止划线组再含两者）、`npm run build`、`git diff --check` 通过。发布过程两次被门禁拦下：并发会话先上线后端 `integrated-quick-04cceb6`、随后上线 Web `trade-web-20261201-manual-reconcile-04cceb6`，守卫指针按实时状态更新后重发；本次 bundle 已含该并发提交的同源前端。发布包 SHA-256 `3622fd5f50826eb49c8b3cd4373d59ee438feebac1de350c71d0e8031108d9e4` 传输前后一致；IP 与 `ba.wow211.com` 双入口 5 项资源与构建哈希一致（index `fbf92cd3…`、JS `50f50149…`、CSS `c85640e1…`），health 的 database／migrations／scheduler 全 true，生产 CSS 已含 `indicator-master+.indicator-toggle:before` 竖线规则。旧 Web `trade-web-20261201-manual-reconcile-04cceb6` 保留可回退；证据在忽略目录 `.integration-runtime/IndicatorBarMergeDec1/`。指标开关逻辑、交易命令与资金链路未改动，未执行真实开平仓。

## Web 信号类型选择框去重叠（2026-12-01，北京时间）

源码提交 **`071a441`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261201-signal-type-gap-071a441`** 已原子切换到 **47.80.22.243（首尔服务器）**；后端沿用 `integrated-quick-6a39ef9`，未变更。行情页左栏“信号”页签顶部四个信号类型选择框（观察列表／EMA 多头回踩／翻多长影回踩／翻多 MACD 反转）此前块级堆叠、边框相切导致视觉重叠：`.signal-market-types` 改为 grid 并加 4px 间距，选项按钮纵向 padding 由 9px 微缩为 7px（窄屏 ≤700px 媒体规则维持 5px 覆盖），框体只略微缩小、不再重合。

本地隔离 sqlite＋内置浏览器 DOM 量测：四选项间各留 4px、边框不再相切，桌面口径框高由 45px 缩至 41px，截图验收；`tsc --noEmit`、`npm test`、`npm run build`、`git diff --check` 通过。发布包 SHA-256 `f81a603ff58ecf74a7a3d101d7a75891172ba6544162cb273b356158c8f56eed` 传输前后一致；IP 与 `ba.wow211.com` 双入口 5 项资源均与构建哈希一致（index `493fb5f9…`、JS `bb5dfcc2…`、CSS `3508c235…`），health 的 database／migrations／scheduler 全 true，生产 CSS 已含 `gap:4px` grid 规则。旧 Web `trade-web-20261201-toolbar-taller-600b02d` 保留可回退；证据在忽略目录 `.integration-runtime/SignalTypeGapDec1/`。说明：本次 Web bundle 继续包含并发会话工作区内的 `PositionsDock.tsx` 未提交前端改动，其未提交后端改动（`server/positions/views.py` 等）未纳入本发布。信号计算、交易与资金链路未改动，未执行真实开平仓。

## Web 工具条加高、交易按钮并组与纯文字自动开关（2026-12-01，北京时间）

源码提交 **`600b02d`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261201-toolbar-taller-600b02d`** 已原子切换到 **47.80.22.243（首尔服务器）**；后端沿用 `integrated-quick-6a39ef9`，未变更。图表工具条：时间周期／划线工具／指标条三个底框高度由 28px 增至 34px（46px 工具条上下留白由 9px 收窄为 6px），内部按钮统一 32px、组内竖线加长为 18px；「交易」按钮移入划线工具组内、指标按钮左侧并以竖线分隔，宽度由 54px 加长至 88px（≤700px 窄屏媒体规则仍保留 50px 紧凑宽度）；K 线右下角「自动」开关去掉图标只保留文字，字号 10px→12px 并加粗，取消跟随价格轴的宽度内联样式、条体按文字自适应。

本地隔离 sqlite＋内置浏览器 DOM 量测：三底框 34px、内部控件 32px、划线组内顺序＝四图标／刷子／交易／指标、交易按钮 88px（注入桌面口径复测）、「自动」按钮纯文字 12px/600 且无内联宽度，截图验收；`tsc --noEmit`、`npm test`（`klineChart.test.mjs` 契约同步更新为 34px 底框、交易按钮并组、纯文字自动开关）、`npm run build`、`git diff --check` 通过。发布包 SHA-256 `f15c00a6587dbd719e95683985953dba33d305af428a24b649c9278d538d8b2c` 传输前后一致；IP 与 `ba.wow211.com` 双入口 5 项资源均 200 且与构建哈希一致（index `023ca330…`、JS `bb5dfcc2…`、CSS `3ec9bd4e…`），health 的 database／migrations／scheduler 全 true，生产 CSS 已含 34px 底框规则。旧 Web `trade-web-20261201-toolbar-boxes-91e0a4d` 保留可回退；证据在忽略目录 `.integration-runtime/ToolbarTallerDec1/`。说明：本次 Web bundle 一并包含并发会话工作区内的历史翻页刷新前端改动（`PositionsDock.tsx`，依赖的 `exchange_refresh_required` 字段线上后端已具备）；该会话尚未提交的后端改动（`server/positions/views.py` 等）未纳入本发布，仍由其自行验证上线。资金链路与交易命令未改动，未执行真实开平仓。

## Web 图表工具条底框统一与盈亏框定宽（2026-12-01，北京时间）

源码提交 **`91e0a4d`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261201-toolbar-boxes-91e0a4d`** 已原子切换到 **47.80.22.243（首尔服务器）**；后端沿用 `integrated-quick-6a39ef9`，未变更。图表工具条：「指标」设置按钮从右侧指标组移到划线工具组内、一键清除右侧；时间周期、划线工具与指标条统一为同款浅色底框（28px 高、6px 圆角），高度与交易按钮一致；时间周期各周期之间与指标条各开关之间加入与划线工具同款的 1px×16px 竖线分割。持仓盈亏汇总：三个盈亏条目改为与后方批量平仓按钮同宽（84px）、汇总框等高（24px），数字右对齐并预留约两位数字宽度，数值变化不再引起框体跳动。

本地隔离 sqlite＋页面实测：DOM 量测确认三底框 28px、指标按钮位于划线工具组内、周期与指标竖线分割 1px×16px、盈亏三项均 84px／框高 24px，截图验收；`tsc --noEmit`、`npm test`（含更新后的 K 线工具条与抽屉契约用例）、`npm run build`、`git diff --check` 通过。发布包 SHA-256 `a2e41b3133d3ffc22c044b1eceb60d2fb3a95d091e798f35cf4e84f9f09d849f` 传输前后一致；IP 与 `ba.wow211.com` 双入口 5 项资源均 200 且与构建哈希一致（index `2058b55f…`、JS `8cd508a1…`、CSS `9933d310…`），health 的 database／migrations／scheduler 全 true，生产 CSS 已含 `.timeframe-group` 底框与 84px 盈亏条目规则。旧 Web `trade-web-20261201-pnl-box-127f8f2` 保留可回退；证据在忽略目录 `.integration-runtime/ToolbarBoxesDec1/`。划线工具行为、指标开关逻辑与资金链路未改动，未执行真实开平仓。

## Web 持仓盈亏汇总底框与去计数（2026-12-01，北京时间）

源码提交 **`127f8f2`** 已推送 GitHub `codex/integrated-ios`，Web 静态 release **`trade-web-20261201-pnl-box-127f8f2`** 已原子切换到 **47.80.22.243（首尔服务器）**；后端沿用 `integrated-quick-6a39ef9`，未变更。持仓顶栏盈亏汇总调整：盈利单／亏损单前的单子数量删除；“盈利单／亏损单／总盈亏”整体包进一个带边框圆角底框，三项之间用竖线分隔；标签与数字间距由固定 112px 宽＋右对齐改为 4px 紧贴排布。

本地隔离 sqlite＋持仓接口桩实测：底框、竖线、4px 间距与无计数渲染均确认，截图验收；`tsc --noEmit`、`npm test`（含更新后的抽屉契约用例）、`npm run build`、`git diff --check` 通过。发布包 SHA-256 `8710936dd3119854a2900cd7ef0a5baa637b4f3e2924c06cb5327399125268be` 传输前后一致；IP 与 `ba.wow211.com` 双入口 5 项资源均 200 且与构建哈希一致（index `7f00ea49…`、JS `7ba1275e…`、CSS `7e8e0de3…`），health 的 database／migrations／scheduler 全 true。旧 Web `trade-web-20261201-watchlist-6a39ef9` 保留可回退；证据在忽略目录 `.integration-runtime/PnlBoxDec1/`。批量平仓按钮与资金链路未改动，未执行真实开平仓。

## Web 信号观察列表（2026-12-01，北京时间）

源码提交 **`6a39ef9`** 已推送 GitHub `codex/integrated-ios`，配套后端 **`integrated-quick-6a39ef9`** 与 Web 静态 release **`trade-web-20261201-watchlist-6a39ef9`** 已同源部署到 **47.80.22.243（首尔服务器）**。行情页左栏“信号”页签在三个信号类型上方新增橙红色“观察列表”选项（星形图标＋计数）；每条信号行最前面新增星形观察按钮，点击后该信号同时保留在原类型列表并进入观察列表，再次点击移出；观察列表跨类型汇总已观察信号，支持现有周期筛选，观察状态按账号保存。

后端仅在 `/api/web/settings` 白名单中加入 `signalWatchlist` 键（信号标识字符串数组，去重、单条不超过 160 字符、最多 300 条），不改动信号计算、交易与资金链路；无新增数据库迁移。Web `npm test`、`tsc --noEmit`、`npm run build`、后端 `web` 22 项测试与 `git diff --check` 均通过。

发布包 SHA-256 `1d56fbd529634547b9b0d1307f1f0a0ebbe87e9ee23f604dbd390a592d819dcc` 传输前后一致；IP 与 `ba.wow211.com` 双入口 index／JS／CSS／favicon／vendor 共 5 项资源均 200 且与构建哈希一致（index `32aaf80c617a7f7e…`、JS `1c302b269005b7be…`、CSS `bc0185ddccc63160…`）。生产设置接口实测：保存观察标识返回 200、重置为空返回 200、非数组值返回 400“观察列表须为信号标识字符串数组。”。四应用共用同一镜像，MySQL／Redis 未替换，3 个持仓保留，health 的 database／migrations／scheduler 全 true。旧后端 `integrated-quick-7e76ca4`、旧 Web `trade-web-20261201-maker-fill-7e76ca4` 保留可回退；证据在忽略目录 `.integration-runtime/SignalWatchlistDec1/`。**8.216.45.0（日本服务器）** 信号模块未变更。本地验收使用隔离 sqlite 与行情／信号 fetch 桩，未执行真实开平仓、划转或撤保护单。

## Web Maker 成交一体化追踪与交易 UI 收尾（2026-12-01，北京时间）

源码提交 **`7e76ca4`** 已推送 GitHub `codex/integrated-ios`，配套后端 **`integrated-quick-7e76ca4`** 与 Web 静态 release **`trade-web-20261201-maker-fill-7e76ca4`** 已同源部署到 **47.80.22.243（首尔服务器）**。Maker 开仓等待弹窗改为一体化追踪：右上角关闭仅关界面（不撤单），持续显示成交数量 `filled/total` 进度，部分成交不再另弹成功界面，完全成交后同一弹窗转为成功态并仅保留单个「查看持仓」按钮；市价开仓成功弹窗同样改为右上角关闭＋单个长按钮。K 线区域左上角显示当前币种名称（13px，与行情币种同号）；「无需确认」开关仅在持仓页签显示；信号列表币种与时间之间新增按周期着色的圆角徽章（15m／1h／4h／1D 四色）。一并纳入并发会话的信号验证 UI 重构。

后端仅补充 maker 状态报告字段（`filled_size`／`size`），部分成交且剩余 GTX 委托仍 live 时持续报告 `PENDING_MAKER`，不改动下单、接管时机与止损保护等资金链路。新增两项回归测试锁定该报告行为；maker 相关 63 项定向测试、`manage.py check`、`makemigrations --check`（无新增迁移）、Web `npm test`、`npm run build` 与 `git diff --check` 均通过。

Web 包 SHA-256 `75526f72200ac8c9fb504c3ca82caa21cf4798db12ad38d4de03172565910bd7`；IP 与 `ba.wow211.com` 双入口 index／JS／CSS／favicon／vendor 共 5 项资源均 200 且与构建哈希一致（index `44b9ad3fd1f390456015151b9b14f651bbd51c7b4951f9208a100f23523d4bb8`、JS `2ed62bfc569ecce15435713e778af226bf2aa34149eb01709823b169b6c43eda`、CSS `19c3a9d1422672154137d016fdb837bd0a7a702cc5ca264cc95c7c4e35432878`）。后端四应用共用同一镜像，MySQL／Redis 未替换，3 个持仓保留，health 的 database／migrations／scheduler 全 true。旧后端 `integrated-quick-63db17d`、旧 Web `trade-web-20261201-manual-history-5ad1df8` 保留可回退；证据在忽略目录 `.integration-runtime/MakerFillDialogDec1/`。**8.216.45.0（日本服务器）** 信号模块未变更。未执行真实开平仓、划转或撤保护单。

## Web 手动仓历史信息与盈亏栏修复（2026-12-01，北京时间）

Web 静态 release **`trade-web-20261201-manual-history-5ad1df8`** 已原子切换到 **47.80.22.243（首尔服务器）**。本次包含盈亏统计文案和手动仓历史信息修复。历史页先读本地快照，再按 `exchange_refresh_required` 自动读取完整历史，手动仓的可用成交价、盈亏、手续费等字段会显示，未知字段显示“待核对”。

本地 `npm test`、`npm run build` 和 `git diff --check` 通过。IP 与 `ba.wow211.com` 双入口资源哈希一致，JS SHA-256 `57d22f8ffbc1844320333ad07650c17118f7ca32bce9ee6d99533b053d250119`，CSS SHA-256 `ced971d6f0629d83fbb2ef17aacd5f7f11c764760ad14bd793e381441496ad22`，health 的 database／migrations／scheduler 全 true。未执行真实交易。

## Web 持仓盈亏汇总与批量平仓发布（2026-12-01，北京时间）

Web 静态 release **`trade-web-20261201-batch-close-12cda13`** 已原子切换到 **47.80.22.243（首尔服务器）**。持仓抽屉新增实时盈利／亏损／总盈亏汇总和三项批量平仓按钮，操作复用现有交易命令与未知结果保护。“无需确认”位于持仓／委托／历史共用顶栏末尾，统计数字和按钮使用固定宽度。**8.216.45.0（日本服务器）** 信号模块未变更。

本地 `npm test`、`npm run build` 和 `git diff --check` 通过。IP 与 `ba.wow211.com` 双入口 index、JS、CSS 均 200 且哈希一致，JS SHA-256 `ac7fdead75b9d6355b32132e6e278f6b0476767844add00f469b4fa651cf1dc9`，CSS SHA-256 `80e8104f9fd776c3d85fa4a743b69830dfa51fd82a6d699ce71cbc9af95ac479`，health 的 database／migrations／scheduler 全 true。未执行真实交易。

## 开仓前置错误与持仓整行导航发布（2026-12-01，北京时间）

**47.80.22.243（首尔服务器）** 已运行后端 release `integrated-quick-63db17d`，`/integrated/v1/health` 返回 200，database／migrations／scheduler 全部为 true。Web 静态资源由并发会话以同一提交 `63db17d` 发布为 `trade-web-20261201-macd-reversal-63db17d`，当前 `/opt/trade-tools-integrated/web/integrated/market` 已指向该版本。IP 与 `ba.wow211.com` 的 index、JS、CSS 均返回 200，JS／CSS SHA-256 分别为 `7d9ea7af78301cf33e0d5adb6852d0378f88c3dcc1e3420e5beb9e0de23e010c` 与 `e69df7d98d5b19f4783b8bc27eeecfaa759a07de24131727233659d392a0d48d`。

前置持仓上限、资金和止盈策略失败会立即落为失败终态并保留原始原因，Web 持仓列表非操作区域可打开对应 K 线，操作按钮仍保持独立行为。**8.216.45.0（日本服务器）** 同源运行 `integrated-signal-63db17d`，三个应用与 MySQL／Redis 均 healthy，信号配置接口返回 200。未执行真实开仓、平仓、撤单、资金或保护单操作。

## Web 交易抽屉下边缘拖动发布（2026-11-30，北京时间）

源码修正 **`a67f9c1`** 已推送，包含后续市场发布文档的完整提交 **`e07330c3e36d4b29046297b832a382be70255fbf`** 对应 Web **`trade-web-20261130-drawer-bottom-e07330c`** 已部署到 **47.80.22.243（首尔服务器）**。移除标题栏下方的小横杠，抽屉底部全宽 8px 透明区域使用上下调整光标，向下增高、向上缩小；左键主指针捕获、越界拖动及松开清理已验收。保留默认高度、上下限和关闭重开高度；配套后端 `integrated-quick-8abc603` 与当前后端／部署源码一致，本轮无需重复升级。

Web 全套测试、生产构建、真实 App 本地替身鼠标拖动和深浅色验收通过，详见[开发](development.md#web-交易抽屉下边缘调整高度2026-11-30)。包 SHA-256 `a9923b4740617b6ed38afe7055cdd7d6f7bd5692479e4ad0caaf93334d2f68c0`；传输、解包逐文件校验、双发布锁、已知版本比对、原子软链与 Nginx 检查／reload 均通过。IP／域名双入口全部 10 项资源为 200 且哈希一致，health 的 database／migrations／scheduler 全 true。旧 Web `trade-web-20261130-market-extremes-8abc603` 保留可回退；证据在忽略目录 `.integration-runtime/DrawerBottomEdgeNov30/`。未操作真实账户或交易。

## 最近信号列表 502 修复（2026-11-30，北京时间）

**47.80.22.243（首尔服务器）**公网反代曾复现 1h／4h 返回 502。**8.216.45.0（日本服务器）**的信号 API 内存超限记录与反代失败一致。原全市场扫描可超过 90 秒缓存寿命，列表请求在缓存缺失时再次扫描，多个周期并发使 API 内存超限。

修复源码 `99e1e63`、`accb703` 已推送。**8.216.45.0（日本服务器）**于 23:20:58 发布 `integrated-signal-accb703`，五个服务 healthy，沿用原 MySQL／Redis，迁移计划为空。前端现有读取逻辑通过 **47.80.22.243（首尔服务器）**反代连续四轮并发请求四周期，跨过旧 90 秒失效窗口。各轮均返回 200，末轮 15m／1h／4h／1d 分别为 212／19／2／0 条，BTCUSDT 1h 历史验证解析 46 条。新 API 和调度器复查时均无内存超限终止。

检查点回放另有 266 组币种和周期缺少原始起点的抽样记录，原始起点恢复仍待处理。调度器隔离这些检查点并继续扫描其他币种，已有形态信号仍可从记录表读取。

## Web 行情顶部与底部及两年日线发布（2026-11-30，北京时间）

源码 **`8abc603`** 已推送 GitHub `codex/integrated-ios`，并同源部署到 **47.80.22.243（首尔服务器）**。后端为 `integrated-quick-8abc603`，Web 为 `trade-web-20261130-market-extremes-8abc603`。四个应用健康检查通过，MySQL 与 Redis 容器沿用原实例。公网 IP 与域名的五项 Web 资源分别通过 SHA-256 核验，健康检查和新行情接口的鉴权通过。旧后端 `integrated-quick-8c75f97` 及 Web `trade-web-20261130-position-clip-menu-3edf87e` 可用于回退。

首轮 522 项日线维护任务全部执行。11 个仍留在旧起点的合约通过已有历史补线队列追加任务，完成后刷新共享快照。线上 API 覆盖 **522/522** 个活跃合约，BTCUSDT 抽样 **730** 根收盘日线，两榜均通过真实 ticker 核验。布局、5% 边界、测试及验证范围见[行情](market-data.md#分钟线与日线保留规划2026-11-30)和[开发](development.md#web-行情顶部与底部筛选2026-11-30)。

## 第二信号“翻多长影回踩”发布（2026-11-30，北京时间）

2026-12-01 第三个信号“翻多 MACD 反转”已发布。源码提交 `63db17d`，**8.216.45.0（日本服务器）** 运行 release `integrated-signal-63db17d`，五个容器 healthy，数据库无新增迁移。**47.80.22.243（首尔服务器）** Web release `trade-web-20261201-macd-reversal-63db17d` 已原子切换，IP 与 ba.wow211.com 双入口 10 项资源校验一致，健康检查通过。日本 15m／1h／4h／1d 列表当前没有该规则自然触发记录，首尔 1h 反代与日本直连返回完全一致。

2026-12-01 新增 `st-macd-reversal`，部署目标为 **8.216.45.0（日本服务器）**。它复用现有 `signal_engine` scheduler、PatternSignal 记录表与首尔反代，新增规则不新增数据库表。**47.80.22.243（首尔服务器）** 的 Web 静态包同步增加“翻多 MACD 反转”类型、历史验证和“良／优”徽标。

应用源码 **`8c75f97`** 已推送 GitHub，包含当前整合工作区的信号导航／图表定位改动及第二规则。**8.216.45.0（日本服务器）** 发布 **`integrated-signal-8c75f97`**，远端完成时间 **22:23:39**；market／scheduler／api／MySQL／Redis 均 healthy，基础设施容器 ID 未替换。仅应用 `signal_engine.0002_pattern_signal_state`，创建信号记录及扫描检查点两张独立表，不启用交易应用。采集、指标计算、历史回放和监控均读取日本本机行情；**47.80.22.243（首尔服务器）** 沿用反代读取日本结果。

本次数据库备份属于 **8.216.45.0（日本服务器）**，保留在本机受限目录 `/opt/trade-tools-integrated/backups/integrated-signal-8c75f97/`，目录 700、数据库文件 600。在线一致性 dump 的 gzip 校验及 SHA-256 通过，文件 **578,341,190 字节**，SHA-256 `d54a6992aed18e34d3107a1824913987801e99b50639b70422581313121a09fb`。此处迁移指新增表结构，不是跨服务器迁移行情。备份较大，初始暂停后恢复旧三应用继续服务，备份完成后应用新增表并切换。旧版 `integrated-signal-4d74d3e` 保留可回退；回滚代码不还原行情数据库。

**47.80.22.243（首尔服务器）** 配套后端 **`integrated-quick-8c75f97`** 和 Web **`trade-web-20261130-st-ema-wick-8c75f97`** 已上线，后端无新增迁移／数据库备份，MySQL／Redis 保留。Web 完整包 SHA-256 `edeee9f4293d1254c421f9d33cd67885e0f0bf737e085ba8943e480d527a1c32`，IP 与 ba.wow211.com 双入口共 10 项资源均 200 且与构建哈希一致；两机 health 的 database／migrations／scheduler 全 true。首尔旧后端 `integrated-quick-9a67a65`、旧 Web `trade-web-20261130-signal-groups-9a67a65` 保留。

验证：日本模式 62 项、普通整合模式相关 67 项、Web 测试及构建通过。日本直连与首尔反代的 BTCUSDT 1h 历史中新规则记录完全一致，北京时间 2026-10-19 22:00 的真实正样本命中；重复历史请求不增加记录，数据库无重复翻多事件。运行设置确认 `SIGNAL_MODULE_ONLY=true` 且没有安装 trading。浏览器本地替身已验黄色向上三角和点击定位；原图对应关系仍待确认。首轮全市场历史初始化在后台进行，后续按币种／周期检查点增量推进，不能将健康检查扩大为全市场历史已全部完成。

本地旧版 SSH 监控存在 600 秒总时限，备份期间暂停本地 expect 保持 SSH，远端成功并五服务健康后恢复；本地最终仍返回 124，实际成功依据为远端结果文件、实际镜像和独立 API 核对。交付工具已另行修正为 SSH 保活、长任务无固定总时限，并将在线备份校验放在暂停应用之前；备份失败不停止应用，切换失败恢复实际旧版本。工具编译、退出码、备份完整性与成功／切换失败／备份失败隔离模拟通过，工具修复不需要重建已上线的应用代码。

## Web 主图右键菜单范围与事件隔离发布（2026-11-30，北京时间）

源码 **`3edf87e42aa60351f912da52d2245eea53ec8096`** 已推送 GitHub `codex/integrated-ios`，Web **`trade-web-20261130-position-clip-menu-3edf87e`** 已部署到 **47.80.22.243（首尔服务器）**，包含下方持仓标签裁切修复。右键菜单仅允许主图绘图区触发；MACD／RSI、时间轴、右轴不触发。菜单使用独立浮层，点击、拖动、双击、滚轮及触摸输入在菜单内拦截；按菜单实际尺寸限制在主图范围，并随主图尺寸更新位置。

固定提交独立构建的发布包 SHA-256 为 `4b4dd4241e6b2c8e0a88c624733ac2ea60a3c1a1ac59059e0f286a30b0f2f5ed`，传输和逐文件校验通过；发布锁、绝对路径软链原子切换、Nginx 检查／reload 均通过。IP 与 `ba.wow211.com` 双入口 HTML／JS／CSS 哈希一致（`489bd7cf…`／`f5be3434…`／`07e72b44…`），health 的 database／migrations／scheduler 全 true。原 Web `trade-web-20261130-position-clip-795d9fc` 保留可回退；配套后端无新增修改。

Web 全套测试／构建、真实 App 本地替身浏览器回归及 `git diff --check` 通过。验证菜单点击的图表捕获事件增量为 0、可视范围无变化、绘图激活时不新增线条，详情见[开发验证](development.md#web-主图价格与持仓标签裁切2026-11-30)。未使用真实账号交互或执行交易。证据位于 `.integration-runtime/PositionLabelClipNov30/menu-release/`。

## Web 持仓与价格卡片主图裁切发布（2026-11-30，北京时间）

源码 **`795d9fc2282431521336ac487ca572ef6766197e`** 已推送 GitHub `codex/integrated-ios`，Web **`trade-web-20261130-position-clip-795d9fc`** 已部署到 **47.80.22.243（首尔服务器）**。止盈／止损、开仓、浮盈亏卡片及横线右轴价格卡片按主图边界裁切，进入 MACD／RSI 时被遮挡；拖动主附图分隔线、开关附图及展开交易抽屉时同步边界。

发布包从固定提交独立构建，SHA-256 **`b16dc1c3c59d9e1b410bfa47ddbb347cf6c48b791643ee9aca5dbbabc4c37018`**；经过发布锁、传输／逐文件校验和绝对路径软链原子切换，Nginx 检查／reload 通过。IP 与 `ba.wow211.com` 双入口 HTML／JS／CSS 均与本地包逐字节一致（HTML `19dc2fe7…`、JS `8f6b584d…`、CSS `539f5fb1…`），health 的 database／migrations／scheduler 全 true，前版 `trade-web-20261130-st-ema-wick-8c75f97` 保留可回退。

本轮 Web 全套测试、构建、主图边界的真实 App 本地替身浏览器回归及 `git diff --check` 通过，详见[开发验证](development.md#web-主图价格与持仓标签裁切2026-11-30)。首尔后端 **`integrated-quick-8c75f97`** 的 347 个 `server/` 文件已逐一核对与本次工作区一致，无待上线配套后端，因此仅切换 Web；未修改真实账号设置或执行交易。证据保存在忽略目录 `.integration-runtime/PositionLabelClipNov30/`。

## Web 手动扫描分组与验证下拉发布（2026-11-30，北京时间）

源码 **`9a67a65162343e3bc318aaae60a061defae9ed5d`** 已推送 GitHub `codex/integrated-ios`，后端 **`integrated-quick-9a67a65`** 与 Web **`trade-web-20261130-signal-groups-9a67a65`** 已同源部署到 **47.80.22.243（首尔服务器）**。周期行右侧显示 EMA 检测简述，两标题统一样式；扫描标的默认空，通过“＋”手动选择，每组大卡片内纵向显示行情，多组横排。验证模式使用现有信号的下拉框，切换条件取消旧历史请求。

账号配置升级为 `targetGroups`，旧单组不自动选中，可添加多个组、移除或全部清空，无组时停止该账号的最近信号读取。后端兼容旧版单组写入、新数组优先，并保留乐观版本及稀疏字段合并。本轮无新增迁移，快速应用发布于北京时间 **20:53:54** 完成，MySQL／Redis 保持原样；**8.216.45.0（日本服务器）** 的信号计算源码与当前工作区一致，无需重启。旧 Web `trade-web-20261130-signal-config-fed3096` 保留可回退。

Web 包 SHA-256 **`1baa383355f79cc4affe48af3fa7b1551559e0bdd9ea22ba855a496ec8202c02`**，传输及解包校验、发布锁、绝对路径软链切换、Nginx 检查／reload 均通过。IP 与 `ba.wow211.com` 双入口 HTML／CSS／JS 均为 200，哈希与本地构建一致（HTML `8b00b4e3…`、CSS `3598b0d9…`、JS `e84c4b76…`）；HTTPS health 的 database／migrations／scheduler 全 true。线上只读纯函数检查确认默认空、旧配置不自动选中、多组去重顺序、稀疏合并及清空行为，`validation.py` 与本地哈希一致。

Web 全套测试／生产构建、隔离后端 `web` 18 项、系统／迁移漂移检查及本地替身浏览器交互均通过，范围见[开发文档](development.md#web-手动扫描分组与验证信号下拉2026-11-30)。未修改真实账号配置或执行交易。完整资源哈希与发布日志保留在忽略目录 `.integration-runtime/WebSignalGroupsNov30/`。

## Web 账号信号配置与扫描标的发布（2026-11-30，北京时间）

源码 **`fed3096c0e808ae756ddfed983968d06d3121760`** 已推送 GitHub `codex/integrated-ios`，配套后端 **`integrated-quick-fed3096`** 与 Web **`trade-web-20261130-signal-config-fed3096`** 已部署到 **47.80.22.243（首尔服务器）**。整合工作区一并包含侧栏等宽收尾；上一轮紧凑价格卡和信号验证栏继续保留。

信号模块右侧改为账号独立配置：默认 15 分钟，通过加号弹窗选择并按周期排序；四类扫描标的按行情口径展示，230px 卡片横向排列。`signalConfigs` 使用现有账号设置、版本冲突重读和字段合并，行情信号栏只请求当前账号启用的周期并匹配目标集合，移除列表标题行。历史验证入口及公共扫描继续保留。

后端于北京时间 **19:18:24** 完成快速应用发布，四应用使用同一源码镜像；无新迁移，MySQL／Redis 未替换。**8.216.45.0（日本服务器）** 三应用的 `signal_engine` 源码与本次工作区一致，继续使用 `integrated-signal-4d74d3e`。Web 通过发布锁、完整包校验和绝对路径软链原子切换，Nginx 检查及 reload 通过，前版 `trade-web-20261130-recent-signals-4d74d3e` 保留可回退。

发布包 SHA-256 `5c5c8bffd722d22a003b1725914c2d2d5e31e00f0e0f030d4ff741e2f5ba9a28`；HTML `4a14e25de8e7b8feff7e38c109421e24d195b91a9d47170284f90ea637503c0c`、JS `d962fba8933925671de45466a3b753699498f93c0cdbb55a336097b1de80f454`、CSS `08e1864cd25546a2d2f0cc006dec0a49888c26da34aae0f516b07a31469cf85d` 在 IP 与 `ba.wow211.com` 双入口均为 200 且逐字节一致。线上纯函数只读检查确认周期排序、缺省、稀疏合并及空周期拒绝，`validation.py` 与本地哈希一致；HTTPS health 的 database／migrations／scheduler 全 true。

Web 全套测试／生产构建、隔离后端 `web` 15 项、系统检查／迁移漂移和本地替身浏览器交互通过，详见[开发验证](development.md#web-账号信号周期与扫描标的配置2026-11-30)。线上未修改真实账号偏好或执行交易。证据保存在忽略目录 `.integration-runtime/WebLayoutNov30/`。

## Web 最近 4 小时信号与旧记录清理（2026-11-30，北京时间）

同源提交 `4d74d3e` 已推送。**8.216.45.0（日本服务器）** 发布 `integrated-signal-4d74d3e`，清理前查询发现旧版 `market_analysis_signal` 有 628 条过期记录。应用 `signal_engine.0001_prune_expired_legacy_signals` 后，该表余 0 条。原 MySQL／Redis 容器仍在运行，K 线用于扫描及按需历史验证。新扫描覆盖旧 Redis 列表，API 在读取时按触发时间再次核对 4 小时边界。五个容器和健康接口均通过。

**47.80.22.243（首尔服务器）** 发布 Web `trade-web-20261130-recent-signals-4d74d3e`，配套信号后端运行在 **8.216.45.0（日本服务器）**。整合交易后端自 `f456cdb` 起无待发布的运行代码变更。Nginx 校验和重载通过，IP 和 ba.wow211.com 的 HTML、JS、CSS 均与本地构建哈希一致。首尔代理四周期线上取样 120／7／1／0 条，全部在 4 小时内。

Web 测试和构建通过。隔离环境的信号及关联后端回归 46 项通过，日本信号模式检查 25 项通过。隔离迁移验证仅删除超过 4 小时的旧信号，边界记录仍在。线上验证未使用真实账号交互。

## Web 中文合约信号修复（2026-11-30，北京时间）

源码 `f456cdb` 的配套后端 `integrated-quick-f456cdb` 与 Web `trade-web-20261130-unicode-signals-f456cdb` 已部署到 **47.80.22.243（首尔服务器）**。同源版本一并包含自选入口、取消自选、市值榜排序和图表交互调整。

确认 **47.80.22.243（首尔服务器）** 的信号代理仍转发到 **8.216.45.0（日本服务器）**。直连和代理均返回含中文合约的记录。旧 Web 校验拒绝中文合约名并导致四周期读取整体失败，修复版回放真实响应共通过 685 条，其中 7 条为中文合约信号。线上只读检查确认「哈基米USDT」15m 历史可读取，并通过订阅路由和 Web 偏好校验。

双入口静态资源与构建哈希一致。数据库、迁移和调度健康检查通过。无新迁移，未执行交易操作。本地回归范围见开发文档。

## Web 自选与行情／信号侧栏同源发布（2026-11-30，北京时间）

源码 **`f172ec42700685aaccc4eb073d26f44b1bf9c40b`** 已推送 GitHub `codex/integrated-ios`，并部署到 **47.80.22.243（首尔服务器）**。包含当前完整整合工作区、前轮未上线的自选、盘面价格卡布局／星标以及新的左栏行情／信号切换；此前已提交的配套后端一并纳入。

- 后端：北京时间 **17:53:20** 发布 `integrated-quick-f172ec4`，四应用统一镜像；归档 SHA-256 `fe9770e2f7f424796d0b261e02d3a06be160aabf57425eae7073b5f24b320db8`。已纳入 `watchlist` 偏好校验及此前 EMA 扫描源码（实际信号扫描仍由独立服务提供）；无新 migration。发布前 PENDING／RUNNING／UNKNOWN 命令均为 0，已有活动持仓 2；使用日常应用快路径，没有数据库备份或真实开平仓，MySQL／Redis 未替换。切换后 database／migrations／scheduler 全 true。
- Web：原子切换 `/opt/trade-tools-integrated/web/integrated/market` 至 `trade-web-20261130-watchlist-signals-f172ec4`；包 SHA-256 `aca5bca8e5485abd09025105c467cd0295032dcd2ae3d1609290ae9fafc7fb4e`，传输校验、Nginx `-t` 和 reload 通过；保留上版 `trade-web-20261130-trade-feedback-798c374`。
- IP 与 `ba.wow211.com` 的 HTTP 资源校验：HTML `40bbdaa1276a56980ae0c1faaca91d7a4b12c0678e598f1c0a9e157cd9ddc3d1`，JS `index-mMK3A6zC.js`／`3da0f4b6772e5f029a2dd437eed10ec7634614510948477c1ee07f7947837bab`，CSS `index-h1MWgUma.css`／`9fdce8bed9c3211ea5a29a48d58d48155846e70b3270f0052fd27ea101723c88`，两入口均为 200 且与本地逐字节一致。
- 四周期线上只读信号接口成功，采样数量 15m=147、1h=317、4h=35、1d=176（随扫描变化）；浏览器 IP 入口打开新版登录界面并确认加载上述 JS／CSS。本轮未用真实账号登录验收；完整交互由本地替身覆盖。内置浏览器访问 `ba.wow211.com` 时转到既有 RISKON 登录页，故不把其 HTTP 资源一致等同于浏览器交互验收。`tt.wow211.com` 当前本机 DNS 无法解析，交付使用 IP 入口。

本地 Web 全套测试／构建、后端隔离 15 项、Django check／migration 漂移及差异检查通过。未做真实交易、资金或保护单操作。发布资源及只读验收证据保留在忽略目录 `.integration-runtime/WebSignalsNov30/`。

## Web 绿色主题统一与交易反馈同源发布（2026-11-30，北京时间）

本次 Web 静态包统一使用“开始验证”按钮的绿色 **`#00A88F`（RGB 0,168,143）**：导航选中态、指标默认色与历史旧色迁移、K 线多头/正值、持仓状态、信号标记、绘图工具和账户 CTA 均改用同一绿色；浅色主题也使用相同品牌色，按钮文字改为对应深色字。当前工作区已完成的持仓免确认、开仓成功反馈和交易抽屉高度调节一并纳入同源 Web 包，后端交易逻辑未修改。

**发布**：静态 release **`trade-web-20261130-trade-feedback-798c374`** 已原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`，Nginx `-t` 和 reload 通过。index/JS/CSS SHA-256 分别为 `ace28447b3c77eac0efbf4793df66f66788147ff90578f1b1c947081f9d91bc9`、`7baef5734d78f40d40229724ed249945604b05cfeb01fc739273f89e8e7750b8`、`69143d9f7688cbf59eae8669fd73edf5f6b2a5e4c01d9b235d61769b3c194944`；IP 与 `ba.wow211.com` 双入口均返回同一哈希，`/integrated/v1/health` 的 database/migrations/scheduler 均为 true。未执行真实开仓、平仓、撤单、资金或保护单操作。

## 日本 EMA 多头回踩扫描窗口修复（2026-11-30，北京时间）

2026-12-01 本次窗口条件已部署到 **8.216.45.0（日本服务器）** 的 release `integrated-signal-69fc2fa`；api／market／scheduler／MySQL／Redis 均 healthy，迁移无 pending，旧数据库结构无需变更。日本 1h 列表抽样 10 条 EMA 信号，全部带 `supertrend_flip_time`，触发距离为 5～24 根；**47.80.22.243（首尔服务器）** 反代结果与日本直连完全一致。首尔 Web 文案同步发布为 `trade-web-20261201-ema60-69fc2fa`，IP 与 ba.wow211.com 双入口 10 项资源哈希一致，健康检查通过。源码提交 `69fc2fa` 已推送 GitHub。

规则后续更新：EMA 多头回踩候选必须位于最近一次 Supertrend 从空转多后的第 1～60 根（含边界）内，其他 EMA 排列、回踩和收盘条件不变。计算使用当前 Web Supertrend 10×6 的 `down→up` 语义和日本本机完整 OHLC；旧列表缓存键已升级，未收盘 K 线不参与，历史与实时共用同一 `pullback_hits` 判断。47.80.22.243（首尔服务器）只反代读取 8.216.45.0（日本服务器）结果，无首尔端重算。

在 **8.216.45.0（日本服务器）** 排查 EMA 多头回踩长期无信号：`tradetools-signal-scheduler-1` 持续每 60 秒执行且无异常，但旧 release `integrated-signal-3655177` 每个周期均为 `counts=0`。只读检查发现行情只保存已完成 K 线，最新行比当前时间落后约 1～2 个周期；`scan_interval()` 却只查询 `now - 220×周期`，实际每个币只有 218～219 根，随后在 `len(rows) < LOOKBACK_BARS` 处全部跳过。用最近 220 根直接重放时，BTC/ETH/SOL/DOGE 等 1h/1d 均能命中，确认不是 EMA 条件、调度器、缓存或首尔代理问题；XAUUSDT 无行情属于单币数据缺失。

源码提交 **`fceaa82`** 已部署到 **8.216.45.0（日本服务器）**，release **`integrated-signal-fceaa82`**。扫描窗口改为额外保留两根周期，并增加最新完成 K 线滞后时的回归测试；未替换 MySQL/Redis，未执行交易、资金或保护单操作。

**验证**：本地 `signal_engine` 23 项测试通过，新增窗口回归先失败后通过；日本 scheduler、market、api、MySQL、Redis 均 healthy。部署后日志恢复为 `counts={'15m': 41, '1h': 308, '4h': 34, '1d': 174}`；日本直连 API 与 **47.80.22.243（首尔服务器）** 代理 API 的 1h 列表均返回 308 条，说明信号已生成并可被 Web 读取。

## Web 指标开关兼容校验修复（2026-11-30，北京时间）

源码提交 **`aefebe8`** 已部署到 **47.80.22.243（首尔服务器）**：后端 release **`integrated-quick-aefebe8`**，四个应用容器共用同一镜像；Web 静态 release 继续使用 **`trade-web-20261130-indicator-persistence-20d50e6`**。修复 `/api/web/settings` 拒绝 `chart.indicators` 导致指标开关只在当前页面生效的问题，补充启用状态、周期、颜色、倍数和透明度校验，并兼容旧设置中的废弃顶层字段。Web 关闭 BOLL 后点击重试同步显示“云端已保存”，刷新页面后仍保持关闭。

本次后端发布沿用上一条记录的数据库状态：`market_stream.0008` 已受控应用，发布前备份 `/opt/trade-tools-integrated/backups/integrated-20261130-indicator-persistence-20d50e6/database.sql.gz`（权限 600，SHA-256 `c571d8002f9f8a5be714bf8181cf86f17b5aaca8a2771ed6b27e8a088d8292c6`）；未替换 MySQL/Redis，未执行交易、划转或保护单操作。

**验证**：本地 Web Django 测试 6 项、Web `npm test`、`npm run build`、`manage.py check`、`makemigrations --check --dry-run` 和 `git diff --check` 通过；47.80.22.243（首尔服务器）四个应用容器 healthy，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true。旧后端 release 保留可回退。

## Web 指标开关持久化与同源后端发布（2026-11-30，北京时间）

源码提交 **`20d50e6`** 已部署到 **47.80.22.243（首尔服务器）**：后端 release **`integrated-quick-20d50e6`**，api/market/worker/scheduler 共用同一镜像；Web 静态 release **`trade-web-20261130-indicator-persistence-20d50e6`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`。修复 `/api/web/settings` 对 `chart.indicators` 的校验与持久化，兼容 Web 小写周期 `15m/1h/4h/1d`，刷新后禁用指标状态可恢复；本次不修改交易逻辑。

本次因服务器原有 `market_stream.0008_marketcandle_market_candle_interval_recent` 待应用，未走快速路径直接切换：先核对活动命令、持仓和待成交委托均为 0，创建一致性数据库备份 `/opt/trade-tools-integrated/backups/integrated-20261130-indicator-persistence-20d50e6/database.sql.gz`，大小 **443690137 bytes**、权限 600、gzip/sha256 校验通过（SHA-256 `c571d8002f9f8a5be714bf8181cf86f17b5aaca8a2771ed6b27e8a088d8292c6`）；应用 0008 后再切换四个应用容器，MySQL/Redis 未替换。

**验证**：本地 Django `web` 测试 5 项、Web `npm test`、`npm run build`、`manage.py check`、`makemigrations --check --dry-run` 和 `git diff --check` 通过；Web 包 SHA-256 为 `4e5be211dd0f2aa1fc9276000c00f7ec9b532a138b5cd085115696397e198168`，`index.html` 为 `9ccb17e014f9b61e7a7746b0780f50267e75e7f0ea3bc00efc31030ebbe55e07`，JS 为 `2a8578b42ba9dec691f028bd88db84e5c3f41d1e825530dbbd036b422cc5ee78`，CSS 为 `3bd409f5c423e4e0e31ef0c9b97ed7077e3ac18e16341f3e034e2f6c969f96f1`。IP 与 `ba.wow211.com` 双入口资源均 200 且哈希一致，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true，四个应用容器均 healthy。

## 信号页视觉统一与色盘按钮收尾 Web 发布（2026-11-30，北京时间）

源码提交 **`bcda161`**（包含上一轮色盘按钮等宽收尾提交 `70b21c9`）；静态 release **`trade-web-20261130-signal-unified-bcda161`** 已原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。信号页保留左右框架，统一字体、字号、间距、圆角、边框、绿色选中态和多空色，并限定页面样式作用域，避免覆盖盘面速览同名组件；色盘底部确定／取消按钮保持等宽填充。后端交易容器未切换。

**验证**：`npm test`、`npm run build`、`git diff --check` 通过；发布包 SHA-256 为 `dabede782d4a4d6d42d6a225b364c0d5971a6f129438c2c3e485c4c812f827be`，`index.html` 为 `9ccb17e014f9b61e7a7746b0780f50267e75e7f0ea3bc00efc31030ebbe55e07`，JS 为 `2a8578b42ba9dec691f028bd88db84e5c3f41d1e825530dbbd036b422cc5ee78`，CSS 为 `3bd409f5c423e4e0e31ef0c9b97ed7077e3ac18e16341f3e034e2f6c969f96f1`。IP 与 `ba.wow211.com` 双入口资源均 200 且哈希一致，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true。旧 release 保留可回退。

## Web 自绘色盘替换原生色盘发布（2026-11-30，北京时间）

源码提交 **`d16fd52`**；静态 release **`trade-web-20261130-web-palette-d16fd52`** 已原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。移除 Web 原生 `<input type="color">`，改为页面内 HSV 色盘，系统色盘下方的 RGB 数字框不再出现；HEX/RGB 编辑、复制、确定和取消流程保留。后端交易容器未切换。

**验证**：`npm test`、`npm run build`、`git diff --check` 通过；发布包 SHA-256 为 `b370207c560bd548754fbd89e1614d73b3c2ca3a8ffdeac944aad86a014757a1`，`index.html` 为 `98f814f23515b04ed0db204b57bfaa394bd7042222a9b40012f4c0645451f671`，JS 为 `2a8578b42ba9dec691f028bd88db84e5c3f41d1e825530dbbd036b422cc5ee78`，CSS 为 `147d245ede5078bddbf677cb8a69bab325520326d2cf2605568d79cf20697575`。IP 与 `ba.wow211.com` 双入口资源均 200 且哈希一致，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true。旧 release 保留可回退。

## 指标颜色控件布局 Web 发布（2026-11-30，北京时间）

源码提交 **`7524d4d`**；静态 release **`trade-web-20261130-color-controls-7524d4d`** 已原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。色盘按钮移到 HEX/RGB 切换左侧；HEX 输入可删除和粘贴并拉长；RGB 通道输入加宽；两种模式的复制按钮等宽、靠右；色盘增加描边。后端交易容器未切换。

**验证**：`npm test`、`npm run build`、`git diff --check` 通过；发布包 SHA-256 为 `82c050a575e2264f75143f4612f32b20e99f50b7b76cbf551a9d928f9c33e12d`，`index.html` 为 `81165695a75bcd907bdc30073b73a2e556eb6be781fc816d8a56157f05a06654`，JS 为 `a1bf5943c0edb2bc7c765c3447127bc87de9065b9bebbcf392b8a97145b6f8f2`，CSS 为 `558f2f0df72b3c0872ea4cf4140fee65afe0b3243ee861087902501e45e74646`。IP 与 `ba.wow211.com` 双入口资源均 200 且哈希一致，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true。旧 release 保留可回退。

## 指标设置面板高度收紧 Web 发布（2026-11-30，北京时间）

源码提交 **`dccccd5`**；静态 release **`trade-web-20261130-color-panel-dccccd5`** 已原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。指标设置面板收回到约原高度一半（`height: min(50vh, 420px)`），当前指标内容优先一屏显示，窄窗口才使用内部滚动；颜色 portal 浮层保持独立展示。后端交易容器未切换。

**验证**：`npm test`、`npm run build`、`git diff --check` 通过；发布包 SHA-256 为 `f7a9a187484350497c453e26ef2166b8c468859628f857cff31d36ab4e3df7c8`，`index.html` 为 `cdda74901c4b96579e972869e6fcb5c24b46392e34c51481d7f436e3c62c5300`，JS 为 `a37b2f9d9abff8c5e6a0b7ed81b2928269e17307bc88efa4cd44dc0d0bd4d9fe`，CSS 为 `5bfb1302e2b0b2d284a97f4ae04115b7da5320ce50eae9f2ad409303ed7c264c`。IP 与 `ba.wow211.com` 双入口资源均 200 且哈希一致，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true。旧 release 保留可回退。

## 指标颜色弹窗浮层与设置面板高度 Web 发布（2026-11-30，北京时间）

源码提交 **`81c5afc`**；静态 release **`trade-web-20261130-color-popup-81c5afc`** 已原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。颜色弹窗改为 `document.body` portal 的 fixed 浮层，脱离指标设置滚动容器并按触发位置自动避让；指标设置面板高度提高至安全视口范围，内部保留滚动。后端交易容器未切换。

**验证**：`npm test`、`npm run build`、`git diff --check` 通过；发布包 SHA-256 为 `ee67ff5ab1e0956319ccd549834259ac3a310937428bbbef9d3542427a21c92d`，`index.html` 为 `4f81ff47c76b2a78e32b1cc133f6677b662b68c16be994d02d4c9eb29067d023`，JS 为 `a37b2f9d9abff8c5e6a0b7ed81b2928269e17307bc88efa4cd44dc0d0bd4d9fe`，CSS 为 `601a64f1690970fea982d12b85a29bfe8380ec937392947aafa7ae796ddd9823`。IP 与 `ba.wow211.com` 双入口资源均 200 且哈希一致，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true。旧 release 保留可回退。

## 指标颜色编辑器 Web 发布（2026-11-30，北京时间）

功能源码提交 **`1ecb897`**；静态 release **`trade-web-20261130-color-1ecb897`** 已原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。指标设置颜色入口改为紧凑弹窗，默认 HEX，可切换 RGB，支持复制 HEX 以及确定／取消草稿；后端交易容器未切换。

**验证**：本地 `npm ci`、`npm test`、`npm run build`、`git diff --check` 通过；发布包 SHA-256 为 `69a98fb5e43e5f1de8a7331a0b316f7ca46a6d7f552fae3947cca0e953c9d96c`，`index.html` 为 `286477a1ce7daeac48b6988febc88901a9892e249c3efa1879905a8a95034a8a`，JS 为 `c107e06e38846ccacc718fc5d76f12a1b7776843b1a516b522fddb66d18a04f4`，CSS 为 `c877dca7ab0a01c1efcda3c1442ab443218666aed83f26d0f7e233dae0d7d1ae`。IP 与 `ba.wow211.com` 双入口资源均 200 且哈希一致，`/integrated/v1/health` 返回 200，database/migrations/scheduler 均为 true。旧 release 保留可回退。

## 指标组浅底框＋紧贴交易按钮 Web 发布（2026-11-30，北京时间）

提交（见 changes.md 对应条目，本地提交未推送 GitHub）静态 release **`trade-web-20261130-indicator-group-d395e473`** 原子切换（绝对路径 `ln -sfn`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。指标（ST/EMA/BOLL/MACD/RSI 开关＋指标设置）从交易按钮右侧移到其左侧，整体置入浅色底框（`var(--line)` 40% 半透明圆角底）与交易按钮区分；开关与设置按钮去掉底色边框只留文字，未选中 muted、选中加粗变绿（移除原选中浅绿底）；盘面速览仍最右。

**验证**：tsc＋全部测试通过（工具栏顺序断言更新为指标组→交易→速览）；内置浏览器 DOM 实测 `toolbar-right` 顺序 `indicator-group → chart-trade-toggle → insight-toggle`，指标组 x=689 w=249 h=28 包住 6 按钮，交易按钮 x=941（间距 3px），组背景 `color(srgb 0.168627 0.176471 0.196078 / 0.4)`，active 开关绿字加粗；线上 `index.html` 引用 `index-BgBr8Nfm.js`/`index-uM0Sb1b5.css`，服务器 JS sha256 `d395e473c0e8f9261368796d7e69c6738200d524e098ec0b98b580dc65187dc9` 与本地单链构建一致，线上 JS 含 `indicator-group` 标记。后端不切换。

## 缠论功能移除 Web 发布（2026-11-30，北京时间）

提交 **`5c44ff7`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261130-chanlun-removed-cccb284a`** 原子切换（绝对路径 `ln -sfn`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。移除缠论全部代码：删除 `src/lib/chanlun.ts`（算法）、`src/lib/chanlunView.ts`（渲染器）、`tests/chanlun.test.ts`；`KlineChart.tsx` 移除「缠论」按钮、`preference.chanlun`、`CHANLUN_LIMIT=1500` 数据窗、开启时隐藏 EMA/布林带/超级趋势逻辑与实时重算分支（数据窗统一回 `HISTORY_LIMIT=300`）；`kline-chart.css` 移除 `.chanlun-master`；测试套件移除 chanlun 引用。信号标记系列类型 `ChanlunSeriesData` 更名 `MarkerSeriesData`（与缠论无关的既有复用）。K线页回归普通指标模式（ST/EMA/BOLL/MACD/RSI 开关不受影响）。

**验证**：tsc＋`npm run build`（JS 633.44 kB，小于含缠论旧包）＋全部测试通过；源码/测试 grep 无 `chanlun`/`缠论` 残留；线上 `index.html` 引用 `index-CloF9wJv.js`，服务器文件 sha256 `cccb284a3d07fee46d16b51a82fbaf1cb5aef205188b319771ce5b5ec15a9c22` 与本地单链构建一致；https 双入口读取 JS/页面正常；nginx 仅暴露 `/integrated/market/`（已指向本 release）。**清理**：诊断 release `trade-web-20261130-chanlun-probe-Dop_eIxk`/`-fix-2e199f2`/`-final-05024a3` 已删除；并发会话临时入口 `web/market` 仍指向 `trade-web-20261130-chanlun-debug-xY2NLp6`（nginx 未暴露，保留未动）。后端不切换。

## 布林带（BOLL）＋指标开关工具栏化＋设置面板标签化 Web 发布（2026-11-30，北京时间）

提交 **`2e3c81e`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261130-boll-2e3c81e`** 原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。① 新增布林带指标：SMA 中轨 ± 倍数×总体标准差（对齐 TradingView 口径），默认 20×2，主图三线（下轨 `#F63C55`/中轨 `#2DBD85`/上轨 `#F0B90B`）随周期与实时尾根更新；② 启用开关上移工具栏：**ST／EMA／BOLL／MACD／RSI** 五个开关（普通＝未启用，加粗变绿＝启用），即时切换系列可见性并持久化；③ 设置面板标签化：顶部五个指标名称，选中才显示参数详情，点击区域收窄为输入框与颜色块；④ 缠论开启隐藏范围扩展为 EMA＋布林带＋超级趋势。含并发会话的缠论诊断探针改动（`chanlunView.ts` counters＋`KlineChart.tsx` probe/poke）。

**验证**：构建取自提交树（`git worktree` 独立检出 2e3c81e 后打包，未掺入并发会话未提交的 SignalPage 改动）；tar sha256 `972d6128…` 上传前后一致；线上 index `96f53c99…`／JS `index-Dop_eIxk.js` sha256 `58d1cf57…`／CSS `index-DfR1zVIT.css` sha256 `4c5c83dc…` 与本地单链构建一致，IP 与 `ba.wow211.com` 双入口 `?cb=2e3c81e` 全部 200；线上 JS 含 `indicator-toggle`/`BOLL` 标记、CSS 含 `.ind-tab` 规则；`/integrated/v1/health` database/migrations/scheduler 全 true，scheduler 心跳正常。**注**：并发会话 02:22 发布的 `trade-web-20261130-chanlun-probe-Dop_eIxk` 已含当时已提交的 BOLL 全套（哈希与本 release 逐字节一致，同为 `index-Dop_eIxk.js`），本次为同内容正式记录；并发会话后续提交 `00e7597`（SignalPage 重构）未含。后端不切换，旧 release `trade-web-20261130-chanlun-probe-Dop_eIxk` 备份至 `backups/previous-web-market-20261130-boll-2e3c81e.tar.gz` 可回退。

## MACD/StochRSI 图例数值＋持仓免确认平仓 Web 发布（2026-11-30，北京时间）

提交 **`ddf0b92`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261130-legends-ddf0b92`** 原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。两项功能：① 附图图例显示数值——MACD 图例 `MACD(12,26,9) DIF −12.739 DEA −14.073 MACD 2.669`（DIF/DEA 用各自线色、柱按正负涨绿跌红），StochRSI 图例 `StochRSI(14,14,3,3) %K 80.50 %D 70.10`（K 绿 D 紫），数值随十字线显示所在 K 线、离开后回落到最新一根，实时 tick 刷新，空值显示 `--`；② 持仓列表「操作」列新增「无需确认」勾选框（会话内生效，勾选后立即平仓跳过二次确认，未勾选保持原确认弹窗）。含并发会话的免确认平仓改动（PositionsDock/styles/transactionDrawer 测试）。

**验证**：构建取自提交树（`git worktree` 独立检出 ddf0b92 后打包，未掺入未提交改动，排除调试遗留 `klines1500.slim.json`）；tar sha256 `a41cc5fc…` 上传前后一致；线上 index `7b8773a4…`／JS `index-CiPmtF4X.js` sha256 `52881633…`／CSS `index-BCffNz-y.css` sha256 `28e528a5…` 与本地单链构建一致，IP 与 `ba.wow211.com` 双入口 `?cb=` 复核同哈希，线上 JS 含 `DIF` 标记、CSS 含 `.pane-legend span` 规则；`/integrated/v1/health` database/migrations/scheduler 全 true，scheduler 心跳正常。后端不切换，旧 release `trade-web-20261129-chanlun-whitespace-cc1f01f` 备份至 `backups/previous-web-market-20261130-legends-ddf0b92` 可回退。iOS 新包未上传 TestFlight；未推送 GitHub。

## 缠论数据窗口修复 Web 发布（2026-11-29，北京时间）

提交 **`b66899b`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261129-chanlun-window-b66899b`** 原子切换（绝对路径 `ln -s`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。缠论模式按 1500 根加载（普通模式 300 根只够笔与线段，1500 根才稳定产出走势/中枢/买卖点/背驰）：开启/切币/刷新按 `CHANLUN_LIMIT=1500` 加载，缓存不足 1500 不直接渲染，开启与关闭瞬间各触发一次重新加载。本版本基于提交树构建，含信号页（113d30f）与缠论全套代码，比并发会话发布的 `integrated-web-4bda4a4`（基于当时未提交工作树）更新。

**验证**：tar sha256 `47dd7124…` 上传前后一致；线上 index/JS/CSS 哈希与本地单链构建一致（`index-PCLJl9rM.js` sha256 `3082058369…`），IP 与 `ba.wow211.com` 双入口 `?cb=` 全部 200，线上 JS 含信号页与缠论代码；`/integrated/v1/health` database/migrations/scheduler 全 true，scheduler 心跳正常。**发布教训**：`ln -s releases/<rel> integrated/market.new` 的相对符号链接在 `integrated/` 目录内解析到不存在的 `integrated/releases/…`，nginx `try_files` fallback 触发重定向循环 500；改为绝对路径符号链接后恢复。旧 release `trade-web-20261129-position-fee-cef1e1b` 备份至 `backups/previous-web-market-20261129-chanlun-window-b66899b` 可回退（web/ 根目录 `market` 链接与 `releases/integrated-web-4bda4a4` 为并发会话产物，保留未动）。后端不切换。

## 信号模块发布：EMA 多头回踩（日本探测机＋首尔代理＋Web 信号页，2026-11-29，北京时间）

提交 **`113d30f`**（signal_engine 扫描/API 与 Web 信号页）＋**`22956c0`**（interval+open_time 索引与回看窗口缩短）＋**`649e27d`**（移除未用的 SCHEDULER_MARKET_ONLY）部署到 **8.216.45.0（日本服务器）**：release **`integrated-signal-4bda4a4`**（`quick_deploy_signal_remote.py`，密码 SSH；5 容器 market/scheduler/api/mysql/redis 全 healthy）。扫描规则：EMA21/55/144 多头排列成立满 30 根后回踩 EMA55 或 EMA144（收盘跌破 EMA144 视为有效跌破不触发），周期 15m/1h/4h/1d，默认扫描范围全市场（`signal:scan:config` 缓存，PUT 校验 X-Signal-Key）。索引 migration `market_stream.0008` 已手动应用到日本 DB；扫描一轮 15.1s，API 响应 0.15s。

**首尔代理**：nginx `location ^~ /integrated/v1/signal/` 反代到 `http://8.216.45.0:8000`。教训：`proxy_pass` 带尾斜杠会整体剥离 location 前缀（日本收到 `/list` 404），修复为 `rewrite ^/integrated(/.*)$ $1 break` ＋无尾斜杠 proxy_pass，只剥离 `/integrated` 前缀。代理密钥由 `/etc/nginx/snippets/signal-api-key.conf` 注入 `X-Signal-Key` 头（服务器文件不入仓库）。

**Web 信号页**：静态 release **`integrated-web-4bda4a4`** 原子切换（绝对路径 `ln -sfn`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。主导航「信号LIVE」：左侧信号类型（EMA 多头回踩）、顶部周期筛选（15 分钟/1 小时/4 小时/1 日）、扫描范围（全市场）、30 秒轮询；点击信号行跳转对应 K 线周期。后端不切换（首尔交易系统不依赖日本行情）。

**验证**：代理 GET `config`/`list` 均返回 200 JSON（scope=all）；内置浏览器实测信号页完整渲染（类型导航/周期筛选/扫描范围/空态列表「暂无触发信号」/轮询「秒前更新」），切换 4 小时周期触发 `interval=4h` 请求，页面内 fetch 200；网络记录 5 次 `/v1/signal/list` 请求全部 200。当前市况无触发信号（counts 全 0），列表空态符合预期。旧 Web release `integrated-web-113d30f`（若存在）备份可回退；本次构建包含并发会话未提交的缠论改动（KlineChart/chanlun.ts 等，见 [变更记录](changes.md#2026-11-29web-k线新增「缠论」模式)），随本次一并发布，该部分原标注「未部署（等待发布指令）」，如需回退可单独切换旧 release。

## 信号验证：历史溯源＋页签重构＋K 线倒三角标记（2026-11-30，北京时间）

**日本后端（历史溯源，release `integrated-signal-3655177`，8.216.45.0）**：`signal_engine/ema.py` 新增 `history_scan()`（回看 `HISTORY_DAYS=365`＋`LOOKBACK_BARS=220`，按 `trigger_time >= 今天-365d` 过滤），新增 API `GET /v1/signal/history?symbol=&interval=`（校验 USDT 后缀与周期，返回过去一年全部匹配信号，时间倒序）；`backfill_signal_history` 管理命令经 `repair.schedule()` 排队 maintenance 任务（2088 个＝522 币×4 周期）由 market 容器消费补齐 365 天历史；`retention.py` 在 `SIGNAL_MODULE_ONLY` 下把 15m/1h/4h 保留窗口覆盖为 365 天，超出滚动清理。

**首尔 Web（release `trade-web-20261130-signal-tabs-ed90204`，47.80.22.243）**：信号页左侧导航重构为两个页签——「信号类型」（信号名称列表＋右侧真实信号列表，保留周期/扫描范围/刷新/描述布局）与「信号验证」（回测工具：币种搜索＋周期选择＋「开始验证」按钮）。首次点击「开始验证」在右侧显示该币种该周期过去一年识别出的全部信号；再次点击，在当前界面弹出 K 线（复用 KlineChart，`intervalOverride` 固定周期并隐藏周期切换按钮，`key=symbol-interval` 重建实例），把全部信号点位用**倒三角▼标记**（多头绿色画在 K 线底部、空头红色画在顶部，附 `EMA{level}` 标签；`signalMarkerView.ts` 三角顶点改向为尖端朝下）；点击结果列表单条信号同样弹 K 线并聚焦该触发点。历史点位在数据窗口外时自动分页回填（`beforeOpenTime` 分页，上限 3000 根）并居中定位。原「信号验证」弹窗与跳转行情页的 `onOpenSignal` 链路移除，App 的 `signalMarkers` 死代码清理。本次构建包含并发会话未提交改动（PositionToolOverlay/position-tools.css 等，见 [变更记录](changes.md)），一并发布；并发会话 release `trade-web-20261130-legends-ddf0b92` 备份至 `backups/previous-web-market-20261130-legends-ddf0b92` 可回退。

**验证**：tsc 与生产构建通过；内置浏览器实测：两个页签切换、「信号类型」页布局（类型列表＋周期＋扫描范围＋刷新＋表头）、「信号验证」页（币种搜索过滤、周期选择、开始验证）全部符合；首次点击出 45 条结果列表（BTCUSDT 1h，最老 39 天前），再次点击弹出 K 线（标题「BTC/USDT · 1 小时 · 45 个信号标记」、静态周期标签「1H」），网络记录 8 轮 `beforeOpenTime` 分页回填请求全部 200（服务器分页正常）。倒三角视觉绘制因内置浏览器面板隐藏（页面 `visibilityState=hidden` 时 canvas 冻结）未能截图复核，标记绘制逻辑与二期一致、仅顶点方向变更，待面板可见后人工复核。

**线上状态（01:57 更新）**：并发会话在 01:49/01:57 提交划线轴标签对齐（`023f411`）与缠论恒可见修复（`2e199f2`）并重新构建发布 `trade-web-20261130-chanlun-fix-2e199f2`（基于本信号页签提交 `4cf11e6` 之后构建，包含本页签全部改动），经 `web/integrated/market` symlink 原子切换为当前线上版本（`index-ZT4TFv45.js`，检出 `intervalOverride`／`signal-verify` 特征确认含信号验证页签）；本 release `trade-web-20261130-signal-tabs-ed90204` 保留于 releases 目录可单独回退。market 入口 symlink（`web/market`）仍指向旧 `integrated-web-4bda4a4` 但 nginx 实际路由 `web/integrated/market`，双入口（IP 与 `ba.wow211.com`）均加载 chanlun-fix 版本。

**02:24 边栏再重构（release `trade-web-20261130-signal-rail-00e7597`，47.80.22.243）**：按用户口径再调：左侧 rail 只保留单标题「信号类型」，移除「信号类型／信号验证」双页签，标题右侧新增 FlaskConical 图标作为验证入口（点击切换验证视图，激活态高亮）。验证视图自上而下：搜索框（输入时向下弹出固定高度 220px 的结果面板，最多 50 条；选中后面板收起并显示已选币种 chip，可点击 X 清除）→「验证类型」chips（按 `signal_type` 字段前端过滤）→「时间周期」chips（新增「全部」选项＝15m/1h/4h/1d 并发拉取后按触发时间倒序合并）→「开始验证」。右侧回测列表与「再次点击弹 K 线倒三角▼标记」逻辑不变；「全部」周期下 K 线弹窗标题显示「全部周期」，数据周期以 1h 承载展示（`periodLabel` 单独透传，`interval` 仍为具体周期）。验证：tsc 与生产构建通过（`index-VUx-g8OR.js`），双入口哈希与本地构建一致；内置浏览器实测 8 项全过——初始单标题＋图标＋类型列表（页签已移除）、图标进验证视图、搜索 BTC 下拉 2 结果、选 BTCUSDT 收起并显示已选、选「全部」＋开始验证出 107 条（4 周期合并）、再次点击弹 K 线（标题「BTC/USDT · 全部周期 · 107 个信号标记」＋静态周期标签 1H）、关闭弹层与图标返回均正常。倒三角 canvas 视觉仍受内置浏览器面板 hidden（canvas 冻结）限制未截图，绘制逻辑未变仅布局调整。

## 完整版本发布：maker 弹窗＋活跃优先＋overlay 修复（2026-11-29，北京时间）

提交 **`4e2bf2f`**（Maker 等待弹窗与委托撤单/追单）＋**`e393551`**（market_stream 活跃查看者优先补缺口）＋**`3160bbc`**（PositionToolOverlay 类型修复）＋**`5027df8`**（docs）与并发会话 **`4ecb9c0`**（自动按钮宽度）合为完整同源版本部署到 **47.80.22.243（首尔服务器）**：后端 release **`integrated-quick-4ecb9c0`**（`quick_deploy` 快路径，无新 migration；切换前活动命令 0／持仓 1；四容器 healthy；health database/migrations/scheduler 全 true，scheduler 心跳正常）。Web 静态 release **`trade-web-20261129-full-4ecb9c0`** 原子切换（`ln -s`＋`mv -Tf`）：tar sha256 `f330be8e…` 上传前后一致；IP 与 `ba.wow211.com` 双入口 index/JS/CSS 哈希 `81578240…`／`8858210e…`／`4c7ca684…` 与本地单链构建一致（构建取自提交树 worktree，未掺入未提交改动）。旧 Web release `trade-web-20261129-axisbtn-smaller-37839bc` 备份至 `backups/previous-web-market-20261129-full-4ecb9c0` 可回退；旧后端 `integrated-quick-04c31e1` 保留。iOS 新包未上传 TestFlight；未推送 GitHub。

**活跃查看者优先补缺口——生产端到端验证（2026-11-29）**：容器内五项检查全 True（`ACTIVE_SYMBOLS_KEY=market:active-symbols`、`ACTIVE_SYMBOLS_WINDOW=90`、`active_symbols_from_topics`、`active_viewed_symbols`、`_sweep_batch`）；真实用户订阅已写入活跃集合——Redis `market:active-symbols` 含 **BTWUSDT**（score 距验证时约 1 分钟，新鲜）；生产调用 `active_viewed_symbols()` 返回 `['BTWUSDT']`，`_sweep_batch(symbols, 0)` 构造批次 40 个且 BTWUSDT 居首、其余按目录顺序补足；BTWUSDT 24h 窗口 1m 共 1439 行、0 缺口，日志无 sweep 异常。本地回归：新增 `ActiveViewerPriorityTests` 5 项全过；market_stream 全量 128 项除两项基线例外（并发会话半成品测试＋本地缺 `MARKET_TEST_REDIS_BINARY`）全绿；trading 497 项全过；`manage.py check`、`makemigrations --check`、`git diff --check` 均通过。

# 整合环境部署与运维

## 持仓列表手续费列 Web 发布（2026-11-29，北京时间）
## 容器内存限额调整（2026-11-29，首尔主力机）

应用瘦身后的内存分配方案到 **47.80.22.243（首尔服务器）**：`compose.integrated.yaml` 内存限额 api 256m→512m、market 192m→512m、worker 192m→256m、scheduler 192m→256m（mysql 1g、redis 320m 不变，合计约 2.8G）。这是 OOM 根因缓解（此前 14 天 106 次容器 OOM 被 healthy 掩盖）。

发布方式：将新 `compose.integrated.yaml` 上传 `current/` 与 release 目录，按 `release.sh` 参数（`--project-name tradetools-integrated --env-file /opt/trade-tools-integrated/server.env -f compose.integrated.yaml -f compose.runtime.yaml --profile pro`）执行 `up -d --no-deps --force-recreate --wait api market worker scheduler`，仅重建 4 个应用容器，mysql/redis 不动。验证：`docker inspect` 内存值 512/512/256/256 MiB，4 容器 healthy，`/v1/health` 200（database/migrations/scheduler 全正常）。

同日起日本服务器 **8.216.45.0** 作为行情/信号探测机运行信号模块（`compose.signal.yaml`，tradetools-signal 项目），首尔 nginx 反代 `/integrated/v1/signal/*`；详见对应发布记录。首尔交易系统不依赖日本行情。


提交 **`48f5e89`**（手续费列）＋**`6408402`**（列宽比例调整,本地提交,未推送 GitHub）静态 release **`trade-web-20261129-position-fee-6408402`** 原子切换（`ln -s`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。持仓页签表格新增「手续费」列,位于「浮盈浮亏」与「市价止损」之间,格式 **`-0.37 U（估 1.85 U）`**:左侧为已产生手续费（`entry_fee_status=confirmed` 时取 `entry_realized_fee` 实际值,未确认按 `estimated_total_fee` 一半估算,兜底持仓额 0.05% 单边）,括号内为总估算 `estimated_total_fee`（正值）。列宽调整:手续费列 1.6fr＋`minmax(96px)`,浮盈浮亏 1.4fr,保证 900px 以上窗口完整显示不截断;900px 以下隐藏「保证金」与「市价止盈」列,保留手续费列。

**验证**:构建取自提交树（`git worktree` 独立检出 6408402 后打包,JS 内容与 48f5e89 版一致,sha 均为 `71bdab06…`,仅文件名因构建环境哈希差异为 `index-BTIH58yz.js`）;tar sha256 `41948090…` 上传前后一致;线上 index/JS/CSS 哈希与本地单链构建一致;IP 与 `ba.wow211.com` 双入口 index/JS/CSS 全部 200。内置浏览器实测:宽屏 1589px 下 10 列全显示,手续费列宽 131.8px,文本 `-0.37 U（估 1.85 U）` 完整无截断;窄屏 803px 下隐藏「保证金」「市价止盈」,手续费列正常显示。旧 Web release `trade-web-20261129-position-fee-48f5e89` 备份至 `backups/previous-web-market-20261129-position-fee-6408402` 可回退;后端不切换。

### 卡片标签去重 Web 发布（2026-11-29，北京时间）

提交 **`cef1e1b`**（本地提交,未推送 GitHub）静态 release **`trade-web-20261129-position-fee-cef1e1b`** 原子切换到 **47.80.22.243（首尔服务器）**。历史/委托卡片式列表顶部已有列标题行,卡片内每格原先重复显示「盈亏比」「开仓价」「手续费」「类型」「委托价」等字段标签;改为只显示数值,由标题行标明列含义。持仓表格行本就是纯数值,无此问题。**验证**:tar sha256 `9c13b35c…` 上传前后一致;线上 index/JS/CSS 哈希与本地单链构建一致;双入口全部 200;新旧 JS 逐标签计数对比,每个字段标签在卡片内均减少 1 次（如「盈亏比」3→2、「手续费」8→7,剩余来自表头与其他页面）。旧 release `trade-web-20261129-position-fee-6408402` 备份至 `backups/previous-web-market-20261129-position-fee-cef1e1b` 可回退;后端不切换。

## 记事功能 Web 发布（2026-11-29，北京时间）

提交 **`d62cd39`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261129-notes-d62cd39`** 原子切换（`ln -s`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。主导航「账户」右侧新增「记事」入口：输入框常驻顶部第一行、回车/确认新建、勾选切换完成/未完成、localStorage 独立 key 持久化；独立 `Notes.tsx`＋`notes.css` 两文件，App.tsx 仅四处引用，便于后期整体移除。顺带修复 6 项导航在窄窗口溢出与顶部连接状态重叠（nav-item `min-width:0`＋1180px 断点压缩内边距）。

**验证**：构建取自提交树（`git worktree` 独立检出 d62cd39 后打包），未掺入未提交改动；tar sha256 `bd6ac32b…` 上传前后一致，线上 JS `index-CLpubv8B.js` 哈希 `62f43b79…`、CSS `index-C8ux1M7v.css` 哈希 `a677f8e9…` 与本地单链构建一致，IP 与 `ba.wow211.com` 双入口 `?cb=` 复核同哈希；`/integrated/v1/health` database/migrations/scheduler 全 true。后端不切换，旧 release `trade-web-20261129-crosshair-hide-8623200` 备份至 `backups/previous-web-market-20261129-notes-*` 可回退。**教训**：切换 symlink 必须用绝对路径（`ln -sfn /opt/trade-tools-integrated/web/releases/$REL …`），相对路径 symlink 会相对 `integrated/` 解析导致 nginx 内部重定向循环 500，本次已修正。

## K线鼠标移入右侧价格标尺不显示十字线 Web 发布（2026-11-29，北京时间）

提交 **`8623200`**（本地已提交并推送 GitHub）静态 release **`trade-web-20261129-crosshair-hide-8623200`** 原子切换（`ln -s`＋`mv -Tf`）到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。自绘十字线在鼠标进入右侧价格轴区域时清除（`onCrosshairMove` 用 `priceScale("right", 0).width()` 判宽），价格轴由库独占显示价格标签；契约测试新增断言锁定 `rect.width - axisWidth` 清除分支。

**验证**：构建取自提交树（`git worktree` 独立检出 8623200 后打包），未掺入未提交改动；tar sha256 `4c649576…` 上传前后一致，线上 JS `index-BtS_e9mH.js` 哈希 `f1c25e17…`、CSS `index-C7A6X3SD.css` 哈希 `4c7ca684…`、index `71be6ea2…` 与本地单链构建一致，IP 与 `ba.wow211.com` 双入口 `?cb=` 复核同哈希；`/integrated/v1/health` database/migrations/scheduler 全 true。后端不切换（本次仅前端＋iOS 客户端改动，后端无改动），旧 release `trade-web-20261129-full-4ecb9c0` 备份至 `backups/previous-web-market-20261129-crosshair-hide` 可回退。iOS 注册前置拦截收紧（`LoginView.swift`）为客户端改动，需安装新包生效，未上传 TestFlight。GitHub 已推送（远程 HEAD 8623200）。

## 自动按钮宽度跟随价格轴左对齐 Web 发布（2026-11-29，北京时间）

提交 **`4ecb9c0`**（本地提交，未推送 GitHub）静态 release 原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`（`ln -s`＋`mv -Tf`）。右下角"自动"按钮加长并与右侧价格轴数字列左对齐：按钮宽度不再固定，改为在 mount/resize/切币数据渲染时读取 `chart.priceScale("right", 0).width()` 同步 `axisW`，按钮 `style={{ width: axisW - 6 }}`（配合 `right: 6px` 使左边缘恰好落在价格轴左缘＝数字列左边缘），轴不可见时（`axisW<=6`）回退自然宽度。仅改 `KlineChart.tsx`（4 行），CSS 不变。

**验证**：契约测试（`klineChart.test.mjs`）与 `tsc -b` 全过；构建取自提交树（`git worktree` 独立检出 4ecb9c0 后打包），未掺入其他会话未提交改动；tar sha256 `8ea330bb…` 上传前后一致，线上 JS `index-a52-9Z_A.js` 哈希 `63671a8a…`（含 `style:…{width:…-6}` 宽度同步逻辑）、CSS `index-C7A6X3SD.css` 哈希 `9c368ded…`、index `e2a2754e…` 与本地单链构建一致，IP 与 `ba.wow211.com` 双入口 `?cb=` 复核同哈希；`/integrated/v1/health` database/migrations/scheduler 全 true。后端不切换，上一 release 已备份至 `backups/previous-web-market-20261129-axisalign` 可回退。**注**：并发会话对同一提交 4ecb9c0 独立构建并切换了 release `trade-web-20261129-full-4ecb9c0`，其 index/JS/CSS 哈希与本次完全一致（同源同内容），线上 readlink 当前指向该 release，不影响交付内容。

## 自动按钮缩小并贴近右下角 Web 发布（2026-11-29，北京时间）

提交 **`37839bc`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261129-axisbtn-smaller-37839bc`** 原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`（`ln -s`＋`mv -Tf`）。右下角"自动"按钮略微缩小（高 28→25px、字 11→10px、内边距收窄）并更贴近角落（right/bottom 8→6px），与右侧价格轴数字拉开距离。仅改 `kline-chart.css`，JS 未变（`index-fTf1AwbS.js` 哈希 `934a8d9c…` 与上一 release 相同）。

**验证**：构建取自提交树（`git worktree` 独立检出 37839bc 后打包），未掺入其他会话未提交改动（该会话正在编辑 TradePanel/Pages 等，tsc 在其半成品上报错，与本轮 CSS 无关）；tar sha256 `dec3b9e8…` 上传前后一致，线上 CSS `index-Cm8cc0xe.css` 哈希 `b1e23300…` 与本地单链构建一致且含 `25px` 尺寸标记，IP 与 `ba.wow211.com` 双入口 `?cb=` 复核同哈希；`/integrated/v1/health` database/migrations/scheduler 全 true。后端不切换，上一 release `trade-web-20261129-axisdrag-7880efc` 已备份至 `backups/previous-web-market-20261129-axisbtn-smaller` 可回退。

## 价格条拖拽后自动按钮降级手动 Web 发布（2026-11-29，北京时间）

提交 **`7880efc`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261129-axisdrag-7880efc`** 原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`（`ln -s`＋`mv -Tf`）。修复：auto 模式下用户拖拽/拉伸右侧价格条后，价格轴离开自动缩放（autoScale 关闭），图表已可自由移动，但右下角"自动"按钮仍显示选中；现改为指针松开时检查价格轴是否离开自动缩放（`options().autoScale`），是则同步降级为手动并取消按钮选中。简化实现：不检测按下位置（原按右侧价格条区域判定在本地/部分环境轴不可见时失效），任何指针松手时若 autoScale 已关闭即降级——auto 模式下唯一能关闭 autoScale 的指针操作就是拖拽价格条。

**验证**：本地浏览器实证（注入数据环境）——`setAutoScale(false)` 模拟拖拽后状态＋派发真实 pointerdown/pointerup，按钮从 `aria-pressed=true`＋`active` 类降级为 `false`＋无类；再点"自动"恢复选中并 resetView 恢复各 pane autoScale。契约测试（`klineChart.test.mjs` 新增断言：无 `axisDrag` 残留、pointerup 检查 autoScale 并三处降级赋值）与 `tsc -b` 全过。构建取自提交树（`git worktree` 独立检出 7880efc 后打包），未掺入其他会话未提交改动；tar sha256 `a27b6de7…` 上传前后一致，线上 JS `934a8d9c…`（index-CdqA_iRx.js，含 `options().autoScale` 标记）、CSS `5954b4c1…`（index-Dggz_Ctb.css，与上版同哈希＝本次仅改 JS）与本地单链构建一致，IP 与 `ba.wow211.com` 双入口 `?cb=` 复核同哈希；`/integrated/v1/health` database/migrations/scheduler 全 true。后端不切换，上一 release `trade-web-20261129-autobtn-d4d4c5f` 已备份至 `backups/previous-web-market-20261129-axisdrag` 可回退。

## Web 高周期断开根治：1m 缺口快速修复循环发布（2026-11-29，北京时间）

源码 **`04c31e1`**（本地已提交）发布到 **47.80.22.243（首尔服务器）**，release **`integrated-quick-04c31e1`**（current 已指向，无新 migration 走快路径）。根治 Web 15m/1h/4h 反复断开：collector 新增 `minute_gap_sweep` 每 15s 扫 40 个品种近 24h 的 1m 连续性并补一页（约 3.3 分钟轮完目录），`service.repair_recent_minute_gaps` 补分钟、`reaggregate_parent_buckets` 幂等重聚合被跳过的已收盘父桶并推实时，`repair.prewarm_majors` 按行情目录过滤 TRADIFI_PERPETUAL 品种（XAUUSDT/NVDAUSDT 等）。

**验证**：四容器 healthy，公网 health（IP 与 `ba.wow211.com` 双入口）database/migrations/scheduler 全 true；容器内四项新代码检查全 True，采集器 heartbeat 2s；部署后 24h 窗口缺口收敛验证——ETHUSDT 与 SOLUSDT 部署前的公共停机旧缺口（08:14→08:16、08:27→08:29）逐轮愈合至 1439 行、0 缺口（每轮每品种补一个缺口，两轮约 7 分钟收敛），日志无 sweep 异常。回归：market_stream 新增 4 项测试全过，trading 497 项全过。**注**：部署后另一会话在 `frontend/trade-web` 留有未提交 WIP（KlineChart.tsx、klineChart.test.mjs），未纳入本 release。

## 日本切换为信号单模块部署（2026-11-29，北京时间）

**背景**：用户拍板双服务器分工后，本次把 **8.216.45.0（日本服务器）** 从完整交易后端（4 容器：market/scheduler/redis/mysql，运行 `run_scheduler`＋`SCHEDULER_MARKET_ONLY=true`）切换为**信号模块单部署**：只保留行情采集＋信号检测，无交易/账户/推送代码。代码仍在同一仓库，通过 env 开关 `SIGNAL_MODULE_ONLY=true` 精简 `INSTALLED_APPS`/`MIDDLEWARE`/`URLConf`（见 `server/riskon/settings.py`），新增 `server/signal_engine/` 独立 app（自带 `run_signal_scheduler` 调度器与 `integration_health` 健康检查，不依赖 trading/mobile）。

**交付物**：`server/signal_engine/`（调度器、`scan.py` 信号检测、常量、健康检查命令）、`server/riskon/urls_signal.py`（仅 `/v1/health`）、`deploy/integrated/compose.signal.yaml`（仅 market/scheduler/mysql/redis，数据卷 external 复用旧卷）、`deploy/integrated/quick_deploy_signal.py`＋`quick_deploy_signal_remote.py`（日本专用密码 SSH 快速部署：构建→停旧容器→起新 mysql/redis→迁移检查→切 market/scheduler→健康检查，失败自动恢复旧容器）。`server/market_stream/retention.py`、`server/common/exceptions.py`、`rotate_encrypted_credentials.py` 按 `INSTALLED_APPS` 惰性引用业务 app，信号模式不崩溃。

**发布过程（3 轮修复）**：release **`integrated-signal-8bfca93`**（源码 `8bfca93`）最终切换成功。期间修复：① `compose env_file` 相对路径失效（release 目录结构），改绝对路径 `/opt/trade-tools-integrated/server.env`；② `compose run --no-deps` 检查容器无法解析 `mysql` 主机名，改为先停旧容器并启动新 mysql/redis 再跑迁移检查；③ 信号检测三处运行时错误（`timezone.utc` 在 Django 5.2 已移除→`datetime.timezone.utc`；retention 按 INSTALLED_APPS 判断 mobile/simplejwt；analysis JSON 字段 Decimal→float）。

**验证**：4 容器全部 healthy；`integration_health scheduler` 正常；调度器注册 4 任务（15s 心跳、60s 主要币种历史预热、每日 03:30 保留窗口清理、60s 信号检测）；信号检测首轮 `scanned=13, created=3`（BTC/SOL long、BCH short，score 20–28），`market_analysis_signal` 表正常写入；K 线表数据保留（695 万行，卷复用旧 `integrated-quick-3953705_integrated-mysql`）。

**清理**：删除旧 release 目录 `integrated-quick-3953705`/`912f169`/`a30d100`、全部 incoming 上传区、已停止的 4 个旧容器与 6 个旧镜像；日本现仅 1 个 release（`integrated-signal-8bfca93`）+ 4 健康容器，磁盘 12%。旧代码回滚点：本地 git（源码仍在仓库，日本代码即本仓库 HEAD）。

**部署方式**：日本用密码 SSH（`/tmp/ssh-jp.exp`，root@8.216.45.0），不走 quick_deploy.py（其要求 api 容器与首尔密钥）；后续部署执行 `python3 deploy/integrated/quick_deploy_signal.py`（本地先提交交付路径）。

## K线自动/手动按钮右下角＋去描边 Web 发布（2026-11-29，北京时间）

提交 **`d4d4c5f`**（本地提交，未推送 GitHub）静态 release **`trade-web-20261129-autobtn-d4d4c5f`** 原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`（`ln -s`＋`mv -Tf`）。自动/手动按钮从顶部工具栏移入图表 stage 右下角（价格条×时间条交叉区，`position:absolute; right:8px; bottom:8px; z-index:5`），去掉描边（`border:0`），选中态只留浅绿（绿字加粗＋12% 绿底）、未选中透明底灰字。构建取自提交树（`git worktree` 独立检出后打包），不掺入其他会话未提交改动；tar sha256 `c62cfdd3…` 上传前后一致，index/JS/CSS 哈希 `fd31baa8…`／`47cf70ef…`／`5954b4c1…` 与本地单链构建一致，IP 与 `ba.wow211.com` 双入口 `?cb=` 复核同哈希，线上 CSS 含 `.view-mode{…border:0;…position:absolute;bottom:8px;right:8px}`、JS 含新 title 文案；`/integrated/v1/health` database/migrations/scheduler 均 true。后端不切换，上一 release `trade-web-20261129-drawer-nav-83a4a4a` 已备份至 `backups/previous-web-market-20261129-autobtn` 可回退。

**未随本次上线（阻塞项，待其会话完成后另行发布）**：另一会话在本地未提交的后端在制品 `server/market_stream/{collector,repair,service,tests}.py`（1m 缺口快速修复＋父周期重聚合）与 `server/signal_engine/scan.py`（timezone 引用保护，17:14 仍在编辑），本次仅交付 Web 静态、未扫入提交，porcelain 门禁亦会拒绝 quick_deploy；其后端发布由其会话完成。

## 首尔服务器瘦身与部署状态修复发布（2026-11-29，北京时间）

**背景**：用户拍板双服务器分工（日本 8.216.45.0 只做行情采集+信号发现+低频推送，首尔 47.80.22.243 只做交易执行+视觉看盘数据服务）；经澄清后确认"各采各的"方案：首尔保留行情采集（看盘需要行情，直连延迟最小），日本独立采集喂信号系统（后续推进），无跨服务器行情推送链路。本项为首尔瘦身/负载优化，日本暂不改动。

**发现并修复部署状态不一致**：数据库已迁移到最新（`market_stream` 0006/0007 已应用、3 张旧表已删），但容器代码仍是旧版——镜像 tag 为模板值 `replace-with-content-revision`，缺 `retention.py` 与 `SCHEDULER_MARKET_ONLY`，`invites`/`experiences` 仍挂在 INSTALLED_APPS，`market_analysis/trend.py` 仍在，scheduler 还注册"自有趋势信号扫描"（540d091 已删）。原因：3953705 镜像已构建（release 目录、migrations 已做）但容器切换时未用正确 tag。

**处理**：`quick_deploy.py` 部署本地 HEAD `2256f90` 到首尔，release **`integrated-quick-2256f90`**（快路径：无新 migration，数据库已最新）。切换前活动命令 0／持仓 1。四容器切新镜像后：`retention.py` 存在、INSTALLED_APPS 无 invites/experiences、`trend.py` 已删、scheduler "自有趋势信号扫描"消失。

**K 线保留窗口首次手动清理**：`manage.py purge_retention`（后台 nohup）执行完成。核实 1m 数据从 2026-11-22 起（仅 7 天多，此前已有清理痕迹），本次净删超窗口 40 万行。清理后各周期行数：1m 526.4 万（7 天）、5m 210.6 万（30 天）、3m 175.6 万（30 天）、15m 150.1 万（90 天）、1h 112.4 万（180 天）、4h 55.8 万、30m 55.7 万、1d 18.2 万（永久）、2h 13.2 万、8h 2.5 万、16h 1.0 万、12h 0.5 万、3d/1w 少量。`purge_retention` 已注册每日 03:30（Asia/Shanghai）自动执行。

**磁盘与 MySQL 瘦身**：历史备份 5.3G→1.5G（删除 11-12~11-22 十份旧全量备份，保留 11-25 + 11-29 两份作为回滚点）；Docker build cache 清理 111MB；旧 tar 源码包删除。**发现 MySQL 卷 9.7G 中 binlog 占 4.7G**（K 线高频写入，默认保留 3 天，每天约 1.5G）：`SET GLOBAL binlog_expire_logs_seconds=86400` + `PURGE BINARY LOGS BEFORE NOW() - INTERVAL 1 DAY`，卷降至 6.7G。持久化：重建 mysql 容器验证发现 MySQL 8.4 中该参数**命令行设置不生效**（进程 Cmd 已带 `--binlog-expire-logs-seconds=86400` 但运行值仍 259200，mysqld-auto.cnf 优先级高于命令行参数），改用 `SET PERSIST binlog_expire_logs_seconds=86400` 写入 `mysqld-auto.cnf`（已确认运行值 86400，重启自动加载）；`compose.integrated.yaml` mysql command 保留同参数作为双层保障。磁盘 25G→18G（40G 盘 48%）。

**验证**：6 容器全部 healthy，IP 与 `ba.wow211.com` 双入口 `/integrated/v1/health` 的 database/migrations/scheduler 全 true，Web 静态 200，scheduler 任务清单（交易任务＋主要币种历史预热＋数据库保留窗口清理，无趋势信号扫描），market 采集正常（个别币种补线被币安 maintenance 拒绝属正常）。Web 端确认无需改动：币种列表只加载一次（symbols+tickers）、价格走 WS ticker.batch 500ms 聚合、K 线全局共享 2 条 WebSocket 订阅。MySQL 内存 864M/1G 接近上限，数据清理后 IO 压力下降，暂不调参，待观察。

## 精简无引用 app 与数据库保留窗口清理发布（2026-11-29，北京时间）

源码 **`3953705`**（本地已提交，未推送 GitHub）发布到 **47.80.22.243（首尔服务器）**，release **`integrated-quick-3953705`**（current 已指向）。移除前端无引用且无路由的 `invites`／`experiences`／`plans`（INSTALLED_APPS、路由、目录全删），`market_stream.0007_drop_legacy_apps_tables` 在生产库 DROP 3 张表（`invite_code`、`trading_experience`、`trading_plan`）；删除前导出 `trading_experience` 8 行备份 `integrated-20261129-research-drop-b20f277/trading_experience-8rows.sql.gz`（2.2K，gzip 校验通过）。

新增 `market_stream/retention.py` 保留窗口清理：K 线按周期保留（1m 7 天／3m 5m 30 天／15m 30m 90 天／1h 180 天／2h–16h 365 天，日线永久，按客户端图表 1500 根上限设定），图表诊断 7 天、资金投递记录 90 天、过期 JWT 黑名单与 session；scheduler 每日北京时间 03:30 执行（job `purge_retention`），管理命令 `manage.py purge_retention` 可手动触发，分批删除防锁表。首次清理在发布后手动执行，目标把 K 线表从 1362 万行降至约 150 万行以内。

受控迁移流程：一致性全库备份 `integrated-20261129-lean-3953705/integrated-before.sql.gz`（516M，gzip 校验通过）→ 切换前活动命令 0／持仓 1 → 新镜像 `tradetools-integrated:integrated-quick-3953705` 执行 `migrate --noinput` 应用 0007 后切换四容器。验证：3 张旧表计数 0、`django_migrations` 含 `market_stream 0007`、四容器 healthy、公网 health（IP 与 `ba.wow211.com` 双入口）database／migrations／scheduler 全 true。旧 release `integrated-quick-d6ba62f` 保留可回退。

## 信号研究功能彻底删除·受控迁移发布（2026-11-29，北京时间）

源码 **`b20f277`＋`d6ba62f`**（本地已提交，未推送 GitHub）发布到 **47.80.22.243（首尔服务器）**，release **`integrated-quick-d6ba62f`**（current 已指向）。删除 `server/signal_research/` 目录（空包与 0001–0004 历史迁移），新增 `market_stream.0006_drop_signal_research_tables` 在生产库 DROP 4 张空表（`signal_research_strategy`、`signal_research_sample`、`signal_research_ai_model`、`signal_research_researchaimodelselection`；删除前核对 0 行，`researchaimodelselection` 有 FK 引用 `ai_model`，先删引用方）。

带 migration 未走快速路径：先做一致性备份 `integrated-20261129-research-drop-b20f277/integrated-before.sql.gz`（516MB，`gzip -t` 与 SHA-256 `08487009…` 校验通过，目录 0700／文件 600），切换前活动命令 0／持仓 1，新镜像 `tradetools-integrated:integrated-quick-d6ba62f` 执行 `migrate --noinput` 应用 0006 后切换四容器。验证：`signal_research%` 表计数 0、`django_migrations` 含 `market_stream 0006`、四容器 healthy、公网 health database／migrations／scheduler 全 true。迁移预检曾因 `migrate --check` 拒绝未应用迁移中止（快速路径不支持迁移），转为受控手动流程；镜像与 release 目录已清理失败中间产物，旧 release `integrated-quick-540d091` 保留可回退（含未删研究表的旧镜像）。

## 删除行情/信号判断→推送触发后端发布（2026-11-29，北京时间）

源码 **`540d091`** 已推送并经 `quick_deploy.py` 发布到 **47.80.22.243（首尔服务器）**。移除 `market_analysis/trend.py`、scheduler `trend_signal_scan` job 与趋势测试；保留通知投递路径／通知模型／APNs dispatcher／iOS 通知管理器与信号历史页。发布后 scheduler 不再运行趋势信号扫描，不再产生新的内部行情/信号 APNs 推送；在途已入队投递按原有租约收敛。无新增 migration，快速路径未做数据库备份。`manage.py check` 无问题、`trading.test_scheduler_connections mobile.test_push market_analysis` 22 项通过；mobile 全量／TradingApiTests 本地挂起属环境问题（不引用被删模块），未作为本次断言依据。

## Web 顶部交易抽屉发布（2026-11-29，北京时间）

提交 `3d1f707` 已部署到 **47.80.22.243（首尔服务器）** 的静态 release `trade-web-20261129-trade-drawer-3d1f707`，原子切换 `/opt/trade-tools-integrated/web/integrated/market`。IP 与 `ba.wow211.com` 双入口页面和资源均返回 200，index/JS/CSS hash 分别为 `a9f3ea13…`、`e5fe82d8…`、`544303b8…`。后端未切换，上一版 `trade-web-20261128-iosrt-22065f2` 保留回滚。

提交 `8cf25d7` 已更新为 **`trade-web-20261129-trade-drawer-flow-8cf25d7`**。抽屉现在位于工具栏下方的 K 线正常布局流，展开时压缩 K 线区域，不覆盖工具栏。委托／历史改为单行信息列，操作列与持仓对齐，“交易”“自动”按钮补充图标。后端未切换，上一版 `trade-web-20261129-trade-drawer-3d1f707` 保留回滚。

提交 `26af399` 已更新为 **`trade-web-20261129-trade-drawer-rows-26af399`**。委托／历史与持仓统一字体和抽屉高度，最多显示 4 条，移除抽屉右上角收起按钮，交易箭头按展开状态切换方向。后端未切换，上一版 `trade-web-20261129-trade-drawer-flow-8cf25d7` 保留回滚。

## Web 交易抽屉历史分页发布（2026-11-29，北京时间）

提交 **`05ad966`** 已推送 `codex/integrated-ios`，静态 release **`trade-web-20261129-trade-drawer-history-05ad966`** 已原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。历史抽屉首批 10 条，滚动到底部按 `pagination.has_next` 分页追加，委托继续最多 4 条。持仓、委托、历史固定相同抽屉高度，委托操作按钮与持仓保持同一行末列，交易对使用主币种＋缩小 `/USDT`。同时修正历史页对后端 `has_next` 字段的读取。后端容器和交易逻辑未切换，上一版 `trade-web-20261129-trade-drawer-rows-26af399` 保留回滚。

IP 与 `ba.wow211.com` 双入口均返回 200，index/JS/CSS SHA-256 前 16 位分别为 `c6efe8efbdb3e3e6`、`7b97002acc79aac2`、`057874dd24bcd9bb`。`/integrated/v1/health` 的 database、migrations、scheduler 均为 true，Nginx 配置检查和 reload 通过。

## Web 交易抽屉快照加载与列表标题发布（2026-11-29，北京时间）

提交 **`95dbd7a`** 已推送 `codex/integrated-ios`，静态 release **`trade-web-20261129-trade-drawer-history-95dbd7a`** 已原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。持仓、委托、历史的多空标记统一为红绿圆角方块，持仓交易对显示为主币种＋缩小 `/usdt`，委托和历史增加列标题。历史抽屉首屏和分页使用已有 `snapshot=local` 快照接口，避开同步 Binance 成交／账单补查导致的长耗时与 15 秒浏览器超时。后端容器和交易逻辑未切换，上一版 `trade-web-20261129-trade-drawer-history-05ad966` 保留回滚。

IP 与 `ba.wow211.com` 双入口均返回 200，index/JS/CSS SHA-256 前 16 位分别为 `6c23189e3fe38ef5`、`87021bda44054f83`、`80462fbd31ef10cc`。`/integrated/v1/health` 的 database、migrations、scheduler 均为 true，Nginx 配置检查和 reload 通过。

## Web 历史标题列对齐发布（2026-11-29，北京时间）

提交 **`a8f6f61`** 修复历史列表标题网格少一列造成的标题与内容错位，补齐“时间”列并同步桌面、窄屏、移动端列数。静态 release **`trade-web-20261129-trade-drawer-history-a8f6f61`** 已原子切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/integrated/market`。IP 与 `ba.wow211.com` 双入口均返回 200，Nginx 配置检查和 reload 通过，后端未切换，上一版 `trade-web-20261129-trade-drawer-history-95dbd7a` 保留回滚。

## Web 静态同步发布（2026-11-28，北京时间）

提交 `22065f2` 对应的静态包已部署到 **47.80.22.243（首尔服务器）** 的 `trade-web-20261128-iosrt-22065f2`，通过 `/opt/trade-tools-integrated/web/integrated/market` 原子切换。IP 与 `ba.wow211.com` 双入口 index/JS/CSS 哈希分别为 `aec9d54a…`、`7ca4ae9b…`、`e0fe3ed4…`，页面与资源均返回 200，`/integrated/v1/health` 的 database、migrations、scheduler 均为 true。上一版 `trade-web-20261128-linehit-97cda87` 保留回滚。

## iOS K 线实时链路改造发布（2026-11-28，北京时间）

完整提交 **`253f84b`** 已部署到 **47.80.22.243（首尔服务器）**，后端 release 为 **`integrated-quick-253f84b`**，api、market、worker、scheduler 四容器均 healthy，`/integrated/v1/health` 的 database、migrations、scheduler 均为 true。iOS 行情页实时消费拆为控制／K 线／ticker 三条 lane（`RealtimeClient` 按 lane 过滤），`MarketRealtimeStore` actor 做 symbol、eventTime 与重复包校验，`KlineIngressState` 兼容新 `closedSequence` 收盘水位缺口恢复，`ChartFrameScheduler` 在 16ms 窗口内合并 forming 帧、收盘与恢复帧立即发布。验证：iOS 27.2 `RefreshTest` 模拟器编译通过，`MarketRealtimeStoreTests`＋`ChartEngineCoreTests` 183 项通过、0 失败；Web `npm test`／`npm run build` 通过。Web 静态沿用 `trade-web-20261128-linehit-97cda87`（IP 与 `ba.wow211.com` 双入口 index/JS/CSS 哈希 `aec9d54a…`／`7ca4ae9b…`／`e0fe3ed4…`）。客户端本身未上传 TestFlight、未实机验收；本 release 全部提交已推送 GitHub（远程 HEAD 253f84b）。

## 划线工具命中区放大 Web 发布（2026-11-28，北京时间）

提交 **`97cda87`** 已切换到 **`trade-web-20261128-linehit-97cda87`**，目标为 **47.80.22.243（首尔服务器）**。划线的横／竖线原本是零高／零宽元素，可点击区只有 1～6px 的边框本身；新增 `::before` 隐形命中条带（横线上下各 7px、竖线左右各 7px，共 14px）后，指针落在线上或两侧约 6px 内都能选中／拖动，可见边框坐标不变。本地内置浏览器注入同结构元素验证：横／竖线在 −5～+8px 偏移均可命中（原为 2px），事件正确落到宿主元素监听器；`npm test`、`npm run build`、`git diff --check` 通过。发布：IP 与 `ba.wow211.com` 双入口 index/JS/CSS 哈希 `aec9d54a…`／`7ca4ae9b…`／`e0fe3ed4…` 与本地一致，`/integrated/v1/health` 三项 true。后端不切换，上一 release `trade-web-20261128-1hforming-6c50464` 记入 `backups/previous-web-market-20261128-linehit` 可回退。

## Web 高周期 forming 尾根修复发布（2026-11-28，北京时间）

Web 静态提交 **`6c50464`** 已切换到 **`trade-web-20261128-1hforming-6c50464`**，目标为 **47.80.22.243（首尔服务器）**。IP 和 `ba.wow211.com` 双入口均返回最新 JS `DwNFGGI6`，健康检查通过。修复规则是只有聚合周期最后一根源 1m 收盘时才关闭 1h／4h 等高周期桶，之前的早期 1m close 不再锁住当前高周期尾根。后端沿用 healthy 的 `integrated-quick-87da79d`。

## K 线 live 发布分块优化（2026-11-28，北京时间）

针对选中交易对在全市场 live 发布批次中等待过久的问题，提交 **`87da79d`** 已部署到 **47.80.22.243（首尔服务器）** 的 **`integrated-quick-87da79d`**。市场采集器现在把 live K 线 Redis 发布拆成每批 32 条，减少单次 Redis pipeline 对选中交易对的阻塞。四个应用容器 healthy，health 三项通过。Web 静态资源沿用上一版 `trade-web-20261128-realtime-cf8756b`，没有重新切换静态产物。

## iOS sequence 兼容修复发布（2026-11-28，北京时间）

针对首轮实时分流发布后发现的 iOS ingress 兼容风险，完整提交 **`cf8756b`** 已部署到 **47.80.22.243（首尔服务器）**。后端 release 为 **`integrated-quick-cf8756b`**，四个应用容器 healthy，health 三项通过。K 线保留旧的全局 `sequence`，closed 事件额外增加 `closedSequence`，旧 iOS 客户端继续按原序列处理。

Web 静态 release 已切换为 **`trade-web-20261128-realtime-cf8756b`**。IP 和 `ba.wow211.com` 双入口返回 JS 哈希 `d767f43e…`、CSS 哈希 `b27473e1…`，线上 JS 含 `closedSequence`。上一版 `trade-web-20261128-realtime-744fb64` 和后端 `integrated-quick-744fb64` 保留可回退。

## Web 实时行情分流发布（2026-11-28，北京时间）

完整工作区提交 **`744fb64`** 已部署到 **47.80.22.243（首尔服务器）**。后端 release 为 **`integrated-quick-744fb64`**，api、market、worker、scheduler 四个容器均 healthy，`/integrated/v1/health` 的 database、migrations、scheduler 均为 true。数据库、Redis 和 MySQL 未替换，没有应用 migration，也没有执行真实交易或资金操作。

Web 静态 release 为 **`trade-web-20261128-realtime-744fb64`**，已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`。IP 入口和 `ba.wow211.com` 均返回 200，index 哈希 `1576fcc3…`，JS 哈希 `fbdbd930…`，CSS 哈希 `b27473e1…`，线上 JS 已包含 `market.ticker.batch`。上一 Web release `trade-web-20261128-kline3m-e6d66fc` 保留可回退。

本次发布包含 Web ticker 批量事件、ticker／K 线双 WebSocket、ASGI K 线优先队列、closed K 线 sequence 缺口恢复和前端尾部重绘合并。iOS 客户端未随本次发布，旧 `market.ticker` 协议由后端 fanout 兼容展开。后端保留原 K 线全局 sequence，并额外发送 `closedSequence`，避免影响旧 iOS ingress。

## 3 分钟 K 线桶宽修复（1m 根不再追加进 3m 图）Web 发布（2026-11-28，北京时间）

用户确认截图为 3 分钟周期，要求按分析方案直接实现并全量提交推送部署。根因：`lib/analysisIndicators.ts` 的 `intervalSeconds` 缺 `3m`，`KlineChart` 两处 `intervalSeconds[selectedInterval] ?? 60` 静默按 60 秒取桶；实时层只订阅 1m（`lib/realtime.ts` 固定 `intervals: ["1m"]`，大周期客户端聚合），于是同一 3m 桶内的 540/600 各成一根，180 秒历史间距右侧接上 60 秒间距＝右侧蜡烛挤叠。修复：新增 `knownIntervals`/`chartIntervals`/`isChartInterval`，`intervalSeconds` 改 `Record<KnownInterval, number>` 并补 `"3m": 180`；`KlineChart` 的 `INTERVALS`/`ChartPreference.interval`/`intervalRef` 收为 `ChartInterval`，两处 `?? 60` 删除；`analysisSnapshot` 的 `indicatorIntervals` 标 `SourceInterval[]` 并去掉冗余断言，`buildIndicatorRow` 参数收为 `KnownInterval`。缺周期自此是编译错误（独立样例实证 TS2741 与 TS2322＋TS7053）。测试：`candleMerge.test.ts` 首次走派生路径（9 个图表周期桶宽逐一核对、540/600 同桶只剩一根、3m/5m/15m 整桶 1m 只加一根且全部落周期边界＋时间严格递增、ticker 种子根同边界）；`klineChart.test.mjs` 契约锁定新声明并禁止 `?? 60`；把 3m 故意改成 60 秒后测试报 `3m must map to 180s, got 60` 且 exit=1（红灯确认）。提交 **`e6d66fc`**，`npm test` 全绿、`npm run build`、`tsc --noEmit`、`git diff --check` 通过。

发布：release **`trade-web-20261128-kline3m-e6d66fc`** 原子切换 47.80.22.243（首尔服务器，`ln -s`＋`mv -Tf`），tar 包 sha256 `5927d9b6…` 上传前后一致；index/JS/CSS 哈希 `58acc63e…`／`88076e4d…`／`b27473e1…` 与本地构建一致，ba.wow211.com 与 47.80.22.243（首尔服务器）HTTPS 双入口 `?cb=` 复核同哈希（CSS 未改，沿用 `b27473e1`），线上 JS 含 `"3m":180` 标记；`/integrated/v1/health` database/migrations/scheduler 均 true。构建取自提交树（`git worktree` 独立检出后打包），不掺入其他会话未提交改动。后端不切换，上一 release `trade-web-20261128-autobtn-3b968d4` 记入 `backups/previous-web-market-20261128-kline3m` 可回退。3m 尾根实时表现需线上带 WSS 目检验收。

**未随本次上线（阻塞项，待用户拍板）**：另一会话正在实时改 `server/market_stream/{bus,fanout,websocket}.py` 与 `frontend/trade-web/src/{lib/realtime.ts,lib/binance.ts}`（`docs/plans/2026-11-28-market-realtime-latency-design.md` 任务 1‑5，最后写入 06:20，任务 3‑5 前端未完成、计划要求的 `test_fast_path`/`test_fanout`/`test_coordination` 断言尚未补）。`market_stream` 112 项在隔离环境通过（唯一 error 是缺 `MARKET_TEST_REDIS_BINARY` 的既有环境限制）。风险实证：`bus.py` 把 `market.kline` 的 closed 事件改用独立序列作用域（`integrated:sequence:market.kline:{key}:closed`），而 iOS `ChartStreamKey` 仅 `(symbol, interval)`、`KlineIngressState.accept` 在分流 closure 之前先要求 `sequence == last + 1`，否则判 `.ignoredDuplicateOrLate`；两条计数器一快（forming 每分钟多次）一慢（closed 每分钟一次），上线后 iOS 会把收盘根整批当过期丢弃。该后端改动须先补 iOS 侧配套或改回单一计数器，再随后续后端 release 上线。

## 收起钮回抽屉内顶栏＋面板默认盘面（盘面｜交易带图标）＋自动/手动合并为单开关 Web 发布（2026-11-28，北京时间）

用户三点：① 展开态收起钮放回抽屉内部顶部（不再浮在抽屉外）；② 交易/盘面按钮互换，盘面在前、交易在后，默认停在盘面，两钮加图标；③ K 线右上角自动/手动合并为一个「自动」按钮，未选中＝手动、选中＝自动。实现：`.positions-dock` 去 `position: relative`、删除 `.positions-dock-open-toggle` 浮动规则，恢复 `.positions-dock-topbar`（`flex:none`＋居中＋`padding:4px 0`）作为抽屉首行，芯片仍 `min-width:108px` 居中；`pulse-mode-toggle` 两按钮改序为 盘面(`LayoutDashboard` 13px)→交易(`ArrowLeftRight` 13px)、`insightMode` 默认 `"pulse"`、按钮加 `inline-flex`＋`gap:5` 容纳图标；`KlineChart` 删除 `.view-mode` 双按钮组与 `role="group"`，改单个 `view-mode` 按钮，`aria-pressed={viewMode === "auto"}`，选中态走 `.view-mode.active`（绿描边＋12% 绿底＋600 字），未选中透明描边防漂移，点击在 auto↔manual 间切换（切回 auto 沿用 `viewModeApplyRef("auto") + resetView()`，切 manual 沿用原手动分支）。实测（本地 vite，720px 视口）：抽屉内 topbar 距抽屉顶 1px、芯片 108px 且与抽屉中线 delta 0、列头在其下方、`position: static`；面板默认 `aria-pressed` 为 盘面 true／交易 false、两钮均含 svg 图标、TradePanel 初始 hidden；工具栏右侧顺序 chart-refresh→view-mode→indicator-master→insight-toggle，单按钮 37×28，点击后 `pressed=false`＋边框转透明＋title 改「当前手动缩放，点击切为自动」，再点恢复绿芯片。契约测试同步：klineChart 锁 `.view-mode.active` 绿芯片＋禁 `>手动</button>`＋锁抽屉内 topbar，tradePanel 锁默认 pulse、盘面在交易之前、两图标存在。`npm test` 十项全绿、`npm run build` 通过、`git diff --check` 干净。本地提交 **`3b968d4`**（未推送）。Web release **`trade-web-20261128-autobtn-3b968d4`** 原子切换（目标 **47.80.22.243（首尔服务器）**，`ln -s`＋`mv -Tf`），index/JS/CSS 哈希 `d49d9a0f…`／`d74c15da…`／`b27473e1…` 与本地单链构建一致，ba.wow211.com 与 IP 双入口 `?cb=` 复核同哈希，线上 CSS 含 `.positions-dock-topbar`／`.view-mode.active`／`min-width:108px`、JS 含新 title 文案；`/integrated/v1/health` database/migrations/scheduler 均 true。后端不切换，上一 release `trade-web-20261128-uicompact-333c1fc` 保留可回退。宽屏桌面排列与手动模式拖动/自动复位归线上验收。

## 持仓钮加长一倍并移出抽屉＋右上角／开仓方式／盘面切换压缩改版 Web 发布（2026-11-28，北京时间）

用户五点：① 持仓开/关钮再加长一倍；② 抽屉打开后关闭钮移出抽屉，落在指标附图区紧贴持仓区上边缘；③ 右上角自动/手动/指标四钮缩到与右侧图标方块按钮同量级；④ 市价开仓/限价挂单缩小并改时间周期式下划线；⑤ 盘面/交易改顶部大按钮并去掉“交易”标题。实现：`.positions-dock-toggle` 加 `min-width: 108px`＋内容居中（收起态状态条与展开态同宽，实测 54→108px）；展开态改 `.positions-dock-open-toggle` 绝对定位 `bottom: 100%`＋`left: 50%`＋`z-index: 6`，删除 `.positions-dock-topbar` 独立行，实测钮下缘距抽屉上沿 1px、与抽屉同中线 463px；`.view-mode`／`.indicator-master` 统一 28px 高、11px 字、指标图标 15→13px，实测组宽 110→70px、指标钮 67→46px；`.trade-type-row` 去边框改 `button.active::after` 2px 绿下划线，实测 68×29px；`insight-panel` 顶部删除 MARKET PULSE 眉题与 h2 标题，`pulse-mode-toggle` 改整宽“交易｜盘面”二段按钮（实测 45px 高、选中沿用自动/手动同款绿芯片），`aside` 改用 `aria-label`，未使用的 `ArrowLeftRight` 导入删除。契约测试同步改锁（klineChart 的 topbar 断言换为 open-toggle 定位与 108px、字号断言换为 28px/11px；tradePanel 的绿芯片断言换为下划线与二段按钮）。`npm test` 十项全绿、`npm run build` 通过、`git diff --check` 无空白问题。本地提交 **`333c1fc`**（未推送）。Web release **`trade-web-20261128-uicompact-333c1fc`** 原子切换（目标 **47.80.22.243（首尔服务器）**，`ln -s`＋`mv -Tf` 单链切换），index/JS/CSS 哈希 `389cce6b…`／`125d0be5…`／`e8bc0e99…` 与本地单链构建一致，ba.wow211.com 与 IP 双入口 `?cb=` 复核同哈希，线上 CSS 已含 `positions-dock-open-toggle`、`min-width:108px`、`trade-type-row button.active:after`、`pulse-mode-toggle button` 四项标记；`/integrated/v1/health` database/migrations/scheduler 均 true。后端不切换，旧 release `trade-web-20261128-dockcenter3-f263e80` 保留可回退。本地浏览器视口仅 720px，宽屏桌面排列与四项最终观感归线上验收。

## 持仓钮最终归位：收起＝底部状态条内 K 线中线居中，展开＝列表上方 topbar 居中（关闭即卸载）Web 发布（2026-11-28，北京时间）

用户澄清：持仓钮初始应放在 K 线区域中线最下方的空白条（状态条）上，而不是持仓列表里；列表打开后，关闭按钮放在持仓列表以外的上方居中。实现：删除 PositionsDock 内 closed-wrap 渲染，收起态改由 App 状态条渲染 `.statusbar-dock-toggle`（absolute left=实测 chart-workspace 中心 x，ResizeObserver＋window resize 重算，随面板/助手显隐更新）；展开态保留 `.positions-dock-topbar` 居中芯片，且 `if (!open) return null` 整体卸载，消除收起时残留的 1px 边框线。实测（本地 vite＋sqlite）：收起 btnCenter==wsCenter（delta 0）且按钮矩形完全落在状态条内、无 .positions-dock 残留；点开后 topbar 芯片居中（delta 0）、位于列表体上方、状态条钮消失；再收起回归正常。截图目检通过。Web release **`trade-web-20261128-dockcenter3-f263e80`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `66d06ccb…`／`cc61823d…`／`f291175d…` 与本地单链构建一致，ba.wow211.com 复核同哈希（tt.wow211.com 当前 NXDOMAIN，以 ba 入口为准）。契约测试标记同步更新。后端不切换，旧 release 保留可回退。

## 输入框降至34px＋持仓钮改K线居中（收起贴底边、展开抽屉外顶部）Web 发布（2026-11-28，北京时间）

用户两件：① 交易模块输入框再缩窄（40→34px，限价/止损输入、止损金额盒、止盈策略盒同步）；② 持仓钮位置：收起时＝最下边条**居中（相对 K 线图中心）**；展开时＝**抽屉外**顶部居中（独立 topbar 行，不再在标题行内）。实现：.positions-dock-closed-wrap 绝对定位 workspace left:50% bottom:2px；展开渲染 .positions-dock-topbar（居中芯片行，位于 head 上方即抽屉外）；head 操作列恢复纯标题，pd-op-head 清除。实测：收起 centered=true（偏差<8px）、inputH 34px；展开 topbar 在 head 之上、居中、closed-wrap 消失；截图目检芯片悬于抽屉顶外居中。Web release **`trade-web-20261128-dockcenter-04a444b`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `cb28b48b…`／`267f9166…`／`0fd707e6…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 工具图标选中态＝加粗变绿无背景（悬浮去背景态）Web 发布（2026-11-28，北京时间）

用户：工具栏图标点击后不要背景，改为图形加粗＋变绿；悬浮也不加背景。实现：.position-tool-trigger.{long,short,guide-line}.is-active 统一 color var(--green)＋background transparent（原绿/红/蓝 14% 底全去除）；is-active svg stroke-width 2.6 加粗；hover 仅文字色变化无背景。实测：多头/横线选中 bg=rgba(0,0,0,0)、color rgb(0,168,143)、svg 描边 2.6px；截图目检图标加粗绿色无底。Web release **`trade-web-20261128-toolactive-fd42c65`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/CSS 哈希 `e3ca5616…`／`6d931010…` 与本地单链构建一致，ba 复核同哈希。后端不切换，旧 release 保留可回退。

## 横线右轴价签对齐现价标签造型 Web 发布（2026-11-28，北京时间）

用户要求划线价签与当前价格标签造型/位置/数字位置一致。实现：.chart-line-axis-tag 字号 11→12px（同轴标）、padding 2/6→3/6px、line-height 1.2、text-align right、右缘 flush 0px＋translateY(-50%) 保持；实测价签 font 12px/高 20.4px/pad 3px 6px/右距 0，与现价芯片（红 59827.0）完全同款；价格数字沿用 priceScaleFormatter 分档与现价标签同格式。Web release **`trade-web-20261128-linetag-f88b458`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/CSS 哈希 `21c62eb1…`／`5eee3050…` 与本地单链构建一致，ba 复核同哈希。后端不切换，旧 release 保留可回退。

## 画线菜单点选即关＋纵向长图例＋选项扩充 Web 发布（2026-11-28，北京时间）

用户三件：① 菜单选项点完即收起（此前选完仍停留）；② 选项纵向排列、示意线加长（约设置条一半＝76px）、文字加大（11px），实线/虚线/颜色均同规格（颜色菜单也改图例行＋色名）；③ 选项扩充。实现：changeLineStyle 末尾 setLineMenu(null)；.chart-line-options flex-direction:column、选项按钮 flex 行＋pd-line-sample-lg 76px；粗细 1-6px（LINE_WIDTHS）、线型 实线/虚线/点线（LINE_STYLES，ChartLineStyle 增 dotted，校验/默认同步）、颜色 7 色带中文名（绿红蓝金白紫粉，LINE_COLOR_NAMES）；菜单 min-width 160。实测：粗细菜单 6 项 column/76px/11px，点 2px 即关且 line=2、defaults 同步；颜色 7 项点紫即关 color=#A78BFA；截图目检紫色 2px 线与图例条。Web release **`trade-web-20261128-linemenu-fe9b154`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `4c45df80…`／`fe454cce…`／`380e96d5…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 十字线时间轴标签条 Web 发布（2026-11-28，北京时间）

用户要求在十字线竖线与时间轴交点处加具体时间条（参考 TradingView 样式但适配本站配色）。实现：crosshair state 增 time（吸附 bar 序号→data()[idx].time，越界按周期外推）；`.kline-crosshair-time` 芯片贴时间轴底部（bottom:2px、translateX(-50%) 居竖线、左右 clamp 78px），格式"周六 2026-11-28 00:30"（中文周几＋日期＋时分，tabular-nums）；本站样式＝bg-elevated 深底＋line-bright 描边＋4px 圆角＋白字 10px（非参考图的纯黑块）。实测：竖线处标签文本正确、居中贴轴、样式命中。Web release **`trade-web-20261128-crosstime-f5e94c8`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `0c3b4990…`／`360fd78c…`／`41b3049c…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 画线可拖动＋指针手形/抓握＋编辑条图例化＋设置持久化 Web 发布（2026-11-28，北京时间）

用户两件：① 横线无法上下拖动；悬停要手形指针（非上下箭头），按下拖动要 grabbing 抓握形；② 粗细与颜色分开设置且直接显示（色块、线段图例＋几px、实/虚图例），并保存上次设置。实现：lineDrag 状态入 liveRef，线 onPointerDown 选中同时起拖（preventDefault 防 pan），move 按方向更新 price/time，up 清 body cursor；.chart-line-tool cursor:pointer＋:active grabbing（拖动中 body grabbing＝苹果闭手形）；编辑条三按钮＝粗细（当前色线段图例＋Npx）、线型（实/虚图例）、颜色（当前色块），菜单分别带图例；changeLineStyle 同步写 localStorage `trade-web-chart-line-defaults`，新建线继承（lineDefaultsRef 防闭包过期）。实测：拖动 price 61091.7→60375.3 下移✓、hover computed cursor=pointer、松手 body 复原；编辑条 labels 粗细/线型/颜色＋sample/swatch；改金色虚线后 stored 正确、删线重画自动继承；截图目检金色虚线与图例条在位。Web release **`trade-web-20261128-linedrag-758819b`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `889743e4…`／`7e0a1ad2…`／`f5a0e764…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 收起态持仓钮归位 K 线区右缘（与展开态同 x）Web 发布（2026-11-28，北京时间）

用户指正：收起时按钮错放在整窗口最右（状态栏），应与展开态一样贴 **K 线区域右缘**。修正：状态栏钮删除；收起态芯片改 `.positions-dock-closed` 绝对定位于 chart-workspace 右下（right:4px/bottom:4px，workspace 补 position:relative），与展开态 head 第 9 列芯片同一 x（两态距 K 线右缘均 4px 实测）；展开时收起钮消失。Web release **`trade-web-20261128-dockalign-42322a8`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `d6d21462…`／`30177e41…`／`8e08faf9…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 清除全部按钮改用「自动清理」SVG 图标 Web 发布（2026-11-28，北京时间）

用户提供 ~/Downloads/自动清理.svg 替换工具栏清除钮图标，颜色沿用现版钮色。实现：KlineChart 内联 svg（viewBox 0 0 1024 1024、16px、path fill=**currentColor**——原文件硬编码 #000000 已改，随 .chart-tool-clear 的 var(--muted) 与 hover var(--text)），移除 lucide Brush 导入。实测：svg 在位、fill currentColor、钮色 rgb(161,165,174) 与其他图标一致、Brush 已去除；截图目检新图标居工具组右端。Web release **`trade-web-20261128-clearicon-14edca2`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `9eb021b5…`／`db92b229…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 viewBox。后端不切换，旧 release 保留可回退。

## 持仓钮双位置右端化（展开＝标题行右端不撑宽、收起＝状态栏右端）Web 发布（2026-11-28，北京时间）

用户按截图红框指明：展开时按钮放标题行最右端（与"操作"同格 space-between，**不得把标题行撑宽**）；收起时放最底状态栏右端（非居中）。实现：PositionsDock head 第 9 列 pd-op-head（操作＋芯片钮，150px 列内容纳不增列）；App 状态栏钮改 `{!dockOpen && ...}` 且 CSS 右对齐 right:12px；展开时状态栏钮隐藏。实测：收起 atRight=12、无 head 钮；展开 headRight=4、headW=485＝rowW（未变宽）、状态栏钮消失；截图目检芯片在"操作"列右端对齐。Web release **`trade-web-20261128-dockpos2-794e116`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `795f5cfb…`／`ae7241e7…`／`9cda992c…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 止盈/平仓改纯加粗文字（黄/绿、无边框底色）Web 发布（2026-11-28，北京时间）

用户：两按钮改加粗文字、去边框底色、字色黄与绿。实现：.pg-tp-btn（含 is-running）＝#F5B942 金黄 700 字重、border 0、bg transparent（主题 --accent-strong 暗色为白不可用，取图表金线同色）；.pg-close-btn＝var(--green) 700、无边框底色；hover 下划线。持仓页 footer 同类同步生效。实测：tpColor rgb(245,185,66)/700/0 边框/透明底、clColor rgb(0,168,143)/700；截图「自动止盈中」金黄、「立即平仓」绿纯文字。Web release **`trade-web-20261128-textbtn-6673efd`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `7a3a4e1a…`／`bd16b6b9…`／`a8cf28e8…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 持仓钮回最底状态栏＋运行中绿框绿字＋按钮降高＋4行预留校准 Web 发布（2026-11-28，北京时间）

用户：① 运行中按钮文案「自动止盈中」＋绿色线框绿字（去填充）；② 立即平仓保留；③ 两按钮高度统一缩窄；④ 持仓展开钮回到**最底状态栏**（K 线下方不留常驻条，收起时坞仅 1px 边框）。实现：toggle 移回 statusbar 居中（绿 14% 底无描边芯片）；PositionsDock 收起时不渲染 head/body；.pg-tp-btn.is-running 改 border green＋bg transparent；两按钮 padding 2px（高 21px 统一）；行高 34px→4 行预留 136px。实测：收起 dockH=1、钮在状态栏居中；运行中 tpText=自动止盈中/边框绿/底透明/字绿；tpH=clH=21；6 行替身 listH=136 可见 4 行。Web release **`trade-web-20261128-dockbtn-9c9c2e1`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `607e1eee…`／`bd16b6b9…`／`02307dd0…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 持仓钮并入标题行同水平线＋标题行降高＋绿底无描边 Web 发布（2026-11-28，北京时间）

用户三件：① 展开时持仓钮要与列标题同一水平线（原独立顶栏在标题上一行）；② 标题行太高要降；③ 按钮加底色去描边、颜色自定。实现：删 `.positions-dock-bar`，toggle 移入 `.positions-dock-head` 第 9 列（pd-op-head：标题左＋按钮右 space-between），标题行常显（收起时即唯一行）；head padding 3px（行高 27px）；toggle 去 border、底 color-mix(green 14%)、字绿、hover 24%。实测：收起仅标题行（body false）、展开钮与标题中心差<8px 同线、headH 27、border 0、bg 绿 14%、listH 176 不变。Web release **`trade-web-20261128-dockhead2-ea11cf8`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `f68133b5…`／`e6349ab0…`／`119195d9…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 持仓抽屉固定预留 4 行＋按钮/操作贴右缘（弹性列窄屏自适应）Web 发布（2026-11-28，北京时间）

用户两件：① 列表不管几笔都**预留 4 行空间**（原 max-height 随内容缩→改固定 height:176px）；② 顶栏芯片与行内「止盈/平仓」按钮**贴右边缘**。根因补充：行原 min-width:1020 固定列在窄屏横滚→按钮被推出可视右缘（实测偏差 -601px）；改弹性 fr 列（min-width:0）＋≤900px 隐藏保证金/市价止盈两列＋操作列 minmax(150px,1.7fr) 防按钮溢出压列；行/顶栏 padding-right 4px。实测（720px 窄屏）：1 笔时 listH=176（4 行预留）、无横滚、芯片与操作右缘距=4px、止损列与按钮无重叠。Web release **`trade-web-20261128-dockfit-99f6b04`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `6680d983…`／`ec6526ba…`／`a4f6674c…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 持仓抽屉顶栏右芯片按钮＋列表限高 4 行 Web 发布（2026-11-28，北京时间）

用户终案：按钮统一放**抽屉顶栏右侧**（带描边＋底色芯片），收起时顶栏即 K 线下边条、按钮居其右缘；展开时列表在顶栏下方、**最多 4 行高**超出内滚（隐藏滚动条）；状态栏旧居中按钮移除。实现：PositionsDock 顶栏 `.positions-dock-bar`（26px、justify-end）常显，toggle 芯片 1px line-bright 描边＋panel-hover 底；body＝表头＋list（max-height:176px＝4×44px 行高）；App 删 statusbar toggle 与 wsH/ResizeObserver。实测：按钮距 workspace 右<20px、描边 1px/底 rgb(32,34,37)、状态栏无旧钮；6 行替身下 listH=176、可见 4 行、scrollable=true。Web release **`trade-web-20261128-dockhead-c0df2f9`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `dc5ad503…`／`ec6526ba…`／`373b3b93…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 持仓坞信息改白色＋浮盈浮亏红绿 Web 发布（2026-11-28，北京时间）

用户报：坞内信息浅灰应改与币种同白；浮盈浮亏要红/绿。根因：dockbar 重写 CSS 时丢失 `.pd-up/.pd-down` 两类→盈亏随行灰；行值 color 为 muted。修：`.positions-dock-row` color 改 var(--text)（与币种按钮同白 rgb(238,240,243)）、杠杆小字同白；补回 `.pd-up{green}/.pd-down{red}`。实测：行值四列均 rgb(238,240,243)=币种色；盈利行 pd-up rgb(0,168,143)、亏损行 pd-down rgb(255,86,105)（-9.41U／-1.18%）。Web release **`trade-web-20261128-dockcolor-476d594`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `9d280b3e…`／`5ff401e0…`／`b453dc6e…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定行白与红绿类。后端不切换，旧 release 保留可回退。

## 表单顺序再调（策略→止损金额→含手续费）＋三预估改三行左右＋持仓按钮居右 Web 发布（2026-11-28，北京时间）

用户三件：① 含手续费移到止损金额下方、止盈策略移到止损价下方（市价与限价同顺序）；② 预估仓位/预估手续费/止损回撤改**三行、每行左右结构**（标签左值右，弃三列上下卡）；③ 持仓列表止盈/平仓按钮居右。实现：TradePanel 顺序＝现价→限价→止损价→止盈策略→止损金额→含手续费→trade-info→提交；.trade-info 改 column、子行 row＋space-between；.pd-actions justify-end（持仓页 footer 原已 flex-end）。实测：orderOk=true（stop<strat<risk<fee<info<submit）、三行各 17px 同线左右、坞按钮 flex-end 且距行右<20px。Web release **`trade-web-20261128-formorder-38bc936`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `ab0b6d6f…`／`5ff401e0…`／`54c875f0…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定顺序与行结构。后端不切换，旧 release 保留可回退。

## 交易面板四件：隐藏滚动条／分档价位／表单重排／设置弹窗 Web 发布（2026-11-28，北京时间）

用户四件：① 市价/限价切换时右栏出现滚动条致宽度缩窄→隐藏滚动条（保留可滚）；② 价位遵从分档小数；③ 表单重排：当前价格/止损价/止损金额/止盈策略为可操作区，「止损含手续费」勾选条移到止损价正下方，预估仓位/预估手续费/止损回撤三项移到可操作区下方、开仓按钮上方的独立信息区；④ 开仓设置改弹窗（不再内联在按钮下）。实现：insight-panel/pg-scroll `scrollbar-width:none`＋webkit 隐藏；当前价格与确认弹窗限价/止损价改 priceScaleFormatter；TradePanel 重排（trade-static 行、trade-fee-row、trade-info 三格区）；settingsOpen 渲染 pg-confirm 弹窗（3 Maker＋止损触发后市价固定行，含手续费已移主表单）。实测：切换前后右栏宽均 705px、scrollbarWidth none、feeBelowStop/infoAboveSubmit true、设置弹窗 4 行且不含手续费项。Web release **`trade-web-20261128-tradeflow-369ec3d`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `273a2d87…`／`96ae0e8a…`／`3f57b257…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定顺序与弹窗。后端不切换，旧 release 保留可回退。

## 修 wslive 引入的订阅全拒（左列表与K线停刷根因）Web 发布（2026-11-28，北京时间）

用户报：左列表与 K 线价格都不刷新/很慢，要求确认链路。根因：上一版 wslive 把 App 订阅 symbol 设为客户端通配 "*"，而 `sendSubscribe` 把全部 sub.symbol 并入 kline filters 发给后端；后端 `validate_subscription`（market_stream/websocket.py:106）按 `[A-Z0-9]{2,32}` 校验 symbols，"*" 不合法→**整条 subscribe 被拒**→ticker 与 kline 均未安装→两路全停。修：klineSymbols 过滤掉 "*"（通配仅客户端分发层使用）；ticker 仍空 symbols 通配。假 WS 实证：subscribe 帧 kline symbols=["RAYSOLUSDT"]、ticker=[]、逐符号过后台正则=true。链路确认：单共享 WS→subscribe 帧（活连接重发不重连）→后端 fanout ticker 通配/kline 按币→客户端按 sub 分发（App "*" 收全量做健康与列表、KlineChart 按币收 kline 聚合尾根）→左列表 500ms 聚合、K 线尾根 120ms 防抖、坞盈亏 WS 推算。Web release **`trade-web-20261128-wsfix-dfdd04f`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `b19600f8…`／`52a57ce5…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定过滤。后端不切换，旧 release 保留可回退。

## 持仓展开钮归位状态栏正中心（删独立条、K 线拿回 24px）Web 发布（2026-11-28，北京时间）

用户澄清：不要新开一条放按钮，放**最下面状态栏正中心**即可，给 K 线让位。实现：删除 `.positions-dock-bar`（24px 独立条）；toggle 改 `.statusbar-dock-toggle` 绝对定位 left:50% translateX(-50%) 居于状态栏中心；坞内容展开时仍贴 K 线下方 30% 高。实测：noNewBar=true、按钮中心偏差<20px 且在状态栏内、kline-stage 630→654px（拿回 24px）、展开 bodyH 211/704 不变。Web release **`trade-web-20261128-dockcenter-2411d1b`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `62590c13…`／`8c3d8391…`／`f54acb96…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 持仓坞改居中正下方条＋标题列＋行操作＋面板同黑 Web 发布（2026-11-28，北京时间）

用户四件：① 展开按钮移到 K 线区居中正下方的条上；② 展开内容与持仓页信息同步且行尾带操作按钮；③ 顶部标题列（开仓价/仓位/浮盈浮亏等）；④ 配色与左右功能区黑一致。实现：新增 `PositionsDock.tsx`（内容＋底部 24px 居中条 `.positions-dock-bar`，toggle 居中；表头九列：币种/方向・仓位・保证金・开仓价・现价・浮盈浮亏・市价止损・市价止盈・操作；行尾「自动止盈/立即平仓」复用持仓页同款按钮与确认平仓/策略快照弹窗，TpLevels 自 Pages 导出共享；盈亏/现价 WS 实时推算）；App 以 ResizeObserver 测 workspace 高，展开 body=30%（≈两附图）；背景 var(--panel) 与左 rail 实测同色 rgb(21,22,25)；状态栏旧 toggle 移除。实测：条居中偏差<40px、位于 chart 底、bodyH 211/704、表头与行操作齐全、行盈亏 +12.31U 为 WS 推算值。Web release **`trade-web-20261128-dockbar-855b988`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `cf1de1ef…`／`e1d38cdc…`／`2e7e64d4…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 实时层去重连断档＋展示层盈亏全 WS 化（iOS 口径）Web 发布（2026-11-28，北京时间）

用户报：K 线区当前价刷新与左列表不同频、断断续续经常断；建议展示层（K 线盈亏、持仓坞价格）全用 WS 而非 10s REST。根因：`realtime.subscribe()` 每次订阅集合变化（切币/切周期/列表刷新触发 App 重订阅）都 **teardown+整条重连**→行情断档；左列表有 500ms 聚合缓存看不出断，K 线尾根直接停跳。修：① 订阅变化改为**活连接上重发 subscribe 帧**（后端按通道替换 filters，websocket.py:202），仅无活连接时才 connect；② App 订阅只随登录建立一次（symbol:"*" 通配 kline＋tickerSymbols 走 ref 动态列表），列表/切币不再重订阅；③ 持仓坞盈亏/现价改由 **WS mark 价实时推算** `(mark−entry)/entry×名义×方向`（REST 10s 轮询仅保留持仓存在性/止损位）。假 WS 实证：两次订阅 opens 恒 1、closes 0、subscribe 帧 1→2（不重连）。K 线尾根/持仓线盈亏本就 WS 驱动，断档消除后与左列表同频。Web release **`trade-web-20261128-wslive-d58775e`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `b954964a…`／`21b5ad6f…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## web 补「止损含手续费」开关（默认不含，对齐 iOS；用户批准）Web 发布（2026-11-28，北京时间）

用户报：web 两笔订单止损金额均小于预设。定位：iOS `includeFee=false` 默认＋「止损含手续费」开关（仓位=止损额÷(距离比+含?0.001:0)）；web 硬编码 `include_fee:true` 且预览固定加 0.001→含手续费分摊使触止损**价格亏损**=预设×距离比/(距离比+0.001)<预设（例 200U/2%→190.48U）；后端 trading/views.py:2213 同公式。经 AskUserQuestion 批准「加开关默认不含」后实现：TradePanel 增 includeFee state（localStorage `integrated.chart.order-settings.include-fee` 默认 false）、开仓设置面板「止损含手续费」勾选、预览与 payload 均按开关、确认文案注明含/不含。实测：默认关 250U/2.01%→12,441.73U；开→11,851.90U；存储 true 持久化。Web release **`trade-web-20261127-inclfee-6a7d75c`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `f189d09f…`／`f7114618…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定开关默认与公式。后端不切换，旧 release 保留可回退。**注意：已开的两笔含手续费旧单不受影响，新单默认不含。**

## K 线下方持仓坞＋状态栏展开钮 Web 发布（2026-11-27，北京时间）

用户要求：开仓持仓列表加到行情 K 线图下方，最下边缘条加向上展开钮；展开高度≈两个附图高，再点收回。实现：`main.chart-workspace` 内 K 线之下新增 `.positions-dock`（收起 height:0，展开 height:30%≈MACD+StochRSI 两附图，.18s 过渡）；内含持仓行（币种/多空芯片/金额/开仓/现价/浮盈亏绿红/止损），10s 轮询复用 loadCount 同时喂 dock；点击行切到该币 K 线；状态栏右端 `.statusbar-dock-toggle`（ChevronUp/ChevronDown＋"持仓"，aria-expanded）切换。实测：展开 dockH=211px（workspace 704 的 30%，与展开前两附图合计≈197px 同量级）、2 行信息齐全（RAYSOL 多 +12.50 绿／HAEDAL 空 −3.20 红）、再点 dockH=0；截图目检坞在图下。Web release **`trade-web-20261127-posdock-eed325a`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `b98da2d0…`／`ee058efe…`／`806dd130…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 账户止损/策略改行＋iOS 口径弹窗（交易模块复用）＋导航芯片降高 Web 发布（2026-11-27，北京时间）

用户四件：① 账户止损只显「止损金额＋金额＋右箭头」，点击弹窗做完整设定（完全参考 iOS）；② 账户止盈策略行显当前启用策略＋右箭头，弹窗看已有策略，「新建」关闭弹窗并滚动到内联创建表单；③ 交易模块止损金额/止盈策略复用同两弹窗；④ 主导航选中绿芯片高度略降。实现：新增 `AccountDialogs.tsx`（StopLossDialog：50～300 滑杆＋大字金额盒＋"当前"芯片＋三条说明＋pending 倒计时横幅可取消＋完成横幅＋确定按钮未变化禁用，GET/POST /account/stop-loss 与 /cancel；StrategyDialog：列表启用/编辑/删除＋新建策略；AccountRow 通用行）；Pages 账户两 section 改行＋弹窗，内联编辑表单保留供新建/编辑滚动（id=account-strategy-editor）；TradePanel 风险盒/策略链改开弹窗（新建→onNavigate 滚动账户）；导航 padding 4→7px（芯片 48→41px）。实测：行「止损金额200 U」「止盈策略未启用」无弹窗外滑杆；弹窗标题/金额盒/3 说明/滑杆/确定齐全；250 保存→完成横幅＋行更新；策略新建→弹窗关＋编辑器入视口；交易模块两入口同弹窗；芯片 41px/顶栏 56px。Web release **`trade-web-20261127-acctdlg-449f478`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `d9b9bb9c…`／`4b5e8db4…`／`2eec5043…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 十字线穿透副图＋止损额保存字段修正 Web 发布（2026-11-27，北京时间）

用户两报：① 十字线不能穿透 MACD/StochRSI 副图；② 止损额调 200 保存报"必填项"。根因①：自绘十字线边界限制 y≤主图高且价格只取主图序列；改 pane 感知——竖线全容器高（CSS height:100%），横线/价签按鼠标所在 pane（getHTMLElement rect 命中）取该 pane 首序列 coordinateToPrice；价签主图＝分档价＋涨跌幅、MACD＝4 位小数、Stoch＝2 位小数。根因②：后端序列化器字段为 **amount**（必填 50–300），web 误发 `stop_loss_amount`→恒报必填；改发 `{ amount: String(amount) }`。实测：MACD pane 价签 -0.0006、竖线高 655＝容器全高；Stoch 价签 56.48；滑杆 200 保存→「止损额已保存」、行显 200 U。Web release **`trade-web-20261127-crosspane-0277255`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `995fc9ef…`／`f1861d21…`／`84a0b4f0…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 pane 命中与 amount 字段。后端不切换，旧 release 保留可回退。

## 横线右轴价格标签＋开仓按钮直接多空红绿 Web 发布（2026-11-27，北京时间）

用户两件：① 画的横线要在右侧价格标尺上显示仿十字线价签的信息条；② 开仓模块上方"开多/开空＋止损低于现价为多"提示行删除，按钮直接按现价与止损价关系显示「市价开多/市价开空」（限价同理挂多/挂空），开多绿、开空红。实现：覆盖层为每条 horizontal 线渲染 `.chart-line-axis-tag`（right:0 贴标尺、translateY(-50%)、底色＝线色、白字/白线深字、priceScaleFormatter 分档精度、超出主图隐藏）；TradePanel 删 trade-side-row 整块与 CSS，submit 加 `is-long/is-short` 类（is-short 红底白字）。实测：价签 text=1.346、bg=线绿、rightGap=0；止损低于现价→「市价开多」rgb(0,168,143)、高于→「市价开空」rgb(255,86,105)；提示行不存在；截图右轴绿签贴线。Web release **`trade-web-20261127-axistag-170c6de`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `aa230b4c…`／`33dc8232…`／`d57a96b4…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 信息条去叉＋工具条降高扁平＋清除改刷子带二次确认 Web 发布（2026-11-27，北京时间）

用户三件：① 测量信息条删除钮右边的 × 多余→删除（仅留删除桶）；② 顶部周期工具条字体偏大/条偏高→缩回（高 53→46px、周期 16→14px、自动手动 14→12px、指标 16→14px、图标框 35→30px），且**去掉工具组双层底**（group 边框/底色移除，图标平铺＋竖分隔保留）；③ 清除全部图标垃圾桶→**刷子**（Brush 16px）、**正常灰色**（非红）、点击**二次确认**（工具条下弹层「清除全部横线、竖线与测量工具？确认/取消」，确认才触发 clearSignal）。实测：barH 46/tf 14/vm 12/trig 30/group 透明无边框/刷子 rgb(161,165,174)；点刷子出弹层、取消关闭、确认后图面与存储全 0；信息条 buttons 仅「删除测量工具」。Web release **`trade-web-20261127-toolbar3-bbe4a2b`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `cebacb97…`／`a30b01e9…`／`423d9cec…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 收盘水位拒绝迟到改写（倒数第三根与交易所原生不一致根因）Web 发布（2026-11-27，北京时间）

用户指认 5m 倒数第三根与 TradingView 明显不同。三路比对（我们 REST／币安原生／OKX 原生）证明**服务器聚合与两交易所逐根一致**（崩溃窗口 12 根差≤0.2），差异只可能出在 web 端 WS 合并副本：`mergeTicker/mergeBucketKline` 只防"更旧桶"，不防"**已收盘桶的迟到 ticker/forming 推送**"——收盘后 close 被迟到价改写→实体被拉到下影线＝与原生K线形状不同（REST 独立链路不受影响，故此前比对误判无 bug）。修：`closedThroughRef` 收盘水位——收到 closed 1m 记录桶水位；此后该桶及更旧桶的非 closed 写入（kline forming 与 ticker）一律拒绝；切币/切周期/刷新重置水位。契约测试锁定水位逻辑。Web release **`trade-web-20261127-closedwm-1e7cf7e`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `8d8c7b15…`／`2d078cd6…` 与本地单链构建一致，ba 复核同哈希。后端不切换，旧 release 保留可回退。

## 持仓标签左移＋浮盈亏底色按数值＋价格线稳定着色 Web 发布（2026-11-27，北京时间）

用户三件：① 开仓/止损文字底再左移；② 浮盈浮亏文字底按数值正负绿/红（而非 tick 方向）；③ 价格线上涨时应为绿色点线，不应红绿闪色。实现：标签 base 由 `8+2×条宽` 改 `8+1×条宽`（浮盈亏仍右错开一条宽）；desired 增 `labelColor`，浮盈亏盒色＝pnl 符号色、线色＝方向色分离；方向参照改**前一根收盘**（`candlesRef[len-2].close`，删逐 tick 的 prevCloseRef 比较＝闪色根因）。实测：entry/stop left=68px(=8+60)、pnl left=136；浮盈 +30.93 盒绿、浮亏 −29.13 盒红；截图价格线随相对前根收盘稳定红/绿。Web release **`trade-web-20261127-poslabel2-6e0e254`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `4786da67…`／`e005c6d6…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定新 base/labelColor/稳定参照。后端不切换，旧 release 保留可回退。

## 尾根种子蜡烛零高度实体修复（不再渲染成横线/重合碎烛）Web 发布（2026-11-27，北京时间）

用户报截图尾根"2 根 K 线重合"。根因：上一轮为防 hl2 污染把 ticker 种子根的 high/low 收紧为仅现价，而 open=前根收盘、close=现价→**实体零高度**，渲染成一条横线 dash，紧贴前一根蜡烛＝视觉重合/碎烛。修：种子根 high/low 恢复张开到 max/min(前根收盘, 现价)（实体有效、与前根连续），保留 seeded 标记与首根真实 1m 整体接管（hl2 短暂偏差≤1s 可接受）。单元测试锁种子实体跨度。Web release **`trade-web-20261127-seedbody-c63cddf`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `21430b75…`／`5d2670dc…` 与本地单链构建一致，ba 复核同哈希。后端不切换，旧 release 保留可回退。

## 交易侧栏松散规整版式 Web 发布（2026-11-27，北京时间）

用户报：右侧交易区信息太集中、输入框行高/样式参差，要求行距更高、字体略大、更规整松散。实现：字段改**标签在上、控件整行**（侧栏仅 238px，横排必参差）；限价输入/止损输入/止损金额盒/止盈策略盒统一 **40px 高、整行宽、6px 圆角、同描边**；面板行距 10→14px；标签 12→13px、输入/金额 13→14px、指标值 13→14px/指标名 10→11px、开多/空芯片 12→13px、提示小字 9→11px、提交钮 14→15px、市价/限价 12→13px、开仓设置 11→12px、Maker 行 12→13px 且行高≥26px、设置盒内距 12/14 行距 10。实测 computed：三控件同高 40px 同宽、gap 14px、字号全对；整页截图目检规整松散。Web release **`trade-web-20261127-tradespace-042aaaf`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `4b4ba745…`／`e1faecac…`／`3c8dae64…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定堆叠字段与 40px 统一控件。后端不切换，旧 release 保留可回退。

## 做多/做空信息条统一为画线编辑条样式＋选中互斥 Web 发布（2026-11-27，北京时间）

用户两件：① 测量顶部信息条样式与横线/竖线选中编辑条完全一致；② 选中一个工具时另一个的选中态与信息条必须消失（当前两条可同显）。实现：测量详情复用 `chart-line-editor` 容器（5px 圆角/line-bright 描边/阴影/深底），字段改 `chart-line-editor-item` 芯片（1px 描边 3px 圆角 9px 字），标题芯片加粗、删除钮红色、关闭 ×；新增 `clearLineSelection()`，在区域点击选中、手柄按下（beginHandle）、新框落定三处同步清除画线选中与弹层（画线→测量方向原已互斥）。实测：先选横线（编辑条在）再点测量区——详情条出现且 `editorGone:true`；详情 computed 圆角 5px/阴影在位/芯片 1px 描边；截图目检同款。Web release **`trade-web-20261127-barmutex-f6a5e3d`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `9588aa9d…`／`e1faecac…`／`52a4dec0…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定统一类与 clearLineSelection。后端不切换，旧 release 保留可回退。

## 中左滑点不可突破右线（最小跨度改一根K线）＋细条工具命中容错 Web 发布（2026-11-27，北京时间）

用户报：做多/做空左侧中间滑点可拖过右边线，框瞬间变无限长。根因：leftFree/leftX 夹持用 `endTime − 60s`，60s 不在 15m/1H 网格上，取整后左右边落同一根序号→宽度塌成 8px 细条贴右线（＝视觉突破＋畸形）；且命中测试用真实 x1==x2 零宽，历史遗留细条永远无法再选中。修：夹持最小跨度改**一根周期**（`timeGrid().interval`，leftX/leftFree/rightX 三分支＋sanitizeDraft minSpan 同步）；命中测试与渲染一致取 `Math.max(x2, x1+8)`。实测：旧细条点击即选中（4 柄）；中左点猛拖 500px 后 span 锁在 900s＝一根，start<end 恒成立。Web release **`trade-web-20261127-minspan-3fe6f0d`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `c5ebc63e…`／`e5015648…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 minSpan 与命中容错。后端不切换，旧 release 保留可回退。

## 测量工具跨周期架构修复（实时网格换算＋数据身份重绘键＋整数网格取整）Web 发布（2026-11-27，北京时间）

用户报：低周期切高周期后做多/做空工具消失；切回后中间区无法选中/拖动（仅边条可点）；要求从底层重审架构。三个真实缺陷：① **挂载期闭包捕获数据快照**——window 指针监听只注册一次，换算函数捕获当次 `candleSeries.data()` 数组，切周期后仍用旧"末根时间/周期差"→命中测试/拖拽坐标全错（中间区点不中、拖不动）；改 `timeGrid()` 每次调用实时读 `data()`，监听闭包不再可能过期。② **重绘触发键不含数据身份**——rAF 同步环只比对逻辑范围＋价格范围，切周期后两值常不变→覆盖层不重渲染→旧网格换算把工具甩出屏幕；键加入 `data.length＋首末时间`。③ **`logicalToCoordinate` 对非整数逻辑坐标返回 0**——15m 工具时间不落 1h 网格，x 被打成 0＝贴左缘 8px 细条（＝"消失"）；timeToX 改 `Math.round` 到最近根（与 xToTime 的 round 对称，网格语义一致）。实测：15M→1H 工具 left=286/width=30（4 根）位置正确；切回 15M 中间区点击即选中（4 柄）、右柄拖动 dEnd=+7200s；空白区行为不回退。Web release **`trade-web-20261127-intgrid-7e5d9f1`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `27bdd226…`／`3dfef1b8…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 timeGrid/Math.round(grid.lastIdx。后端不切换，旧 release 保留可回退。**遗留架构债（已备案未动）**：工具存储为全局（跨币种共享时间锚点，属产品现状）；价格轴无订阅 API 仍靠 rAF 轮询。

## 测量工具可移入右侧空白区＋中线距边线5%锁死 Web 发布（2026-11-27，北京时间）

用户问：右侧空白区也是 K 线显示区，为何做多/做空区域拖不进去？并要求中线拖动不得越过止盈/止损两条边线（距两边各约 5% 即锁死）。底层根因：覆盖层时间↔像素换算用库的 `coordinateToTime/timeToIndex`，二者**只认有数据的根**——空白区 coordinateToTime 返回 null（拖拽/落点判定直接失效）、timeToIndex(findNearest) 把超末根时间钳回最后一根（渲染无法越过末根）。改按周期等差外推：`xToTime＝末根时间＋(round(coordinateToLogical)－末根序号)×周期`，`timeToX＝logicalToCoordinate(末根序号＋(t－末根时间)/周期)`，空白区可绘制、可拖入、可渲染。中线夹持：`clampEntryToEdges` 将 entryPrice 限制在 [min(边)+5%span, max(边)−5%span]，entryY 与 leftFree 共用。实测：右柄拖 +200px 入空白 endTime 超末根 26 根；中线猛拖精确停在 target−5%span（1.338522＝上限）；整体平移两端同步 +34 根；空白绘制不再被 null 拦截。Web release **`trade-web-20261127-whitesp-d51c50b`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `246587d7…`／`6b860fed…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 coordinateToLogical/logicalToCoordinate/clampEntryToEdges。后端不切换，旧 release 保留可回退。

## 清除钮纯图标化＋信息条统一样式顶部居中＋工具栏放大20% Web 发布（2026-11-27，北京时间）

用户三件：① 一键清除钮去红底去汉字，只留与其他图标同尺寸（16px）的红色垃圾桶；② 解释右上做多/做空信息栏消失（上轮按"未选中不显示"指令删除了全量卡片列表），现要求所有信息栏统一为横线/竖线编辑条样式并置于 **K 线区域顶部居中**；③ 工具栏字体与整条大小 +20%。实现：`.chart-tool-clear` 透明底纯红图标（aria-label/title 保留名称）；测量详情条与画线编辑条同用 line-bright 边框/5px 圆角/阴影 chip 样式，left:50%＋top:8px＋translateX(-50%) 居中于主图顶部（详情条含红色删除钮＋关闭钮，仍仅选中显示）；工具栏 44→53px、周期/指标 13→16px、自动/手动 12→14px、trigger 29→35px、分隔线 17→20px。实测 computed：barH 53px、tf/im 16px、vm 14px、trig 35px、clear 无文字透明底红字 16px 图标；detail/editor 均 topGap=8px、dx=0、radius 5px、阴影在位，选中互斥；截图目检通过。Web release **`trade-web-20261127-toolstrip-af074b3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `14ba6298…`／`23b2f39d…`／`8255a3d6…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 划线工具栏合并底框＋信息条仅选中＋选项居中＋一键清除 Web 发布（2026-11-27，北京时间）

用户三件：① 看多/看空信息条只显示选中的（未选中不显示信息条与删除按钮）；② 多/空/横/竖四图标合并一个底框、竖线分隔；③ 底框最右浅红「一键清除所有划线工具」按钮，清除当前图面全部横线/竖线/测量条；且所有工具选中后选项条置于 K 线中央。实现：删除右上全量卡片列表（ToolCard 整链移除），测量信息条（stats chip）改仅选中渲染；选中测量详情条与画线编辑条统一移入主图 surface 并 left/top 50%＋translate(-50%,-50%) 居中（详情条补删除按钮）；工具栏四 trigger 收进 `.chart-tool-group` 单底框＋`.tool-sep` 竖分隔＋`.chart-tool-clear` 浅红清除钮（red 12% 底）；清除经 `clearSignal` 计数 prop 触发覆盖层清空 positions＋chartLines＋选中态。实测：底框 1px 边框/4 图标/4 分隔/trigger 无边框、清除钮红字 12% 红底；未选中 stats/list/detail/editor 全 0；测量选中详情 dx=dy=0 居中含删除钮、stats=1；画线选中编辑条 dx=dy=0 居中；一键清除后图面与两个存储键全 0；截图目检通过。Web release **`trade-web-20261127-toolgroup-cdae754`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `1ca5c88f…`／`426b45ea…`／`92ea542c…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定组框/分隔/清除/居中/仅选中。后端不切换，旧 release 保留可回退。

## 轻量观测 healthlog 上线（2026-11-27，47.80.22.243 首尔服务器）

应用户“轻量化观测最近一周／长期运行情况”要求，部署单文件 Python 标准库脚本 `deploy/integrated/observability/healthlog.py`（服务器位于 `/opt/trade-tools-integrated/observability/`，无第三方依赖，总占用约 160KB）。

- **采集**：root crontab 每分钟 `flock -n /run/lock/tradetools-healthlog.lock … healthlog.py collect`。每分钟采主机 load、CPU 忙／iowait（/proc/stat 差分）、内存／swap、磁盘（statvfs）、nginx 状态、六容器健康与 StartedAt（docker inspect）、`https://127.0.0.1/integrated/v1/health` 的 HTTP 码＋延迟＋checks 全 true；容器 CPU／内存限额占比（docker stats，单次约 2s）每 5 分钟采一次以控开销。所有子进程带超时，flock 防重叠。
- **事件**：容器重启、健康状态变化、health 异常／恢复、nginx 变化、内核 OOM（journalctl -k 扫描，按当前容器 ID 归名）记入 `data/events.log`（1MB 轮转）。
- **存储与保留**：`data/metrics-YYYYMM.csv` 每分钟原始样本保留 3 个月，更早 gzip 保留 12 个月；`data/daily.csv` 每日汇总（load／iowait 均峰、内存最低、磁盘峰、health 异常、异常分钟、重启／OOM 数）永久保留，作长期趋势来源。
- **历史回填**：`healthlog.py backfill` 从系统自带 sysstat（`/var/log/sysstat/sa*`，10 分钟粒度、保留约 9 天）解析 load／CPU／内存／swap 回填，并从 journal 回填近 22 天 OOM 事件。已回填 11-19 起 1264 行样本＋8 天日报。sar 无磁盘空间／容器／health 历史，回填行这些列为空。
- **查看**：`tradetools-health [天数|all]`（软链 `/usr/local/bin/tradetools-health` → 脚本 `report`，默认 7 天）：当前快照＋告警、近 N 天汇总、每日趋势；>31 天或 `all` 按月汇总。
- **安装步骤（已执行）**：上传 `healthlog.py`＋`tradetools-health` → `python3 healthlog.py backfill` → `python3 healthlog.py collect` 试采 → 追加 crontab → `ln -sf /opt/trade-tools-integrated/observability/tradetools-health /usr/local/bin/tradetools-health`。未改任何业务容器、Nginx、数据库。
- **首轮发现（仅观测，未做任何变更，待用户决策）**：① 近 14 天应用容器 OOM 杀进程 **106 次、每日 4–11 次**慢性发生，docker 自动重启恢复故表面 healthy；历史容器 ID 已随部署替换无法归名，新 OOM 将由采集器按当前 ID 归名；api 容器内存当前 **89.5%**（256MiB 限额）最逼近。② iowait 长期均值约 15%、峰值近 50%，load 峰值 4.96（2 核）主要由磁盘 I/O 等待贡献。③ 22 端口公网暴露，journal 见 root 暴力破解尝试（223.83.183.254）。建议后续经批准评审容器内存限额与 I/O 来源。

## 桶滚种子根开收盘错位根因修复（mergeBucketKline 单源重构）Web 发布（2026-11-27，北京时间）

用户报：K 线开盘/收盘不对齐、实体间非常大重叠区（崩溃段填充带大块错位），要求深度解决可重构。根因：大周期桶滚时 **ticker 先于首根 1m 种子新根**（旧代码 open=high=low=close=现价），随后真实 1m 到达只并 high/low/close、**永不纠正 open**→open 停在滚桶瞬间价、与前根收盘脱节＝开收盘错位＋快市实体互相重叠；种子 high/low 混入前根收盘又污染 hl2 填充锚＝大块重叠填充区。重构：合并逻辑收进 `lib/candleMerge.ts` 纯函数 `mergeBucketKline`（KlineChart 不再内联）；种子根 `open=前根收盘`（连续）、`high/low=现价`（不污染 hl2）、显式 `seeded` 标记；首根真实 1m **整体接管 open/high/low** 并清标记；forming 1m 不重复累加成交量保留。实测：单元测试锁种子连续/接管/成交量/旧桶忽略；浏览器内动态 import 真实模块跑序列 seedOpen=12=prevClose、takenOpen/High/Low=首根 1m 真值；崩溃段喂数目检因 Browser 面板隐藏激活失败归线上验收（结构/序列已实证）。Web release **`trade-web-20261127-candleopen-cc6f277`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `f4c1bdf7…`／`27629ec4…` 与本地单链构建一致，ba 复核同哈希。契约测试改锁 mergeBucketKline＋seeded＋open: last.close。后端不切换，旧 release 保留可回退。

## 持仓/历史/委托多空徽标修正（整数 side 0=多）Web 发布（2026-11-27，北京时间）

用户报：开多单在 web 历史与持仓界面显示空单。根因：后端 `side` 为**整数** 0=多 1=空（positions/models.py），web `isLong` 只比字符串 `"0"`，`0 === "0"` 恒假→全部显示空；KlineChart 持仓三线盈亏符号同误。修：tradeApi 增统一 `isLongSide`（String(side).toLowerCase() ∈ {0,long,buy}），PositionRow/HistoryRow/OrderRow 类型改 `number | string`，Pages 徽标与 KlineChart 三线共用。实测（fetch 替身注入整数 side＋{code:200,data} 信封）：持仓 [多,空]、历史 [多,空]、委托 [多] 全对。Web release **`trade-web-20261127-sidefix-0e82157`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `67604a7f…`／`f995cdea…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 isLongSide 单源。后端不切换，旧 release 保留可回退。

## 单击落初始尺寸测量框恢复＋非整根时间渲染修复 Web 发布（2026-11-27，北京时间）

用户报：点多头工具后在图上单击不再生成初始大小测量框（v2 重构改没）。两层根因：① 单击 draft 三价相等/时间零宽，sanitize 只补 0.2% 价距＋60s，15m 下压成 8px 细条≈不可见；② `timeToCoordinate` 对**非整根时间**（＋60s 落在两根之间）返回 null→整个工具不渲染；右缘单击时＋18% 宽换算进留白区 coordinateToTime 亦 null。修：单击（未拖动）落初始框＝**可见根数×18% 整根宽**（按周期秒换算）＋主图高上下各 15% 价距（RR 1.00）；渲染/命中改 `timeToIndex(t, true)` 最近根索引＋logicalToCoordinate，任意存储时间都可见。实测：中部单击宽 17.1%/高 30%、右半数据区单击 14 根宽/高 30% 均落框并自动选中、工具按钮复位；空头单击方向正确。Web release **`trade-web-20261127-chart-lines-v2`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `e5a3b2df…`／`f1a408a0…` 与本地单链构建一致，ba 复核同哈希；该 release 为完整同源构建，含横线／竖线工具。契约测试锁定 timeToIndex＋bars*interval。后端不切换，旧 release 保留可回退。

## 横线／竖线工具 Web 发布（2026-11-27，北京时间）

Web release **`trade-web-20261127-chart-lines-v2`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**。静态资源已核对 `activeLineTool`、`chart-line-editor`、横线／竖线按钮和线条编辑菜单，入口返回 200，`/integrated/v1/health` 的 database、migrations、scheduler 均为 true。后端不切换，线条数据只保存在浏览器本地缓存。

## 十字线拖拽期间不消失（改 window pointermove 驱动）Web 发布（2026-11-27，北京时间）

用户口径：拖测量框柄/拖整个工具时十字线必须在，靠它肉眼定位；十字线永远只跟随鼠标位置，不随鼠标按键状态出现/消失。根因：自绘十字线原挂容器 `mousemove`，而拖拽起点 `preventDefault`（防图表 pan）后浏览器停发兼容 mouse 事件→拖拽期间十字线消失。改挂 **window `pointermove`**（不受 preventDefault/按键状态影响）＋document mouseleave 清除，边界检查补 y<0。实测：拖中左柄期间横线 y 与鼠标精确一致、竖线 round 吸附 bar 中心＋右轴价签在位；松手后十字线保留；整体 moveDrag 期间同样跟随；指针移到主图区外清除。Web release **`trade-web-20261127-crossdrag-ee0b856`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `89efa329…`／`d01924a4…` 与本地单链构建一致，ba 复核同哈希（CSS 未变沿用 `e7f3e274…`）。契约测试锁定 window pointermove 监听。后端不切换，旧 release 保留可回退。

## 测量工具改数据坐标同层锚定＋标签字号减半 8px Web 发布（2026-11-27，北京时间）

用户口径：字号太大缩为现在一半（16→8px）；测量工具不是浮层，尺寸随 K 线同比缩放、与蜡烛同一层。实现：`PositionTool` 改存 `startTime/endTime/entryPrice/targetPrice/stopPrice`（弃屏幕比例字段），渲染经 `timeToCoordinate/priceToCoordinate` 换算，拖拽/绘制/命中全走数据坐标（localStorage 键升 `trade-web-position-tools-v2`）；库价格轴无订阅 API，覆盖层加 rAF 同步环比对 `getVisibleLogicalRange`＋`priceScale().getVisibleRange` 变化即重排；surface 加 `overflow:hidden`，手动压价窗时止损区不再溢入 MACD 副图。实测：barSpacing×2 工具宽 205.875→411.75px 精确加倍；DOM left/width/三线 y 与库换算误差 <0.01px；纵向压窗后 y 随价格窗同比移动；中左柄 dStart+4500s/dEntry+0.0085 其余 0、右柄 dEnd+3600s 其余 0、左上柄 dTarget+0.0056 其余 0；三标签 computed 8px。Web release **`trade-web-20261127-toolanchor-ef0568a`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `38d20547…`／`e04b6988…`／`e7f3e274…` 与本地单链构建一致，ba 与 IP 双入口复核同哈希。并发会话同期给覆盖层加横/竖画线工具，一并纳入同源构建与契约测试。后端不切换，旧 release 保留可回退。

## 止损/止盈/入场 chip 文字加倍（8→16px）条放大 Web 发布（2026-11-27，北京时间）

三条文字条（止损/止盈线标签＋中线入场 chip）字号 8→16px（加倍），条 padding 2/4→3/6（chip 3/7、圆角 5），止盈/止损标签偏移适配（-32/6px）。实测三条 computed 16px、chip 高 28px。Web release **`trade-web-20261127-labelsize-c0364e1`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/CSS 哈希 `7a06405f…`／`e8a5af3b…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 16px。后端不切换，旧 release 保留可回退。

## 四柄最终规格（中左 move 光标＋仅左/中线，不带动整体）Web 发布（2026-11-27，北京时间）

用户最终明确：左上/左下仅上下；右仅左右；中左悬停四向箭头（cursor:move）、按下拖拽只动左边界＋中线，**不带动止盈/止损/整体**。修：leftFree 分支去掉 target/stop 随移；middle-left cursor grab→move。实测：中左 dLeft30/dEntry25/dTarget0/dStop0；左上 dTarget25 其余 0；右 dWidth30 其余 0；cursor=move。Web release **`trade-web-20261127-handles2-bd8ab20`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `6e69f158…`／`5de8bf4c…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 左柄被边线遮挡＋拖工具带动图表 双修 Web 发布（2026-11-27，北京时间）

① 左柄无法上下根因：左边线条 z-index:2 盖住柄（无 z），点击命中 leftX 边线而非 leftFree 柄；柄提 z-index:3 后自由四向生效（实测上下 24/横向 0 的纯竖向拖拽✓）。② 拖工具时图表跟平移根因：真实 mousedown 落到图表画布启动 pan；在 window down 命中/绘制分支与 beginHandle 加 preventDefault 阻断兼容鼠标事件（mousemove 仍供十字线）。实测区内拖拽工具 +40 且图表 visibleLogicalRange 不变✓。Web release **`trade-web-20261127-dragfix-c59d1eb`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `bea2bca4…`／`ec98a4d1…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 z3＋preventDefault。后端不切换，旧 release 保留可回退。

## 测量四柄轴向规则定案 Web 发布（2026-11-27，北京时间）

用户明确四柄规则：左上/左下仅上下；右仅左右；左自由四向（按住即拖、光标不变箭头）。实现：top-left/bottom-left 保持 targetY/stopY；middle-right 改 rightX（仅宽度）；middle-left 新增 leftFree（leftX＋entryY 联动，止盈/止损随中线平移）；middle-left 光标 grab。本地实测：top-left dTarget20/dx0；bottom-left dStop14/dWidth0；middle-right dWidth30/dStop0；middle-left dx30/dEntry20/dTarget20。Web release **`trade-web-20261127-handles-e1218f6`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `a6286976…`／`e8a9a063…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定四柄。后端不切换，旧 release 保留可回退。

## 右键菜单闭环（复制即关／设为止损价直填）＋右区提示全删 Web 发布（2026-11-27，北京时间）

① 复制当前价格完成后菜单立即关闭，删"已复制"态；② 新增右键项"设为止损价"：直接把右键横线价格（分档精度）经 App stopPriceRequest 注入 TradePanel 止损输入框，无需复制；③ 右侧交易/盘面区域提示全删（notice state/setNotice/pg-notice 全链移除，含"已粘贴止损价"）。本地实测：菜单三项（刷新/设为止损价/复制当前价格）、设值 1.333≈横线价 1.3328、两操作后菜单均关闭、右区无 notice。Web release **`trade-web-20261127-ctxstop-ec03da3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `2f007d0d…`／`b125a77a…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 十字线中点跳变（自绘 round 取整替代库 ceil）Web 发布（2026-11-27，北京时间）

用户报十字线需到下一根中轴线才跳，期望越过两根中点即跳。根因：lightweight-charts coordinateToIndex 用 Math.ceil（中心才跳）。修：隐藏库十字线（vertLine/horzLine visible:false），改容器 mousemove 自绘：coordinateToLogical→**Math.round**→logicalToCoordinate 得吸附中心，自绘竖/横虚线＋原价格/百分比标签；mouseleave 清除。本地实测中点 582：581→前根 578.5、583→后根 586.125＝中点跳变✓。Web release **`trade-web-20261127-crosssnap-b8c1e54`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `bbe06b39…`／`bbf1ca0e…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 round＋自绘线。后端不切换，旧 release 保留可回退。

## 网站 favicon 与页头 logo 换用 iOS AppIcon Web 发布（2026-11-27，北京时间）

复用 iOS 工程 AppIcon-1024.png：复制为 trade-web/public/favicon.png；index.html 增 rel=icon＋apple-touch-icon；页头 brand-glyph 三菱形改 img.brand-logo（26px 圆角 6）；登录门禁/加载态 account-page-glyph 改 img.account-page-logo（34px 圆角 8）；删旧 glyph CSS。本地实测 img loaded naturalWidth=1024。Web release **`trade-web-20261127-icon-acb6224`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/favicon 哈希 `c1d7be17…`／`83194a74…` 与本地一致，线上 favicon 200。后端不切换，旧 release 保留可回退。

## 测量工具选中语义修正（区内选中/区外取消）＋去空态提示 Web 发布（2026-11-27，北京时间）

① 选中仅发生在测量区间内点击（left/right×min/max Y 命中）；**区外点击取消选中**（setSelectedId(null)）；② 悬停不再显示手柄/高亮（interactive=selected，删 hoveredId），避免"看起来被选中"；③ 删除空态提示文字"选择多头或空头，然后在 K 线区域拖出测量区间"（JSX＋CSS）。本地实测：区内点击 4 柄、区外点击 0 柄、空态不存在。Web release **`trade-web-20261127-select-d30ee61`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `1877ac97…`／`a83a75bb…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 测量中线 chip 重设计（右端绿底白字含入场/RR/浮盈亏）＋中线柄上下移动 Web 发布（2026-11-27，北京时间）

① 中线统计 chip：去多头/空头字、常显、右端对齐（right:0）置于中线上方 2px、绿底白字圆角 4px、单行紧凑「入场 x · RR x · ±x」，min-width 删除；② 原入场价位信息条删除（信息并入 chip）；③ 止盈标签绿底白字、止损标签红底白字（圆角 3px）；④ 中线左右两个调整柄改 entryY 上下移动中线（原 leftX/rightX 由左右边线保留）。本地实测：chip 右对齐/线上/绿底白字/无方向字、入场条消失、止损红底/止盈绿底、中线柄拖动 entry 移动 30px。Web release **`trade-web-20261127-chip-3ea09da`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/CSS 哈希 `7e23aba0…`／`33d48cae…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 测量工具区保留图表十字线（悬停＋拖拽全程）Web 发布（2026-11-27，北京时间）

根因：测量覆盖层 pointer-events:auto 拦截鼠标事件，lightweight-charts 收不到 mousemove 故十字线消失（合成事件转发不可靠：库仅在 mouseenter 后订阅 mousemove 且挂 topCanvas）。根因修复：覆盖层 surface/drawing 改 pointer-events:none（真实鼠标事件直达图表，十字线原生保留），工具交互改 window 级 pointerdown/move/up 监听＋矩形命中测试（liveRef 镜像状态避免闭包过期）；手柄/边线/三线保留 pointer-events:auto 供拖拽；悬停高亮改 window move 命中。本地实测（rAF shim）：工具区悬停十字线 true、拖拽中 true、工具平移 40px 生效。Web release **`trade-web-20261127-crosshair-2ebd87b`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `e50559cd…`／`ef8529f7…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定 pointer-events:none＋window 监听。后端不切换，旧 release 保留可回退。

## 测量工具中面板置分割线上方＋拖拽柄减半 Web 发布（2026-11-27，北京时间）

Codex 版 PositionToolOverlay 两处 UI 修正：① RR/方向/浮动盈亏小面板原 translate(-50%,-50%) 压在入场盈亏分割线上，改 translate(-50%,calc(-100% - 4px)) 整体置于分割线上方 4px；② 四个拖拽圆角方柄 22px→11px（边框 3→1.5、圆角 6→3、偏移 -11→-5.5）。本地实测 statsBottom 318 ≤ entryTop 322、柄 11×11。Web release **`trade-web-20261127-postool-ed9da75`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/CSS 哈希 `b361f099…`／`09ccda94…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## 精简稳固批次：删游客入口／死代码／fee 单源／workers2／模式头 Web+后端发布（2026-11-27，北京时间）

按用户授权"先 iOS/Web、删游客、其余架构项自决推进、精简单稳固"执行：① Web 删除游客登录入口与共享账号 88888888 虚构（AccountDialog enterGuest/分隔/按钮、AccountProvider guest 同步分支、account.ts role guest、App/TradePanel/KlineChart guest 判定、死 guest CSS）；iOS 本无游客不动。② 删死代码 CompactIndicatorStrip 全链（组件/css/lib/两测试/runner 行）。③ server fee 常量单源 common/fees.py（trading/positions views 改导入，含 L2213 内联字面量）。④ uvicorn workers 1→2（Dockerfile；切币 hang 饱和证据触发 2026-11-14 审查 P2 扩容条件；fanout 每 loop 单 reader 假设按 worker 成立）。⑤ Web REST 显式 X-Trading-Mode: ordinary 补契约缺口（iOS/harmony 已带）。Web release **`trade-web-20261127-lean-85bc0dc`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `5bf1b1ec…`／`c74a3fec…` 与本地一致，ba 复核同哈希且页面"游客"0 命中。后端随 quick_deploy 切换为 **`integrated-quick-f8c114d`**（四容器、切换前活动命令 0、health 全 true；docker top 确认 uvicorn master＋2 worker）。server 定向测试 849 例：1 环境性 error（本地缺 MARKET_TEST_REDIS_BINARY，既有）＋1 过时 SWR 断言已对齐有界同步补页设计后全绿。旧 release 保留可回退。

本次多空测量工具改动已发布到 **47.80.22.243（首尔服务器）**。Web 静态 release 为 **`trade-web-20261127-local-b74be41`**，后端 release 为 **`integrated-quick-b74be41`**。线上周期栏后的多头／空头图标、默认 1:1 最小高度、抓手光标、测量区域平移和浏览器本地缓存已由静态产物与入口核对，health 的 database、migrations、scheduler 均为 true。Web 不再发送 `positionTools` 账号设置，后端也已移除对应接收校验。

测量框编辑态随后发布为 Web release **`trade-web-20261127-resize-fce2cb6`**。静态资源已核对 `position-tool-resize-handle`、`position-tool-edge` 和左右边 `ew-resize` 样式，线上入口 200，`/integrated/v1/health` 的 database、migrations、scheduler 均为 true。

## 新版多空测量工具整合发布（2026-11-27，北京时间）

本地提交 **`85bc0dc`** 接入 `PositionToolOverlay`、`positionTools` 账号偏好和 Django 设置校验，删除旧版 `KlineChart` 多空／斐波那契测量。Web 静态 release **`trade-web-20261127-position-tools-eb450bc`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**。线上与本地哈希一致：index `5bf1b1ec…`、JS `c74a3fec…`、CSS `2002943e…`。线上 JS 含 `position-tool-trigger` 和 `positionTools`，旧版斐波那契入口已移除。

本轮快速后端发布创建 **`integrated-quick-eb450bc`**。服务器当前容器为同工作区后续发布的 **`integrated-quick-f8c114d`**，运行中的 `server/web/validation.py` SHA-256 `1f9fcd0d…` 与本地一致，`positionTools` 校验已生效。公网 `/integrated/v1/health` database、migrations、scheduler 全 true，四个应用容器 healthy，未新增 migration，未做数据库备份。Web 测试、构建、Django `web` 测试和 `trading positions web` 710 项回归通过。未推送 GitHub，也未执行真实交易、资金或保护单操作。

## 历史卡开平仓时间左下＋全量提交 Web 发布（2026-11-27，北京时间）

历史仓位卡开/平仓时间原被 `.pg-card footer` 的 align-items:center 覆盖居中；改 `.pg-card footer.pg-times` 提 specificity＝column＋flex-start＋justify-end＝左下角。Web release **`trade-web-20261127-histleft-b342a82`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/CSS 哈希 `229a3412…`／`4e3dfc9f…` 与本地单链构建一致，ba 复核同哈希。**按用户指令全量提交 b342a82**（18 文件：测量工具/右键菜单/复制粘贴/面板与列表样式/历史左下/切币 autoScale 与 hang 重试/tiny 价格/方框偏移/线序＋契约与单测），未推送。后端不切换，旧 release 保留可回退。

## 导航芯片加高／去列表编号／币名加粗 USDT 缩小 Web 发布（2026-11-27，北京时间）

① 主导航选中圆角芯片加高：main-nav align-self:stretch＋padding 4px 0、nav-item height:100% → 芯片比顶栏上下各窄 4px（实测栏 56/芯片 47）；② 去掉所有筛选组（市值前20/山寨/涨幅/跌幅）交易对编号（market-rank 全删含 CSS）；③ 币名 strong 700 加粗、"/USDT" span 9px 缩小弱化。本地实测 ranks=0（山寨组）、nameWeight 700、usdtSize 9px。Web release **`trade-web-20261127-navlist-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `a3252c71…`／`aafd20fb…`／`bb380b21…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定。后端不切换，旧 release 保留可回退。

## tiny 价格右轴无价格修复（分档精度＋动态 minMove）Web 发布（2026-11-27，北京时间）

用户报价格 0.00012 级时右轴不显示任何价格。根因：分档精度只到 4 位小数（0.0000123→"0.0000"）＋minMove=0.0001 过粗把刻度全舍入抹平。修：抽 lib/priceFormat（priceScaleFormatter 增 <1e-4→8 位、<0.01→6 位档；minMoveFor 按量级 1e-8/1e-6/1e-4）；renderData 全量路径按尾根量级对主图全部系列 applyOptions priceFormat.minMove；持仓/测量/斐波那契标签改用分档 formatter。单测 priceFormat.test.ts 七组量级断言入 runner；本地 stub 0.00012 实测 candle priceFormat.minMove=1e-6。Web release **`trade-web-20261127-tinyprice-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `f2fef010…`／`72ba9f8c…` 与本地单链构建一致，ba 复核同哈希。后端不切换，旧 release 保留可回退。

## 交易面板四项 UI（标签单行/粘贴图标/报错底部/可关闭）Web 发布（2026-11-27，北京时间）

① 止损价等字段标签 flex:none＋nowrap 单行；② 「粘贴」文字按钮改 ClipboardPaste 小图标，置于止损输入框内右 6px（与止损金额箭头同位），点击直接填入；③ 报错/提示 notice 移至交易面板最底部（开仓设置之下）；④ notice 整行右上角加关闭按钮（pg-notice-close）点击消失。本地实测：nowrap、图标在框内 rightGap=6、notice isLast=true＋close 生效、粘贴值 486.54 联动。Web release **`trade-web-20261127-panelui-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `23ee0845…`／`0d2b5da1…`／`45d28345…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定四项。后端不切换，旧 release 保留可回退。

## 复制改鼠标横线价＋止损价粘贴按钮 Web 发布（2026-11-27，北京时间）

用户澄清复制语义＝鼠标所处横线价格（非最新市价）；止损输入框右加「粘贴」。修：contextmenu 时 coordinateToPrice(cursorY) 存入 clickMenu.price；copyCurrentPrice 用该价（缺省回退尾根）经 priceScaleFormatter 格式化后写系统剪贴板＋会话共享模块 lib/priceClipboard；TradePanel 止损价 input 右侧「粘贴」按钮读共享值填入并重置幂等键＋提示"已粘贴止损价"。本地闭环实测：右键横线→复制→粘贴→input=486.54（=复制存储值）＋提示出现。Web release **`trade-web-20261127-paste-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `e43ae782…`／`6fd4e4a6…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定横线价捕获与粘贴链路。后端不切换，旧 release 保留可回退。

## 做多/做空/斐波那契三测量工具 Web 发布（2026-11-27，北京时间）

对齐 TradingView 测量工具新增三工具，图标置于周期同一横条（toolbar-left 周期后 divider＋TrendingUp/TrendingDown/Rows3）。交互：点图标激活（绿芯片选中）→图面拖拽定锚（期间禁平移/缩放）→抬起提交；做多/做空＝入场/止损线＋红亏区/绿盈区＋目标按 RR=2，标签含开仓价/止损%/止盈% RR2；斐波那契＝0/0.236/0.382/0.5/0.618/0.786/1 七档横线＋价格标签；锚点用 time+price 存储，平移/缩放/resize/尾根经 drawTick 重算覆盖层；右键菜单增「清除测量」。本地合成拖拽实测：多头 tags 开仓476.3673/止损-3.81%/止盈+7.62% RR2＋2 zones；fib 7 档；清除归零。Web release **`trade-web-20261127-measure-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `41cb22d8…`／`dbdca736…`／`fd6148c3…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定三工具/RR/fib/清除。后端不切换，旧 release 保留可回退。

## 切币空白第五层根因＝价格轴 autoScale 冻结旧币价格窗 Web 发布（2026-11-27，北京时间）

用户报切币仍空白、但点手动→自动即出图，要求务必根治。关键线索定位：resetView 会恢复各 pane priceScale autoScale；而手动模式竖向拖动/价格轴缩放会 setAutoScale(false) **冻结旧币价格窗**，切币 effect 此前只换数据不恢复 autoScale → 新币蜡烛全落在冻结窗外＝空白（数据其实已加载）。修：切币/切周期 effect 内恢复全部 pane autoScale:true。DEV-only `window.__chart` 钩子（生产构建 grep=0 确认剔除）本地实证：手动竖拖后 autoScale=false、窗 0.00139–0.00185（旧币）；切 XMR 后 autoScale=true、窗 436.7–529.6、ready 无 error。Web release **`trade-web-20261127-autoscale-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `40f926c0…`／`f414eb7a…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定切币 autoScale 恢复（≥2 处）。至此切币链路五层根因（跨币污染/尾根桶/冷币空表/队列 hang/价格窗冻结）全部闭环。后端不切换，旧 release 保留可回退。

## 菜单改右键触发＋竖排＋屏蔽浏览器原生右键 Web 发布（2026-11-27，北京时间）

用户纠正：菜单应右键触发（此前左键误触发），且浏览器原生右键（图片另存为/复制图片/检查）需屏蔽；菜单上下排列。修：删除左键 pointerup 开菜单逻辑（downAt 全删），改 container contextmenu 监听 preventDefault＋开菜单（clamp 130×76）；左键 pointerdown 仅关菜单；菜单 CSS flex-direction:column、按钮左对齐满宽。本地合成事件实测：左键不开、右键 defaultPrevented=true＋菜单 column＋刷新/复制当前价格于点击坐标。Web release **`trade-web-20261127-ctxmenu-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `826b5b47…`／`eb00da91…`／`dec9b946…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定右键/竖排/无左键逻辑。后端不切换，旧 release 保留可回退。

## 切币挂起超时重试＋三框右移两条款 Web 发布（2026-11-27，北京时间）

用户报切币仍加载不出。深查第四层根因：生产 api 为 uvicorn 单 worker＋Django thread_sensitive 同步单线程，冷币同步补页（Binance REST 数秒）占住线程时后续请求**排队挂起不返回**——空表重试救不了 hang（蒙层长转）。修：fetchHistory 每 attempt 加 12s Promise.race 超时守卫，超时/瞬断（非 Abort）均退避重试≤6 次保留蒙层，超限才 error；guard 计时器 settle 即清。另三框（开仓/止损/浮盈亏）整体再右移两个条宽：base=8+2*strip，pnl=base+strip+8，止盈仍 1/6。本地 stub 实测：非预取币 AKE 首请求挂起→2s 蒙层在→12s 超时重试→15s 出图无 error；偏移 156/156/238 @strip74。Web release **`trade-web-20261127-hangretry-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `ba83eeb9…`／`e7def7ae…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定超时守卫与偏移。后端不切换（线程模型属后端架构，如需扩容另议），旧 release 保留可回退。

## 指标线序（快/绿在上）＋方框贴左缘/浮盈亏条宽右移 Web 发布（2026-11-27，北京时间）

源码基线 **`94b3ee3`**＋本会话未提交改动。Web 静态 release **`trade-web-20261127-lineorder-94b3ee3`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `7b1fd7e8…`／`57698240…` 与本地单链构建一致，ba 复核同哈希。① MACD 慢线 DEA 先加、快线 DIF 后加（后加绘制在上）→DIF 压 DEA；StochRSI 紫 D 先加、绿 K 后加→K 压 D。② 开仓/止损方框贴左缘 8px；浮盈亏方框＝8＋字条实测宽＋8（一个条宽右移错开）；止盈保持 1/6。本地 stub 实测 entryW=74→pnl left=90、entry/stop=8、tp=82。契约测试锁定线序与偏移。后端不切换，旧 release 保留可回退。

## 持仓方框分组偏移（开仓/止损 1/8、浮盈亏/止盈 1/6）Web 发布（2026-11-27，北京时间）

用户要求错开方框避免重叠：开仓/止损左偏移改 **1/8 屏宽**，浮盈亏与止盈保持 1/6。layoutPosLabels 按 key 分组取 leftEighth/leftSixth。本地 stub 实测 w=492 时开仓/止损 left=62(=492/8)、浮亏/止盈 left=82(=492/6)。Web release **`trade-web-20261127-labeloffset-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `d9b6f516…`／`c5ea77fa…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定分组偏移。后端不切换，旧 release 保留可回退。

## 刷新＝完整重置＋点击图面菜单（刷新/复制当前价格）Web 发布（2026-11-27，北京时间）

源码基线 **`94b3ee3`**＋本会话未提交改动。Web 静态 release **`trade-web-20261127-clickmenu-94b3ee3`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `062ced96…`／`d697fa3d…` 与本地单链构建一致，ba 复核同哈希。① 刷新按钮修复：refreshChart 成功后追加 resetView()（模式回自动＋各 pane autoScale＋自动留白视口），空表置 error 不再假成功；此前仅 renderData(resetView=true) 不复位手动模式/价格轴缩放致"重置不成功"。② 点击图面（pointerdown/up 位移≤5px 判定点击，拖拽不触发）在点击处弹小菜单：「刷新」同顶部刷新；「复制当前价格」复制尾根收盘（priceScaleFormatter 分档精度），clipboard API 失败回退 execCommand，成功显示"已复制"；菜单边界 clamp、点外部/拖拽自动关闭。本地合成指针实测菜单于点击坐标出现、两按钮齐全；隐藏面板无焦点剪贴板回退失败属环境限制，复制成功归线上验收。后端不切换，旧 release 保留可回退。

## 持仓线方框左 1/6＋现价涨跌色＋挂止盈单画线 Web 发布（2026-11-27，北京时间）

源码基线 **`94b3ee3`**＋本会话未提交改动。Web 静态 release **`trade-web-20261127-poslabel-94b3ee3`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），index/JS/CSS 哈希 `6a11cce8…`／`bbe813bb…`／`0a88ab0c…` 与本地单链构建一致，ba 复核同哈希。① 开仓/止损/浮盈亏/止盈所有方框改 DOM 层（.pos-label-layer/.pos-label）定位**左 1/6 屏宽**（axisLabelVisible:false 去右轴框），y 由 sync 记录的价格表＋priceToCoordinate 布局，随 tail/resize/可见范围变化重排；② 现价线颜色随 tick 涨跌绿/红（prevClose 基线，首帧用前一根收盘）；③ 已挂止盈单（/v1/trade/order/list kind *take_profit 且 can_cancel）逐单画绿虚线＋「止盈 L1/L2 价」方框，5s 轮询同步撤单消失。本地 stub 实测五方框 left=82(=492/6)、文案/颜色正确；隐藏面板价格坐标退化致 y 序不可本地判定，y 对齐归线上验收。后端不切换，旧 release 保留可回退。

## 切币K线空白深查根因＝冷币空表无重试 Web 发布（2026-11-27，北京时间）

用户报切币仍加载不出K线，深查后端 `service.load_history`：冷币首请求若同步补页失败/锁被占（连续切币竞争）即返回 `items: []`＋`historyPending: true` 并异步修复；前端旧逻辑把空表当成功渲染→撤蒙层→永久空白，且 prefetch 会缓存空快照。修：数据 effect 改 fetchHistory(attemptNo) 退避重试（空表保留 loading 蒙层，1.2s×(n+1) 最多 6 次，超限才 error）；空表不写缓存；klineCache.prefetch 空表不入缓存；cleanup 清 retryTimer。本地 stub 实测：前两次空表期间蒙层保留、第 3 次出图（calls=3）、无 error。Web release **`trade-web-20261127-emptyretry-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `47da56c2…`／`cf4195dc…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定空表重试与空缓存禁令。叠加此前世代令牌（跨币污染）与 ticker 桶守卫（尾根开收盘），切币链路三层根因均已修。后端不切换，旧 release 保留可回退。

## 持仓卡 footer 重排＋K线持仓三线 Web 发布（2026-11-27，北京时间）

源码基线 **`94b3ee3`**＋本会话未提交改动。Web 静态 release **`trade-web-20261127-poslines-94b3ee3`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `e96edfbd…`／`1b69cb19…` 与本地单链构建一致，ba 复核同哈希。① 持仓卡：去「止盈」标题，自动止盈(中)按钮缩小（11px/5px  padding）移入 footer 置于「立即平仓」左侧。② K线图持仓三线（该币有持仓时）：开仓价蓝虚线＋轴框「开仓 x.xxxx」；止损红虚线＋轴框「止损 -亏损额U」（亏损额=名义×|开仓-止损|/开仓）；现价点线＋轴框「浮盈/浮亏 ±x.xxU」随尾根实时刷新（renderData tail/全量两路径＋5s 持仓轮询）；无持仓/切币清理 removePriceLine。契约测试锁定三线与 footer 顺序。只读展示不触发资金操作。三线观感归线上验收（隐藏面板 canvas 不绘制）。后端不切换，旧 release 保留可回退。

## 自动视图右侧留白 1/5 Web 发布（2026-11-27，北京时间）

用户澄清期望：点自动复位后最新根**不应顶到右缘**，应留 1/5 空白（现状 setVisibleLogicalRange(to=len-1) 不应用 rightOffset 故顶满）。修：autoRange(length)＝{from: max(0, last-0.8*bars+0.5), to: last+0.2*bars-0.5}，跨度仍=autoVisibleBars 保持 7.6px 密度，最新根落视口 80% 处＝右侧 20% 留白；renderData auto 分支/resize/resetView 三处统一改用。契约测试含 80% 位置与跨度数值自检。Web release **`trade-web-20261127-rightgap-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `310dfb03…`／`940760af…` 与本地单链构建一致，ba 复核同哈希。手动模式 rightOffset=5 滚动余量保留。留白观感归线上验收。后端不切换，旧 release 保留可回退。

## 最新K线开收盘对不上修复（ticker 桶守卫＋成交量收盘计入）Web 发布（2026-11-27，北京时间）

用户报K线开盘/收盘对不上、尤其最新根。根因：mergeTicker 无条件改写最后一根——大周期桶滚后新桶蜡烛尚未由 1m 聚合生成（等首条 1m 推送）期间，ticker 价格写进**上一已收盘根**，其 close/high/low 被实时价污染＝开收盘对不上；另聚合分支对同一 forming 1m 反复累加 volume 致成交量虚高。修：mergeTicker 增 bucketTime 参数（由 eventTime 推导当前桶），桶<尾根＝忽略、桶>尾根＝ticker 种子新根（open=high=low=close=价）、桶=尾根才改 close/high/low；聚合 volume 仅 event.closed 时累加。新增 tests/candleMerge.test.ts 确定性单测（闭根不被改写/滚桶种子/过期桶忽略/空列表种子/mergeCandle 三态）入 runner。Web release **`trade-web-20261127-tailfix-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `15c4c1d3…`／`e5739073…` 与本地单链构建一致，ba 复核同哈希。本地 WSGI 无 WSS 不能实测尾根跳动，单测＋契约断言锁定语义，尾根观感归线上验收。后端不切换，旧 release 保留可回退。

## 切币K线空白竞态修复 Web 发布（2026-11-27，北京时间）

用户报切换标的较大概率K线完全加载不出来。根因：左滚历史补载 loadOlder 在 await 期间若切币/切周期，旧币历史会 prepend 进新币数组并 **putCachedKlines 污染新币会话缓存**；混合价格域（如 BTC 十万级混入 SOL 几十级）把新币蜡烛压成平线/空白，且污染缓存使回切持续复现（会话内 Map，MAX_ENTRIES 12）。修：loadGenRef 世代令牌——数据 effect 与 refreshChart 推进世代，loadOlder await 后世代不符或 symbol 不符即丢弃。Web release **`trade-web-20261127-switchfix-94b3ee3`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `a55e5eae…`／`486d3a0d…` 与本地单链构建一致，ba 复核同哈希。契约测试锁定世代守卫。本地冒烟：ETH/XRP/ZEC 等切币 1.2s 内收敛 ready 无 error；冷门币（MANTRA/INIT/ENA）本地冷 fetch >1.2s 仍 loading 属后端历史冷加载延迟（生产 SWR+预热覆盖 majors），非本竞态。隐藏面板无法实测污染复现，归线上验收；若仍复现请提供币种与截图。后端不切换，旧 release 保留可回退。

## 持仓卡止盈模块／平仓绿色右下角／保证金弹窗／计数反色 Web 发布（2026-11-27，北京时间）

源码基线 **`94b3ee3`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-tpcard-94b3ee3`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地单链构建一致（`c88a2698…`／`729e0f48…`／`426b4ed3…`），ba.wow211.com 复核同哈希。① 持仓卡新增「止盈」模块＋「自动止盈」按钮（运行中显示「自动止盈中」绿芯片），点击弹窗展示该持仓绑定策略快照（strategy_name/strategy_config 来自 /v1/position/list）各档 RR/减仓/止损类型；未绑定时展示当前启用策略或引导账户页。② 「立即平仓」移右下角改实底绿（浅色白字）。③ 保证金率徽标改按钮→「保证金详情」弹窗（保证金率/钱包/保证金/可用余额＋强平警示）。④ 导航持仓计数徽标选中反色（未选绿底深字→选中近白底绿字）。本地 stub 持仓实测：反色 computed、绿平仓 flex-end、止盈弹窗两档、保证金弹窗四字段全正确。只读展示，未触发任何真实平仓/改策略。后端不切换，旧 release 保留可回退。

## 实时推送全层恢复（ticker 通配＋1m feed 客户端聚合）（2026-11-27，北京时间）

源码 `7f525e0`/`0d24908` 已推送，Web `trade-web-20261127-agg-0d24908` 已上线（哈希 `c88a2698…` 一致）。ticker 改后端通配单 topic（空 symbols）收全量；kline 订阅 1m 实时 feed，大周期客户端聚合到对应桶（open/high/low/close），尾根实时且带影线。生产分层诊断全绿：WS 已连接、ticker 收到报价、kline 收到K线。连接层无需再改。

## 实时层重构：单一共享 WS＋token 主动续期（2026-11-27，北京时间）

架构评审结论：WS subprotocol 鉴权链路本身正确（浏览器手动带 subprotocol 可 open、refresh 200），不稳定根因是**多组件各自建流＋token 被动续期竞态**（App/图表/分析各开一条 WS，token 过期被拒后重连竞态）。重构为 `lib/realtime.ts` 单一 MarketRealtime：合并订阅单连接、连接前 `ensureFreshToken`、到期前 90s 主动续期、指数退避重连、延迟/分层状态广播；移除 BinanceStream。生产实测由"连接中断"恢复为**实时连接 148ms**。源码 `ffdec2a`/`a900457` 已推送，Web `trade-web-20261127-realtime2-a900457` 已上线（哈希 `8cfcd2b3…` 一致）。

## 连接分层诊断 Web 发布（2026-11-26，北京时间）

源码 **`b50ea94`** 已推送。Web **`trade-web-20261126-diag-b50ea94`** 原子切换（哈希 `42e0060d…` 与本地一致）。点击连接状态打开分层诊断：域名/TLS/证书、REST 行情目录、WS 握手/鉴权、WS ticker 推送、WS kline 推送，各段红绿点＋明细＋重新检测。生产实测：TLS 147ms ok、REST 已同步、**WS 握手/鉴权=被拒**（后端 ValueError=缺 bearer）。服务端直连/经 nginx 带 subprotocol 均 101，残差在浏览器侧 token/subprotocol 送达（疑似新域名 refresh cookie path 致 token 未续），待针对性排查。大周期下影线数据核验正确（low=min 源 low），实图有下影线；刷新按钮可强制重拉。

## 右侧价格标尺鼠标缩放恢复 Web 发布（2026-11-26，北京时间）

用户反馈价格标尺拖拽缩放消失。根因：ux4 为满足「图面拖动不缩放」误将 handleScale.axisPressedMouseMove 全关（连价格轴拖拽缩放一起禁掉）。恢复 axisPressedMouseMove:true（自动/手动两模式），图面左键拖动仍只平移不缩放；手动竖向平移 handler 增几何守卫（pointer 落在右价格标尺宽度内即跳过，交还轴缩放）。Web release **`trade-web-20261126-axiszoom-af642f7`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/JS 哈希 `b17f4784…`／`9803491b…` 与本地单链构建一致，ba 复核同哈希。契约测试改锁 axisPressedMouseMove:true＋轴区守卫。轴拖拽为库原生指针交互，隐藏面板不可合成驱动，归线上验收。后端不切换，旧 release 保留可回退。

## 主导航按钮长度恢复 Web 发布（2026-11-26，北京时间）

用户反馈 ux4 为做首项对齐把导航改自然宽（flex:0 0 auto）致选项按钮变短。恢复 ux3 拉伸规格：`.main-nav` width clamp(320,(100vw-480)/2,860)＋space-between、`.nav-item` flex:1 居中；首项对齐 margin 逻辑保留（实测差值补 marginLeft）。Web release **`trade-web-20261126-navlen-af642f7`** 原子切换（目标 **47.80.22.243（首尔服务器）**），index/CSS 哈希 `3965c96c…`／`e0686902…` 与本地单链构建一致，ba 复核同哈希。契约测试新增拉伸规格断言防再缩。后端不切换，旧 release 保留可回退。

## K 线连续性修复＋刷新按钮发布（2026-11-26，北京时间）

源码 **`a52f77b`** 已推送。后端 **`integrated-quick-a52f77b`**、Web **`trade-web-20261126-refresh-a52f77b`** 均已上线（ba/IP 200、哈希 `e38dd53e…`／`9867a379…`／`5e73db37…` 与本地一致、health 全 true）。① 恢复尾根过期/缺口的同步补线（修 SWR 跳过补线导致的最新开盘与上根收盘不衔接）；② 自动/手动左侧新增刷新按钮（强制重拉数据并复位视图）。实测相邻收盘/开盘仅 ±1 tick 差（下一根开盘=区间首笔、上根收盘=末笔，属正常市场微观结构），大缺口已消除。未执行真实交易/资金操作。

## 手动全向拖拽／历史补载／列表 WS 持续刷新／字号与对齐 Web 发布（2026-11-26，北京时间）

源码基线 **`2dd326e`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-ux4-2dd326e`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地单链构建一致（`3dfc3d4e…`／`d5326c34…`／`849125eb…`），ba.wow211.com 复核同哈希。① 手动模式左键拖动＝横向（库）＋竖向（pointer 拖动经 priceScale.setAutoScale(false)+setVisibleRange 平移）全向移动，拖动期间不缩放（manual axisPressedMouseMove=false，滚轮/ pinch 仍可缩放）；切自动复位 autoScale。② 历史补载：可见范围 from<24 时经 getKlines beforeOpenTime 分页 prepend（300/页、上限 3000），视口 logical range 平移保持不跳；preserveView 参数防 auto 重置。③ 左侧列表持续刷新：BinanceStream 增 tickerSymbols 全列表订阅；**币安限额论证**：后端 collector 单条 `!ticker@arr` 已采集全合约（1 条 stream），web 订阅经内部 fanout 不新增币安连接/REST weight；UI 500ms 聚合批渲染防逐消息重渲染。④ 自动/手动 10→12px、指标 11→13px。⑤ 主导航首项与 K 线左缘对齐（useLayoutEffect 实测 margin＋ResizeObserver，<920px 归零）；列表选中改整行 26% 绿条；顶部筛选 active 改绿描边芯片（同自动手动强度）。本地 DOM 核对字号/筛选芯片通过；隐藏面板视口为 0 致对齐/拖拽/补载/WS 刷新不可本地实测，归线上验收。契约测试锁定全部。后端不切换，旧 release 保留可回退。

## 图表拖拽语义／交易面板跳转／卡片与导航修正 Web 发布（2026-11-26，北京时间）

源码基线 **`04c6d13`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-ux3-04c6d13`** 原子切换（目标 **47.80.22.243（首尔服务器）**），哈希 `dbbd7375…`／`644ab582…`／`767d95a0…`；并行会话随后的 connfix-04c6d13 同源同哈希接管 symlink，线上即本批 UI。① 图表：自动＝左右拖动＋滚轮缩放、锁上下（vertTouchDrag／价格轴按压缩放关），手动全向；手动→自动复位时间范围＋各 pane autoScale；删重置按钮与 wheel/pointermove 切手动监听。② 交易面板：市价/限价绿圆角芯片；空止损价按钮文案「输入止损价」；止损金额输入框同款框体＋右箭头跳账户页真实设置（删现场滑杆条）；开仓设置按钮移至开仓按钮下方同宽更矮；止盈策略行跳策略列表；账户页锚点＋focus 滚动、滑杆步长 1。③ 价格卡片涨跌两行竖排右上角与币种同行。④ 主导航加宽 clamp(320–860)、nowrap 单行、去容器底色/边框。浏览器实测跳转视口命中、重置消失、computed 正确；契约测试锁定。**连接中断**已由并行会话根因修复（ba 曾为 443 默认 server 致 IP/iOS 拿域名证书→IP 标 default_server；WS bearer subprotocol 未入鉴权 headers→websocket.py 合并 scope subprotocols），后端 integrated-quick-04c6d13 四容器 healthy；本轮复核 symlink/default_server/IP 证书（Dec 1 到期 IP lineage）/health 均正常。后端不重复切换，旧 release 保留可回退。

## 连接中断根因修复发布（2026-11-26，北京时间）

源码 **`04c6d13`** 已推送。后端 **`integrated-quick-04c6d13`** 切换四容器（healthy、health 全 true）；Web **`trade-web-20261126-connfix-04c6d13`** 原子切换（ba/IP 双入口 200，哈希 `dbbd7375…`／`644ab582…`／`767d95a0…` 与本地一致）。根因与修复：① ba server block 曾成 443 默认 server 致 IP 直连（iOS）拿域名证书 TLS 失败→IP server 标 `default_server`（已 reload，IP 连接恢复 IP 证书）；② ASGI bearer subprotocol 在 scope["subprotocols"] 被 WS 鉴权忽略致 web 永远 403→合并进 headers。服务器内实测 Authorization 头与 subprotocol 均 101，经 nginx subprotocol 复测通过。iOS 与 web 连接恢复；未执行真实交易/资金操作。

## 交易/账户对齐批次 Web 发布（2026-11-26，北京时间）

源码 **`6841bd7`** 已推送。Web 静态 release **`trade-web-20261126-parity-6841bd7`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**，ba.wow211.com 与 IP 双入口），线上 index/JS/CSS SHA-256 与本地一致（`17c4263c…`／`02502497…`／`b61b7d3c…`），`nginx -t` 通过并 reload。含：WS 断线刷新会话（修旧 bundle token 过期导致的"连接中断"）＋ping/pong 延迟按 iOS 阈值显示；主导航加宽＋持仓绿点；交易/盘面图形切换按钮；交易面板市价/限价＋开仓设置 Maker＋去方向待定；账户页止盈止损策略 CRUD/启用＋API 绑定/解绑全流程。后端容器不切换。开仓/挂单/绑定等写操作仅用户确认后执行；本轮验收未触发真实交易。

## 价格卡片三段式修正＋涨跌右置防溢出 Web 发布（2026-11-26，北京时间）

源码基线 **`3e1949b`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-pricecard2-3e1949b`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地单链构建一致（`17c4263c…`／`02502497…`／`b61b7d3c…`），ba.wow211.com 复核同哈希。按用户最新口径重排：上币种（BTC）→「当前价格」小标→价格数字行，**增减数值＋百分比竖排置于数字右侧**；替换并行会话的"币种左／价格右上"横排（该布局右列超出卡片）。防溢出：卡片改块级、行 flex baseline＋space-between、数字 nowrap＋min-width 0、涨跌列 flex:none＋nowrap；296/260/232px 卡宽压测 row scrollWidth==clientWidth 无溢出。契约测试改锁新布局（price-card-row/label，禁 price-card-right）。并发会话同期给 TradePanel 加限价单、反转切换按钮语义（标签显示目标态），tradePanel 断言随演进对齐（稳定幂等键／二次确认／UNKNOWN 不重发保留）。后端不切换，旧 release 保留可回退。

## 工具栏按钮归位＋自动/手动圆角选中框 Web 发布（2026-11-26，北京时间）

源码基线 **`3e1949b`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-toolbar-3e1949b`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地单链构建一致（`99c03ceb…`／`bb2e19d5…`／`b6fa28d6…`），**ba.wow211.com 域名复核同哈希＋选中框标记在位**。① 「重置」移入图表工具栏、置于自动/手动左侧；「向右拓展 K 线」（insight-toggle）移到「指标」右侧；删除顶栏 chart-actions portal 容器与 actionsContainer prop。② 自动/手动选中态加圆角矩形框：1px 绿描边＋5px 圆角＋12% 绿底（基础态透明描边防漂移），保留绿字加粗。浏览器实测顺序 重置→自动/手动→指标→拓展、选中框 computed 正确、拓展按钮新位置收放面板正常（本地隔离库建验收户 qoder-verify 登录）。域名说明：本会话早前按用户要求接入 tt.wow211.com（block/证书/ALLOWED_HOSTS 均就绪），用户随后在并行会话改用 ba.wow211.com 并删除 tt 的 DNS 记录（现 NXDOMAIN）；服务器 tt/ba/IP 三 block 并存，tt 若恢复 A 记录即通。后端不切换，旧 release 保留可回退。

## 域名切换 ba.wow211.com 调通（2026-11-26，北京时间）

用户改用 **ba.wow211.com**（DNS 已解析到 47.80.22.243）。原 nginx 仅有 tt/IP server block，ba 落到 IP 证书导致证书名不匹配无法访问。已：① 装 ba:80 block（acme webroot＋301 到 https）；② certbot webroot 签发 ba.wow211.com LE 证书；③ 装完整 ba:443 block（`deploy/integrated/nginx-domain.conf` 已改为 ba，安装为 sites-enabled/ba-wow211）；④ server.env `ALLOWED_HOSTS`/`CORS_ALLOWED_ORIGINS` 增加 ba（保留 tt/IP），按 quick_deploy 同参数重建 api/market/worker/scheduler 四容器（healthy）。核验：https://ba.wow211.com/ 308→/integrated/market/、market 200 且 `ssl_verify_result=0`、/integrated/v1/health 全 true。tt 与 IP 入口保留可用。cert-renew timer 覆盖 ba lineage 自动续期。

## Web HTTPS 证书与自动续期补齐（2026-11-26，北京时间）

Web 两个入口均已持受信任 Let's Encrypt 证书：域名 **tt.wow211.com**（SAN DNS，89 天）与 IP **47.80.22.243**（SAN IP，短寿命），`curl` 校验 `ssl_verify_result=0`；域名 80→443 301、根路径 308 到 `/integrated/market/`。缺口为 **cert-renew.timer 此前未安装/未启用**（IP 证书仅 4 天到期不会自动续）：已从 `deploy/integrated/cert-renew.{service,timer}` 安装并 `enable --now`（每 6h 检查），service 加 `--deploy-hook "systemctl reload nginx"` 续期后自动重载；`certbot renew --dry-run` 通过（webroot authenticator）。IP 短寿命证书按 certbot 比例窗口在到期前由 timer 自动续。`quick_deploy_remote.py` 增加幂等安装/启用 cert-renew 单元，保证后续主机可复现。

## 主导航加宽去闪／历史时间堆叠／十字线百分比 Web 发布（2026-11-26，北京时间）

源码 **`e8e97a0`** 已推送。Web 静态 release **`trade-web-20261126-nav-e8e97a0`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`52f51f02…`／`f835b56d…`／`298cdcc0…`），`nginx -t` 通过并 reload。仅前端呈现，后端不切换。十字线百分比价框待线上真实鼠标验收。未执行真实交易/资金操作。

## 交易面板 v1（交易/盘面切换）Web 发布（2026-11-26，北京时间）

源码基线 **`3b0207c`**＋本会话未提交改动（TradePanel.tsx 新增、tradeApi 策略列表/稳定幂等键、App 切换、styles、契约测试）。Web 静态 release **`trade-web-20261126-trade2-3b0207c`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**，域名 tt.wow211.com 同入口），线上 index/JS/CSS SHA-256 与本地构建一致（`52f51f02…`／`298cdcc0…`／`f835b56d…`，`?cb=` 复核＋关键标记 grep）。**并发教训**：首次上传误拿并行会话重建的共享 dist（哈希不符），改为 build→标记 grep→rsync→切换单链执行后一致。功能：盘面速览标题右侧「交易/盘面」切换（默认交易）；交易面板复刻 iOS USDTEntryDraft 公式（名义=止损额/(|现价-止损|/现价+0.001)、手续费=名义×0.001、止损<现价=多），止损金额 50–300 滑杆点击调整走 /v1/account/stop-loss，止盈策略取 /v1/strategy/list 的 is_active 三件套（未启用禁止开仓），开仓走 /api/commands action=open＋每次意图稳定幂等键＋二次确认弹窗＋UNKNOWN 不重发。浏览器实测：71.10/止损69/120U → 3929.81U／3.93U／2.95%／开多，与公式手算一致；滑杆、切换、无策略禁开均核对；**未执行真实开仓**（验收止于确认弹窗前）。后端不切换，旧 release 保留可回退。

## 价格卡片重排 Web 发布（2026-11-26，北京时间）

源码 **`4e9f8c6`** 已推送。Web 静态 release **`trade-web-20261126-pricecard-4e9f8c6`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`80969df0…`／`886f6e94…`／`02ec0b2f…`），`nginx -t` 通过并 reload。仅前端呈现，后端不切换。未执行真实交易/资金操作。

## tt.wow211.com 域名接入（2026-11-26，北京时间）

用户已将 **tt.wow211.com** 解析到 **47.80.22.243（首尔服务器）**。新增 `/etc/nginx/sites-enabled/tt-wow211`（仓库模板 `deploy/integrated/nginx-domain.conf`）：80 端口 ACME webroot＋301 跳 https；443 复用 `snippets/tradetools-integrated.conf` 全部 location，根路径 308 到 `/integrated/market/`。certbot（`/opt/certbot` venv）webroot 签发 LE 证书 `tt.wow211.com`（ECDSA，89 天），续签单元 `tradetools-integrated-cert-renew.service` 的 ExecStart 去掉 `--cert-name` 限定改为全量 renew（仓库 cert-renew.service 同步）。Django `ALLOWED_HOSTS` 原仅 IP，域名 health 400；server.env 加 `tt.wow211.com`（备份 `backups/server.env.bak-20261126-domain`）后 `up -d --no-build api market` 重建两容器（env 变更需 recreate），health database/migrations/scheduler 全 true。验证：`https://tt.wow211.com/` 308、`/integrated/market/` 哈希与线上 release 一致（`84fe37d7…`）、域名 health 200。IP 入口保持不变。

## 网格变细＋副图 TradingView 式图例＋价格卡片三段式 Web 发布（2026-11-26，北京时间）

源码基线 **`ffaa1e6`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-legend-ffaa1e6`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`84fe37d7…`／`d2c56b5d…`／`7ac01688…`，`?cb=` 复核）。① 主/副图网格改低对比 rgba（深 rgba(240,244,250,.045)／浅 rgba(24,26,32,.045)）视觉更细，MACD 零轴保留原对比单独 zero 色；② 两副图左上角 TradingView 式图例 `MACD(12,26,9)`／`StochRSI(14,14,3,3)`，参数随指标设置联动、禁用隐藏；注意 `pane.getHTMLElement()` 返回 tr 不可挂绝对定位子节点，图例挂 pane 画布的 relative 容器（DOM 核对 offset 8/4）；③ 价格卡片改三段：头部币种＋24H、"当前价格"小标、大号价格数字。契约测试锁定。后端不切换，旧 release 保留可回退。视觉待用户线上验收。未执行真实交易/资金操作。

## 切币加载改半透明浅白灰蒙层 Web 发布（2026-11-26，北京时间）

源码基线 **`ffaa1e6`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-veil-ffaa1e6`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`5d773abc…`／`f75bc303…`／`9490358a…`，`?cb=` 复核）。切币无缓存时不再用不透明底"清空"旧图：`.kline-loading` 改半透明浅白灰 veil（深色 rgba(240,243,247,.1)／浅色 rgba(255,255,255,.6)）＋2px 背景模糊＋.18s 淡入，保留 iOS 竖条动画；旧 K 线/副图数据本就保留到 setData，加载成功蒙层撤下显示新币。有缓存切币仍瞬时直达。契约测试锁定 veil。探针元素双主题核对渲染参数。后端不切换，旧 release 保留可回退。视觉待用户线上验收。未执行真实交易/资金操作。

## 周期选中改绿色短下划线＋自动/手动绿色 Web 发布（2026-11-26，北京时间）

源码基线 **`ffaa1e6`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-tfline-ffaa1e6`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`95ba6cc9…`／`f75bc303…`／`47b4e907…`，`?cb=` 复核；JS 内容与上轮字节一致仅文件名随 CSS 变）。主导航保留实底胶囊后，周期选中态与其区分：去实底改**绿色短下划线（文字宽、2px、var(--green)）＋文字加粗**，删浅色实底覆盖；自动/手动选中改绿色加粗透明底。契约测试锁定。DOM 核对深浅两主题。后端不切换，旧 release 保留可回退。视觉待用户线上验收。未执行真实交易/资金操作。

## 主导航胶囊分段样式＋顺序调整＋账户去色系开关 Web 发布（2026-11-26，北京时间）

源码基线 **`ffaa1e6`**＋本会话未提交改动。Web 静态 release **`trade-web-20261126-nav-ffaa1e6`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地构建一致（`ec348635…`／`f75bc303…`／`15e20287…`，`?cb=` 复核）。主导航改胶囊分段组（面板底＋圆角容器，选中实底绿 chip、14px/600，浅色主题深绿白字，与周期选中态同款），去 01–06 编号，顺序改 行情／信号／引擎／持仓／历史／账户；信号/引擎空态去 MODULE 编号；账户页移除颜色模式行（外层顶栏主题按钮保留）。契约测试锁定顺序／去编号／账户无色系开关。DOM 核对：顺序、无编号、深浅选中对比、账户页无颜色模式且退出登录在。后端不切换，旧 release 保留可回退。视觉待用户线上验收。未执行真实交易/资金操作。

## 撑压线尾部断线根因修复＋价格卡片币种 Web 发布（2026-11-26，北京时间）

源码基线 **`ffaa1e6`**＋本会话未提交修复（`supertrendLine.ts`／`KlineChart.tsx`／`App.tsx`／`styles.css`／`klineChart.test.mjs`）。Web 静态 release **`trade-web-20261126-sttail-ffaa1e6`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地构建一致（`941cc1d0…`／`f97e723a…`／`71003771…`，`?cb=` 缓存破坏复核），`/integrated/v1/health` database/migrations/scheduler 全 true。根因：lightweight-charts 自定义系列 update 的 `visibleRange` 是 bars 数组下标，撑压线系列却拿逻辑序号（含头部 9 根空白偏移）做右侧裁剪，尾部最新根被误删；填充带因绘制时直读实时逻辑范围而正常，故"有填充无线"。修复对齐填充带模式：绘制时直读实时逻辑范围＋update 兜底范围下标→逻辑换算；契约测试新增回归断言。本地复现页 9 场景（自动视图／缩放右留白／左拖／tick／新根 rollover／缩容／右拖空白／全量缩放）像素级断言尾部撑压线全部在屏。价格卡片现价前加币种名称、字号 25→27px（clamp 上限 34→36）。含并行会话已提交的 tabs／加载动画（`615e304`），不回滚。后端容器不切换，旧 release 保留可回退。浏览器面板隐藏无法截图，尾部撑压线与卡片视觉待用户线上验收。未执行真实交易/资金操作。

## iOS 加载动画＋持仓/历史/账户标签 Web 发布（2026-11-26，北京时间）

源码 **`615e304`** 已推送。Web 静态 release **`trade-web-20261126-tabs-615e304`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`448d9216…`／`a03b5f74…`／`416cff03…`），`/integrated/v1/health` 200，`nginx -t` 通过并 reload。新增持仓/历史/账户页走既有 `/v1` JWT 接口与 `/api/commands` 幂等命令，后端容器不切换。平仓等写操作仅在你点击确认后执行；本轮验收未执行真实交易/资金操作。

## 按用户 Pine 复原 Supertrend Web 发布（2026-11-26，北京时间）

源码 **`cd83b48`** 已推送。Web 静态 release **`trade-web-20261126-pine-cd83b48`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`34c22b70…`／`0333cd36…`／`fde5bbc9…`），`nginx -t` 通过并 reload。本轮仅前端（撑压线 linebr 平滑折线、hl2 填充锚、末根撑压），后端不切换。未执行真实交易/资金操作。

## 自动视图跨周期科学化＋Supertrend 对齐官方 Web 发布（2026-11-26，北京时间）

源码 **`0601b54`** 已推送。Web 静态 release **`trade-web-20261126-auto-0601b54`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`d9b8ca52…`／`0333cd36…`／`b0ee30cc…`），`nginx -t` 通过并 reload。本轮仅前端（自动视图 bar 间距自适应、可见范围 autoscale、Supertrend 翻转对齐 ta.supertrend），后端不切换。未执行真实交易/资金操作。

## 反转填充／选中态深浅适配／撑压线末尾 Web 发布（2026-11-26，北京时间）

源码 **`1a0ea26`** 已推送。Web 静态 release **`trade-web-20261126-fix2-1a0ea26`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地一致（`db63aa6e…`／`0333cd36…`／`aac029c2…`），`nginx -t` 通过并 reload。本轮仅前端呈现，后端不切换。未执行真实交易/资金操作。

## 价格分档／撑压线断开／周期选中态 Web 发布（2026-11-26，北京时间）

源码 **`b9aa796`** 已推送。Web 静态 release **`trade-web-20261126-present-b9aa796`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地构建一致（`857652e4…`／`3f76626c…`／`9d4e2df7…`），SPA 深层 200，`/integrated/v1/health` 全 true；`nginx -t` 通过并 reload。本轮仅前端呈现（右轴分档、撑压线自定义系列断开、周期选中实底），后端容器不切换。未执行真实交易/资金操作。

## 超级趋势首屏残影修复 Web 发布（2026-11-26，北京时间）

源码 **`13ffd3c`** 已推送。Web 静态 release **`trade-web-20261126-ghost-13ffd3c`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；线上 JS SHA-256 `b5a773cf…` 与本地构建一致，页面 200。填充带跳过每段趋势前两根 bar 消除竖直窄带／短 dip 残影，首屏就绪后 rAF 强制重绘。后端不切换，旧 release 保留可回退。浏览器面板隐藏未能截图，待用户线上首屏验收。

## 左拖边缘堆积修复 Web 发布（2026-11-26，北京时间）

源码 **`0d807c7`** 已推送。Web 静态 release **`trade-web-20261126-pan-clip-0d807c7`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；线上 JS SHA-256 `95f5624a…` 与本地构建一致，页面 200、`/integrated/v1/health` 全 true。自定义系列（MACD 柱／Supertrend 填充带）绘制时直读图表实时可见范围做双侧裁剪，修复左拖时屏外 bar 夹到左缘的堆积色块。后端已由并行会话随切币提速完整同源发布，本轮不重复切换；旧 release 保留可回退。浏览器面板隐藏未能真实拖动截图，待用户线上左拖验收。

## K 线切币提速完整同源发布（2026-11-26，北京时间）

源码 **`5a130d1`** 已推送并完整交付。Web 静态 release **`trade-web-20261126-latency-5a130d1`** 原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），线上 index/JS/CSS SHA-256 与本地构建一致（`78c1a78c…`／`6520c946…`／`33c746d5…`），SPA 深层 200。后端经 `quick_deploy.py` 发布为 **`integrated-quick-5a130d1`**：`load_history` SWR（有本地历史立即返回＋异步 repair）、scheduler `prewarm_major_histories`（60s，置顶+成交量前20）、客户端共享 SWR 缓存/悬停与空闲预取/首屏 300 根。四容器 healthy，MySQL/Redis 未替换，切换前活动命令 0，health database/migrations/scheduler 全 true；`nginx -t` 通过并 reload。`market_stream` 回归 0 失败（仅本地缺 redis 二进制的环境性跳过/错误）。未执行真实开平仓/划转/撤保护。

## MACD 右侧柱与超级趋势末段填充修复 Web 发布（2026-11-26，北京时间）

源码 **`dbb0b28`** 已推送。Web 静态 release **`trade-web-20261126-indicator-fix-dbb0b28`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；线上 JS SHA-256 `6520c946…` 与本地构建一致，页面 200、`/integrated/v1/health` 全 true。修复自定义系列右侧序号裁剪误删最新 bar（MACD 右侧能量柱缺失、超级趋势末段填充空白），改左侧序号＋右侧像素裁剪。StochRSI 计算与呈现核对无误。一并含并行会话 Web SWR 缓存／悬停预取。**本轮仅 Web，未部署后端**；并行会话的后端在制品（market_stream／scheduler）保留本地未提交，由其会话自行交付。旧 release 保留可回退。

## MACD 增减实心空心与超级趋势同向断开 Web 发布（2026-11-26，北京时间）

源码 **`aab7e57`** 已推送。Web 静态 release **`trade-web-20261126-macd-st-aab7e57`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；线上 JS SHA-256 `1e95f068…` 与本地构建一致，页面 200、`/integrated/v1/health` 全 true。MACD 柱改按能量柱增减实心/空心；超级趋势填充带仅连接原始序号相邻且同向 bar，两段同向趋势不再被连接。后端容器与 Nginx 不切换，旧 release 保留可回退。浏览器面板隐藏未能截图，待用户线上验收。

## 超级趋势反转断开 Web 发布（2026-11-26，北京时间）

源码 **`0c104d0`** 已推送。Web 静态 release **`trade-web-20261126-st-break-0c104d0`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；线上 JS SHA-256 `8ebb9c4c…` 与本地构建一致，页面 200、`/integrated/v1/health` 全 true。修复超级趋势填充带在趋势反转处的竖直连接段（反转 bar 留空）。一并含并行会话 MACD 实心空心／左拖堆积／切币提速。后端容器与 Nginx 不切换，旧 release 保留可回退。浏览器面板隐藏未能截图，反转断开待用户线上验收。

## Web K 线顶部周期按钮加大发布（2026-11-26，北京时间）

源码 **`074de4e`** 已推送。仅 Web 静态变更：顶部周期按钮字号 13 px／内边距 8x13 px／圆角 4 px。静态 release **`trade-web-20261126-timeframe-074de4e`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，目标 **47.80.22.243（首尔服务器）**；线上 CSS SHA-256 `28570ba1…` 与本地构建一致且含 `.timeframe{…padding:8px 13px}`，页面 200、`/integrated/v1/health` 全 true。后端容器与 Nginx 不切换（无后端改动），旧 release 保留可回退。

## Web K 线尾根实时跳动发布（2026-11-26，北京时间）

Web 静态 release **`trade-web-20261126-lwcharts-live-2e7e3be`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`（目标 **47.80.22.243（首尔服务器）**），核心为尾根随 `market.ticker` 报价跳动（`mergeTicker`），并含 Supertrend 填充／断开、指标总设置、70/15/15 自适应、首屏 64 根；线上 index/JS/CSS SHA-256 与本地构建一致（`87221cf4…`／`5174872f…`／`b3e168f7…`），SPA 深层 200，与并行会话 `trade-web-20261126-kline-ux-918eb6c` 字节同源。后端经 `quick_deploy.py` 发布为 **`integrated-quick-e1526b0`**，api／market／worker／scheduler 四容器 healthy，MySQL／Redis 未替换，切换前活动命令 0，health database／migrations／scheduler 全 true；`nginx -t` 通过并 reload。登录后真实账号尾根跳动由用户线上验收；未执行真实开平仓／划转／撤保护。

## 持仓刷新手感／划转上限／开仓超限文案与 Web K 线交互发布（2026-11-26，北京时间）

源码 **`918eb6c5a877a8a612c657f81a832c374ec9dd5c`** 已推送 `codex/integrated-ios` 并完整交付整合工作区（含并行会话的指标设置、Supertrend 填充带、自适应高度与 K 线合并模块）。后端经 `quick_deploy.py` 发布为 **`integrated-quick-918eb6c`**，目标 **47.80.22.243（首尔服务器）**，api／market／worker／scheduler 切换，health database／migrations／scheduler 全 true；本次仅文案与预检 message，无新增 migration，未做数据库备份（快速路径）。Web 静态 release **`trade-web-20261126-kline-ux-918eb6c`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，线上 `index.html`／JS／CSS SHA-256 与本地构建一致（JS `5174872f…`／CSS `b3e168f7…`），`/integrated/v1/health` 全 true；Nginx location snippet 不变、未 reload。旧 release 保留可回退。同一提交 Xcode Cloud `Archive - iOS`／`Test - iOS` 已触发（交付时 in_progress），TestFlight 分发与手机安装另行核验。iOS 模拟器 XCTest 执行受 CoreSimulator 环境故障阻塞，编译与 build-for-testing 通过；未执行真实交易、划转或保护单操作。

## Web K 线改用 lightweight-charts 自建（2026-11-26，北京时间）

Web K 线区域改为 `lightweight-charts` v5 自绘，替换 TradingView 托管 iframe；产物不再依赖外部 `www.tradingview-widget.com` loader，副图固定 72px、首屏 32 根、切币单次加载。静态 release **`trade-web-20261126-lwcharts-8472ec8`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**；旧 `trade-web-20261126-tv-bar-density-ad2380a` 保留可回退。`nginx -t` 通过并 reload，后端容器与 Nginx 路由不切换（配套后端 `cce9a5d`／`16aca68` 已含在线上 `integrated-20261125-aff69f5`，无已推送未上线后端）。线上 `index.html`／JS／CSS SHA-256 与本地构建一致（`35a18bd2…`／`fb241891…`／`6987e88a…`），SPA 深层路径 200，`/integrated/v1/health` database／migrations／scheduler 全 true；线上登录页首屏渲染正常。实时尾根推送沿用既有 `/ws/v1`（需 ASGI 入口）；登录后真实账号图表由用户验收，未执行真实交易或资金操作。

## Web K 线初始可见数量调整（2026-11-26，北京时间）

Web Component 初始时间范围压缩为原来的约一半，`2d → 1d`、`7d → 3d`、`1M → 15d`、`1y → 6M`，降低初始 K 线密度并保持用户缩放能力。静态 release **`trade-web-20261126-tv-bar-density-<commit>`** 将在本次验证后原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置不切换。

## Web K 线切币重复加载修复（2026-11-26，北京时间）

切换交易对时复用已挂载的 TradingView Web Component，只更新官方 `symbol` 属性，不再同时重建组件和再次写入交易对。静态 release **`trade-web-20261126-tv-symbol-switch-<commit>`** 将在本次验证后原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置不切换。

## Web K 线顶部操作与底部空白修复（2026-11-26，北京时间）

移除 K 线内部的自建周期栏，TradingView Web Component 官方周期栏独占图表顶部。重置和盘面速览展开按钮统一放入页面顶部操作容器，Web Component 从 stage 顶部铺满到状态栏上方，取消 legacy iframe 专用底部安全留白。静态 release **`trade-web-20261126-tv-toolbar-layout-<commit>`** 将在本次验证后原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置不切换。

## Web TradingView Web Component 切换（2026-11-26，北京时间）

当前网络下复测 `tv-advanced-chart` Web Component 已正常加载主图、EMA Ribbon、Supertrend、MACD、StochRSI、官方顶部工具栏、左侧绘图工具栏和右下角设置按钮。Web Component 使用官方 ES module，不再依赖 legacy iframe 的右下角控件兼容行为。静态 release **`trade-web-20261126-tv-web-component-9a1b30a`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置未切换。线上资源和 `/integrated/v1/health` 均已复核。

## Web TradingView 官方设置入口恢复（2026-11-26，北京时间）

确认设置入口缺失的根因是整合版把 `hide_top_toolbar` 固定为 `true`，可编辑账号的 TradingView 官方工具栏因此被一并隐藏。现按原 Web 行为恢复可编辑账号的官方工具栏，同时保留自建周期栏、右下角 `main_series_scale_menu` 设置入口和只读游客模式的绘图限制。新增 `header_settings` 与 `show_chart_property_page` 官方 featureset 配置。

静态 release **`trade-web-20261126-tv-settings-9945f7c`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置未切换。线上 HTML、JS/CSS、本站 TradingView loader 和 `/integrated/v1/health` 均已复核，资源 SHA-256 与本地构建一致。

## Web TradingView 深浅色主题同步发布（2026-11-26，北京时间）

Web 页面主题现在同时驱动 TradingView 官方 iframe 和外层 K 线工作区。浅色模式使用 Web 的 `#eef0f3` 图表表面色，深色模式使用 `#0c0d0f`，周期栏、iframe 占位区和图表容器共享同一主题表面色。主题切换会按 TradingView 官方 `theme` 参数重新创建图表，主图、MACD、StochRSI、官方设置入口和画线能力保持原有链路。

静态 release **`trade-web-20261126-theme-35f7715`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置未切换。线上页面、JS/CSS、本站 TradingView loader 均返回 200，线上资源 SHA-256 与本地构建一致，`/integrated/v1/health` 的 database、migrations、scheduler 均为 true。

## Web TradingView 原生附图与首次加载修复（2026-11-26，北京时间）

本次 Web 静态包将 EMA 21／55／144 聚合到 TradingView MA Ribbon，并预置 Supertrend、MACD 和 StochRSI 原生 studies。针对附图默认缺失，MACD／StochRSI 改为 legacy embed 可稳定解析的对象描述并固定为独立 pane。针对 1D 切换错误，日线配置省略与 `interval: "D"` 冲突的 `range` 参数。图表工作区边界固定在全局状态栏上方，官方设置齿轮和 MACD 底部控件保留 24px 安全区，盘面速览展开入口移动到周期栏最右侧，顶部周期栏文字放大。页面不再覆盖设置入口，主图右下角保留 TradingView 官方设置齿轮，背景使用 Web 暗色画布。首次挂载增加偏好同步门槛，避免 TradingView iframe 在账号设置回填期间被重复卸载而出现“重新连接”弹窗。

静态 release **`trade-web-20261126-chart-controls-282787f`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置未切换。线上 HTML、JS/CSS、本站 loader 和 `/integrated/v1/health` 已复核，静态产物哈希与本地构建一致。

## Web TradingView legacy iframe 修复发布（2026-11-26，北京时间）

原始 Web 版本使用 TradingView 官方 legacy Advanced Chart iframe。整合版在最近一次图表恢复中切换到 `widgets.tradingview-widget.com` Web Component，浏览器需要额外加载 module loader 和内部嵌入页，部分网络会在图表内部返回 `Something went wrong`。本次将官方 legacy loader 原样随静态包提供，由本站加载并继续连接 TradingView 官方 iframe，保留自建六周期栏、底部 MACD／StochRSI 和 TradingView 画线能力。后端、行情接口、账号体系和交易逻辑未改。

静态 release **`trade-web-20261126-tv-selfhost`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，部署目标为 **47.80.22.243（首尔服务器）**。后端容器和 Nginx 配置未切换。公网页面、JS/CSS 资源、本站 loader 和 `/integrated/v1/health` 已复核，浏览器需要允许 TradingView iframe 域名 `www.tradingview-widget.com`。

## Web 图表控件与附图联动发布（2026-11-26，北京时间）

Web 主图继续使用 TradingView；页面顶部周期栏改为自建并提供 `3m / 5m / 15m / 1h / 4h / 1D`，TradingView 自带顶部工具栏隐藏。底部自建 MACD／StochRSI 支持正柱实心绿、负柱空心紫、快线绿、慢线紫及附图总高度拖拽调整；主图 stage 与两个附图共享横向十字线索引。官方 Web Component 不接受 EMA study 的 plot color override，因此本轮保留 TradingView 默认 EMA 配色，不注入自建主图线。静态 release **`trade-web-20261126-chart-controls-safe`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`；后端容器和 Nginx 配置未切换。

## Web TradingView-only K 线修复发布（2026-11-26，北京时间，历史版本）

该版本使用 TradingView Web Component。它已由上方 legacy iframe 修复替代，自建 SVG K 线及其回退逻辑仍已从 Web 源码和静态产物移除。

静态 release **`trade-web-20261126-tv-widget`** 已原子切换到 `/opt/trade-tools-integrated/web/integrated/market`，旧的 `trade-web-20261126-kline-fix` 保留为可回退目录但不再是 active 版本；后端容器和 Nginx 配置未切换。公网 `/integrated/market/`、深层路径、JS/CSS 均返回 200。Chrome 线上验收确认 `BINANCE:XAUTUSDT.P` 的 15m TradingView 蜡烛图、EMA ribbon、Supertrend、画线工具和底部指标条均已显示。

## Web K 线回退修复发布（2026-11-26，北京时间）

（中间版本，已由上方 TradingView-only 发布替代。）线上发现外部 TradingView widget 在部分网络下长期停留在“正在连接”，曾临时发布 `trade-web-20261126-kline-fix` 提供本地 SVG 回退；该回退版本不再作为线上 active 版本。

## Web 与同源后端完整发布（2026-11-26，北京时间）

按用户授权，将当前完整工作区发布到 **47.80.22.243（首尔服务器）**。后端源码提交为 **`aff69f5`**，运行 release 为 `/opt/trade-tools-integrated/releases/integrated-20261125-aff69f5`，`current` 已切换；api、market、worker、scheduler 使用同一镜像 `tradetools-integrated:integrated-20261125-aff69f5`。`web.0001_initial` 已应用，MySQL／Redis 容器和数据卷未替换。

Web 静态产物为 **`trade-web-20261125-aff69f5`**，目录 `/opt/trade-tools-integrated/web/trade-web-20261125-aff69f5`，原子软链 `/opt/trade-tools-integrated/web/integrated/market` 已切换。Nginx 已加入 `/integrated/market/` SPA 路由并通过 `nginx -t`、reload；数据库备份位于 `/opt/trade-tools-integrated/backups/integrated-20261125-aff69f5/database.sql.gz`，权限 600，沿用发布前完成的备份。

线上验收通过：`/integrated/market/`、SPA 深层路径、JS/CSS 资源均返回 200；`/integrated/v1/health` 返回 database／migrations／scheduler 全 true；未认证 `/integrated/api/market/tickers` 返回预期 401；浏览器已打开线上登录页并确认首屏。线上地址为 **https://47.80.22.243/integrated/market/**。没有执行真实开仓、平仓、划转、归集或保护单操作；登录后的真实账号行情／WSS 仍需用户验收。

## 信号提醒数据清理（2026-11-25）

按用户要求，在 **47.80.22.243（首尔服务器）** 暂停 scheduler／worker 后清理旧信号链路：删除 `tradingview_message` 全部 72 条、`market_analysis_signal` 0 条、`strategy.signal` App 通知事件 364 条及其 813 条投递记录（级联删除共 1177 行）。交易开平仓通知、浮盈提醒和保证金提醒未删除；清理前的四张信号相关表备份位于服务器受限目录 `/opt/trade-tools-integrated/backups/signal-cleanup-20261125/signal-tables.sql.gz`，权限 600 且 gzip 校验通过。

清理后复核信号消息、分析信号、`strategy.signal` 事件和投递均为 0；api、market、worker、scheduler、MySQL、Redis 恢复 healthy，`/integrated/v1/health` 返回 database／migrations／scheduler 全 true。旧趋势扫描代码仍保留，后续构建新信号系统时应替换其扫描与入库链路。

同一工作区的止损前移修复、持仓保证金／杠杆字段及测试配套随后以 **`integrated-quick-6156709`** 发布到 **47.80.22.243（首尔服务器）**；四个应用容器使用同一镜像，MySQL／Redis 未替换，活动命令门禁为 0，公网 health 的 database／migrations／scheduler 均为 true。Nginx 路由内容未改，仅清理了线上模板末尾多余空行，改前快照位于 `/opt/trade-tools-integrated/backups/nginx-template-newline-20251125/`。

## 合约余额上限 3000 USDT 完整发布（2026-11-22）

北京时间 **09:48:05**，完整源码 **`1c1b0d641508a346e9991be5d028612b608c94bf`** 已发布到 **47.80.22.243（首尔服务器）**；`current` 指向 `/opt/trade-tools-integrated/releases/integrated-20261122-full-1c1b0d6`。api／market／worker／scheduler 共用该版本镜像，四个运行容器实际读取的 `FUTURES_RETENTION_CAP` 均为 **3000**。现有客户端重新读取资金预检即可采用新上限与补足目标；iOS 说明调整仍需后续客户端新包，本轮没有上传 TestFlight。

- 完整归档 363 个文件，SHA-256 `8a24bd138f724df4d369e8bdfb439bed304550e694bd54172764b49a37ade60f`；四个应用服务各 347 个 Python／requirements 文件与归档全部一致。
- 一致性数据库 gzip 备份 **416841393 bytes**，完整解压及 SHA-256 校验通过；备份、原镜像和 `rollback.sh` 保留在 `/opt/trade-tools-integrated/backups/integrated-20261122-full-1c1b0d6/`。备份目录 0700、文件 0600，无新增迁移，仅执行迁移检查。
- 本地禁外网 SQLite／LocMem 完整 `accounts trading positions mobile` **889 项通过**；新镜像在独立 MySQL／Redis、内部无外网测试网络中 **249 项通过**，未使用生产数据库、凭证或数据卷。
- 切换前后本地数据库活动仓位、待成交限价和 PENDING／RUNNING／UNKNOWN 命令均为 0。六个容器 healthy；MySQL／Redis 容器 ID、镜像及数据卷保持原样，运行环境和含 `/calc/` 的 Nginx 配置哈希无变化。
- 公网 health 连续三次 database／migrations／scheduler 全 true；`/plan/` 和 `/calc/` 均返回 200。13 个行情周期、192 个历史缓存窗口及既有通知开关保留。本轮没有人工开平仓、划转、撤保护或数据库清理。

证据位于忽略目录 `.integration-runtime/CapitalCap3000Nov22/`。全部工作区改动已本地提交，未推送 GitHub；独立 macOS 项目不在本次源码或部署范围内。

## 房贷税费计算器已下线（2026-11-23）

- 应用户要求，房贷税费计算器（2026-11-19 部署的 `/calc/` 静态页与共享状态同步服务）已全部下线：服务器端删除 `tradetools-calc-sync` systemd 单元与 `/opt/trade-tools-calc/`、备份目录 `/opt/trade-tools-integrated/backups/calc-deploy-20261119/`，Nginx snippet 摘除 `/calc/` 两段后 `nginx -t` 通过并 reload；公网验证 `/calc/` 返回 404，`/plan/` 与 `/integrated/v1/health` 回归 200，交易容器与 8791 端口无残留。
- 摘除前 snippet 快照保留在服务器 `/root/snippet-before-calc-removal.conf`；本地项目目录 `~/work/房贷税费计算器/` 已移入用户废纸篓。此前文档中任何 `/calc/` 记录均为 2026-11-23 之前的历史状态。

## 日常快速服务端发布（默认推荐）

Web 改动的持续提交、推送与部署授权见 [项目协作规则](../AGENTS.md#发布与验证)。发布前完成同源检查和测试，切换后验证资源与服务健康；日常应用与 Web 静态包分别按下方流程发布。

日常只改 Python 服务端时，使用仓库内的快速发布入口：

```bash
cd /Users/apple/work/TradeTools-Binance-iOS
python3 deploy/integrated/quick_deploy.py
```

它只上传当前已提交源码，构建新的共享应用镜像，并切换 `api`、`market`、`worker`、`scheduler`、`signal-api`、`signal-scheduler` 六个容器。流程会保留发布锁、当前容器健康、活动命令／持仓只读门禁、`migrate --check`、MySQL／Redis 容器不替换、六服务健康检查和一次 HTTPS health；不会执行数据库备份、隔离 MySQL／Redis 回归、`migrate`、`bootstrap_mobile`、生产数据清理或自动重发交易命令。构建会优先使用旧应用镜像作为 Docker cache，已经存在同名镜像时直接复用。

快速流程切换失败时按旧 Compose 恢复上版应用，不恢复数据库。首次从四个应用扩至六个时，回退先停止新增的两个信号服务。旧 release 和旧镜像会保留，便于代码回退；没有数据库备份，因此不适合新增或修改 migration、交易生命周期、资金划转、保护单和数据库结构。此类变更改用既有完整发布流程，执行数据库备份和隔离回归：快速部署是速度优先的日常路径，完整发布是重大变更路径。

先查看将要发布的归档而不连接服务器：

```bash
python3 deploy/integrated/quick_deploy.py --dry-run
```

脚本要求工作区干净且改动已经提交，目标默认是 **47.80.22.243（首尔服务器）**。该入口不使用 `deploy/integrated/release.sh`，后者属于首次初始化流程，会启动 MySQL／Redis、执行迁移和 bootstrap。

Web 静态产物不由 `quick_deploy.py` 构建或上传。发布 Web 时先在本地 `frontend/trade-web/` 执行 `npm ci && npm run build`，将 `dist/` 上传到 `/opt/trade-tools-integrated/web/trade-web-<release>/`，再原子切换 `/opt/trade-tools-integrated/web/integrated/market`，最后安装同一 release 的 Nginx snippet、执行 `nginx -t` 和 reload；静态目录与后端 release 分开保留，便于独立回退。

## 完整同源发布：固定资金、Maker 拒单与客户端恢复（2026-11-14）

北京时间 **19:56:33**，源码 **`31f0625c802797abc3f89661f5959e4c86eb203f`** 已完整部署到 **47.80.22.243（首尔服务器）**，`current` 指向 `/opt/trade-tools-integrated/releases/integrated-20261114-full-31f0625`。api、market、worker、scheduler 统一使用 `tradetools-integrated:integrated-20261114-full-31f0625`，包含前版 `f542783` 的全部保护／平仓清理和本批固定资金规则、Maker 明确拒单重报价后端。

- 完整归档 **361 文件**，SHA-256 `8b5dccff6d363b7deb3dc2d8619d2c619fd42917dba774d51db65d659f4e27ea`；四个 Python 进程各 **347 个运行 Python／requirements 文件**全部与归档匹配。MySQL／Redis 容器、镜像与数据卷保留，运行配置、受限环境文件和 nginx 无变化。
- 一致性数据库 gzip 备份 **406594135 bytes**，完整解压和 SHA-256 校验通过，位于 `/opt/trade-tools-integrated/backups/integrated-20261114-full-31f0625/`；目录 0700、文件 0600，保留前版与兼容回滚脚本。migration 计划为空，只检查，无数据清理或账号初始化。
- 本地后端 **887 项**、iOS 受影响单测最终 **67／67**、实际 UI **9 个独立用例**、实际网络源码传输 **13 项**及最后静默 WSS＋GET 联动定向 **1 项**、鸿蒙 **122／122**通过。新镜像在独立 MySQL／Redis、无生产环境／卷、无外网的环境中 **223 项通过**。
- 切换前后活动持仓、待成交限价和 PENDING／RUNNING／UNKNOWN 命令均为 0。切换后六容器 healthy，公网 HTTPS health 连续三次 database／migrations／scheduler 全 true；只读核对 13 周期、192 个历史窗口和既有通知开关保留。未人工开平仓、划转、撤保护或修改交易数据库。

客户端完整源码已同步推送；同一提交的 Xcode Cloud Test／Archive 均成功，详见 [TestFlight](testflight.md#固定资金开仓反馈与网络恢复2026-11-14)。尚未确认准确构建号、TestFlight 处理／组内分发及手机安装；原有 App 不因后端部署获得居中、刷新和重连改动。旧百分比止损设置请求明确提示更新客户端，旧配置与已有保护保留。实际手机闪烁未完整复现，电梯弱网恢复仍需新包验收。发布证据在本机忽略目录 `.integration-runtime/FixedRulesRecoveryReleaseNov14/`。

## 完整同源发布：平仓清理与手动仓保护（2026-11-14）

北京时间 **18:16:17**，源码 **`f542783f2f120b8a063a91e7bf19f6f9753dec0e`** 已完整部署到 **47.80.22.243（首尔服务器）**，`current` 指向 `/opt/trade-tools-integrated/releases/integrated-20261114-full-f542783`。包含此前尚未上线的 `e2b9ddc` 手动仓保护／Maker 追单后端及本次平仓清理修复；api、market、worker、scheduler 统一使用 `tradetools-integrated:integrated-20261114-full-f542783`。

- 归档 **359 文件**，SHA-256 `fffbd62d03cf042b870c33104d37ee536a936aec13fef020377f44984605787b`；四个 Python 进程各 **345 个运行 Python／requirements 文件**与归档完全一致。运行配置无变化，MySQL／Redis 容器 ID、镜像与数据卷保留，环境文件和 nginx 未改变。
- 一致性数据库 gzip 备份 **406789688 bytes**，完整解压与 SHA-256 校验通过，位于 `/opt/trade-tools-integrated/backups/integrated-20261114-full-f542783/`（目录 0700、备份 0600）；保留旧版 `integrated-20261114-full-6e3f452` 和兼容回滚脚本。本次 migration 计划为空，只执行检查，没有初始化账号或清理数据库。
- 本地完整 `trading positions mobile` **776 项通过**；新镜像在一次性 MySQL／Redis、无生产环境／数据卷、无外部网络下 **101 项通过**。正式切换前停止旧 worker／scheduler；切换后六容器 healthy，HTTPS health 连续三次 database／migrations／scheduler 全 true。
- 发布准备时原 ZEC 多仓已由既有系统于 **18:11:29** 确认关闭并清理保护；18:16 切换前后，本地活动仓位、待成交限价及 PENDING／RUNNING／UNKNOWN 命令均为 0。只读核对该绑定账户无 ZEC 持仓、活动条件单或普通挂单。本轮没有人工开平仓、划转、撤保护或改写订单，系统原有自动保护正常运行。

后端已上线；Maker 持续监控弹窗及委托卡按钮仍需新版 iOS 客户端，不能把本次服务器部署记作 TestFlight 上传或手机安装。证据保存在本机忽略目录 `.integration-runtime/ClosedCleanupReleaseNov14/`。

<a id="20261114手动仓保护与maker追单"></a>

## 手动仓保护与 Maker 追单（后端已部署，客户端待发布）

本轮代码已在隔离数据库和交易所替身中完成后端保护、Maker fallback 与委托卡回归，并通过完整后端及两个 iOS generic simulator build-for-testing。定向后端共 **97 项通过**，当批完整 `trading positions mobile` 共 **772 项通过、0 失败**。后端现随 `f542783` 完整发布到 **47.80.22.243（首尔服务器）**，发布与新一轮 776／101 项验证见上方记录；客户端仍需独立打包与安装。

<a id="止损自动平仓恢复部署20261114"></a>

## 止损自动平仓恢复部署（2026-11-14）

源码提交 **`6e3f452780977c3bdc28f28e59f304a5250be422`** 已推送 `codex/integrated-ios`，完整后端归档 **`integrated-20261114-full-6e3f452`** 已发布到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/releases/integrated-20261114-full-6e3f452`，`current` 已切换。发布前数据库 gzip 备份 **407082977 bytes**，位于 `/opt/trade-tools-integrated/backups/integrated-20261114-full-6e3f452/`。

发布前已核对活动持仓、待成交委托及 PENDING／RUNNING／UNKNOWN 命令均为 0，运行配置与前版一致且无待迁移项。切换后 api、market、worker、scheduler、MySQL、Redis 六个容器均 healthy，运行 Python／requirements 文件哈希与归档一致，公网 `/integrated/v1/health` 返回 database、migrations、scheduler 全部 true。未执行真实开仓、撤单、止损、平仓或资金操作。

该版本同时包含实际的 bug 6 修复 **`2cdd280`**：策略止盈预挂失败保持运行，由 10 秒策略引擎重试并写入策略日志。用户提供的 **`7cad9a5`** 实际是系统主动平仓变更，已被 **`6e3f452`** 回滚，与 bug 6 无关；不能用它单独判断策略修复是否上线。

<a id="手动仓保护可靠性加固20261113"></a>

## 手动仓保护链路可靠性加固（2026-11-13，已部署）

按用户"提交并部署"授权，完整整合工作区先后以 **`3f46db4`**（服务端开仓请求收敛、纳管方向隔离、有界保护核对、Echobell 缺口告警）与 **`dd072dd`**（接管前核对持仓仍存在，杜绝幻影仓）发布到 **47.80.22.243（首尔服务器）**，`current` 指向 `/opt/trade-tools-integrated/releases/integrated-20261113-full-dd072dd`，api／market／worker／scheduler 统一镜像 `tradetools-integrated:integrated-20261113-full-dd072dd`，MySQL／Redis 镜像与数据卷不变。发布包含其他会话已提交未上线的 `ae6c8b4`／`3001ad2`；交易计划静态页 v11 已由前序会话切换，三文件 md5 与本次 HEAD 完全一致，未重复发布。

- 第一版归档 SHA-256 `21d5b276d75eab35a8817401a9018322b7fac9016c636fe11ed8373fe97094e9`，**357 个**后端／部署文件逐项匹配；发布前数据库 gzip 备份 **423189316 bytes**，SHA-256 `d02a8834fa6e560b0650db43a2b5914a6425743c27cf2b80579e9a090c58dc13`，位于 `backups/integrated-20261113-full-3f46db4/`。北京时间 22:26 切换，六容器 healthy、公网健康 ×3 全 true、运行文件哈希匹配、`migrate --check` 通过。
- 第二版归档 SHA-256 `205ede1356ebd57b955c4c7d963e3ca005c17e0de86976d6e1798acbd8c99a3a`，357 文件逐项匹配；数据库 gzip 备份 **423218145 bytes**，SHA-256 `60f09c32e79a4091af3a5e28cc94a6cdd5612134be1987a0f20ee08d22833634`，位于 `backups/integrated-20261113-full-dd072dd/`。北京时间 22:54 切换，六容器 healthy、公网健康 ×3 全 true、api 容器 344 个运行 Python／requirements 哈希匹配、`migrate --check` 通过（本次无新增 migration）。
- 线上只读验收：新任务"开仓请求服务端收敛"每 30 秒运行；卡住的请求 13／14 在首版部署后约 1 分钟内被自动核对并关联本地订单 23／24，无需用户打开页面。订单 23（历史成交、仓位已平）30 秒内自动收敛关闭；订单 24 因首版缺少持仓存在性核对成为幻影仓，第二版已根因杜绝新增；24 的幻影止损已不在交易所活动条件单中，真实持仓订单 22 的止损 `4000002119913908`（SELL LONG 5.115 @ 1929.26）只读核实仍在。幻影订单 24 的本地关闭需单独授权，见变更记录。
- 隔离回归（前一版已部署代码）：定向 **79 项**、完整 `trading positions mobile` **762 项**通过；未执行真实开仓、撤单、止损、平仓、划转或保护单操作（系统自身保护逻辑按既有规则运行）。本机证据在忽略目录 `.integration-runtime/ProtectionReliabilityNov13/`。后续边界修复另见上方“手动仓保护与 Maker 追单”，已随 `f542783` 完整发布。

<a id="交易经验页头精简20261113"></a>

## 交易经验页头精简（2026-11-13）

交易计划静态页切换到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/trade-plan-20261113-v11`（`plan` 软链原子切换，v10 保留可回退），未重启整合容器。经验页移除大标题区块（kicker／大标题／副标题／独立计数行），条数与「记录经验」按钮移入顶部标题行右侧，下方仅显示经验横条。线上浏览器验证：顶栏计数随创建／删除实时更新、弹窗与两步删除正常、无控制台错误；临时验证账号已删除。本机到该 IP 直连间歇超时，本轮经系统 HTTPS CONNECT 代理（127.0.0.1:7897）完成 SSH 与接口验证。

<a id="交易计划账号制发布20261113"></a>

## 交易计划账号制发布（2026-11-13）

本地提交 **`dee9cae`**（未推送 GitHub）完整同源发布到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/releases/integrated-20261113-accounts-dee9cae`，`current` 已切换；`plans.0001_initial` migration 已应用（新增 `trading_plan` 表）。交易计划静态页最终切换到 `/opt/trade-tools-integrated/web/trade-plan-20261113-v10`（v9 为中间版，v8/v7 保留可回退）。

网站改为账号制：独立登录／注册页（整合平台 `/v1/auth/login`、`/v1/auth/register`，登录与注册均按平台契约携带 `agreed` 字段），未登录只能看到登录页；登录后计划与经验按账号云端保存。新增 `plans` Django 应用提供用户隔离的计划 CRUD（`/integrated/v1/plan/...`），经验沿用 `experiences` 接口；图片校验抽到 `common/images.py` 共享。前端计划支持状态切换、两步确认删除，经验支持编辑与删除；首次登录时若账号为空且存在旧 localStorage 记录，会一次性迁移到账号。

线上浏览器端到端验收（临时账号，验收后已删除账号与 OSS 测试对象）：注册→自动登录→新建计划带图（浏览器直传 OSS 200）→状态切换与筛选→经验创建／编辑／两步删除→计划两步删除→退出登录→重新登录数据持久化，全部通过；窄屏（≤820px）布局与登录页交互通过、无控制台错误。桌面宽屏视口受浏览器连接器限制未能实截，桌面布局以 CSS 审查为准。本轮无交易、资金或保护单操作。

<a id="交易经验横条与oss真实上传启用20261113"></a>

## 交易经验横条布局与 OSS 真实上传启用（2026-11-13）

本地提交 **`34f7797`**（未推送 GitHub，用户未下推送指令）完整同源发布到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/releases/integrated-20261113-ossfix-34f7797`，`current` 已切换；api／market／worker／scheduler 使用同一新镜像，MySQL／Redis 未重建。交易计划静态页切换到 `/opt/trade-tools-integrated/web/trade-plan-20261113-v8`（`plan` 软链原子切换，保留 v7 可回退），线上三文件 md5 与本地一致。本轮无新增 migration，`migrate` 为空操作，未单独做数据库备份；没有执行交易、资金、撤保护或订单改写。

阿里云 OSS 在用户浏览器授权的新账号（AccountId `34067878`，本机 aliyun CLI 独立 profile `trade-plan`，与旧 `codex-cdn` 配置隔离）下完成配置并启用：

- Bucket `tradetools-plan-images`（oss-cn-hangzhou，public-read，已关闭 Bucket 级 BlockPublicAccess；对象 key 为随机 UUID 不可枚举）。
- RAM 子账号 `trade-plan-oss`，自定义策略 `TradePlanOssUpload` 仅允许 `oss:PutObject`／`oss:GetObject` 于 `tradetools-plan-images/trade-plan/*`；独立 ossutil 实测越权列其他 Bucket 返回 403、授权上传成功。
- Bucket CORS 允许来源 `https://47.80.22.243` 的 `PUT`／`GET`／`HEAD`，`content-type` 与 `x-oss-*` 请求头，暴露 ETag。
- 9 个 `OSS_*` 变量写入受限 `/opt/trade-tools-integrated/server.env`（0600），密钥未进入 Git、前端、文档或日志；本机临时凭证文件已删除。

同时修复 `server/experiences/oss.py` 的 OSS V1 签名 bug：StringToSign 在 CanonicalizedResource 前多一个空行导致所有直传 `SignatureDoesNotMatch`；新增签名格式回归测试，`experiences` 隔离测试 6 项通过。计划页新增轻量登录（`/integrated/v1/auth/login` + HttpOnly refresh cookie 续期），登录后图片直传 OSS，未登录继续 Data URL 本地回退；交易经验列表由横向滚动卡片改为整行横条。

端到端验证（API 容器内临时验证账号，验证后已删除账号与测试对象）：`upload-url` 200 → 浏览器式 PUT 200 → 公共读 GET 200 且字节一致。公网 `/integrated/v1/health` database／migrations／scheduler 全 true，六容器 healthy，线上页面横条与登录弹窗交互通过、无控制台错误。真实用户账号的页面登录上传由用户自行验收；OSS 长期容量、CDN 与私有读策略不在本轮范围。

<a id="交易经验与oss图片上传发布20261113"></a>

## 交易经验与 OSS 图片上传发布（2026-11-13）

提交 **`0ab6f9f`** 已推送到 GitHub `codex/integrated-ios`，完整后端发布到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/releases/integrated-20261113-full-0ab6f9f`，`current` 已切换到该目录；交易计划静态页切换到 `/opt/trade-tools-integrated/web/trade-plan-20261113-v7`，访问地址为 `https://47.80.22.243/plan/`。发布前数据库 gzip 备份为 **423404704 bytes**，位于 `/opt/trade-tools-integrated/backups/integrated-20261113-full-0ab6f9f/`；没有执行交易、资金、撤保护或订单改写。

新版本新增独立 `experiences` Django 应用和 `experiences.0001_initial` migration，经验接口与 OSS 上传签名接口随 API 发布；六个整合容器均 healthy，公网 `/integrated/v1/health` 返回 database、migrations、scheduler 全部 true，计划页 HTTP 200 且包含“交易经验”、经验弹窗和图片输入标记，线上 `app.js`／`styles.css` SHA-256 与本地提交一致。未认证调用 `/integrated/v1/experience/upload-url` 返回 401，符合鉴权边界。

阿里云 OSS 的代码链路已经部署，但服务器 `/opt/trade-tools-integrated/server.env` 当前没有 `OSS_*` 变量，因此真实上传保持关闭，网页使用本地 Data URL 回退。启用时只需在该受限环境文件填写 `OSS_ENDPOINT`、`OSS_BUCKET`、`OSS_REGION`、`OSS_ACCESS_KEY_ID`、`OSS_ACCESS_KEY_SECRET` 和可选 `OSS_PUBLIC_BASE_URL`，并设置 `OSS_KEY_PREFIX`、`OSS_SIGNED_URL_TTL`、`OSS_MAX_IMAGE_BYTES`；RAM 子账号只授予目标 Bucket 的对象写入／读取权限，Bucket CORS 允许计划页来源的 `PUT`／`GET`／`HEAD` 和 `Content-Type`。修改环境文件后按完整发布流程重启 API／worker／scheduler 并复验，不把凭证写入 Git、前端或日志。

<a id="交易计划网站筛选器分组部署20261113"></a>

## 交易计划网站筛选器分组部署（2026-11-13）

2026-11-13 08:05（北京时间）将交易计划网站更新到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/trade-plan-20261113-v6`。方向、状态、周期三个筛选类型分别放入独立选择器容器，搜索单独成框，筛选逻辑保持不变。线上页面、Nginx 和整合 API 健康检查通过，未重启整合容器。

<a id="交易计划网站顶部统计布局部署20261113"></a>

## 交易计划网站顶部统计布局部署（2026-11-13）

2026-11-13 07:51（北京时间）将交易计划网站更新到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/trade-plan-20261113-v5`。计划记录页移除重复的大标题和下方统计卡，将全部／未做／已做统计与“新建计划”放到顶部“计划记录”标题同一行；新建计划页同步移除大号标题，仅保留顶部页签标题和表单内容。线上页面、Nginx 和整合 API 健康检查通过，未重启整合容器。

<a id="交易计划网站苹方字体部署20261113"></a>

## 交易计划网站苹方字体部署（2026-11-13）

2026-11-13 07:27（北京时间）将交易计划网站更新到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/trade-plan-20261113-v4`。前端字体统一使用系统苹方字体栈，移除 Google Fonts、DM Mono 和 Manrope，页面不再依赖外部字体下载。`nginx -t`、公网页面检查和整合 API 健康检查通过，database、migrations、scheduler 均为 true，未重启整合容器。

<a id="交易计划网站页签版部署20261113"></a>

## 交易计划网站页签版部署（2026-11-13）

2026-11-13 07:23（北京时间）将交易计划网站更新到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/trade-plan-20261113-v3`，`/plan/` 已原子切换。页面改为左侧“计划记录／新建计划”两个页签，右侧显示当前内容；新建计划使用表单＋计划摘要布局，不再使用覆盖层。移除总览、风险检查、预览状态、流程说明和页脚等非操作文案，放大导航、表格、筛选、表单和按钮字号，保留白底黑色装饰。数据仍只保存在当前浏览器内存，没有后端逻辑。

本地 `node --check frontend/trade-plan-web/app.js`、`git diff --check` 通过；浏览器验证页签切换、保存回到记录页并插入新记录、移动端／桌面端可读性和控制台错误。线上 `/plan/` 返回 200，页面含计划摘要和新建计划且不含风险检查；`nginx -t` 通过，整合 API 健康检查为 `ok`，database、migrations、scheduler 均为 true，未重启六个整合容器。

<a id="交易计划网站列表版部署20261113"></a>

## 交易计划网站列表版部署（2026-11-13）

2026-11-13 07:02（北京时间）将交易计划网站前端更新到 **47.80.22.243（首尔服务器）** 的 `/opt/trade-tools-integrated/web/trade-plan-20261113-v2`，`/plan/` 已原子切换到该目录。新版以计划记录列表为核心，移除风险检查，增加方向（多／空）、状态（已做／未做）、周期（3 分钟／15 分钟／1 小时／4 小时／1 天）和文本搜索筛选；新建计划使用全屏编辑页，保存只更新当前浏览器内存中的演示列表，不调用后端、数据库或交易接口。颜色改为白底和黑色装饰，移动端保持可用。

本地 `node --check frontend/trade-plan-web/app.js`、`git diff --check` 通过；浏览器回归覆盖首屏、组合筛选、搜索、全屏新建、保存回写和控制台错误检查。线上页面刷新后显示新版列表，公开 `/plan/` 内容检查通过，`nginx -t` 通过；整合 API `/integrated/v1/health` 返回 `status=ok`，database、migrations、scheduler 均为 true，六个整合容器保持 healthy，未重启交易服务。

<a id="首尔服务器清理与交易计划网站评估20261113"></a>

## 首尔服务器清理与交易计划网站评估（2026-11-13）

在 **47.80.22.243（首尔服务器）** 只读盘点到宿主为 2 CPU、约 3.4 GiB 可用内存、40 GiB 根分区。清理前约 18 GiB 已用、21 GiB 可用；保留当前 `integrated-20261113-full-c6577ac` 和前两版完整回滚备份 `integrated-20261112-full-3a25bcd`、`integrated-20261112-full-5bedd7c4`，删除更早的完整发布备份／发布目录和已消费的 incoming 暂存；无副本同步后清理旧 MySQL binlog，仅保留当前 `binlog.000021`；Docker 构建缓存、无标签镜像和 systemd journal 一并清理。清理后约 13 GiB 已用、25 GiB 可用，journal 约 33 MiB，六个整合容器仍 healthy，公网 `/integrated/v1/health` 的 database、migrations、scheduler 均为 true。没有停止容器、重启服务、修改业务表或执行交易／资金／保护单操作。

短时资源采样显示当前瓶颈在行情历史维护而非磁盘容量：MySQL `market_stream_marketcandle` 约 3.8 GiB，持续采样出现约 67 MB/s 读取和 39–42% I/O wait；`market` 容器会出现接近 2 个 CPU 的峰值。现有 `prune_history()` 按 `interval + open_time` 过滤却按自增 `id` 排序，缺少适合清理的组合索引，生产查询曾持续执行十几秒。后续应在源码中增加版本化 migration／合适的批量删除路径，先用隔离 MySQL 回归和执行计划验证，再部署；MySQL 当前 128 MiB buffer pool 也是候选调优项，但本轮没有直接改配置或重启。

交易计划网站已按上述低资源边界部署为静态前端预览：版本目录为 `/opt/trade-tools-integrated/web/trade-plan-20261113-v1`，Nginx 路由为 `/plan/`，访问地址为 `https://47.80.22.243/plan/`。页面包含总览、风险摘要、进行中计划、计划流程、筛选记录和新建计划弹窗；保存动作只写当前浏览器内存，刷新后恢复演示数据，没有后端请求、数据库写入或交易命令。部署前备份了 Nginx 片段，`nginx -t`、reload、页面 200、页面标记和整合 API 健康检查均通过；六个整合容器未重启。若使用独立域名，需要另配 DNS、证书和 server block。后续先处理行情表清理查询，再按确认后的界面增加计划模型／migration 和用户隔离索引。

<a id="完整同源发布20261113-unknown开仓收敛"></a>

## 完整同源发布（2026-11-13，UNKNOWN 开仓命令收敛）

提交 **`c6577ac20f91ff0ebbb7d4f72607b0332c33b9e8`** 已推送至 GitHub `codex/integrated-ios`，并部署到 **47.80.22.243（首尔服务器）**。发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261113-full-c6577ac`，API／market／worker／scheduler 使用统一镜像 `tradetools-integrated:integrated-20261113-full-c6577ac`；运行源码清单 320 个文件逐项匹配，MySQL／Redis 镜像和运行配置保持不变。

发布前数据库 gzip 备份 **403544009 bytes**，SHA-256 为 `40d1457e2f318c766d1471f50ab97f7a5d8848f2194ec0cd9dee327224fa1bdf`，位于 `/opt/trade-tools-integrated/backups/integrated-20261113-full-c6577ac/`。已应用唯一新增 migration `trading.0017_alter_tradeopenrequest_status`；没有恢复数据库、反迁移或重放交易命令。

切换后六个容器均 healthy，公网 `/integrated/v1/health` 返回 database、migrations、scheduler 全部 true，`current` 已指向新 release。切换前 `UNKNOWN=1`、PENDING／RUNNING 为 0；Worker 只读查询 Binance 原订单号后，旧命令进入 `SUCCEEDED`，`TradeOpenRequest` 进入 `completed`，全局 `UNKNOWN=0`。对应订单为 `ETHUSDT`，成交数量 `0.706`、成交均价 `2051.56000`；本次没有发送真实开仓、撤单、止损、平仓或资金请求。备份目录保留回滚脚本，回滚只恢复应用镜像，不恢复数据库或反迁移。

<a id="完整同源发布20261112-手动仓历史结算"></a>

## 完整同源发布（2026-11-12，手动仓历史结算与交易链路收敛）

提交 **`3a25bcd`** 已推送至 GitHub `codex/integrated-ios`，并部署到 **47.80.22.243（首尔服务器）**。发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261112-full-3a25bcd`，API／market／worker／scheduler 统一使用镜像 `tradetools-integrated:integrated-20261112-full-3a25bcd`。源码归档 SHA-256 为 `bdb52d4c36bd9a1c99dc0e71d08aabbb0842cbd1600bdcbf80ad27bcfc2ead84`。

发布前数据库 gzip 备份为 **421644376 bytes**，SHA-256 为 `ef4ca92e60f25d1aad8e4263b52edb2a15d9fdf65d71cf11fd02b8f3e0937345`，位于 `/opt/trade-tools-integrated/backups/integrated-20261112-full-3a25bcd/`；前版为 `integrated-20261112-full-5bedd7c4`。迁移检查及正式迁移均显示无待应用项，MySQL／Redis 数据卷保持原样。

切换后 `current` 已指向新 release，六个容器均 healthy，公网 `/integrated/v1/health` 返回 database、migrations、scheduler 全部 true；根分区约 **22 GB 可用／43% 使用率**。线上只做健康、迁移、容器和磁盘只读验收，没有执行真实开仓、撤单、止损、平仓、划转或保护单操作。iOS 源码已随提交推送；后端部署不等同于 TestFlight 上传或实机安装。

<a id="完整同源发布20261112-失败弹窗与-maker修复"></a>

## 完整同源发布（2026-11-12，失败弹窗与 Maker 开仓收敛）

完整工作区提交 **`5bedd7c4c54817cc34a1ca3aa44efcac49deb722`** 已推送至 GitHub `codex/integrated-ios`，并发布到 **47.80.22.243（首尔服务器）**。发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261112-full-5bedd7c4`，API／market／worker／scheduler 使用镜像 `tradetools-integrated:integrated-20261112-full-5bedd7c4`；源码归档 SHA-256 为 `e91729d8c867d6688fe7c2f23ba6ca57b89653c092cb49738bc824876c4dfa1e`，前一版本为 `integrated-20261112-full-736a095`。

发布前完成数据库 gzip 备份并保存至该版本 backup 目录；没有待应用 migration。切换后 `current` 已指向新 release，公网 `/integrated/v1/health` 返回 database、migrations、scheduler 全部 true，API／market／worker／scheduler／MySQL／Redis 六个容器均 healthy。切换后根分区约 **23 GB 可用／41% 使用率**，上传归档已删除；线上只做健康、迁移、容器和磁盘只读验收，没有执行真实开仓、撤单、止损、平仓、资金或保护单操作。iOS 提交不等同于 TestFlight 上传或实机安装。

<a id="完整同源发布20261112-图表前台止盈修复"></a>

## 完整同源发布（2026-11-12，图表标记、前台连接与止盈标签修复）

提交 **`736a095d66db2c543604de400f5b3c0d74dc75e8`** 已推送至 GitHub `codex/integrated-ios`，并按用户授权将包含配套后端的完整同源版本发布到 **47.80.22.243（首尔服务器）**。发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261112-full-736a095`，API／market／worker／scheduler 统一使用镜像 `tradetools-integrated:integrated-20261112-full-736a095`；归档包含 **333 个**后端／部署文件，归档 SHA-256 为 `cacdfb91c24631cd6fb0bc182ef9589d7de7da9edc978cc7a30795a33d9b70c8`。

北京时间 **2026-11-12 10:39** 验收：`current` 已指向该 release，六个容器均 healthy，公网 `/integrated/v1/health` 返回 `{"status":"ok","checks":{"database":true,"migrations":true,"scheduler":true}}`；`migrate --check` 无待应用迁移。发布前数据库 gzip 备份 **421113882 bytes**，SHA-256 为 `c3499029989b5c64d71c4ab975b846724586fe0d59315d871dab6f60ca0ed478`，位于 `/opt/trade-tools-integrated/backups/integrated-20261112-full-736a095/`。Compose 切换时重建了 MySQL／Redis 容器，但沿用原有持久化数据卷；没有改写业务数据或执行交易写入。

清理了发布过程中产生的临时构建镜像和 Docker build cache；当前根分区约 **24 GB 可用／38%**，构建缓存为 0。线上只做健康、迁移、容器、镜像和磁盘只读验收，没有真实开仓、撤单、止损、平仓、划转或保护单操作。后端发布不代表 iOS 已上传 TestFlight 或安装到实机。

<a id="首尔服务器磁盘清理20261112"></a>

## 首尔服务器磁盘清理（2026-11-12）

在 **47.80.22.243（首尔服务器）** 检查到宿主物理盘约 **50 GB**，根分区约 **40 GB**；清理前已用 **37 GB／99%**，仅剩约 **717 MB**。主要原因是 MySQL 二进制日志累计约 **16 GB**，应用数据库实际表约 **3.8 GB**，整合发布历史备份约 **7.1 GB**。检查 `SHOW REPLICA STATUS` 为空，当前没有副本同步；完整逻辑备份是现行恢复方式。

按用户“清理一下”授权，在线清理 MySQL 当前 binlog 之前的历史文件，并将 `binlog_expire_logs_seconds` 从 30 天调整为 **259200 秒（3 天）**；保留当前 binlog，未停止或重建 MySQL／Redis，也未修改业务表。删除早期发布的大型数据库备份和旧 release，保留当前 `integrated-20261112-full-7ed091f` 及最近三个完整回滚版本（`b85356f`、`06619e7`、`14e1182`）；删除与这些旧备份对应的非运行整合镜像、无主 Docker 卷和构建缓存，并将 systemd journal 控制在约 128 MB。

清理后根分区约 **14 GB 已用／24 GB 可用／36%**，Docker 仅保留 6 个镜像、2 个活动数据卷，构建缓存为 0；MySQL 数据卷约 **5 GB**，其中业务数据仍保留。当前 release 仍指向 `integrated-20261112-full-7ed091f`，六个容器均 healthy，公网 `/integrated/v1/health` 返回数据库、migration、scheduler 全部 true。没有执行真实开仓、撤单、止损、平仓、划转或保护单操作。

<a id="完整同源发布20261112-条件单终态查询"></a>

## 完整同源发布（2026-11-12，手动仓条件单终态查询修复）

提交 **`7ed091ff61dabf54fb0653d01c9af336913aadc3`** 已推送至 GitHub `codex/integrated-ios`，并按用户授权将完整同源后端发布到 **47.80.22.243（首尔服务器）**。当前发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261112-full-7ed091f`，API／market／worker／scheduler 统一使用镜像 `tradetools-integrated:integrated-20261112-full-7ed091f`。

本次修复 Binance 条件单已经触发、取消或过期后精确查询返回 `order does not exist` 的正常终态：适配层按空结果处理，已结束的旧止损进入恢复补挂；提交结果仍未知的请求继续等待幂等核对，不重复提交，也不再把原始错误展示在持仓卡片。数据库 gzip 备份 **401138839 bytes**，无待应用 migration；MySQL／Redis、数据卷、环境文件和 Nginx 配置保持不变。六个容器均 healthy，公网健康检查返回 `{"status":"ok","checks":{"database":true,"migrations":true,"scheduler":true}}`；活动仓位、待成交委托及 PENDING／RUNNING 命令均为 0，原有 **UNKNOWN 1** 保持原样。

本地相关后端回归 **341 项／0 失败**，线上只做健康、数据库、迁移、scheduler 和状态只读核验，没有执行真实开仓、撤单、止损、平仓、划转或保护单操作。按用户授权清理了两份旧数据库备份，并清理可重建的 Docker 构建缓存以完成发布空间回收；当前发布备份仍保留，可按其回滚脚本恢复旧应用镜像和 `current`，不恢复数据库、不反迁移、不重放交易命令。这里的切换仍是同一台 **47.80.22.243（首尔服务器）** 内的 release／镜像切换，不是从 USDT 项目服务器迁移。

<a id="完整同源发布20261112b85356f"></a>

## 完整同源发布（2026-11-12，手动仓位与 Maker 投影修复）

按用户“提交所有更改并部署”授权，将提交 **`b85356f5b387e4a7ea412163ec1b7262b4dadbbd`** 推送至 GitHub `codex/integrated-ios`，并把完整同源后端发布到 **47.80.22.243（首尔服务器）**。发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261112-full-b85356f`，API／market／worker／scheduler 统一使用镜像 `tradetools-integrated:integrated-20261112-full-b85356f`；319 个运行 Python／requirements 文件与提交清单完全匹配。

北京时间 **2026-11-12 06:15:40** 切换完成。数据库 gzip 备份 **400880380 bytes**，无待应用 migration；MySQL／Redis 容器、卷、环境文件和 Nginx 配置保持不变。切换前后活动持仓、待成交限价、PENDING／RUNNING 命令均为 0，原有 **UNKNOWN 1** 保持原样，没有重放或强改未知命令。六个容器均 healthy，公网健康、数据库／migration／scheduler 验收及 13 个行情周期／192 个历史窗口核对通过；隔离 MySQL／Redis 回归 **53 项通过**，没有真实开仓、撤单、止损、平仓、划转或保护单操作。

这里的“切换”是同一台 **47.80.22.243（首尔服务器）** 内由旧 release／镜像切到新 release／镜像，不是从 USDT 项目的服务器迁移。iOS 整合项目此前一直使用这台首尔服务器；原 USDT／USDC 来源目录和旧生产栈不属于本次运行目标。后续回滚使用该备份中的脚本恢复旧四个应用镜像和 `current`，保留数据库、基础设施及交易事实，不恢复数据库、不反迁移、不重放 UNKNOWN 命令。

<a id="完整同源发布20261112"></a>

## 完整同源发布（2026-11-12）

按用户“提交部署”授权，将完整整合工作区提交 **`06619e7d402ce184a042a112f719d4bb7dd3783c`** 推送至 GitHub `codex/integrated-ios`，并将同源后端发布到 **47.80.22.243（首尔服务器）**。发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261112-full-06619e7`，API／market／worker／scheduler 统一使用镜像 `tradetools-integrated:integrated-20261112-full-06619e7`；运行源码清单 **319 个 Python／requirements 文件**逐项匹配，归档包含 **333 个**后端／部署文件。

北京时间 **2026-11-12 05:35:07** 切换完成。数据库 gzip 备份 **401400449 bytes**，没有待应用 migration；MySQL／Redis 容器、卷、环境文件和 Nginx 配置保持不变。切换前后活动持仓、待成交限价、PENDING／RUNNING 命令均为 0，原有 **UNKNOWN 1** 保持原样，没有重放或强改未知命令。六个容器均 healthy，公网 `/integrated/v1/health` 返回 200，数据库／migration／scheduler 检查通过；13 个行情周期、192 历史窗口和保证金／浮盈监控只读核验通过。

部署前可用磁盘约 **1.61 GiB**，低于历史发布脚本的 3 GiB 预警值；本次确认构建镜像约 319 MB、备份完成后切换成功，未删除历史备份或 Docker 数据。后续发布前仍需优先补充磁盘或制定受控的历史归档清理方案。隔离 MySQL／Redis 回归 **53 项通过**，没有真实开仓、撤单、止损、平仓、划转或保护单操作。证据保存在本机忽略目录 `.integration-runtime/FullDeliveryNov12/` 与服务器备份 `/opt/trade-tools-integrated/backups/integrated-20261112-full-06619e7/`。

<a id="完整同源发布20261111"></a>

## 完整同源发布（2026-11-11）

按用户“把未提交的全部提交部署”授权，整合工作区全部 25 个待交付文件以 `4fc9e9b` 提交推送，包含独立目录整理、统一委托 API／iOS 卡片、限价图表冻结与挂单导航，以及发布核验定位的市价提交回调修复。隔离 MySQL 验证发现两处测试可移植性假设后，以 `14e1182` 补齐测试和验证文档；没有略过失败，也没有实现此前仅讨论的逐仓保证金规划。

北京时间 **01:54:57**，将完整同源后端 `14e1182dc45960cc19c0ff60621a4bc0f4cec439` 部署至 **47.80.22.243（首尔服务器）**。`current` 为 `/opt/trade-tools-integrated/releases/integrated-20261111-full-14e1182`，API／market／worker／scheduler 统一使用 `tradetools-integrated:integrated-20261111-full-14e1182`。归档 **333 个文件**逐项匹配 Git；四个应用容器各 **319 个 Python／requirements 文件**全部匹配 manifest，不采用选择性覆盖。归档 SHA-256 为 `242fd91379b9ad976a4748084b986a3f518e486003326110fdfc349eb81c60a5`。

完整后端隔离回归 **1166 项、0 失败、6 项 opt-in 跳过**；最终包在没有生产配置／数据卷、没有外网的一次性 MySQL／Redis 上 **52 项／29.668 秒／0 失败／0 跳过**。首轮测试假设修正与 iOS 的 34 项 host、Release／build-for-testing 编译边界见 [开发](development.md#完整交付验证20261111)。

一致性数据库备份 **396362800 bytes**，完整 gzip 解压及 SHA-256 校验通过。受限备份目录 `/opt/trade-tools-integrated/backups/integrated-20261111-full-14e1182/` 包含旧容器与来源、环境／nginx 副本、结果及 `rollback.sh`。仅执行 `migrate --check`，没有应用 schema／数据迁移、初始化账号或重置队列。先停止旧 worker／scheduler，再以 `--no-deps --no-build --pull never --wait` 切换同源四服务；MySQL／Redis 容器 ID、镜像及卷保持原样，环境文件 inode／大小／mtime／权限和 nginx 哈希不变，`nginx -t` 通过。

切换前后数据库计数相同：活动持仓 0、待成交限价 0、PENDING／RUNNING 0、**UNKNOWN 1**。原未知命令保持待核对，没有手工重放或强改状态；没有执行真实开平仓、划转、撤保护单或发送测试通知。这些本地订单计数不代替交易所完整对账。

**01:55** 只读验收：六服务 healthy；公网 HTTPS 健康 200，统一委托匿名 401，两个现有有效绑定分别以不持久化的短期 access JWT 读取 `GET /v1/trade/order/list` 均返回 HTTP／业务 200，未解密 API Key 或请求交易所。QA 鉴权、BTC1h 1500 根与尾部 2 根、六类统计后台收敛、2h 周期、WSS ready／订阅 ACK／ping-pong／K 线／ticker 通过。三连接同时收行情，Redis 实际仅一条 Pub/Sub 连接；gzip **69918 bytes**、解压 JSON **423012 bytes**，identity 兼容。13 周期与 192 窗口保持，注册及通知开关不变。

后续 Compose 必须使用该 release 的 `compose.integrated.yaml` 加 `compose.runtime.yaml`，设置 `INTEGRATED_RELEASE=integrated-20261111-full-14e1182`；后者固定当前 MySQL／Redis 镜像。回滚执行上述备份中的 `rollback.sh`，恢复旧四应用镜像和 `current`，保留数据库、基础设施与实际订单／通知事实，不恢复数据库、不反迁移、不重放未知命令。完整证据保存在忽略目录 `.integration-runtime/FullDeliveryNov11/`。iOS 由现有 Xcode Cloud 自动构建，后端部署不代表手机更新，见 [TestFlight](testflight.md#统一委托源码自动构建20261111)。

## 确认弹窗修复发布核验（2026-11-10）

用户授权全部提交部署，客户端修复 **`bc6f49b`** 已推送 GitHub `codex/integrated-ios`。2026-11-10 **17:28～17:30（北京时间）** SSH 只读核验 **47.80.22.243（首尔服务器）**：`current` 仍为 `integrated-20261109-maker-f1f8254`；其 329 个受追踪后端／部署文件与交付源码一致，api／market／worker／scheduler 运行容器的各 317 个 Python／requirements 文件也逐项匹配，全部零差异。六容器 healthy，公网 HTTPS 健康 200，database／migrations／scheduler 检查通过。

本轮及该运行版本之后的全部提交只改客户端、测试或文档，没有尚未上线的配套后端，所以保留相同运行版本，不为相同源码重建镜像、重启容器或切换 `current`。未执行迁移、初始化、真实交易、划转、撤保护单或修改既有持仓。客户端发布需等待本次 Xcode Cloud 构建与分发，不能把后端同源核验写成手机已经生效；见 [交付记录](changes.md#2026-11-10确认弹窗修复完整源码交付与发布核验)及 [TestFlight](testflight.md#确认弹窗修复自动构建2026-11-10)。本地只读证据位于忽略目录 `.integration-runtime/ModalDeliveryNov10/`。

## Maker 开仓链路发布（2026-11-09）

2026-11-09（北京时间）按用户“推送 GitHub 并部署到云能服务器”的授权，将 GitHub `qoqkeep-create/binance` 的 `codex/integrated-ios` 提交 **`f1f8254`** 部署至 **47.80.22.243（首尔服务器）**。发布目录为 `/opt/trade-tools-integrated/releases/integrated-20261109-maker-f1f8254`，`current` 已切换到该目录；API、market、worker、scheduler 四个应用容器均使用镜像 `tradetools-integrated:integrated-20261109-maker-f1f8254`。

首次远程发布在补齐 release 的 `server.env` 符号链接前停止，未切换应用容器。重试阶段 Compose 重新核对了 MySQL 容器，但继续使用既有命名卷 `tradetools-integrated_integrated-mysql`；Redis 及其 AOF 卷未重建。最终应用切换使用 `--no-deps`，没有再次操作 MySQL／Redis。发布前备份位于 `/opt/trade-tools-integrated/backups/integrated-20261109-maker-f1f8254/`，包含数据库 gzip、受限环境副本、前版路径和发布前计数。

切换前只读计数为活动持仓 1、PENDING／RUNNING／UNKNOWN 命令 0、待成交限价 0；没有真实开仓、撤单、资金划转或撤保护单。`migrate --check` 通过，`bootstrap_mobile` 报告已有用户且未改账号或密码。切换后六个容器均 healthy，公网 `https://47.80.22.243/integrated/v1/health` 返回 **200**，数据库／迁移／scheduler 检查均通过；应用数据库复核活动持仓仍为 1、未完成交易命令为 0。日志尾部未发现应用错误。

本次线上验收只覆盖服务切换、健康检查和只读数据保护；真实 Binance Maker 成交、拒单重试、持续状态弹窗及 iOS 新包仍需在受控账户和客户端构建中分别验收。回滚应恢复备份记录的前版 `integrated-20261106-full-7e29236` 与 `current`，不恢复数据库、不反迁移、不重放交易命令。

## 完整同源发布（2026-11-06）

2026-11-06 **17:43:52（北京时间）**，按用户“全部提交推送部署，不绕过其他更改”的要求，将完整源码 `7e29236` 部署至 **47.80.22.243（首尔服务器）**。`current` 为 `integrated-20261106-full-7e29236`，API／market／worker／scheduler 均使用同一完整镜像 `tradetools-integrated:integrated-20261106-full-7e29236`，不再组合不同限定源码；331 个归档文件与 Git 存档逐项相符，四个进程各 **317 个运行 Python／requirements** 哈希完全匹配。包含此前已推送但未上线的 API 共享行情分发、私有事件批量投递／余额事实分流、账户流连接守卫、调度预热去重、全部 13 种行情周期、注册权限／短 Key、浮盈与 >75% 保证金独立 Echobell 任务，以及已有首屏同步补线／缓存／gzip 改动。

发布前只读确认本地活动仓位、待成交限价和 RUNNING 命令均为 0，未把这些计数当成交易所完整对账。完整后端 SQLite／隔离 Redis 回归最终运行器计数 **1141 项、零失败、6 项 opt-in 跳过**；另在无生产环境、无生产数据卷、无外部网络的临时 MySQL／Redis 上 **55 项通过、0 跳过**，涵盖这些并发／迁移合约及新增通知。账户事件测试因 `TestCase` 包装事务与真实连接清理不兼容而在 MySQL 首轮失败，已改为 `TransactionTestCase` 并重跑通过，未绕过测试。验证详见 [开发](development.md#完整版本发布验证2026-11-06)。

一致性数据库备份 **371387962 bytes**，完整 gzip 解压与 SHA-256 校验通过；目录 `/opt/trade-tools-integrated/backups/integrated-20261106-full-7e29236/` 为 0700，含前版容器、来源、受限配置与回退脚本。仅应用 `positions.0029_positionprofitwatch_positionprofitalert` 和 `positions.0030_position_margin_alerts`，各新增两张通知状态／投递表；没有改写既有订单、策略、账号或迁移回填。随后 `migrate --check` 通过。停止旧 worker／scheduler 后启动同源四服务，避免旧新后台混跑；没有初始化账号、重置队列、手工交易、资金划转或撤保护单。

MySQL／Redis 容器 ID、镜像及数据卷原样，Redis 保持 AOF、256 MiB maxmemory／320 MiB 容器限额，MySQL 保持 1／2 GiB 内存／swap 限额；本轮无需再次重建 Redis。环境文件 inode／大小／mtime／权限不变。宿主 nginx snippet 与完整源码模板哈希相同，`nginx -t` 通过，继续 gzip；没有为相同配置再 reload。后续 Compose 使用本 release 的 `compose.integrated.yaml` **加 `compose.runtime.yaml`**，设置 `INTEGRATED_RELEASE=integrated-20261106-full-7e29236`；后者仅固定当前 MySQL／Redis 镜像，四个 Python 服务同源，原六层限定 override 留在旧 release 作历史证据。

六服务 healthy，公网 HTTPS／QA 鉴权、BTC1h 1500 根／尾部 2 根及六类统计、鉴权 WSS ready／订阅 ACK／ping-pong 和 K 线／ticker 通过。**3 个同时连接均收到订阅行情，Redis 实际仅 1 条 Pub/Sub 连接（公共主题使用模式订阅）**，确认共享分发实际运行；不是纯进程内采集网关。新增 BTC2h 两根读取通过。公网 gzip **69850 bytes**、解压 JSON **423035 bytes**，identity 响应与 Vary 正常。注册开关仍为 true，QA 无管理权；普通／live APNs、浮盈和保证金监控开启，仓位通知、外部交易通知和外部 HTTP 接收继续关闭。自动通知自然触发、手机点击和首帧性能仍待实机验收，本轮没有发送测试通知。

回滚执行备份中的 `rollback.sh`，恢复原四个 Python 镜像和 `current`，保留 MySQL／Redis、已新增通知表及实际投递记录；**不恢复数据库、不反迁移、不重放未知通知或交易命令**。本地证据在忽略的 `.integration-runtime/FullReleaseNov6/`。客户端换根修复在 `79f812b`，完整后端在 `7e29236`；全部源码已推送 `codex/integrated-ios`，后续验收文档另提交。客户端 Cloud／TestFlight 与手机状态见 [TestFlight](testflight.md#换根修复与完整源码交付2026-11-06)，后端部署不能使旧安装包获得换根修复。

唯一目标为 **47.80.22.243（首尔服务器）**。原 USDT 生产环境及本地来源目录不属于本轮操作范围。用户已授权整合版部署与旧 USDC Java 环境退役；普通验收禁止真实开平仓、划转或撤保护单。各日期段落描述当时状态，当前运行版本以上方最新实际发布为准。

## 首屏补齐、Redis 扩容与 nginx 压缩发布（2026-11-06）

2026-11-06 16:44:27（北京时间）已将 Qoder 提交 `bb5e53b483ecc4f6367f7ce6e56ab52d1ab2c330` 的限定行情改动部署至 **47.80.22.243（首尔服务器）**。`current`／API 为 `integrated-20261106-firstscreen-api-bb5e53b`，market 为 `integrated-20261106-firstscreen-market-bb5e53b`；分别以上一版保证金 API 与历史缓存 market 的实际来源为基线，`scope=limited-first-screen-redis-gzip`。每包只变更 4 个运行 Python 文件、2 个测试文件与 Compose／nginx 共 8 条路径；API 的 307、market 的 296 个运行 Python／requirements 哈希全部匹配 manifest。没有整包覆盖 HEAD，也没有纳入共享分发、新增周期或账号／保证金通知后端。

发布前完成 299 项 HEAD 定向回归、两个实际限定包各 277 项回归。重新核对运行基线、环境文件和配置差异，构建两镜像，执行 `migrate --check` 后生成数据库一致性备份（gzip **370360137 bytes**，完整解压验证）。切换前 RUNNING 命令计数为 0。没有应用 schema／数据迁移，没有真实交易、资金划转、保护单或策略操作。

先备份并同步 `/etc/nginx/snippets/tradetools-integrated.conf`，`nginx -t` 通过后 reload，再移除旧 API 的 Django gzip，避免交接出现未压缩响应。宿主 snippet 与发布模板哈希一致，最终为 `fefffe62213ab892f9411d46ebf68a354ea9b321ff073cb6b5105c62ed0c397f`。Redis 正常停机（exit 0、非 OOM），离线备份原 `/data` 卷为 `redis-data.tar`（**25405440 bytes**，读取及 SHA-256 校验通过），随后强制重建 Redis。原 `tradetools-integrated_integrated-redis` 卷、Redis 二进制镜像哈希、AOF／everysec／noeviction 保留；新容器实际 `maxmemory=268435456`（256 MiB）、cgroup memory **335544320**（320 MiB），AOF 加载完成、写状态正常且数据库有数据。停机发起至 Compose 健康确认约 **11.14 秒**，含健康检查等待，不能等同于全部时间都不可用。未删除卷、清缓存或恢复旧键。

随后配套替换 API／market，六服务 healthy；worker、scheduler、MySQL 容器 ID 和镜像哈希原样，环境文件 inode／大小／mtime／权限原样。备份、前后容器／Redis 状态、来源 manifest、部署日志与结果保存在 `/opt/trade-tools-integrated/backups/integrated-20261106-firstscreen-api-bb5e53b/`（0700）；本机证据在忽略的 `.integration-runtime/FirstScreenDeployNov6/`。

后续 Compose 必须带齐新 API release 下的 `compose.integrated.yaml`、`compose.signal-leverage.yaml`、`compose.entry-ema.yaml`、`compose.history-cache.yaml`、`compose.margin.yaml`、`compose.firstscreen.yaml`，并设置 `INTEGRATED_RELEASE=integrated-20261106-firstscreen-api-bb5e53b`。最后一份固定两目标镜像／构建目录及其他实际镜像，Redis 固定原镜像 ID，禁止无意拉新版本。旧长运行容器的 Compose 标签可能指向已清理的十月归档；操作以这里现行完整文件链为准。

回滚执行上述备份的 `rollback.sh`：恢复原 API／market、旧 nginx snippet 和 `current`，**保留 Redis 扩容与原 AOF 卷**，不还原数据库、不反迁移、不重置队列。扩容后不自动缩回 80 MiB，以免新缓存已超过旧上限；若需独立重建 Redis，应使用备份中的 `compose.rollback.yaml` 与原完整配置链，不删除卷。

16:45:12（北京时间）公网验收通过：HTTPS 200、既有 QA 鉴权、BTCUSDT 1h 的 1500 根与尾部 2 根、六类统计、鉴权 WSS ready／订阅 ACK／ping-pong 及真实 K 线／ticker。原始 wire 检查 gzip **69910 bytes**、解压 JSON **423036 bytes**，identity 响应 **423036 bytes**，`Vary: Accept-Encoding` 正常；六服务和 192 窗上限再次核验。手机首帧收益及发布前后 `ChartLoadReport` 边界见 [行情](market-data.md#首屏同步补齐与传输调整2026-11-06)，不能由接口冒烟推导手机提速。

本轮按授权推送 GitHub `codex/integrated-ios`，包括此前仅本地提交的 `261cf59` 客户端及 Qoder 的 `bb5e53b`；交给现有前端自动构建流程。推送不代表 Cloud／TestFlight 已成功或手机已安装；没有手动上传。`261cf59` 的注册权限、短 Key 字段和保证金 Echobell 后端／迁移仍未部署，详见 [已知事项](known-issues.md)。

## 保证金只读接口限定发布（2026-11-06）

2026-11-06 15:36:55（北京时间）已将 `ba4b9e0` 中的保证金读取范围部署至 **47.80.22.243（首尔服务器）**。`current`／API 为 `integrated-20261106-margin-api-ba4b9e0`，以上一版 `integrated-20261106-history-cache-api-a91850b` 的实际归档为基线；market 继续为 `integrated-20261106-history-cache-market-a91850b`，worker／scheduler／MySQL／Redis 保留原镜像，六服务 healthy。本节保留当时状态，当前 API 以上方最新实际发布为准。

此前运行包缺少 `GET /v1/position/margin`，本次只叠加该接口、路由、只读账户适配器、带单读取允许路径及两个 GET 的权重声明，附对应测试；共 6 个允许路径，321 个来源文件中 315 个原样。适配器只 GET `accountConfig`／`fapi/v2/account`，使用 BACKGROUND 预算且各权重 5，不执行交易对账或订单／资金／保护操作。缓存 1 秒，事件／详情／手动请求 `fresh=1` 可绕缓存；无需 schema／数据迁移。限定包 63 项隔离回归通过，见 [开发](development.md#持仓紧凑切页与保证金双卡片2026-11-06)。没有整包替换为 HEAD，未带入共享行情分发或其他交易修改。

归档 SHA-256 为 `aed3f83215e391cae32fc4e8957a4c26e39cd79849d4fcf681c0a23c9cf9c959`，两端相同；307 个运行 Python／requirements 哈希与 manifest 一致。备份位于 `/opt/trade-tools-integrated/backups/integrated-20261106-margin-api-ba4b9e0/`（0700），含前版、容器、来源、配置回退命令与结果；数据库 gzip **369640322 bytes**，进程返回和完整解压校验通过。仅 `migrate --check`，没有应用迁移／恢复数据库／重放队列。切换前 RUNNING 命令计数为 0；仅替换 API，其余五服务容器 ID 与镜像哈希不变，环境文件的 inode／大小／mtime／权限未变。

沿用前三份 Compose 加 `compose.history-cache.yaml`，再叠加 `compose.margin.yaml` 固定新 API 及其他实际镜像，API 配置除镜像／构建路径外与原版一致；后续 Compose 操作不能遗漏任一 override。`INTEGRATED_RELEASE=integrated-20261106-margin-api-ba4b9e0`。回滚执行上述备份的 `rollback.sh`，只恢复原 API 镜像和 `current`，保留数据库、其他服务及环境；保证金接口会随回滚消失，需评估客户端兼容，不反迁移。

15:37:15（北京时间）复核六服务健康，公网 HTTPS 健康 200、匿名保证金读取 401；新 API 进程内以 SQL／网络均禁止的替身验证普通／带单读取、绑定变更 409、匿名拒绝、适配器只有 GET 及完整后台权重。没有真实绑定查询或交易所调用，不能把替身验收写成真实账户保证金／手机时效通过。证据在本机忽略目录 `.integration-runtime/PositionMarginTabsNov6/` 的 manifest、`deploy-remote.log`、`deployment-result.json` 与 `verify-release.log`；远端备份保留部署结果。客户端空仓／双卡片及切页改动需要新包，TestFlight 分发和 iPhone 安装仍待验。

## 历史缓存与统计限定发布（2026-11-06）

发布前 SSH 只读核验 **47.80.22.243（首尔服务器）**：`current`／API 为 `integrated-20261103-retire-entry-ema-2d2d93f13dbf`，market 为 `integrated-20261102-git-171be8d74c50`；worker 为 `integrated-20261103-worker-retire-entry-ema-f7a289ab3c7d`，scheduler 为 `integrated-20261103-position-live-activity-3a1a95e914ba`。六个服务健康，API／market 分别核对 304／295 个 Python／requirements 哈希。源码已推送的共享分发及近期周期扩展未在该运行基线生效；不能据 GitHub HEAD 推断实际发布或提速归因。

用户授权完成后推送部署。本次只叠加统计最小上下文、历史 revision 回收／回填保护及关联 maintenance 让位，按 API／market 各自实际基线构建两个独立镜像；各包 92 项隔离回归通过，详见 [开发](development.md#历史缓存生命周期与统计隔离2026-11-06)。不得整包覆盖为 HEAD，或漏带既有 Compose override 而回退其他业务。发布时已重新核对容器／源码基线并备份数据库，保留环境、迁移及原镜像，只替换 API／market；worker、scheduler、MySQL、Redis 容器不变。实际发布结果如下。

### 实际发布与验收

2026-11-06 02:14:01（北京时间）已将源码 `a91850bce48235e313478ebd5f523e2b5b2930aa` 的限定改动部署至 **47.80.22.243（首尔服务器）**：API 为 `integrated-20261106-history-cache-api-a91850b`，market 为 `integrated-20261106-history-cache-market-a91850b`，`current` 指向新 API release。两镜像各保留原有基线，manifest 的 `scope=limited-history-cache-statistics` 明确不是完整 HEAD 发布。原 Compose override 全部保留，再叠加 `compose.history-cache.yaml` 固定两目标镜像及其余服务实际镜像；切换前比较解析后的目标配置，除镜像／构建目录外一致，环境文件未变。

切换前数据库一致性备份与 gzip 校验通过；只执行 `migrate --check`，没有应用迁移、重置队列或交易／资金／保护单操作。切换后六服务健康，新 API／market 全部 Python／requirements 哈希与限定 manifest 一致；worker、scheduler、MySQL、Redis 的容器 ID 与镜像哈希保持原样。备份、前后容器、来源 manifest、部署日志及 `rollback.sh` 均在 `/opt/trade-tools-integrated/backups/integrated-20261106-history-cache-api-a91850b/`；回滚仅恢复 API／market 原镜像及 `current`，不恢复数据库、不反迁移。后续 Compose 操作须使用新 API release 的原三份配置加 `compose.history-cache.yaml`，避免误用旧镜像。

2026-11-06 02:15:17（北京时间）公网验收通过：HTTPS 健康 200、既有 QA 鉴权、BTCUSDT 1h 完整 1500 根／尾部 2 根历史、gzip、六类统计响应、WSS ready／订阅 ack／ping-pong 及 BTCUSDT 实时 K 线／ticker。统计最终 pending=false，响应中有 501 根含统计；这是接口与后台可用性验收，不能视为手机延迟 A/B。只读缓存检查记录 64 个索引窗口、0 个旧 revision 窗口；其范围为该次采样，不作长期命中率承诺。完整证据在本机忽略目录 `.integration-runtime/HistoryCacheNov6/`。本轮无需新客户端，未上传 TestFlight；共享分发／编码复用仍未纳入这两个线上镜像，真实手机收益与此前提速归因仍待测。

## 周期切换只读测量（2026-11-05）

22:03:39（北京时间）最后通过已有 SSH 认证，在 **47.80.22.243（首尔服务器）** 的 API 容器只读取得最近 50 份公共图表诊断。报告均为 Build 44，接收区间 20:00:06–22:02:03；此时 release 仍为 `integrated-20261103-retire-entry-ema-2d2d93f13dbf`，限定来源 `limited-entry-ema-retirement`／`15b4784c70433233c34cb5c6c738cb1a9b92848b`，基线为 `integrated-20261103-position-live-activity-3a1a95e914ba`。没有据 GitHub 最新源码推定线上版本。

数据库会话显式 `SET SESSION TRANSACTION READ ONLY`，除诊断外只查询四组公共历史各 1500 根并在同一会话紧接复读，测量 Python 转换与压缩；Redis 只用 GET／ZSET 查询缓存容量、窗口键和 revision。没有调用会排补线任务／写缓存的 `load_history` 或历史 HTTP 接口，没有清缓存、注入生产计时日志、修改服务／数据库／网络配置、重启或部署，也没有交易所请求、交易／资金／保护单操作。

受限原始诊断、脱敏汇总、SQL／Redis 测量与复现脚本保存在本机忽略目录 `.integration-runtime/ChartIntervalLatencyNov5/`，目录 0700、文件 0600。`reports-50.ndjson`／`reports-summary.json` 为报告证据，`history-cost-summary.json` 为已得成本样本；只读脚本为 `read_production_reports.py`／`read_production_history_cost.py`。查询仍可能占用数据库资源，未使用压力测试，也未反复清缓存制造冷启动。业务结论、缓存优先级的本地修复与待验证范围统一见 [行情](market-data.md#周期切换耗时与十字线百分比2026-11-05)，测试见 [开发](development.md#周期切换排查与百分比回归2026-11-05本地)。源码及文档保留本地，未提交／推送或上传新包；本次查询不构成修复后线上验收。

## 公网访问边界与安全核验（2026-11-05）

2026-11-05 13:54～14:00（北京时间）从本机对 **47.80.22.243（首尔服务器）** 做低频 TCP 探测、匿名 HTTP GET／一次 WSS 握手，并审阅本地部署、认证和资源使用代码。用户明确说明已在云后台关闭 22，目的为测试 Codex 是否仍可接入；22 的连接超时符合该设置，不能当作 SSH 服务故障。没有取得 SSH 会话，也没有核验宿主实时配置、线上镜像源码或全部云防火墙规则。

| 检查 | 本次实际结果 |
| --- | --- |
| 公网端口抽查 | 80／443 可连接；22、3306、33060、6379、8787、2375、2376、8443、3000、8000、9000 超时，8080 拒绝连接。仅代表本机到该 IPv4、该时点和所列端口的观测，不是全端口、IPv6 或其他来源的验证 |
| HTTPS 深度健康 | `/integrated/v1/health` 连续三次 200，约 403／430／456 ms，证书校验通过；14:00 复查仍 200，database／migrations／scheduler 全部 true。不能据此声称本轮查过六个容器或数据库内容 |
| 业务认证 | 匿名访问 `/integrated/api/auth/me`、`/integrated/api/commands`、账户 info、持仓 list、API 绑定 info、策略 list 均 401；`/integrated/ws/v1` 匿名握手 403。未携带用户会话或查询他人对象 |
| 消息与配置文件 | TradingView pending 在未配置消息凭证时返回 503，不开放读取；根路径和 `/integrated/` 下的 `.env`、`.git/HEAD` 抽查均 404 |
| 管理与注册入口 | `/integrated/admin/login/` 匿名 200，为 Django 登录页；`/integrated/v1/auth/admin-settings` 返回 `open_registration=true`、匿名 `is_admin=false`。看到登录页或注册开放不等于绕过权限 |

本轮未发现已证实的匿名任意数据库读写或远程命令执行入口；代码审阅确认以下待加固项，影响条件与线上验证必须分开：

| 优先级 | 代码与公网证据 | 风险和建议（均未实施） |
| --- | --- | --- |
| 优先 | `riskon/urls.py` 挂载标准 Django admin，公网登录页可达；`users/views.py` 的登录失败锁定只包围应用 LoginView，未包围 admin | 后台增加了独立的密码攻击面。建议不用时在入口封闭，用时限制 VPN／允许来源并配置独立登录防护；应用 `is_admin` 与 Django `is_staff` 是不同权限，不能据应用管理员身份推定可进入后台 |
| 优先 | `common/health.py` 每次匿名 GET 都执行 `SELECT 1`、实例化 `MigrationExecutor` 并查 Redis；本地 Nginx 模板未定义 `limit_req`／`limit_conn` | 请求可反复消耗 API、MySQL 与 Redis 资源，可能影响业务可用性。建议公网仅返回轻量或短时缓存状态，将完整深度检查限制在内部，并在代理层分路径限速／限并发。没有压测复现故障；线上全局 Nginx／WAF 保护尚未核实 |
| 需加固 | 注册已按既有业务要求开放；代码有每 IP 注册限制，默认 10 次／小时，创建账户前未验证邮箱。默认 REST 配置无通用请求限流；策略新增无用户总量上限、列表无分页；WSS 有消息／队列／超时边界但无每账户连接数上限 | 注册开放本身属于当前功能。新账户可使用其获授权的数据库写入和行情订阅；若被滥用，可能累积数据或占用共享资源。建议补邮箱所有权校验、每账户写入及连接配额、列表分页和入口防护；保留既有用户／模式／绑定隔离。不推定新账户能访问他人数据，也未创建测试账户或写入策略／命令 |

依据：[Django 官方安全说明](https://docs.djangoproject.com/en/5.2/topics/security/#additional-security-topics)明确标准认证不自带登录请求节流；[Nginx 请求限速模块](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)用于入口速率限制；[DRF 节流说明](https://www.django-rest-framework.org/api-guide/throttling/)指出应用节流不能单独承担暴力破解／DoS 防护。关闭 SSH 只缩小主机管理入口，正常开放的 HTTPS 仍能触发应用及其数据库访问；不能把端口关闭当作完整安全审计。

本轮没有登录尝试、注册、写入探测、压力测试、生产交易／资金／保护单动作或配置修改。本轮仅更新文档，未提交、推送或部署。依赖／宿主补丁、实际数据库权限、备份隔离及云控制台／CI 等管理入口不在本次在线验证范围；后续应通过受控云控制台或既有授权管理通道核验，无需为本次结论重新开放公网 SSH。

### 连通性复测（14:05～14:07）

2026-11-05 14:05～14:07（北京时间）按用户要求重新测试 **47.80.22.243（首尔服务器）**：22／80／443 均可建立 TCP 连接，22 建连约 135 ms。默认 SSH 身份被拒绝；随后使用本机已有项目专用密钥，在严格主机指纹校验与非交互模式下认证成功，远端只执行 `id -un`，返回 `root`、退出码 0。说明本机在此时可以通过既有授权密钥取得 root SSH 会话，不是匿名访问或认证绕过；未修改密钥、主机信任或服务器配置。

HTTPS `/integrated/v1/health` 连续三次返回 200，总耗时约 461／263／1338 ms，证书校验均通过，database／migrations／scheduler 全部 true。上方 22 阻断、未取得 SSH 的结论仅适用于 13:54～14:00；最新连通性以上述复测为准。本次未重查其他端口、全局防火墙、容器、数据库内容或安全加固状态，没有运行交易／资金／保护单动作、重启或部署；仅补记文档，未提交推送。

## 强平与费用只读对账（2026-11-05）

21:49（北京时间）最后按用户授权，在 **47.80.22.243（首尔服务器）** 现有 API 容器查询指定账户的两笔近期平仓。数据库会话显式设置 `SET SESSION TRANSACTION READ ONLY`；只读匹配订单后，核对现有绑定的 Key 指纹，凭证仅在进程内解密，不使用会迁移旧密文／写绑定健康状态的通用凭证读取器。交易所请求限制为 GET 白名单，使用现有预算机制读取 `account`、`income`、`userTrades`、`forceOrders` 和 `leverageBracket`；没有调用会补写结算的普通仓位历史接口。

订单身份、成交数量、已实现盈亏、独立清算费和当前余额核对通过，确认历史净盈亏漏计清算费；当前档位只用于近似复算维持保证金，不代替历史标记价快照。业务结论及待修复边界统一见 [资金文档](capital-and-transfers.md#强平清算费用与历史净盈亏2026-11-05线上只读核验)。受限产物位于本机忽略目录 `.integration-runtime/LiquidationReviewNov5/`（目录 0700，原始结果及对账 JSON 为 0600）；其中真实账户交易资料不进入项目文档或版本控制。未修改数据库业务数据、交易／资金／保护单状态或服务配置，没有重启、部署、迁移或测试造仓；文档保留本地，未提交推送。

22:06（北京时间）经 **47.80.22.243（首尔服务器）** 现有 API 容器补查一次未签名的公开 GET `exchangeInfo`，仅输出目标合约的公开参数。结合既有私密对账产物，复算清算费的名义价值基数、独立费率和剩余保证金上限，结果相符；未再次读取私有账单、写业务数据或执行交易。计算结果保存在同一受限目录的 `clearance-calculation.json`，查询时费率不能冒充事发时历史快照。

## 重启恢复与开机自启（2026-11-05）

2026-11-05 12:59（北京时间）最后核验 **47.80.22.243（首尔服务器）** 六个整合容器均 `running/healthy`，公网 HTTPS `/integrated/v1/health` 返回 200，数据库、迁移和 scheduler 心跳检查全部通过；Redis 持久化状态为 `loading=0`、AOF enabled、最后写入与 rewrite 状态均为 `ok`。本次恢复现有容器，没有发布新代码；`current` 仍为 `integrated-20261103-retire-entry-ema-2d2d93f13dbf`，API／worker／scheduler／market 的组合继续以下节限定发布为准。

主机于本日 12:40 启动，Docker／containerd／Nginx 和六个容器原本已经自动启动；故障并非缺少自启配置。Redis 读取 `appendonly.aof.2055.incr.aof` 时遇到格式错误并循环退出，另外四个 Python 服务随之不健康，MySQL 始终健康。只读诊断确认 BASE RDB 全部有效，INCR 的 53,309,440 字节中，前 53,307,426 字节为完整记录，剩余 2,014 字节全部为零；没有完整命令或事务需要从该尾部保留。本次可确认磁盘上可校验的完整前缀已保留；故障前尚未落盘的内存写入不在这项校验范围内。

恢复时先停止四个 Python 写入进程和故障 Redis，完整备份 Redis 卷并逐文件核对压缩归档内容哈希；备份位于 `/opt/trade-tools-integrated/backups/reboot-recovery-20261105-124725/`（目录 0700、文件受限）。归档 `redis-volume-before.tar.gz` 为 **30,081,131 bytes**，SHA-256 为 `18b079494c6ec42dd0c965638c767769494baf5894b42aa5f57388dcdbe4159c`，包含原 manifest、BASE、INCR 和 dump。备份内原容器元数据含受限配置，禁止上传仓库或输出其完整内容。

在单独副本中用原 Redis 7.4.12 镜像、以 manifest 为入口修复并复查，再以禁网络、无端口的隔离实例验证加载、PING 和持久化状态；生产卷只原子替换经确认的 INCR 完整前缀，保留原属主／权限，BASE、manifest、dump 保持原样，未对 MySQL 执行恢复或人工数据改写。修复后的原 manifest 再次检查通过，之后依次恢复 Redis、等待 MySQL／Redis 健康，再启动四个原 Python 容器。六个容器的 ID、镜像、环境和挂载与备份逐项一致，MySQL 仍为 1 GiB 内存限额；没有迁移、数据库恢复、命令／幂等状态重置、手动交易、划转、撤保护或通知测试。

已重新确认并持久化以下开机配置：

```bash
systemctl enable docker.service containerd.service nginx.service tradetools-integrated-cert-renew.timer
systemctl start docker.service nginx.service
docker update --restart unless-stopped \
  tradetools-integrated-api-1 tradetools-integrated-market-1 \
  tradetools-integrated-worker-1 tradetools-integrated-scheduler-1 \
  tradetools-integrated-mysql-1 tradetools-integrated-redis-1
```

四个宿主 units 均为 `enabled/active`，六个容器均为 `unless-stopped`，Nginx 配置检查通过。该策略会在 Docker／宿主恢复时启动未被人工停止的容器，并在进程异常退出时重启；人工 `docker stop` 的容器需要明确 `docker start` 才恢复。自启不能修复损坏的持久化文件，不设置无条件 AOF 截断脚本；本次未再次重启宿主作验证。

以后单纯重启业务应优先恢复现有容器，不运行会构建、迁移和切换 `current` 的 `release.sh`。必须使用 Compose 时仍保留现行三份配置及独立 worker／scheduler 镜像，不能用单个基础文件重新 `up`。AOF 排障遵循 [Redis 官方持久化说明](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)：先完整备份，在副本检查损坏位置及预计损失，再决定是否修复；工具即使不带 `--fix` 也可能以 `r+` 打开文件，因此使用可写诊断副本，检查原卷时使用文件属主。容器中确认修复需转发标准输入（`docker run --interactive`），不能把没有执行修复的退出当成成功。此次应用与验证证据保存在上述备份的 `applied-recovery.json`、`isolated-validation.json`、`restoration-verification.json` 及 AOF 检查日志。

## 开仓周期初筛退役限定发布（2026-11-03）

2026-11-03 23:31（北京时间）核验 **47.80.22.243（首尔服务器）** 的 `current` 为 `integrated-20261103-retire-entry-ema-2d2d93f13dbf`（API）；worker 独立为 `integrated-20261103-worker-retire-entry-ema-f7a289ab3c7d`。本次按用户要求移除 EMA 方向／周期初筛接口及新单门控，未替换完整 Git HEAD。下方发布记录均保留各次操作时点，当前组合以本节为准。

- API 从紧接下方的 LivePositions 实际运行版叠加 5 条允许路径，317 个源文件中 312 个原样；worker 从自身 `integrated-20261102-git-171be8d74c50` 叠加同一范围，307 个文件中 302 个原样。只改 3 个运行及 2 个测试文件，72 个非目标 views 声明逐字节不变；发布前只读核对 worker 镜像 295 个源码哈希。API 归档 SHA-256 为 `8570b8ae4ce991286546570cfeec4bff72ecaf122e698e8534e381cc44668202`，worker 为 `8d028ce19df756435bd7256daf40c4fea387f58bc47d90f661cd06cd2e0456c7`，两端一致。两个独立限定包各 264 项隔离回归通过，重叠不相加，见 [开发](development.md#开仓初筛退役止盈选择与策略确认2026-11-03)。
- 备份与结果在 `/opt/trade-tools-integrated/backups/integrated-20261103-retire-entry-ema-2d2d93f13dbf/`（0700），保存前版、两个来源清单、原容器、回退命令和结果。无 schema／数据迁移，仅执行 `migrate --check`，沿用上次 LivePositions 的 **334441616-byte** 数据库 gzip 并再次完整解压核验；保存引用，不恢复数据库或重放队列。环境文件的 inode、大小、mtime 与权限未变。
- build 和切换前两次只读核对 RUNNING 命令均为 0；只重建并替换 API／worker，scheduler／market／MySQL／Redis 的 ID 与镜像均未变。六服务 healthy，公网 HTTPS 深度健康 200。API 与 scheduler 的 live／APNs 继续 true，仓位事件／合作方外发／外部入站三个暂停开关继续 false。
- 新 API 与 worker 各自运行禁用 SQL／网络的实际视图替身检查：EMA 路由 404，原开仓别名保留，9 种旧字段形态都直接到原资金／Decimal 计算边界。没有读取初筛缓存或 K 线，没有执行真实交易、划转、撤保护或测试通知；旧已持久化请求的字符串归一化和指纹恢复保留。旧客户端仍主动请求初筛时会 404，新开仓需配套更新本轮 iOS；客户端 push 不代表 TestFlight 分发完成。

当前 Compose 使用本版 `compose.integrated.yaml`＋`compose.signal-leverage.yaml`＋`compose.entry-ema.yaml`，第三份 override 将 worker 固定为独立新镜像、scheduler 固定为前版 LivePositions、其他服务固定为实际原镜像，不能漏带而将 worker 改回旧初筛。`INTEGRATED_RELEASE` 使用 API release。回滚执行本次备份中 `rollback.sh`，它只恢复 API／worker 的原镜像与 `current`，保留环境、数据库和其他容器；不执行反迁移、订单重试或数据库恢复。回退后旧初筛会恢复，需同步评估客户端版本。源码交付和手机待验范围见 [本轮记录](changes.md#2026-11-03开仓初筛退役止盈显示与策略二次确认)。

## live 后台持仓卡片限定发布（2026-11-03）

2026-11-03 22:49（北京时间）核验 **47.80.22.243（首尔服务器）** 当前为 `integrated-20261103-position-live-activity-3a1a95e914ba`。仅增加 ActivityKit 注册／注销、登出结束标记、独立注册表及只读持仓后台推送任务。`LIVE_ACTIVITIES_ENABLED=true`、APNs 保持 true；`TRADE_NOTIFICATION_ENABLED`、`EXTERNAL_TRADE_SIGNAL_ENABLED`、`EXTERNAL_SIGNAL_INGEST_ENABLED` 三项继续 false。下方旧发布段落保留各次操作时点，当前版本以本节为准。

- 以 `app-notification-routing-5f05a076af1a` 的实际存档为基线，317 个源文件逐项核对，仅 9 个允许路径变化，其余 308 个保持原样。scheduler 只叠加 settings 引入、独立 live job 和开关注册分支，原有任务编排不变；没有带入完整 Git HEAD 中尚未部署的浮盈任务或交易修改。清单在 release 的 `source-release.json`，归档 SHA-256 为 `10a54e16af1a4238906b276a13e5b42318ec7840d26e4ec8e1e3d469c892225a`，两端一致。限定包 108 项隔离回归通过，详见 [开发](development.md#macd-操作色十字线缩放与-live-持仓卡片2026-11-03)。
- 迁移前新建 `/opt/trade-tools-integrated/backups/integrated-20261103-position-live-activity-3a1a95e914ba/`（0700），保存原环境（0600）、前版路径、来源、容器记录和 **334441616 bytes** 的数据库 gzip；进程返回、完整解压 CRC 和体积校验通过。迁移计划严格只有 `mobile.0003_liveactivityregistration`，只创建独立 live 注册表，执行后 `migrate --check` 通过；不初始化、反迁移或改写既有订单。
- 仅替换 API／scheduler，六服务 healthy，market／worker／MySQL／Redis 的容器 ID 和镜像均未变化。公网 HTTPS 深度健康 200；API 与 scheduler 分别确认新开关 true、三个暂停开关 false、APNs true、新表及迁移存在。匿名新路由 401，内存鉴权替身的无效请求 400；当前注册数为 0，投递／交易所读取替身下 dispatcher 返回 0，零发送、零交易所调用。未创建假 token、发送真实通知或执行交易／资金／保护单操作。

Compose 继续使用本版 `compose.integrated.yaml`＋`compose.signal-leverage.yaml` 和对应 `INTEGRATED_RELEASE`。兼容代码回退读取备份中的 `previous-release`，只切回 API／scheduler 及 `current`；新增表保留，不能以数据库恢复或反迁移回退代码。部署脚本的启动失败回退仅恢复旧镜像，保留新增表及 live 环境开关（旧代码忽略该项），不覆盖原三个暂停设置；计划回退前应评估并结束已展示的活动、停用 live 调度。回滚不会撤回已送达的系统卡片。

此前 `15b4784` 已推送，本轮新源码保留本地，尚未提交／推送或手动上传 TestFlight。新签名包的活动 token、`liveactivity` topic 苹果接受、锁屏／灵动岛及长时间后台更新仍待 iPhone 验收；服务器健康不代表手机已收到。客户端生命周期及系统预算边界见 [持仓浮窗](ios-floating-positions.md#activitykit-live-持仓卡片2026-11-03源码实现)与[通知](signals-and-notifications.md#activitykit-live-持仓卡片2026-11-03源码实现)。

## 外部接收暂停与 App 通知分流（2026-11-03）

2026-11-03 21:57（北京时间）核验 **47.80.22.243（首尔服务器）** 当前为 `integrated-20261103-app-notification-routing-5f05a076af1a`。`EXTERNAL_SIGNAL_INGEST_ENABLED=false` 已应用到 API／scheduler；开平仓总开关与合作方发送开关继续 false，APNs 保持 true。普通内部信号走 App；旧外部／Echo 普通信号队列领取时取消，仓位通知以后只移交所属用户 App 队列，暂停期间也不领取已移交记录。浮盈配置和任务编排未变，浮盈自动任务仍未上线。

- 基于上一版 `trade-notifications-off-b14c8dea2898`，限定 314 个源码文件，只有 6 个运行／模板路径与 3 个测试路径变化；scheduler、trend、Compose、全部 migration、交易与保护逻辑逐项哈希保持基线。归档 SHA-256 `66359127ec4d1d366e040a8051adb1fd52617659a29f57bde1140a4201f935c7` 两端一致；完整来源在 release 的 `source-release.json`，不是完整 Git HEAD。限定包 70 项隔离回归通过。
- 备份目录 `/opt/trade-tools-integrated/backups/integrated-20261103-app-notification-routing-5f05a076af1a/` 为 0700，保存原环境（0600）、前版路径、清单和容器记录。无 schema／数据迁移，仅 `migrate --check`；数据库沿用已核验的 `app-push-d277ad4ed87a` 321659196-byte 备份并保存引用。
- 仅 API／scheduler 替换，六服务 healthy，其他四个容器 ID／镜像不变，公网 HTTPS 深度健康 200。两个容器分别核对三个 false 开关与 APNs true；内存鉴权替身下，external 及自报 internal 入站均为 503；数据库领取对象替身确认四类旧外部记录取消且尝试为 0、暂停 App 交易投递不改状态。两个仓位 dispatcher 不读队列，直接 sender 拒绝发送。未发送真实通知、创建信号或执行交易／资金动作。

回滚仍使用前版两个 Compose 文件及前版 `INTEGRATED_RELEASE`，仅切回 API／scheduler 和 `current`。保留三个暂停开关，不整份覆盖环境、不反迁移或重放队列；旧代码不认识新入站开关，代码回退会失去本轮接收暂停保护，需同步评估。客户端源码交付、编译与实机边界见 [开发](development.md#信号红点与通知分流回归2026-11-03)；本次不手动上传 TestFlight，iOS 红点／配色待新包验收。

## 仓位事件通知关闭（2026-11-03）

2026-11-03 16:14（北京时间）核验 **47.80.22.243（首尔服务器）** 当前为 `integrated-20261103-trade-notifications-off-b14c8dea2898`。按用户要求，持久化设置 `TRADE_NOTIFICATION_ENABLED=false`、`EXTERNAL_TRADE_SIGNAL_ENABLED=false` 并应用到 API／scheduler，关闭开仓、平仓、止盈、止损、减仓的内部及合作方通知。原版内部通道无 token、合作方开关为 false，但内部队列仍尝试至 exhausted；新增总开关使暂停期间不领取、不发送、不重试，事件保存保留。普通信号 APNs 仍为 true；浮盈配置未动、自动任务仍未上线。

- 基于紧接下方的 `app-push-privacy-2c242c254dcb`，逐项核对 313 个文件，只改变 `riskon/settings.py`、两个通知适配器、通知回归和环境模板；没有改变交易、持仓保护、结算或任务编排。归档 SHA-256 `98e50d37a29c8d216adb52d77be12070ceb45a86d4774c5af031ff4939be3bad` 两端一致，完整清单在 release 的 `source-release.json`，不是完整 Git HEAD。
- 备份 `/opt/trade-tools-integrated/backups/integrated-20261103-trade-notifications-off-b14c8dea2898/` 为 0700，保存修改前 0600 环境文件、来源和容器记录；数据库沿用已验证的 `app-push-d277ad4ed87a` 备份并保存引用。本轮无 schema／数据迁移，只执行 `migrate --check`，不恢复数据库或重放事件。
- 仅重建 API／scheduler，六服务 healthy，其余四个容器 ID／镜像不变；HTTPS 健康 200。两个实际进程的开关均为 false；使用网络替身核对两个 dispatcher 及两个直接 sender 均不访问 HTTP，队列状态前后相同（4 条 exhausted、外部 0 条）。没有真实开平仓、划转、撤保护单或测试通知发送。本地 39 项隔离回归见 [开发](development.md#仓位通知暂停回归2026-11-03)。

沿用 `compose.integrated.yaml`＋`compose.signal-leverage.yaml` 及本版 `INTEGRATED_RELEASE`。旧版代码不认识总开关，回退代码会失去本次暂停保护，必须同步评估用户的暂停要求；不得直接恢复整份旧环境覆盖后续配置。恢复通知须明确修改对应开关并重新加载 API／scheduler，先核对积压队列及历史 exhausted 记录，不自动重置尝试。源码和记录保留本地，未追加提交／推送或上传 TestFlight。

## APNs 拒绝定位与请求日志修正（2026-11-03）

**47.80.22.243（首尔服务器）** 当前已更新为 `integrated-20261103-app-push-privacy-2c242c254dcb`。相对下方 App 通知限定版，仅修改 `riskon/settings.py` 的 HTTPX／HTTPCore 传输日志配置，防止 APNs 路径中的设备标识进入应用日志；既有交易源码与任务编排未改变。归档 SHA-256 为 `bf0d084fd568b8b9000aa0a78465aa8a079fa90eaa39ff7aa695faaca918365e`，两端校验一致，来源 313 个文件逐项核对。安全回归先复现路径泄露，修正后的限定包 **17 项通过（0.063 秒）**，线上验证两个 transport logger 均为 NullHandler 且不传播。

仅重建 API／scheduler，六服务 healthy、另外四个容器 ID／镜像不变，没有 migration 或交易／资金操作；本轮日志修正复用前一限定版已经验证的数据库备份，不以代码回滚还原数据库。备份目录 `/opt/trade-tools-integrated/backups/integrated-20261103-app-push-privacy-2c242c254dcb/` 保存前版路径、来源、容器记录及备份引用；Compose 文件及仅恢复 API／scheduler 的回滚方式与下方相同。完整源码未提交／推送，未上传 TestFlight。

手机已在 15:26 注册 production 设备，三条测试通知均被苹果拒绝；安全诊断为 HTTP 400／TopicDisallowed。后台确认现有 APNs key 只允许旧 App。用户明确允许后，15:42 在 Apple 后台保留旧 topic 并新增整合 topic，页面确认 key updated、2 Topics / Production，没有更换密钥或撤销旧权限。恢复原三条测试后苹果均返回 200／sent，15:44 用户确认手机 **3 条全部收到**；本次 App 通知实测通过。浮盈任务仍未启用，自然信号触发与长稳不据此验收，详见 [通知](signals-and-notifications.md#普通通知真机测试2026-11-03)。

## App 普通信号通知限定发布（2026-11-03）

2026-11-03 15:21～15:22（北京时间），**47.80.22.243（首尔服务器）** 已更新为 `integrated-20261103-app-push-d277ad4ed87a`。用户要求发送三条普通信号测试通知；实查旧运行版本没有设备注册路由、没有 HTTP/2 依赖且设备表为空，因此先补齐 App 通知链路。

- 以紧接下方的信号／杠杆运行包为基线，逐一核对 313 个来源文件；仅叠加已有提交 `9151efa` 的 `mobile/urls.py`、`auth.py`、`push.py` 和 `requirements.txt`，以及仅含 App 派发任务的 scheduler 局部变更、scheduler 私钥只读挂载 override。既有 scheduler 的所有函数和任务编排在移除新增 App 任务后 AST 完全一致；未带入浮盈任务、交易执行或新 migration。完整清单在 release 的 `source-release.json`，此包不是完整 Git HEAD。
- 归档 SHA-256 为 `4c60ca9424e14c4c5fd74afca3b177269432731350728cce5af08e958abdc970`，两端一致。备份目录 `/opt/trade-tools-integrated/backups/integrated-20261103-app-push-d277ad4ed87a/` 保存前版路径、来源、容器记录及 321659196 bytes 的数据库 gzip，完整性通过；目录 0700、文件 0600。仅执行 `migrate --check`，没有迁移或初始化。
- 仅替换 API／scheduler，六服务 healthy，其余四个容器 ID／镜像不变；HTTPS 健康 200，匿名设备注册 POST 401（路由存在且要求鉴权），scheduler 可读受限 p8。普通 App 信号每 10 秒派发，旧队列两条 Echo 信号记录已取消，尝试次数均为 0；浮盈外发仍未启用。发布前后本地库活动仓位、待成交限价、待提交开仓请求和未决命令计数均为 0。
- 限定包在本机通过 16 项隔离回归，见 [开发](development.md#app-通知限定包验证2026-11-03)。15:22 核对仍无设备，三条测试通知尚未发送；需要手机重新打开 App 完成鉴权注册，再通过独立测试通知事件投递。苹果接受和手机收到分别记录在 [通知](signals-and-notifications.md#普通通知真机测试2026-11-03)，不能互相替代。

本版沿用 `-f compose.integrated.yaml -f compose.signal-leverage.yaml` 和对应 `INTEGRATED_RELEASE`。回滚读取本版备份的 `previous-release`，在前版使用相同两个 Compose 文件及前版版本值，仅恢复 API／scheduler、恢复 `current` 并验证健康；不反迁移、不恢复数据库、不重放已尝试通知。此次发布不上传 TestFlight、不执行交易或资金操作。

## 信号入库与杠杆金额限定发布（2026-11-03）

2026-11-03 12:23（北京时间）核验 **47.80.22.243（首尔服务器）** 当前为 **`integrated-20261103-signal-leverage-0ead6851a38e`**。旧版扫描入口因 `MARKET_ANALYSIS_ALERT_TOKEN` 未配置而整轮跳过，信号库为空；旧杠杆路由只返回标准名义档位。本次更新独立信号入库及每次读取真实可用保证金后的前三档金额，未改变信号触发规则或交易执行。

- 以实际运行的 `integrated-20261102-leverage-api-3fb1859` 为基线，重新核对 **311** 个存档文件。限定叠加 `market_analysis/trend.py`、杠杆视图及回归、`mobile` 新模型／`push.py`／0002 迁移和通知配置读取；313 个发布文件逐文件记录 SHA-256，清单位于 `source-release.json`。未带入工作区的账户流、开仓、保护、结算或调度任务编排修改；该包不是完整 Git HEAD。
- 包 SHA-256 为 `a64875ea17edfe611317c4bee01a04ffa67e8a15eb7b9f6a9cd01dc7728de13e`，两端一致。备份目录 `/opt/trade-tools-integrated/backups/integrated-20261103-signal-leverage-0ead6851a38e/` 为 0700，数据库压缩备份为 0600、317263357 bytes，gzip 完整性通过；保存前版路径、来源、容器 ID 和发布结果。只应用 `mobile.0002_notificationevent_pushdevice_notificationdelivery_and_more`，仅新增设备、通知事件、投递三张表及约束；随后 `migrate --check` 通过，没有初始化、反迁移或交易所写操作。
- 仅重建 API 与 scheduler，六服务 healthy；market、worker、MySQL、Redis 的容器 ID 和镜像与发布前完全相同。旧 scheduler 的订单维护源码与任务编排保持原样，仅其内部信号计算模块改变。发布前后数据库活动订单、待成交限价、未决命令、待提交开仓请求计数均为 0；这只是本地库状态检查，不代替交易所全面审计。
- 实际绑定账户经 API 容器内真实 HTTP／JWT 路由读取 BTCUSDT 杠杆返回 200、**3 项**，金额是有效 Decimal 字符串且按可开金额降序；没有设置交易所杠杆。公网 HTTPS／证书验证与健康均 200。自然调度完成 **56** 条币种／周期序列，`evaluated=56, alerted=0, failed=0`，缓存也有 56 项扫描标记；内部信号 GET 200、当前 0 条。当轮没有规则触发，未插入测试消息或补造历史信号，下一次真实触发的生产入库／手机显示仍待自然验收。
- 本包仅包含信号保存及通知排队依赖，**没有启用通知 dispatcher、设备注册路由或浮盈外发任务**；投递尝试为 0，不能称为 APNs／Echobell／浮盈通知已完整上线。完整通知发布仍需配套路由、依赖、任务、密钥挂载及 `positions.0029`，见 [通知](signals-and-notifications.md)。客户端、测试与文档保留本地，未提交／推送或上传 TestFlight。

该 release 的 Compose 操作使用 `-f compose.integrated.yaml -f compose.signal-leverage.yaml`，指定本版 `INTEGRATED_RELEASE`；override 固定 market／worker 的原镜像，不沿用前版将 scheduler 固定旧镜像的 override。回滚时读备份的 `previous-release`，在前版使用其 `compose.api-leverage.yaml` 和对应 release 值，仅恢复 API／scheduler，然后恢复 `current` 并验证健康。新增三表可保留，不能以反迁移或恢复数据库撤销代码发布；代码回滚后信号扫描恢复旧限制。客户端本地验证见 [开发](development.md#图表账户反馈回归2026-11-03)。

## 通知配置准备（2026-11-02）

2026-11-02 23:15（北京时间）已在 **47.80.22.243（首尔服务器）** 保存本轮通知所需配置，没有部署源码、应用迁移或重启容器。`current` 仍为 `integrated-20261102-leverage-api-3fb1859`，六服务只读核对均 healthy；当前进程未加载新增参数，不能将此记录写成 APNs／Echo 已上线或手机通知通过。

- Echo 地址来自用户本轮提供，浮盈接收范围使用整合库当前唯一有效绑定用户。环境文件 `/opt/trade-tools-integrated/server.env` 保持 0600，只增加／更新通知配置项，不公开地址或密钥。
- APNs 材料从原 iOS 项目只读取得，核对现有 P-256 私钥、Key 标识及团队与整合 Xcode 工程一致；topic 指向整合应用。p8 保存在 `/opt/trade-tools-integrated/secrets/AuthKey.p8`，目录 0700、文件 0400、UID 10001，配套 Compose 仅给 scheduler 只读挂载；未改变原项目文件。
- 首次 Echo 配置前环境备份为 `/opt/trade-tools-integrated/backups/notification-config-20261102-231232/server.env`；加入 APNs 前再次备份到 `notification-config-apns-20261102-231520/server.env`。备份目录 0700／文件 0600。回退配置须按上述阶段选取备份，保留其他后续配置；恢复文件不改变正在运行进程的环境。
- 后续完整通知发布须包含新依赖、`positions.0029` 的仅新增模型迁移及 API／scheduler 配套路由、任务与挂载；`mobile.0002` 已在 2026-11-03 信号限定发布应用，不能再把其完成当作整套通知已上线。代码回滚保留新增表，不重放已尝试通知。真实后台送达另作验收，本轮没有发送测试通知或执行交易／资金／保护单操作。配置及本地验证见 [配置](configuration.md#ios-信号和浮盈通知)、[通知](signals-and-notifications.md) 与 [开发](development.md#图表持仓杠杆与通知回归2026-11-02)。

## 自动杠杆只读接口补发（2026-11-02）

2026-11-02 20:18（北京时间）核验 **47.80.22.243（首尔服务器）** 当前为 **`integrated-20261102-leverage-api-3fb1859`**。此次修复客户端已有杠杆面板请求 404：旧运行版本未包含 `GET /v1/trade/leverage-brackets`，不是档位计算失败。以下账户、市值及其他发布记录为历史基线。

本次是限定范围的 API 发布，不代表整个 GitHub HEAD 已部署。以旧线上 **`171be8d74c506dc950be2395bf6e55ee57a7acc2`** 为后端基线，逐文件核对 306 个后端／部署文件与运行存档一致；仅叠加 `3fb1859` 的杠杆视图、路由、兼容测试和 `get_leverage_bracket` 中的完整档位字段，再加入本轮 URL 鉴权／拒绝 POST 回归。适配器只增加 `brackets`，保留基线其余方法；没有带入共享工作区的账户流、scheduler 等其他修改。`source-release.json` 记录来源、基线、限定路径、方法范围及每文件 SHA-256，不把混合来源归档标成完整源码提交。

- 归档 SHA-256 为 `301ad15038a23cfc662446e0e2fd25116ace95305e41a44775db869330c7a6dd`，远端核验通过。备份位于 `/opt/trade-tools-integrated/backups/integrated-20261102-leverage-api-3fb1859/`，目录 700、数据库压缩备份 600、291471834 bytes，gzip 完整性通过；前版 release／镜像保留。
- 无 migration 变化，仅执行 `migrate --check`；没有初始化、反迁移或生产交易写入。发布前后各有 1 个活动仓位，待成交限价、未决命令和待提交开仓请求均为 0；检查仅为数据库计数，不等于交易所持仓全面审计。
- 仅重建 API 容器。release 中 `compose.api-leverage.yaml` 将 market／worker／scheduler 固定为前版镜像；其余五个服务的容器 ID、镜像和 healthy 状态前后完全一致。六个服务均 healthy，公网健康接口 200，匿名杠杆请求由 404 变为预期 401；在 API 容器内通过实际 HTTP 路由和当前绑定账户完成 BTCUSDT 签名只读查询，200 返回 12 档、最高 150 倍，金额仍为 Decimal 字符串。

该限定 release 的 Compose 操作须同时使用 `-f compose.integrated.yaml -f compose.api-leverage.yaml` 并指定对应 `INTEGRATED_RELEASE`，以保留后三个服务的镜像。若需回退本次接口，先读取备份的 `previous-release`，在前版 release 中以其版本值执行 `docker compose ... up -d --no-deps --no-build --wait api`，再恢复 `current` 并检查健康、认证与 WSS；无需还原数据库或改变现有订单。后续正常完整发布重新从确定源码生成存档，不把该限定包视为完整 `3fb1859`。

客户端的时间／价格标签与纵排杠杆卡片仍为本地修改，未提交、推送或上传 TestFlight；验证及手机待验范围见 [开发](development.md#十字光标标签与杠杆面板回归2026-11-02)。

## 账户归集与服务器自选配套发布（2026-11-02）

2026-11-02 16:47（北京时间）最后核验 **47.80.22.243（首尔服务器）** 当前为 **`integrated-20261102-git-171be8d74c50`**，来源提交 **`171be8d74c506dc950be2395bf6e55ee57a7acc2`**。界面与初版后端提交为 `8a5c6ea`，后续 `171be8d` 修正公共市值接口限流；两者均已推送 `codex/integrated-ios`。下方三分钟及资金发布保留为历史基线。

- 初版发布前逐个核对 305 个已追踪后端／部署文件，除旧归档缺少 `.dockerignore` 外，均与原线上基线一致；随后只从确定提交导出发布。最终归档 SHA-256 为 `b03c6564563957b454610882f14a13fbf610562de102b7d1f1b5fe60a4a6bf98`，远端校验通过；`current`、`source-release.json` 和四个 Python 镜像对应最终提交，六个容器均 healthy。
- 初版应用 `market_stream.0005_watchlist_and_market_cap`，只新增用户自选与公共市值两张表；最终修正版无待应用迁移。最终数据库备份为 `/opt/trade-tools-integrated/backups/integrated-20261102-git-171be8d74c50/database.sql.gz`，目录 700、文件 600、300459099 bytes，发布前 gzip 完整性通过；同目录保留来源及前版路径 `integrated-20261102-git-8a5c6eabd91a`，原三分钟版本也保留。
- 初次公共采集遇到 429，实测响应要求等待 60 秒；改为批间 13 秒及有上限的重试。修正后仅清除已诊断、无成功快照的首次失败时间，再调用正式采集函数初始化，没有改写交易数据。16:44:52 开始的完整快照成功覆盖 522 个合约中的 505 个，其余 17 个无有效市值排在末尾；后续每七天更新，失败保留快照并退避，规则见 [行情](market-data.md#自选持久化与市值排序2026-11-02)。
- 无绑定 QA 公网核验：HTTPS 健康 200、自选写入／读取顺序一致并恢复原可见列表、522 项目录市值降序、BTC 3m 历史 200；鉴权 WSS ready、ETH ticker、订阅 ack 与应用心跳通过。QA 原用默认列表时，恢复结果会显式保存该列表；不涉及真实绑定账号资金。证据位于忽略目录 `.integration-runtime/InterfaceRefinement/`。
- 手动止盈只改变当前用户以后开仓使用的默认策略，不修改已有订单策略快照、保护单或持仓；本次没有真实开平仓、划转或撤单。新增表与旧代码兼容，代码回滚保留自选／市值数据，不反迁移；回到三分钟旧版后，新自选写入与手动默认项接口不可用，需同步考虑客户端功能。iOS 本地构建与手机待验范围见 [开发](development.md#账户归集服务器自选与图表修正2026-11-02)，没有以服务器通过代替 TestFlight 或 iPhone 16 Pro Max 验收。

## K 线三分钟配套发布（2026-11-02）

2026-11-02 14:22（北京时间）最后核验 **47.80.22.243（首尔服务器）** 当前为 **`integrated-20261102-git-e57289609d41`**，来源提交 **`e57289609d414b3a84509cfaf33f11309c1a8c13`**。以下先前账户资金发布及 2026-11-01 记录保留为历史基线。

- 发布前发现线上已从 `b849f17` 更新为 `ac93920`，旧基线校验在任何变更前中止。重新以当前线上 `ac939205db9df4e27cfe2877d61a22b8883cd24d` 为基线，仅叠加本任务四个 `market_stream` 文件；发布包全部后端／部署文件逐个与本次完整提交核对一致，归档 SHA-256 为 `7092ad98847214cd24833a9979cbd28b9ae1e6601de67487a5517a9c20f2ccaa`，远端校验通过，来源写入 `source-release.json`。
- 发布前／后只读核对各有 1 个绑定，活动仓位、待成交限价、未决命令和开仓请求均为 0。数据库备份位于 `/opt/trade-tools-integrated/backups/integrated-20261102-git-e57289609d41/database.sql.gz`，600 权限、260820019 bytes，gzip 完整性通过；前版 `integrated-20261102-git-ac939205db9d` 及镜像保留。本次无待应用 migration，保留既有账户、资金接口、配置、订单及保护规则。
- `current` 与四个 Python 镜像对应本版，六服务 healthy、HTTPS 健康 200。无绑定 QA 通过既有 HTTPS CONNECT 代理读取 BTC3m／300 根，开盘时间升序、无重复且对齐 180000 ms，最终单次完整响应 499.99 ms；`historyPending=false`，统计无待补。单次冒烟不代表手机首帧或延迟分位数。
- 鉴权 WSS 直连的 ready、3m／1m 订阅 ack、应用 ping／pong、1m 实时 K 线与一次 3m 对齐收盘事件通过。首轮 30 秒未跨收盘边界；第二轮脚本长等待漏续应用心跳被 1013 关闭，修正脚本后跨桶验证通过。没有修改产品心跳或用合成事件代替生产公共行情。
- 客户端／后端源码已推送 `codex/integrated-ios`，本轮本地构建与替身 UI 见 [开发](development.md#图表下单与周期回归2026-11-02)。未执行真实开平仓、划转或撤保护单；Apple 构建／TestFlight 分发与手机安装待另验。回滚代码不会还原数据库；回到前版后 3m 不受支持，客户端需选择旧有周期。

## 最新发布与核验（2026-11-02，资金界面配套）

2026-11-02 14:03～14:07（北京时间）发布并核对 **`integrated-20261102-git-ac939205db9d`**，位于 **47.80.22.243（首尔服务器）**，后端源码提交 **`ac939205db9df4e27cfe2877d61a22b8883cd24d`**。本次发布只包含该提交的后端与部署文件，不包含同工作区另一图表任务的未提交改动；后续共享 Git 分支的客户端 / 文档提交不自动改变此运行版本。

- 发布归档 SHA-256 两端一致；`current`、四个 Python 镜像与 `source-release.json` 均对应该版本。数据库压缩备份位于 `/opt/trade-tools-integrated/backups/integrated-20261102-git-ac939205db9d/`，权限 600，同目录保存前版路径、来源与变更哈希；前版 `integrated-20261101-git-b849f175f4a1` 保留。
- 发布前两次只读核对交易所真实持仓、普通挂单和条件单均无；本地活动订单 / 委托及 PENDING / RUNNING / UNKNOWN 命令为 0。有 1 个普通活动绑定、1 笔旧归集待确认，不读取或执行该流水的后续资金动作。
- 仅应用 `trading.0016_capital_wallet_operation`，新增动作与请求 UUID；旧动作为数据库空字符串默认值，UUID 可空，旧代码写入兼容。发布后旧活动归集仍为 1、新动作活动流水为 0；迁移不访问交易所或划转资金。回滚保留新增列 / 索引，不能反迁移或删流水；有新待确认动作时先核对，旧版没有新动作的恢复入口。金额及旧链边界见 [资金](capital-and-transfers.md#原生划转与转账2026-11-02)。
- 六容器 healthy，HTTPS 健康 200；无绑定 QA 验证两个新端点均返回“请先绑定 Binance API”，带单路径拒绝；鉴权 WSS ready / ping-pong 通过。历史端点对无绑定 QA 按既有规则拒绝，首次冒烟脚本误期望 200，改为核对绑定拒绝后完成；不把这次检查写成绑定账号历史或真实划转验收。
- 本次没有真实开平仓、划转、撤保护单、人工接管或策略修改。iOS 交付及 Release / 模拟器范围见 [变更记录](changes.md#2026-11-02账户与资金归集重设计)，Apple 打包、TestFlight 上传 / 安装和实机资金动作待验。

## 最新发布与核验（2026-11-01）

2026-11-01 22:16～22:22（北京时间）更新为 **`integrated-20261101-git-b849f175f4a1`**，位于 **47.80.22.243（首尔服务器）**，后端源码提交 **`b849f175f4a142a1de65f8cb9769f31cd29d957c`**。配套客户端共用交易对列表、自选与开仓状态修复；同批交付历史仓位快照。下方 16:42 发布改为历史基线。

- 从确定 commit 导出后端／部署文件，上传归档 SHA-256 核对通过；`current`、四个 Python 镜像与 `source-release.json` 对应该版。发布前只读核对绑定、活动仓位、待成交委托及未决命令均为 0。
- 受限备份位于 `/opt/trade-tools-integrated/backups/integrated-20261101-git-b849f175f4a1/`，包含 600 权限数据库压缩备份（238445308 bytes）、前版路径和来源／变更哈希；前版 `integrated-20261101-git-7daa36228c9f` 及镜像保留。新增 `market_stream.0004_marketsymbol` 只建公共目录表，代码回滚可保留该表，不能用代码回滚还原交易数据库。
- 新目录已保存 **522** 个活动 USDT 永续合约。六服务 healthy；本次 Compose 应用此前已在线调整的 MySQL 1 GiB／含 swap 2 GiB 配置并重建 MySQL，数值复核为 1073741824／2147483648；Redis 保留。没有真实开平仓、划转、撤保护单、订单策略或账号密码变更。
- HTTPS 深度健康 200，服务器回环 HTTPS 约 52～55 ms。无绑定 QA 公网验证目录、默认自选同目录、旧搜索分页字段和历史本地快照；目录单次 186.72 ms、空历史 325.05 ms，均为本机经现有 HTTPS CONNECT 代理的冒烟样本，不是手机／实际绑定账号分位数。鉴权 WSS 直连的 ready、订阅 ack、ETH ticker 和 ping-pong 通过。
- 本机直连 HTTPS 两次超时、WSS 经代理首次握手超时后，分别改用上述链路完成验证；SSH 传输重试后归档和来源均核对。未因本机链路抖动改生产网络配置或清空行情缓存。客户端与交付文档按本次用户授权推送，Apple 打包／TestFlight 分发和手机安装另验。


2026-11-01 16:42～16:44（北京时间）当前更新为 **`integrated-20261101-git-7daa36228c9f`**，位于 **47.80.22.243（首尔服务器）**，后端源码提交 **`7daa36228c9ff48637439da9d8e3cb5d229fdc4d`**。本次用户授权为手机测试直接推送客户端；配套部署诊断接收、冷读减量及此前已交付的行情读取协调／公共出口保护，按现有部署授权执行。下方 14:20 发布为历史基线。

- 发布包从确定 Git commit 导出，SHA-256 两端一致；`current`、四个 Python 镜像、release／备份中的 `source-release.json` 均对应本版。后续部署验收文档提交不改变该后端源码。
- 发布前只读核对 API 绑定、活动仓位、待成交委托和 PENDING／RUNNING／UNKNOWN 命令均为 0。备份位于 `/opt/trade-tools-integrated/backups/integrated-20261101-git-7daa36228c9f/`，含数据库逻辑压缩备份、`previous-release`、来源和变更哈希，权限受限。兼容回滚目标 `integrated-20261101-git-90911798159b` 及镜像保留；回滚代码不恢复数据库。
- 唯一待应用 migration `market_stream.0003_chartloadreport` 已完成，仅新增诊断表；初始化检测已有用户，不改账号密码，注册仍开启。六容器 healthy、HTTPS 深度健康 200。
- 无绑定 QA 公网读取 BTC1h／1500 根，gzip 完整接收 709.45 ms，history 277.84 ms，无 stale／pending；合法 trace／request 和服务端时间头正确。该单次冒烟不等于手机首帧或稳定分位数。鉴权 WSS ready／订阅 ack／BTC ticker 与 1m K 线事件／ping-pong 均通过。
- 诊断固定样本使用 build `0`／cancelled，鉴权 POST 两次均 200、数据库同 trace 只存一条，匿名 POST 401；这是接口与落库验收，不是手机呈现样本。未执行真实交易。
- 源码交付分支为 `codex/integrated-ios`，按本次授权推送以交给用户既有 Jenkins／Apple 打包流程；本轮不修改其配置，不把 GitHub 推送当作云端完成、TestFlight 可安装或手机测试通过。


2026-11-01 14:20～14:22（北京时间），按用户本次“全部推送并部署”授权，将整合 GitHub 分支 `codex/integrated-ios` 的源码提交 **`90911798159bd08d17fd369193bb83c7c0e7711b`** 发布到 **47.80.22.243（首尔服务器）**。当前版本为 **`integrated-20261101-git-90911798159b`**，`current`、四个 Python 容器镜像及 release 内 `source-release.json` 均对应这一版本。下方先前发布记录保留为历史，不表示仍运行旧版。

- 从确定 Git commit 导出已追踪的后端、Compose 和部署文件；上传包 SHA-256 已与本地核对。后端源码与此前 range 版内容清单相同，本次为建立 Git／运行版本对应而发布，没有追加交易逻辑改动。
- 发布前逻辑备份及 `previous-release` 保存在 `/opt/trade-tools-integrated/backups/integrated-20261101-git-90911798159b/`，目录 700、备份 600。兼容前版为 `integrated-20261101-kline-range-6413a8768d2b`，保留其源码和镜像；代码回滚不会恢复数据库。
- migration 输出为无待应用项；空库初始化确认已有用户，不修改账号密码。六容器均 healthy，HTTPS 深度健康 200；无绑定 QA 的鉴权 WSS ready、订阅 ack、应用 ping／pong、BTC ticker 与 1m K 线事件通过。注册开关仍为 true。
- 公网 gzip 单次读取：BTC1h 1500 根约 66.45 KB／853.58 ms，BTC1m 1500 根约 53.02 KB／1369.92 ms；时间是完整网络响应，均非 stale／pending，时间升序且无重复。这是发布冒烟样本，不是首帧或稳定性分位数。
- 全部 iOS、鸿蒙及文档源码已推送。iOS 使用此前同内容的 145 项图表／快速路径回归与 Release 无签名构建证据，本次新增后端 69 项、鸿蒙 40 项及工程检查通过。没有重新上传 TestFlight、签名鸿蒙 HAP 或安装手机；GitHub 推送可能触发既有 Xcode Cloud，Cloud 处理与手机版本未核实。

## 当前部署结构

- `/opt/trade-tools-integrated/releases/<内容版本>`：发布源码；`current` 指向当前 API／主要 Compose 版本。各服务可以使用不同限定基线镜像，须同时核对实际容器及当次 override，不能据此推定四个 Python 进程均为同一源码版本。
- `/opt/trade-tools-integrated/server.env`：600 权限的独立配置，各 release 通过链接读取。
- Compose 项目 `tradetools-integrated`，使用 `--profile pro`；API、market、worker、scheduler、MySQL、Redis 共六个服务，仅使用项目默认网络。
- API 仅发布 `127.0.0.1:8787`。MySQL、Redis 不发布宿主端口，使用各自命名卷 `integrated-mysql`、`integrated-redis`。
- MySQL 8.4 镜像在 Compose 中固定 digest，独立 `tradetools_integrated` schema / `tt_integrated` 用户，当前内存 1 GiB、内存加 swap 总限额 2 GiB；本次在线调整和后续发布配置见 [压力恢复](#mysql-内存限额与压力恢复2026-11-01)。应用不再依赖 `trade_mysql` 或 `trade_network`。
- 宿主 Nginx 为 HTTPS / WSS 代理，仅 `/integrated/` 指向 API；旧根路径和 `/ws/` 返回 404。
- 保留 Docker / containerd、Nginx、`/opt/certbot` 和有效 TLS 证书，它们现在支撑整合版。

前版为 `integrated-20261101-pruned-8ff1d7379c22`，2026-11-01 12:31（北京时间）在 47.80.22.243（首尔服务器）确认六个容器 healthy、HTTPS 健康 200、鉴权 WSS 声明 `market.history` 与一次应用层 ping / pong。它包含此前 `74b8e5d` 的行情优化、WSS 鉴权连接清理，以及本地看盘计划／校准问答的运行逻辑退役；发布名末尾为后端与部署文件内容清单的 SHA-256 前缀，不代表 Git 提交。源码未提交或推送。用户安排先不测试，手机速度和完整功能待其验收；客户端本轮修改仅保留本地，不能把本次部署当作手机升级。

12:17 行情发布前核对 API 绑定、活动仓位、待成交限价及 PENDING / RUNNING / UNKNOWN 命令均为 0；当时迁移只新增 `market_stream.0002_markethistorytask`，不修改交易表或已有账户密码。数据库逻辑备份、原 release 路径与 WSS 修正文件 SHA-256 位于目标机受限目录 `/opt/trade-tools-integrated/backups/integrated-20261101-74b8e5d-wss/`；不得上传其中数据库内容。保留原 `integrated-20261031-d2498172efa6` release / 镜像用于兼容回滚；API / market 必须成对切换，代码回滚不还原数据库。

随后退役功能发布前再次核对绑定、活动仓位、待成交限价及未决命令均为 0；执行 `users.0009_retire_watch_calibration`，其数据库操作为空，仅删除 ORM 状态，历史 nullable 列和计划表继续保留。新备份及前版路径存放于 `/opt/trade-tools-integrated/backups/integrated-20261101-pruned-8ff1d7379c22/`，可回滚前版为 `integrated-20261101-74b8e5d-wss`。代码回滚不自动反迁移；新库回到包含计划模块的旧代码时，需要使用旧版迁移补建计划表，见 [功能退役](research.md)。

此前完整部署与行情验收基线为 2026-10-31，范围见 [变更](changes.md)。

2026-11-01 13:26（北京时间）当前版本更新为 **`integrated-20261101-kline-range-6413a8768d2b`**，位于 47.80.22.243（首尔服务器）。本轮先发布 gzip 版 `integrated-20261101-kline-gzip-0afeeba67c44`，再经分段测量修复当前部分桶多读 3000 根分钟线；相对前版只改变公共行情响应压缩、当前桶读取范围及对应测试，没有新增 migration 或修改交易规则。两次发布均显示无待应用迁移，保留账号与配置。

最终版六容器 healthy、HTTPS 深度健康 200、无绑定 QA 鉴权 WSS ready／六次 ping-pong 通过；1500 根 BTC／ETH／SOL 及统计读取有响应，实测范围和抖动见 [行情](market-data.md#测量与结论边界)。这不等于物理手机或 TestFlight 通过。源码、客户端均未提交／推送／分发。

最终发布备份位于 `/opt/trade-tools-integrated/backups/integrated-20261101-kline-range-6413a8768d2b/`，包含受限数据库逻辑压缩备份、`previous-release` 和变更文件哈希；前置 gzip 版备份位于同级同名目录。当前兼容回滚候选为 gzip 版及 pruned 版，均保留原 release／镜像；代码回滚不会恢复数据库。本轮未修改 Nginx 全局配置、凭证、保护单或既有交易策略。

随后执行首屏交接计划，2026-11-01 13:43～14:04（北京时间）仅只读核对 47.80.22.243（首尔服务器）：`current` 与运行 API 仍为 range 版，六容器 healthy，内部健康 200／约 13 ms；真实 gzip、不同币种／周期和 ZEC／SOL 按需补线完成状态已复核，范围见 [首屏补验](market-data.md#按首屏交接计划补验2026-11-01)。本轮没有修改服务器配置、清空 Redis、迁移或重新发布。新增客户端分页恢复修复仍在本地，手机 TestFlight 12 未升级；不能将此轮验收当作新的后端或客户端部署。

## MySQL 内存限额与压力恢复（2026-11-01）

本次 16:42～16:44 发布初期六容器及接口通过；后续检查发现 47.80.22.243（首尔服务器）的 MySQL 接近旧 512 MiB cgroup 上限并持续回收，数据库和应用健康检查随后超时。现场 `memory.current=536489984`／`memory.max=536870912`，`memory.events.max=355300`，PSI full avg10 为 89.79%，MySQL CPU 约 194.55%；没有 OOM kill 或数据库重启。宿主仍有约 1.9 GiB 可用内存，不能把它误判成主机内存已耗尽。

先暂停公共 market 减少请求，再用 `docker update --memory 1g --memory-swap 2g tradetools-integrated-mysql-1` 在线增加限额；没有重启 MySQL、修改数据库卷／账号／订单或调整交易规则。阻塞的诊断查询立即完成，确认同 trace 只有一条 build 0 样本、注册仍开启；随后恢复 market。

恢复采集后的 30 秒观察：cgroup 约 609～612 MB，已超过旧限额；`memory.events.max` 保持 384713、没有新增限额命中，PSI some／full avg10 均为 0。随后再次验证 HTTPS 健康、BTC1h 1500 根 gzip（单次 633.84 ms，history 171.37 ms，无 stale／pending）、诊断提交／重复上报及 WSS ready／ack／ticker／1m K 线／ping-pong。该短观察不能代替长期容量验收，也不能据此宣称最初 TestFlight 13／14 的慢加载只有这一个原因。

当前部署源码仍为 `7daa362`；此次数据库内存采用在线更新，release 存档中的原 Compose 作为来源证据保留。本轮源码 `compose.integrated.yaml` 已将 MySQL `mem_limit: 1g`、`memswap_limit: 2g` 固化，并在 47.80.22.243（首尔服务器）通过实际 Compose `config --quiet` 校验。后续发布使用更新后的 Compose；回滚 Python 代码也必须保留至少该内存限额，不能把旧 512 MiB 设置重新应用到运行容器。备份中的 `compose-memory-1g.yaml` 仅作本次校验证据，不另立部署手册。

## 注册开关

注册状态存于 `users.SystemSetting` 的 `open_registration` 数据库项，`1` 为开启，默认关闭；不属于 `server.env` 配置。匿名 `GET /v1/auth/admin-settings` 可读取当前状态。2026-11-06 已随[完整同源发布](#完整同源发布2026-11-06)将写权限收紧为有效登录邮箱 `qqqqqq@qq.com`，不继承其他管理员标志；本轮没有改变持久化的开关值。新版本可在 App 设置或通过同路径的鉴权 `POST` 提交 `{"open_registration": true}` / `false` 修改，重启和代码发布不重置已有设置。

2026-11-01 03:04（北京时间）在 47.80.22.243（首尔服务器）核对六个整合容器均 healthy、当前发布仍为 `integrated-20261031-d2498172efa6`，再经 SSH 在现有 API 容器调用 `SystemSetting.set_open_registration(True)`，只改变这一设置。匿名公网状态返回 true、HTTPS 健康检查为 200；未重建容器或执行真实注册、邮件发送及交易操作。管理员需要关闭时修改同一设置即可。

2026-11-29 在 47.80.22.243（首尔服务器）核对开关仍为开启：数据库 `SystemSetting.open_registration='1'`，匿名 `GET /integrated/v1/auth/admin-settings` 返回 `open_registration=true`。用 iOS 实际路径验证注册链路可用——`POST /integrated/api/auth/register` 注册成功并自动登录、`POST /integrated/api/auth/login` 可用同凭证登录；调查期创建的 `probe-*` 临时账号已从服务端删除，未做真实交易或资金操作。iOS 注册页“状态获取失败即锁死提交”的客户端缺陷已在 `LoginView.swift` 收紧（仅确知关闭才前置禁用，不确定状态交服务端裁决），属客户端改动需装新包生效，详见 [品牌与认证](ios-authentication.md#注册前置拦截收紧与联调测试账号2026-11-29本地)。后续联调统一使用生产测试账号 `test@qq.com`（普通用户，user id 13），凭证记录在认证文档。

## 初次配置与发布

源码必须先审阅并放入独立 release。首次运行 `python3 deploy/integrated/prepare_host.py`，生成随机应用密钥、数据库密码与初始管理员资料，并启动独立 MySQL，由官方镜像初始化 schema / 用户。已有 `server.env` 时拒绝覆盖。管理员仅在用户表为空时创建，不重置已有密码；默认不开放注册。

在 release 中运行：

```bash
bash deploy/integrated/release.sh
```

脚本构建应用镜像，等待独立 MySQL / Redis 健康，执行 Django 版本化 migration、空库管理员初始化，再启动四个 Python 进程并更新 `current`。发布前评估迁移与旧代码兼容性；不要打印完整 env、容器环境或凭证。

## HTTPS 与证书续期

47.80.22.243（首尔服务器）的当前文件对应关系：

| 源文件 | 安装位置 |
| --- | --- |
| `deploy/integrated/nginx-site.conf` | `/etc/nginx/sites-available/tradetools-integrated`，由同名 sites-enabled 链接启用 |
| `deploy/integrated/nginx-location.conf` | `/etc/nginx/snippets/tradetools-integrated.conf` |
| `deploy/integrated/cert-renew.service` / `.timer` | `/etc/systemd/system/tradetools-integrated-cert-renew.service` / `.timer` |
| `deploy/integrated/reload-nginx.sh` | `/etc/letsencrypt/renewal-hooks/deploy/tradetools-integrated-reload.sh`，权限 755 |

站点模板定义 WSS Upgrade 的 map，与 location 配套更新；配置修改后先 `nginx -t`，通过才 reload。80 端口保留 ACME challenge，其他路径转 HTTPS。ACME webroot 为 `/var/www/tradetools-integrated-acme`，续期配置中的 webroot 必须一致。

有效 IP 证书沿用 Certbot lineage `trade-tool-seoul-ip`，证书 / 私钥仍位于 `/etc/letsencrypt/live/trade-tool-seoul-ip/`。这个历史名称仅标识证书，不代表 Java 系统仍存在。不要手工改名证书目录或关闭 TLS 校验。新的 `tradetools-integrated-cert-renew.timer` 每六小时检查，成功续期后 deploy hook 检查并 reload Nginx。

```bash
nginx -t
systemctl status tradetools-integrated-cert-renew.timer
systemctl start tradetools-integrated-cert-renew.service
```

普通 renew 成功只表示本轮命令完成；未到续期时间可能跳过签发。2026-10-31 已在 47.80.22.243（首尔服务器）执行 `certbot renew --dry-run --run-deploy-hooks --cert-name trade-tool-seoul-ip`：ACME staging 模拟续期及 deploy hook 检查 / reload 均成功；没有将 staging 证书替换为线上证书。以后改动 webroot 或站点时需复验该流程。

## HTTPS 传输拥塞控制（2026-11-01）

47.80.22.243（首尔服务器）原宿主默认 CUBIC，在实际手机链路出现重传、缩窗和发送排队。先用一个带 10 分钟自动撤销的目的地址路由指标做 BBR 对照，保持网关与全局默认不变；内核确认手机新连接为 BBR，构建 15 三次 BTC1h 首帧为 503.60／433.48／453.03 ms，用户反馈零点几秒。详情及未覆盖范围见 [行情排查](market-data.md#构建-15-真机传输排查2026-11-01)。

随后固化宿主默认 BBR，不改变既有 `fq_codel`。持久配置与当前交付模板对应：

| 源文件 | 安装位置 |
| --- | --- |
| [network-modules.conf](../deploy/integrated/network-modules.conf) | `/etc/modules-load.d/tradetools-integrated-network.conf` |
| [network-sysctl.conf](../deploy/integrated/network-sysctl.conf) | `/etc/sysctl.d/99-tradetools-integrated-network.conf` |

取得包含这两个模板的源码后，以 root 从源码根目录执行；先确认目标文件是否存在并备份，保留其他网络设置。宿主配置独立于容器 release，不由当前 `release.sh` 自动安装。

```bash
modprobe tcp_bbr
install -m 644 deploy/integrated/network-modules.conf /etc/modules-load.d/tradetools-integrated-network.conf
install -m 644 deploy/integrated/network-sysctl.conf /etc/sysctl.d/99-tradetools-integrated-network.conf
sysctl -p /etc/sysctl.d/99-tradetools-integrated-network.conf
sysctl -n net.ipv4.tcp_congestion_control
```

本次安装前两个目标文件均不存在，宿主值为 CUBIC；备份清单和应用结果保存在 `/opt/trade-tools-integrated/backups/chart-transport-probe-20261101/host-network/`。本次仅加载指定 sysctl 文件，没有运行 `sysctl --system`、切换 qdisc、升级内核或重建容器。四个正在运行的 Python 容器网络命名空间默认值复核仍为 CUBIC；宿主默认不是所有既有 socket 的算法，也不能替代容器重建后的核对。

临时目的路由、其回滚状态文件、定时器和 TCP 采样已撤销；Nginx 恢复前原文与 SHA-256 `2752682e40e3ce8d9a599321820ea48e9ad01dbe5b31418fb2589f91045b6e53` 一致，检查及平滑 reload 通过。撤销后独立新建 HTTPS keep-alive 连接，内核明确为 BBR、健康接口 200；六个整合容器 healthy。无绑定 QA 的鉴权 WSS ready、订阅 ack、BTC ticker／1m K 线及应用 ping-pong 也通过。`current` 和镜像仍为 `integrated-20261101-git-7daa36228c9f`，这次是宿主传输配置应用，不能写成新应用版本部署或新客户端分发。文件已配置开机加载，但没有为测试重启宿主，重启恢复与其他网络长稳仍待验收。

取舍与影响范围：宿主默认算法作用于该网络命名空间的新 TCP 连接，范围不限于 K 线或 443 端口；容器和既有连接要分别核对。BBR 不直接改变开平仓、订单维护或资金计算规则，但传输延迟与吞吐仍可能随链路改变，不能承诺所有网络都更快；共享瓶颈下各连接的带宽分配也可能变化。本次三次手机对照支持保留配置，不代表多用户并发或长期稳定性已验收。

当前使用内核自带实现，没有更换自定义内核。保留 `fq_codel` 时，Linux 6.8 BBR 可依赖每 TCP socket 的内部 pacing 定时器，可能增加资源消耗，具体 CPU 增量本次未测量；依据见 [Linux 6.8 实现说明](https://github.com/torvalds/linux/blob/v6.8/net/ipv4/tcp_bbr.c)。后续性能异常需要结合首帧阶段耗时、重传、连接数及 CPU 判断，不能仅凭启用 BBR 推断故障原因。

本次状态的回退方式：先核对上述清单和文件哈希；将运行默认恢复为 `sysctl -w net.ipv4.tcp_congestion_control=cubic`，再删除本次新增的这两个指定文件。若未来已有其他原配置，应恢复其备份。无需反向迁移数据库或重启交易容器；已存在的 BBR socket 不会据此全部切换，回退验证应重新建立连接。不要为了卸载模块强制中断现有业务连接。

## 健康与资源检查

```bash
curl --fail https://47.80.22.243/integrated/v1/health
cd /opt/trade-tools-integrated/current
INTEGRATED_RELEASE=$(basename "$(pwd -P)") docker compose --project-name tradetools-integrated --env-file /opt/trade-tools-integrated/server.env -f compose.integrated.yaml --profile pro ps
```

API 检查数据库、迁移和 scheduler heartbeat；market 检查 flush 心跳与最近 Socket 消息；worker / scheduler 单独检查心跳。六个容器 healthy 不等于所有交易对历史已补完，还需读取真实 K 线 / ticker 事件、eventTime 与历史分页。

只查看必要日志尾部，保护账户信息。`docker stats --no-stream`、`docker system df` 和磁盘检查用于资源排障。禁止盲目执行包含 volumes 的全局 prune；数据库卷和 Redis 卷保存持久数据。

## 更新与回滚

更新使用新 release、受限配置和同一个 Compose 项目，完整交付范围遵守[协作规则](../AGENTS.md#发布与验证)。从确定 Git 提交生成全部后端／部署源码存档，核对四个 Python 服务的完整来源和配套迁移后统一发布；当前配置链见[完整同源发布](#完整同源发布2026-11-06)。用户明确要求限定发布时，才保留完整 override 并固定非目标镜像。不要向来源 USDT Gitee 仓库的 main 推送整合版改动，避免触发来源系统自动部署。

回滚先核对 migration 与目标镜像兼容，保存数据库备份；代码回滚不会还原数据库。兼容时选择保留的 release / 镜像，指定对应 `INTEGRATED_RELEASE` 执行 `docker compose ... up -d --no-build`，更新 `current` 后复验健康、认证和 WSS。不得通过撤单或重发 UNKNOWN 命令实现回滚。

2026-10-31 迁移前的 release 依赖已删除的外部 MySQL / 网络，不能直接作为当前部署的回滚目标。本轮清理后仅保留当前 release 和使用中的镜像；后续发布需要保留兼容的整合版本。数据库灾难恢复必须使用受限备份并评估数据时间点，不能恢复旧 Java 栈来代替整合版恢复。

## 旧 USDC Java 环境退役记录

2026-10-31 在 47.80.22.243（首尔服务器）执行：

1. 核对旧交易账户 / 持仓 / 订单和整合版绑定 / 订单 / 限价单均为 0。
2. 将旧 schema、整合 schema 和配置备份到本机忽略且受限目录 `.integration-runtime/retirement-backup-20261031/`，权限分别为目录 700 / 文件 600；不加入 Git。旧数据不在目标机保留副本。
3. 停止旧 Java / Redis，冻结四个整合 Python 进程写入，最终逻辑导出整合数据库。从源 MySQL 26.7.0 恢复到独立 MySQL 8.4.13；没有搬用物理 data 目录。43 张表共 458,367 行的行数及按主键排序的完整行输出 SHA-256 全部一致，应用密钥、数据库应用密码和账号数据保留。
4. 切换到独立数据库与网络，复验六个服务健康、HTTPS / WSS 后，删除 `trade_app` / `trade_redis` / `trade_mysql`、其镜像、`trade_network`、整个 `/opt/trade-tool`、旧 Nginx 配置 / 日志 / 路由、旧续期 units / webroot、过期整合 release / 镜像和未使用构建缓存。
5. 宿主未安装 Java / JDK / JRE / Maven / Jenkins / MySQL / Redis 软件包；Java 运行时随旧镜像一起删除。Docker / Nginx / Certbot 仍被整合版使用，云厂商 agent 属于主机基础设施，予以保留。

本机最终 dump 的 SHA-256 与远端迁移报告一致；迁移报告 `/opt/trade-tools-integrated/migration-20261031.json` 只含表计数 / 哈希与版本，不含行内容或密码。远端临时 dump 和上传包已删除。数据库备份与应用解密配置必须一起保管，备份中可能含敏感数据，不能上传源码仓库。

## GitHub 源码交付

2026-11-10 用户授权提交推送当前全部未提交改动；提交 `d34be47` 已推送至 GitHub `qoqkeep-create/binance` 的 `codex/integrated-ios`。本批仅包含 iOS 图表恢复、测试和主题文档，没有 `server/` 或 `deploy/integrated/` 文件，因此不触发 47.80.22.243（首尔服务器）部署；本地 81 项 host 回归和主 App Debug 模拟器构建已通过。

2026-11-05 用户授权先提交推送当前全部未提交改动，以 `2c491c2` 为基线沿用独立 Git 元数据交付 `codex/integrated-ios`。范围及已有验证见 [本批记录](changes.md#2026-11-05当前全部改动源码交付)；原 USDT／USDC 来源目录、父 Gitee、凭证、运行证据和 `.build/` 不参与。本次不追加 47.80.22.243（首尔服务器）部署或手动 TestFlight 上传，GitHub 源码与实际运行版本分开验收。

2026-11-03 本次用户明确授权提交推送整合工作区全部未提交内容，以 `df77ba2` 为基线交付周期／auto、六种周期后端及 Super 双主题、MACD 边框、账户与策略界面等源码到 `codex/integrated-ios`；范围和已有验证见 [整批交付记录](changes.md#2026-11-03周期主题与账户策略整批源码交付)。沿用独立 Git 元数据，父 Gitee 及忽略的凭证／构建不参与。本次不追加部署、迁移或手动 TestFlight 上传；47.80.22.243（首尔服务器）的实际版本仍以上方运行记录为准，新增周期后端和手机新包待配套交付。

2026-11-03 后续用户明确要求本轮完成后直接提交推送，以 `dd4f048` 为基线交付策略编辑、指标卡片及透明度、连续 Super 填充、同触点十字线、默认杠杆、账户／持仓界面及普通信号 APNs／浮盈 Echo 分流源码。全部本地验证与范围见 [本批记录](changes.md#2026-11-03策略指标交互与通知分流源码交付)。沿用独立 Git 元数据推送 `codex/integrated-ios`；本次不追加部署、迁移或手动 TestFlight 上传，**47.80.22.243（首尔服务器）** 的运行范围继续以本页实际发布记录为准，完整通知及手机新包待配套验收。

2026-11-03 用户明确授权提交推送当前整合工作区全部未提交内容，本批以 `df1e032` 为基线，将 31 个客户端、测试及文档文件交付 `codex/integrated-ios`，包括其他会话留存的顶部控件、浮窗入口和周期／日期选项。范围与验证边界见 [本批交付记录](changes.md#2026-11-03图表账户反馈与顶部控件整批源码交付)。沿用既有独立 Git 元数据，父 Gitee 仓库及忽略的凭证、备份、构建不参与；本次不追加部署或手动上传 TestFlight。**47.80.22.243（首尔服务器）** 的实际运行代码继续以上方信号／杠杆限定发布为准。

2026-11-02 用户后续明确要求直接提交并推送全部改动，本批以 `d533b19` 为基线交付工作区 21 个文件到 `codex/integrated-ios`，包含此前开仓／持仓切页优化与十字光标／杠杆界面及配套测试、文档。验证证据及未验范围见 [整批交付记录](changes.md#2026-11-02开仓面板持仓缓存与十字光标整批源码交付)。本次不重新部署或手动上传 TestFlight；**47.80.22.243（首尔服务器）** 的运行状态继续以上方 API 限定发布为准，GitHub 全部源码交付不等于所有后端改动已上线。

2026-11-02 用户明确授权提交并推送当前整合工作区全部改动，包含其他会话内容；本批以 `f155c95` 为基线，通过既有独立 Git 元数据交付 `codex/integrated-ios`。范围和各任务已有验证见 [跨会话源码交付](changes.md#2026-11-02跨会话全部改动源码交付)。本次不执行新部署或手动 TestFlight 上传；源码交付不能替代 **47.80.22.243（首尔服务器）** 的运行版本核验，上方最后实际发布记录继续作为部署依据。

2026-11-01 本次用户授权整批提交并推送，收录工作区的界面／延迟、连续纵轴和行情协调／出口保护等全部安全改动，基线为 `fab71ee`；范围与既有验证见 [本次交付记录](changes.md#2026-11-01整批源码提交与-github-交付)。本次不执行服务器部署或手动 TestFlight 上传，源码交付与运行版本分别记录；上方 47.80.22.243（首尔服务器）的最后发布记录继续有效。

2026-11-04 用户授权“完成后全部提交推送”，以 `194d1e7` 为基线交付当前全部安全源码和文档，包含待提交的 iOS 调整与鸿蒙前三批复刻。沿用下方独立 Git 元数据及 `codex/integrated-ios`，父 Gitee、凭证／签名和构建产物不参与。本次只做源码推送，不追加 **47.80.22.243（首尔服务器）** 部署或手动 TestFlight 上传；范围及验证见 [交付记录](changes.md#2026-11-04图表顶部归集筛选与全部待提交源码交付)。

2026-11-04 后续用户授权将自适应高度浮窗与上轮未提交的图表标签／费用／持仓细调一起提交推送；本批基线为 `9a8e545`，继续沿用同一独立 Git 元数据与 `codex/integrated-ios`。只交付 iOS 源码、回归及主题文档，原有 `.build/` 产物不纳入；不追加 47.80.22.243（首尔服务器）部署或手动 TestFlight 上传。范围与验证见 [本批记录](changes.md#2026-11-04浮窗自适应高度与图表细调源码交付)。

整合版仓库为 `https://github.com/qoqkeep-create/binance.git`，分支 `codex/integrated-ios`。自 2026-11-10 起，本机根目录为 `/Users/apple/work/TradeTools-Binance-iOS`，与原 USDT／USDC 来源项目并列，根目录 `.git` 为本项目的独立元数据。迁移沿用原有历史、分支和索引，未重新初始化或复制来源仓库历史。

```bash
cd /Users/apple/work/TradeTools-Binance-iOS
git rev-parse --show-toplevel
git remote -v
git status
git diff --check
```

2026-11-10 搬迁后只读核对：GitHub `refs/heads/codex/integrated-ios` 仍为 `268a529fc16154bd5af27b25b5484927a48a9ea1`，与本地及原跟踪引用一致。最早导入提交 `1118eaa`（2026-10-31）已经直接以 `server/`、`frontend/`、`deploy/`、`docs/` 等为仓库根内容；最早与当前的 iOS 工程路径都是 `frontend/ios-app/TradeTool.xcodeproj`，没有来源父目录或本机项目目录名前缀。首次交付范围即整合工程，Mac 本地搬迁不改变仓库内路径；本轮未推送或修改 Apple 工作流，因此无需仅因本地搬迁调整 Cloud 工程路径。当前云端运行／分发结果不属于这次核对范围。

操作前确认根目录和 origin 属于整合版。普通 clone 同样使用根目录 `.git` 与上述命令。此前嵌套工作副本使用的 `.integration-runtime/github-publish.git` 已移至 `.git`，现行命令不再带 `--git-dir` / `--work-tree`；旧交付记录中的这些参数仅代表当时状态，路径映射见 [迁移索引](sources.md#本地目录独立2026-11-10)。

迁移前的 Git 元数据和工作区差异备份位于本机 `/Users/apple/work/.repo-backups/ios-standalone-20261110-193230/`，权限受限，不纳入交付。原 USDT 仓库会显示旧嵌套路径删除；来源索引、远程和历史保持原样，删除不混入来源发布。本轮仅本地迁移，不提交、推送、部署或触发客户端分发。

Xcode Cloud 必须单独获得指定 GitHub 仓库的访问授权；本机 Deploy key 可推送不代表 Cloud 已获授权。

整合工作区的交付范围以[协作规则](../AGENTS.md#发布与验证)为准；来源目录、父仓库改动与历史不混入。环境文件、私钥、备份、日志、构建和 IDE 用户状态保持忽略。GitHub Deploy key 与目标机 SSH 密钥是不同认证，均不随代码交付。本机 SSH 443 / 代理设置只存于根目录 `.git/config`，凭证路径已随本地搬迁更新；其他机器正常 clone 即可。

推送授权以 [项目协作规则](../AGENTS.md#发布与验证) 为准。2026-11-01 用户明确授权本次 K 线诊断在需要发布客户端时完成后直接推送，并说明由其既有 Jenkins 调用 Apple 打包服务；这是本次任务授权，后续任务仍默认经用户批准再推送。本轮不修改 Jenkins 或 Apple 工作流；推送成功不代表打包、分发或手机安装成功。2026-11-01 的名称 / 图标 / 认证 / 白底启动页及开启注册整批获单次推送授权；验收见 [变更记录](changes.md)。推送可能触发 Xcode Cloud，源码推送与开启注册的授权范围不包含真实交易。

源码推送、47.80.22.243（首尔服务器）的部署和 TestFlight 上传分别记录，不能互相替代。手机签名 / 上传见 [TestFlight](testflight.md)，当前待验收项见 [已知事项](known-issues.md)。

2026-11-02 用户在本地图表／持仓／通知验收完成后授权“提交推送”，本批以 `17a3eda` 为基线交付 51 个文件到 `codex/integrated-ios`，范围与既有验证见 [变更记录](changes.md#2026-11-02图表持仓杠杆选择与通知源码交付)。生产 Echo／APNs 配置和密钥不随源码上传；本次不部署后端、重启服务或手动上传 TestFlight，47.80.22.243（首尔服务器）仍以上方通知配置准备及杠杆限定发布记录为准。

## 图表加载诊断

2026-11-07 **21:50～21:58（北京时间）**，针对用户“放后台后返回 K 线等待 5～8 秒”，只读核对 **47.80.22.243（首尔服务器）**。API 容器通过只读数据库会话查询最近 50 份报告，再用只读 ORM 汇总当日及三天内慢记录；另提取 API 24 小时日志中固定 chart timing 字段、Nginx 当日 K 线状态／字节数、即时容器资源和默认拥塞算法。运行版本仍为 `integrated-20261106-full-7e29236`，宿主默认 `bbr`；没有部署、重启、缓存变更、真实交易／资金／保护单操作。不保存完整访问日志、客户地址或鉴权内容。

本机证据为忽略且受限的 `.integration-runtime/ChartLatencyNov7/`：`reports-50.ndjson`／`reports-summary.json`、`extended.ndjson`、`runtime.json`、`access.json`；访问记录时间已归一 UTC。现有 access log 无 request／upstream duration，也无 trace，200 与发送字节数不证明手机已收到。`TraceHost` 单条回放确认“初次＋后台恢复读取两次、诊断仅一份”，为预期失败的缺口复现，不是整套回归通过；模型、管线与诊断源码已核对。带 trace 的 122 条 history 不能代表所有恢复请求。样本与限制统一见 [行情排查](market-data.md#background-chart-latency-20261107)，该只读阶段未实施建议埋点，也未重启旧 USDC 服务。

用户随后确认补齐恢复计时；本地实现通过现有 `load_started.value` 区分五种来源，继续使用同一追踪头、字段、事件和结果枚举，原严格 serializer 兼容，无需更新 **47.80.22.243（首尔服务器）**、迁移或改变限流。独立恢复、截止与旧回调隔离见 [行情](market-data.md#chart-recovery-diagnostics-20261107)，81 项 host／9 项契约／Release 的本地范围见 [开发](development.md#chart-recovery-diagnostics-20261107)。手机安装新包后应优先筛 `load_started.value=2` 的后台返回记录，并分开看 `3` 重连、`4` 手动重试；无来源值的旧记录不能冒充新恢复样本。源码交付不等于新包已上报，本次没有新生产部署。

2026-11-05 本次通过既有 SSH 认证在 **47.80.22.243（首尔服务器）** 的 API 容器只读执行 `python manage.py chart_load_reports --limit 12`。返回既有 iPhone Build 44 记录（北京时间 19:55:14–20:01:42），本机受限原始输出位于忽略目录 `.integration-runtime/ChartResumeNov5/recent-reports.ndjson`。仅汇总公共计时字段；没有修改应用／系统／网络配置、数据库、缓存或凭证，没有部署与重启。样本、已修复的本地竞态和剩余线上波动统一见 [行情](market-data.md#首次握手与后台恢复2026-11-05本地)，本次没有复查宿主 BBR 或进行新的 TCP 采样。

2026-11-01 按用户实际点击，47.80.22.243（首尔服务器）临时启用仅针对 K 线的 Nginx 阶段日志，采到 build 14 响应头约 72 ms、完整传送 4.62 秒。临时配置已撤销，站点文件与原备份 SHA-256 相同，`nginx -t`／reload 通过。配置备份和脱敏计时位于 `/opt/trade-tools-integrated/backups/kline-diagnostic-20261101/`，目录／日志保持受限；没有清空缓存、修改交易或发布新应用。结论和 upstream 背压解释见 [行情](market-data.md#手机实际请求与响应体传送)。

客户端新诊断已按本次授权提交交付，新增表 migration `market_stream.0003_chartloadreport` 已在 47.80.22.243（首尔服务器）完成，发布与验收见本页顶部。后续发布继续按既有 release／数据库备份流程迁移，再启新 API／market 镜像；API 与 market 配套，行情维护负责有界清理。该迁移只新增表，与旧版回滚兼容；代码回滚可保留表和既有数据，不需要反迁移，更不能通过回滚还原交易数据库。没有新凭证、端口或外部服务。

迁移部署后在所选 release 的 API 容器执行只读查询（用既有 Compose 参数，不打印 env）：

```bash
python manage.py chart_load_reports --build <构建号> --limit 10
python manage.py chart_load_reports --trace-id <追踪UUID> --limit 1
```

命令限最多 50 条，输出服务端接收时间及固定公共诊断 payload，不输出账户标识。诊断表仍按登录用户关联，不能将其当匿名数据公开；访问仅限既有受控运维。保存边界和保留策略见 [行情协议](market-data.md#客户端加载诊断)。旧 TestFlight 14 不会上报；2026-11-01 已在 47.80.22.243（首尔服务器）收到实际 iPhone 构建 15 的三轮九次 BTC1h 报告，确认手机上报／落库贯通。前六次首帧 2.00～6.94 秒、主要耗时在传输；BBR 对照后三次为 0.504／0.433／0.453 秒，阶段表与证据限制见 [真机排查](market-data.md#构建-15-真机传输排查2026-11-01)。

同日真机排查临时配置仅记录 BTC1h 的合法 trace、端口、连接数字 ID、代理计时和 TCP 数字指标，不记录认证、手机号／IP、完整 URL 或完整 UA。配置在安装前保存站点原文与 SHA-256，`nginx -t` 后平滑 reload，并设置 30 分钟自动恢复；TCP 采样也有时间和条数上限。受限证据位于 `/opt/trade-tools-integrated/backups/chart-transport-probe-20261101/`，本机副本位于忽略目录 `.integration-runtime/KlineDiagnostics/Phone15/`。这些临时操作不改变应用 release／镜像或迁移版本。

采样及自动回退定时器已停止，Nginx 原文哈希已恢复；后续单目的地址 BBR 对照和持久配置的结果统一见 [HTTPS 传输拥塞控制](#https-传输拥塞控制2026-11-01)。回滚所需的手机网络地址只短暂存在于受限操作状态文件，该文件在删除临时路由后已删除，不进入诊断日志或源码。
## 行情搜索弹窗入口发布（2026-12-01，北京时间）

源码 **`5f36190`** 已推送 GitHub `codex/integrated-ios`。Web 静态版本 **`trade-web-20261201-market-search-5f36190`** 已原子部署到 **47.80.22.243（首尔服务器）**。发布前后端版本保持 `integrated-quick-8abc603`，未切换数据库、Redis 或交易服务。IP 与 `ba.wow211.com` 两个入口的五项静态资源 SHA-256 和健康检查均通过。

本地浏览器回归确认行情栏移除“添加自选”，点击“搜索交易对”打开自选搜索弹窗，输入 ETH 后结果只显示 ETH/USDT，点击币种名称关闭弹窗并切换选中 K 线。旧 Web 版本 `trade-web-20261130-drawer-bottom-e07330c` 保留回退。

## 翻多回踩EMA144 放宽发布（2026-12-01，北京时间）

## 翻转后 EMA144 接触发布（2026-12-04，北京时间）

源码提交 **`751a9aa`** 已推送 GitHub `codex/integrated-ios`。日本信号端 **8.216.45.0（日本服务器）** 发布为 `integrated-signal-751a9aa`，复用已有 `PatternSignal` 表，没有新增迁移；首尔后端 **47.80.22.243（首尔服务器）** 发布为 `integrated-quick-751a9aa`，数据库、迁移和调度器健康检查通过。

Web 静态版本 **`trade-web-20261204-ema144-touch-751a9aa`** 已原子切换到 **47.80.22.243（首尔服务器）**，前端资源哈希与本地构建一致。首尔反代 15m 列表返回 `st-ema144-touch` 的多空记录，1h 列表返回该类型 0 条；`/integrated/v1/health` 的 database、migrations、scheduler 均为 true。发布前通过日本信号模块 80 项、首尔 Web 后端 23 项、Web `npm test`、生产构建、`makemigrations --check --dry-run` 和 `git diff --check`。未执行真实交易。

源码 **`5c28919`** 已推送 GitHub `codex/integrated-ios`。按用户拍板去掉长下影门槛（实体或影线触及 EMA144 即可）、显示名改为「翻多回踩EMA144」、规则版本提升到 `2`，信号类型 ID `st-ema-wick-pullback` 与上报的 `lower_wick_range_ratio` 不变。

信号引擎部署到 **8.216.45.0（日本服务器）**：`quick_deploy_signal.py` 从干净提交归档，发布 **`integrated-signal-5c28919`**（上一版 `integrated-signal-63db17d`）。无新增迁移（`migrations: []`），MySQL/Redis 容器保留未替换，market/scheduler/api 切换后健康检查通过；规则版本提升后检查点按身份新建并从日本保留行情重放。

Web 静态版本 **`trade-web-20261201-signal-ema144-5c28919`** 已原子部署到 **47.80.22.243（首尔服务器）**，发布前后端版本保持 `integrated-quick-04cceb6`，未切换数据库、Redis 或交易服务。因并发会话同时在改信号通知相关文件，本次从 `5c28919` 的干净 detached worktree 构建 dist 并打包，避免半成品混入；旧 Web 版本 `trade-web-20261201-star-to-end-db21da2` 保留回退。

验收：`ba.wow211.com` 入口返回新 bundle `index-UegWopdx.js`／`index-CfRBTx38.css`；经首尔反代 `/integrated/v1/signal/list` 读取日本结果，15m 命中 BTCDOMUSDT 记录 `rule_version=2`、名称「翻多回踩EMA144」、参数仅 `supertrendLookback／emaCrossLookback／emaSlopeLookback／maxEmaSpreadRangeRatio` 四项（无 `minLowerWick*`），与新前端契约一致。本地后端 `signal_engine` 73 项、前端契约与 `tsc`／构建均通过。规则与样本见[信号](signals-and-notifications.md#第二信号翻多回踩ema1442026-11-302026-12-01-放宽)。

## 翻转后 EMA144 接触修复发布（2026-12-04，北京时间）

源码提交 **`4fd6294`**（本地产出，未推送）。根因：`st-ema144-touch` 原要求完整三线排列（多头 `EMA21 > EMA55 > EMA144`、空头反向），隐含 `EMA55` 越过 `EMA144`，但 Supertrend 翻转初期慢线 144 落后、EMA55 常在 144 另一侧，与「翻转后第一根接触 EMA144」的时间窗自相矛盾，信号几乎全部漏识别。改为只要求 `EMA21` 带动 `EMA55` 且 `EMA21` 越过 `EMA144`（回踩未破位）与阴阳方向一致，`RULE_VERSION` 升 `2`，版本 1 记录不再读取；补两条回归测试（EMA55 在 144 下方/上方仍命中），本地 `signal_engine` 82 项测试通过。

日本信号端 **8.216.45.0（日本服务器）** 经 `quick_deploy_signal.py` 从干净提交归档，发布 **`integrated-signal-4fd6294`**（上一版 `integrated-signal-751a9aa`）。无新增迁移（`migrations: []`），`manage.py check` 与 `makemigrations --check` 通过，MySQL/Redis 容器保留未替换，market/scheduler/api 切换后健康检查通过。

验收：日本本机调用 `/v1/signal/history?symbol=BTCUSDT&interval=15m` 触发全年重算，返回 19 条历史信号，其中 `st-ema144-touch` 11 条、全部 `rule_version=2` 且多空兼具，确认放宽后规则能正常识别信号；重算结果已写入 `PatternSignal`，前端「信号验证」历史溯源直接可用。未执行真实交易。

## 翻转后 EMA144 接触适配多周期（2026-12-04，北京时间）

源码提交 **`41dd688`**（已随 `f6a780a` 推送到 GitHub `codex/integrated-ios`）。根因：`st-ema144-touch` 原实现把周期写死为 15m，`detect_hits`／`scan_symbol`／`scan_interval`／`recent_records`／`history_scan` 均在入口对非 15m 提前返回，信号验证切 1h／4h 无信号。已参照 `macd_reversal` 的全周期通用逻辑去掉 `INTERVAL` 硬限制，规则在 15m／1h／4h／1d 通用；前端 `signals.ts` 去掉 `interval !== "15m"` 校验、`SignalConfiguration` 放开周期选择与文案，测试改为多周期命中（1h）。无迁移，规则版本保持 `2`（逻辑未变，仅扩周期）。

部署：日本信号端 **8.216.45.0（日本服务器）** 经干净 worktree 的 `quick_deploy_signal.py` 发布 **`integrated-signal-41dd688`**（上一版 `integrated-signal-4fd6294`），`migrations: []`，MySQL／Redis 未替换，五容器 healthy。这次因另一并发会话正在改前端 `KlineChart` 等文件、主工作树瞬时非空，改用 `git worktree` 独享干净 HEAD 打包，不触碰对方文件，部署后删除临时 worktree。前端 `signals.ts` 的周期校验放开已随首尔 **47.80.22.243（首尔服务器）** 的 `trade-web-20261204-trade-line-layer-f6a780a` 上线（该 release 的 JS `index-DzV98Rle.js`／CSS `index-BeBuXkbC.css` 与本地构建逐字节一致，源码即含 `41dd688`）。

验收：日本本机及经首尔反代 `https://ba.wow211.com/integrated/v1/signal/history?symbol=BTCUSDT&interval=1h` 均 HTTP 200，1h 命中 `st-ema144-touch` 16 条（`rule_version=2`、多空兼具）；日本本机 4h 命中 9 条、15m 命中 11 条。本地后端 `signal_engine` 82 项、前端 `npm test`／`tsc -b`／`npm run build` 通过。未执行真实交易。

## 翻转后 EMA144 接触去掉 K 线方向要求（2026-12-04，北京时间）

源码提交 **`77ad148`**。按用户要求去掉触发 K 线的「阳线／阴线」方向一致性要求：多空方向仍由 Supertrend 翻转决定，翻转后第一根触及 EMA144 的已收盘 K 线无论阴阳均触发。`RULE_VERSION` 升 `3`（版本 2 记录不再读取）；前端配置页描述同步改为「阴线阳线均可」（改动已提交并 `npm test`／`build` 通过，尚未单独部署首尔 Web，随下次前端发布落地）。无迁移。

部署：日本信号端 **8.216.45.0（日本服务器）** 经 `quick_deploy_signal.py` 发布 **`integrated-signal-77ad148`**（上一版 `integrated-signal-41dd688`），`migrations: []`，MySQL／Redis 未替换，五容器 healthy。

验收：日本本机及经首尔反代 `https://ba.wow211.com/integrated/v1/signal/history?symbol=BTCUSDT&interval=1h` 均 HTTP 200、只返回 `rule_version=3` 记录；去方向后 BTCUSDT 15m／1h／4h 分别命中 `st-ema144-touch` 18／21／11 条（版本 2 时为 11／16／9 条），多空兼具。后端 `signal_engine` 84 项、前端 `npm test`／`build` 通过。未执行真实交易。

## 多周期同步修复与良/优自动观察发布（2026-12-04，北京时间）

源码提交 **`b7b2f8e`**。① 修复账户设置同步误拦：`web/validation.py` 原本对 `st-ema144-touch` 强制只允许 15m，用户把该信号设为 1h/4h 后同步报「翻转后 EMA144 接触只支持 15m」；删除该限制，`web` 测试改为断言多周期通过。② 带「良」/「优」评级的信号（跨类型，当前由 MACD 反转产出）在信号页加载后自动星标加入「观察列表」，无需手动添加；新增 `premiumSignalIdentities` 纯函数与契约测试。

同源部署（三处均为 `b7b2f8e`）：首尔 **47.80.22.243（首尔服务器）** 后端 `quick_deploy.py` 发布 **`integrated-quick-b7b2f8e`**（四应用 healthy，`/integrated/v1/health` database／migrations／scheduler 全 true，无迁移、不备份、基础设施未替换）；前端 Web 发布 **`trade-web-20261204-grade-watch-b7b2f8e`**（双锁＋逐文件哈希＋`nginx -t`＋`os.replace` 原子切换，`expectedPrevious` 为 tp-drag、`expectedBackend` 为 integrated-quick-b7b2f8e 且守卫匹配；双入口 `ba.wow211.com` 与 `47.80.22.243` 均返回 `index-DevLsbK0.js`）。日本 **8.216.45.0（日本服务器）** 同步发布 **`integrated-signal-b7b2f8e`**（上一版 `integrated-signal-77ad148`，信号逻辑不变，`migrations: []`，五容器 healthy）。

验证：Web 测试 23 项、后端 `signal_engine` 84 项、前端 `npm test`／`tsc -b`／`build` 通过。未执行真实交易。

## K 线图上方交易按钮样式调整发布（2026-12-08，北京时间）

源码提交 **`b71075d`**。调整 `frontend/trade-web` 中 K 线图工具栏「交易」按钮（`.chart-trade-toggle`）视觉状态：未点开时使用浅绿色底填充配绿色文字（深色模式 `var(--green)` 16% 底＋`var(--green)` 字，浅色模式 `var(--action-bg)` 12% 底＋`var(--action-bg)` 字）；点击打开后切换为与上方主导航选中状态（`.nav-item.active`）完全一致的深绿色实心填充（`background: var(--action-bg)`，`color: var(--action-text)`），并移除 `kline-chart.css` 对浅色激活态文字颜色的覆盖以保证对比度。

部署与验收：已推送 GitHub `codex/integrated-ios`，静态版本 **`trade-web-20261208-trade-toggle-b71075d`** 已原子部署到 **47.80.22.243（首尔服务器）**（上一版 `trade-web-20261208-stoch-2d2fcce` 保留回退）。`frontend/trade-web` 的 `npm test`、`npm run build`、`nginx -t` 及 `/integrated/v1/health` 通过；`ba.wow211.com` 与 `47.80.22.243` 双入口 `/integrated/market/` 的 `index.html`、`index-C4QzlMsT.css`、`index-BblzVhxX.js` SHA-256 与本地构建逐字节一致。未执行真实交易。

## 一键保本交互与止盈覆盖提示发布（2026-12-08，北京时间）

源码提交 **`b755940`**（并随同源前端 **`607007e`** 推送到 GitHub `codex/integrated-ios`）。① 后端 [views.py](file:///Users/apple/work/TradeTools-Binance-iOS/server/positions/views.py) 在 `/v1/position/list` 增加 `manual_take_profit_source`（识别 `clientAlgoId` 及 `TradeOperationLog` 中的保本止盈 `bet` 与手动止盈 `mtp`）和 `break_even_set` 字段，零数据库表结构变更。② Web 前端 [PositionsDock.tsx](file:///Users/apple/work/TradeTools-Binance-iOS/frontend/trade-web/src/PositionsDock.tsx) 将保本弹窗改为「点选选项 + 点击确定执行」；已设置保本的持仓显示「已设置保本」，点击弹窗展示「已挂止损单：价格（盈亏）」与「已挂止盈单：价格（盈亏）」；当由一键保本挂了止盈单后再点击「设置止盈」，弹窗上方展示保本止盈信息及覆盖提示。

部署与验收：首尔 **47.80.22.243（首尔服务器）** 后端通过干净 worktree 发布 **`integrated-quick-b755940`**（`/integrated/v1/health` database／migrations／scheduler 全 true，无迁移、未替换基础设施）；Web 前端已包含在最新同源版本 **`seoul-20261208205251`**（`ba.wow211.com` 与 `47.80.22.243` 双入口返回 `index-CCsFfE3p.js` / `index-BGqjXFx5.css`）。本地 `frontend/trade-web` `npm test`、`npm run build` 及隔离 SQLite `positions.tests` 85 项通过。未执行真实交易。

## 统一加减仓止损收紧、锁忙补跑与放开手动/策略单保本发布（2026-12-08，北京时间）

源码提交 **`cf37219`**（已推送 GitHub `codex/integrated-ios`）。① 经只读排查 **47.80.22.243（首尔服务器）** 历史订单，确认此前 200U 止损加仓后亏 325U 的订单（ID=60 OGUSDT、ID=11 ETHUSDT）均为平台单（`origin=web`），根因是 `_reconcile_single_order_protection` 加仓后只替换数量未按止损额度重算收紧止损价；现已统一平台单与手动仓规则：仓位缩小时不重算止损价仅同步数量，仓位增大时按开仓时 `stop_loss_amount`＋最新均价＋最新总仓位重算止损价并只收紧不放宽，超额亏损统一触发紧急市价退出。② 保持 10 秒巡检周期不变，新增 `schedule_protection_retry`（锁忙跳过后 2 秒补跑一次）。③ 放开手动仓及绑定自动止盈策略单的一键保本：手动仓浮盈走 `move_external_stop_loss` 复用 `_protect` 幂等 journal，浮亏挂保本止盈单；策略单浮盈保留策略只移止损，浮亏前端弹窗提示并取消自动止盈策略后挂保本止盈单。

同源部署与验收：首尔 **47.80.22.243（首尔服务器）** 后端发布 **`integrated-quick-cf37219`**（`/integrated/v1/health` database／migrations／scheduler 全 true，无迁移、未替换基础设施），Web 静态版本发布 **`trade-web-20261208-unified-be-cf37219`**（`ba.wow211.com` 与 `47.80.22.243` 双入口 `/integrated/market/` 的 `index.html`、`index-BGqjXFx5.css`、`index-D3a9hHCC.js` SHA-256 与本地构建逐字节一致）。本地 `frontend/trade-web` `npm test`、`npm run build`、隔离 SQLite `positions.tests`＋`positions.test_external_api`＋`trading.test_external_positions` 158 项全通过。未执行真实交易。

## StochRSI 高低点与当前值虚线及圆角标签发布（2026-12-08，北京时间）

源码提交 **`658a47a`**（已推送 GitHub `codex/integrated-ios`）。在 [indicatorPanes.ts](file:///Users/apple/work/TradeTools-Binance-iOS/frontend/trade-web/src/lib/indicatorPanes.ts) 中新增 StochRSI 副图 overlay（`computeStochLevels`、`layoutStochLabels`、`attachStochLevels`）：为当前可视区内的最近高点（紫色虚线＋紫色圆角框）、最近低点（灰色虚线＋灰色圆角框）与当前数值（浅紫色虚线＋浅紫色圆角框）绘制向右延伸至右侧标尺条左侧的水平虚线与圆角数值框，具备纵向防重叠与视窗边界拦截（K 线右移时标签始终停在右侧数字标尺左侧）。

部署与验收：Web 静态版本 **`trade-web-20261208-stoch-levels-658a47a`** 已原子部署到 **47.80.22.243（首尔服务器）**，`nginx -t` 通过，`ba.wow211.com` 与 `47.80.22.243` 双入口 `/integrated/market/` 的 `index.html`、`index-BGqjXFx5.css`、`index-Dc8th3qy.js` SHA-256 与本地构建逐字节一致。本地 `frontend/trade-web` `npm test`（含新增 StochRSI 极值与标签防重叠测试）及 `npm run build` 通过。未执行真实交易。

## 独立分析记录模块发布（2026-12-08，北京时间）

源码提交 **`bd417e9`**（已推送 GitHub `codex/integrated-ios`）。在 `frontend/trade-web/src/analysisNotes/` 新建完全独立的分析记录模块（`analysisRecords.ts`、`AnalysisRecordsButton.tsx`、`analysis-records.css`），仅在 [App.tsx](file:///Users/apple/work/TradeTools-Binance-iOS/frontend/trade-web/src/App.tsx) 交易按钮左侧挂载 1 行入口，方便后期独立维护或删除：点击「分析」弹出记录列表框体，右上角点击「新增分析」弹出表单（币种下拉框、做多/做空、斐波那契测量预期、压力位/支撑位、止损位、预期止盈位），点「确定」保存并按账号作用域持久化到 `localStorage`，支持逐条删除。

部署与验收：Web 静态版本 **`trade-web-20261208-analysis-notes-bd417e9`** 已原子部署到 **47.80.22.243（首尔服务器）**，`nginx -t` 通过，`ba.wow211.com` 与 `47.80.22.243` 双入口 `/integrated/market/` 的 `index.html`、`index-C6AGlG3x.css`、`index-CIttk9R2.js` SHA-256 与本地构建逐字节一致。本地 `frontend/trade-web` `npm test`（含 `analysisRecords.test.ts`）与 `npm run build` 通过。未执行真实交易。

## 分析记录单币单条与 K 线右上角悬浮卡片发布（2026-12-08，北京时间）

源码提交 **`0605568`**（已推送 GitHub `codex/integrated-ios`）。升级 `frontend/trade-web/src/analysisNotes/` 独立模块：① `upsertAnalysisRecord` 改为每个币种只保留一条记录（同币种再次录入或编辑直接覆盖更新，并通过自定义事件在顶栏弹窗与 K 线图间实时同步）；② 抽出共享的录入/编辑弹窗 `AnalysisRecordFormModal.tsx`；③ 新增 `AnalysisChartOverlay.tsx` 挂载到 K 线图主图区右上角（自动避开右侧价格轴），默认只显示标题与 2 个按钮（下拉展开文字底框显示对应条目、编辑按钮打开同款录入编辑弹窗）。

部署与验收：Web 静态版本 **`trade-web-20261208-analysis-overlay-0605568`** 已原子部署到 **47.80.22.243（首尔服务器）**，`nginx -t` 通过，`ba.wow211.com` 与 `47.80.22.243` 双入口 `/integrated/market/` 的 `index.html`、`index-DBTDN4FX.css`、`index-CiHXl8x2.js` SHA-256 与本地构建逐字节一致。本地 `frontend/trade-web` `npm test` 与 `npm run build` 通过。未执行真实交易。
