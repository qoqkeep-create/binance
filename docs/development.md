# 开发与验证

> 本轮统一发布目标为 8.216.45.0（东京服务器）。生产切换进度及当前访问方式见 [东京迁移](operations.md#东京生产迁移2026-12-11)。下文按日期保留历史部署记录。

## Web StochRSI 与 MACD 移至右侧开仓模块下方（2026-12-25）

- Web（`frontend/trade-web`）：`npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-CTBhYHR1.js`、`index-BMlrONcz.css`）。

## Web StochRSI 与 MACD 概览拆分并联动副图开关（2026-12-25）

- Web（`frontend/trade-web`）：`npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-B-OWT4ee.js`、`index-2I8Nj6AY.css`）。

## 止损金额 30～50 必定可选、超过 50 按 20% 封顶（2026-12-25）

- 后端：`DB_ENGINE=sqlite DEBUG=true .venv/bin/python manage.py test accounts.test_fixed_stop_loss -v 2`（6/6 通过，覆盖权益 `200.00 USDT` 时 `can_update=True`、`maximum_amount=50`、`equity_max_amount=40.00`、提交 `51` 拒绝、提交 `50` 成功；权益 `2000.00` 时允许 `400` 拒绝 `400.01`；带单模式权益 `1500.00` 时允许 `300` 拒绝 `301`），`makemigrations --check --dry-run` 无新增迁移。
- Web（`frontend/trade-web`）：`npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-D4QiK3Iy.js`、`index-CBO1pL5C.css`）。

## 预估总手续费改用真实开仓手续费（2026-12-25）

- 后端：`DB_ENGINE=sqlite DEBUG=true .venv/bin/python manage.py test positions.test_effective_fee -v 2`（4/4 通过，覆盖已确认 Maker 手续费、部分平仓实时标记价平仓费、未确认/非 USDT 回退、明确 `0` 手续费），`makemigrations --check --dry-run` 无新增迁移。

## Web 时间周期选项与设置弹窗（2026-12-25）

- 在 `frontend/trade-web` 执行 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-yoWc5uEn.js`、`index-BtjegiG3.css`）。
- 已同步更新 [klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs) 与 [candleMerge.test.ts](frontend/trade-web/tests/candleMerge.test.ts) 覆盖 14 个数据库周期与设置面板接线。

## 止盈策略增量扫描 1m 最新成交价极值（2026-12-25）

- 后端：`makemigrations positions` 生成 `positions.0032_order_last_extreme_checked_open_time_and_more`；`makemigrations --check --dry-run` 无剩余未生成迁移。
- 测试：`trading.test_strategy_extreme_scan`（4/4 通过）、`trading.test_closed_cleanup`（4/4 通过），以及更新替身后的 5 个既有策略回归用例（共 9/9 通过）。此前全量 `trading.tests` 124 例中仅上述 5 个旧 `get_mark_price_candles` / `_get_current_extreme` 替身用例受口径切换影响，其余 119 例通过。

## 止损金额低于 10% 时允许保底 30 USDT 确认（2026-12-25）

- 后端：`DB_ENGINE=sqlite DEBUG=true .venv/bin/python manage.py test accounts.test_fixed_stop_loss -v 2`（6/6 通过，覆盖权益 `299.99 USDT` 时 `can_update=True`、`maximum_amount=30`、提交 `31` 拒绝、提交 `30` 成功保存），`makemigrations --check --dry-run` 无新增迁移。

## Web 与 iOS 当前价格线倒计时标签（2026-12-24）

- Web（`frontend/trade-web`）：`npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-CK4I3dRK.js`、`index-CBO1pL5C.css`）。
- iOS（本地）：`xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool -configuration Debug -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build` 构建成功（`** BUILD SUCCEEDED **`）。未上传 TestFlight，未实机测试。

## Web 练习模式切换周期保持时间对齐（2026-12-24）

在 `frontend/trade-web` 执行 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（[practiceSimulation.test.ts](frontend/trade-web/tests/practiceSimulation.test.ts) 新增 `15m ↔ 3m`、`15m ↔ 1h`、`15m → 5m`、`5m ↔ 3m`、`1h ↔ 1d` 与同周期共 12 组断言；构建产物：`index-BcnT-_Op.js`、`index-DMfXkWU3.css`）。

## 1H 排列回调信号收紧至 v3（2026-12-24）

- 后端：`DB_ENGINE=sqlite DEBUG=true SIGNAL_MODULE_ONLY=true .venv/bin/python manage.py test signal_engine.test_align_momentum -v 2`（3/3 通过），`makemigrations --check --dry-run` 无新增迁移。
- Web（`frontend/trade-web`）：`npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-BkrwXsje.js`、`index-DMfXkWU3.css`）。

## 1H 排列回调信号新增 EMA55/144 接触或接近 EMA144 条件（2026-12-24）

- 后端：`DB_ENGINE=sqlite DEBUG=true SIGNAL_MODULE_ONLY=true .venv/bin/python manage.py test signal_engine.test_align_momentum -v 2`（3/3 通过），`makemigrations --check --dry-run` 无新增迁移。
- Web（`frontend/trade-web`）：`npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-DRmw3bKQ.js`、`index-DMfXkWU3.css`）。

## 1H EMA 排列回调信号替换（2026-12-24）

后端：
- `DB_ENGINE=sqlite DEBUG=true SIGNAL_MODULE_ONLY=true .venv/bin/python manage.py test signal_engine.test_align_momentum -v 2`：3/3 通过。
- `DB_ENGINE=sqlite DEBUG=true .venv/bin/python manage.py makemigrations --check --dry-run`：无新增迁移。
- `DB_ENGINE=sqlite DEBUG=true .venv/bin/python manage.py test web mobile.test_signal_notifications`：54/54 通过（覆盖旧设置容错 `st-flip-ema55`、`align_symbols` 监控目标、退役规则与非 `1h` 周期过滤、APNs 过期与去重）。

Web（`frontend/trade-web`）：
- `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-DbbssPit.js`、`index-DMfXkWU3.css`、`sms-tritone-DD9VifGH.m4a`）。

## Web K 线完整区域显示（2026-12-23）

更新 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-CWul2HYH.js`、`index-DMfXkWU3.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## Web 信号提示音更换为经典三音短信提示音（2026-12-23）

新增 [sms-tritone.m4a](frontend/trade-web/src/assets/sms-tritone.m4a)，移除 `heaven.mp3` 与 `Heaven-LICENSE.txt`，更新 [useSignalChime.ts](frontend/trade-web/src/useSignalChime.ts)、[vite-env.d.ts](frontend/trade-web/src/vite-env.d.ts)、[staticAssets.test.mjs](frontend/trade-web/tests/staticAssets.test.mjs) 与 [chartAlerts.browser.cjs](frontend/trade-web/tests/chartAlerts.browser.cjs)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-ChuUHekB.js`、`index-DMfXkWU3.css`、`sms-tritone-DD9VifGH.m4a`；本机未安装 `playwright`，未在本机执行浏览器试听自动化测试）。

## Web K 线自动模式完整区域显示（2026-12-23）

更新 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-DEieIEi_.js`、`index-DMfXkWU3.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## Web K 线自动模式释放完整显示区域（2026-12-23）

更新 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-DEieIEi_.js`、`index-DMfXkWU3.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## 初始持仓更换止盈策略（2026-12-22）

更新 [views.py](server/positions/views.py)、新增单测 [test_strategy_switch.py](server/positions/test_strategy_switch.py)，更新 Web 端 [PositionsDock.tsx](frontend/trade-web/src/PositionsDock.tsx)、[tradeApi.ts](frontend/trade-web/src/lib/tradeApi.ts) 与 iOS 端 [USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift)。后端在隔离 SQLite 运行 `manage.py test positions.test_strategy_switch` 4 项全通过、`makemigrations --check --dry-run` 无新迁移；Web 执行 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全通过（产物：`index-BzFOrdvU.js`、`index-DMfXkWU3.css`）；iOS 执行 `xcodebuild build-for-testing` 通过（未上传 TestFlight）。

## iOS 持仓设置止盈与策略切换手动止盈（2026-12-22，本地）

更新 [USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift)，通过 `xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build-for-testing` 验证。改动保留本地，未推送仓库，未上传 TestFlight。

## Web 十字线右侧价格标签样式调整（2026-12-21）

更新 [kline-chart.css](frontend/trade-web/src/kline-chart.css) 与 [practice.css](frontend/trade-web/src/practice.css)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index--G5FAgNI.js`、`index-DMfXkWU3.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## iOS 登录界面接入确认码找回密码（2026-12-21，本地）

更新 [LoginView.swift](frontend/ios-app/TradeTool/Features/Auth/LoginView.swift)，通过 `xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build-for-testing` 验证。改动保留本地，未推送仓库，未上传 TestFlight。

## 登录界面找回密码功能（2026-12-21）

新增 [0011_passwordresetcode.py](server/users/migrations/0011_passwordresetcode.py)、[issue_password_reset_code.py](server/users/management/commands/issue_password_reset_code.py) 与单测 [test_password_reset_code.py](server/users/test_password_reset_code.py)，更新 [models.py](server/users/models.py)、[serializers.py](server/users/serializers.py)、[views.py](server/users/views.py)、[urls.py](server/users/urls.py)、[admin.py](server/users/admin.py)、[web/urls.py](server/web/urls.py) 以及 Web 端 [AccountDialog.tsx](frontend/trade-web/src/AccountDialog.tsx)、[account.ts](frontend/trade-web/src/lib/account.ts)、[account.css](frontend/trade-web/src/account.css)。后端在隔离 SQLite 执行 `manage.py test users` 31 项全通过、`makemigrations --check --dry-run` 无未生成迁移；前端在 `frontend/trade-web` 执行 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 全通过（产物：`index-BuK1MWvJ.js`、`index-CMzsBrSN.css`）。

## Web 练习模式恢复做多/做空测量工具原色（2026-12-21）

更新 [practice.css](frontend/trade-web/src/practice.css)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-BeGBIhON.js`、`index-CEAqNV36.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## Web 练习模式 K 线背景水印（2026-12-21）

更新 [PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx) 与 [practice.css](frontend/trade-web/src/practice.css)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-DZaAWDK_.js`、`index-C-lafgXb.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## 修复 Web K 线左滚补载串币污染缓存（2026-12-21）

更新 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[klineStore.ts](frontend/trade-web/src/lib/klineStore.ts) 与单测 [klineStore.test.ts](frontend/trade-web/tests/klineStore.test.ts)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-fC7aXwqr.js`、`index-DCacqr66.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## Web 练习模式橙红色主题（2026-12-21）

更新 [PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx) 与 [practice.css](frontend/trade-web/src/practice.css)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-Cdm6CjK4.js`、`index-DCacqr66.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## 后端 15m / 1h / 4h / 1d K 线保留扩展至 2 年（2026-12-21，本地）

更新 [service.py](server/market_stream/service.py)、[test_weekly_universe.py](server/market_stream/test_weekly_universe.py) 与 [test_deep_history_budget.py](server/market_stream/test_deep_history_budget.py)。在隔离 SQLite、LocMem 缓存及 `SHARED_SIGNAL_ENGINE=true` 下执行 `market_stream.test_weekly_universe`、`market_stream.test_deep_history_budget`、`market_stream.test_retention_boundaries`、`market_stream.test_deep_budget_fairness`、`market_stream.test_daily_ranges`、`market_stream.test_collection`、`signal_engine.test_history_jobs`，共 50 项（43 通过，7 跳过 MySQL/Redis 专测）；`makemigrations --check --dry-run` 无模型变更。改动保留本地，待用户指令推送后再同步部署至 `8.216.45.0（东京服务器）`。

## iOS 移动止损重算与标记线卡片防重叠（2026-12-21）

更新 [ChartOrderDrawingView.swift](frontend/ios-app/TradeTool/Features/Chart/ChartOrderDrawingView.swift)、[USDTTradingViews.swift](frontend/ios-app/TradeTool/Features/USDT/USDTTradingViews.swift) 与 [ChartEngineCoreTests.swift](frontend/ios-app/TradeToolTests/ChartEngineCoreTests.swift)。已通过 `xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build-for-testing`（`** TEST BUILD SUCCEEDED **`）。未上传 TestFlight，待用户确认后再推送仓库。

## Web StochRSI 右侧刻度改为原生格式 10.00 / 90.00（2026-12-21）

更新 [indicatorPanes.ts](frontend/trade-web/src/lib/indicatorPanes.ts) 与单测 [indicatorPanes.test.ts](frontend/trade-web/tests/indicatorPanes.test.ts)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-BDsRjHVX.js`、`index-BX_-Zrqx.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## Web StochRSI 右侧标签与 10–90 区间（2026-12-21）

更新 [indicatorPanes.ts](frontend/trade-web/src/lib/indicatorPanes.ts) 与单测 [indicatorPanes.test.ts](frontend/trade-web/tests/indicatorPanes.test.ts)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-DS4mTdNx.js`、`index-BX_-Zrqx.css`；本机未安装 `playwright`，未在本机执行浏览器视觉截图测试）。

## Web K 线本地持久化与增量同步（2026-12-20）

新增 [klineStore.ts](frontend/trade-web/src/lib/klineStore.ts) 与单测 [klineStore.test.ts](frontend/trade-web/tests/klineStore.test.ts)，更新 [klineCache.ts](frontend/trade-web/src/lib/klineCache.ts)、[MarketData.ts](frontend/trade-web/src/MarketData.ts)、[KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx)、[kline-chart.css](frontend/trade-web/src/kline-chart.css)、[klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs) 及 [run-analysis-tests.mjs](frontend/trade-web/tests/run-analysis-tests.mjs)。2026-12-21 补充新鲜度门控（`isCacheFreshForInstantPaint`）与 300ms 延迟同步/失败提示及对应单测。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（最新构建产物：`index-CUvE2yiv.js`、`index-BX_-Zrqx.css`；本机未安装 `playwright`，未在本机执行浏览器真实刷新与弱网交互测试）。

## Web 添加自选弹窗已选按钮悬停切换（2026-12-20）

更新 [MarketWatchlistDialog.tsx](frontend/trade-web/src/MarketWatchlistDialog.tsx)、[market-watchlist.css](frontend/trade-web/src/market-watchlist.css) 与 [klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-DT0Ks0IM.js`、`index-CYC90WOX.css`；本机未安装 `playwright`，未在本机执行浏览器悬停截图/交互测试）。

## Web 练习模式点击日期跳转时间点（2026-12-20）

更新 [practiceSimulation.ts](frontend/trade-web/src/lib/practiceSimulation.ts)、[PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx)、[practice.css](frontend/trade-web/src/practice.css)、[practiceSimulation.test.ts](frontend/trade-web/tests/practiceSimulation.test.ts) 与 [klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（最新构建产物：`index-mSS7oXtw.js`、`index-XdeegokF.css`；本机未安装 `playwright`，未在本机执行浏览器交互测试）。

## Web 练习模式播放条定位（2026-12-20）

更新 [practice.css](frontend/trade-web/src/practice.css) 与 [klineChart.test.mjs](frontend/trade-web/tests/klineChart.test.mjs)。在 `frontend/trade-web` 执行 `npm test`、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（构建产物：`index-T4gSWciT.js`、`index-D2OhE_0Y.css`；本机未安装 `playwright`，未在本机执行浏览器交互测试）。

## 前 100 合约 K 线全量维护（2026-12-20）

更新 [collection.py](server/market_stream/collection.py)、[signal_monitor.py](server/web/signal_monitor.py) 以及对应单测 [test_collection.py](server/market_stream/test_collection.py)、[test_public_market_klines.py](server/trading/test_public_market_klines.py)。在隔离 SQLite、LocMem 缓存及关闭外连的共享引擎模式下运行 `market_stream.tests`、`market_stream.test_collection`、`market_stream.test_symbol_catalog`、`market_stream.test_weekly_universe`、`market_stream.test_equity_perps`、`market_stream.test_diagnostics`、`market_stream.test_bitget`、`market_stream.test_daily_ranges`、`market_stream.test_deep_budget_fairness`、`market_stream.test_deep_history_budget`、`market_stream.test_fanout`、`market_stream.test_coordination`、`market_stream.test_retention_boundaries`、`web`、`mobile.test_signal_notifications`、`trading.test_public_market_klines`、`trading.test_snapshot_prewarm`，共 248 项通过 234 项、跳过 14 项（需要 MySQL 行锁或索引计数）；`makemigrations --check --dry-run` 无模型变更。本机未安装 `redis-server`，依赖 `MARKET_TEST_REDIS_BINARY` 的 `test_fast_path` / `test_history_lifecycle` 未在本地执行。已在 `8.216.45.0（东京服务器）` 部署 `integrated-quick-db6f3bd` 并确认订阅 `100` 个合约、生成 `1,400` 条全周期维护任务、健康检查通过。

## Web 练习（模拟合约交易）（2026-12-19）

新增 [practiceSimulation.ts](frontend/trade-web/src/lib/practiceSimulation.ts)、[PracticePage.tsx](frontend/trade-web/src/PracticePage.tsx)、[PracticeTradePanel.tsx](frontend/trade-web/src/PracticeTradePanel.tsx) 与 [PracticePositionsDock.tsx](frontend/trade-web/src/PracticePositionsDock.tsx)，并在 [KlineChart.tsx](frontend/trade-web/src/KlineChart.tsx) 增加受控 `replayCandles` 回放支持。在 `frontend/trade-web` 执行 `npm test`（含新增 `tests/practiceSimulation.test.ts` 与更新后的 `tests/klineChart.test.mjs`）、`npm run build` 及 `node tests/staticAssets.test.mjs` 全部通过（本机未安装 `playwright`，未在本机执行真实浏览器端交互测试）。

## iOS 内部信号列表适配四项现行规则（2026-12-18，本地）

更新 `USDTTrendSignalFeed`、`InternalSignalFilter`、`signalMarker`、`signalRuleGroups`、`--fixture-trend-signals` 夹具及 `ChartCalibrationUITests`，并在 `ServerSwitchingTests` 新增 `TrendSignalFeedTests`。本地验证：`TradeTool` 与 `TradeTool Chart Calibration` 两个 scheme 的 `xcodebuild build-for-testing`（generic iOS Simulator，`CODE_SIGNING_ALLOWED=NO`）及 `TradeTool Release`（generic iOS，`CODE_SIGNING_ALLOWED=NO`）均编译通过。由于本机 CoreSimulator 设备卡在启动阶段，未在模拟器上执行 `TrendSignalFeedTests` 与 UI 测试用例；真机实测与 TestFlight 分发仍待新包上传后确认。

## Web K 线首屏拉取与提前预加载（2026-12-18）

在 `frontend/trade-web` 执行 `npm test`、`npm run build` 和 `node tests/staticAssets.test.mjs` 全部通过（本机未安装 `playwright`，未在本机执行浏览器端实测）。

## Web 添加自选弹窗点击任意币种进入 K 线（2026-12-18）

在 `frontend/trade-web` 执行 `npm test`、`npm run build` 和 `node tests/staticAssets.test.mjs` 全部通过（本机未安装 `playwright`，未在本机执行浏览器端点击测试）。

## Web 币种分组管理三列布局（2026-12-17）

在 `frontend/trade-web` 执行 `npm test`、`npm run build` 和 `node tests/staticAssets.test.mjs` 全部通过。同步更新 `tests/signalGroups.browser.cjs` 断言三列结构、已添加币种列表移出、空状态及顶部标签区移除（本机未安装 `playwright`，未在本机执行浏览器脚本）。

## 紫色三角逐线间隔 10 根 K 线（2026-12-17）

在 `frontend/trade-web` 执行 `npm run build`、`npm test`、`node tests/staticAssets.test.mjs` 和 `SIGNAL_ALERTS=1 TOUCH_ALERTS=1 node tests/overview.browser.cjs`。另设 `EQUITIES=1` 覆盖美股，`THEME=light` 覆盖浅色。3m 连续出现 EMA55、EMA55、双线时，应只在第一根记录 55 和第三根记录 144，列表和弹卡对应，刷新后不重报。常规主图及提醒测试覆盖悬浮、跳转、去重、补发和其他三个规则。

隔离数据库运行 `signal_engine`、`mobile.test_signal_notifications` 及 Web 等关联测试，阻断外部网络。覆盖第 10 和第 11 根、同根双线、方向隔离、重启、行情修正、预热、候选推送、APNs 和 Echobell 模拟投递。BTCUSDT 1h 的 2,026 根固定样本在版本 2 有 66 条，按新规则独立筛选后有 35 条。每 120 根恢复一次 Python 检查点后结果一致。Web 全序列及 6 个带预热的窗口与后台逐条比对时间、方向、均线、价格和版本。另用 BTCUSDT、ETHUSDT 的 3m 和 5m 本地样本回放 14,784 根，Web 与 Python 检测器的 299 条结果一致，其中 41 次在同向 10 根内先后触发不同均线。短周期只做离线比对，没有扩展后台监控周期。

## Web 个人文字轮播和提醒跳转（2026-12-16）

隔离 SQLite 和内存缓存下运行 Django `manage.py test web --noinput`，49 项通过。校验旧文字与多条记录往返保存、替换和清空、异常类型、长度、账号隔离与版本冲突。个人设置沿用 JSON 字段，`makemigrations --check --dry-run` 无变化。

在 `frontend/trade-web` 运行 `npm run build`、`npm test` 和 `node tests/staticAssets.test.mjs`。浏览器复用下节模拟环境，运行 `CHART_NOTES=1 node tests/overview.browser.cjs` 检查旧记录、编辑和取消、输入法回车、长度、统一样式、740、900、1860 像素窗口内的弹窗和预览卡宽度、轮播顺序、无额外写入、刷新和清空。测试从实际显示的随机起点检查一整轮顺序及序号，设置 `REAL_TIME=1` 时三条记录在约 20、40、60 秒切换。刷新时指定随机数让第二条首先显示，随后更换随机数、模拟行情变化并切换 K 线周期，检查仍顺序滚到第三条且保存顺序不变。另用 `SIGNAL_ALERTS=1` 复测数字和美股，确认鼠标及回车切换标的和周期、信号标记、成功定位后仅关闭当前通知、试听及手动关闭不跳转。美股浅色场景从自选移除标的后再点击旧提醒。所有账户、行情、交易接口与推送流使用模拟数据。

## Web 主图新信号提醒（2026-12-16）

在 `frontend/trade-web` 执行 `npm run build`、`npm test`、`node tests/staticAssets.test.mjs`。使用原有 Chrome 测试，在 `node tests/overview.browser.cjs` 前加 `SIGNAL_ALERTS=1`。另设 `EQUITIES=1` 测试美股，`NO_GESTURE=1` 模拟首次打开没有交互的声音开启流程，`THEME=light` 使用浅色。

执行 `SIGNAL_ALERTS=1 ALERT_CATCH_UP=1 node tests/overview.browser.cjs`，分别在深、浅主题模拟打开及刷新网页、标签页隐藏和恢复、数字与美股页面切换。另加 `EQUITIES=1` 模拟美股 3m 和 5m 在后台触发，返回后一起补发。检查半小时边界、未读筛选、前台自动已读、后台不更新、刷新去重、未关闭卡片静默恢复、同刻多条、监控迟到、账号与市场隔离。常规 `node tests/overview.browser.cjs` 还检查两组说明在各周期左侧、整列高亮对齐及窄屏补发卡片关闭前后的柱值单行显示。

`tests/chartAlerts.browser.cjs` 使用模拟账号、监控分组、收盘行情及浏览器时钟。连续验证数字主图四次命中、另一个合约的监控空单、轮询与重发去重和市场切换。核对多绿空红、5 次通知、两层露边、展开与收起、滚动、逐条关闭、全部关闭、跨市场隔离和窄窗口避开指标。单条时确认没有右侧操作区，分别验证跳转和手动关闭使两条变为一条。记录浏览器的动画事件，比较宽屏和紧凑窗口内补位前后的卡片坐标及宽度。核对数字合约和美股通知距主图右侧价格轴 10 像素，下方预留 22 像素容纳露边，展开列表不侵入副图。确认新到通知从下方滑入，点击定位后原位淡出并向上补位，最后一张仅淡出，切回标签页无重复入场。浅色美股补发用例同时验证「减少动态效果」。模拟延迟返回 ETHUSDT 行情，检查加载期间保留提醒，定位后关闭。展开列表用回车打开旧提醒时核对最新一条的时间戳未变。美股在 15m 主图下检测 3m 和 5m 同批触发。用 AnalyserNode 测量浏览器音频输出峰值，验证 Heaven 每次播放约 2.01 秒、自然结束、播放期间重复试听不叠音，页面内仅下载一次。静态资源测试还核对带哈希的 MP3、许可文件、线上音频类型与缓存策略。此测试不判断设备扬声器实际音量，不发送系统推送或真实订单。

## Web 数字合约开仓校验（2026-12-16）

在 `frontend/trade-web` 运行 `npm run build`、`node tests/staticAssets.test.mjs` 和 `npm test`。单元测试覆盖EMA 单独命中、两项同时命中、55 与 144 顺序互换、均线重合、零分、四种 MACD 方向和跨零轴、StochRSI 20/80 边界、图表自定义指标参数、盘中更新、缺口、过期和不足 144 根。

Chrome 深浅主题使用 `tests/overview.browser.cjs`，拦截账户、交易、行情及 WebSocket。确认主图无交易计划。打开开仓信息校验后从主图切换 3m、5m、15m、1h、4h 和 1d，逐项比较 %K、%D、MACD 状态与右上角读数，检查评分方向保留、明细及外层得分同步。验证快速切换后的最终周期、手选周期不改变主图、取消时恢复已确认周期、面板关闭时已确认周期不变，以及通过市价和限价入口同步后的最终确认文字。模拟盘中行情后检查实时刷新。验证手选方向只显示一列分数及一条 EMA 结果。模拟 5m 做空总分 60 分，点击外层箭头重新查看，关闭弹窗后注入模拟行情验证分数实时变化。检查未填止损、方向和周期的确认与取消、评分与止损方向不符提示、市价、限价、Maker 等待、最终取消、成功后清空和交易参数。另设 `MANUAL_TP=1` 验证手动止盈和原止损，`EQUITIES=1` 验证美股页面。所有命令均为模拟。

## Web 顶部信号按钮和价格卡片（2026-12-16）

在 `frontend/trade-web` 运行 `npm run build`、`npm test` 和 `node tests/staticAssets.test.mjs`。Chrome 深浅主题使用模拟账户和拦截接口，检查「数字」「美股」和进入信号页后主导航按钮的文本均为「信号」，验证导航对齐及原信号交互。美股加载延迟 280 毫秒，逐帧比较切页前后价格卡片边界、标题字号和各行位置。另用相同示例文本和指针位置比对两市场的卡片截图。

## 美股补充清单和标的简介（2026-12-16）

隔离环境验证主榜去重、33 家公司与 12 只 ETF 补充清单、希捷代码映射、非清单 ETF 与停牌合约过滤、行情快照与实时批次的数据边界、超过 30 项的个人自选。共享环境运行 361 项，360 项通过、1 项跳过。独立信号环境 161 项，159 项通过、2 项跳过。没有新增迁移。

Web 执行 `npm run build`、`node tests/staticAssets.test.mjs`、`npm test`。Chrome 模拟登录及接口，深浅主题复测数字和美股页面，覆盖代码与中文搜索、添加反向 ETF、切换简介、默认 20 个、自选保存和显式清空、交易预览禁用及导航稳定性。

## Web 数字合约价格卡片与导航（2026-12-16）

隔离数据库和交易所替身下，共享环境运行 359 项，358 项通过、1 项跳过。独立信号环境运行 161 项，159 项通过、2 项跳过。检查行情快照与批量推送的高低价、成交额、Bitget 字段转换以及旧导航设置的兼容处理。没有新增迁移。

在 `frontend/trade-web` 执行 `npm run build`、`npm test`、`node tests/staticAssets.test.mjs`，以模拟账户和拦截接口运行 Chrome 深浅主题两市场回归。检查已移除导航的回退、初始行情与推送刷新、跨币种缺失字段、助手开关及交易面板恢复。1440 × 900 下默认市价表单和助手按钮可同时显示。未操作真实交易账户。

## Web 美股自选池与双标签（2026-12-16）

隔离数据库、Redis 和交易所替身下，共享环境 `web mobile.test_signal_notifications market_stream users mobile.tests api_bindings` 运行 357 项，356 项通过、1 项跳过。独立 `signal_engine` 161 项中 159 项通过、2 项跳过。跳过项需要数据库行锁或计数器能力。验证 ETF 与测试证券排除、BRKB 代码对应、无效市值、前 30 边界、旧排名缓存收缩和下架过滤、不完整快照保护、行情池外请求与推送隔离、显式清空自选。没有新增迁移。

在 `frontend/trade-web` 执行 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs` 和 Chrome 深浅主题回归。原数字合约场景和 `EQUITIES=1` 使用模拟账户与拦截接口，覆盖导航、左侧双标签、30 个候选及默认 20 个自选、快速增删后刷新、空列表、四种信号、独立星标与禁用的交易区。在 960、1120、1190、1440 像素宽度下延迟美股行情响应 280 毫秒，从「数字」点击「美股」到图表加载完成逐帧检查所有导航按钮，两种主题各次最大位移和尺寸变化均为 0 像素。未对真实交易账户发起操作。

## Web 美股永续（2026-12-16）

隔离 SQLite、临时 Redis、禁用外部网络，检查迁移并在共享模式运行 `web mobile.test_signal_notifications market_stream users mobile.tests api_bindings`，352 项中 351 项通过、1 项跳过。独立信号模式的 `signal_engine` 共 161 项，159 项通过、2 项跳过。跳过项需要数据库计数器或行锁能力。新用例覆盖目录隔离、只读鉴权、时间边界、缓存、过时报价过滤、偏好合并、Redis 动态订阅与收盘序号。

在 `frontend/trade-web` 运行 `npm test`、`npm run build`、`node tests/staticAssets.test.mjs`。Chrome 运行 `tests/overview.browser.cjs` 的原行情与 `EQUITIES=1` 两组场景，均验证深浅主题。测试拦截业务接口和 WebSocket，以模拟账户验证美股页首屏每周期一份快照、实时行情更新、四种信号和定位、搜索与星标、切页后记住合约与周期。直接进入美股页时检查没有交易、持仓、币种行情请求。未对真实账户下单。

## ST6 翻转首触 EMA55（2026-12-15）

在隔离 SQLite、独立 Redis 和禁止外连的进程中检查迁移并运行 `signal_engine`。161 项中 159 项通过，2 项需要 MySQL 计数器或行锁支持而跳过。共享模式下运行 `web mobile.test_signal_notifications market_stream.test_collection market_stream.test_fast_path users mobile.tests api_bindings`，183 项通过。覆盖首触去重、翻转当根、反向重置、连续与缺失 K 线、跨页恢复、预热、实时扫描、历史归档、独立监控分组及通知边界。未发送真实测试通知或交易指令。

在 `frontend/trade-web` 运行 `npm test`、`npm run build` 和 `node tests/staticAssets.test.mjs`。Chrome 通过 `tests/overview.browser.cjs` 拦截业务接口和行情流，分别用深浅主题验证 3m、5m 的规则、方向、悬浮卡片、周期筛选、显隐、切周期和 930px 窄窗口。用从 8.216.45.0（东京服务器）只读取得的 BTCUSDT、ETHUSDT 共 14,804 根 3m 和 5m 已收盘 K 线，在本地独立执行 Web 检测与 Python 检测。两端的 100 条记录逐条匹配，包括翻转时间、触发时间、方向和完整精度 EMA55。

## 持仓手动止盈与主图周期高亮（2026-12-15）

后端使用隔离 SQLite、内存缓存、交易所替身和禁止外部网络的测试进程。共享模式运行 `manage.py test positions trading mobile web common --noinput`，1,069 项通过。随后补充持久化回滚和锁内复查用例，按 `take_profit`、`position_list`、`break_even`、`protection`、`strategy` 和 `reconcile_open_orders` 筛选重跑 `positions trading`，106 项通过。覆盖多空、剩余仓位、价格校验、确认超时、撤销部分失败、保留止损、旧数据中重复编号和持仓状态并发变化。系统检查与迁移检查通过，未修改模型。

在 `frontend/trade-web` 执行 `npm test`、`npm run build` 与 `node tests/staticAssets.test.mjs`。用 Chrome 深浅主题分别运行 `tests/overview.browser.cjs` 和 `MANUAL_TP=1` 模式。检查六个周期的高亮范围、圆角和无描边、日线数值、收起展开及切币，在常规和窄窗口核对两段高亮的左右留白与各组首末行对齐，确认 MACD 标题、说明图标和参数整行无底色，验证确认前无提交、拒单可重试、成功后止损不变、策略已停及撤单待核对提示。浏览器脚本拦截业务接口和行情，不使用真实账户、委托或资金。

## 日线双触（2026-12-15）

使用隔离 SQLite、内存缓存、临时 Redis 与交易所替身。独立信号模式 `signal_engine` 共 156 项，154 项通过，2 项依赖 MySQL 的检查跳过。共享模式 `web mobile.test_signal_notifications market_stream.test_collection market_stream.test_fast_path users mobile.tests api_bindings` 共 182 项通过。两种模式迁移检查均无变更。测试覆盖同根双触、影线边界、方向、未收盘过滤、游标恢复、日线归档、监控分组和通知去重。

Web 执行 `npm test`、`npm run build` 与 `node tests/staticAssets.test.mjs`。Chrome 运行 `tests/overview.browser.cjs`，使用模拟账户和行情在浅色主题验证做多，在深色主题验证做空。覆盖三角叠放、悬浮卡片、显隐、列表、单币验证和非日线不显示，未提交真实交易或测试通知。

只读提取 8.216.45.0（东京服务器）保存的 BTCUSDT、ETHUSDT 已收盘日 K 各 730 根。Web 与 Python 分别重放，BTCUSDT 9 多 1 空、ETHUSDT 4 多 3 空，共 17 条。触发时间、方向逐条一致。

## iOS 续期与网络恢复（2026-12-15）

关闭 dotenv 和外部网络，使用 SQLite 测试数据库、内存缓存和交易所替身。开启 Secure Cookie 后运行 `manage.py test web users mobile.tests api_bindings market_stream.test_fast_path.BrowserWebSocketAuthTests --noinput`，143 项通过。关闭 Secure Cookie 后单独复测 `web.test_sessions`，10 项通过。覆盖 iOS 登录、注册、连续轮换和退出，Web 会话带 iOS 请求头、鸿蒙和原有单账号迁移。核对访问凭证签发与到期相差 7,200 秒或 900 秒，续期凭证仍为 14 天。用签发的令牌调用 `/api/auth/me` 与原生 WebSocket 鉴权函数，核对身份和到期时间。`makemigrations --check --dry-run` 未发现模型漂移。

模拟器使用受控网络路径、URLProtocol 和本机 WebSocket 对端。`NetworkRecoveryTests` 与 `HTTPNetworkRecoveryTests` 共 25 项通过，覆盖临期判断、握手前续期、并发读取共用一次轮换、首次超时后重试、第二次失败后停止、切换账号和交易写入隔离。图表测试另用受控快照模拟断网和慢握手。

首轮无签名的模拟器测试在 Keychain 读写时报 `-34018`。改用项目规定的临时签名后，iPhone 17 模拟器（iOS 27.2）的 `TradeToolTests` 全量 540 项通过，含 Keychain 读写。通用 iOS Release 无签名构建通过，产物的 `API_BASE_URL` 为 `https://ba.wow211.com/integrated/`。本地验证不覆盖 TestFlight 和实机网络。真机验收时应在后台停留至访问凭证过期，回到前台并切换蜂窝与 Wi-Fi，检查延迟、K 线和实时订阅恢复。测试不提交真实订单或资金操作。

## 紫色三角的三线排列（2026-12-15）

在 `frontend/trade-web` 运行 `npm test`、`npm run build` 和 `node tests/staticAssets.test.mjs`。用 `tests/overview.browser.cjs` 在 Chrome 深浅主题检查触线规则说明、紫色三角悬浮卡片及同根蓝色三角的独立展示。单元测试覆盖多空镜像、EMA55 与任一端重合、三线未按顺序排列、动量条件不符及重复标记。

对仓库 `server/signal_engine/fixtures/japan-btcusdt-1h-20261019.json.gz` 的 2,026 根 K 线分别运行 Web 的 `detectChartSignals` 和 Python 的 `Ema55TouchDetector`。66 条触线记录的时间、方向和排列判断逐项一致。其中 28 条多头排列、16 条空头排列，其余 22 条保持原有信号。

## Web 静态资源压缩（2026-12-15）

在 `frontend/trade-web` 运行 `npm test`、`npm run build` 和 `node tests/staticAssets.test.mjs`。Vite 为带内容哈希的 JS 和 CSS 同时生成原件和 `.gz`，发布时保留完整 `dist/`。测试逐个解压比对，检查 Web 共用的 180 × 180 PNG。更换图标时用原始设计稿导出小图，避免重复缩放已压缩的小图。深浅主题按下文主图回归方法验证。

8.216.45.0（东京服务器）的 Nginx 需要 `http_gzip_static_module`。发布后运行 `node tests/staticAssets.test.mjs https://ba.wow211.com/integrated/market/`，再以 `https://8.216.45.0/integrated/market/` 复测。分别请求 gzip 和 identity，检查编码、传输大小、内容一致性、`Vary` 和长缓存。共用图标缓存一天，入口 HTML 和固定文件名的通知脚本仍需重新验证缓存。交易计划页使用动态 gzip，接口与 WebSocket 不在静态资源规则内。

## Web 当前持仓入场标记（2026-12-15）

在 `frontend/trade-web` 运行 `npm test` 和 `npm run build`。覆盖持仓方向和有效数量、时区与时间戳、周期边界、缺失 K 线、占位数据、价格标签和同侧叠加三角避让。

启动 `npm run preview -- --host 127.0.0.1 --port 5275 --strictPort`，在可加载 Playwright 的环境中运行 `ENTRY_MARKERS=1 THEME=dark node tests/overview.browser.cjs http://127.0.0.1:5275/`，浅色改为 `THEME=light`。使用模拟持仓检查 B/S 颜色和尺寸，移动十字线核对缩放前后和 15m 切换到 5m 后的开仓时间，切换币种、持仓归零和删除后确认标记消失。去掉 `ENTRY_MARKERS` 复跑主图回归。测试拦截交易接口，不操作真实仓位。

## Web 信号列表整行高亮（2026-12-15）

在 `frontend/trade-web` 运行 `npm test`、`npm run build` 和下文的 `tests/overview.browser.cjs`。用 Chrome 深浅主题检查「行情 → 信号」中鼠标从规则名称移动到 K 线图标、从信号内容移动到星标和图表操作时，整行背景保持一致。覆盖已选和未选规则，确认图表开关和列表筛选仍能独立操作。在「信号 → 实时配置」检查每条规则只有一个全宽按钮，悬停两端高亮一致，点击左侧只切换配置。

## Web 币种分组管理（2026-12-15）

在 `frontend/trade-web` 运行 `npm test`、`npm run build` 和 `npm run preview -- --host 127.0.0.1 --port 5208 --strictPort`。在可加载 Playwright 的环境中运行 `node tests/signalGroups.browser.cjs http://127.0.0.1:5208/`，默认使用 Chrome 浅色主题。设置 `BROWSER=webkit` 可换用 WebKit，设置 `THEME=dark` 可验证深色主题。

脚本模拟账号、分组、行情、接口与 WebSocket。在 1280×800、900×560、390×844、600×375 四种视口中，从 18 个已选币种开始，检查搜索单条或无结果、滚到末行、切换空分组、增删币种、校验错误及关闭。比较「确定」的位置，并检查底栏、列表、标签和搜索框的边界。

## iOS 安装或更新后的首次启动（2026-12-15）

在 iOS 27.2 的独立 iPhone 17 模拟器运行 `TradeTool` 方案。复现用例在 `HTTPNetworkRecoveryTests`，通过本地 URLProtocol 拦截请求。将 `testFirstSessionPreparationKeepsScheduledLaunchReadButSwitchRetiresIt` 加到 `e68ab85` 的隔离副本，先调度主界面的首次账号初始化，再让登录读取进入 URLSession。旧版触发 `NSGenericException`（`Task created in a session that has been invalidated`），进程收到 SIGABRT。异常栈中的 `APIReadRecovery.data`、`APIClient.swift:123` 和 CFNetwork 创建任务的调用与 12 月 14 日的模拟器报告一致。

`1baac9c` 已让读取层等被取消的请求退出后再关闭网络会话，同一用例在本次修正前仍报 `CancellationError`。修正后，首次与重复准备同一账号共发送一次校验，切换账号或服务地址会淘汰旧请求。`testForegroundRecoveryWhileLaunchReadIsBeingScheduled` 还覆盖了前台恢复与请求创建同时发生的情况。

安装验证采用下文的本地双账号替身。分别测试清空测试设备登录记录后安装、用旧版钥匙串实现写入本地账号后覆盖安装、保留登录再次覆盖安装。每次安装后只启动一次，观察进程至少 15 秒并核对画面，依次显示登录页、行情页、行情页。仅在隔离启动测试中用 `-selectedAPIOrigin` 指定本地地址，运行完整单测时移除这个参数，避免覆盖服务地址持久化断言。

首次加载不能跳过整个清理流程。`0289e2c` 中的 `SharedLoadingHandoffTests.testIdentityChangeReleasesProfileWaitersAndClearsProgress` 会卡在等待共享刷新的步骤。最终把页面状态清理与使旧账号的网络读取失效拆开，保留首次加载的页面清理。这个用例、两个启动回归和一项首轮超时的 K 线缓存校准用例各重复 5 次，20 次均通过。

最终 iOS 源码为 `ab6fd8f`。在相同源码下重跑完整 `TradeToolTests`，534 项通过，0 失败，包含此前一次未在固定等待时间内完成的弹窗关闭测试。隔离双账号界面测试曾被系统保存密码弹窗遮挡，重新安装复测通过，核对了账号、余额和重启后的当前身份。通用 iOS 设备无签名 Release 的 App 和 PositionLiveWidget 构建通过。以上仅为本地测试，不包含 TestFlight 分发和用户手机验收。

## Web 主图划线优先级（2026-12-15）

在 `frontend/trade-web` 运行 `npm test` 和 `npm run build`。使用下文的 `tests/overview.browser.cjs` 对构建产物做深浅主题 Chrome 回归。模拟账号、行情、交易接口和 WebSocket，通过工具栏及主图鼠标操作验证横竖线交叉、斐波那契两次落在已有线条上、色带内新增横线、在测量框边缘开始反向测量。检查删除新图形保留原图，画完和按 Esc 取消后恢复选中与拖动。

## Web 主图支撑和压力区间（2026-12-15）

在 `frontend/trade-web` 运行 `npm test` 和 `npm run build`。用下文的 `tests/overview.browser.cjs` 脚本对构建产物运行深浅主题 Chrome 回归。使用模拟账号、接口、行情和 WebSocket，检查色带起点和上下位置、右侧价格标签、说明弹窗每个区间独立一行、眼睛开关、拖回确认前、恢复自动视图、切换周期、930 至 1920 像素的布局和原有信号功能。普通测试不接入真实交易。

- 浏览器读取画布绘制记录，检查本周期浅色带不超过 3 个 CSS 像素、上一级深色带不超过 5 个 CSS 像素。核对细虚线和细实线分别穿过色带中心，说明弹窗保留完整价格区间。另以 BTCUSDT 的 15m 和 1h 历史样本在设备像素比 1.25 和 2 下核对色带限高及描边与物理像素对齐。
- 浏览器用同一组多拐点数据逐档检查 3m → 5m → 15m → 1h → 4h → 1d → 1w 的六对组合。核对两个周期各 3 个支撑和 3 个压力、浅深填充、宽屏右侧 12 个独立价格与次数、弹窗分组、窄窗布局和回看时两个周期分别确认。
- `tests/priceZones.test.ts` 覆盖高低点对称性、等高等低、波动率缩放、独立测试间隔、固定范围、收线判定、影线、连续和单根突破、失效、缺口、同侧前三个区间排序和替补、3m 对齐 5m 的收盘边界及周一 UTC 周线。
- `tests/priceZoneReplay.test.mjs` 读取仓库 `server/signal_engine/fixtures/japan-btcusdt-1h-20261019.json.gz`。逐根截断输入并重新计算，与完整序列中保存的对应时点比较。2,026 根全部一致，729 根同时有互不重叠的支撑和压力。
- 另使用本地 BTCUSDT 历史样本的 15m、1h、4h、1d 序列各 3,119、3,029、2,189、364 根做同一逐根检查，8,701 个时点一致。至少一侧达到 3 个有效区间的时点数依次为 622、711、565、34。样本周期和时段有重合，未将其视为独立交易或用于估计胜率。另核对 15m 和 1h 历史数据在深浅主题中的图表位置。

## Web 行情主图信号（2026-12-14）

下面的 Chrome 脚本另检查说明按钮在眼睛左侧，主图点击后只显示对应信号，侧栏入口保留全部信号。核对实体双线穿越、影线触及、StochRSI 阈值与 MACD 零轴条件。覆盖信号隐藏时查看说明、930 像素窄窗口、关闭按钮、Esc 和点击弹窗外部，核验查看说明不改变标记状态。

信号悬停与侧栏联动的回归覆盖六周期多空、单根双命中、同源去重、按收盘时间排序、跨周期和跨合约隔离、隐藏整类与取消单条。浏览器脚本还检查无接口命中时主图信号进入列表、星标与周期筛选、切换周期后旧标记清空、信号重叠时分别命中、移开关闭、深浅两色及 930 至 1920 像素的十种桌面宽度。检查报价下方两条信号在左上角纵向排列，标题无外框且图标为圆角方形。验证移入单行、移出、键盘切换焦点及空格操作时的按钮显隐，悬停时标题位置不变且十字线收起。确认 StochRSI、MACD 位于右上角且不遮挡样本的两个三角。另验证规则左侧方形按钮可用鼠标、空格和回车操作，添加状态与名称筛选、眼睛显隐相互独立。检查浮字内容、快速切换、自动消失、全部移除后不留恢复按钮，以及 Web 不显示或轮询外部信号。另用 BTCUSDT 小时线样本复查上影线、下影线只触及 EMA144 的多空卡片，以模拟单币验证及归档检查 19.99 和 80.01 在阈值附近的显示。

在 `frontend/trade-web` 运行 `npm test` 和 `npm run build`，用 Playwright 和 Chrome 执行 `node tests/overview.browser.cjs http://127.0.0.1:5173/`。设置 `THEME=light` 可校验浅色，`SHOTS` 可指定截图目录。测试模拟账号、接口、行情与 WebSocket。覆盖六周期多空、收线边界、缺口、重叠三角、重复定位、眼睛、移除和按规则重新显示、切币与切周期清空、指标面板收起和展开。

本地验证通过。仓库 BTCUSDT 1h 的 2,026 根样本和三个各 300 根、另附 720 根预热的窗口与 Python 两种检测器逐条对比，时间、方向和价格一致。全样本共 13 个蓝色、66 个紫色标记。

## iOS 多账号登录（2026-12-14）

在 iPhone 17 模拟器上，`TradeTool` 方案下的 `SavedLoginTests`、`ServerSwitchingTests`、`NativeIntegrationTests`、`NetworkRecoveryTests` 和 `HTTPNetworkRecoveryTests` 共 37 项通过。覆盖旧钥匙串升级、按账号续期、错误身份与过期处理、切换和交易写入互斥、旧读取取消与网络恢复。

`TradeTool Chart Calibration` 方案的 `WebParityUITests` 通过 4 项界面测试，覆盖新增账号、注册入口、取消删除、原退出和找回密码入口，以及完整的双账号切换流程。重启前后都要核对账号和余额，移除第二个账号后第一个仍可使用。仅做模拟器验证，没有实机或 TestFlight 验收。

复测 `testIsolatedAccountSwitchAndRelaunch` 时使用空白测试模拟器，给本地进程与 UI 测试进程配置相同的一次性测试密码环境变量 `INTEGRATION_LOCAL_SWITCH_PASSWORD`。在仓库根目录运行 `server/.venv/bin/python -B frontend/ios-app/scripts/fixtures/saved_logins.py`，看到就绪提示后启动该用例。测试只连接 `127.0.0.1:8787`。Django 认证使用内存 SQLite 和两个虚构账号，根据访问令牌返回 1250 或 2350 的模拟余额。行情和推送均用替身，拒绝交易写入及外部连接。未提供测试密码时该用例跳过。

## Web 主图指标面板（2026-12-14）

在 `frontend/trade-web` 运行 `npm test` 和 `npm run build`。提供 Playwright 和本机 Chrome 后，运行 `node tests/overview.browser.cjs http://127.0.0.1:5173/`。脚本拦截业务接口、行情和 WebSocket，检查鼠标经过时透明度不变、两处说明、收起标题与单行高度、切换交易对和回车展开。Chrome、WebKit 本地通过，Chrome 也通过线上静态资源复测。

## Web EMA55/144 触线与 MACD 状态（2026-12-14）

`server/signal_engine/test_ema55_touch.py` 和 `frontend/trade-web/tests/signals.test.ts` 覆盖多空反向、两个阈值、两线同侧、延续状态、仅碰 EMA144、影线等于均线、双线去重和旧版本隔离。2,026 根 BTCUSDT 1h 样本在旧版命中 2 条，只扩大触线范围命中 3 条，按触线时的 MACD 状态判断命中 66 条，其中 8 条只触及 EMA144。

本地信号测试 152 项，150 项通过，2 项依赖 MySQL 的检查在 SQLite 中跳过。主应用隔离测试 178 项通过，两种模式均无需迁移。Web 测试和构建通过。Chrome 用模拟账号、接口和 WebSocket 验证交叉延续时只碰 EMA144 的多空紫色三角、蓝色原规则、单币验证、配置、归档和指标框折叠。未提交交易或测试通知。

## Web EMA55 触线共振（2026-12-14）

`server/signal_engine/test_ema55_touch.py` 覆盖最高价或最低价刚好触线、差 0.0001 未触线、严格阈值、新交叉和持续状态、未收盘、断线恢复、双规则修正和归档。用仓库内 BTCUSDT 1h 的 2,026 根 K 线逐根比对网页与后台的 %K、DIF、DEA，数值一致，触发一多一空。

信号模块隔离测试 151 项，149 项通过，2 项仅适用于 MySQL 的测试跳过。主应用隔离测试 178 项通过，两种模式均无需迁移。Web 的 `npm test` 和 `npm run build` 通过。Chrome 以模拟账号、业务接口及 WebSocket 检查蓝紫三角的绘制、方向、规则选择、周期筛选、单币验证、全市场归档及监控配置。未提交交易或测试通知。

## Web 账户页 API 绑定（2026-12-14）

在 `frontend/trade-web` 执行 `npm test` 和 `npm run build`。在可加载 Playwright 的 Node 环境运行 `node tests/apiBinding.browser.cjs http://127.0.0.1:5173/`，默认用 Chrome，设置 `BROWSER=webkit` 可复测 WebKit。通过 `SHOTS` 指定本地截图目录。

两种浏览器引擎均通过 320 到 1400 像素窗口、深浅主题、白名单位置、复制与手动选择、表单校验、切换绑定后清空草稿、绑定和解绑失败后重试、连接异常及读取失败回归。使用模拟账号、业务接口、剪贴板和 WebSocket，无真实绑定、交易或资金操作。Chrome 另通过多账号与交易对保持回归。

整合版本使用隔离 SQLite、临时 Redis 和交易所替身，测试范围与同期信号更新一致。登录会话测试按布尔值检查 Cookie 的 Secure 标志，分别开启和关闭该设置，两个配置各通过 7 项。

## Web 账号切换和交易对保持（2026-12-14）

`tests/accountSwitch.browser.cjs` 增加账户页底部入口回归。Chrome 和 WebKit 均以模拟接口通过新增登录、邮箱注册、失败留在原账号、切换、移除当前和其他登录、右上角同步、余额读取失败、键盘焦点、深浅主题和窄屏布局检查。附加参数 `--account-page-only` 可单测新入口。

关闭 dotenv、禁用外部网络，使用 SQLite、LocMem 和交易所替身。共享模式运行 `manage.py test web users mobile.tests api_bindings --noinput` 共 136 项通过。覆盖登录、注册开关、刷新凭证轮换与退出、错误身份、密码变更、旧会话迁移和多账号隔离。迁移漂移检查通过。

Web 执行 `npm test` 和 `npm run build` 通过。新增浏览器回归在可加载 Playwright 的 Node 环境中运行 `node tests/accountSwitch.browser.cjs http://127.0.0.1:5173/`，目标为本地 Web 开发入口，拦截全部业务接口和 WebSocket。原版可复现选中 SOL 后，收起侧栏导致设置冲突并跳至 ETH 或 ZEC。修复后两种冲突及延迟保存回执均保持 SOL。

另用 Chrome 对接本机独立内存数据库的 Django 登录、续期、退出及偏好接口，行情与交易使用替身。覆盖深浅主题、同账号重复登录、添加失败、双标签页独立刷新、切换前保存偏好、保存失败与断网保留原账号、旧会话迁移、止损含手续费选项隔离、过期账号及删除当前、其他和最后一个登录状态。未做真实交易、资金操作或通知测试。

## Web EMA 双线穿越与移除数据回看（2026-12-14）

在 `server/` 使用隔离 SQLite、临时 Redis、模拟行情和通知替身。独立信号模式运行 `manage.py test signal_engine`，146 项中通过 144 项，跳过 MySQL 索引计数和行锁测试。共享模式运行 `manage.py test web mobile.test_signal_notifications market_stream.test_collection market_stream.test_fast_path`，76 项通过。两种模式的迁移漂移检查均通过。

覆盖 EMA21 在两线之间、等于 EMA144、阴阳线反向、影线、单线、未收盘、缺口与重启。用 BTC 1 小时样本 2,026 根收线独立批算，命中 4 多、9 空，逐根核对时间与方向。测试验证旧记录不混入新列表、监控分组和空选择保留、旧上传接口返回 404。

`frontend/trade-web` 的 `npm test`、`npm run build` 通过。Chrome 使用模拟账号和行情验证回看入口移除、个人文字、多周期指标、信号规则说明、周期筛选、图表定位、单币验证与全市场历史。未执行真实交易或发送测试通知。

## Web 持仓 Maker 平仓（2026-12-14）

按钮改名为「Maker 平仓」后，Web 测试与生产构建通过。Chrome 使用模拟持仓复验按钮位于「立即平仓」右侧，挂单状态、确认偏好和市价接管行为保持不变。

隔离 SQLite 和内存缓存下运行 `manage.py test positions trading mobile common api_bindings --noinput`，原有 1,037 项通过。补充并复测 18 项 Maker 用例，连同通用适配、命令和保护清理用例共 283 项通过，迁移漂移检查通过。测试以替身处理交易所请求，保留真实参数构造。覆盖多空盘口、单向和双向模式、成交与撤单竞态、部分成交后按剩余量平仓、回执丢失和拒单、绑定变更、外部手动仓、重复点击和关闭后清理。

Web 的 `npm test`、`npm run build` 通过。Chrome 使用模拟持仓和命令接口检查 900 至 1920 像素窗口、按钮顺序、键盘、确认及免确认、取消弹窗、刷新后的挂单状态、市价接管和延迟回执。未使用实盘账户提交订单或撤单。

## Web 主图多周期 MACD（2026-12-14）

`frontend/trade-web` 执行 `npm test` 与 `npm run build` 通过。新增用例覆盖四种水位与交叉组合、关注方向优先级、跨零轴、两线持平、缺线、过期数据和自定义参数与副图算法的一致性。Chrome 使用模拟行情在同一页面构造四种交叉和持平，验证五列对齐、柱值、说明浮层、实时报价变化、十字光标穿透与窄窗口显示，同时复测个人文字保存与隔离。未操作真实交易或资金。

## Web 主图个人文字（2026-12-14）

使用隔离 SQLite 与内存缓存运行 Django `manage.py test web --noinput`，42 项通过。覆盖匿名拒绝、双账号读写隔离、旧标签页身份不匹配、409 返回、禁止缓存、单行与样式校验、清空、切换周期后的保留。复用个人设置 JSON，模型迁移检查无变化。

`frontend/trade-web` 的 `npm test` 与 `npm run build` 通过。Chrome 使用隔离账号及模拟接口检查 900 至 2048 像素桌面窗口、深浅主题、输入法确认、手动及回车保存、自定义颜色和粗细、恢复默认、草稿不上传、刷新与切换币种、版本冲突、失败重试、账号切换和清空。在 2048 至 1860 像素窗口间，文字框收窄 188 像素，两侧工具组宽度保持不变。未操作真实交易或资金。

## Web 主图报价与显示精度（2026-12-14）

`frontend/trade-web` 执行 `npm test` 与 `npm run build`。新增测试覆盖 StochRSI 一位小数、零值、最大值和空缺值，开仓校验于 2026-12-16 同步改为一位小数。Chrome 用隔离账号和模拟行情检查 900 至 1500 像素桌面窗口、深浅主题、切换交易对、收起右栏和实时更新。主图价格和 24 小时涨跌幅与报价卡片一致，覆盖正负涨跌、零涨跌、小额报价与缺失行情，折叠的交易计划工具不遮挡行情。未操作真实交易或资金。

## Web 主图与回看筛选（2026-12-14）

在 `frontend/trade-web` 运行 `npm test` 与 `npm run build`。新增测试覆盖五周期 StochRSI 与主图参数一致性、20 和 80 边界、共振、分歧、金叉死叉、缺线和过期数据，以及回看本地缓存、损坏记录、全精度盈亏绝对值排序与比例取整。开仓校验继续用原有四个周期和独立的指标口径，行情订阅与表格共享。

Chrome 复现 Supertrend 拖回历史时右端点反向延伸约 957 像素。修复后同一场景最长线段约 7.25 像素，等于一根 K 线间距。回归用例直接驱动线和填色带绘制器，覆盖左右边界、ATR 预热偏移和反转。

使用生产构建、隔离账号及行情和识别替身，验证桌面深浅主题、主图左上角定位、十字光标穿透、换币、断线重连、实时更新和开仓校验。重复粘贴不请求模型，手动提交只上传最后一张。测试失败重试、识别中替换、刷新恢复、账号隔离与不缓存图片。21 笔测试数据按全选、前 50%、30%、10% 分别选中 21、11、7、3 笔，前 10% 绘出三对端点，取消一笔后只保留两笔。关闭任务后可再次显示完整列表。未操作真实交易或资金。

## Web 交割截图数据回看（2026-12-14）

Django 在隔离 SQLite 和本地内存缓存中执行 `manage.py test web --noinput`，39 项通过。覆盖登录、上传上限、超过普通 JSON 限制的文件、格式校验、缺少密钥、超时、截断、无效行过滤、十进制精度、北京时间转换和限流。模型迁移检查无变化。单独通过百炼千问 Flash 识别样例截图，4 笔开平仓时间、价格及方向与原图一致。

`frontend/trade-web` 执行 `npm test` 和生产构建通过。新增用例覆盖同一根内的秒级偏移、历史窗口、缺失 K 线、价格自适应与缩放重绘。Chrome 用生产构建、隔离账号、行情替身和样例识别结果在 1500px 深色与 390px 浅色下验证粘贴、确认前不绘制、跨交易对、单笔定位、缩放、周期切换、悬停读数和关闭清除。另测错误提示、取消识别、缺线重试和定位中关闭。未执行真实交易或资金操作。

## K 线市值榜范围（2026-12-13）

隔离 SQLite 和临时 Redis 环境验证行情、旧版公开与鉴权 K 线、快照预热及调度器，共 227 项，226 项通过，1 项跳过。覆盖旧版接口在榜外缓存命中或主动刷新时拒绝请求、榜单未就绪时暂停请求，以及换榜清理榜外 K 线与补线任务。模型迁移检查无变化。

## Web 自选与 K 线采集（2026-12-13）

Web 全套测试及生产构建通过，覆盖无报价时仍可搜索第 100 名、行情栏只显示自选、信号榜单只在自选内排名。共享后端在隔离 SQLite 和 Redis 环境完成行情、Web 偏好、信号、通知和 CDN 预热回归 390 项，387 项通过，3 项跳过。独立信号环境共 155 项，153 项通过，2 项跳过。旧行情 API 和调度器连接生命周期共 22 项通过。覆盖新增标的建立对应补线任务、移出后停止维护、未跟踪合约只读已有 K 线、默认和手动信号分组以及旧市值快照扩容。模型迁移检查无漂移。

## 入场信号 7 天保留期（2026-12-11）

隔离 SQLite、临时 Redis 的信号引擎及健康检查共 155 项，153 项通过，2 项跳过。覆盖超期边界、清理幂等、保留其他信号和回放任务、归档分页只返回窗口内命中、历史回算与单币验证结果一致。独立信号和整合后端的 Django 模型迁移检查均无变化。监控范围测试使用当前业务币种上限作为预期。

## Web StochRSI / MACD 副图悬停说明验证（2026-12-10）

- **Web 端（`frontend/trade-web`）**：`npm test`（含新增的 `klineChart.test.mjs` 副图信息按钮与悬停说明浮卡契约）全部通过，`npm run build`（`tsc -b && vite build`）构建通过。纯前端展示增强，无后端与迁移改动。

## 信号扫描币种分组与默认分组验证（2026-12-10）

- **Django Web 设置后端（隔离 SQLite）**：`web` 模块 32 项测试全部通过，覆盖 `signalSymbolGroups` 校验、默认分组名称归一化、自定义分组引用校验、删除自定义分组自动清理 `signalConfigs` 残留引用、未配置规则默认选中 `["default"]` 以及显式取消勾选后保持 `[]`。
- **Web 端（`frontend/trade-web`）**：`npm test`（含更新后的 `signalConfig.test.ts` 与 `signalPage.test.mjs`）全部通过，`npm run build`（`tsc -b && vite build`）构建通过。

## 动态上限止损规则全端验证（2026-12-10）

- **Django 后端（隔离 SQLite + 交易所替身）**：`accounts` 与 `trading.test_lead_mode` 共 125 项通过（覆盖未绑定拦截、合约总权益低于 300 USDT 拦截、30～10% 边界校验、首次设定豁免 2 倍与冷却、后续单次 2 倍上限、调高立即生效并锁定 7 天、冷却期内调低立即生效且不解除原冷却、冷却到期恢复、设定后金额随权益下跌保持固定及带单模式隔离）；`trading.tests` 与 `common.tests` 共 246 项通过；`makemigrations --check --dry-run` 无漂移。
- **Web 端（`frontend/trade-web`）**：`npm test`（含更新后的 `tradePanel.test.mjs` 契约）全部通过，`npm run build`（`tsc -b && vite build`）构建通过。
- **iOS 端（`frontend/ios-app`）**：`TradeTool` 通用设备无签名构建（`generic/platform=iOS`，含 `PositionLiveWidget`）通过；`TradeTool` 与 `TradeTool Chart Calibration` 模拟器 `build-for-testing` 编译通过。因本机 `CoreSimulator/Devices` 模拟器数据目录缺失（`NSPOSIXErrorDomain Code 2`），未能在本地模拟器上拉起 UI 跑测，真机与模拟器交互待补充环境后验证。
- **鸿蒙端（`frontend/harmony-app`）**：`npm run check`（14 配置、147 导入、55 资源检查）通过；`npm test` 122 项中 121 项通过，唯一失败项为既有 `chart-indicators.test.mjs` 对 `ChartCandle.swift` 历史哈希的比对（与本次止损修改无关）。ArkTS 编译与真机打包需 DevEco SDK 环境验证。

## Bitget 独立信号实例（2026-12-07）

本地使用隔离 SQLite 和 Redis，独立信号与健康检查 153 项中通过 151 项、跳过 2 项。共享行情、Web 和通知回归 230 项中通过 229 项、跳过 1 项。另以 `SIGNAL_MODULE_ONLY=true MARKET_PROVIDER=bitget` 单独运行 `market_stream.test_bitget`，6 项通过，覆盖合约过滤、黄金别名、独立排名、时间边界、未换线拒收及禁用 Binance 回退。模型迁移漂移检查通过。

8.216.45.0（日本服务器）使用公共只读接口核对 K 线和独立信号 API，未执行真实委托、资金操作或通知投递。公网直连 8000 端口从开发网络未成功，HTTP 验收经 SSH 在本机完成。

## Web 添加自选紧凑布局（2026-12-07）

Chrome 在 1360px 浅色和 390px 深色宽度下测得搜索框尺寸与原布局一致，高度均为 40px。结果行从 61px 收紧到 46px，交易对和「永续合约」同一行。替身数据下搜索、添加自选、长币种名称和 Esc 关闭通过，Web 测试和生产构建通过。

## Web 持仓手续费展示（2026-12-07）

Chrome 用交易所返回的持仓数据替身复现了未确认时重复显示两个估值。验证修复后由「估：3.4u」随持仓自动刷新切换为「1.5u（估 3u）」，并覆盖零费用、减仓、最新报价、异币手续费，以及深浅主题下相同的列样式。Web 全套测试和生产构建通过。

同源版本 `6371cc8` 上线 47.80.22.243（首尔服务器），两入口六项静态资源与生产构建一致。Chrome 使用线上资源与隔离持仓数据重复通过上述检查。

## 共享收线（2026-12-07）

启用 SHARED_SIGNAL_ENGINE 后，SQLite 与临时 Redis 执行行情、Web 和通知 224 项（跳过 1 项），独立信号模式及探针 153 项（跳过 2 项）。覆盖收线提交后同时清图表缓存和唤醒信号、重叠周期聚合读取预算、共享历史保留窗口、旧补线任务重建、深度补线限速和两类检测规则。未操作实际订单。

## 每周市值前 50（2026-12-07，本地）

隔离 SQLite 与临时 Redis 验证行情和 Web 后端 217 项，216 项通过，跳过 1 项。信号模块 148 项，146 项通过，跳过 2 项。两种模式的迁移检查均无变更。覆盖标准币先排除、旧快照读写与名单同步、监控范围缩减后保留原观察起点，以及稳定扫描的查询预算。用 12 月 7 日公开的 100 币榜单在本地重排，结果与旧榜单过滤截取一致，第 50 名 POL 入选，第 51 名 RENDER 未入选。未修改线上数据。

## Web 账户排除币种（2026-12-07）

Chrome 使用隔离数据验证共用搜索、添加和恢复、刷新持久化、切换当前币种、自选保留、全部排除时的交易抽屉、信号分类、单币验证及历史分页。生产静态资源重复通过同一流程。市值排名回归确认排除后由候补补足前 20。Django 测试覆盖名单校验、账号隔离、扫描标的和待发推送、历史分页游标；Web 测试、生产构建与迁移漂移检查通过。

## 趋势翻转首次回踩 v13（2026-12-07）

隔离 SQLite 与临时 Redis 执行信号引擎 147 项，145 项通过，跳过 2 项 MySQL 专属测试。覆盖市值第 10、11 名，第 30、31、100、101 根，排名变化、断点恢复和分页归档。810 根样本中，前十窗口多出两次第 85 根命中，实时分批与回放一致。Web 测试与生产构建通过，iOS 规则文案仅做 Swift 语法检查。

## Maker 成交后启动止盈策略（2026-12-07，本地）

回归复现了持仓页先创建手动仓记录、Maker 成交再接管的顺序。修复后，同数量接管时在单一事务内保存原策略快照并启用策略，随后尝试预挂止盈。重复确认只保留一份快照及一次预挂，达到 1R 时以开仓均价作为 0R 止损目标。另验已解除的策略在同一成交再次确认时保持停用。交易 510 项、持仓 216 项隔离测试与迁移漂移检查通过。历史未启用记录需单笔核对。

## 信号观察与平仓确认偏好（2026-12-07）

Chrome 使用隔离账号验证「无需确认」初始未勾选、冲突重试、刷新后恢复、同账号跨会话、不同账号隔离及取消勾选后恢复确认。信号侧栏用可控时钟验证「最近/观察列表」名称、周期筛选、计数、去重、未加星条目到期退出和加星条目保留。Django Web 设置 30 项、迁移漂移检查、Web 测试及生产构建通过。iOS 模拟器验证 5m 信号定位与切周期后移除标记，截图确认三角形为深蓝 `#385BC6`。

## iOS 信号类型与实时通知（2026-12-06，本地）

iOS 27.2 模拟器通过两项信号列表测试，覆盖右上角类型切换、按类型重算周期数量、切换恢复全部周期、外部页入口和已有深浅主题周期回归。首尔应用隔离测试运行 79 项，覆盖账号标的隔离、同根跨版本去重、APNs 配置及过期时间、4h／日线回声铃、超窗取消和回声铃结果未知不重发。日本信号隔离测试运行 143 项，其中 4 项按环境能力跳过，覆盖实时接口排除回算记录、未来触发与超过 10 分钟的记录。两种模式均无迁移漂移。通知验证使用替身，真机送达和回声铃实际送达需在部署后验收。

## 15m 背景与 3m 触发（2026-12-06）

隔离信号套件覆盖多空镜像、未收盘排除、同根双触发合并、相同收盘时刻的 15m 对齐和迟到重试，以及状态重载、逐批实时和完整回放的一致性。版本 2 回归覆盖两种起始条件单独成立、起始当根不触发、未触及 EMA55 不发信号、触及均线边界仍有效。Web 测试校验版本 1 信号排除及版本 2 通知定位。Django Web 测试覆盖规则配置锁定 3m 和独立标的范围。

## Web 交易抽屉活跃委托数量（2026-12-06）

交易抽屉打开时每 5 秒读取一次 `/v1/trade/order/list?dock=1`，切到持仓或历史仍刷新，页面不可见时暂停。限价提交、成功撤单和追单后立即重读。页签只在数量大于零时显示数字。打开委托先看到全部活跃单，再保留最近四条中未重复的记录。

按当前用户、模式和绑定代际跨币种统计。限价单须待成交且有剩余数量。Maker 复用统一委托列表的回执、订单事件和持仓核对，排除已结束或已转为市价补单的请求。每笔部分成交且仍等待的委托计一次。数量和卡片来自同一响应，读取不会向交易所提交操作。显示时效受本地订单同步和轮询间隔影响。

隔离 SQLite 统一委托测试 30 项通过，覆盖超过首页和四条展示范围、终态、部分成交、无证据的 Maker、绑定隔离与归零。Web 全套测试和生产构建通过。Chrome 替身验证三个页签间数量从 6 到 1 再隐藏、终态卡片保留、读取失败恢复和关闭抽屉后停止刷新。

## 待成交限价委托与止损图线（2026-12-06）

隔离的统一委托接口 27 项通过，覆盖按合约读取尚有剩余委托的记录、绑定代际隔离、正式止损未挂出时返回预设止损、终态排除。Web 测试和生产构建通过。Chrome 使用替身验证空仓时同时显示两条点线、将屏外止损纳入自动缩放、网络错误保留上一份数据以及撤单后同时移除。iOS 27.2 模拟器通过三个用例，覆盖重进图表显示持久委托、已挂单导航，以及未知状态下冻结价格并保留「核对开仓结果」入口。旧测试的文案断言已按现有核对入口更新后重跑。

## 实时信号周期与标的配置（2026-12-06）

Web 和设置 API 对趋势翻转首次回踩固定五周期，旧配置读取和保存时会补齐；其他规则仍可保存 5m 等指定周期。回归覆盖未配置标的、账号订阅集合去重、涨跌榜方向、停用账号、鉴权、5m 收线队列仅处理已订阅标的，以及取消最后一个标的后持久化空范围。Web 测试和生产构建、普通 Django 48 项、独立信号套件 137 项（4 项按环境跳过）及迁移漂移检查通过。

## 5 分钟 ST6 信号（2026-12-06）

隔离信号套件运行 136 项，4 项按环境能力跳过。5m 已提交收线入队、实时写入、单币验证、归档与近期列表都覆盖 ST6；旧周期回算接替及不会补发旧信号的回归通过。Django Web 设置 27 项通过，覆盖五周期保存与排序。Web 测试和生产构建、Django 迁移漂移检查通过。

## iOS 信号卡片定位 K 线（2026-12-06）

iOS 27.2 模拟器使用 1,500 根 5m 测试 K 线。点击距最新位置 700 根的 BTCUSDT 空头卡片，图表进入 5 分钟历史位置，黄色倒三角对齐触发 K 线；切换到 1h 后该标记消失。现有多周期计数和筛选在深浅主题通过。验证为本地模拟器，待安装新版本进行真机验证。

## 15 分钟信号仅使用 ST6（2026-12-06）

隔离信号套件验证四周期检测和检查点恢复。15 分钟只保留 ST6，1 小时、4 小时与日线分别覆盖独立 ST3 和同根合并。升级时的近期列表回归证明旧版 15 分钟 ST3 单独命中会排除，双参数记录只展示 ST6 的均线，同时保留其他周期已有记录和新版结果优先顺序。

## 网页 ST3 与 ST6 指标切换

Web 测试使用真实计算核对 ST3 的周期预热、旧 ST 设置读取及按信号参数重绘。隔离 Django Web 测试 27 项通过，包含两套参数和颜色独立保存及无效周期拒绝，迁移漂移检查通过。

## 双参数升级期间保留近期信号（2026-12-06）

隔离回归复现启用版本 10 后，15 分钟和 1 小时在归档尚未覆盖近 3 天时返回空列表。验证过渡期间读取版本 9 已有的实时和归档记录，按当前币种范围过滤，新版记录优先、归档追平后移除相应旧记录，并且通知接口持续仅读版本 10 实时信号。

## 四周期 Supertrend 参数来源（2026-12-06）

隔离信号套件运行 133 项，其中 4 项按环境能力跳过。BTCUSDT 一小时原始收线的独立批量计算、逐根检测、检查点恢复和历史归档结果一致，双参数共 32 条命中。四个周期均测试 ST3 单独命中和同根合并。Web 测试覆盖周期徽标、版本兼容及 ST3 增加触线时原 ST6 观察和通知标识的延续。Web 构建与 Django 迁移漂移检查通过。

<a id="ios-build-81"></a>

## iOS Build 81 测试修复（2026-12-05）

在本机 iPhone 18 Pro / iOS 27.2 运行截图涉及的三组 XCTest，修复前 79 项中有 5 个用例失败，复现了全部 10 处断言。实时行情按同周期序号区分同一毫秒的 K 线消息，让序号检查能收到有效的新包，并继续拒绝重复包、过期包与同一根已收盘 K 线的未收盘更新。缓存回切用例等待合帧后再读取 OHLC，保留缺口补线和其他周期缓存失效的断言。

持仓分页在固定的屏幕可视位置换算命中坐标，验证拖动期间屏蔽点击、停稳后恢复。下拉刷新采用附着到 `UIWindowScene` 的测试窗口，以异步布局检查验证读取期间实际保留 56 pt、重复松手不会重复读取、读取结束后归位，以及停用后忽略迟到结果。

iOS 27.2 模拟器完整运行 525 项 XCTest，全部通过。随后执行 `test-without-building`，8 项相关用例各重复 3 次，24 次均通过。`TradeTool Release` 的通用 iOS 设备无签名构建通过，产出主 App 和 `PositionLiveWidget`。模拟器与 Release 构建日志存于忽略目录 `.integration-runtime/IOSBuild81Dec5/`。Cloud 和 TestFlight 进度见[发布记录](testflight.md#xcode-cloud-build-81-测试阻塞2026-12-05)。

## Web 多空测量框悬停（2026-12-05）

鼠标移入多头或空头测量框时显示止盈、入场／盈亏比／浮盈亏、止损三条说明，并露出四个可拖动的拉伸点。移出后收起悬停内容，已选中的框继续显示说明和拉伸点。悬停按主图坐标判断，测量框内部继续由 K 线画布接收鼠标事件。

本地 Chrome 使用实际图表和隔离行情数据验证多空悬停、四个拉伸点、框边命中、右侧点拖动改宽、点击空白取消选中及画布命中。Web 全套测试、生产构建和差异检查通过。

## 榜单并发与行情后台清理（2026-12-05）

MySQL 8.4.13 隔离库运行 14 项测试。两个连接在同一榜单下写入不同标的，通过共享锁并行提交。榜单的独占锁在写入事务未结束时无法取得，提交后可以取得。换榜后再次写入退榜标的会被过滤。用 SQLite 和隔离 Redis 7.4.12 运行行情与交易调度的 188 项测试，其中 1 项需 MySQL，另运行信号模式 131 项，其中 2 项需 MySQL。两种设置的 Django 检查及迁移漂移检查通过。

日线测试覆盖空闲轮次零 SQL、局部修订和补线、换榜、UTC 日界线、遗漏修订通知的小时自检、回滚以及快照缓存丢失。过期清理覆盖所有周期的开盘边界，每日业务清理回归确认不会删除 K 线。

## 收线触发与全市场历史归档（2026-12-05）

在隔离数据库中验证重复收线、事务回滚、提交后丢失队列消息、重启续算、真实收线乱序、稍后补入缺根对后续信号的影响，以及单币种出错后其他币种继续。真实 Redis 验证队列去重，并用已连接但无响应的 TCP 端口验证短超时。在隔离交易角色运行 1,340 项测试，行情模块另测 176 项并通过；最终信号角色在 SQLite 运行 125 项，其中专门验证 InnoDB 行锁的一项按数据库能力跳过。历史归档以固定截止时间对照单币回测，真实 BTC 一小时样本有 2,026 根，分段保存和恢复后得到的 12 个命中逐字段一致。另测换规则版本、每页事务回滚、来源库覆盖不足、筛选和新结果插入期间的分页稳定性。

另用本机独立 Oracle MySQL 8.4.11 / InnoDB 运行全部 125 项信号测试，全部通过，含旧记录兼容和最小浮点间隔正好跨过阈值的回归。真实双连接首次建检查点与并发价格修订的行锁用例连续通过 20 次。MySQL 对原生 JSON 的浮点往返会改变最低有效位，旧版本也能复现；所有新写入的计算状态、回放快照和命中结果保留原始浮点位，已有记录照常读取。`0007_lossless_signal_json` 只变更 Django 字段读写方式，MySQL 的 `sqlmigrate` 输出为 no-op。没有为此次修订放宽指标或命中的相等条件。

健康探针候选在隔离环境中验证了整数心跳、Django 缓存序列化的时间心跳、Redis 超时失败关闭和回环 API 检查。API 探针不依赖调度心跳；行情与调度探针不启动 Django。独立探针用例 4 项通过，普通 common 测试 167 项、信号模块测试 127 项和 Web 测试/构建均通过。

首轮上线后还从查询统计发现，历史分页在部分币种选取倒序索引并重新排序。一组 17 页共返回 17,000 行、实际检查 346,760 行。仅为 MySQL 归档的正序分页指定已有 `market_candle_identity` 唯一索引，SQLite 的原有查询、历史预热和实时读数继续沿用各自入口。独立 InnoDB 用 63,020 根混合样本核对六列数据与类型、截止边界、断档和相邻游标，连续两页各返回 1,000 根，实际检查 1,001 和 1,000 行。含此变动的 MySQL 信号套件 127 项全部通过。

Web 在 Chrome 桌面与 390 像素窄屏验证全市场历史筛选、前后翻页、定位历史 K 线及失败重试，同时检查独立单币验证入口。浏览归档未发出交易和观察列表写入。生产构建沿用 Vite 的单个脚本包超过 500 kB 提示。

## 实时探测、按需回测与数据库负载（2026-12-05）

交易角色在隔离数据库与交易所替身下运行 1,317 项测试，结果通过，其中 6 项跳过。信号角色 97 项全部通过。行情模块单独配临时 Redis 运行 149 项并通过。Web 完成自动测试和生产构建。Chrome 核对选择前无历史请求，点选后仅发送一次带单一合约、单一周期的请求。

实时测试覆盖首次合格收线、重启续扫、监控池进出、有限历史修订、已发信号保留与回测只读。构造 400 币种、4 周期的已追平状态，空轮只需 7 次 SELECT、0 次 UPDATE。构造 35,040 根 15 分钟线的单合约历史，回测通过 37 次 SELECT 分页完成，写入数为零。行情测试覆盖极值分批的一致性、空队列的索引访问、补线与连续区间复核。

针对后台 I/O 的第二轮改动，隔离交易应用套件运行 1,320 项；最终行情套件运行 170 项，独立信号与深补预算套件运行 108 项，全部通过。用真实临时 Redis 校验 20 个积欠任务按序轮转、并发抢占、重试退避和失联队首恢复。4 小时收线夹具验证七个目标周期共用两次源行情查询，所有 OHLC、成交量、时间与事件顺序一致。

47.80.22.243（首尔服务器）使用 MySQL 真实执行摘要、内核 OOM 记录、容器内存计数及行情快照逐价对照。8.216.45.0（日本服务器）核对线上单币回测和真实收线推进。将隔离测试、生产采样、发布瞬间的 502 记录和回退材料分项记录在[运维](operations.md)。

## Web 信号验证图表（2026-12-05）

SOLUSDT 一小时信号切换至 3 分钟、5 分钟和 15 分钟时，Chrome 十字光标均对齐北京时间 12 月 4 日 06:00，三角分别贴在 69.96、69.96 和 70.17 的上影线。4 小时对齐 04:00，日线对齐 12 月 3 日 08:00。修复前从 3 分钟切到 5 分钟，加载更早行情会将视口向前挪 162 根。修复后按绘制完成的视口判断分页，390px 窄屏改点相邻信号时保留 5 分钟周期。整个过程只查询一次历史信号，看盘页保留原来的 4 小时设置。

Chrome 在桌面深浅主题和 390px 窄屏下检查了图表布局、指标切换、十字光标和划线。用 SOLUSDT 一小时的两个相邻信号验证单条定位和恢复全部标记，并检查等待验证和零结果两种状态。验证图的右键菜单保留刷新和复制价格，普通行情图仍显示持仓图层和设置止损价入口。

## 翻空后分别提醒 EMA55、EMA144（2026-12-05）

用修复后的 SOLUSDT 一小时原始行情核对版本 6。3,127 根已收盘 K 线在批量逐翻转查找、逐根推进及每根序列化并恢复检查点三种方式下均产生 17 条信号。北京时间 12 月 3 日 13:00 翻空后，12 月 4 日 05:00 首触 EMA55、06:00 首触 EMA144，分别为第 16、17 根。Chrome 验证页可分别点选两条结果，并在对应蜡烛上方绘制黄色倒三角。

后端隔离测试覆盖两条均线先后触及、同根首次双触、重复触线、翻转重置、已收盘边界、数据库回放及迁移。Web 测试覆盖双触单次通知、既有星标和通知去重标识、单条定位。

## Web 信号类型与观察列表（2026-12-05）

行情信号栏的两行分类在 Chrome 深浅主题下检查了默认、选中、鼠标悬停和键盘焦点。1440px 桌面和 390px 窄屏中，观察列表和规则的数量均右对齐。用 12 条隔离样本通过鼠标、Tab、空格和回车切换，观察数量随加星和移除依次为 0、2、1、0，规则数量始终为 12。

Chrome 使用隔离的账号、行情和通知权限，在深浅主题以及 390px 窄屏检查了两个信号类型列表。行情左栏可切换规则和观察列表、加星和取消观察、开启或关闭铃铛，并用 Esc 关闭规则说明。K 线页顶栏已移除重复入口。独立信号页更改检测周期后，规则行会同步显示实际配置的周期。

## 趋势翻转后的双向首触（2026-12-04）

验证多翻空后 EMA21 < EMA144 和触及 EMA55 的组合、触及 EMA144 单独出现、相等边界、普通触碰不占用机会、翻向重置以及第 1／8／30／31 根。已存 BTCUSDT 1h 原始行情样本中，逐根检测、每 17 根恢复检查点和独立批量计算一致，识别 6 条多头、4 条空头。Web 验证记录版本、方向与触线层级，以及上下三角和触发 K 线的对齐。

## Web 移动止损后的盈亏验证（2026-12-04）

Chrome 使用隔离持仓与行情，开仓均价 100、现价 110，剩余数量从 5 减至 2，市价止损由 95 移至 105。旧版的线随快照上移，标签却由 −27.50 U 变为 −11.00 U。修复后分别为 −25.00 U 和 +10.00 U，后者现价浮盈为 +20.00 U。另验保本零值和空仓止损低于均价的盈利。自动测试覆盖同一快照换算、最新价格变化、减仓、方向、舍入及缺失字段。

## 翻多首触 EMA144（2026-12-04）

隔离测试覆盖翻多当根、第 1／8／30／31 根、EMA21 等于或低于 EMA144 后再次触线、影线与边界相等、阴线、翻空失效和重复触线。日本 BTCUSDT 1h 原始 OHLC 样本按批量指标独立求得的翻多及触发时间，与逐根输入及序列化恢复的结果一致。数据库测试覆盖同一检查点上的实时／历史去重和行情修复。

## Web 资金归集与账户交互（2026-12-04）

账户资产卡接入现有钱包预检／执行、收款账号和转账历史接口，保留主导航；移除账户页退出登录行，止盈策略和止损金额改为完整按钮行。多空测量的止盈／止损条改按实际几何边界移到框外，保留主图裁切。

个人设置同步错误可由点击“账户”稳定复现：后端 `activeNav` 白名单缺少历史／账户／记事，整批 PATCH 被拒绝。另补齐前端已有的 KDJ／jColor 指标契约，修复完整指标设置被拒绝的问题；非法枚举、颜色和周期仍拒绝。隔离 SQLite 的 `manage.py test web --noinput` 26 项通过，包含六导航写读、后续偏好同步、BOLL 关闭与 KDJ 参数／颜色写读。

Web 全套 `npm test` 和生产构建通过。新增资金测试覆盖精确十进制展示、计划 token、原流水／UUID、跨用户动作隔离、预检不执行、历史读取不触发同步、网络异常不自动重发。真实组件加本地网络替身验收三个方向、主／子账户、收款清除与保存、历史分页及同步失败保留、读取中切页后拒绝旧响应、计划变化后再次确认、完成后刷新新计划、未知结果同 UUID 恢复及旧流水 77 核对。未知结果两次请求的 `request_id` 与 `expected_plan` 完全一致；计划变化后的第二次确认使用新 token。深浅主题截图和账户整行点击已检查。

多头上边标签底部 158.5px、边线 160.5px；下边线 279.5px、标签顶部 283.5px。空头上边止损标签底部 238.5px、边线 240.5px；下边止盈边线 359.5px、标签顶部 363.5px，均位于框外。证据及临时替身位于忽略目录 `.integration-runtime/WebCapitalDec4/`，临时 Web 入口在交付前删除。未执行真实交易、资金划转或撤保护单；线上交付状态见运维记录。

配套后端资金回归 `trading.test_capital_wallet trading.test_balance_cap` 110 项通过（19.140 秒），使用内存 SQLite、LocMem、关闭 scheduler、禁用 dotenv 并封锁 socket／DNS；Django `check` 与 migration 漂移检查通过，无新增迁移。完整同源发布还包含此前已推送的 MACD 唯一最高评级代码，当前日本独立模式 `signal_engine` 85 项隔离测试通过；首尔普通模式不启用信号计算。

## Web 浅色主题（2026-12-04）

Chrome 使用隔离行情和信号样本，切换顶部页面、左栏行情／信号和 K 线周期，检查选中项、工具栏三组底框、合约分析助手、禁用的止损价按钮，以及侧栏列表、历史验证和说明弹窗中的评级。桌面验证后切到 390 像素宽度复查白色周期栏，再切回深色核对主按钮。白字与启用按钮底色的对比度为 5.58:1，禁用止损价按钮为 5.50:1。

## Web 图表鼠标输入回归（2026-12-04）

Chrome 中以图层截断冒泡、仅派发鼠标事件分别复现旧版两项故障：移动时十字线不更新，单击后横线数量为零。保留相同 K 线和鼠标轨迹，新版两种情况下十字线均跟随，单击各落一条线。短历史用 5 根 K 线复验主图价格轴。浏览器另验横线拖动、竖线、多空测量及右键菜单。自动测试覆盖捕获注册、两种输入成对去重、次级指针过滤与卸载。常规 Chrome 配置和完整历史在旧版也能工作，未取得用户浏览器的事件记录。

同一组 K 线和两个鼠标位置下，仅派发 `mousemove` 时，`ee0b856` 的十字线两轴均更新。其直接后继 `683ddd7`（11 月 27 日 19:39，Git 作者 Codex）把十字线从监听 `mousemove` 改为监听 `pointermove`，相同输入下两轴均停留在原处。`467b703` 仍可复现，`8cb31cd` 恢复跟随。Chrome 常规鼠标输入在这四版均通过。

另在 macOS 的可见 Chrome 窗口对照测量原生鼠标移动。Chrome 在前台时，线上行情页连续五次悬停，截图中的十字线均随鼠标定位。切换到另一应用且行情窗口仍可见时，十字线可消失。在独立 Chrome 窗口内，纯 HTML 对照页和五个行情版本（从 `8472ec8` 到 `8cb31cd`）均在前台收到移动事件，切到后台后四次移动均未收到 `pointermove`。用户反馈重开 Chrome 后恢复；重开前页面加载的构建和事件序列未知，无法据此判定该次故障的直接原因。

## Web 信号评级与浏览器提醒（2026-12-04）

隔离信号模块测试覆盖双线相交只取「优」、仅触及 EMA55 取「良」，以及旧记录在最近列表和历史验证中返回相同评级。Web 回归覆盖旧双评级响应、投递失败后重试、同批其他信号正常投递、首次启动的历史积压静默、关闭后的重复扫描。Chrome 使用独立浏览器上下文与测试行情实际点击顶部和侧栏铃铛，检查 Service Worker 系统通知记录、单一评级、说明弹窗与窄屏入口。设备的系统横幅和声音需在对应设备上确认。

## 业务标的池收敛为市值前 400 并排除衡量币（2026-12-03）

后端单源 `market_stream/catalog.py`：`BUSINESS_UNIVERSE_LIMIT=400`（当日先以 200 上线，随后按用户要求改为 400），`business_universe()`＝真实市值降序前 400、无市值不入池、无快照退回全目录；新增 `MEASURE_BASES`／`is_measure_symbol()`，美元衡量币（USDC、FDUSD、FRAX、USTC 等稳定币，含 1000 前缀捆绑识别）在池内直接排除，即使市值更大。`catalog_response` 复用同一池。目录单源 `market_stream/service.symbols()` 三条返回路径（缓存、库回退、exchangeInfo 刷新）均过滤衡量币，衡量币不再入 `MarketSymbol`；`retention.purge_measure_symbols()` 清理存量目录／K 线／历史任务／信号记录并从自选剔除，绝不触碰订单、持仓与资金表，挂入 collector 保留循环与 `purge_all()`（键 `measure_symbols`）。`trading/constants.py` 交易篮移除 FRAXUSDT（线上核实无衡量币持仓／挂单）。`market_stream/views.py TickersView` 搜索／分页按池过滤（目录未就绪时不过滤，保持降级）；`collector.daily_ranges` 改传池，顶部／底部后台极值只在池内计算。信号侧 `signal_engine/ema._scope_symbols("all")` 返回池（空目录返回 None 保持不过滤），`ema/patterns/macd_reversal` 的 `scan_interval` 与 `recent_records` 统一按 `allowed is not None` 过滤，`signal_engine/views.signal_list` 同步。前端零改动：各组本就派生自 `markets.all`／`top20`。K 线保留窗口与 K 线接口全目录校验不变，非衡量币原始数据全部保留。

**验证范围**：隔离 sqlite＋替身，`market_stream.test_symbol_catalog`＋`signal_engine.tests` 48 项通过（含前 400 截断、无快照降级、搜索收敛、信号池收敛／空目录不过滤、目录排除衡量币、市值再大也排除、存量清理幂等回归）；`SIGNAL_MODULE_ONLY=true` 下 `signal_engine` 全量 75 项通过；`market_stream` 全量 138 项仅余两项既有基线问题（本地缺 `MARKET_TEST_REDIS_BINARY` 的 setUpClass 错误、`test_forming_bucket_survives_missing_source_minutes` 既有断言），与本轮无关；`trading` 全量 502 项通过；Django `check`、`makemigrations --check` 通过。发布时发现每日极值刷新在异步上下文查库触发 `SynchronousOnlyOperation` 而持续 defer，随 `dfc29be` 将整个计算移入线程修复。只读验收：首尔目录 519／池 400／ticker 视图池内 400／每日极值 400 池内／衡量币存量 0；日本目录 519／池 400／扫描池 400／衡量币存量 0。发布与日本磁盘满处置见[运维](operations.md)。

## Web 信号行观察星标移至行尾（2026-12-01）

`SignalMarketRail.tsx`：`.signal-market-row` 内星形观察按钮从信息条按钮之前移到其后（行最右），点击切换、`aria-pressed` 与橙红配色不变；观察列表空态提示改为“点击条目右侧星标加入观察”。CSS 与顺序无关（行 flex 布局、星标 `flex:none`），未改样式。

**验证范围**：`tsc --noEmit`、`npm test`、`npm run build` 与 `git diff --check` 通过；本地无信号数据且浏览器脚本世界隔离致接口桩不可渲染行，行序以源码换位与布局规则确认。线上双入口资源哈希一致、health 全 true，生产 JS 含新提示文案；bundle 为含并发提交 `aa9c9e3` 的同源版本。信号计算与资金链路未改动。

## Web 指标条合并指标入口与交易按钮独立（2026-12-01）

`KlineChart.tsx`：`{tradeToggle}` 移出 `chart-tool-group`，改为 toolbar-right 首项（指标条左侧）；`indicator-master`（图形＋“指标”文字）从划线组移入 `.indicator-group` 作为首项，指标条＝入口＋ST／EMA／BOLL／MACD／RSI 五开关一组；划线组收尾恢复为一键清除。`kline-chart.css`：`.indicator-master` 加 `position: relative`，竖线分割选择器追加 `.indicator-group .indicator-master + .indicator-toggle::before`。`position-tools.css`：删除 `.chart-tool-group .indicator-master`／`.chart-tool-group .chart-trade-toggle` 两条已失效规则。

**验证范围**：`tsc --noEmit`、`npm test`（`klineChart.test.mjs` 契约改为源码顺序“划线清除＜交易＜指标条＜入口在条内”＋master 后竖线选择器＋禁止划线组再含两者）、`npm run build` 与 `git diff --check` 通过；本地隔离 sqlite＋内置浏览器 DOM 量测确认 toolbar-right 顺序＝交易(88px)→指标条(34px，入口“指标”＋五个 32px 开关)、相邻 ::before 竖线 1px×18px、划线组末项一键清除（浏览器面板不可见，截图以量测代替）。线上双入口资源哈希一致、health 全 true，生产 CSS 含 master 后竖线规则；发布期间并发会话先后上线后端 `integrated-quick-04cceb6` 与 Web `manual-reconcile-04cceb6`，门禁拦下后按实时指针重发，bundle 为含其提交的同源版本。指标开关逻辑与资金链路未改动。

## Web 信号类型选择框去重叠（2026-12-01）

`signal-market-rail.css`：`.signal-market-types` 由块级堆叠改为 `display: grid; gap: 4px`，选项按钮纵向 padding 9px→7px（≤700px 媒体规则仍覆盖为 5px），四个信号类型框之间不再边框相切。

**验证范围**：`tsc --noEmit`、`npm test`、`npm run build` 与 `git diff --check` 通过；本地隔离 sqlite＋内置浏览器 DOM 量测确认四框各留 4px 间距、桌面口径框高 45px→41px 并截图确认。线上双入口资源哈希一致、health 全 true，生产 CSS 含 `gap:4px` grid 规则。bundle 含并发会话的 `PositionsDock.tsx` 未提交前端改动，其未提交后端改动未纳入。信号计算与资金链路未改动。

## Web 工具条加高与交易按钮并组（2026-12-01）

`KlineChart.tsx`：`{tradeToggle}` 从 toolbar-right 移入 `chart-tool-group`（一键清除与指标按钮之间，前后各一条 `tool-sep`）；「自动」按钮删除 `Maximize2` 图标与 `style={axisW…}` 内联宽度，仅保留文字。`position-tools.css`/`kline-chart.css`：划线工具、时间周期、指标条三底框 28px→34px，内部按钮（周期、指标开关、图标、指标设置、交易）26px→32px，组内竖线 16px→18px；`.view-mode` 字号 10px→`600 12px`、高 25px→28px。`styles.css`：`.chart-trade-toggle` min-width 54px→88px、height 28px→32px、padding 0 10px（≤700px 媒体规则仍覆盖为 50px 紧凑宽度）。

**验证范围**：`tsc --noEmit`、`npm test`（`klineChart.test.mjs` 更新为 34px 底框＋交易按钮并组＋纯文字自动开关契约）、`npm run build` 与 `git diff --check` 通过；本地隔离 sqlite＋内置浏览器 DOM 量测确认三底框 34px、组内顺序四图标／刷子／交易／指标、交易按钮 88px（窄屏媒体覆盖另测）、自动按钮纯文字 12px/600 无内联宽度并截图确认。线上双入口资源哈希一致、health 全 true，生产 CSS 含 34px 底框规则。bundle 含并发会话的 `PositionsDock.tsx` 历史翻页刷新改动（向后兼容），其未提交后端改动未纳入。交易命令与资金链路未改动。

## Web 图表工具条底框与盈亏框定宽（2026-12-01）

`KlineChart.tsx` 将「指标」设置按钮移入左侧 `chart-tool-group`（一键清除右侧，中间加 `tool-sep` 竖线），时间周期按钮包进新的 `.timeframe-group`；`position-tools.css` 给划线工具组加与指标条同款底框（28px 高、6px 圆角、`color-mix(--line 40%)` 背景，内部按钮 26px），`kline-chart.css` 新增 `.timeframe-group` 同款底框并为时间周期与指标开关相邻项加 1px×16px `::before` 竖线分割，`.indicator-master` 加 `white-space: nowrap`。`styles.css` 盈亏汇总框固定 24px 高（与批量平仓按钮等高），三个 `.positions-dock-pnl-item` 最小宽 84px（与按钮同宽）、数字 `strong` 右对齐并预留 40px（约两位数字），数值变化不再引起框体跳动。

**验证范围**：`tsc --noEmit`、`npm test`（`klineChart.test.mjs` 工具条契约更新为“底框＋指标移位＋组内竖线”，`transactionDrawer.test.mjs` 新增 84px/24px 定宽定高契约）、`npm run build` 与 `git diff --check` 通过；本地隔离 sqlite＋内置浏览器 DOM 量测确认三底框 28px、指标按钮父级为 `chart-tool-group`、周期与指标竖线 1px×16px、盈亏三项均 84px／框高 24px 并截图确认（浏览器面板窄于 700px 时临时注入覆盖样式显示右侧组，桌面布局本身不受影响）。线上双入口资源哈希一致、health 全 true，生产 CSS 已含 `.timeframe-group` 底框与 84px 条目规则。划线工具行为、指标开关逻辑与资金链路未改动。

## Web 持仓盈亏汇总底框（2026-12-01）

`PositionsDock.tsx` 顶栏汇总去掉盈利单／亏损单前的 `<em>` 计数；`styles.css` 将 `.positions-dock-pnl-summary` 改为统一底框（1px 边框＋6px 圆角＋`--bg-elevated` 背景），条目间用 `border-left` 竖线分隔，标签与数字改为 4px 紧贴（移除 112px／56px 固定宽与右对齐）。窄屏媒体查询仅对批量按钮组保留 gap 收缩。

**验证范围**：`tsc --noEmit`、`npm test`（`transactionDrawer.test.mjs` 契约更新为“无计数＋底框＋竖线”）、`npm run build` 与 `git diff --check` 通过；本地隔离 sqlite＋`/v1/position/list` 桩下内置浏览器打开交易抽屉实测底框、竖线、间距与计数移除渲染正确并截图确认。线上双入口资源哈希一致、health 全 true，生产 CSS 含底框规则、JS 不再渲染计数。批量平仓与资金链路未改动。

## Web 信号观察列表（2026-12-01）

行情页左栏信号栏新增“观察列表”页签与每行星形观察按钮，观察状态经 `/api/web/settings` 的 `signalWatchlist` 键按账号持久化（`server/web/validation.py` 白名单＋数组校验，`lib/account.ts` 偏好键，`SignalMarketRail.tsx` 切换与过滤，`signal-market-rail.css` 橙红配色）。观察列表汇总不限类型，周期按钮覆盖 `15m／1h／4h／1D`；计数与筛选基于最近 3 天窗口。

**验证范围**：`tsc --noEmit`、`npm test`（22 项）、`npm run build`、后端 `web` 22 项测试（含新增观察列表保存／重置／非法值拒绝用例）与 `git diff --check` 通过。本地隔离 sqlite＋行情／信号 fetch 桩下内置浏览器实测：观察页签置顶且橙红渲染（`#FF5C33`），星标点击后 EMA 列表内 BTC／SOL 星标填充且观察页签计数为 2，切到观察列表仅显示这两条，云端 PATCH 409 冲突后自动重试 200，数据库 `signalWatchlist` 落库，重载并重新打桩后观察状态从云端恢复。生产双入口 5 项资源哈希一致，`test@qq.com` 账号设置接口保存／重置／非法值拒绝验证后已恢复为空。未改动信号计算、交易与资金链路；未执行真实开平仓。

## Web 信号验证界面重构与历史待核对字号（2026-12-01）

信号验证左栏顺序改为“信号→搜索币种→周期→开始验证”。“信号”改为自定义下拉 `VerifyTypeSelect`（按钮＋listbox 浮层，Esc／点击外部关闭），不再使用系统原生 `select`；搜索币种复用行情公共搜索框：`search-box search-trigger` 触发按钮打开与“添加自选”同规格的 `market-watchlist-dialog` 弹窗（`watchlist-search` 输入＋结果计数），选中后触发按钮与绿色 chip 同步显示并可取消。开始验证的结果以信号列表同款 `signal-market-item` 行（币种＋周期徽章＋相对时间）显示在左栏下方，K 线改为右侧大块区域 `signal-verify-chart` 内嵌同款 `KlineChart`，取消小图弹窗；单条点击按该条周期定位，再次“开始验证”重看当前周期全部点位，窄屏（≤700px）K 线区域最小 430px 高。持仓抽屉历史页签手动开单行的盈亏列“待核对”统一为与盈亏比列一致的 `500 11px` 字号。

验证：本地后端＋内置浏览器网络替身实测自定义下拉选择、币种弹窗过滤（`doge`→1 条）、选中 chip、1h 验证 3 条结果与自动大 K 线（3 标记）、单条定位（1 标记）与重验恢复、全部周期合并 4 条并按最新周期出图；线上 CSS 复核含 `signal-verify-dropdown-trigger`、`signal-verify-chart-body` 与 `header>.pd-muted{font:500 11px}`，health 全 true。`npm test`、`npm run build`、`git diff --check` 与 Maker 相关后端 155 项通过。桌面宽度视口下的整页截图因浏览器面板仅 525px 宽未复核，结构由无障碍树与线上样式确认；未执行真实交易或账号写入。随 `7e76ca4` 同源发布，见[运维](operations.md)。

## Web 持仓统计与手动仓历史信息（2026-12-01）

盈亏栏改为“数量＋类型＋金额”的紧凑顺序，盈利单和亏损单显示为“3 盈利单”“2 亏损单”，总盈亏只显示金额并按正负使用绿／红颜色。历史页读取本地快照后，依据 `exchange_refresh_required` 自动刷新完整历史，手动仓显示“手动”标记，成交价、盈亏、盈亏比、手续费和资金费按可用数据展示，未知字段显示“待核对”。

Web `npm test`、`npm run build` 和 `git diff --check` 通过，未执行真实交易。

## Web 持仓盈亏汇总与批量平仓（2026-12-01）

持仓抽屉右侧新增盈利单、亏损单和总盈亏统计，金额沿用当前价估值，数量按持仓行分组。新增一键平盈利单、一键平亏损单和一键平全部单，默认一次确认后按当前顺序逐笔提交既有 `position-close` 命令。会话内“无需确认”开关移到持仓／委托／历史共用顶栏，并固定统计数字与按钮宽度，批量完成后汇总成功、失败和待确认数量，未知结果不自动重试。

Web `npm test`、`npm run build` 和 `git diff --check` 通过，未执行真实平仓或资金操作。

## Web 持仓整行打开 K 线与开仓前置错误（2026-12-01）

持仓列表将币种、方向、仓位、保证金、开仓价、现价、盈亏、手续费和保护价格等非操作区域统一接入当前币种 K 线导航，支持 Enter／Space 键盘打开。自动止盈和立即平仓按钮阻止事件冒泡，仍只执行各自操作。开仓市价、限价和追单的持仓上限、资金和止盈策略前置失败会立即结束 `TradeOpenRequest` 并保留原始文案，Web 在收到 `FAILED` 后立即关闭确认层并显示错误。

`frontend/trade-web` 的 `npm test`、`npm run build` 和交易相关后端 163 项、日本信号模块 64 项通过。新增持仓行点击契约回归通过，`git diff --check` 通过。未执行真实开仓、平仓、撤单或资金操作。

## 翻多 MACD 反转（2026-12-01）

新增 `st-macd-reversal`，由日本独立 scheduler 扫描并写入既有信号记录表。MACD 采用 12／26／9，死叉两线均在 0 轴上方。两根反向 K 线分别严格超过 70% 实体比例，后一根实体严格超过前一根 70%，两根振幅严格超过此前 30 根平均振幅的 50%。EMA55／EMA155 交叉徽标和完整指标证据随记录返回。测试覆盖死叉零轴、EMA 多头排列、方向、实体和振幅边界、EMA 徽标、首尔模式禁止扫描。Web API 验证、列表行徽标和历史验证沿用现有流程。

验证结果为日本 `signal_engine` 73 项、Web 后端 21 项、Web `npm test` 和生产构建通过。真实运行中四周期均为 0 条自然新信号，属于当前行情条件结果，API 与首尔反代一致。规则使用 Supertrend 10×6、EMA21／55／144／155 和 MACD 12／26／9，个人图表参数不会改变日本公共扫描参数。

## 翻转后 EMA144 接触（2026-12-03）

新增 `st-ema144-touch`，支持 15m／1h／4h／1d 全部周期。每次 Supertrend `up/down` 方向翻转后，取翻转之后第一根仍保持该方向、EMA21／55／144 同向排列、K 线覆盖 EMA144 的已收盘 K 线。多头使用 EMA21 > EMA55 且 EMA21 > EMA144，空头使用 EMA21 < EMA55 且 EMA21 < EMA144，触发 K 线阴阳不设限（不要求 EMA55 越过 EMA144——翻多/翻空初期慢线滞后，原版本完整三线排列会漏掉这类简单信号。`RULE_VERSION` 已升 `3`：版本 2 放宽三线排列，版本 3 去掉阳线／阴线方向要求）。EMA144 的等值触及和影线刺穿均计入，翻转根不计入，后续相反翻转会开启新的事件。历史与实时共用 `detect_hits`，记录保存到已有 `PatternSignal` 表，不接入交易。

测试覆盖多空翻转、翻转根排除、每次翻转首次候选、未触及 EMA144、不论阴阳（多头阴线、空头阳线各一条仍命中）、多周期命中（1h）和 Web 信号契约。日本与首尔的职责仍分别是本地计算和反代展示。

## EMA 多头回踩增加 Supertrend 60 根窗口（2026-12-01）

`ema-pullback` 现在要求触发 K 线位于最近一次 Supertrend 从空转多后的第 1～60 根（边界包含）内，然后继续执行原 EMA21／55／144 排列满 30 根、下影线回踩和收盘条件。Supertrend 复用现有 Web 10×6 算法，使用 `up/down` 方向语义；扫描和历史接口读取完整 OHLC，并过滤未收盘 K 线。历史／实时共用 `pullback_hits`，缓存键升级为 `signal:list:v3`。

隔离回归新增 b+1、b+60 命中和 b+61 拒绝，另覆盖 Supertrend 翻转窗口中间再次翻空时不额外增加“t 仍多头”的限制、完整 OHLC 查询、未收盘过滤及旧规则边界。规则变化只影响日本信号后端，不需要首尔 Web 源码或数据库迁移。

已部署并核对：8.216.45.0（日本服务器）运行 `integrated-signal-69fc2fa`，47.80.22.243（首尔服务器）反代读取结果正常；首尔 Web 说明同步到 `trade-web-20261201-ema60-69fc2fa`。日本直连与首尔代理的 1h 列表结果一致，健康检查和 `git diff --check` 通过。

## 行情搜索弹窗与币种跳转（2026-12-01）

行情栏搜索入口改为按钮，直接打开现有自选搜索弹窗，移除行情栏内的“添加自选”按钮。弹窗结果保留加自选操作，点击币种名称会关闭弹窗并切换当前 K 线。Web 单元测试、生产构建和本地浏览器回归通过，浏览器回归覆盖桌面入口、弹窗、ETH 搜索结果及点击跳转。

## 最近信号列表缓存缺失回归（2026-11-30）

隔离测试在冷缓存下禁止调用 EMA 全市场扫描，旧代码会在列表请求中触发断言，修复后返回有效响应并标记 EMA 快照待生成。日本独立信号模式 63 项测试和 migration 漂移检查通过，覆盖单币种固定起点缺失时推进行情池其余币种、已有形态记录、4 小时时间边界及历史验证接口。

## Web 交易抽屉下边缘调整高度（2026-11-30）

移除标题栏下方的小横杠，将全宽 8px 透明拖动区域固定在抽屉下边缘，悬停为 `ns-resize` 上下调整光标。向下拖增高、向上拖缩小，仅接收主指针左键，pointer capture 保证移出边缘后仍能拖动并在松开／取消／丢失捕获时结束。键盘上下方向与底边移动一致，保留原高度上下限和关闭重开后的高度。

真实 App／KlineChart 的全量本地网络替身验证下边缘命中区域与抽屉底边相差 1px 边框、内部无横杠节点、光标为 `ns-resize`；鼠标下拖 120px 后 182→302px，上拖 100px 后 302→202px，继续上拖钳制 182px、向下越界拖动钳制 544px，释放后清除调整态。深浅主题均检查顶部无小横杠，未操作真实账户或交易。临时入口已移除，保存在忽略目录 `.integration-runtime/DrawerBottomEdgeNov30/`。Web 全套测试和生产构建通过，双入口全部 10 项资源哈希及健康检查通过；发布见[运维](operations.md)。

## Web 行情顶部与底部筛选（2026-11-30）

Web 测试覆盖六个分类、榜单按距高低点排序、5% 边界、突破、双榜重叠和缺失日线。真实 Web 加本地行情替身在 1440px 深色和 390px 浅色分别通过三列双行和两榜顺序验证。Django 定向 73 项测试覆盖两年窗口、UTC 截止日清理、新上市币种、日线快照缓存读取、旧维护任务续补及分类偏好持久化。日本独立信号模式 62 项测试和日线 365 天配置检查通过。Web 构建和 Django migration 漂移检查通过。

## Web 主图价格与持仓标签裁切（2026-11-30）

止盈／止损、开仓、浮盈亏的 DOM 标签原先按整个图表容器高度定位，层级覆盖 MACD／RSI。现按主 pane 实际高度限制持仓标签层和绘图横线右轴标签层，并使用 `overflow:hidden` 裁切整张卡片；主 pane 独立 `ResizeObserver` 在拖分隔线及开关附图时同步裁切高度，手动纵向拖图同步更新持仓标签坐标。

真实 App／KlineChart 加本地网络替身复现旧版：主图 392px、标签层却为 591px，止损卡片底部在主图外仍可见。修复后两者同为 392px，底边半张被裁、整体越界隐藏；主图 210／380px、附图关闭后 476／560px 和交易抽屉展开后 264.5px 均同步。深浅色、顶部边界和横线右轴价格卡已验收（卡片底部 558.5px，被 551.5px 的主图边界裁切）。临时入口已删除，证据位于忽略目录 `.integration-runtime/PositionLabelClipNov30/`；未访问真实账号或执行交易。

追加右键范围修正：只在主图绘图区开启菜单，MACD／RSI、时间轴和右侧价格轴均不触发。菜单移为图表容器的兄弟浮层，显示前安装原生事件拦截；按菜单实际宽高夹持主图范围，主图尺寸变化时重新定位。真实 App 本地替身验收四类排除区域、右下角开启（菜单底部与主图同为 497px）、缩小主图后重新夹持（315px），以及刷新／设为止损价／复制三项。菜单点击、滚轮、双击的图表捕获事件增量为 0，可视范围不受干扰；横线工具激活时复制不新增线条。临时入口已移除，证据同目录 `menu-verification.json`。

## 翻多长影回踩（2026-11-30）

第二信号仅在日本独立信号模式运行，新增迁移只创建识别记录与检查点，不接触交易表。隔离测试覆盖触及／等于／刺穿 EMA144、阴线、EMA55 尚低于 144、144 下行、未覆盖／短下影／宽均线拒绝、交叉／翻多窗口边界、十字实体、未收盘／预热／无效值／缺口、普通触碰不消费事件、最早候选、逐根／批量／JSON 恢复、数据库唯一约束、失败重试、历史 API 证据、旧线修订与晚到补线重放、重复 upsert 不重算，以及首尔模式禁止执行。600 点 Supertrend 数值和方向与实际 Web 函数逐点一致。

最终日本模式 `manage.py test signal_engine --noinput` 62 项通过；普通模式 `web`、行情历史存储／补全／活跃优先／HTTP 和目录相关 67 项通过。Web 全套 `npm test`、生产构建、两种模式的迁移漂移检查与 `git diff --check` 通过。浏览器替身确认第二类型的独立配置、历史和最近信号点击、重复定位、黄色向上三角横坐标与实际蜡烛相等且在最低价下方；截图与运行证据在忽略目录 `.integration-runtime/StEmaWickNov30/`。

只读导出 **8.216.45.0（日本服务器）** BTCUSDT 的 15m／1h／4h／1d 共 3119／3029／2189／364 根，逐根回放（每 97 根 JSON 保存恢复）与批量全部一致。1h 真实正样本为北京时间 2026-10-19 22:00，公开前缀夹具 SHA-256 `77f3138da62b347f04befedbe5185e9242cd6c332c5c76609155f4525f483da7`。原截图未能确定币种／时间对应关系，仍保留单独待验。

普通整合模式运行 Web 偏好与行情存储／接口相关测试；日本信号模式单独运行 `signal_engine`。不要把需要 `/api/market/*` 的整合 HTTP 测试直接用于精简信号 URLConf。扩大回归时发现既有 `MarketCoreTests.test_forming_bucket_survives_missing_source_minutes` 的期望与当前完整源桶校验矛盾；该源码与测试在本次之前已经存在，本次不改变行情聚合行为。具体最终通过数量及上线证据见运维记录。

已上线至 **8.216.45.0（日本服务器）**，**47.80.22.243（首尔服务器）** 配套 Web／配置接口及信号代理已验证；运行版本、备份归属及首轮初始化边界见[运维](operations.md#第二信号翻多长影回踩发布2026-11-30北京时间)。调整规则参数或指标口径时应提升 `RULE_VERSION`，以新版本重放，避免沿用旧参数检查点。

## 翻多回踩EMA144 放宽（2026-12-01）

按用户拍板删除长下影门槛：`RuleParameters` 去掉 `minLowerWickRangeRatio`／`minLowerWickBodyRatio`，回踩只要 `low ≤ EMA144 ≤ high`（实体或影线触及均可）。显示名改「翻多回踩EMA144」，`RULE_VERSION` 提升 `1→2`，信号类型 ID 与上报的 `lower_wick_range_ratio` 不变。检查点按 (币种, 周期, 类型, 版本) 身份新建并从日本保留行情重放，无新增迁移。

测试同步更新：长影门槛用例改为「实体触及无长影也命中」「未触及 EMA144 拒绝」；参数校验改用 `maxEmaSpreadRangeRatio` 非法值；回放用例的首根候选改为实体触及（245 根因 EMA21<EMA144 仍不消费事件，首根为 246）；日本 BTCUSDT 1h 夹具期望首根前移到 `1792404000000`。最终日本模式 `manage.py test signal_engine --noinput` 73 项通过；Web 全套 `npm test`、`tsc` 与生产构建通过。

发布从 `5c28919` 干净 detached worktree 构建打包（并发会话同时在改信号通知文件，避免半成品混入）。信号引擎 `integrated-signal-5c28919` 上线 **8.216.45.0（日本服务器）**，Web `trade-web-20261201-signal-ema144-5c28919` 上线 **47.80.22.243（首尔服务器）**；经首尔反代读取日本 15m 命中 BTCDOMUSDT `rule_version=2`、四项参数与新前端契约一致。运行版本与验收见[运维](operations.md#翻多回踩ema144-放宽发布2026-12-01北京时间)。

## Web 信号列表窗口高度与触发定位（2026-11-30）

配置区分组卡片按剩余窗口高度等高拉伸，卡片内部滚动；移除 460px／55vh 内容上限，并针对窄屏恢复 `100dvh` 父高度。检测简述紧随周期控件，窄屏换行。真实 App 的全量本地网络替身浏览器验收：1280×720 卡片高 490px／底边 672px，1440×1000 高 770px／底边 952px；498×860 窄屏四组同高 464.5px／底边 816px，短自选与长榜单均不撑长页面。

行情信号栏与历史验证传递触发时间并精确对齐实际蜡烛；已验收主图最近信号、27 天前历史定位、黄色三角可见、点击“自动”恢复最新、再次点击同条重新定位、普通切换周期清除旧目标。验证“全部周期”8 条历史后，打开最新信号所属的 15m 图，仅显示该周期 2 个标记，不把其他周期错标到 15m。补验历史接口首回空数据时显示缺失及“重试定位”，手动重试后第 2 次请求成功定位；加载中的“自动”可取消历史请求，提示消失、回到最新窗口。测试替身拦截所有 fetch 和 WebSocket，未操作真实账号或交易；临时入口已移除，证据代码保存在忽略目录 `.integration-runtime/WebSignalFocusNov30/`。

新增回归覆盖四种信号周期的收盘时间归桶、缺失 candle 不错定位、目标附近请求及取消、边界蜡烛居中；renderer 使用与图表库一致的 `originalData:{candleTime,value}` 结构，覆盖内部逻辑序号／Unix 时间分离、黄色三角的实际 x 坐标及有效价格数组，避免不显示标记和 formatter 崩溃。最终工作区测试、构建与发布结果见[运维](operations.md)。

## Web 手动扫描分组与验证信号下拉（2026-11-30）

扫描标的改为 `targetGroups` 数组，默认为空，必须通过标题后“＋”弹窗手动配置。旧 `targetGroup` 仅保留合法周期，不自动选中新分组；可选择多组、移除单组或全部清空。各组以 246px 大卡片横排，卡片内部为纵向行情行，超出宽度横向滚动；账号监测对多个组的合约集合去重，无组时不请求最近信号。周期行右侧补充 EMA 检测简述，两标题统一 12px／600。

验证模式使用现有信号定义构建原生下拉框，切换信号、币种或周期会取消上次历史请求并清空旧结果，迟到回包不能覆盖新选择。账户设置继续按字段合并，显式空组不会回落到旧单组。

Web 全套测试、生产构建和 `git diff --check` 通过；纯规则回归覆盖默认空、旧格式兼容、多组合并去重，偏好回归覆盖清空数组和迟到回执。隔离后端 `web` 18 项通过，正常整合模式系统检查及迁移漂移检查通过，无新增迁移。真实 App 的全量本地替身浏览器验收覆盖默认空、选择取消／多选确认、三张卡片纵向行与横向位置、保存恢复、A／B 账号及旧单组隔离、单组移除／全部清空、周期零选禁确认、两个标题 12px／600、深浅主题、验证信号下拉与 3 条历史查询、在途切周期不显示旧结果。临时入口已移除，未修改真实账号配置或执行交易；发布结果见[运维](operations.md)。

## Web 账号信号周期与扫描标的配置（2026-11-30）

独立信号页右侧由已检测列表改为配置区。默认检测 15m，加号打开原生 modal dialog，支持 15m／1h／4h／1d 勾选、取消不写、至少一项及按时长排序；下方四类扫描标的复用行情口径，币种卡片宽 230px 并横向换行，标题跟随分组。行情信号栏移除列表标题行，按账号配置只请求选定周期并匹配当前标的集合；公共扫描及独立历史验证继续复用原服务。

`signalConfigs` 通过原账号设置接口保存。Web 全套 `npm test` 与生产构建通过；新增纯逻辑回归覆盖周期缺省／规范化、标的排序和配置独立副本，真实 adapter 覆盖只请求配置周期，偏好回归覆盖字段合并及旧回执不清除新修改。后端隔离 `web` 15 项通过，含 6 项新增账号隔离、排序、非法值、缺省、稀疏合并及版本冲突测试；正常整合模式 check／migration 漂移检查通过，本轮无新增迁移。

真实 App 的本地替身浏览器验收覆盖默认 15 分钟、空选禁确定、取消不保存、先选 1 日再选 1 小时后显示 1 小时／1 日、四分组及市值／涨跌顺序、深浅色 230px 卡片横排、保存后重新挂载恢复、A／B 账号配置和自选隔离、行情栏仅显示已配置周期且无列表标题。临时入口已移除。未修改真实账号偏好或执行交易；部署与线上只读验收见[运维](operations.md)。

## Web 最近 4 小时信号（2026-11-30）

Web 测试覆盖 4 小时边界、无新请求时的行过期和分钟／小时显示。信号模式的 Django 测试覆盖扫描时剔除过期记录、缓存读取边界和历史回算。清理旧信号行使用日本信号模式专属数据迁移。

## Web 信号列表 3 天保留（2026-12-02）

后端 Redis 列表窗口改为 3 天后，Web 仍空白：前端 `signals.ts` 独立持有 4 小时 `RECENT_SIGNAL_WINDOW_MS`，`SignalMarketRail.tsx` 用 `signalsWithinFourHours` 把后端 3 天数据二次截回 4 小时，配置标的的信号全部超窗时列表为空。修复将前端窗口同步为 3 天，函数改名 `signalsWithinRetentionWindow(rows, now, windowMs = RECENT_SIGNAL_WINDOW_MS)` 并参数化；列表与观察列表计数用默认 3 天，浏览器通知 `fetchScopedSignals` 显式传 `NOTIFY_FRESH_WINDOW_MS`（4 小时）保持原预过滤不刷屏。Web 测试边界改为 3 天，`npm test` 与 `npm run build`（tsc）通过。

## Web 价格卡片与信号验证栏（2026-11-30）

右侧价格卡片收紧为币种／星标标题行和价格／两行涨跌数据内容行；价格左侧与币种对齐，涨跌额与涨跌幅在右侧，移除冗余价格文字及为星标预留的整行空白。信号验证左栏沿用行情信号栏的图标类型行、分隔线和“全部／15m／1h／4h／1D”周期按钮，搜索、币种选择及历史查询语义保留，移除重复标签和左栏长说明。

`npm ci`、Web 全套 `npm test`、`npm run build`、`git diff --check` 通过；只有既有 JavaScript 包体积提示。内置浏览器使用真实 App 与禁止外部请求／交易的本地替身，验证 BTC 正值、ETH 负值、价格在币种下方且涨跌列在其右侧；213px 宽价格卡高度 84px、无内部溢出。验证栏深浅色截图、全部周期查询合并 12 条历史、切到 15m 后清空旧结果均已核对。临时验收入口已移除，未执行真实交易或账号写入；发布结果见[运维](operations.md)。

## Web K 线与行情自选修正（2026-11-30，本地）

K 线菜单在菜单节点阻断原生指针、鼠标和滚轮事件；已有线条及测量拖点也只接受主指针左键。十字线卡片按当前价原生标签的字体与边距计算宽度、文字起点，价格行中心与横线重合，左侧为直角。颜色入口直接展开完整色盘，透明度滑杆使用项目绿色细轨道和百分比。

左栏移除重复助手入口与上方添加自选，自选分组列表顶部显示“☆ 添加自选”；弹窗的“已自选”可再次点击取消。市值前 20 原先实际按成交量截取，现复用后端市值快照及 Decimal 排序，无市值不补位。新增实际 adapter 回归覆盖反向成交量、倍数合约、缺失／非法市值、下架行情、20 项截断及快照缺失；自选 store 回归覆盖添加、保存、取消及保留其他项。既有后端 `SavedCatalogTests` 7 项通过，无需数据源或迁移改动。

内置浏览器使用真实 App／KlineChart 和全量本地网络替身验收：只保留右侧助手入口、自选顶部星标按钮、弹窗取消后重新添加，以及成交量反序时 BTC／ETH／SOL 仍按市值排列；图表菜单点击前后十字线价格和位置不变，激活绘图时右键及菜单点击不新增线条，已有横线右键不进入拖动。读取卡片几何确认 61px 宽、左侧圆角为 0，价格行中心与横线坐标一致；深浅色完整色盘、HEX 取消／RGB 确定及透明度键盘 16%→17% 已核对。临时验收入口已移除。

最终 Web `npm test`、`npm run build`、`git diff --check` 均通过；构建保留既有 JavaScript 包体超过 500KB 的提示。以上均为本地替身与构建验证，未执行真实交易或资金操作；修正已随 `f456cdb` 推送并部署到 **47.80.22.243（首尔服务器）**，见[运维](operations.md)。

## Web 行情／信号侧栏（2026-11-30）

新增 `SignalMarketRail`，双段选择器切换行情与最近信号；共享四周期读取、去重、排序与本地筛选。`tests/signals.test.ts` 已接入 `npm test`，覆盖四周期真实合并、稳定排序、不同周期身份、类型／周期筛选、无效响应、失败取消同组、预取消、解析中取消及 15 秒超时。Web 全套测试和生产构建通过，只有既有包体积提示；隔离后端 `web` 与 `SavedCatalogTests` 15 项通过，Django check、migration 漂移检查和 `git diff --check` 通过。

内置浏览器用本地替身验证四周期计数、全部／单周期筛选、选 ETH 4h 后主图仍为 ETH／4H、键盘 Enter 切回行情、空列表与失败重试入口；已查看 498px 窄屏、1440px 桌面及深浅色截图。临时验收页面移除，未执行真实交易。已随 `f172ec4` 推送并发布到 **47.80.22.243（首尔服务器）**；双入口 HTTP 资源哈希与 health 验证通过，浏览器 IP 入口确认加载新版资源，真实账号在线交互未验收。详见运维记录。

修复中文合约信号回归。沿实际四周期请求路径加入「哈基米USDT」，旧版复现“信号数据返回异常”，新版通过。回放线上四周期响应共 685 条，含 7 条中文合约信号。Web 全套测试与构建、后端定向 24 项、Django check 和迁移漂移检查通过。更广的行情核心测试有一项既有的缺分钟形成桶断言失败，已用提交基线复现。

## Web 行情自选与盘面卡片（2026-11-30）

Web 添加账号自选页签、居中币种搜索弹窗及盘面价格卡星标，复用 iOS 的自选接口；移除山寨列表并重排价格卡。`marketGroup` 校验允许 `watchlist`，保留旧 `alts` 兼容。无需数据库迁移。

`frontend/trade-web` 的 `npm test` 与 `npm run build` 通过，新增行为测试覆盖账号隔离、首读禁编辑、忙锁、失败重试、空列表、迟到读取／保存、15 秒超时与账号中止共同生效、中止后恢复编辑、永久校验失败后重新读取及 401 不跨账号重放。隔离 SQLite／LocMem 的 `web` 与 `market_stream.test_symbol_catalog.SavedCatalogTests` 共 **15 项通过**；新增页签偏好回归在旧校验下以 HTTP 400 失败，修复后通过。

内置浏览器使用本地账号、行情和自选保存替身，验证搜索 `sol/usdt`、添加后“已自选”禁用、星标取消／添加、刷新恢复、空列表、无搜索结果、Escape 关闭；已查看 498px 窄视口居中弹窗和 1440px 桌面深浅色价格卡。临时验收入口已移除。结果仅说明替身交互和本地逻辑通过，不代表真实账号跨设备或线上验收。`git diff --check` 通过，已随 `f172ec4` 推送并部署到 **47.80.22.243（首尔服务器）**，未执行真实交易或资金操作。

## Web 开仓回执与交易抽屉伸缩（2026-11-30，北京时间）

`TradePanel` 对已确认的开仓结果显示成功弹窗；“查看仓位”由 `TerminalApp` 刷新持仓、切回行情并打开 `PositionsDock`。Maker 等待状态只有在 `maker-status`／fallback 返回已成交后才进入成功弹窗，`PENDING_MAKER`、`PENDING_LIMIT`、失败和未知结果继续留在原等待或错误路径。Maker 绿色标记位于交易对摘要行，避免与开仓价数字混在一起。

`PositionsDock` 新增 pointer capture 拖动手柄和键盘方向键／Home／End 调整高度，限制在现有最小高度与当前工作区可用上限之间；关闭动画临时覆盖最小高度，重新打开保留上次高度。契约测试覆盖状态分支、宿主导航回调、手柄 ARIA 属性和最小高度规则。

本地验证：`cd frontend/trade-web && npm test`、`npm run build`、`git diff --check` 通过；未执行真实交易或资金动作，线上浏览器与实机交互仍需部署后验收。

## Web 持仓表头免确认控件布局（2026-11-30，本地）

持仓列表表头将“操作”和“无需确认”合并为“操作/无需确认”，勾选框紧跟在标题后方，并补充 `aria-label`；免确认状态和未勾选时的二次确认流程保持不变。`frontend/trade-web` 的 `npm test`、`npm run build`、`git diff --check` 均通过，未执行真实平仓；同源 Web 包沿既有 release 记录纳入 **47.80.22.243（首尔服务器）** 发布。

## 日本 EMA 多头回踩扫描窗口回归（2026-11-30）

信号模块行情只保存已完成 K 线，扫描窗口按当前墙上时间截取时可能少于 `LOOKBACK_BARS=220` 根，导致所有品种在 EMA 计算前被跳过。`server/signal_engine/ema.py` 为查询窗口增加两根周期余量，`signal_engine.tests.ScanIntervalTests` 新增完成 K 线滞后一周期仍能命中的回归；隔离 SQLite／LocMem 下 `signal_engine` **23 项通过**。实际 **8.216.45.0（日本服务器）** 部署后四周期均恢复非零扫描结果，详见[运维](operations.md#日本-ema-多头回踩扫描窗口修复2026-11-30北京时间)。

## Web 信号模块视觉统一（2026-11-30，本地）

保留信号页左右结构，统一为交易终端现有字体、字号、绿色选中态、红绿多空色、6px 圆角、1px 边框和紧凑间距；所有信号页样式限定在 `.signal-page` 下，避免覆盖盘面速览中的同名信号卡。信号列表、验证筛选、空态、错误态和 K 线弹层共用同一组控件与卡片规则。验证覆盖 `npm test`、`npm run build`、`git diff --check`，未执行真实交易。

## Web 指标开关持久化修复（2026-11-30，本地）

指标开关保存由 Django `/api/web/settings` 的 `chart.indicators` 校验接收并持久化；后端校验覆盖 enabled、周期、颜色、倍数和透明度，周期兼容 Web 使用的 `15m/1h/4h/1d` 小写后缀，并在合并时忽略旧版本遗留的未知顶层设置字段。刷新后禁用状态从云端设置恢复，不再回到默认启用。`web` Django 测试 6 项、Web `npm test`、`npm run build`、`manage.py check` 和 `makemigrations --check --dry-run` 通过。

## Web 绿色主题统一（2026-11-30）

以“开始验证”按钮的 `#00A88F` 为唯一产品绿色：导航选中态、指标默认颜色、K 线多头/正值、持仓状态、信号标记、绘图工具和账户 CTA 统一到同一 token；`mergeIndicatorSettings` 与本地划线读取会把旧的 `#2DBD85`、`#28A473`、`#2EBD85` 映射为新色。`frontend/trade-web` 的 `npm test`、`npm run build` 和 `git diff --check` 通过。已发布到 **47.80.22.243（首尔服务器）**：Web release `trade-web-20261130-trade-feedback-798c374`，双入口资源哈希一致，health 三项通过。

## Web 持仓免确认平仓（2026-11-29，本地）

持仓列表表头“操作”右侧新增小勾选框“无需确认”，默认不勾选且只在当前交易抽屉会话内生效。未勾选时“立即平仓”继续打开二次确认；勾选后直接复用现有 `position-close` 命令提交与结果轮询，不改后端交易安全链路，也未执行真实平仓。`frontend/trade-web` 的 `npm test`、`npm run build`、`git diff --check` 均通过；构建保留已有 JavaScript 包体积提示。

## Web 价格条拖拽后自动按钮降级手动（2026-11-29，本地→已发布）

修复：auto 模式下拖拽/拉伸右侧价格条后，价格轴离开自动缩放（autoScale 关闭）、图表已可自由移动，但右下角"自动"按钮仍显示选中。改为在指针松开（window `pointerup`）时检查 `chart.priceScale("right", 0).options().autoScale`，若 auto 模式且已关闭则同步降级 `viewMode=manual` 并取消按钮选中（`viewModeApplyRef.current("manual")`）。简化实现：不检测按下位置（原方案按右侧价格条区域判定，在价格轴不可见环境下 `width()` 为 0 会失效）；auto 模式下唯一能关闭 autoScale 的指针操作就是拖拽价格条，因此只需在松手时查状态即可，无需轴拖拽标志。点击"自动"按钮仍走 `resetView()` 恢复全部 pane 的 autoScale 并回自动留白视口。

本地后端（`DEBUG=true DB_ENGINE=sqlite3 USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false server/.venv/bin/python server/manage.py runserver 127.0.0.1:8000`）＋内置浏览器登录 qoder-verify 系验收账号实测：注入数据后 chart 经 `window.__chart`（DEV 暴露）访问——`setAutoScale(false)` 模拟拖拽后库状态＋向 stage 派发真实 pointerdown、向 window 派发 pointerup，按钮 `aria-pressed` 从 `true`＋`active` 类降级为 `false`＋无类；再点击"自动"恢复选中且 `resetView` 复位 autoScale（本地无蜡烛数据时 autoScale 复位受 `if (!length) return` 保护，真实环境有数据正常复位）。`frontend/trade-web` 的 `npm test`（新增断言：无 `axisDrag` 残留、pointerup 含 autoScale 检查与三处降级赋值）、`npm run build`、`git diff --check` 通过。**已发布**：提交 `7880efc` release `trade-web-20261129-axisdrag-7880efc` 已原子切换到 47.80.22.243（首尔服务器），双入口哈希一致（详见 operations.md），未推送 GitHub，未做真实交易或资金操作。

## Web 自动/手动按钮移到图表右下角（2026-11-29，本地）

K 线自动/手动切换按钮从顶部工具栏移到图表右下角（价格条×时间条交叉区）：`KlineChart.tsx` 将按钮从 `toolbar-right` 移入 `kline-stage`，`.view-mode` 改为 `position: absolute; right: 8px; bottom: 8px; z-index: 5`。去掉描边：`border: 0`，选中态只保留浅绿（`color: var(--green)` 加粗＋12% 绿底），未选中态保持透明底灰字。

本地后端＋内置浏览器登录 qoder-verify 系验收账号实测：按钮 computed 位于图表 stage 右下角 8px/8px、`border: 0px`、选中态 `rgb(0,168,143)`＋12% 绿底、未选中透明底 `rgb(238,240,243)`；点击在 自动（pressed=true，绿）／手动（pressed=false，灰）间正确切换。`frontend/trade-web` 的 `npm test` 共 11 组、`npm run build`、`git diff --check` 通过；未部署、未推送，未做真实交易或资金操作。仅本地隔离库为 qoder-verify 验收账号重置测试密码。

## Web 顶部交易抽屉开合动画（2026-11-29，本地）

交易抽屉打开／收起改为有过程的推开与收纳：`.positions-dock` 增加 `transition: height .24s ease`，关闭态用 `.dock-closing`（height 0）。`PositionsDock` 不再在 `open=false` 时立即卸载，而是保留挂载至收起动画结束后（320ms 定时）再卸载；打开时先以 0 高挂载，双 rAF 翻转后过渡到完整高度。状态收敛不依赖动画帧：打开路径带 500ms 兜底超时，rAF 被隐藏页节流／冻结时仍能展开到完整高度，无静默卡死；收起路径始终在 320ms 后卸载。

本地后端（`DEBUG=true DB_ENGINE=sqlite3 USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false server/.venv/bin/python server/manage.py runserver 127.0.0.1:8000`）＋内置浏览器登录 qoder-verify 系验收账号实测：打开挂载 h=0（`dock-closing`）→ 翻转后收敛 182px（`transition-property: height`、`transition-duration: 0.24s` 生效）；收起采样到中间帧 h=125 后卸载，按钮 `aria-expanded` 随状态翻转。内置浏览器表面间歇不可见导致无法逐帧目测与截图，平滑性由 CSS 过渡与挂载→翻转分帧保证。`frontend/trade-web` 的 `npm test`、`npm run build`、`git diff --check` 通过；未部署、未推送，未做真实交易或资金操作。

## Web 顶部交易抽屉与三页签（2026-11-29，本地）

`PositionsDock` 插入 K 线工具栏下方的正常布局流，使用“持仓／委托／历史”页签。展开时由 K 线 stage 自然收缩，工具栏保持独立。委托页复用 `/v1/trade/order/list`，撤单与追单继续通过既有 `limit-cancel`、`limit-chase` 幂等命令，历史页复用 `/v1/position/history`。K 线工具栏移除刷新按钮并由 App 注入带图标的“交易”开关按钮，自动缩放按钮补充图标，底部状态栏不再承载抽屉开关。委托和历史使用单行信息列，操作列与持仓对齐。

`frontend/trade-web` 的 `npm test` 与 `npm run build` 通过。构建仍有既有 JavaScript 包体超过 500KB 的提示，不影响构建成功。未修改后端交易逻辑，未执行真实撤单、追单或平仓。

委托与历史列表最多显示 4 条，抽屉高度统一使用持仓列表高度，单行信息字体与持仓表格一致，交易按钮箭头按打开／收起状态切换，抽屉内部不再显示额外收起按钮。

## iOS K 线实时链路全面改造（2026-11-28，本地）

`RealtimeClient` 支持按 lane 过滤事件，行情页分别消费控制、K 线和 ticker 流。K 线 lane 使用较大的有界缓冲并在丢弃时触发既有 REST 恢复，ticker lane 使用单值有界缓冲，账户和其他页面继续使用原 `events()` 行为。`MarketRealtimeStore` actor 在图表入口做 symbol、eventTime 和重复包校验。`KlineIngressState` 兼容新 `closedSequence`，收盘水位缺口仍进入恢复状态。`ChartFrameScheduler` 在 16 ms 刷新窗口内合并 forming 帧，收盘帧和恢复帧立即提交。

验证使用 iOS 27.2 `RefreshTest` 模拟器。

```bash
xcodebuild build-for-testing -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool \
  -destination 'platform=iOS Simulator,id=6109F846-093F-4FBD-A19C-BD17028E9D63' \
  -parallel-testing-enabled NO CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=-

xcodebuild test -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool \
  -destination 'platform=iOS Simulator,id=6109F846-093F-4FBD-A19C-BD17028E9D63' \
  -only-testing:TradeToolTests/MarketRealtimeStoreTests \
  -parallel-testing-enabled NO CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=-

xcodebuild test -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool \
  -destination 'platform=iOS Simulator,id=6109F846-093F-4FBD-A19C-BD17028E9D63' \
  -only-testing:TradeToolTests/ChartEngineCoreTests \
  -parallel-testing-enabled NO CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=-
```

以上构建与两个测试集合均通过。另有 `ServerSwitchingTests` 的首个 ready、快照交接、重连保留旧帧和周期切换取消旧请求 4 项通过。结果不替代真实 iPhone、TestFlight 或生产网络验收。

## Web 实时行情分流与缺口恢复（2026-11-28，本地）

Web `marketRealtime` 改为共享订阅状态下的 ticker／K 线双 WebSocket。ticker 连接订阅 `market.ticker.batch`，每个快照只发送一条批量消息，前端仍按 500ms 合并更新左侧列表。K 线连接只订阅当前交易对的 1m 实时流。ASGI 每连接出站队列对 K 线、历史和私有事件优先，旧逐交易对 ticker 使用 latest-wins。K 线保留全局 sequence，并为 closed 事件增加独立 `closedSequence`，客户端检测 closed 跳号后沿用图表现有历史读取路径恢复，iOS 旧 ingress 继续使用全局连续 sequence。

验证命令和结果如下。

- `frontend/trade-web` 的 `npm test` 共 11 组确定性检查通过，`npm run build` 通过。
- `DEBUG=true DB_ENGINE=sqlite3 USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false .venv/bin/python manage.py test market_stream.test_coordination market_stream.test_fast_path.BrowserWebSocketAuthTests market_stream.test_fast_path.LiveFastPathTests --verbosity 1` 共 26 项通过。
- 同环境 `market_stream.test_fanout` 共 11 项通过，其中 7 项需要显式隔离 Redis 的协议测试按既有条件跳过。

本轮没有部署到 47.80.22.243（首尔服务器），没有修改 iOS ticker 协议，也没有真实交易或资金操作。线上仍需登录后的 Web 端到端采样验证 eventTime 到 renderData 的延迟分段。

## Web 新版多空测量工具整合（2026-11-27）

从 `/Users/apple/work/trade-web` 接入 `PositionToolOverlay`、`lib/positionTools.ts`、`position-tools.css` 和计算测试。`KlineChart` 现在只负责图表、行情和持仓线，测量交互由独立覆盖层承载，覆盖层高度跟随主 pane，MACD／StochRSI 副图不参与绘制区域。旧的 `MeasureKind`、RR2／斐波那契绘制、周期栏测量按钮和右键“清除测量”已移除。多头／空头改为周期栏后的图标按钮，测量状态保存于浏览器 `localStorage`，不再写入账号设置或 Django Web 设置接口。默认新建区域设为最小高度并保持初始 1:1 盈亏距离，水平线使用抓手光标，整个区域支持上下左右平移。

2026-11-27 更新测量框编辑态。选中后显示左上、左下和中部左右四个圆角拖拽点，顶部／底部水平边和左右边均可调整，未悬停或选中时中部只显示 RR。悬停或选中时显示方向和浮动盈亏，止盈／止损标签只显示价格并隐藏百分比。

同日新增横线／竖线工具。图形使用 K 线数据坐标锚定，创建后自动失焦，选中后编辑条提供粗细、实线／虚线、颜色和删除，配置保存于浏览器 `localStorage`。

本地浏览器登录隔离测试账号后，验证多头按钮激活、参数面板展开、主图拖拽生成入场／止盈／止损线、RR／数量／风险／浮动盈亏展示和删除入口。Web `npm test`、`npm run build`、Django `DEBUG=true DB_ENGINE=sqlite3 USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false .venv/bin/python manage.py test web --noinput` 通过。测试仅使用本地隔离账号和行情替身，没有真实交易或资金操作。

## 持仓下拉刷新短阈值停留回位、划转上限提示与开仓超限文案（2026-11-26）

iOS 共用 `WebRefreshScrollView` 由系统 `.refreshable` 改回显式自定义刷新，回应真机"偶发不触发、触发距离过远、回位偏卡"反馈：触发距离固定 **56 pt**（与保留槽等高），显示距离钳制在 56 pt，深拉持手不再逐帧发布 SwiftUI 状态；松手才发请求，读取期间 `contentMargins` 保持下压 56 pt，新数据在读取阶段就位；结束后先 0.16 s 淡出指示器、**停留 0.2 s**、再 0.24 s 单次动画收回边距让卡片上移。观察器只挂最近的非分页纵向滚动宿主（跳过横向 `PositionNativePager`），隐藏页／离开取消任务并以 `refreshID` 拒绝迟到完成；保留 20 pt 指示器、`refresh.indicator` 无障碍标识与"刷新"无障碍动作。`WebRefreshInteractionTests`／`WebRefreshScrollViewTests` 覆盖阈值／钳制／回拉撤销／去重／松手触发／保留与收回／停用拒绝迟到完成（原 `WebNativeRefreshTests` 紧耦合系统控件，已替换）。

`USDTCapitalView` 划转页签在确认按钮上方居中显示弱化一行"合约资金上限 5000 USDT"（读服务端 `maximum_futures_balance`，未读取按固定 5000）。后端 `capital_precheck` 在 `futures_above_maximum` 随状态返回明确 `message`："合约资金超出 5000 USDT，请将超出部分转出后，再开仓。"（金额取 `maximum_futures_balance`）；iOS 预检失败直接展示该文案，命令路径 `_entry_capital_error` 同步措辞；`test_balance_cap` 增加文案断言。

Web `KlineChart` 右上角加"自动／手动"二选一：滚轮缩放或拖动（wheel／pointer）自动切手动，点"自动"恢复首屏缩放比（`INITIAL_VISIBLE_BARS`）并跟随最新 bar，切币／切周期回到自动；主图与副图、两副图之间的分割线改用更明显的主题色（dark `#5C6675`／light `#B8BFC9`）；所有序列 `crosshairMarkerVisible=false` 去掉十字线小圆点（保留竖横参考线）。

验证：后端 `trading.test_balance_cap trading.test_capital_wallet trading.tests.TradingApiTests` **223 项通过**（隔离 SQLite／LocMem＋交易所替身），`makemigrations --check` 无新增迁移；Web `npm test`／`npm run build` 通过，内置浏览器核对各序列十字线圆点已关闭、分割线色与自动／手动切换状态生效。iOS `TradeTool` Debug 模拟器编译与 `build-for-testing` 通过；刷新单测的模拟器 XCTest 执行因 CoreSimulator 设备目录／testmanagerd 环境故障多次未能启动（与历史多轮记录一致），不代表代码断言失败，待环境可用重跑。未执行真实交易、划转或保护单操作。

## Web K 线填充／指标设置／自适应高度（2026-11-26）

`lib/supertrendBand.ts` 以 `addCustomSeries` 自定义系列绘制收盘价与 Supertrend 之间的填充带（`update` 提供带 x 的 bars、`draw` 提供 priceConverter），反转处跳过四边形实现断开；填充色／透明度经闭包配置对象注入。`KlineChart` 的多／空线段在反转 bar 置 whitespace 留缺口。`lib/indicatorSettings.ts` 定义四指标配置与宽松合并（`mergeIndicatorSettings`），`IndicatorSettingsPanel` 提供启用勾选／参数／色值／填充透明度编辑，经 `usePreference("chart")` 持久化；`settings` 用 `useMemo` 稳定引用避免每渲染重跑 `setData`。副图比例用 `setStretchFactor(70/15/15)`，禁用副图置 0 折叠。首屏 64 根。

验证：`npm test`（含配置合并与自定义参数单测）、`npm run build`、`git diff --check` 通过；浏览器实测填充／断开／比例／禁用重分配／透明度联动／面板编辑。**注意**：内置浏览器面板隐藏时 `requestAnimationFrame` 暂停，lightweight-charts 异步布局不执行，副图会量到 0 高——须先 `tab.activate()` 让页面 visible 再测量／截图，勿误判为 pane API 失效。lightweight-charts 无官方左侧绘图工具栏，不实现。本轮未部署。

## Web 指标颜色编辑器（2026-11-30，本地）

指标设置中的颜色入口改为紧凑弹窗：默认显示并编辑六位十六进制 `#RRGGBB`，可切换 RGB 三通道输入；复制按钮始终复制规范化的大写十六进制值。编辑期间只保留本地草稿，点击“确定”才写回指标设置，“取消”丢弃修改。`npm test`、`npm run build`、`git diff --check` 覆盖本轮验证，未执行真实交易。

颜色弹窗改为 portal 到 `document.body` 的独立 fixed 浮层，脱离指标设置滚动容器，按触发按钮位置自动在下方或上方展开，避免被下方内容裁切；指标设置面板收回到约原高度一半（正常窗口约 420px），当前指标内容优先一屏显示，极窄窗口才由面板内部滚动。

颜色入口直接打开完整自绘色盘，色盘下方保留 HEX／RGB，移除中间的色盘开关按钮和原生 `<input type="color">`。HEX 使用可删除、可粘贴的文本输入框，RGB 三个通道统一加宽，两个模式的复制按钮等宽并靠右对齐。

颜色设置弹窗底部“取消／确定”按钮改为两列等宽布局，各占弹窗可用宽度的一半，中间保留 8px 间距并填满按钮区域。

## 撑压线尾部断线根因：visibleRange 下标≠逻辑序号（2026-11-26）

lightweight-charts v5 自定义系列 `PaneRendererCustomData.visibleRange` 的 from/to 是 **bars 数组下标**（`CustomBarItemData.time` 才是逻辑序号）。`supertrendLine.ts` 曾把下标范围与逻辑序号混用做右侧裁剪，Supertrend 预热空白根（约 9 根）造成偏移，尾部最新根被误删——表现为"填充在、撑压线没"（填充带 `supertrendBand.ts` 绘制时直读 `getVisibleLogicalRange()`，语义一致故正常）。现行规则：各自定义系列绘制裁剪与 autoscale 一律用实时逻辑范围（config.visibleRange 读取器），update 兜底范围须按 `data.bars` 把下标换算成逻辑序号；相邻同向连接判断继续用逻辑序号。复现方法：独立 harness 页仪表化 view.update/draw＋`chart.takeScreenshot()` 强制同步渲染（面板隐藏 rAF 暂停时异步布局不跑）＋canvas 像素探针断言尾部线段。契约测试 `klineChart.test.mjs` 锁定该模式。

## Web K 线改用 lightweight-charts 自建（2026-11-26）

`frontend/trade-web` 新增 `KlineChart.tsx` 与 `lib/chartIndicators.ts`，以 `lightweight-charts` v5 自绘替换 `TradingViewWidget`（已删除）。主图蜡烛＋EMA 21/55/144＋Supertrend 10×6（Wilder ATR），副图 MACD 12/26/9（柱=2×(DIF−DEA)）与 StochRSI 14/14/3/3，参数与暗／浅配色对齐 iOS `ChartEngine`。副图高度用绝对 `setStretchFactor` 固定 72px（`setHeight` 连续调用会互相干扰），并以 ResizeObserver 维持；首屏 `setVisibleLogicalRange` 固定 32 根。图表实例只挂载一次，切币／切周期经 AbortController＋生成守卫单次 `getKlines` 后 `setData`，尾根由 `BinanceStream` kline 事件 `update` 合并。周期栏 3m/5m/15m/1h/4h/1d（默认 15m），偏好仍走 `usePreference("chart")`。

验证：新增 `tests/chartIndicators.test.ts`（EMA／Supertrend／MACD ×2／StochRSI 边界）与 `tests/klineChart.test.mjs`（自建契约、副图 72、首屏 32、单实例单次加载），移除 `tradingViewWidget.test.mjs`。`npm test`、`npm run build`、`git diff --check` 通过。本地浏览器（隔离 SQLite＋只读行情）实测：四指标渲染、副图 row 高度 72/72、首屏约 32 根、切币与切周期各仅新增 1 条 `/api/market/klines`、深浅色主题、滚轮缩放。实时尾根推送需 ASGI 后端（本地 WSGI runserver 无 WebSocket），未部署静态产物、未做真实交易或资金操作。

## Web K 线初始可见数量调整（2026-11-26）

`TradingViewWidget` 将 legacy 偏好时间范围映射到更短的 Web Component `time-frame` 初始值，`2d`、`7d`、`1M`、`1y` 分别压缩为 `1d`、`3d`、`15d`、`6M`。契约测试锁定映射，Web `npm test`、`npm run build` 和 `git diff --check` 通过。

## Web K 线切币重复加载修复（2026-11-26）

主图 Web Component 的挂载 effect 不再依赖 `symbol`，切币由独立 effect 更新现有元素的 `symbol` 属性。主题、周期或账户偏好变化仍按原规则重建组件。契约测试锁定组件复用依赖，Web `npm test`、`npm run build` 和 `git diff --check` 通过。

## Web K 线顶部操作与底部空白修复（2026-11-26）

移除 `TradingViewWidget` 内部的自建周期栏，重置按钮和盘面速览展开入口通过同一个顶部 `chart-actions` 容器并排渲染。`tradingview-widget` 改为 `inset: 0`，Web Component 直接填充 stage 到状态栏上方。Web `npm test`、`npm run build` 和 `git diff --check` 通过。

## Web TradingView Web Component 切换（2026-11-26）

`TradingViewWidget` 现在使用官方 `tv-advanced-chart` Web Component 和 `https://widgets.tradingview-widget.com/w/zh_CN/tv-advanced-chart.js`。图表配置通过官方元素属性传入，包含四个原生 studies、浅深色主题、官方绘图工具栏和官方设置入口。`tv-widget-ready`、`tv-widget-error` 和元素属性观察器用于加载状态、重试和官方周期变化同步。

本地浏览器探针实际验证主图、EMA Ribbon、Supertrend、MACD、StochRSI、顶部周期控件、左侧绘图工具栏和右下角设置按钮；Web `npm test`、`npm run build` 和 `git diff --check` 通过。官方 `favorites.intervals` 在 public widget 中未生效，因此自建周期栏仍保留为六个快捷周期入口。

## Web TradingView 官方设置入口恢复（2026-11-26）

对照官方 legacy iframe 发现，整合版固定设置 `hide_top_toolbar: true`，会隐藏可编辑账号原本使用的 TradingView 官方工具栏。恢复为 `hide_top_toolbar: readOnly` 后，可编辑账号保留官方顶部工具栏，右下角 `main_series_scale_menu` 和 `show_chart_property_page` 继续负责官方设置页面，游客模式仍限制绘图操作。`header_settings` 一并加入启用 featureset。

验证结果如下。

- 隐藏工具栏和保留工具栏的官方 loader 对照探针均成功加载主图、MACD、StochRSI 和右下角官方设置入口。
- Web `npm test` 通过，包含 `hide_top_toolbar: readOnly` 和官方设置 featureset 契约。
- Web `npm run build` 和 `git diff --check` 通过。

## Web K 线区域跟随深浅色主题（2026-11-26）

`TerminalApp` 将页面主题传给 `TradingViewWidget`。官方 iframe 使用对应的 `theme`、`backgroundColor` 和 `gridColor`，图表 stage 通过 `data-chart-theme` 和 `--chart-surface` 同步外层周期栏、容器和占位区。主题变化会触发一次官方 iframe 重建，避免 TradingView 内部仍保留旧主题。

验证结果如下。

- Web `npm test` 通过，包含主题参数、外层主题表面色和官方设置 featureset 契约。
- Web `npm run build` 通过，产物只包含页面、JS/CSS 和 TradingView 官方 loader。
- `git diff --check` 通过。
- 浅色 TradingView 浏览器探针实际渲染主图、MACD 和 StochRSI，外层周期栏与状态栏保持浅色。
- 线上页面、资源和 `/integrated/v1/health` 已在 **47.80.22.243（首尔服务器）** 验收通过。线上浏览器已打开登录页，未使用真实账号提交登录或交易操作。

## Web TradingView 底部控件与图表展开入口修复（2026-11-26）

TradingView iframe 使用 `--chart-bottom-clearance: 24px` 保留底部控件区，MACD 的底部操作和官方设置入口不会贴近或进入全局状态栏。盘面速览展开按钮由 `TerminalApp` 作为 `insightToggle` 传入 `TradingViewWidget`，渲染在周期栏最右侧，状态和无障碍标签沿用原实现。

## Web TradingView 图表边界与周期栏修复（2026-11-26）

全局状态栏与图表工作区使用独立的 flex 边界。`workspace`、`chart-workspace` 和 `tradingview-stage` 均限制溢出，stage 使用 `height: 0` 加 flex 剩余空间计算，确保 TradingView iframe 的底边停在状态栏上方。周期栏按钮调整为 13px，最小宽度 46px、高度 31px。契约测试锁定状态栏层级、stage 高度和周期字号。

## Web TradingView 日线切换错误修复（2026-11-26）

legacy embed 对日线 `interval: "D"` 不接受同时存在的 `range` 参数。原实现把页面偏好的 `timeFrame: "1y"` 直接传成 `range: "1y"`，因此每次切换 1D 都打开 TradingView 错误弹窗。现在日线省略 `range`，分钟和小时周期继续传递页面时间范围。`tests/tradingViewWidget.test.mjs` 锁定该配置，D／1D 对照探针验证无 `range` 时正常加载。

## Web TradingView 原生附图默认加载修复（2026-11-26）

legacy embed 对 `studies` 的混合解析是本次缺失附图的根因。对象形式的 MA Ribbon／Supertrend 后面，字符串形式的 `STD;MACD` 和 `StochasticRSI@tv-basicstudies` 会被忽略；改成 `{ id, overlay: false, inputs: {} }` 后，两个 TradingView 原生 pane 均稳定出现。`tests/tradingViewWidget.test.mjs` 锁定对象描述，双图对照探针覆盖字符串／对象差异。

## Web TradingView 原生附图与首次挂载修复（2026-11-26）
## Web TradingView 原生附图与首次挂载修复（2026-11-26）

TradingView 主图现在使用一个 `STD;MA%Ribbon` study 聚合 EMA 21／55／144，并使用 `STD;Supertrend`、`STD;MACD` 和 `StochasticRSI@tv-basicstudies` 显示主图与两个原生附图。页面不再渲染自建设置按钮，右下角保留 TradingView iframe 自带的官方设置齿轮。图表主背景使用 Web 暗色画布 `#0c0d0f`，并保留页面自建六周期栏。

首次加载弹窗的原因是账号设置完成时，图表先使用旧的 `options` 挂载，随后又按云端周期和时间范围重建。`TradingViewWidget` 现在等待 `options` 与当前偏好同步后才创建 iframe，避免中断正在连接的第一次 TradingView 会话。`tests/tradingViewWidget.test.mjs` 覆盖偏好同步门槛、原生 MACD／StochRSI 和 TradingView-only 主图。

## Web TradingView legacy iframe 加载修复（2026-11-26）

原始 `trade-web` 使用 TradingView 官方 legacy Advanced Chart iframe。整合版曾改用 `widgets.tradingview-widget.com` 的 Web Component，增加了模块加载和自定义元素初始化链路，当前浏览器网络下会在图表内部显示 `Something went wrong`。现将 TradingView 官方 legacy loader 原样放入 `public/vendor/tradingview-advanced-chart.js`，由本站加载后继续生成 TradingView 官方 iframe，页面自建周期栏和自建 MACD／StochRSI 不变。切换周期或交易对时只重建一个官方 iframe，不再重建 Web Component 和外部 module loader。

`tests/tradingViewWidget.test.mjs` 锁定本站 loader、官方容器 class、TradingView-only 主图和 21／55／144 EMA 输入。Web `npm test` 和 `npm run build` 已通过。图表 iframe 仍连接 TradingView 官方域名，浏览器需要允许 `www.tradingview-widget.com`。

## Web 周期栏、EMA 配色与附图联动（2026-11-26）

`TradingViewWidget` 隐藏 TradingView 顶部工具栏并提供页面自建六周期按钮，周期值同步现有账户 `chart` preference。MACD 和 Stoch RSI 由 TradingView 原生 pane 管理，附图设置、隐藏、删除和高度拖拽均使用其官方入口。公共 legacy widget 不接受 MA Ribbon 的初始 plot 颜色覆盖，因此保留 TradingView 官方默认配色；EMA 颜色若必须固定为指定三色，需要具备 `studies_overrides` 的授权 Charting Library。`tests/indicatorLayout.test.mjs` 保留历史附图高度契约，当前生产组件不再挂载 `CompactIndicatorStrip`。

## Web TradingView-only K 线修复（2026-11-26，历史版本）

该版本曾使用 TradingView Web Component `https://widgets.tradingview-widget.com/w/en/tv-advanced-chart.js`。它已由上方 legacy iframe 修复替代。自建 SVG 主图仍已删除。

## Web K 线回退（2026-11-26）

（中间版本，已由上方 TradingView-only 修复替代。）曾用 `/api/market/klines` 渲染本地 SVG 回退；该实现已删除。

## 固定止损与资金上限调整（2026-11-25，本地）

普通／带单止损金额的服务端、iOS 和鸿蒙校验统一为 **50～300 USDT**；合约保留、补足、首仓及资金钱包规划统一使用 **5000 USDT** 上限。没有新增 migration，也没有批量改写已有止损配置、订单保护或已提交资金流水；前端仍从服务端计划读取实际资金阈值。

隔离 SQLite／LocMem 与交易所替身下，`accounts.test_fixed_stop_loss trading.test_balance_cap trading.test_capital_wallet trading.test_lead_mode` **137 项通过**，覆盖止损两端及超限拒绝、5000 上限的分币边界、普通／带单首仓预检、钱包补入和旧计划兼容。Django `check`、`makemigrations --check --dry-run`、Harmony 工程检查（14 配置、147 导入、55 资源）、Web `npm test`／`npm run build` 以及 iOS `TradeTool` Debug 模拟器编译均通过。后端与 Web 已随 `aff69f5` 发布到 47.80.22.243（首尔服务器）；未执行真实开仓、划转、归集或保护单操作，iOS TestFlight／实机仍单独验收。

## Web 前端整合回归（2026-11-25，本地）

`frontend/trade-web/` 使用 Node 依赖安装后执行 `npm test` 和 `npm run build`；确定性测试覆盖指标、快照、偏好合并和网络重试，构建使用 Vite 相对资源 base，部署路径为 `/integrated/market/`。Django 侧执行 `DEBUG=True DB_ENGINE=sqlite3 .venv/bin/python manage.py check`、`makemigrations --check`，并定向运行 `web`、`market_stream.test_fast_path.BrowserWebSocketAuthTests`、`mobile.tests.MobileAuthTests`。结果均通过；测试使用 SQLite／替身，没有部署、真实账户交易或资金动作。

发布后在线检查确认页面、SPA 深层路径和 JS/CSS 资源 200，`/integrated/v1/health` healthy；登录后的真实账号数据与 WSS 事件尚未由用户验收。

## 信号提醒清理核对（2026-11-25）

生产数据清理使用 **47.80.22.243（首尔服务器）** 的 Django ORM 事务和独立信号表备份完成；没有改动交易、仓位、资金或风险提醒表。清理前后计数、备份 gzip 校验和容器／health 复核记录见[运维](operations.md#信号提醒数据清理2026-11-25)与[变更](changes.md#2026-11-25清理现有信号提醒数据)。

## 手动前移止损回归（2026-11-25）

根因是保护对账用本地旧止损价判断交易所条件单是否完整，手动前移后又以旧价重建并取消更紧保护。现从同方向、全仓实时 `STOP_MARKET` 中选取更有利触发价，持久化当前止损和新 algo ID，保留初始止损基准；策略重建路径也复用该采纳逻辑。`trading.test_web_operation_logs`、`trading.test_stop_forward_regression`、`trading.test_external_positions` 定向 **58 项通过**；完整 `trading` **497 项通过**，均使用 SQLite／LocMem 和交易所替身，没有真实交易或保护单写入。

## 持仓卡片保证金与杠杆（2026-11-24，本地）

持仓卡片在“市价止损”后增加“保证金”和“杠杆”字段。后端 `/v1/position/list` 现在返回 `margin`：优先使用交易所持仓行的真实保证金，缺失时由名义价值除以杠杆计算；旧服务端响应则由客户端兼容计算。保证金显示为最多两位小数的 USDT，杠杆显示为 `xN`。

后端 `positions.test_external_api.ExternalPositionApiTests` **19 项通过**，覆盖交易所保证金与杠杆估算；iOS generic Debug-Seoul 模拟器 `build-for-testing` 通过。持仓卡显示测试与浅深色 UI 断言已加入；本轮一次模拟器 XCTest 因 testmanagerd Unix socket 环境故障未能启动，未发现编译错误，待环境可用时可重跑。没有真实交易、划转或保护单操作。

## K 线持仓操作与线框标签（2026-11-22，本地）

持仓模块左侧改为“查看持仓”、右侧改为“立即平仓”；同币种多空仓按所选仓位打开原平仓确认，策略项统一打开只读详情及执行日志。平仓保持原 `position-close` 处理流程，确认前校验账户／绑定、读取就绪和当前仓位身份；UNKNOWN／网络异常关闭重开时保留同命名空间 UUID，执行中不能手动关闭。成功立即唤起图表持仓重读。详情和日志继续使用原 `/v1/strategy/log`，不需要后端接口或迁移变更。

独立 iPhone 18 Pro／iOS 27.2 模拟器，`TradeTool`／Debug-Seoul 原生受影响集合 **66 项通过、0 失败（1.293 秒）**；覆盖仓位选择／身份、平仓请求恢复、图表持仓生命周期、订单标签与 B/S 标记、开仓门控、共享读取和策略选择。标签像素回归验证浅色淡底／深色暗底、同色描边和文字、金额负号颜色与轴区隔离，保留原几何和价格定位。纯 helper host 另 5 项通过。初次安装遇到原测试模拟器的小组件容器错误后，在本轮独立模拟器继续验证，没有改变产品签名设置。

实际 UI **5 项通过、0 失败（131.160 秒）**，覆盖持仓操作浅／深色、平仓确认取消（0 写请求）、策略详情与执行日志、同币种多空目标、UNKNOWN 平仓关闭重开复用同一 UUID／position ID、既有持仓杠杆入口和当前价盈亏回前台。渲染 host 重新执行 **4 项通过（0.235 秒）**，确认新描边／淡色填充不影响开仓价离屏浮盈、价格线夹边和零盈亏避让。最终截图已从 `UIFinal.xcresult` 导出并查看。

日志与结果保存在忽略目录 `.integration-runtime/ChartHoldingActionsNov22/`，原生结果为 `UnitFinal.xcresult`。独立只读审查确认精确仓位命令和原服务端校验仍被复用，未知请求恢复只承诺同命名空间重开，不承诺任意冷启动或切换绑定后的恢复；没有执行真实平仓、划转或保护单写入。

## 持仓线保留与当前价格盈亏（2026-11-22，本地）

真实 `USDTChartPositionsModel` 对照在监控启停、异常载荷及解绑晚回包三处确定失败，修复后 `ChartPositionLifecycleTests` host **10 项通过**；真实覆盖层源码对照中开仓价离屏后浮盈仍为 `+18 U`，但可见标签／绘制像素为 0，独立当前价格盈亏框修复后 **4 项通过**、恢复为 1 个标签／5080 像素，同时覆盖上下夹边、零盈亏避让和正常视口。命令为忽略目录内 `Lifecycle/run.py` 与 `Render/run_probe.py`，旧源和红绿日志保留。

`TradeTool`／Debug-Seoul、独立 iPhone 18 Pro／iOS 27.2 模拟器原生 **59 项通过、0 失败**，包含 `ChartPositionContextTests`、`ChartPositionLifecycleTests`、`ChartPositionEntryMarkerTests`、订单覆盖层、开仓门控和共享读取；`UnitFinal.xcresult` 保存结果。使用实际原生图表及无网络 DEBUG 仓位数据，检查盈利浅色、亏损深色、切回前台期间持仓读取延迟，以及原开仓／止损／止盈线和杠杆入口；不提交真实交易或保护写入。

实际 UI **2 个独立用例通过**：原有持仓／杠杆入口用例在 `UI.xcresult`，新增 `testChartCurrentPriceProfitLabelsSurviveForegroundReturn` 最终在 `UIFinal.xcresult` 通过。后者故意将首次之后的持仓读取延迟 5 秒，系统回前台动画结束后立即检查盈亏框仍存在，盈利浅色和亏损深色均通过；四张完整界面截图已导出并查看，位于 `FinalScreenshots/`。首轮截图抓到系统激活动画，未用作最终前台界面证据，已用等待动画结束的截图替换。

证据位于忽略目录 `.integration-runtime/PositionOverlayNov22/`。独立只读审查确认缓存仓位仅用于显示，`ready=false` 仍禁止新开仓，scope／绑定与请求代次隔离保留；此为本机和模拟器验证，不替代真实手机持仓／成交验收。

## iOS 前台网络与图表恢复（2026-11-22，本地）

真实传输／模型反馈确认两处恢复缺陷：缓存 offline 路径阻止前台重连；前台图表完整快照被随后的 ready／长返 stale-cover 再次取消。修复将路径重采限定在前台恢复，并仅复用同轮仍在途的完整快照，保留 ack 后校对、正常后续重连、账户／周期隔离和原 20 秒恢复截止。认证刷新因 cookie 轮换继续合并处理；资金／交易写入不参与恢复重放。

网络实际源码 host 命令 `python3 .integration-runtime/ForegroundRecoveryNov22/run_network.py`：**17 项通过、0 失败（24.227 秒）**；四个新增用例覆盖旧 offline、初次 healthy 不取消新 GET、真实 offline／旧回调隔离和旧 ready 不能跨连接发布。旧网络源码及单独移除 ready 身份检查均有确定失败对照。图表回归命令 `python3 frontend/ios-app/scripts/test_chart_recovery.py .integration-runtime/ForegroundRecoveryNov22/Pages`：**90 项通过、0 失败（27.201 秒）**，含 9 项新增前台恢复及既有管线回归；保留了重复取消、Root 回调反序及长返握手窗口的失败对照。既有 TTL 测试改在当前 5m 数据桶内固定缓存时钟，隔离“11 秒过期”与“跨 K 线桶”两种条件，不改变生产缓存逻辑或原断言。

最终 `TradeTool`／Debug-Seoul 原生模拟器受影响集合 **136 项通过、0 失败（53.837 秒）**，覆盖网络、HTTP、前台图表、服务器／会话切换、共享读取、资料取消及列表复用；使用 `xcodebuild test`、上述独立模拟器、`-parallel-testing-enabled NO`、临时模拟器签名，结果为 `iOSReleaseGate.xcresult`。资金页面状态 host 另 **8 项通过**。忽略目录中的 `verification.json` 汇总最终日志及源码哈希比对，网络／图表／资金 host 的输入均与最终源码一致；只读独立审查、`git diff --check` 和未追踪文件检查通过。

验证证据均位于忽略目录 `.integration-runtime/ForegroundRecoveryNov22/`。原预览模拟器出现小组件容器安装错误后，使用独立的 `TradeTools Foreground Recovery Nov22`／iPhone 18 Pro／iOS 27.2 验证；没有为此改变生产签名配置。首轮原生测试中一次 750 ms 握手等待超时，单项原样重跑 0.215 秒通过；最终用例同步检查新监测和连接已启动，最终握手预算 1.5 秒，并仍要求恰好两次连接，防止重试掩盖延迟。该预算是回归窗口，不是手机网络性能承诺。未执行真实交易／资金操作；本轮只做本地提交，没有部署、推送、TestFlight 或真机网络验收。

## 划转账户与金额卡片预览（2026-11-22，用户已确认）

iOS 划转三种方向共用上下两行账户卡、向下箭头及独立金额／红字原因卡，底部移除合计金额行。使用生产 `USDTCapitalView` 和 DEBUG 内存预检数据，从“我的 → 归集余额”实际打开原生 sheet；预览没有提交资金写入请求。

`TradeTool Chart Calibration`／Debug-Seoul 在独立 iPhone 18 Pro／iOS 27.2 模拟器构建通过；`WebParityUITests.testCapitalWalletRouteCardsPreview` **1 项通过、0 失败**，包含三种方向、深色、持仓阻断及合约达到 3000 上限的六张截图，全部导出并查看。实际资金页面读取／页签／提交身份逻辑的 host 回归 **8 项通过**。证据位于忽略目录 `.integration-runtime/CapitalWalletPreviewNov22/`，最终截图在其 `Preview/` 中。用户已看图确认效果，纳入本轮本地提交；没有部署、推送、TestFlight 或真机验收。

## 合约余额上限 3000 USDT（2026-11-22）

共享 `FUTURES_RETENTION_CAP` 调整为 `Decimal("3000")`，普通／带单预检、归集、钱包补入及补资提醒共用该值。带单提示与补资邮件从实际阈值生成金额；iOS 划转说明移除写死的旧 1000 金额，数值仍来自服务端计划。既有订单保护、已提交流水及止损额不迁移。

隔离 SQLite／LocMem、交易所替身：`trading.test_balance_cap trading.test_capital_wallet` **110 项通过（18.646 秒）**；`accounts.test_fixed_stop_loss trading.test_lead_mode` **27 项通过（17.727 秒）**。覆盖新上限分币边界、两条独立补入、旧计划失效及旧流水不重发；本轮未执行真实划转。最终 iOS Release 模拟器 build、Django `check` 和 `makemigrations --check --dry-run` 通过。完整回归与发布证据保存在忽略目录 `.integration-runtime/CapitalCap3000Nov22/`；本地和服务器验收分别记录。

完整 `accounts trading positions mobile` 使用既有禁外网运行器在隔离 SQLite／LocMem 中执行，**889 项通过、0 失败（249.630 秒）**，日志为 `backend-full-isolated.log`。第一轮普通运行遇到既有用例等待公共行情连接而提前停止，只执行了 542 项，不作为完整套件通过的证据。47.80.22.243（首尔服务器）的同源镜像在独立内网 MySQL／Redis、独立环境和测试数据目录中 **249 项全部通过**，包含并发、委托、事件投递及资金／保护回归；未使用生产数据库、生产凭证或外部网络。

## API 绑定连接地址（2026-11-21）

绑定请求使用 `/v1/api/bind`，由当前 `AppRuntime` 服务器地址拼接整合前缀。Release/TestFlight 的服务器列表已隔离本地 `127.0.0.1` 地址，避免旧 Debug 的 `selectedAPIOrigin` 让真机请求自身 localhost。当前整合入口为 `https://47.80.22.243/integrated/`；“设置 → 切换服务器 → 测试网络响应”可验证设备到入口的连接。服务器收到请求后再校验 Binance Futures API，权限或白名单错误会返回业务错误，不会表现为客户端无法连接服务器。

## iOS 冷启动会话恢复（2026-11-15）

有本地 Keychain 会话时，启动先显示缓存会话对应的主界面，`/api/auth/me` 在后台验证，避免网络或代理异常把 `RootView` 固定在启动页。后台验证最多等待 8 秒；退出和会话过期会取消它，并拒绝旧 token 的迟到结果。回归测试位于 `ServerSwitchingTests.testRestoreShowsCachedSessionBeforeNetworkValidationCompletes`，`ServerSwitchingTests` 共 9 项通过；本地 Debug iOS Simulator `build-for-testing` 通过。该结果不替代真实 iPhone、TestFlight 或实际代理网络验收。

## 固定资金规则、刷新及开仓反馈（2026-11-14）

止损 GET／POST 与余额脱钩，金额为 50～200 USDT（含边界、Decimal 最多两位小数），普通／带单各自保存；原百分比请求明确拒绝并提示更新客户端。合约归集上限与补足目标统一为 1000，开仓最低线仍为止损额的 1.5 倍，旧订单及历史配置不批量改写。新增预检及替身执行回归覆盖 `1000→0`、`1000.01→0.01`、`1000.50→0.50`。

Maker 的明确 `-5022` 拒单最多总共提交 3 次 GTX，每次先保存新价格；买价只降、卖价只升，数量／方向／止损冻结，不转市价。未知结果及未知后同 ID 重试只读核对；明确失败后再次提交前恢复 pending，避免后续超时仍残留 failed 而绕过未知保护。11 项 `trading.test_maker_repricing` 先复现失败再通过，187 项关联回归通过。

最终受影响后端完整命令：

```bash
PYTHON_DOTENV_DISABLED=1 DEBUG=true DB_ENGINE=sqlite3 USE_REDIS_CACHE=False \
RUN_SCHEDULER_IN_WEB=false server/.venv/bin/python server/manage.py test \
  accounts trading positions mobile --noinput
# 887 tests，0 failures，286.425 秒
```

均使用隔离数据库／缓存和交易所替身，不真实开平仓、划转或撤保护。鸿蒙 `npm run check` 通过、`npm test` 122／122；参考数据由现有 Swift 生成器重算，2×180 根 K 线和指标逐值一致，仅更新已变动的来源 SHA。

刷新诊断使用 HEAD 归档加相同 DEBUG 被动探针／实际 XCTest 手势，分别记录持手、释放、读取和归位；原生控件存在不作为可见动画证据。已确认旧版委托会额外读取账户资料／余额；普通委托滚动＋等价账户发布本轮未复现逆向跳动。初轮“先回位再下移”的统计混入启动读取，已撤回，不作为根因证据；最终统计仅在本次手势 arm 后累计。探针不发布 SwiftUI 状态、不修改 offset，Timer 使用 common run-loop mode，在拖动及松手后的指定时刻保存实际窗口图片。原生 `.refreshable` 由系统管理进度／占位／回弹，另以 pan 结束事件确保网络读取只在松手后开始；单次任务合并重复动作，隐藏页停用。翻页重复订单按业务 ID 合并，保留原槽位并接纳最新状态。

最终模拟器验证：原生受影响单测 **67／67**，包含网络恢复、共享读取、服务器切换、分页复用及刷新宿主；实际手势 UI 共 **9 个独立用例通过**，覆盖持仓／委托完整刷新、连续委托滚动、三页空列表、分页保持、页签位置、浅深成功弹窗、信号短拉／正式刷新和七类共用页面。修改后两页持手请求为 0、每次松手仅 1 次读取、加载期间保持至少 60 pt，账户资料／余额计数不增加，结束后回到原卡片锚点；持手和松手后指定时刻的真实窗口图已检查。最终旧版两页几何也通过（持仓保持区 56～109 pt、委托 56～77 pt，未复现二次下跳），旧版有效失败只有委托多读账户／资料，不能宣称完整复现手机闪烁。证据索引：忽略目录 `.integration-runtime/ScrollContinuityNov14/verification.json`。

切网诊断额外采用实际网络源码与本地真实 socket／挂起 HTTP，13 项通过并有旧代码失败对照；无接口变化的黑洞、前台旧 GET 槽位及会话代际问题已补覆盖，详见 [行情与网络](market-data.md#切网短暂断网与前台恢复2026-11-14本地验证)。完整发布和客户端包验收以 [运维](operations.md) 及 [TestFlight](testflight.md) 的实际记录为准；模拟器不等于真实 iPhone 电梯／蜂窝验收。

最后补齐静默 watchdog 同时释放 GET 读池后，同一受影响 iOS 集再次 **67／67、0 失败（29.922 秒）**，日志为 `.integration-runtime/FixedCapitalSmoothRefreshNov14/ios-affected-final.log`。源码 **`31f0625`** 已推送，完整镜像在 **47.80.22.243（首尔服务器）** 的独立 MySQL／Redis 中 **223 项通过**并完成发布；同一提交 Xcode Cloud Test／Archive 均成功，手机包安装与实机结果另行验收。

## 平仓后保护单清理延迟（2026-11-14，已部署）

只读取证确认 ZEC 空单于北京时间 17:30:45.650 平仓，所属止损／止盈于 17:32:37 才被陈旧订单补偿扫描撤销，延迟约 1 分 52 秒。快速保护对账和策略引擎原先在目标方向空仓时跳过完整成交关闭核对，留下仍活动的本地订单，因而已平仓残留清理任务也无法处理。

`trading/services.py` 让两条快速路径都核对完整成交锚点，成功后复用原子关闭／通知／按订单清理；无完整证据时空仓直接等待。空仓查证独立限频 30 秒，避免前一次有仓核对挡住首次平仓确认。新增 `trading.test_closed_cleanup` **4 项先失败、修复后全部通过**，覆盖有仓限频预热、空仓、同币种反向重开、部分成交证据、重复任务限频、证据补齐后恢复及通知／清理幂等。

隔离命令 `DEBUG=true DB_ENGINE=sqlite3 server/.venv/bin/python server/manage.py test trading positions mobile --noinput`：**776 项通过、0 失败**（248.323 秒）。独立只读审查无阻塞问题，`git diff --check` 通过；本轮无模型／迁移及客户端修改。

源码 `f542783` 已完整发布到 **47.80.22.243（首尔服务器）**。新镜像另在一次性 MySQL／Redis 上 **101 项通过**（含集成、通知、平仓清理和外部仓保护，使用隔离缓存／交易所替身，无外部网络），发布后六容器健康、运行文件一致、HTTPS health 三次通过。诊断只读，未执行人工交易或数据库清理。若首次核对时成交记录尚未可见，仍需等待空仓查证限频到期，不能保证零延迟。

## 手动仓保护与 Maker 追单（2026-11-14，后端已部署，客户端待发布）

后端将缺失／超额止损额度标记为 `config_required` 并告警；保护对账对精确止损数量、减仓换挂和条件止损与市价兜底竞态进行有界收敛；历史人工管理订单进入只读巡检；坏持仓行与扫描跳过均记录日志。Maker fallback 使用当前 ticker 和原止损参数重新计算目标数量，持久化 `fallback_client_order_id`／数量，未知结果按客户端 ID 恢复并只提交未成交余量。

验证：手动仓保护、发现、委托列表及 Maker／交易 API 定向回归共 **97 项通过**；完整 `trading positions mobile` **772 项通过、0 失败**。iOS `TradeTool` 与 `TradeTool Chart Calibration` 两个 scheme 的 `xcodebuild build-for-testing`（generic iOS Simulator，签名关闭）均通过。指定模拟器 UI 执行因 CoreSimulator 设备目录在启动期间被系统移除而未完成，不代表代码断言失败；未执行真实交易。`git diff --check` 已通过。

## 止损自动平仓恢复（2026-11-14，已部署）

提交 **`6e3f452`** 保留 **`2cdd280`** 的有效代码树，并回退 `7cad9a5` 的“只告警不平仓”改动。`external_positions` 对 `loss_exceeded`、`stop_crossed` 调用方向限定的市价平仓；止损保护缺失且已触价时由 `services.py` 进入紧急平仓并等待交易所空仓确认。

隔离运行器全量结果为 **1223 tests，0 失败，6 skipped**；远端一次性 MySQL／Redis 回归通过。未执行真实交易所写操作。

## 开仓强制止盈策略、策略不可手动取消（2026-11-13，后端已部署，客户端本地）

软件开仓必须绑定止盈策略且策略不可手动取消。后端：`TradeOpenView`／`LimitOrderCreateView` 对新建请求强制策略快照校验（恢复路径沿用原冻结意图）；`set-active {manual:true}` 拒绝；`StrategyCancelView` 一律拒绝；策略运行中持仓的手动止盈／保本入口拒绝（两者原会取消策略）；`adopt_entry_execution` 策略止盈预挂失败不再静默降级为手动止盈，策略保持运行由 10 秒引擎重试。iOS：开仓必选策略（`strategyValid` 要求有效策略，未选禁用提交）、策略页删除"手动止盈"行与 manual 提交、持仓卡片对策略运行中持仓隐藏手动止盈／保本按钮。鸿蒙：删除"取消自动止盈策略"按钮，手动止盈／保本区块按策略状态门控。

验证命令与结果（隔离 SQLite／LocMem＋交易所替身，无真实交易）：

```bash
DEBUG=true DB_ENGINE=sqlite3 server/.venv/bin/python server/manage.py test \
  trading.test_lead_mode trading.test_incomplete_fills positions.test_external_api \
  trading.test_strategy_loading trading.tests.TradingApiTests positions.tests.PositionApiTests --noinput
# 受影响定向批次全部通过（含策略必选、取消拒绝、手动止盈/保本门控、预挂失败保持运行）

DEBUG=true DB_ENGINE=sqlite3 server/.venv/bin/python server/manage.py test trading positions mobile --noinput
# Ran 763 tests ... OK（完整回归，0 失败）
```

iOS：`xcodebuild build-for-testing`（iPhone 18 Pro 模拟器）**TEST BUILD SUCCEEDED**；`StrategySelectionConfirmationTests`／`PositionStrategyPickerTests` **TEST EXECUTE SUCCEEDED**。测试夹具同步改为必选策略语义（开仓 payload 补策略、取消测试改拒绝断言、手动止盈机制测试改用未绑定策略订单）。

后端策略实现实际来自 **`2cdd280`**，已随 **`6e3f452`** 完整同源版本部署到 **47.80.22.243（首尔服务器）**；`7cad9a5` 是另一项系统主动平仓改动，已由 `6e3f452` 回滚。当前线上包含“预挂失败保持策略运行、10 秒重试、写策略失败日志”的路径；客户端仍只有源码/模拟器验证，不等同于 TestFlight 或实机安装。

## 手动仓保护链路可靠性加固（2026-11-13，已部署）

线上只读取证定位手动仓"不识别、不挂止损"的真实根因：两笔已成交的 Maker 开仓请求长期停在 `submitted`（收敛只由客户端页面读取触发），按币种阻塞了同币种新手动仓的后台纳管；用户 19:17 在币安手动开的 ETH 多单直到 21:13 打开 App 持仓页才被读路径纳管并挂止损，中间约 2 小时无保护。本轮按"可靠性可以分段，但任何一段不得静默卡死；要么有限时间自动收敛，要么显式告警交用户决策"的原则加固：

- `trading/views.py` 新增 `reconcile_open_requests` 与 `_reconcile_one_open_request`：30 秒调度（普通／带单）对未终态且未关联本地订单的开仓请求按交易所订单号只读精确核对；确认成交（含部分成交）先核对该币种＋方向仍有交易所持仓才复用 `_adopt_maker_fill`（已重构为不依赖 HTTP 请求，市价／Maker／客户端视图共用）接管并挂止损，持仓已不存在只记录 `completed` 成交事实、不创建幻影订单与保护；明确零成交终态或订单确认不存在置 `failed`；仍挂单或读取模糊保持原状态。无订单号的请求须更新超过 120 秒才按客户端订单号核对，年轻请求仍归命令恢复路径。首次线上验收发现旧成交接管会生成幻影仓（本地创建时间晚于真实平仓时间，陈旧收敛的证据窗口永远匹配不到），该持仓存在性核对即为根因修复。
- `trading/external_positions.py`：纳管阻塞改为币种＋方向（无方向意图保守阻塞双向）；止损／平仓 pending 日志在活动快照与精确查询连续 ≥3 轮且 ≥30 秒共同确认不存在后收敛（止损→终态下轮重建，平仓→rejected 按新鲜仓位重提）；后台扫描坏行跳过不中断整账户；锁占用／代际变化跳过补日志。
- `positions/protection_alerts.py`（新增）：保护失败 ≥2 分钟、交易所持仓 ≥2 分钟未纳管、UNKNOWN 命令 ≥10 分钟，经既有 Echobell 通道告警配置接收人，同类 10 分钟冷却；告警失败只记日志。

验证命令与结果（隔离 SQLite／LocMem＋交易所替身，未执行真实开平仓、撤单或资金操作）：

```bash
DEBUG=true DB_ENGINE=sqlite3 server/.venv/bin/python server/manage.py test \
  trading.test_open_request_reconcile trading.test_external_positions \
  trading.test_external_discovery --noinput
# Ran 79 tests ... OK（含新增收敛 12 项、方向阻塞／坏行隔离 3 项、有界收敛 4 项、告警 2 项）

DEBUG=true DB_ENGINE=sqlite3 server/.venv/bin/python server/manage.py test \
  trading positions mobile --noinput
# Ran 762 tests ... OK
```

`makemigrations --check --dry-run` 无漂移，`git diff --check` 通过。新增 `test_open_request_reconcile.py` 覆盖成交接管不重复、终态／不存在释放、挂单保持、查询失败保持、部分成交接管、年轻 pending 不查询、缺意图不猜测、失效绑定不扫描。本轮未提交、推送或部署；部署与真实手动仓验收待用户授权。

## 交易计划网页：交易经验与计划图片（2026-11-13，已部署）

`frontend/trade-plan-web/` 新增独立的“交易经验”页签。经验主页用横向卡片展示标题和正文，录入与编辑使用弹出框，内容按浏览器 `localStorage` 持久化；卡片中的“查看全文”会回填同一弹窗，可直接修改后保存。交易计划表单新增图片选择、拖放和剪贴板粘贴，单条计划最多 5 张，保存后显示图片数量并随本地记录保留。

图片上传支持阿里云 OSS 短期签名直传：后端 `POST /v1/experience/upload-url` 只返回一次性 PUT 地址，浏览器把图片直接上传到 OSS，计划只保存公开／CDN URL。前端可设置 `window.TRADE_PLAN_CONFIG = { enableOssUploads: true, apiBase: '/integrated', getAccessToken: () => token }` 自动调用该接口，也可继续提供 `uploadImage(file)` 自定义适配器；没有配置令牌或 OSS 时使用本地 Data URL 回退，不在网页源码保存 OSS 密钥。OSS Bucket 需要配置允许该网页来源的 CORS（`PUT`、`GET`、`HEAD`，允许 `Content-Type`），如果 Bucket 为私有，应将 `OSS_PUBLIC_BASE_URL` 指向带鉴权的 CDN 或改为应用侧签名 GET。前端仍与交易执行代码分离。

后端新增独立 `server/experiences` Django 应用和迁移，提供按用户隔离的标题、正文和图片 URL 记录接口：`GET/POST /v1/experience/list`、`POST /v1/experience/create`、`GET/PATCH/PUT/DELETE /v1/experience/<id>`。网页默认使用本地记录，带鉴权的部署可按该接口契约同步；序列化层限制最多 5 张、单图 2 MB，并只接受 HTTP(S) 或图片 Data URL，图片实际上传仍由前端/OSS 适配层负责。

本地验证：浏览器手动验证页签切换、经验新增、编辑回填、计划图片选择及超过 5 张的截断；`node --check frontend/trade-plan-web/app.js`、`manage.py check`、`makemigrations --check --dry-run`、`experiences common` **171 项测试**通过。已部署到 47.80.22.243（首尔服务器）的 `integrated-20261113-full-0ab6f9f` 和 `trade-plan-20261113-v7`，公网页面和健康检查通过；服务器未提供真实 Bucket／RAM 凭证，上传接口保持关闭并回退到本地图片。

## 持仓刷新、来源与页签显示修正（2026-11-13，本地）

持仓页的下拉刷新只调用共享持仓快照与保证金读取，保留当前卡片直到新快照完成，避免账户资料和策略刷新触发整棵卡片树重绘。持仓读取先创建外部投影、随后软件开仓确认成交时，后端在同一条记录上完成来源升级和成交订单绑定；市价与 Maker 两条确认路径共用该接管函数，保证止损仍挂在同一持仓上。卡片对杠杆 1 隐藏 `x1`，顶部三个页签未选中状态统一 20 pt 字号。

验证命令与结果：

```bash
DEBUG=true DB_ENGINE=sqlite3 server/.venv/bin/python server/manage.py test \
  trading.tests.TradingApiTests.test_maker_fill_promotes_read_time_external_projection_without_duplicate \
  trading.tests.TradingApiTests.test_market_fill_promotes_read_time_external_projection \
  trading.test_external_discovery.ExternalPositionDiscoveryTests.test_position_read_adopts_manual_position_even_with_unresolved_open_request \
  --verbosity 1
# Ran 3 tests ... OK

xcodebuild test -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool \
  -destination 'platform=iOS Simulator,id=C5DED9B5-EFE7-4EF1-A46C-3187316BA0C6' \
  -derivedDataPath .integration-runtime/PositionCardFixNov13Final \
  -only-testing:TradeToolTests/PositionCardPresentationTests \
  CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=-
# TEST SUCCEEDED
```

同一隔离环境下执行 `server/manage.py test trading --verbosity 1`：**444 项通过，0 失败**（157.870 秒）。

本轮测试只使用隔离数据库、交易所替身和 iOS 27.2 模拟器；没有真实交易或资金写入，也没有提交、推送或部署。物理 iPhone 下拉手感及新包验收仍需单独确认。

## UNKNOWN 开仓命令收敛重构（2026-11-13，已部署）

线上只读核对确认 47.80.22.243（首尔服务器）健康，但一条 2026-11-10 的旧 Maker 开仓命令长期停在 `UNKNOWN`；对应 Binance 订单实际已成交并随后平仓，本地没有 `Order`，所以账户级 UNKNOWN 总闸一直拒绝新开仓。根因是 worker 只查本地订单事实，且 Maker 的正常待成交回包在缺少成交数量时会被解析成 UNKNOWN。

本轮把流程收敛为四种事实：交易所明确待成交、明确成交／部分成交、明确零成交终态、结果仍无法确认。新增 `TradeOpenRequest.completed` 终态表示“交易所事实已确认但当前没有活动本地仓”，这类记录不会再阻塞手动仓发现或新开仓；worker 只按保存的交易所订单号做精确只读查询，绝不重发、撤销或补保护。`live/new` 且暂未返回成交字段统一为待成交；取消／过期等终态仍要求明确数量，缺字段继续 UNKNOWN。统一委托投影同时展示 worker 收敛的 Maker 成交回执。

回归验证：`mobile` **91 项通过**；命令、Maker 与委托定向回归 **164 项通过**；完整 `trading` **443 项通过**；`common positions api_bindings` **412 项通过**；`makemigrations --check --dry-run` 无漂移；服务器隔离 MySQL／Redis 回归通过。提交 **`c6577ac20f91ff0ebbb7d4f72607b0332c33b9e8`** 已部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261113-full-c6577ac`，migration 已应用，六容器健康。旧订单由 Worker 只读核对后进入 `SUCCEEDED`／`completed`，没有发送真实开仓、撤单、止损、平仓或资金请求。

## 手动仓历史结算补齐（2026-11-12，本地）

修复已在 APP 发现、随后在 Binance 后台平仓的手动仓历史缺少平仓价、盈亏和费用的问题。历史页只读读取 Binance 成交／收入历史，按币种、方向、平仓时间、开仓价和数量匹配后保存估算结算；无法唯一匹配时保留未知值，不显示或写入伪造的 0。修复同时限制 Binance 收入查询最多 1000 条，并把开仓与平仓手续费都纳入成交历史汇总。

定向后端 `positions.test_external_api common.tests` **140 项通过**，覆盖手动仓结算匹配、无法匹配保留未知、快照后续刷新标记、手续费完整计入、收入查询上限及歧义候选保持未知。使用 SQLite／LocMem 和交易所替身，没有真实交易或写入 Binance。提交 `3a25bcd` 已推送并部署到 47.80.22.243（首尔服务器）；线上迁移无待应用项，六个容器健康检查通过。整合工作区的 iOS Debug 模拟器构建曾发现前序 Maker 改动遗漏 `entryDisabled` getter 的 `return`，已补回并以 `xcodebuild ... CODE_SIGNING_ALLOWED=NO build` 验证 **BUILD SUCCEEDED**。

<a id="xcode-cloud测试修复20261112"></a>

## Xcode Cloud 测试修复（2026-11-12，本地）

Build 67 的失败来自两类测试问题：`WebModalHostTests.testNestedConfirmationFromSheetPreservesEnvironmentAndSubmitLock` 用固定 500ms 等待系统 Sheet 退场，云端模拟器在断言时仍可能保留 `PresentationHostingController`；`ChartPositionContextTests.testTakeProfitLabelUsesTheSameCompactFilledGeometryAsStopLoss` 的夹具继承了 `market_stop_set=true` 与 67100 市价止损，导致止损线在测试投影外。前者改为 XCTest 等待根控制器的 `presentedViewController` 变为空，后者在夹具中明确设置 `market_stop_set=false`。

定向测试和完整 `TradeToolTests` 均通过：iPhone 18 Pro／iOS 27.2 模拟器 **464 项、0 失败、0 跳过**。本次只修测试等待与测试数据，不把本地结果扩大为 Xcode Cloud、TestFlight 或实机通过。

<a id="失败提示统一弹窗20261112"></a>

## 失败提示统一弹窗（2026-11-12，本地）

`AppToastCenter` 现在把 `.error` 与 API 错误报告放入持久错误弹窗：遮罩阻止底层操作，标题和消息可完整阅读，点击“知道了”后才关闭。成功、普通提示和警告仍保持原 Toast 生命周期；弹窗存在时不会让新的普通 Toast 在关闭后重新出现。未绑定 API、画中画不可用等外部浮窗失败路径统一调用错误弹窗。

主 App／Chart Calibration UI 测试目标 generic iOS Simulator Debug `build-for-testing` 通过；`ChartEngineCoreTests` 错误／普通 Toast 定向 **2 项通过**；`WebParityUITests` 的外部浮窗不可用重试、空仓／未绑定／带单失败 **2 项／0 失败**。完整工作区提交 **`5bedd7c4c54817cc34a1ca3aa44efcac49deb722`** 已推送，并部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261112-full-5bedd7c4`；线上公网健康、migration 和六容器 healthy。结果只代表模拟器和内存替身，不代表实机、TestFlight 或真实交易验收。

<a id="持仓标记前台连接与止盈标签20261112"></a>

## 持仓标记、前台连接与止盈标签（2026-11-12，后端已部署）

回归覆盖手动仓快照时间映射、止盈金额与标签几何，以及前台重连。后端 `ExternalPositionApiTests.test_manual_position_without_local_order_is_discovered_during_list_read` 通过；iOS 定向 XCTest 中前台 WebSocket 在 **1.5 秒**内重新收到 ready，持仓标记、止盈标签和图表绘制相关用例通过。主 App 与单测目标使用 iOS 模拟器 Debug 无签名构建；没有执行真实开仓、平仓、止损或资金操作。

后端完整同源提交 **`736a095d66db2c543604de400f5b3c0d74dc75e8`** 已部署到 **47.80.22.243（首尔服务器）** 的 `integrated-20261112-full-736a095`；线上健康、迁移和六容器验收通过。iOS 仍是已推送源码，未把后端发布写作 TestFlight 或实机安装结果。

根因记录：手动仓本地投影的 `created_at` 是发现时刻，旧客户端把它当作开仓时间；后台恢复又没有调用共享 realtime client 的显式重连，旧任务或 30 秒指数退避会阻塞新连接。修复后手动仓接口返回交易所快照时间，前台回归立即清理旧 WebSocket 并重建订阅。

<a id="手动仓位与-maker-状态收敛20261112"></a>

## 手动仓位与 Maker 状态收敛（2026-11-12，本地）

持仓接口现在复用本次读取到的 Binance 仓位快照创建手动仓本地投影，因此新绑定账户不必等待后台 10 秒扫描才显示持仓。该请求只写本地投影，不在读取路径提交止损、撤单或平仓；止损维护和浮亏超额处理仍由串行外部持仓对账任务负责。

如果这个投影实际对应一个先前仍在等待确认的 Maker 请求，成交确认时会原地升级为同一条 Web 持仓，并绑定交易所订单号；不会再按成交回执重复创建第二条活动持仓。旧的未收敛请求仍继续阻止新的风险开仓。

Maker 的 `maker-status` 是只读核对命令，可以在账户存在其他 UNKNOWN 命令时执行，以便收敛原订单；新增开仓、Maker 撤单切换、市价追单和限价风险命令仍受 UNKNOWN 保护。Maker 订单被交易所明确撤销、过期或拒绝且零成交时，`TradeOpenRequest` 会标记为失败终态并保留统一委托记录，后续开仓不会被旧请求永久阻塞。客户端收到这些终态后关闭等待弹窗，委托页仍显示终态记录。

定向验证覆盖命令状态机、Maker 终态、统一委托列表、无本地订单的手动仓发现及 Maker 投影合并；本轮 `trading.test_external_discovery trading.tests trading.test_order_list` 共 **164 项通过**，没有调用真实开仓、撤单、止损或平仓接口。随后完整同源后端已部署到 47.80.22.243（首尔服务器）的 `integrated-20261112-full-b85356f`；隔离 MySQL／Redis 回归 **53 项通过**，客户端源码已推送，尚未把 Xcode Cloud、TestFlight 或实机安装结果写作通过。

<a id="maker-委托提交后立即刷新20261111"></a>

## Maker 委托提交后立即刷新（2026-11-11，本地）

修复 iOS 在 Maker 开仓返回 `PENDING_MAKER` 后继续复用旧“委托”列表快照的问题。`USDTStore.command` 在开仓、Maker fallback 和限价委托命令获得持久化响应后递增 `liveRevision`，让已加载的 `USDTPageModel` 重新读取统一委托接口；WSS 延迟或缺失时也能立即看到“待成交”记录。后端 Maker 投影和筛选逻辑未改动。

新增 `PositionPageReuseTests.testMakerOpenCommandInvalidatesCachedOrderList`，用内存 API 先加载旧快照，再返回 `PENDING_MAKER` 开仓响应，确认缓存被重新读取且显示 Maker“待成交”。主 App、Widget 和单测目标 `build-for-testing` 通过；iPhone 17 模拟器定向 `PositionPageReuseTests` **7 项／0 失败**。验证没有真实开仓、撤单或资金操作，尚未部署或上传客户端。

<a id="完整交付验证20261111"></a>

## 完整交付验证（2026-11-11）

按用户“把未提交的全部提交部署”要求，核验完整整合工作区，包括独立根目录整理、统一委托 API／卡片、图表限价提交冻结和挂单导航。未新增逐仓保证金规划功能。

发布前查明下方历史记录中的 13 个市价开仓失败为真实代码错误：条件表达式位于外层 lambda 的函数体，市价路径返回函数而未下单；仅为两侧 lambda 加括号恢复既有回调语义，未改测试夹具。原 `test_trade_open_creates_order` 单项由失败转为通过，`trading.tests trading.test_lead_mode trading.test_incomplete_fills trading.test_entry_guard` **159 项／102.178 秒／0 失败／0 跳过**，覆盖幂等、未知回执、保护、带单隔离和不完整成交。新 API、命令、事实投递及绑定鉴权 `trading.test_order_list mobile.tests mobile.test_event_delivery api_bindings.tests` **80 项／29.028 秒／0 失败／0 跳过**。额外 Maker 真实 API 隔离探针 **2 项／0.767 秒**通过，同请求仅一次 GTX 提交，GTX 拒绝不转市价。独立后端审查无阻断。

iOS 委托卡片 host 8 项、实际订单绘图 host 1 项、保证金／分页／页头 host 25 项，合计 **34 项／0 失败**；generic device 无签名 Release **BUILD SUCCEEDED**，generic Simulator Debug-Seoul **TEST BUILD SUCCEEDED**，包含 App、Widget、单测与 UI 目标。提交前再次核对 **94 个生产 Swift 文件哈希**完全等于已验证版本。本轮没有启动模拟器、执行 XCTest／UI、签名、上传 TestFlight 或手机验收，不能把编译成功当作这些结果。

完整后端隔离回归最终 **1166 项／254.061 秒／0 失败／6 项 opt-in 跳过**，进程退出码 0；以运行器 `Ran 1166 tests` 为计数，不使用发现数 1183，定向结果与全套重叠、不合计。后端使用禁 dotenv、禁非回环 socket／DNS、关闭 scheduler／账户流／外部通知的隔离运行器和交易所替身；没有真实开平仓、资金划转或撤保护单。

发布镜像在 **47.80.22.243（首尔服务器）** 的一次性内网 MySQL／Redis 上首轮运行 52 项、失败 3 处；生产没有切换。两处失败来自只读 SQL 守卫未识别 MySQL 的 `(SELECT ...) UNION ALL ...` 分组括号，另一处来自测试假设两表自增 ID 相同，实际业务已按时间倒序、ID 倒序、来源升序正确排序。修正测试为去除前导分组括号后仍严格只接受 SELECT，并显式构造同 ID 和不同 ID 的混合分页；保留禁网络及写 SQL 拒绝约束，不改业务查询或跳过失败。修正后本地 `trading.test_order_list` **25 项／4.672 秒／0 失败／0 跳过**，退出码 0。

重新以完整提交 `14e1182` 构建镜像后，原 `integration_tests trading.test_order_list mobile.test_event_delivery` 在一次性 MySQL／Redis 上 **52 项／29.668 秒／0 失败／0 跳过**，退出码 0。测试容器不挂生产配置或数据卷，Docker 内网阻断外网；完成后删除临时容器、网络、数据和随机凭据。发布门槛同时核对通过结果的镜像与源码提交，避免采用旧包结果。日志与源码哈希保存在忽略目录 `.integration-runtime/FullDeliveryNov11/`。

北京时间 01:54:57 已完整部署到 **47.80.22.243（首尔服务器）**，六服务健康，四应用各 319 个运行文件匹配。两个有效绑定的统一列表只读 GET、公网 HTTPS／K 线／统计和 WSS 验收通过；未应用迁移、修改生产配置、重建 MySQL／Redis 或重放原 UNKNOWN 命令，备份与回滚见 [运维](operations.md#完整同源发布20261111)。01:56 GitHub 检查确认客户端 Cloud Test／Archive 均成功；本轮未直接核对 TestFlight／手机，见 [客户端交付](testflight.md#统一委托源码自动构建20261111)。

<a id="统一委托回归20261110"></a>

## 统一委托回归（2026-11-10，本地）

复现两个缺口：原限价列表不包含 Maker，且过滤掉已成交普通限价。先新增真实 API 回归，在旧代码上得到 404；iOS 旧版已成功编译运行，`BaselineUI.xcresult` 的亮色回归在 Maker 不可见断言处失败。随后新增数据库只读 `GET /v1/trade/order/list`，客户端改用“委托”卡片，原限价接口保持兼容。

后端最终 `trading.test_order_list mobile.tests mobile.test_event_delivery` **49 项／0 失败／0 跳过，9.174 秒**，包含新增真实 API **25 项**与既有命令／鉴权／事实投递 **24 项**。覆盖混合来源及同时间稳定分页、完整终态、部分成交缺均价、原 Maker 与市价补差身份、命令先于开仓记录创建、迟到快照不能减少累计量或恢复终态、精确全量采用补充缺流成交历史、满量弱回执仍待核对、用户／模式／Key／绑定代际隔离及 SQL 仅 SELECT；即使旧绑定为空指纹也不触发凭证迁写。初始证据／采用／时间／能力边界分别有真实失败回归，最终结果见 `backend-final.log`。

```bash
RUN_SCHEDULER_IN_WEB=false ACCOUNT_STREAM_ENABLED=false server/.venv/bin/python \
  .integration-runtime/RemoveEntryEMA/run_isolated.py \
  trading.test_order_list mobile.tests mobile.test_event_delivery
python3 frontend/ios-app/scripts/test_order_cards.py .integration-runtime/UnifiedOrdersNov10/IOS/Host
```

iOS 最终 `FinalUI.xcresult` **3 项／0 失败**：浅深色混合限价／Maker 卡片、部分成交、已成交、已撤销、待核对、终态无操作，以及原图表确认限价后导航到“委托”。Debug-Seoul 模拟器 App、`PositionLiveWidget` 和 UI 测试目标构建／运行通过。已导出并实际查看亮暗截图，成交 `0.5 / 1 SOL` 与 `50U` 分开，成交均价／金额未知显示 `--`。真实 `OrderCardPresentation` host **8 项／0 失败**，覆盖操作身份、缺失金额及终态禁用；既有分页／页头 host **25 项／0 失败**。未另跑 generic device Release、最低 iOS 17 或手机新包验收。

扩大现有隔离回归的 `trading.tests`、`trading.test_lead_mode`、`trading.test_incomplete_fills`、`mobile.test_event_delivery` 共 **162 项，149 通过、13 失败**；在未修改的 HEAD `268a529` 服务端快照同样运行，13 个失败名称完全一致，均为既有市价开仓用例（日志含 `'function' object has no attribute 'get'`）。这不是本轮统一列表回归，也不能写为整套测试通过；本轮未改动这些交易实现或测试替身。

所有证据位于忽略目录 `.integration-runtime/UnifiedOrdersNov10/`：`backend-red.log`、`backend-final.log`、`backend-regressions.log`／`backend-baseline-regressions.log`、`IOS/host.log`、`IOS/paging.log`、`IOS/final-ui.log`、`IOS/Screenshots/`。后端使用 SQLite 隔离库、LocMem 和禁外网运行器，iOS 使用 DEBUG 内存响应；未执行真实开平仓、撤单、划转或保护变更。原有 iOS 未提交编辑通过迁移前差异反向检查确认完整保留；独立只读安全审查无阻断发现，交付时差异检查与文档本地链接检查通过。临时计划已合入主题主文档并移除。本轮仅本地实现，未提交、推送、部署或上传 TestFlight。

<a id="独立项目目录验证20261110"></a>

## 独立项目目录验证（2026-11-10，本地）

项目已搬到 `/Users/apple/work/TradeTools-Binance-iOS`，根目录 `.git` 沿用原 GitHub 历史。迁移索引见 [来源](sources.md#本地目录独立2026-11-10)，日常 Git 方法见 [运维](operations.md#github-源码交付)。迁移前后 **640 个受追踪文件的 SHA-256、HEAD、Git 索引及原有 11 个未提交文件的状态完全一致**；随后仅更新本轮目录／验证文档。原有 Swift 源码和测试编辑保持原字节，来源仓库索引、远程配置及旧嵌套目录以外的工作区状态保持一致。

新根目录执行主 App＋`PositionLiveWidget` 的 generic iOS Simulator / Debug 无签名 `build`，**BUILD SUCCEEDED，31.414 秒**；日志没有旧嵌套路径或路径错误，仅有既有 AppIntents metadata 跳过提示。未启动模拟器、运行 XCTest、启动 App 或进行设备验收。

```bash
xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool \
  -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath .integration-runtime/StandaloneMigration/DerivedData \
  build CODE_SIGNING_ALLOWED=NO
```

后端在 `server/` 使用禁用 dotenv、SQLite、LocMem 和关闭网页调度的 `manage.py check`，**0 问题**；搬迁后的 `.venv/bin/django-admin --version` 及 Django／ASGI 导入通过。15 个本地虚拟环境启动文件和 7 个历史验证工程符号链接的旧路径已修正，无需改变依赖或锁文件。鸿蒙 `node frontend/harmony-app/scripts/check-project.mjs` 通过 **14 份配置、148 个导入、55 项资源**检查；两份本地构建副本的可再生缓存移入本轮忽略备份，签名配置、证书与历史产物保留。后续 HAP 构建先运行既有 `prepare-local.mjs` 同步，不把结构检查作为 ArkTS 编译或手机验收。

证据在忽略目录 `.integration-runtime/StandaloneMigration/`，迁移前恢复材料位置见运维文档。搬迁初次核对时，Codex 项目名称虽然未变，目录仍绑定旧嵌套根；2026-11-10 用户修改设置后，项目列表已确认同一项目绑定 `/Users/apple/work/TradeTools-Binance-iOS`，与磁盘及 Git 根一致。已有本聊天的默认执行目录仍缓存旧位置，未指定工作目录的命令因旧目录不存在而不能启动；显式使用新根的 Git 和文件检查均通过。[OpenAI 官方说明](https://learn.chatgpt.com/docs/projects#use-local-projects-for-folders-and-codebases)说明新聊天从主文件夹启动，不能将项目绑定更新等同于已有聊天默认目录也已切换。后续命令继续显式使用新根；未修改应用内部数据库。没有提交、推送、部署、上传 TestFlight 或真实交易／资金操作。

<a id="限价下单栏稳定与挂单导航20261110"></a>

## 限价下单栏稳定与挂单导航（2026-11-10，本地）

原版真实 UI 对照 `LimitTicketNov10/Baseline.xcresult` 的两项用例共 **5 处断言失败**：Maker 市价额外说明让票据上移约 28.33 pt；成功按钮仍为禁用的“已提交”；拖线仍可修改两项价格。修复删除额外说明、将提交快照传给图表只读绘图，并把成功按钮导航到保留持仓页的限价页签。提交前仍允许拖线，未知结果仍锁定，确认失败才恢复编辑。

最终 iPhone 13 mini／iOS 27.2 的 `FinalUI.xcresult` **7 项／0 失败**：浅深色重复切换位置稳定、浅深色成功挂单固定价格并进入限价委托、未知结果不冒充成功，以及既有挂单前拖线／市价限价确认和持仓上下文导航。已导出并实际查看浅深色挂单线、底部票据与限价委托目标页截图。`Unit.xcresult` 的 `ChartOrderTicketTests`、`PositionPageReuseTests`、`RetainedTradeRiskTests` **19 项通过**；`test_chart_order_overlay.py` 的实际绘图 host **1 项通过**。证据保存在忽略目录 `.integration-runtime/LimitTicketNov10/`。中间编译失败 `FixedUI.xcresult` 不算通过；修正导航请求的 Hashable 约束后，首次 `FixedUI2.xcresult` 两项通过，最终七项覆盖其行为，不重复累计。

下单 UI 使用 DEBUG 显式启用的内存 `limit-create` 替身，其余交易写请求仍被拒绝，没有真实网络下单、撤单或资金操作。结果为本地模拟器与 host 验证，未替代真机、最低 iOS 17 或交易所验收；本轮没有服务端变更，保持本地未提交、未推送。

<a id="确认弹窗屏幕宿主20261110"></a>

## 确认弹窗屏幕宿主（2026-11-10，本地）

用户报告 K 线开仓二次确认在屏幕底部只显示一半。回归定位到 `4d4ccc6` 的共用 presenter 变更：为消除系统垂直转场，把屏幕级呈现改为源组件 `.overlay`，却没有保留屏幕级布局契约。真实 `WebModal` 从 180 pt 底部 inset 呈现时，在 402×874 pt 窗口中内容底边达到 **1028 pt**。缩短内容到 80 pt 后依然越界，整页挂载对照正常；原有两项 fade 像素测试也通过，证明此前测试没有覆盖 presenter 与调用者的坐标边界。不是本次 K 线数据恢复的渲染问题。

现在 `WebModalWindowHost` 用无系统动画的透明 UIKit `overFullScreen` 提供窗口尺寸，保留 `WebModalStage` 的淡入淡出和提交锁，传递源 SwiftUI 环境。相邻弹窗串行等待实际关闭，嵌套弹窗沿当前层呈现；排队后取消也处理初始 false，避免留下透明遮挡层。新逻辑保留宿主职责和取消边界注释；没有修改订单计算、交易请求或持仓保护。

失败证据：`ModalHostNov10/Baseline.xcresult` 的单项布局回归有 3 处断言失败；最小对照 `Minimized3.xcresult` 的底部长／短内容两项共 6 处失败，整页与两项 fade 对照通过。中间宿主挂载及测试夹具调整的失败结果保留，不算通过。最终定向模拟器单测 **10 项／0 失败**（`UnitVerified.xcresult`），包括 6 项真实宿主布局／生命周期、2 项像素渲染和 2 项既有分流／fade 回归。实际 UI 共 **4 个不同用例**通过：iPhone 18 Pro 的开仓确认、持仓操作及浅深色嵌套策略，375×812 pt iPhone 13 mini 的市价／限价浅深色确认及持仓操作；最终 `UIFinal.xcresult` 又复验深色开仓和浅深色嵌套策略，**2 项／0 失败**，不重复累计。已查看市价、限价、深色及立即平仓截图，标题和完整操作行均在屏幕内；构建和 UI 均为 iOS 27.2 模拟器。独立 fade host **2 项通过**。证据均保存在忽略目录 `.integration-runtime/ModalHostNov10/`。实际入口测试只打开确认并取消，使用 DEBUG 隔离数据，不真实开平仓、撤单或划转。模拟器结果不替代最低 iOS 17 或新包真机验收。

<a id="k-线返回无闪烁恢复20261110"></a>

## K 线返回无闪烁恢复（2026-11-10，本地）

修复 K 线每次返回都闪烁、30 分钟恢复清空旧图和首次握手重复切 epoch 的交接问题。短时间返回使用保留的 Metal frame 直接请求并在后方提交新快照，不显示加载动画或额外状态文字；达到 1800 秒时保留旧 frame，在图表顶部显示原有小动画，直到新 epoch 的真实首帧呈现后才替换并滚动到最新。Host 以旧 `ChartPresentationID` 暂时承载旧 mailbox，避免把旧 render state 误报为新 epoch 的首帧。

调整了 `MarketChartViewModel` 的恢复状态门闩、首次 ready 判定、30 分钟定时恢复和旧 frame 保留；`KlineChartSceneView`／`KlineChartHostView` 保留旧场景与视口，同时让新 epoch 完成真正构建后再切换 presentation identity。`restoring`／`disconnected` 不再显示“正在恢复行情”等普通文字。

验证：`python3 frontend/ios-app/scripts/test_chart_recovery.py .integration-runtime/ChartFinal/Host` 的真实模型／管线 host **81 项／0 失败**；`xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' build CODE_SIGNING_ALLOWED=NO` **BUILD SUCCEEDED**。仅使用隔离 HTTP／虚拟时钟和本地模拟器编译，未执行真实交易、资金操作或生产部署。

<a id="持仓操作弹窗宿主2026-11-09本地"></a>

## 持仓操作弹窗宿主（2026-11-09，本地）

该轮曾将持仓的自动止盈策略选择、保本损和立即平仓改为当前页面的 overlay 弹窗宿主（已被[屏幕宿主修复](#确认弹窗屏幕宿主20261110)取代），移除 `fullScreenCover` 的系统垂直呈现；策略选择器改为带蒙层的居中卡片，嵌套确认仍走 fade。`python3 frontend/ios-app/scripts/test_modal_fade.py` 的 2 项渲染回归通过，检查卡片与蒙层同步透明度以及 fade 期间卡片不位移；主 App／测试目标 `xcodebuild ... -scheme TradeTool -destination 'generic/platform=iOS Simulator' build-for-testing CODE_SIGNING_ALLOWED=NO` 通过。按当前简单 UI 调整偏好未启动模拟器或做 iPhone 动态验收，未执行真实交易；新包中的三种入口手感、拖拽关闭和嵌套策略管理仍待验收。

## 市价止盈的预计盈亏展示（2026-11-09，本地）

持仓卡片的市价止盈在触发价后显示预计盈亏，使用 `manual_take_profit_pnl` 的多空方向和仓位口径，正数带 `+`、负数保留 `-`，金额最多两位小数并以 `U` 为单位；限价止盈维持只显示价格。为兼容旧响应，客户端在字段缺失时按开仓均价、触发价和剩余仓位计算。`test_position_fee_presentation.py` 定向回归 **16 项／0 失败**，覆盖正负值、限价不追加和旧响应兜底；主 App／测试目标 generic iOS Simulator `build-for-testing` 通过。未启动模拟器或真机，未提交、推送或执行真实交易。

<a id="chart-recovery-diagnostics-20261107"></a>

## 后台恢复独立计时（2026-11-07，本地）

针对上轮已复现的后台恢复漏记，在实际 `MarketFastPathTests` 增加 7 条回归，复用真实模型、管线、诊断及隔离 HTTP／截止门闩，检查新 trace 绑定到实际读取、保留旧图不提前完成、首次握手不取消下载、重复 ready 合并、后台中断／旧 HTTP 隔离、失败证据、20 秒截止立即上报、重试／切周期／停止结束一次。原版定向共 **8 项／21 处断言失败**（含原有一条通过），日志 `baseline.log`；修复后同 8 项 **0 失败**（`focused.log`）。这锁定的是诊断缺口，不是手机 5～8 秒根因的性能复现。

最终完整 host **81 项／26.641 秒／0 失败**（`host.log`），涵盖原有缓存、分页、恢复、快照和指标一致性。原严格后端诊断契约 **9 项／2.060 秒／0 失败**（`backend-contract.log`），使用 SQLite 内存库、禁外网隔离运行器；另以已保存手机报告对五种 `load_started.value` 逐一通过原 `ReportSerializer`，没有新增服务器字段／事件／枚举／迁移（`compatibility.log`）。

```bash
python3 frontend/ios-app/scripts/test_chart_recovery.py .integration-runtime/ChartRecoveryDiagnosticsNov7/Host
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py market_stream.test_diagnostics
xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme 'TradeTool Release' -configuration Release -destination 'generic/platform=iOS' -derivedDataPath .integration-runtime/ChartOfflineRecoveryNov7/Release CODE_SIGNING_ALLOWED=NO build
```

App／Widget generic iOS 无签名 **Release 构建通过**（`release.log`），仅有既有 AppIntents metadata 跳过提示。证据位于忽略目录 `.integration-runtime/ChartRecoveryDiagnosticsNov7/`，host 的 `production-inputs.json` 记录源文件哈希。本轮未启动模拟器、未重复此前 436 项 iOS 单测；SwiftUI 接入改为仅把对应 epoch 的 trace 交给场景。没有后端部署、真实交易或资金操作。新包上报成功、后台返回分段耗时及手机网络长稳仍待验，规则见 [行情](market-data.md#chart-recovery-diagnostics-20261107)。

<a id="30-分钟离线恢复2026-11-07本地"></a>

## 30 分钟离线恢复（历史记录；现行规则见 [K 线返回无闪烁恢复](#k-线返回无闪烁恢复20261110)）

本节保留 2026-11-07 版本的诊断过程和证据。短返提示、长返清空旧图的行为已由 2026-11-10 的交接规则替换；恢复总等待上限、旧请求隔离、失败重试和真实首帧门闩仍然适用。现行行为见 [行情](market-data.md#k-线返回无闪烁恢复20261110)。

先运行实际模型 host 的两个阈值回归，**2 项／5 处断言失败**，确认旧逻辑在 1800／7200 秒仍显示旧帧。实现后完整 host 首轮 **72 项／3 处断言失败**，暴露普通请求失败后原有数据就绪补读被过度阻断；保留该自动恢复后 72 项通过。再添加已呈现 epoch 补读的回归，明确复现 `restoring` 未结束，修正为不等待不会再次触发的首次呈现回调，并补上初始超时后的第一次 ready 自动恢复。

最终真实模型／管线 host **74 项／26.220 秒／0 失败**（`host-final.log`）；涵盖 1799／1800 秒、重复后台和断线起点、前台持续离线、网络／HTTP 错误、20 秒虚拟截止、旧 HTTP／首帧／计时回调、重试、重连合并及初始晚 ready。早期 iOS 定向 **58 项／0 失败**（`Focused.xcresult`）含加载覆盖、真实 SwiftUI 宿主／renderer 复用及两主题错误截图，已逐一查看错误提示和重试位置。随后最终源码完整 iOS 单测 **436 项／56.216 秒／0 失败**（`Unit.xcresult`）及主 App／Widget generic iOS 无签名 **Release 构建**（`release.log`）通过。

证据位于忽略目录 `.integration-runtime/ChartOfflineRecoveryNov7/`；复验命令为 `python3 frontend/ios-app/scripts/test_chart_recovery.py <忽略的输出目录>`。只使用虚拟时钟、隔离接口门闩和模拟器，没有进行真实交易／资金动作，没有后端改动、迁移或部署。新包真机持续 30 分钟后台／断网、点击重试与实际网络／GPU 耗时仍待验收；本地通过不等于真实空白根因或首进速度已经验收。

## 加载交接与 Live 普通切换（2026-11-07，本地）

Live 移除呼吸、透明度及转圈反馈，ActivityKit 创建成功后固定黄色；当前规则见 [浮窗](ios-floating-positions.md#activitykit-live-持仓卡片2026-11-03源码实现)。K 线原本在场景生成后移除 SwiftUI 波形，而 UIKit 遮挡仍等待 GPU 首帧，真实宿主回归先复现两处指示器提前消失。现在波形归入同一宿主遮挡，等待当前 stream／epoch 实际呈现后同时撤下，旧回调不能解除新加载；托管内容显式传主题、填满图表安全区，后台暂停、错误提示置顶并停动画，首帧及 dispose 释放内容。详见 [行情](market-data.md#首帧加载提示与画面交接2026-11-07本地)。

共享页面、账户、行情和保证金读取的同类问题用实际生产方法加门闩复现：第二次调用命中已有请求时直接返回，使刷新指示器先于数据结束。现等待原请求的完成信号，数据或错误先应用，随后释放等待；保持 HTTP 合并，取消等待者不取消原请求。保证金等待包括已排队的 fresh 跟随读取；停止、切页、缓存切换及身份／代际变更释放旧等待，并拒绝晚行情与自选成功／失败回调。请求合并键及原资金业务口径不扩大；本轮未修改首进任务调度前的空态闪现，也未把已有独立加载状态的交易对目录纳入修复。

无模拟器共享 host 最终 **14 项／0 失败**（`Shared/watchlist-final.log`），原保证金／页签 host **25 项／0 失败**、策略确认 host **7 项／0 失败**。早期红灯和中间失败均保留：初始 7 项中 3 失败，扩展 12 项及旧自选回调另有稳定失败，最终分别修复。首轮完整 iOS 的 **423 项中 2 条像素断言失败**，其余通过；已检查截图中的实际波形，修正测试将固定蓝通道阈值当成所有色彩空间，以及托管内容继承窗口安全区造成取样中心偏移的问题。不能把该结果包写成全通过；最终复验另记下文。

最终定向 **15 项／0 失败**（`VerifiedFocused.xcresult`），包含上述 14 项并发读取及真实宿主浅深色波形像素、前后台暂停、GPU 错误停动画和 dispose 清理；已查看两张最终截图。随后同一最终源码的完整 iOS 单测 **425 项／56.341 秒／0 失败／0 跳过**（`VerifiedUnit.xcresult`）通过，包含首帧前持续显示、旧 epoch 拦截、错误可见及 SwiftUI 宿主／renderer 复用。主 App／Widget generic iOS 无签名 **Release 构建通过**（`release-final.log`）。证据统一位于忽略目录 `.integration-runtime/LoadingHandoffNov7/`，新增无模拟器命令为 `python3 frontend/ios-app/scripts/test_shared_loading_handoff.py <忽略的输出目录>`。

本轮只使用隔离替身、模拟器和本地构建，不执行真实交易或资金动作。没有新增后端接口、迁移或部署；新包首次安装／升级后的真实网络与 GPU 总耗时、实机加载交接及 Live 切换仍待验收，不能将本地持续显示的修复写成手机首进提速。

## 导航、统一标题与刷新停留（2026-11-07，本地）

共用小弹窗的禁动画事务已收缩至透明 cover 宿主，业务内容继续使用系统导航。标题栏统一 44 pt，正文首块距栏底 16 pt；持仓原本尺寸一致，视觉间隙来自状态栏与标题栏底色不同，现由外层 SwiftUI 延展顶部底色。设置开关固定系统固有宽度并靠同一右边界，管理员注册开关与标题同行；本日早期 Live 启动曾改用呼吸亮度，后续已按新要求取消，现为成功后常驻黄色的普通切换。历史补全移除重复更新文字。刷新期间保留 56 pt 原生内容边距，读取完成后先淡出图标，再让内容归位；当前规范见 [页面](ios-web-parity.md#标题栏设置与刷新2026-11-07)与 [持仓浮窗](ios-floating-positions.md)。

旧实现 UI 明确复现设置开关右边缘相差 6.333 pt、刷新请求中内容已经复位，以及持仓状态栏浅色 `[245,245,245]` 对标题栏 `[255,255,255]` 的接缝。最终持仓顶部检查整个安全区至标题栏中部的连续色带，浅深色均通过，保留 44／16 pt 几何。策略 `List` 的 AX 按钮框包含行内空白，不能直接当作可见卡片边缘；回归改用截图像素定位首卡，浅深色及编辑标题居中均通过。过期的“转账历史”账户菜单入口及等宽页签断言按现行实现修正，不为旧断言改回产品布局。

生产 Header／Store／保证金 host **25 项**、fade 合成 host **2 项**、策略确认 host **7 项**通过。完整 iOS 单测最终复验 **409 项／58.752 秒／0 失败／0 跳过**（`VerifiedUnit.xcresult`），包含 4 项导航与动态事务隔离回归；其中原生导航对照在旧实现也通过，早期静态探针没有收到事务回调，不能称其为原问题复现。之后仅清理未使用的标题 AX 标识并补指标标题辅助功能分组，以最终指标 UI 复验和 Release 编译验证。所有 UI 使用本地无网络 DEBUG API，管理员开关写入仅在指定测试参数下保存内存状态，交易所与资金写入仍拒绝。

定向 UI 共 **14 个不同用例**均有通过记录，复验不重复计数：持仓顶部和策略标题浅深色像素／几何、设置开关、历史补全、信号刷新、刷新停留／归位、持仓三页空列表刷新、七类页面共用刷新、原生弹窗、行情搜索／编辑自选到 K 线、宽边返回与策略嵌套、信号／持仓到 K 线，以及指标浅深色往返。主要结果包为 `NavigationRefreshNov7/{RefreshSettingsUI,FinalUI,NavigationUI,ChartEntrancesUI}.xcresult`、`HeadersNov7/{HeaderContinuousFixed,StrategyVisualBounds}.xcresult` 和 `StrategySettingsNov7/IndicatorHeaderContain.xcresult`；早期失败包保留，不能把整个 `FinalUI` 记为全通过。

指标页定向用例在浅深色均实际完成两次进入、切换 Super、返回 MA 输入、返回图表；最终两项 **65.904 秒／0 失败**。本机 Xcode 27.2／iOS 27.2 的辅助功能采样出现大量 attachment 通知，首进偶发长等待：最终浅色 22.285 秒、深色 1.803 秒，再次进入约 1.76 秒；此前也有更长等待，具体因果未确认。表单结构实验没有稳定收益，已撤销，原参数绑定及表单结构保留。这是功能进退记录，不能作为首进性能修复或手机时延达标证据；新包实机仍待验收。

主 App／Widget 最终 generic iOS 无签名 **Release 构建通过**（`NavigationRefreshNov7/release-delivery.log`），唯一构建提示为无 AppIntents.framework 依赖而跳过 metadata。主要证据位于忽略目录 `.integration-runtime/NavigationRefreshNov7/`、`HeadersNov7/`、`NavigationNov7/` 与 `StrategySettingsNov7/`。本轮不操作真实订单、资金、保护单或生产配置；本地结果不能代替新包实机、Cloud 或 TestFlight 验收。

## 系统大面板、开关与资金分段迁移（2026-11-06，本地）

按用户要求，先把此前完整工作区以 `ba5cca2` 提交推送 GitHub `codex/integrated-ios`，再实施本节本地迁移。`nativeTradingSheet` 直接使用系统 `.sheet` 的 96%／80%／60% detent，保留主题与内容，将原锁定偏好同时接入交互关闭与共用关闭动作；恢复当前层 dismiss 环境，避免继承外层自绘关闭动作。颜色／通知／注册／表单开关使用标准 switch，资金页签使用 UIKit UISegmentedControl，仍经原 `selectTab` 和同一读取、资金锁控制。详细当前规范与系统外观差异见 [页面](ios-web-parity.md#大面板开关与资金分段迁移2026-11-06本地)、[认证](ios-authentication.md)、[资金](capital-and-transfers.md#原生划转与转账2026-11-02)。小型 fade 弹窗和 70 pt 下拉刷新继续沿用。

实际生产方法 host 回归 **27 项通过、0 跳过**：资金读取／晚到隔离／待确认与未知结果锁 8 项，策略确认／取消／失败／幂等／完成回调 17 项，fade 合成及不同内容高度 2 项。策略测试的旧宿主漏掉此前新增的保证金刷新依赖，现注入只读刷新探针，保留生产完成方法原样并验证只刷新一次；不调用网络。新增持仓展示分流及 fade 的模拟器单测 **3 项通过**（`UnitFinal.xcresult`），验证仅未运行自动策略选择走系统 sheet，其余操作仍为 fade。

```bash
python3 frontend/ios-app/scripts/test_capital_tab_loading.py .integration-runtime/NativeComponentsNov6/Capital
python3 frontend/ios-app/scripts/test_position_strategy_picker.py .integration-runtime/NativeComponentsNov6/Strategy
python3 frontend/ios-app/scripts/test_modal_fade.py .integration-runtime/NativeComponentsNov6/Modal
```

UI 使用 Xcode 27.2／iOS 27.2 专用模拟器和本地无网络 DEBUG 替身。首轮 6 项通过（`FirstUI.xcresult`）：认证输入／校验／密码重开与头部下拉、深色失败表单、协议嵌套返回、资金三页／方向、交易对搜索焦点与选币回调、止损固定底栏及嵌套确认。第二轮新增交互中，资金嵌套编辑、待确认锁、原生开关状态及原持仓操作通过；策略管理测试误查“关闭”而实际沿用“返回”，带标签系统开关的 AX 范围覆盖整行，测试中心点落空。校正为实际按钮和右侧开关触点后，锁定时按钮／下拉不关闭、解锁下拉关闭、onDismiss 一次、重新打开状态重置及策略嵌套返回均通过（`VerifiedUI.xcresult`，4 项，195.445 秒，含资金复验）。

截图复核发现自定义分段背景默认平铺产生边缘纹理，以及新系统开关比旧固定 48 pt 占位更宽而挤占注册说明；分别改为 stretch 和系统实际固有宽度。周期／杠杆补查中的杠杆流程通过；周期流程走通后遇到旧测试将自绘订单类型组误查为 segmented control，查询改为该组实际类型。最终 `VisualFinalUI.xcresult` 的 3 项全部通过（115.989 秒），包含资金浅深色全流程、周期／auto／限价线浅深色，以及开关状态和注册说明与开关不重叠的几何断言；复查最终截图，背景边缘平铺纹理已消除。四轮合计 **14 个不同 UI 用例均有通过记录**，复验不重复累计；失败包保留用于定位，未把首次失败计为通过。

证据位于忽略目录 `.integration-runtime/NativeComponentsNov6/` 与 `.integration-runtime/native-{capital,strategy,modal}-host.log`、`native-components-*.log`。已查看资金深浅色、交易对、策略及开关截图。最终外观微调后，主 App／Widget generic iOS 无签名 **Release 构建通过**（`native-components-release-verified.log`）；唯一提示是无 AppIntents.framework 依赖而跳过 metadata。所有测试不执行真实交易、划转、API 绑定写入或取消保护单。此批按用户后续授权完整提交推送，范围见 [交付](changes.md#2026-11-06系统组件与透明小圆角分段源码交付)；未部署后端、手动上传 TestFlight 或验证手机／最低系统 iOS 17，系统容器不作为网络或帧率收益证据。

后续按截图反馈，资金分段选中项统一为 **4 pt 四角**，公开接口清除系统轨道／分隔线，非交互底层绘制黄底；移除外层背景及描边，保持系统选择与原资金锁。最终源码重新通过资金 host **8 项**、fade host **2 项**及资金三页浅深色／方向与待确认锁 **2 项 UI**（`CapitalSegmentsNov6/UI.xcresult`，59.020 秒），已逐一查看三种选中位置的浅深色六张截图，小圆角和无后方背景均符合要求。主 App／Widget 无签名 **Release 构建再次通过**；证据在 `.integration-runtime/CapitalSegmentsNov6/`、`capital-segments-{host,modal,ui,release}.log`。本轮新增验证不重复累计到前述 14 个不同 UI 用例。

## 持仓原生分页与系统组件盘点（2026-11-06，本地）

用户确认采用原生分页后，新增 `PositionNativePager`，以 UIKit UIScrollView 和三个保留的 SwiftUI 页面宿主替换共享列表／窗口级即时切页手势。页头同属滚动宿主并固定，页面身份、读取、分页和刷新独立；scope／绑定状态变化重新建立宿主。实现及系统组件的优先级盘点见 [页面规范](ios-web-parity.md#持仓原生分页实现与边界2026-11-06本地)和[原生／系统组件清单](ios-web-parity.md#原生实现与系统组件盘点2026-11-06源码核对)。没有 WebKit／WKWebView 业务页面，不把自定义 SwiftUI 外观误称为网页。

首次原生系统 UI 的全区域长滑通过，52 pt 同侧短滑失败；临时坐标探针记录实际 52 pt 拖动仅剩 `translation=-42`、滚动偏移约 35.67 pt，而原生建议落点已是下一页，说明不能用识别后的剩余位移套用 44 pt 门槛。现以立即失败的被动触摸观察器记录真实起点，继续由系统 pan 和减速负责移动；所有临时打印／文件探针已移除。最终同侧短滑有仓／空仓及双向连续换页通过，释放才提交页码，小拖或回拉不切页。

新增 `PositionPagerTests` **3 项通过、0 跳过**，验证部分偏移同时露出两页、顶部固定、拖动中不发布选中页、回弹／落定、数据更新复用宿主及偏移、停用和旋转对齐、隐藏页面无障碍隔离。首个单测设备因旧数据目录缺失无法启动，不计为源码失败；新建独立设备 `CB5F80F1-AA79-4603-819D-162EB6D966A8` 后通过（`NativeUnitFinal.xcresult`，0.042 秒）。实际 Store／分页／保证金／Header 的 host **25 项通过、0 跳过**，含 90 组空仓／风险／主题／宽度／选中页头渲染；不以这些结果代替真机性能测试。

系统 UI 使用 `B2FE5A8D-DD9B-4850-80C8-B2D6C7916967` 专用 iOS 27.2 模拟器及 DEBUG 静态 API，交易写入仍拒绝。分页定向三项 **83.446 秒通过**（`PagingUI.xcresult`）：20 pt 拖动取消、三页独立位置、加载第二页后返回保留以及同侧 52 pt 短滑。原功能六项 **137.167 秒通过**（`RegressionUI.xcresult`）：页头／卡片／空白起滑，有仓／空仓／未绑定，稳定紧凑页签，三页空列表下拉，保证金双卡片及弹窗横滑隔离，刷新松手不插行。返回位置与分页两项随后补强落定断言并复验通过（`SettledUI.xcresult`，52.620 秒）；截图先等待列表横向对齐窗口再检查，避免把原生切页动画中的中间帧当作静止布局。上述合计 9 项不同 UI 用例，重复复验不累加为新用例；图片和录屏保留于同目录的附件归档。

证据在忽略目录 `.integration-runtime/PositionNativeNov6/` 及 `.integration-runtime/position-native-{host,unit-final,paging-ui,regression-ui,release}.log`。主 App／Widget generic iOS 无签名 **Release 构建通过**，仍使用 `PositionInteractionsNov6/Release` 派生目录；仅有无 AppIntents 依赖而跳过 metadata 的提示。参考命令：

```bash
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/PositionNativeNov6/Host
xcodebuild test -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool -destination 'platform=iOS Simulator,id=CB5F80F1-AA79-4603-819D-162EB6D966A8' -derivedDataPath .integration-runtime/FrontendBuildNov6/Tests -only-testing:TradeToolTests/PositionPagerTests CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=-
```

本轮保留此前空仓灰态和盾牌缩小的未提交改动，没有后端／交易逻辑／轮询频率变更，没有真实交易或资金操作。上述为本地开发验证；用户随后授权先将当前全部改动提交推送 GitHub，见 [交付记录](changes.md#2026-11-06持仓原生分页与空仓灰态源码交付)。未手动上传 TestFlight 或验收新包手机手感；本批交付时系统组件清单中的大面板、开关和资金页签仅为建议；随后本地迁移及验证见上节。

## 空仓灰色徽标与盾牌缩小（2026-11-06，本地）

原实现虽有不可用灰态，但成功确认空仓仍落入绿色 normal。新增回归在旧实现中出现两处断言失败，分别复现显式空仓与仅委托占用快照错误变绿（`position-margin-gray-baseline.log`）。现确认空仓复用中性灰色，文字继续为 `0%`；有仓且有效比例仍按原阈值着色。盾牌单独缩小 10%，数字、徽标尺寸和点击区不变；现行规范见 [页面](ios-web-parity.md#保证金徽标与手势切页2026-11-05本地)与[资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)。

实际 Store／模型／分页／Header 的 host **25 项全部通过、0 跳过**，包含 90 组 320／393／440 pt、深浅主题、三种选中页签及空仓／四种有仓比例的生产 Header 离屏渲染；人工查看空仓浅色与窄屏深色风险页头。回归覆盖空仓灰色、仅委托仍为灰色 `0%`，以及有仓 0／55／85% 仍分别为绿／黄／红。命令：

```bash
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/PositionMarginGrayNov6/Host
```

日志 `.integration-runtime/position-margin-gray-final.log`，图片与生产输入哈希清单在 `PositionMarginGrayNov6/Host/`；主 App／Widget generic iOS 无签名 **Release 构建通过**（`.integration-runtime/position-margin-gray-release.log`），复用 `PositionInteractionsNov6/Release` 派生目录。此轮未新增模拟器 UI 或真机验证，host 渲染不代表 iOS 实机观感；没有后端、刷新频率或交易逻辑变更。本轮仅保留本地改动，未提交／推送。本次徽标调整结束时，真正随手指分页仅完成评估；用户随后确认采用原生，后续实现与验证见 [原生分页](#持仓原生分页与系统组件盘点2026-11-06本地)。

## 持仓短滑切页与空仓低频刷新（2026-11-06，本地）

保证金盾牌原为 9 pt，现与数字使用相同的 20／16 pt 字号，徽标宽度 52／60 → 66／74 pt，保留 28 pt 底色和 44 pt 点击高度。原切页并无屏幕中线判断，但只在释放时判断累计 60 pt；现使用同一原生 pan，在移动达到 44 pt 且横向距离超过纵向 1.8 倍时立即切换，每手势最多一次，仍保留弹窗／后台／图表隔离和竖向刷新。

保证金模型按确认空仓 30 秒、有仓或未知 2 秒调度。空仓等待期间每 2 秒只查内存状态，以便交易事件立即重读后恢复快刷；新旧监控代际与取消继续隔离。空仓事实保留上限 32 秒，风险百分比有效期仍为 20 秒，具体口径见 [资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)。

先用原逻辑跑新增回归，21 项中 4 个断言失败，复现短滑阈值、空仓持续 2 秒请求和 20 秒状态过期；日志 `.integration-runtime/position-interactions-baseline.log`。修复后实际 Store／模型／Header host **24 项全部通过、0 跳过**，含 72 组宽度／双主题／风险／页签渲染，以及虚拟等待下的 30 秒无重复读取、有仓／未知 2 秒、开仓事件恢复快刷、末仓关闭后降频、空仓状态与风险时效分离；已查看实际页头渲染。命令：

```bash
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/PositionInteractionsNov6/Host
```

模拟器 UI 首次因旧专用设备数据目录缺失而无法启动，不计源码失败或通过；新建独立测试设备后，首轮 5 项中的快速滑动和同侧短滑仍失败。临时原生手势探针复现 52 pt 实际拖动被 `translation` 少算为约 26 pt，识别开始时计数归零；因此不能只降低阈值。现从 `shouldReceive touch` 保存窗口坐标的真实按下点，以当前位置差累计位移，避免识别起点重置和布局坐标漂移。修正后这两项系统 UI 定向复验全部通过（`SwipeOrigin.xcresult`）；临时探针已移除。最终移除探针的版本在 Xcode 27.2／iOS 27.2 模拟器执行 **5 项 UI 全部通过、0 跳过／152.355 秒**（`position-interactions-ui-verified.log`／`VerifiedUI.xcresult`），覆盖同侧 52 pt 短滑（有仓／空仓、左右各两次）、页头／卡片／空白区域、长滑一次一页、竖向下拉不切页、弹窗隔离、稳定页签和空仓双卡片；已查看导出的顶部及空仓详情截图。主 App／Widget generic iOS 无签名 **Release 构建通过**（`position-interactions-release-final.log`）；host 最终仍为 24 项全部通过（`position-interactions-final.log`），输入哈希与当前文件一致。运行与图片证据保留在忽略目录 `.integration-runtime/PositionInteractionsNov6/`，未使用真实交易、资金或交易所操作。用户随后明确授权提交并推送，本轮实现、回归和相关文档随完整工作区交付 GitHub `codex/integrated-ios`；客户端修改需新包后验收实机观感，云端构建与手机安装不能以本地通过代替。

## Cloud 通知测试失败与本地 Xcode 复验（2026-11-06）

用户反馈构建一直未通过，本轮从 GitHub check 查到 `97953e6` 的 Test action 以 cancelled 结束，但报告明确包含 `ChartEngineCoreTests.testStrategyNotificationPayloadRestoresSignal` 第 179 行 `XCTUnwrap` 失败；同轮 Archive 成功，不能称为 Swift 编译失败。最新含客户端改动的 `79f812b` 截至 18:42（北京时间）Archive 为 success，Test 仍为 in_progress，尚无最终结论。来源证据为忽略目录 `.integration-runtime/FrontendBuildNov6/cloud-checks.json` 与 `cloud-latest.json`。

根因为 `261cf59` 将通知币种解析收紧为整合版 USDT 合约后，旧恢复测试仍使用 `BTCUSDC`，解析正确拒绝而测试期待非空。本地提取实际解析器与原用例先复现同一失败（`payload-host-reproduced.log`）；修正样本为 `BTCUSDT`，同时检查实际导航结果，新增不支持币种／非法字符串拒绝及大小写、空白规范化用例。没有放宽生产币种校验。快速脚本此前只跑通知偏好与导航的 12 项测试，且替身 `StrategySignal.Direction` 的 raw value 与真实模型不同，未覆盖该失败；现直接复用真实信号模型及三条 Xcode 通知载荷测试，**15 项全部通过**（`notification-host-verified.log`），输入清单包括模型和 Xcode 测试文件。

本机为 **Xcode 27.2（27B52）／iOS 27.2**。首次本地尝试因磁盘耗尽和模拟器启动错误中断，不计为源码测试失败或通过；清理本项目生成的编译缓存和旧专用模拟器数据，保留源码／报告后，以新专用设备 `8AC2CEAF-0418-4CF0-89AF-8E731C670C1E` 复验。第一轮完整单测使用无签名启动，402 项中仅 Keychain 测试报 `-34018`；按现有规范启用临时签名后，**402 项／48.580 秒／0 失败／0 跳过**，总命令耗时 64.62 秒。没有跳过 Keychain 用例或修改其断言。命令如下（完整参数及输出保存在 `xcode-full-signed-tests.log`／`FullSignedTests.xcresult`）：

```bash
xcodebuild test -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool -destination 'platform=iOS Simulator,id=8AC2CEAF-0418-4CF0-89AF-8E731C670C1E' -derivedDataPath .integration-runtime/FrontendBuildNov6/Tests -parallel-testing-enabled NO -test-timeouts-enabled YES -default-test-execution-time-allowance 60 -maximum-test-execution-time-allowance 90 CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=-
python3 frontend/ios-app/scripts/test_notification_preferences.py .integration-runtime/FrontendBuildNov6/PayloadHostBaseline
```

另以独立派生目录执行 `TradeTool Release`、Release、generic iOS、`CODE_SIGNING_ALLOWED=NO` 的 App／Widget 构建，**BUILD SUCCEEDED／72.20 秒**（`release-verified.log`）；唯一提示为无 AppIntents 依赖而跳过 metadata 提取。串行本地测试、无签名 Release 编译、Cloud 签名／并行运行及 TestFlight 分发分别判断。本轮只修测试与检查脚本；用户随后授权将当前全部改动提交 GitHub，本批连同全部排障文档一并提交推送至 `codex/integrated-ios`。本次交付不执行后端发布、真实通知或交易操作，云端需包含修正的新提交再次验证。

## 完整版本发布验证（2026-11-06）

用户明确要求全部提交推送部署。本批以 `97953e6` 为基线，将换根修复／文档和完整交付规则提交为 `79f812b`，随后将 MySQL 测试事务兼容修正提交为 `7e29236`；两者均推送 GitHub，全部后端从后一提交的完整 Git 存档构建，没有摘选或跳过其他会话改动。实际发布见[运维](operations.md#完整同源发布2026-11-06)。

使用 `.integration-runtime/backend_slim_test_runner.py` 跑完整后端，SQLite／独立本地 Redis、禁止外部 socket／DNS，运行器最终 **Ran 1141 tests／267.482 秒／OK (skipped=6)**，发现数为 1158，不能将发现数减跳过数当作实际运行数；opt-in 两个类的 setUpClass 跳过解释了计数差异。日志 `FullReleaseNov6/backend-tests.log`。完整包的 Django `check`、`makemigrations --check --dry-run` 与生产只读迁移计划核验均通过。

在 **47.80.22.243（首尔服务器）** 使用同一完整镜像及独立 `--internal` Docker 网络、临时 MySQL／Redis、临时凭据和存储，运行 `integration_tests positions.test_margin_alerts positions.test_profit_alerts mobile.test_event_delivery`，**55 项／32.468 秒／0 失败／0 跳过**；未挂生产环境文件、密钥或数据卷，不启动交易 worker／scheduler，通知和交易所边界均用替身。临时容器、网络、数据和凭据已删除。首轮测试 MySQL 的 tmpfs 初始化超时后改用独立磁盘临时目录；随后 MySQL 暴露 `AccountEventDeliveryTests(TestCase)` 的事务问题：生产函数调用 `close_old_connections()` 会关闭不符合自动提交状态的测试连接，破坏外层 atomic。改用真实事务边界的 `TransactionTestCase`，本地六项 **1.545 秒**和完整包 MySQL 六项及其余用例全部通过；只改变测试，不改变生产交易逻辑。证据 `FullReleaseNov6/isolated-tests-final.log`。

iOS 换根修复继续使用下节 **64 项 host + App／Widget Release** 结果，46 个输入文件哈希仍与当前源码一致，未重复无变化的构建；新增 MySQL 测试修正不涉及 Swift。公网部署后验证了 1500／2 根历史、统计、gzip、三连接共享接收与新增 2h 周期，详见运行证据和运维；不把接口冒烟、隔离数据库或 Cloud 结果写成手机呈现通过。

当前工程入口见 [README](../README.md)，配置见 [配置字典](configuration.md)。以下命令在本整合目录执行。

## K 线换根连续性回归（2026-11-06，本地）

按用户“多个周期都有”的反馈，在真实 `ChartDataPipeline` 构造 ticker 跨桶、Socket 缺可信 close 两条无网络回放；先以 201 根缩减为一根历史＋一根尾线，稳定复现旧尾线在换根帧消失。最小回放 **2 项／4 个断言失败**，实际 openTime 为 `[0, 7200000]`，预期 `[0, 3600000, 7200000]`；日志 `.integration-runtime/candle-rollover-baseline.log`／`candle-rollover-minimal.log`。随后补充显示指标的时间对齐及临时开盘锚点回放，防止只保留蜡烛而让指标出现断档。根因与实现边界见 [行情](market-data.md#k-线换根时旧尾线连续保留2026-11-06本地)。

最终 **64 项 host 回归全部通过，0 跳过**（`candle-rollover-full-final.log`），包含新增六项：ticker／Socket 换根连续、显示指标缓存与可信 close 校正对照、1m／5m／1h／周线实际 `ChartSceneBuilder` 的两根历史＋一根 live 图元、旧快照不删除／升格旧尾线、分页保留未确认标记、3 根历史上限与乱序 close 后快照恢复；原有切周期缓存、重连、取消、快照／分页／配置并发及旧响应隔离一并通过。运行器复制并执行实际生产 Swift 源码与实际 XCTest 方法，不使用生产行情／账号，也不等待真实收线。命令：

```bash
python3 frontend/ios-app/scripts/test_chart_recovery.py .integration-runtime/CandleRolloverNov6/Host
xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme 'TradeTool Release' -configuration Release -destination 'generic/platform=iOS' -derivedDataPath .integration-runtime/CandleRolloverNov6/Release CODE_SIGNING_ALLOWED=NO build
```

主 App／Widget generic iOS 无签名 **Release 构建通过**（`candle-rollover-release.log`）；本轮未启动模拟器、执行 iOS UI 测试或进行手机换根验收，host 场景图元检查不能等同实机呈现。本地验证阶段未提交／推送或发布；后续已随上方完整交付提交推送，Cloud／TestFlight 状态见[客户端交付](testflight.md#换根修复与完整源码交付2026-11-06)，需要新客户端才能获得修复。

## 首屏同步补齐与传输调整（2026-11-06）

按 [行情](market-data.md#首屏同步补齐与传输调整2026-11-06) 实施三项服务端改动：`load_history` 对最新窗 stale／缺口做一次有界同步补线（`service.sync_backfill` → `repair.fetch_page`，一页 ≤1500 根、4 秒超时、30 秒冷却键合并、normal 预算、上游冷却跳过，失败回落持久任务）；`history_cache.MAX_WINDOWS` 64→192 并同步扩大 Compose Redis 配额（256mb／320m）；`KlinesView` 移除 `@gzip_page`，压缩移交 `deploy/integrated/nginx-location.conf` 的 gzip（level 5）。WSS 认证／ack 审查后不改，理由见行情文档。

测试按新契约改写：stale 尾部在首个请求内治愈且冷却期内不二次外呼（`test_stale_tail_is_healed_within_the_first_request`）、空读一次外呼失败后由冷却合并到后台（`test_empty_read_falls_back_to_the_worker_and_coalesces`）、API 降级仍返回 pending（`test_api_degrades_to_pending_history_and_reports_timing`）、压缩断言移交代理（`test_history_response_leaves_wire_compression_to_the_proxy`）、5m 部分桶测试显式替身外呼。隔离回归（禁外网运行器）**`market_stream` 114 项通过（6.803 秒，0 跳过）、`common`＋`trading` 574 项通过（193.618 秒，0 跳过）**；日志在 `.integration-runtime/SyncBackfillNov6/`：

```bash
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py market_stream
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py common trading
```

本轮对 `bb5e53b` 当前 HEAD 再运行 `market_stream common trading.test_public_market_klines trading.test_snapshot_prewarm`，**299 项通过、0 跳过**；API／market 按各自实际来源仅叠加允许的 8 条路径，保留旧周期与其他交易实现，同一范围的两个实际发布包分别 **277 项通过、0 跳过**。运行器为 `FirstScreenDeployNov6/run_package_tests.py`，证据在该忽略目录的 `backend-head.log`、`api-package-tests.log`、`market-package-tests.log` 和两个 manifest；测试隔离 SQLite／回环 Redis，禁外网、dotenv、账户流和真实 scheduler。

2026-11-06 16:44:27（北京时间）已部署到 **47.80.22.243（首尔服务器）**；Redis 保留 AOF 卷重建、nginx 同步 reload、API／market 配套更新，六服务与全部运行哈希通过。16:45:12 公网健康、1500／2 根、原始 gzip／identity 字节、统计和鉴权 WSS ready／ack／心跳／实时 K 线／ticker 冒烟通过；没有真实交易、资金、保护单或通知测试。`migrate --check` 通过但没有应用迁移，环境文件不变。证据为 `deploy-remote.log`、`deployment-result.json`、`smoke-result.json`；操作边界与回退见 [运维](operations.md#首屏补齐redis-扩容与-nginx-压缩发布2026-11-06)。本轮推送交给现有客户端自动构建，未手动构建／上传新客户端；手机首屏收益待真实 `ChartLoadReport`，不能把本地回归或 HTTP 冒烟写成实机通过。

2026-11-06 19:29（北京时间）只读实测补记：完整发布 `integrated-20261106-full-7e29236`（17:43:52）后真机 49 份 displayed 样本（18:13～19:19）首帧中位 1119→**766 ms**（max 8901→4001）、服务端 history 中位 130.3→**20.6 ms**、TTFB 中位 291→209 ms、首屏多次请求 4/49→2/49；公网探针 12 样本 stale 0／pending 1、TTFB 中位 147.8 ms、服务端 history 热窗 6.8～17.3 ms。归因限制（完整发布含共享分发等其他改动、非受控 A/B）与证据见[变更](changes.md#2026-11-06首屏提速上线实测验收只读)。

## 账户入口与保证金通知（2026-11-06，本地）

账号头像／短 Key／指定邮箱注册权限见 [认证](ios-authentication.md#账户标识与注册权限2026-11-06本地)，保证金独立监控、通道去重与通知路由见 [通知](signals-and-notifications.md#保证金-echobell-与-app-币种导航2026-11-06本地)。验证证据集中在忽略目录 `.integration-runtime/AccountRiskNov6/`，没有真实通知、邮件、交易、资金或保护单操作。

后端隔离回归 **164 项通过**（`backend-final.log`），涵盖注册权限（含其他管理员／匿名拒绝）、布尔输入、脱敏 Key 长度及短值／损坏密文、严格 Decimal >75%、持续超限去重、回落重新武装、空仓／非正权益／不支持模式、过期和迟到快照、绑定代际／停用／用户／模式隔离、跨浮盈通道冷却、锁外发送、失败／超时不重拨、独立 scheduler 注册和连接清理。SQLite 从空库应用到 `positions.0030`；`makemigrations --check --dry-run` 无遗漏。运行命令：

```bash
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py users.tests api_bindings.tests positions.test_margin_alerts positions.test_profit_alerts positions.test_margin positions.test_notifications mobile.test_push trading.test_scheduler_connections trading.test_external_scheduler
python3 frontend/ios-app/scripts/test_notification_preferences.py .integration-runtime/AccountRiskNov6/Notifications
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/AccountRiskNov6/MarginHost
```

通知实际 manager／导航模型 host **12 项通过**：结构化币种和模式、非法币种回退、旧外部来源拒绝、冷启动保留／消费、退出及关闭清空。保证金 Store／模型／实际 Header host **19 项通过，含 72 组 320／393／440 pt、双主题和页签状态布局**；已打开查看渲染。系统 UI 使用 DEBUG 静态 API 和独立内存认证会话，不使用生产 Keychain；Release 不包含这些替身。主 App／Widget generic iOS 无签名 **Release 构建通过**，日志 `release.log`。

首轮 UI 中账号头像／短 Key 用例通过；另两项因 Switch 被按 Button 查询、独立 trade fixture 未提供底栏而失败，已修正测试入口与控件查询，不将首轮记为全通过。最终 **4 项系统 UI 全部通过**（`ui-final.log` / `AccountUIFinal.xcresult`）：绑定／未绑定头像一致、短 Key 与按钮排布、仅指定账号展示注册控件、持仓页签右移及切换固定槽位，另回归共用止损面板和未绑定头部。已查看导出的账号、注册设置及持仓截图。本任务当时仅本地提交；后续随本轮首屏发布交付 GitHub，账号／通知后端仍未部署，Cloud／TestFlight 与真实设备的通知点击、Echo 自动提醒待验。

## 持仓紧凑切页与保证金双卡片（2026-11-06）

原空账户回归在旧实现中复现 `00% != 0%`，日志 `.integration-runtime/position-margin-tabs-baseline.log`。本轮保留滚动宿主、惰性构建列表、固定紧凑页签槽宽，并区分确认空仓／有仓／未知；现行显示及金额口径见 [页面](ios-web-parity.md#保证金徽标与手势切页2026-11-05本地)和[资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)。

实际 Store、保证金模型、分页和实际 Header 的 host **19 项通过，包含 72 组宽度／主题／选中状态布局**。覆盖空仓 0%、失败不伪造零、严格数字解析、非正权益、过期／账户切换、委托占用不虚构持仓、交易所真实有仓不被 App 空列表隐藏、重叠读取合并、读取中交易事件的绕缓存追读、挂起丢弃追读、分页保留，以及事件在资料／策略请求完成前发布。命令：

```bash
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/PositionMarginTabsNov6/Host
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py positions.test_margin common.tests.BinanceRequestBudgetTests
```

当前完整源码定向后端 **33 项通过**。线上实际 API 不含保证金接口；限定包从运行归档叠加路由、只读适配器、模式读取允许路径、两个 GET 的完整请求权重、保证金实现及测试，共 6 路径（321 个文件中 315 个保持原样），不替换交易／资金／保护实现。限定包额外运行 `api_bindings.test_modes trading.test_lead_mode`，共 **63 项通过、0 跳过**；均使用隔离 SQLite 和替身，禁止外网、dotenv、账户流及 scheduler。证据在 `.integration-runtime/PositionMarginTabsNov6/` 的 `api-prepared.json`、`api-package-tests.log`；未使用真实账户或交易操作测试。

首轮系统 UI 因模拟器 test runner 启动失败而中止，不计为通过；重启 CoreSimulator 并创建独立测试设备后恢复。最终 **6 项不同系统 UI 回归均通过**：合集中的空列表三页刷新、空仓双卡片、页头／卡片／空白横滑、稳定紧凑页签、释放刷新锚点五项通过；详情用例修正查询范围（避免匹配蒙层后的同名徽标）后独立重跑通过，确认 85% 实时比例、50% 本地占用、43.75% 逐笔占用、滚动明细及弹窗手势隔离。日志为 `.integration-runtime/position-margin-tabs-ui-final.log` 与 `.integration-runtime/position-margin-details-ui-final.log`，对应 `PositionUI-Final.xcresult`／`PositionDetails-Final.xcresult`；已查看导出的空仓、紧凑页头、实时卡片和明细截图。

主 App／Widget generic iOS 无签名 **Release 构建通过**，日志 `.integration-runtime/position-margin-tabs-release.log`，派生数据 `.integration-runtime/PositionMarginTabsNov6/Release`。本轮不把模拟器布局验证解释为实机卡顿或网络延迟定量改善；新包 TestFlight 分发／安装及真实绑定时效仍待验。

## 历史缓存生命周期与统计隔离（2026-11-06）

先补可复现测试：原实现七个定向用例出现 4 个失败、1 个错误，复现后台统计完整读历史、旧窗口占位及旧构建迟到回填；日志 `.integration-runtime/history-lifecycle-baseline.log`。实现与正确性边界见 [行情](market-data.md#后台统计与历史缓存生命周期2026-11-06)。新增九项覆盖六类统计共享上下文、缺失上下文重试、新请求桶覆盖旧任务、提交／回滚、最新窗与分页回收、迟到构建、其他热流不被挤出、满 LRU 下统计不改变成员／分数，以及 Redis 故障时本地 SQL 返回。

完整 `market_stream` **114 项通过（6.290 秒，0 跳过）**，运行器沿用隔离 SQLite／回环 Redis、禁外网／dotenv／账户流／scheduler 的边界。测试 Redis 同时作为 Django cache，真实验证 revision 编码与原子比较；最终日志 `.integration-runtime/history-lifecycle-full-final.log`，命令：

```bash
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py market_stream
```

47.80.22.243（首尔服务器）实际 API 与 market 来自不同旧发布包，不能直接替换为整个 HEAD。分别下载排除凭证的来源，核对运行容器全部 304／295 个 Python／requirements 哈希；仅叠加四个运行文件和两个测试文件，保留各自其他源码与迁移。`service.py` 仅替换 `persist`／`warm_history`，`repair.py` 仅替换 `run_next`（包含关联 maintenance `prewarm=True` 让位），未带入共享分发与周期扩展。两个实际限定包完整行情回归分别 **92 项通过（5.686／5.730 秒，0 跳过）**；日志及来源清单在 `.integration-runtime/HistoryCacheNov6/` 的 `api-package-tests-final.log`／`market-package-tests-final.log`、`baseline.json` 与发布 manifest。没有真实交易／资金／保护单操作，也没有新手机延迟／吞吐基准；上线验收另见 [运维](operations.md#历史缓存与统计限定发布2026-11-06)。

## USDC 再次源码对照（2026-11-06）

重新核对整合版 `7e8a4ab3186c0f863be5ccf2f6f70bdf6e2064d2` 与 USDC `104d7d7fc44d244087fa06841659246965b3914b`。当前所选 16 个源码／部署文件、USDC 所选 12 个文件均相对各自 HEAD 无改动，SHA-256 清单位于忽略目录 `.integration-runtime/USDCComparisonNov6/source-comparison.json`；来源目录只读，保留前轮三份未提交复盘文档。

复核接收／分发、live／closed 与后台调度、历史 LRU／revision、统计任务与完成通知、定期校对和宿主连续视口／静态 buffer 路径。确认共享分发已完成，并提出统计取数／前台缓存隔离、旧 revision 管理、通知按 kind 筛选等方向；推荐顺序、现状及尚未实施的范围统一见 [行情](market-data.md#与-usdc-再次对照与后续方向2026-11-06)。这是源码审阅与既有证据复核，本轮不新增业务测试、性能 A/B、模拟器／手机验收或 47.80.22.243（首尔服务器）核验，不把候选瓶颈写成已测得的运行故障。交付仅检查文档链接、敏感模式、未追踪文件、源码哈希与 `git diff --check`。

## API 共享行情分发器（2026-11-06，本地）

基线为已推送的 `c96fcbc`。先扩展实际三连接／三事件回归，旧实现明确失败 `AssertionError: 9 != 3`，日志 `.integration-runtime/shared-fanout-baseline.log`；此前已验证的公共重复编码仍应为 0。新 `fanout.py` 接管 Redis 接收、主题合并与重叠 pattern 去重，原 ASGI `matches` 逐连接过滤、发送队列和客户端恢复协议保留；方案及 USDC 比较见 [行情](market-data.md#api-共享行情分发器2026-11-06本地)。

新增 11 项边界回归：真实临时回环 Redis 检查精确／通配重叠订阅只解码／投递一次、订阅引用及替换／退订／最后关闭、慢连接隔离与顺序、无效主题隔离、实际 Redis `CLIENT KILL TYPE pubsub` 后重建，以及 ASGI shutdown。可控 ACK 替身覆盖命令发送期间阻塞的超时边界、实际确认前不就绪、更新途中取消、首次 attach 取消和 Redis 故障唤醒全部等待者；替身不执行交易所／资金调用。

补充突发回归曾复现：两个正常 ASGI send 回调、8 条发送队列连续接收 64 条 Redis 事件时，被误判 `slow_consumer`，测试收到 `websocket.close` 而非完整事件。共享 reader 在缓冲数据就绪时可能连续执行而不悬停；现每次分发后以 `asyncio.sleep(0)` 交还执行机会，无固定等待时间，让正常 sender 排空。修复后该用例及完整套件通过，失败证据 `shared-fanout-burst-baseline.log`。

最终完整 `market_stream` **105 项通过（5.581 秒，0 跳过）**，包括新增 11 项和已有鉴权、私有事件范围、发送超时、token 到期及序列回归。既有三连接 ASGI 测试现确认三公共事件的服务端解码 **9→3** 次，重复编码维持 **0** 次，原身份 BUS 的订阅客户端 **3→1**；内部元数据仍不外发，用户及普通／带单模式不串流。复现命令：

```bash
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py market_stream
server/.venv/bin/python .integration-runtime/bench_shared_fanout.py
```

隔离运行器禁外网、dotenv、账户流和 scheduler，使用临时 SQLite／Redis；完整日志为 `.integration-runtime/shared-fanout-full-final.log`，定向日志为 `shared-fanout-boundaries.log`／`shared-fanout-protocol.log`。实现及测试输入 SHA-256 位于 `shared-fanout-source-manifest.json`。本轮没有 iOS 代码变更，不重复启动模拟器或 Xcode 构建。

### 本机分发对照

使用同一临时回环 Redis，在同一 Python 进程中分别载入 Git `c96fcbc` 的旧 ASGI 与本地新 ASGI，每连接数各发布 100 条行情，等待全部 send 回调返回；先完成鉴权替身和订阅 ack，再进行采样。表为最终源码在完整回归结束后的独立单轮结果，不作为容量／生产 P95 承诺。表中 CPU 为整个 100 事件循环的进程 CPU 时间，包含发布调用和接收回调；P50／P95 为单事件发布开始至全部 ASGI send 回调的墙钟时间，不含 TLS、公网、手机和绘制。

| 连接数 | Redis 订阅客户端 旧→新 | 解码次数 旧→新 | CPU ms 旧→新 | P50 ms 旧→新 | P95 ms 旧→新 |
| --- | --- | --- | --- | --- | --- |
| 1 | 1→1 | 100→100 | 13.379→13.441 | 0.235→0.228 | 0.267→0.262 |
| 3 | 3→1 | 300→100 | 19.811→16.051 | 0.288→0.243 | 0.339→0.278 |
| 30 | 30→1 | 3000→100 | 89.815→37.142 | 0.996→0.463 | 1.057→0.487 |

证据为 `.integration-runtime/shared-fanout-benchmark.json` 和 `shared-fanout-benchmark.log`。这证明连接增加时重复接收／解码和 CPU 成本减少；单连接结果接近，不能由此推断手机切周期少等多少毫秒。该对照是当前 Python 旧版与新版，不是重新运行 USDC Java 的 A/B。

本轮本地实现无新依赖、协议／配置、数据库迁移或交易策略变更。未提交／推送、部署到 47.80.22.243（首尔服务器）或上传 TestFlight；新后端的真实端到端延迟和在线负载仍待发布后验证。

## 刷新图标稳定与保证金紧凑展示（2026-11-06，本地）

旧实现松手后将 28 pt 指示器行插入 ScrollView 内容，实际 UI 回归 `testRefreshReleaseKeepsContentAtRestPosition` 记录同一文字锚点从 y=190.333 移到 218.333（+28 pt，断言失败）。改为拖动与刷新共用同一覆盖层，20×20 pt 图标位于 36 pt 高区域，不再改动内容布局；仍观察原 pan／offset、70 pt 释放触发。旧版证据 `.integration-runtime/refresh-release-baseline.log`、`.integration-runtime/RefreshBadgeNov6/Baseline.xcresult`。

保证金徽标改为系统压缩宽度的 heavy 数字，普通 20 pt／52×28 pt，三位整数 16 pt／60×28 pt，触摸高度保留 44 pt。顶部整数／个位补零，不显示比较符号，100 以上保留实际整数；明细保留精确值。host 模型／分页／格式 **11 项通过**，实际生产 Header 320／393／440 pt × 浅深主题 × 4 种比例（3.45／55／85／121.25）× 3 个选中页共 **72 个布局**，已查看 `03%` 和 `121%` 的字形及风险颜色；无效／过期仍灰色。复现命令：

```bash
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/RefreshBadgeNov6/Header
```

最终在 iPhone 18 Pro／iOS 27.2 专用模拟器（`6D67613C-F801-48BA-A3FF-0726A254389A`）**3 项 UI 用例通过（171.343 秒，0 失败）**：

- `testRefreshReleaseKeepsContentAtRestPosition`：实际图标 20×20 pt，松手后同一内容锚点相对静止位置差不超过 1 pt，刷新后出现第 2 次读取结果、指示器收起。
- `testSignalsPullRefreshShowsIndicatorAndLoadsNewSnapshot`：30 pt 短拖不刷新，完整下拉显示指示器、更新内容并收起。
- `testSharedRefreshIndicatorOnMarketProfileCommandsAndRecords`：行情、账户、命令、操作日志、归集、策略日志和内嵌记录七类页面均检查图标尺寸／屏幕内位置及刷新后消失。

无交互覆盖层以 ActivityIndicator 类型及“正在刷新”标签定位，并检查实际尺寸和截图；不以可点击性判断可见。SwiftUI 外层列表的 identifier 会覆盖部分子元素，旧 `refresh.indicator` 定位不适用于这些覆盖层。本轮较早的 `Final.xcresult` 中，`testAllPositionTabsRefreshFromEmptyLists`（29.612 秒）和 `testPositionPagesSwipeAndMarginDetailsStayReadOnly`（19.184 秒）已通过，覆盖持仓三页从空列表刷新、页签横滑、徽标点击／明细及弹窗隔离；该混合结果包内另外三项旧定位／点击断言失败已修正，以最终 `Verified.xcresult` 为准，不将整个旧包记为通过。

最终结果 `.integration-runtime/RefreshBadgeNov6/Verified.xcresult`，日志 `.integration-runtime/refresh-badge-verified-ui.log`；旧位移与修复后截图已对照。主 App／Widget 的 generic iOS 无签名 Release 构建通过（`.integration-runtime/refresh-badge-passive-release.log`），测试目标编译通过（`refresh-badge-verified-build.log`）。最终 host 11 项通过（2.820 秒），日志 `refresh-badge-header-final.log`，输入哈希保存在 Header 目录。复现 UI 命令：

```bash
xcodebuild test-without-building -project frontend/ios-app/TradeTool.xcodeproj -scheme 'TradeTool Chart Calibration' -destination 'platform=iOS Simulator,id=6D67613C-F801-48BA-A3FF-0726A254389A' -derivedDataPath .integration-runtime/PositionSwipeNov6/Tests -only-testing:TradeToolChartCalibrationUITests/WebParityUITests/testRefreshReleaseKeepsContentAtRestPosition -only-testing:TradeToolChartCalibrationUITests/WebParityUITests/testSignalsPullRefreshShowsIndicatorAndLoadsNewSnapshot -only-testing:TradeToolChartCalibrationUITests/WebParityUITests/testSharedRefreshIndicatorOnMarketProfileCommandsAndRecords CODE_SIGNING_ALLOWED=NO
```

本轮只改本地客户端显示和共用刷新布局，没有新增接口／配置或数据库迁移；既有后端待提交改动保留。未提交／推送、部署到 47.80.22.243（首尔服务器）或上传 TestFlight，没有真实交易／资金／保护单操作；iOS 17 和新包 iPhone 动态手感待验。展示口径见 [资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)，共用容器见 [页面规范](ios-web-parity.md#账户设置与紧凑刷新2026-11-05本地)。

## 公共行情编码复用与持仓整页手势（2026-11-06，本地）

公共行情原字符串复用的新增回归运行三个实际 ASGI 连接及临时回环 Redis：旧实现三种事件重复编码 9 次，修改后 0 次；含内部字段的公共事件仍清理，私有事件按用户／模式过滤，ping 作为队列屏障检查没有额外私有事件。全量 `market_stream` **94 项通过（14.433 秒，0 跳过）**。运行器禁外网／dotenv、关闭账户流和 scheduler，使用隔离 SQLite 及交易所替身：

```bash
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py market_stream
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/PositionSwipeNov6/HeaderFinal
```

后端旧版失败日志为 `.integration-runtime/market-wire-baseline.log`，最终为 `market-wire-final.log`。客户端 host **10 项通过（2.020 秒）**，包含 9 项模型／分页／阈值回归及 1 项实际 Header 渲染：320／393／440 pt × 浅深主题 × 三种风险比例 × 三个选中页，共 54 个布局，检查外溢及页签文字确实渲染；已查看恢复后的生产字形。host 不执行 UIKit 手势。

旧版 `fcffac9` 的只读归档配合同一修正坐标 UI 用例，在页头按钮行横滑处失败（15.793 秒，`LegacyActual.xcresult`）；修复版已经单独通过页头、卡片、空白、空列表及未绑定状态往返（56.631 秒，`Coordinates.xcresult`）。最初测试用页头无障碍分组的中点，实际分组 frame 为 y=0…106，按钮行在 y=62…106，中点位于状态栏安全区；该无应用触摸回调的失败不作为产品复现。最终用可见页签按钮的真实中线起手，并在旧归档重新确认失败。归档与模拟器证据均位于忽略目录 `.integration-runtime/PositionSwipeNov6/`；临时触摸探针已移除。

去掉探针后，iPhone 18 Pro／iOS 27.2 专用模拟器（`6D67613C-F801-48BA-A3FF-0726A254389A`）最终 **3 项 UI 用例通过（85.956 秒，0 失败）**：`testPositionPageSwipesCoverHeaderCardsAndEmptySpace`、`testPositionPagesSwipeAndMarginDetailsStayReadOnly`、`testAllPositionTabsRefreshFromEmptyLists`。覆盖页头按钮起手／卡片／空白／空和未绑定列表往返、短竖拖不切页、三页真实下拉刷新后出现数据、徽标点击及明细、弹窗横拖不切底层页。结果为 `Final.xcresult`，日志 `.integration-runtime/position-swipe-ui-final.log`。完整复现命令：

```bash
xcodebuild test-without-building -project frontend/ios-app/TradeTool.xcodeproj -scheme 'TradeTool Chart Calibration' -destination 'platform=iOS Simulator,id=6D67613C-F801-48BA-A3FF-0726A254389A' -derivedDataPath .integration-runtime/PositionSwipeNov6/Tests -only-testing:TradeToolChartCalibrationUITests/WebParityUITests/testPositionPageSwipesCoverHeaderCardsAndEmptySpace -only-testing:TradeToolChartCalibrationUITests/WebParityUITests/testPositionPagesSwipeAndMarginDetailsStayReadOnly -only-testing:TradeToolChartCalibrationUITests/WebParityUITests/testAllPositionTabsRefreshFromEmptyLists CODE_SIGNING_ALLOWED=NO
```

最终主 App／Widget 的 generic iOS 无签名 Release 构建通过，日志 `.integration-runtime/position-swipe-release-final.log`，测试目标也已实际编译运行。只有本地假数据和系统手势，不做真实交易／划转／撤保护单。实际截图已核对恢复后的页签和保证金率排布；iOS 17 与手机动态手感仍需新包验收。

本轮不含提交／推送、47.80.22.243（首尔服务器）部署、TestFlight 或新包实机验收。当前编码复用范围与后续共享分发器边界见 [行情](market-data.md#公共行情编码复用与-usdc-思路2026-11-06本地)，页面手势及字号见 [页面规范](ios-web-parity.md#保证金徽标与手势切页2026-11-05本地)。

## USDC 前端与推送源码对照（2026-11-05）

按用户要求先将当前全部安全改动以 `dd4e5db` 推送 GitHub `codex/integrated-ios`，再只读比较 USDC `104d7d7`。本轮不改业务代码、不新增测试；沿既有验证记录核对交付内容，执行 Git 差异／敏感模式／未追踪文件检查，并验证远端分支包含提交。`.build/` 加入忽略，未收录原始诊断、凭证或来源目录。

对比覆盖真实 iOS 模型、网络、数据／指标、场景、宿主、Metal，以及 Java／Python 的采集、分发、收盘、HTTP 和统计链路。USDC 选定路径 `git diff HEAD --name-only` 为空，未把来源目录其他 Scheme 与网络研究改动混入结论。当前／来源 engine 为 42／44 文件，共同文件 18 个字节相同、24 个不同；双方 SHA、路径清单及基线写入忽略目录 `.integration-runtime/USDCComparisonNov5/source-comparison.json`。这是可核对的源码差异，未运行两套后端 A/B、旧 Java 或新一轮真机测试；性能推断与待测项见 [行情主文档](market-data.md#与-usdc-的前端和数据推送对照2026-11-05)。

## 保证金率与手势切页（2026-11-05，本地）

后端 `positions.test_margin` 15 项及 `common.tests.BinanceRequestBudgetTests` 17 项共 32 项通过。覆盖交易所权益分母与独立委托占用、真实维持保证金不由杠杆反推、空账户／零及负权益、无效／非有限／不一致字段、逐仓与多资产拒算、未成交委托、认证、绑定变更、跨用户／模式／Key／创建代际缓存、过慢快照和失败不缓存，以及两项新增账户 GET 的低优先级完整权重。测试用 SQLite 临时库、内存缓存和交易所替身，通过既有禁外网运行器执行，无生产账户或交易动作。

```bash
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py positions.test_margin common.tests.BinanceRequestBudgetTests
python3 frontend/ios-app/scripts/test_position_margin.py .integration-runtime/MarginAndSwipeNov5/Host
```

后端也可按项目现有 SQLite 测试配置直接运行上述两个版本化测试模块；忽略目录运行器仅提供禁外网、禁 dotenv 和本地配置。后端日志为 `.integration-runtime/position-margin-backend.log`。

Swift host 直接编译真实 Store、分页模型、保证金状态、百分比与手势规则，9 项模型测试通过；包含延迟旧账户回包、前后台 monitor 交接、失败保留明细但取消风险颜色、有效期、重复请求、颜色边界／强平后不截断、水平阈值及边缘、两套分页模型和返回不增请求。另 1 项真实生产 Header／WebTabs／Badge 的离屏渲染测试通过：320／393／440 pt × 深浅主题 × 绿黄红共 18 组，2x 输出，检查尺寸和边缘溢出；只将 UIKit 主题颜色选择与字体适配为 AppKit。已人工查看 320 pt 浅色红色和 393 pt 深色绿色。日志 `.integration-runtime/position-margin-host.log`，图片在 Host 的 `rendered/`，生产源码 SHA 清单为 `production-inputs.json`。

generic iOS 主 App／Widget Release 无签名构建和 arm64 Simulator `build-for-testing` 通过，日志分别为 `.integration-runtime/position-margin-release.log`、`.integration-runtime/position-margin-build-tests.log`。新增离线 UI 场景为 `testPositionPagesSwipeAndMarginDetailsStayReadOnly`，只完成编译，**未运行模拟器、系统手势或真机验收**。真实滚动／刷新手感、弹窗动态效果、当前绑定和带单绑定结果仍待新包验证。

本次未提交／推送、部署到 47.80.22.243（首尔服务器）或上传 TestFlight；新客户端与新增接口需配套发布。业务口径见 [资金](capital-and-transfers.md#持仓页保证金率2026-11-05本地实现)，轻量切页的实现与取舍见 [原生页面](ios-web-parity.md#保证金徽标与手势切页2026-11-05本地)。

## 周期缓存、宿主复用与首帧优先（2026-11-05，本地）

在下节排查基线之后实现会话内周期缓存、两根尾部核验、Metal 宿主复用及通知覆盖／首帧门控。现行有效期、失效条件与数据边界统一见 [行情](market-data.md#会话内周期缓存与宿主复用本地实现)，本节只记录验证。

`python3 frontend/ios-app/scripts/test_chart_recovery.py .integration-runtime/ChartIntervalNov5/CacheChecks` 的最终模型 44 项及真实数据／指标管线 14 项共 **58 项通过（25.019 秒，0 失败）**，日志 `.integration-runtime/ChartIntervalNov5/host-checks.log`。API／WSS 为内存替身，不启动 transport；覆盖缓存上限、TTL 不续期、跨收线边界、后台／重连／指标／序列缺口失效、订阅确认与真实通知、严格水位去重、无呈现回调的 500ms 兜底、旧请求／分页隔离。尾部新增阻塞测试覆盖真实 OHLC／成交量纠正、下载期间较新报价、已有统计与指标历史对象复用、分页不收缩、连切只增加两根请求、迟到响应拒绝，以及真实通知／缺口／跨桶升级完整读取。

同样使用 500ms 固定 HTTP、真实 1500 根指标管线，只替换优化前后模型的单次受控对照如下。冷周期仍受 HTTP 约束，热返回同步发布完整 frame；两根核验完成后仍复用同一指标历史对象。

| 模型 | 首次 1h ms | 切 5m ms | 返回 1h ms | 三次请求 limit | 返回时指标历史复用 |
| --- | ---: | ---: | ---: | --- | --- |
| 修改前 | 560.11 | 540.88 | 566.26 | 1500／1500／1500 | 否 |
| 修改后 | 568.52 | 562.52 | 0.0716 | 1500／1500／2 | 是 |

这是模型 frame 就绪耗时，不含 UIKit／Metal、真实网络或物理屏幕。可复现命令为 `python3 .integration-runtime/ChartIntervalNov5/CacheBenchmark/run_benchmark.py`，原始 `before.log`／`after.log`、`results.json`、源码哈希与模型快照保留在该目录；没有覆盖下节旧三模型基线。

真实 SwiftUI `UIHostingController` 用例先在旧实现复现 frame 变 nil 后宿主移除并重建，4 处断言失败；修复后验证 nil／新周期／同周期更新全程宿主构造计数为 1、renderer 身份相同，以及切换清理交互、旧 epoch 回调隔离和加载遮挡不盖住渲染错误。专用模拟器为 `TradeTools Chart Host Reuse`（`6D67613C-F801-48BA-A3FF-0726A254389A`）。`ChartEngineCoreTests` 170 项加 `ChartLoadDiagnosticsTests` 4 项共 **174 项通过（23.104 秒，0 失败／0 跳过）**，结果为 `.integration-runtime/ChartHostReuseNov6/FinalCover.xcresult`，日志 `.integration-runtime/chart-host-reuse-final-cover.log`。

追加下述 live 水位修复后 clean 重编译，最终定向 **10 项通过（0.592 秒，0 失败／0 跳过）**，为 6 项宿主／呈现回归和 4 项诊断，结果 `.integration-runtime/ChartHostReuseNov6/FinalTen.xcresult`，日志 `.integration-runtime/chart-host-reuse-final-ten.log`。该轮离线 SwiftUI／Metal 用例实测视图创建到首个 GPU completion 代理 61.2ms，三次新状态到 GPU completion 代理分别为 18.1／13.0／8.5ms，宿主仍只创建一次且 renderer 身份不变。它不含 HTTP 和模型取数，也不等于手机真实 presentedTime。早期旧专用模拟器磁盘目录缺失导致启动失败，另一次增量链接使用到签名变化前的模块；均未计为产品验证，最终 clean 定向通过。另修正一个已有右侧未来空白测试的坐标样本，未修改几何／命中生产代码。

宿主复用后另补 live revision 水位回归：旧 stream `100` → 新 stream `1` → 迟到旧 stream `101` → 新 stream `2`。修改前新增回归有 6 处断言失败；按 presentationID 重置水位并拒绝旧 ID 更新当前 live 统计后，独立健康检查 **6 项通过（0.003 秒）**，保留原 nil-ID 行为。命令为 `python3 frontend/ios-app/scripts/test_renderer_presentation.py .integration-runtime/ChartHostReuseNov6/Health`；输入哈希和提取测试保留在该目录，日志为 `.integration-runtime/chart-host-reuse-health-baseline.log` 与 `chart-host-reuse-health-fixed.log`。

最终主 App／Widget generic iOS 无签名 Release 构建通过，命令为 `xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme 'TradeTool Release' -configuration Release -destination 'generic/platform=iOS' -derivedDataPath .integration-runtime/ChartIntervalOptimizedNov5/DerivedData CODE_SIGNING_ALLOWED=NO build`，日志 `.integration-runtime/chart-interval-optimized-release.log`。文档链接、`git diff --check` 和未追踪文件检查完成，新增安全测试脚本加入独立 Git 追踪。没有提交／推送、部署或上传 TestFlight；新包真机连续切换、长后台及相同网络下与币安的对照仍待验。

## 周期切换排查与百分比回归（2026-11-05，本地）

十字线右轴百分比的真实 glyph 回归先在旧格式复现失败，固定两位后 `test_chart_order_axis_labels.py` 的 6 项全部通过，覆盖正负／整数／小百分比／归零、2x／3x、320／390／440 pt，以及原订单价格轴和 Metal 像素规则。命令为 `python3 frontend/ios-app/scripts/test_chart_order_axis_labels.py .integration-runtime/CrosshairPercentNov5/Host`；失败与最终日志为 `.integration-runtime/crosshair-percent-baseline.log`、`crosshair-percent-final.log`，生产输入哈希保留于 host 目录。

后端新回归执行真实 `repair.run_next → service.warm_history → history_cache`，使用专用临时回环 Redis、隔离 SQLite 和两格测试容量：旧实现确认 maintenance 驱逐 BTC 前台窗口，按需 history 对照通过；修复后两项通过（0.115 秒）。完整 `market_stream` **93 项通过（5.369 秒，0 跳过）**，包含真实 Redis 协议测试。运行器禁用环境文件、调度器／账户流及非回环 socket／DNS，交易所为替身：

```bash
server/.venv/bin/python .integration-runtime/ChartIntervalLatencyNov5/run_isolated_backend.py market_stream
```

命令依赖本机已有测试 Redis 二进制；可维护测试位于 `server/market_stream/test_fast_path.py`，运行器及 `cache-priority-before.log`／`cache-priority-after.log`／`market-stream-tests.log` 位于忽略的 `.integration-runtime/ChartIntervalLatencyNov5/`。production 修改仅让 maintenance 使用原有 `prewarm=True`，没有修改账户／交易路径、数据库结构或按需通知职责。

三模型受控对照把每次 HTTP 固定为 500ms／1500 根，只替换模型，首次 1h → 5m → 返回 1h 都产生三次完整读取，约 550–570ms；当前、`7daa362`、USDC 各 1 项对照通过，归档后再运行 `all` 验证三个入口可复现。归档 `.integration-runtime/ChartIntervalNov5/Comparison/` 含三份模型、相同管线快照、原始／复测数据、来源 Git 与输入哈希，不含 `.build/`：

```bash
python3 .integration-runtime/ChartIntervalNov5/Comparison/run_model.py all
```

该对照断言的是优化前每次等待 HTTP 的基线行为；它隔离模型差异，不是各历史版本完整管线／Metal、线上旧后端或手机 A/B。完整结论及后续周期缓存／宿主复用见 [行情](market-data.md#周期切换耗时与十字线百分比2026-11-05)。

主 App／Widget 的 generic iOS 无签名 Release 构建成功，命令为 `xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme 'TradeTool Release' -configuration Release -destination 'generic/platform=iOS' -derivedDataPath .integration-runtime/ChartIntervalNov5/DerivedData CODE_SIGNING_ALLOWED=NO build`，日志 `.integration-runtime/chart-interval-release.log`。本轮未启动模拟器或进行新包实机验收，未提交／推送、部署或上传 TestFlight；**47.80.22.243（首尔服务器）** 只读结果与本地修复分开记录，见 [运维](operations.md#周期切换只读测量2026-11-05)。

## 图表恢复、弹窗与边缘填充（2026-11-05，本地）

`test_chart_recovery.py` 提取真实 `MarketChartViewModel`、`RealtimeClient`、HTTP 类型、指标和数据管线，使用受控历史接口阻塞／释放快照，不启动网络 transport。旧实现先复现首次 socket ready 取消 HTTP、历史尚未返回时 ticker／K 线提前发布新 epoch；修复后 23 项模型用例和 14 项原管线用例通过。范围包含首次握手、真实重连旧请求取消、旧分页晚到、通知合并、15 秒核验、空快照、修正 OHLC、每条实时 K 线、指标一致性；新增前后台生命周期检查覆盖 1m／1h、没有 socket 重连、后台消息、补线时改指标及重复前台通知。

实际 SwiftUI 草稿叠层先复现右轴无填充，修复后 1 项像素用例覆盖 2／3 倍屏及多空两向，确认右边缘与图内同色且主图上下无越界。实际场景／Metal 4 项通过，先复现左边界为 8／12 物理像素，修复后为 0，并保持主图正方形及右轴价格层级。真实卡片表达式及费用 14 项通过，旧版对三种成功绑定提示的断言失败；真实错误仍显示。弹窗实际 `WebModalBackdrop`／`webModalCard`／合成层 2 项通过，检查 0／25／50／75／100% 的卡片与蒙层像素透明度、固定位置和持仓操作转场选择。

可复现命令（从仓库根目录执行；输出均在忽略目录）：

```bash
python3 frontend/ios-app/scripts/test_chart_recovery.py .integration-runtime/ChartResumeNov5/Host
python3 frontend/ios-app/scripts/test_chart_order_axis_labels.py .integration-runtime/ChartResumeNov5/Axis
python3 frontend/ios-app/scripts/test_chart_order_overlay.py .integration-runtime/ChartResumeNov5/Overlay
python3 frontend/ios-app/scripts/test_position_fee_presentation.py .integration-runtime/ChartResumeNov5/Card
python3 frontend/ios-app/scripts/test_modal_fade.py .integration-runtime/ChartResumeNov5/Modal
```

合计 58 项 host 定向回归通过，生产输入哈希保存在各目录 `production-inputs.json`。旧版失败与修复日志为 `recovery-baseline.log`／`recovery-final.log`／`pipeline-final.log`、`axis-baseline.log`／`axis-fixed.log`、`overlay-baseline.log`／`overlay-fixed.log`、`card-baseline.log`／`card-fixed.log` 和 `modal-fixed.log`。最终主 App／Widget 的 generic iOS 无签名 Release 构建及 arm64 Simulator `build-for-testing` 成功（`release-final.log`／`test-build.log`）；没有启动模拟器、执行 iOS UI 测试或手机动态验收。主模型 host 需要显式导入 Combine，字体接口从 UIKit 适配到 AppKit，草稿像素检查仅使用主题替身，生产几何、裁剪、标签与手势未替换。弹窗像素检查不代替系统 fullScreenCover／真实点击与时间动画验收。

只读查看 **47.80.22.243（首尔服务器）** 的既有 Build 44 诊断，未变更服务器、数据库或部署；具体样本及未定位的线上耗时见 [行情](market-data.md#首次握手与后台恢复2026-11-05本地)。本轮未提交／推送或上传 TestFlight，不涉及真实交易、资金或保护单操作。

2026-11-05 同日后续按用户明确要求，将“策略和执行日志”的 `strategyLog` 动作显式固定为 fade，覆盖当前持仓与历史仓位入口，复用同一合成层蒙层。定向 `test_modal_fade.py .integration-runtime/StrategyLogFadeNov5/Host` 的 3 项 host 用例通过：包含运行中／历史策略、加载前短内容／加载后高内容，以及卡片和蒙层各阶段同步像素。日志位于 `.integration-runtime/strategy-log-fade-test.log`。本次主 App／Widget 的 generic iOS 无签名 Release 构建及 arm64 Simulator `build-for-testing` 均成功，日志为 `.integration-runtime/strategy-log-fade-release.log` 与 `.integration-runtime/strategy-log-fade-build-tests.log`。未启动模拟器，系统展示和真机观感仍待新包验收。

## 下拉刷新触发与动画恢复（2026-11-05，本地）

2026-11-04 的公共刷新容器替换了系统 `.refreshable`，原页面回调仍在，但真实拖动未进入有效距离状态。离线 UI 用例 `WebParityUITests.testAllPositionTabsRefreshFromEmptyLists` 在旧代码失败；定向探针记录 53 次手势更新、最大测距 0、松手距离 0，将测量器移入内容背景仍失败。原有三个 `WebRefreshInteractionTests` 只验证纯状态，无法发现滚动视图接线失效，不能作为动画和真实触发通过的证据。

共用组件现读取实际 `UIScrollView` 顶部越界距离，并观察其已有 pan 的释放／取消；不占用原 delegate，不再添加 SwiftUI 拖动手势。保留 70 pt 阈值、0.5 指示器、短／空列表回弹、单个刷新任务、无障碍动作，以及各页面原账户范围和隐藏取消规则。完整行为与覆盖入口见 [页面规范](ios-web-parity.md#账户设置与紧凑刷新2026-11-05本地)。临时测距探针已移除。

在专用 iPhone 18 Pro／iOS 27.2 离线模拟器上，四个不同 UI 用例通过：三个空持仓页签下拉后从空变为有数据；信号 30 pt 短拖不刷新、充分下拉出现小动画并从“读取 1”变为“读取 2”；行情、我的、交易命令、操作日志、资金归集、策略日志和内嵌记录逐一验证动画可见且完成收起；信号原有跨标签／前后台滚动位置保留用例通过。已查看行情、信号、账户及记录截图，指示器约 10×10 pt。慢响应只由 DEBUG 的 `--fixture-refresh-delay` 内存 API 提供，没有网络传输，写操作仍按原 fixture 拒绝；命令就绪标记用于等待首次加载结束，避免把已有在途读取的防重保护误判为下拉失败。

复现命令为 `xcodebuild test-without-building -project frontend/ios-app/TradeTool.xcodeproj -scheme 'TradeTool Chart Calibration' -destination 'platform=iOS Simulator,id=18FBF3F9-632C-4B00-BADE-F1CA7FFF483E' -derivedDataPath .integration-runtime/PullRefresh/DerivedData -only-testing:TradeToolChartCalibrationUITests/WebParityUITests/testAllPositionTabsRefreshFromEmptyLists CODE_SIGNING_ALLOWED=NO`；其他三个用例为 `testSignalsPullRefreshShowsIndicatorAndLoadsNewSnapshot`、`testSharedRefreshIndicatorOnMarketProfileCommandsAndRecords`、`testSignalListKeepsSnapshotAndScrollPositionAcrossTabsAndBackground`。证据位于 `.integration-runtime/PullRefresh/`：旧版 `baseline-retry.log`／`Probe.xcresult`，通过结果分别在 `Fixed.xcresult`（空列表、保留滚动）、`Indicator.xcresult`（信号）和 `AllPages.xcresult`（其余入口）。初始化期间另有一次模拟器 runner 崩溃，恢复专用设备后已重跑；不计为产品用例通过。

最终 `TradeTool Release` 的 generic iOS 无签名主 App／Widget 构建成功，日志为 `.integration-runtime/PullRefresh/release.log`；UI 测试目标也已实际编译并运行。最低部署版本仍为 iOS 17，本轮运行验证仅覆盖上述模拟器版本。没有真机、新签名包、TestFlight 上传或生产部署；改动保留本地、未提交推送。真实 iPhone 的连续下拉手感仍需新包验收。

## 启动图标交接（2026-11-05，本地）

系统启动 storyboard 将图标约束到整屏中心，旧 `AppLaunchView` 只有背景忽略安全区，图标仍按安全区居中。实际 SwiftUI `ImageRenderer` 注入上下 59／34 pt 安全区后，393×852 pt 画面的图标从 y=378…473 移至 y=391…486，稳定复现约 13 pt 的下移；整容器填满窗口并忽略安全区后恢复到原坐标。两阶段统一使用 96 pt 的 `LaunchBrandMark`，避免从较小图集放大并再次裁切；登录页品牌组件不变。现行资源和布局规范见 [品牌与认证](ios-authentication.md)。

`python3 frontend/ios-app/scripts/test_launch_layout.py .integration-runtime/LaunchLayout/RepositoryFixed` 提取真实生产视图，只有图片加载从 iOS bundle 适配为源 PNG；使用真实 SwiftUI 离屏渲染，对照 storyboard 的全窗口中心与预渲染资源。四组布局（无安全区、两种竖屏及非对称横屏）乘浅深主题，8／8 逐像素一致；`--source .integration-runtime/LaunchLayout/RootBefore.swift` 重放旧版为 0／8，复现竖屏下移及横屏偏移。两个 Host 目录的 `production-inputs.json` 保存源码和资源哈希。

最终主 App／Widget generic iOS Release 无签名构建通过，generic iOS Simulator arm64 的 `build-for-testing` 通过，日志为 `.integration-runtime/LaunchLayout/{release-final,test-compile}.log`。新增 iOS XCTest 对照三组非对称安全区与浅深主题，仅编译，未启动模拟器或执行 iOS XCTest／UI。手机冷启动仍需安装新签名包后验收，旧启动资源缓存注意事项见 [认证文档](ios-authentication.md)。本轮未提交推送、上传 TestFlight 或发布后端；此前运维记录保留。

## 订单价格框接线与持仓费用展示（2026-11-04，本地）

订单右轴价格框改用图表主题背景：浅色白底、深色灰黑底。持仓止盈也进入右轴框投影，持仓及草稿的 SwiftUI 横线统一止于绘图区右边；Metal 仅绘制到框左边的短连接线，边缘夹紧时避开圆角空隙。修复原纯白硬编码及虚线贯穿框体，保留固定坐标、完整价格和最新价／十字线的覆盖层级。现行规则见 [行情](market-data.md#价格轴与图内订单标签2026-11-02)。

手续费主项未确认时用单边估算并标“估”，确认后使用真实入场费，包括实际零值；保留原实际符号，USDT 简写 U。持仓卡片恢复“（估总 … U）”，确认入场费替换原入场估算，未确认时使用原往返估计的一半；缺原估计时按原数量、开仓价和单边费率 0.0005 估入场费。已减仓部分按开仓价估费，未来剩余部分按最新价格估费，均使用 Decimal，避免把整笔往返估算再加一次。现行 API 不提供已减仓部分的真实费用，该部分仍明确估算；未知数量／价格、手动增仓、非 U 费用不能直接相加时，估总显示待核对。持仓盈亏最多两位并带 U，缺行情保留 `--`。费用显示局部增加严格数字解析，避免 `null`、`--` 被 Foundation 误当零，不修改全局 JSON 工具或交易计算。显示规范见 [原生界面](ios-web-parity.md)。

本地验证：

- `python3 frontend/ios-app/scripts/test_position_fee_presentation.py .integration-runtime/PositionFeeCard/FixedHost`：13 项通过，提取真实展示方法及实际卡片调用点；同一测试重放旧代码有 31 处行为断言失败，覆盖确认转换、实际零、部分减仓、最新报价、非法／缺失值、费用资产和盈亏单位。
- `python3 frontend/ios-app/scripts/test_chart_order_axis_labels.py .integration-runtime/AxisThemeConnection/Host`：3 项真实 Metal Host 通过；旧代码有 36 处断言失败。覆盖浅深主题、2×／3×、边缘连接、平移缩放及最新价／十字线像素层级。
- 实际 SwiftUI 标签 Host 9 项通过，旧止盈线重放有 4 处失败；`python3 frontend/ios-app/scripts/check_chart_lines.py` 5 项通过。以上合计 30 项不同回归检查。

费用证据为 `.integration-runtime/PositionFeeCard/{baseline,fixed}.log`；图表证据为 `.integration-runtime/AxisPriceLabels/{theme-connection-baseline,theme-connection-fixed,repository-runner-fixed,line-check}.log` 与 `.integration-runtime/ChartPositionLabels/axis-connection-{baseline,fixed}.log`。最终主 App＋Widget Release 构建与 arm64 测试目标编译成功，日志为 `.integration-runtime/PositionFeeAxis-{release,test-compile}-final.log`。同步 UI 用例的 U 单位断言，仅编译而未运行模拟器／UI 或真机。本轮没有后端改动、迁移、真实交易、资金、通知或部署操作；完成时保留本地，后续用户明确授权提交推送，范围见 [源码交付记录](changes.md#2026-11-04订单价格框与持仓费用源码交付)。实际触摸与手机外观待新签名包验收。

## 周期收藏与手续费简写（2026-11-04，本地）

周期设置改为只编辑快捷收藏，最多 7 项，上方与外层快捷栏精确对应，下方为支持周期补集。收藏项统一选中底色／边框和实心星，备选项统一未选中和空心星；卡片和星标都只增减收藏，不切图、不关闭面板。允许全部取消，外层始终保留设置按钮；原存储键及首次六项默认保留，空串明确表示零项，旧超限值按时间顺序截为七项。超限点击不禁用按钮，而是沿公共浮字提示“最多可选 7 个周期”。提示层挂在周期面板自身，避免被 `fullScreenCover` 遮住。规则见 [行情](market-data.md#快捷周期与自动价格视窗2026-11-03)。

开仓模块已持仓手续费将 USDT 简写为 U，沿用最多两位和去尾零；未确认状态、其他资产单位、费用计算及交易载荷不变。预估手续费原已使用 U。既有显示回归覆盖 1.255→1.26 U 和 0 U，同时保留默认调用的完整资产单位。

`python3 frontend/ios-app/scripts/test_chart_interval_preferences.py .integration-runtime/IntervalFavorites/Host` 直接编译实际偏好模型与仓库测试，5 项通过；旧模型重放出现 7 处断言失败，覆盖增减分区、空值、上限第七／第八项、当前周期不隐式回填和旧偏好规范化。费用实际生产方法的独立 Host 2 项通过。UI 用例同步为先收藏、关闭面板后点击外层切图，并新增超限提示及面板保持打开断言；本轮只编译，未运行 UI／模拟器或真机。证据位于 `.integration-runtime/IntervalFavorites-{baseline,fixed}.log` 和 `.integration-runtime/IntervalFee/fee-tests.log`；最终编译日志为 `.integration-runtime/IntervalFee-{release,test-compile}.log`。

最终主 App＋Widget Release 构建和 arm64 测试目标编译均成功，未启动模拟器。文档链接及 `git diff --check` 通过。本轮完成时保留本地；后续用户明确授权提交推送，源码交付范围见 [变更记录](changes.md#2026-11-04周期收藏与手续费简写源码交付)。未手动上传平台，没有真实交易、资金或通知操作。周期移动、星标外观和浮字提示的实际触摸体感待新签名包验收。

## 浮窗自适应高度与源码交付（2026-11-04）

画中画每页最多 3 笔，保留 5 秒整组轮播；视频高度及被遮挡源视图比例按当前页实际行数共同更新，尾页不足 3 笔也缩高。共享 `FloatingPiPFrameLayout` 统一分页上限、视频宽高、源视图和页脚位置；源尺寸只随实际成功入队的画面更新，背压等待时不提前变成另一页比例。没有为尺寸变化重建控制器、强制 flush 或把播放状态失效接口当作尺寸 API。尺寸及系统边界见 [浮窗](ios-floating-positions.md#使用与范围)。

`python3 frontend/ios-app/scripts/test_floating_positions.py .integration-runtime/AdaptivePiP/Host` 共 41 项通过。脚本现在以 AppKit 字体／绘图上下文适配，编译实际视频渲染器，真实生成 CVPixelBuffer、CMVideoFormatDescription 和 IOSurface；新增尺寸回归覆盖 0／1／2／3 行、640×240／322／404、同比源尺寸，并验证分页 3／3／1、尾页缩高及持仓减少。旧实现重放出现 10 处断言失败，证明回归可复现。日志为 `.integration-runtime/AdaptivePiP-{baseline,tests}.log`，输入 SHA 清单位于 Host 下。

最终主 App＋Widget Release `build`、arm64 `build-for-testing` 均成功，日志为 `.integration-runtime/AdaptivePiP-{release,test-compile}.log`；后者仅编译测试目标，未启动模拟器。下节图表／金额／费用验证结果继续适用于未再修改的上轮代码。文档链接、敏感字面量及 `git diff --check` 检查通过。系统外窗真实收缩动画、用户缩放与长期后台行为仍待签名包 iPhone 验收；本轮没有真实交易、资金操作或通知发送。

按用户本轮授权，与下节尚未提交的图表／持仓细调一起提交推送；基线、范围和发布边界见 [变更记录](changes.md#2026-11-04浮窗自适应高度与图表细调源码交付)。不含原 `.build/` 产物、凭证、签名、日志或 IDE 状态。

## 图表价格标签与持仓细调（2026-11-04，本地）

图内持仓开仓／止损标签改为 80×20 pt、待开仓为 72×20 pt，9 pt 固定字号，开仓盈亏最多一位小数。新增右轴订单价格框，使用独立显示数据与原价格域、字形图集；右轴虚线和框均在 Metal 内绘制，避免 SwiftUI 叠盖最新价。动态批次在最新价和十字线之前分别完成各类图元，交互帧与主题切换保留订单标签。布局与金额口径见 [行情](market-data.md#价格轴与图内订单标签2026-11-02)。

实际及预估手续费最多两位小数并去尾零，已持仓止盈改为正文色只读标签；当前代码已无“开仓绑定策略”提示行。持仓 K 线入口改为红绿实心蜡烛，黄条上移 3 pt；指标详情项本机持久化，非法旧值回退 MA。只调整展示，不改金额计算、订单载荷、策略选择或保护单。

本地验证：

- 真实 SwiftUI 持仓标签／投影／金额 Host 8 项通过，覆盖 80×20 pt 固定宽高、浅深主题、2×／3×、正负及极小负值、图内线不覆盖右轴。
- 费用等显示 Host 15 项通过，含实际 `USDTEntryDraft` 4 项、金额格式 6 项、费用 2 项及既有刷新 3 项；覆盖 1.254→1.25、1.255→1.26、零及原价格精度。
- 真实 Metal Host 3 项通过，包含新增右轴 2 项与原十字线覆盖 1 项，验证完整长价格、非法／离屏过滤、轴内延伸、浅深主题和 2×／3× 遮挡；恢复旧图元分组会出现 56 处像素失败，确认层级回归可复现。
- `scripts/check_chart_lines.py` 5 项通过；Release 主 App＋Widget 无签名构建和 arm64 `build-for-testing` 成功。后者仅编译测试目标，未启动模拟器。

证据位于忽略目录 `.integration-runtime/ChartLabelPolish/HostTests/`、`.integration-runtime/TicketPolish/Host/`、`.integration-runtime/AxisPriceLabels/`，最终构建日志为 `.integration-runtime/ChartLabelPolish-{release,test-compile}.log`。未进行实机、真实交易、资金操作或通知测试。本批验证结束时保留本地；后续随上方自适应浮窗整批交付，见 [本批记录](changes.md#2026-11-04浮窗自适应高度与图表细调源码交付)。手机上的字号与拖动体感待签名包验收。

## 图表顶部、归集页签与整批源码交付（2026-11-04）

K 线顶部移除独立设置按钮，指标／杠杆靠右，自选星标增加 9 pt 标题和统一 44 pt 点击区；行情标题改为“合约自选”。原设置视图代码保留，收藏与杠杆逻辑不变。资金页签即时选中、只让背景平移，预检读取与提交状态分离；旧动作在进入记录后仍相同，之前迟到的 pending 响应可能切回划转，现按请求 UUID／页签／动作／scope 及取消状态保护成功、错误和清理。

新增 `python3 frontend/ios-app/scripts/test_capital_tab_loading.py .integration-runtime/CapitalTabs/Host`，直接提取生产视图的状态、选择、load／execute 方法，HTTP 为内存替身。修改前 8 项中 6 项失败，修改后 8／8 通过；覆盖读取期间立即切换、旧请求不能拉回记录页或覆写新状态、取消与跨账户错误丢弃、真实执行入口／pending 仍锁定原 request_id 与 plan_token，不调用真实钱包接口。UI 的旧设置入口和持仓止损格式断言同步当前实现。

为整批交付核对既有鸿蒙改动，`npm test` 122 项及 `npm run check`（14 配置、148 导入、55 资源）通过，核心 TypeScript strict 检查通过；从当前公开源码同步本地工程并执行正常 `assembleHap` 成功（4.960 秒），未安装或启动手机。首轮测试仅因 Swift `DisplayNumber` 新增金额展示方法导致参考源码 SHA 不匹配；通过原 Swift 生成器重算，连续／缺口各 180 根合成 K 线及全部指标数值与重算前完全一致，仅该来源校验值变化，没有使用鸿蒙输出替换期望值。

最终 iOS Release 及测试目标编译结果和本批提交推送见 [变更记录](changes.md#2026-11-04图表顶部归集筛选与全部待提交源码交付)。既有 84 项 iOS host 验证仍按下节范围记录，本次新增为 8 项资金页签。未启动模拟器、执行真实交易／资金／通知或手机验收；未追加部署或手动上传 TestFlight。

## 账户、图表与外部浮窗调整（2026-11-04，本地）

本轮实现颜色切换外置、通知偏好开关、普通黄／带单蓝资产卡、16 pt 未读红点、固定黄色页签短线、96 pt 实心持仓标签和贯通价格边栏的水平线。浮盈最多 2 位、止损金额最多 1 位去尾零，保留原始 Decimal 判断颜色和交易精度；实际开仓费不再附估算，未确认显示“待核对”。移除逆势建议的运行入口和附加 K 线读取；止盈选项已选为正文色、未有效选择为红色，委托选择器共用圆角矩形。设置止盈与蒙层继续明确 fade。

下拉刷新改为公共可配置容器，指示器 scale 0.5、释放阈值 70 pt（100 pt 设计基准的 70%，不冒称系统原生固定阈值）。状态回归覆盖低于阈值、程序滚动、回拉撤销、刷新中不重复；只读复核补齐保留信号页隐藏／场景非活跃时取消及任务执行前取消检查，避免隐藏后的旧刷新把新信号标已读。页面原 scope、独立读取、幂等与交易命令条件保留。

外部 PiP 取代 App 内卡片，每页最多 4 行、每 5 秒组轮播。先在旧实现复现前台仍请求 inline／仅单行标题，再验证新多行和生命周期；图表先复现标签空底、宽度、金额位数及价格栏截线，再用实际 SwiftUI ImageRenderer 像素回归验证。通知先复现权限返回／重试取消后仍注册，再用实际管理器和内存系统边界验证。所有数据替身不发网络交易或真实通知。

本地不同 host 用例合计 **84 项通过**：

- `python3 frontend/ios-app/scripts/test_floating_positions.py .integration-runtime/ClientPolishNov4/FloatingHost`：40 项，包括真实 Store、估值、PiP 分页／过期／启动状态及 live 身份。
- `python3 frontend/ios-app/scripts/test_position_strategy_picker.py .integration-runtime/ClientPolishNov4/StrategyHost`：17 项，保留策略二次确认、账户隔离及未知结果原键查询。
- `test_notification_preferences.py`：8 项，完整生产通知管理器、实际请求类型及 UN／UIKit 内存边界替身，不触发系统权限或 APNs。
- `.integration-runtime/ChartPositionLabels/HostTests`：8 项，真实持仓 overlay／投影／估值／格式器，macOS 仅适配 UIKit 字体／主题边界，浅深主题、2x／3x、正负／极小负／长金额像素通过。
- `.integration-runtime/ClientPolishNov4/AmountRefreshHost`：11 项，直接抽取生产金额／费用／刷新状态类型，使用仓库 `DisplayNumberTests.swift`，包含原有价格精度回归。

最终 `generic/platform=iOS` 的 Release 无签名构建通过（主 App 与 Widget）；`generic/platform=iOS Simulator` arm64 的 Debug `build-for-testing` 通过，仅编译测试和 UI 目标。首次构建发现浮窗引用不存在的主题成员，改用真实根背景后最终构建成功。日志在 `.integration-runtime/ClientPolishNov4/{release-final.log,unit-compile.log,amount-refresh.log,strategy.log,floating.log}`，通知与图表红绿证据分别留 `.integration-runtime/ProfileSettings/`、`.integration-runtime/ChartPositionLabels/`。

没有启动模拟器、执行 UI／真机测试、开平仓／划转／撤保护单或发送通知。新 UI 用例已将旧内部浮窗和设置主题入口改为当前规范并编译。PiP 遮挡源可用性、直接外部启动、多行字号、系统权限和推送实际停止边界、刷新体感及淡出动态仍待正式签名包 iPhone 验收。本批验证结束时保留本地；后续整批提交推送见 [交付记录](changes.md#2026-11-04图表顶部归集筛选与全部待提交源码交付)，未追加部署或手动上传 TestFlight。

## 持仓交互、弹窗与浮窗同步回归（2026-11-03）

本轮将持仓“添加自动止盈”改为共用 60% 高度的 WebSheet，仅列自动策略；选择后二次确认，成功关闭，失败保留，未知结果锁定原策略／幂等键并查询。开仓及设置入口原有策略选择行为保留。交易对名称复用 K 线导航，市价止盈设置紧随文字；顶部三页签仅保留单层文字缩放和一条黄色短线移动。普通 Bool／item 弹窗默认原位淡入淡出，蒙层共用动画进度；大面板显式上滑，首次有效布局前隐藏，避免零高度误判与系统 fullScreenCover 上滑。页面规则见 [界面](ios-web-parity.md#持仓卡片操作区2026-11-03)。

浮窗问题先用实际类型复现：均价 100、剩余 2、ticker 110、REST pnl 19.5 时，持仓卡片为 20，而旧浮窗为 19.5。现在 Store 共用只读仓位事实和 ticker 估值，报价订阅按 owner 合并；共享读取由独立 Task 持有，消费者等待不会因另一页面退出被取消。回归还先复现消费者取消丢弃首次响应，再验证修复。PiP 即时报送并在背压时只保留最新帧，公共运行循环计时器负责轮播／过期；当前币种的报价与成功仓位事实均须有效，其他币种或新 REST 不续期旧报价。live 首帧显式保留服务端 upl 投影，与后台口径一致；详见 [浮窗](ios-floating-positions.md#数据和生命周期) 和 [行情](market-data.md#持仓市价与浮盈推送限流边界2026-11-02)。

本地隔离结果：

- `python3 frontend/ios-app/scripts/test_position_strategy_picker.py .integration-runtime/PositionStrategyPicker/HostTests`：实际 picker／控制器和既有策略确认逻辑共 17 项（新增 10＋既有 7）通过，测试 0.048 秒。覆盖过滤手动、确认取消／失败／成功、scope 变化、重复点击及未知结果只重查原命令；网络为内存替身。
- `python3 frontend/ios-app/scripts/test_floating_positions.py .integration-runtime/FloatingValuation/SharedHost`：浮窗 21、ticker 估值 12、live 4，合计 37 项通过，测试 0.055 秒；包含共享读取显式 join 门闩、取消归属、多 owner／session、跨账户／乱序、REST 失败不续期、多币种过期及帧背压。直接编译实际生产类型和仓库测试，不启动 AVKit／ActivityKit 或真实网络。
- `NetworkLatencyAndModalTests` 的三项动画状态测试，使用实际 `WebModalMotion`／`WebModalTransitionState` 的 host 包通过；旧实现先复现两个断言失败，再验证淡出与蒙层同进度、未知布局隐藏及大面板位移。
- 最终 `TradeTool Release` generic iOS 无签名 `build` 和 `TradeTool` generic iOS Simulator `build-for-testing` 均通过，包含主 App／Widget 与测试目标。首轮编译发现新增报价参数后旧 `FloatingPosition.init` 引用失配，修正 live 首帧独立投影后重建通过；最终构建所用 Swift 文件 SHA 与交付源码一致。

证据分别在忽略目录 `.integration-runtime/PositionStrategyPicker.log`、`.integration-runtime/FloatingValuation/`、`.integration-runtime/ModalFade/` 和 `.integration-runtime/PositionPolish/{release.log,unit-compile.log}`。57 项为本轮不同 host 用例合计；没有启动模拟器、执行 iOS UI／实机测试、真实交易／资金操作或通知发送。系统弹窗和页签动态观感、PiP 跨 App 长时间刷新需新签名包验收。本轮只交付 iOS 与对应文档，不追加服务端部署或手动 TestFlight 上传；源码提交／推送见 [变更记录](changes.md)。

2026-11-01 用户后续授权整批提交和推送，源码交付范围见 [最新变更记录](changes.md#2026-11-01整批源码提交与-github-交付)。下文“本地／未提交”描述各批验证结束当时的状态；本次交付没有重复测试、部署或手动上传 TestFlight，真实 iPhone 性能和云端分发仍按各主题待验项处理。

2026-11-01 的绑定与延迟界面任务中，用户当时要求停止进一步测试、先部署后自行验收。“我的”绑定长按钮、点击测延迟、三点等待动画和 2 秒单在途采样已完成，`Debug-Seoul` 模拟器目标仅执行 `build`，编译通过（`.integration-runtime/profile-latency-build.log`）；未运行修改后的单测、UI 或速度回归。既有断言已同步新状态并补充慢在途样本及点击重测场景，不能据此称为本轮测试通过。服务端仅执行发布必要的迁移、容器健康、HTTPS 与一次鉴权 WSS 心跳检查，未作交易操作和完整性能验收。新客户端与 WSS 数据库连接清理改动留在本地未提交、未推送；后者已包含在本次 SSH 部署中，版本及备份见 [运维](operations.md)。

本轮按用户后续的 BTC 加载排障要求恢复定向验证：行情后端 `manage.py test market_stream` 共 41 项，38 项通过、3 项专用 Redis 验证未启用；iOS `MarketFastPathTests` 10 项加 5 项快照／epoch／翻页回归全部通过（`.integration-runtime/ChartHistoryRefreshFinal.xcresult`）。新增慢响应门闩测试先复现取消下载，再验证首个响应优先展示、通知合并、切周期和 stop 的取消边界、pending 分页；这些结果不代替全部业务 UI、Release 或手机测试。后端和公网／GPU 分段样本、旧 USDC 的逐段对照见 [行情](market-data.md#与原-usdc-实现的核对2026-11-01)，本轮客户端仍未提交／推送。

随后按首屏交接计划补验：`market_stream.tests market_stream.test_fast_path` 41 项全部通过（2.469 秒），本轮显式提供专用 Redis 二进制，三项真实回环 Redis 测试没有跳过；`MarketFastPathTests` 18 项加 `ChartEngineCoreTests` 127 项全部通过（52.965 秒，`.integration-runtime/KlineFirstFrame/CorrectnessFinal.xcresult`）。新增分页重连／恢复顺序测试均先失败后修复，包含真实 15 秒校对、真实结构 ack、下载失败及不响应取消的旧请求。上述为本地隔离测试，未执行交易操作。

2026-11-01 本轮全部源码发布前，针对当前改动补跑 `market_stream.tests market_stream.test_fast_path common.test_retired_modules users.tests` 共 69 项，8.748 秒通过，显式使用专用临时 Redis；鸿蒙核心 40 项及工程检查通过。iOS 复用上方同内容 145 项与移除探针后的 Release 构建证据，本轮没有重跑手机性能或上传 TestFlight。发布后公网冒烟与源码版本关联见 [运维](operations.md#最新发布与核验2026-11-01)，代码评估与未实施项见 [行情](market-data.md#性能与可替换性评估2026-11-01)。

2026-11-01 随后的延迟刷新与止损入场优化另作本地验证：`NetworkLatencyAndModalTests` 9 项通过（2.273 秒），包含真实回环 WebSocket 上的手动重测保留读数、匹配 pong 结束进度，以及下拉刷新保留健康连接。专用 `TradeTools Web Review` 模拟器上的两项定向 UI 最终通过，覆盖点击／下拉刷新中间状态、浅深色绑定按钮、原生止损滑杆／底部按钮位置、确认取消、关闭与系统把手下拉；测试仅使用 DEBUG 替身。generic iOS Release 未签名编译通过，入场录屏未见明显闪烁，但没有真机帧耗时或 TestFlight 结果。初次 UI 失败及最终证据见 [变更记录](changes.md#2026-11-01延迟保留读数绑定按钮配色与原生止损面板仅本地)。本轮没有提交、推送、部署或平台上传。

策略选择／绿色统一与持仓页签／方向标记两批已按用户后续授权统一提交推送 iOS 源码；下方“未提交”保留各任务验证结束时的记录，本批交付不重复测试或平台上传，范围见 [源码交付](changes.md#2026-11-03策略选择持仓标记与配色-ios-源码交付)。

## 开仓初筛退役、止盈选择与策略确认（2026-11-03）

本轮隐藏十字线 OHLC 详情卡，保留原绘制及格式化代码和显式启用参数，时间／价格轴标签不变。开仓页无自动策略时使用手动止盈；止盈选择改为下划线及箭头，手动绿字、自动策略黄字并截断长名称。失效策略显示“请选择止盈方式”，按钮保持原全色。开仓模块不再放行内小字结果，复用公共 toast；正常取消不报错。手动／自动策略整卡选择均先二次确认，K 线入口成功返回、设置入口留列表，取消或失败均保留当前页。

客户端删除 EMA 初筛状态、卡片、计时、请求与 DEBUG 替身；后端删除专属路由、缓存与新单门控。直接进入原资金预检、冻结确认与持久命令，预检和发送前仍检查 scope、草稿和持仓就绪。旧 `ema_check_id` 仅保留指纹兼容：历史字符串与数值继续按旧字符串规则 trim，不读取初筛缓存或行情。并非移除图表 EMA／内部信号或资金风控。当前规范见 [界面](ios-web-parity.md)、[行情](market-data.md#十字线详情卡隐藏2026-11-03)与[交易安全](trading-safety.md#图表与标准开仓共用流程2026-11-02)。

- 实际策略页面方法及 Store 的 host 回归 **7 项通过（0.026 秒）**，覆盖确认／取消、手动重选、成功与失败、两种入口、切账户和迟到响应；可复现命令为 `python3 frontend/ios-app/scripts/test_strategy_selection_confirmation.py`。只替换网络及导航记录，fixture 与提取脚本纳入追踪，产物置于忽略目录。
- 实际 `advanceEntry`、`currentDraft`、校验方法、页面初始化任务及 Store 的方法级 host 回归 **6 项通过（0.021 秒）**，一次点击只发资金预检再确认；空 active 恢复手动、有策略恢复自动，阻断／超时／参数或 scope 变化不进入确认。实际 Draft／Decimal 载荷回归另有 **4 项通过（0.004 秒）**，覆盖手动不携策略字段、自动快照和无 EMA 字段。
- 十字线真实场景构建器及原 XCTest 方法 host 回归 **2 项通过（7.582 秒）**，对比默认隐藏／显式显示，覆盖 320／390／440 pt、2／3 倍屏、10k 蜡烛及轴标签。各组为分开范围，不作为整套 iOS 测试通过。

最终 generic iOS Release 无签名 `build` 及 generic iOS Simulator arm64 `build-for-testing` 均通过，后者只编译单测／UI 目标，没有启动模拟器或运行 iOS UI。UI 断言同步为单次点击直接确认和策略二次确认取消。证据位于忽略目录 `.integration-runtime/{EntryTakeProfit,DirectEntryMethod,CrosshairCard}/` 和 `strategy-selection-confirmation.log`。后端 API 快照以 LivePositions 实际运行版为基线，**264 项通过（116.000 秒）**；worker 以自身 `171be8` 实际运行版为基线，**264 项通过（116.140 秒）**，两组重叠、不相加。均为 SQLite／LocMem、外部 socket 禁用；覆盖无字段／过期／任意／空白／null 旧编号不门控，历史 scalar trim 及请求指纹、持久命令、资金、账户／带单隔离。两个归档分别核对 317／307 个源文件，只有相同 5 条允许路径变化（运行 3、测试 2），72 个非目标 views 声明逐字节保持原样；worker 的原运行源码另有 295 个镜像文件只读哈希匹配。证据位于 `.integration-runtime/RemoveEntryEMA/` 的包清单、归档审计和两份 snapshot 测试日志。生产检查与本地回归分开记录，不执行真实开平仓、划转、撤保护或测试通知。新客户端触摸／弹窗与 live 系统行为仍待签名包 iPhone 验收。

## MACD 操作色、十字线缩放与 live 持仓卡片（2026-11-03）

开多、选择止损价提示及 auto 直接使用图表当前主题的 MACD 绿色，开空使用同一 MACD 红色；移除交易按钮禁用态的整体半透明，保留原禁用条件。账户刷新此前仅识别原生 `CancellationError`，网络层转换后的 `APIError.cancelled` 被写成“请求已取消”；现在按任务、账户 scope 与 `shouldPresent` 过滤正常取消，真实错误仍展示。行情编辑图标改为 20 pt、保留 44 pt 点击区，延迟与编辑之间去掉多余间距。

实际生产逻辑提取到 macOS host 包的回归共 **12 项通过**：取消提示 3 项（0.003 秒，旧版 4 个断言失败）、十字线／pinch 状态 3 项（0.001 秒，旧版 2 个断言失败）、inline／Home PiP 激活策略 3 项（0.002 秒）、Live 跨端载荷／Decimal／身份隔离 3 项（0.001 秒）。同次长按仍可单指移动十字线，双指缩放接管后清除十字线，后到的长按结束回调不能中断缩放。UIKit 手势与跨 App UI 断言已编译，未在 iPhone 或模拟器执行。证据分别在忽略目录 `.integration-runtime/ChartActionCancel/`、`CrosshairPinch/`、`FloatingAutoPiP/`、`LivePositions/`。

live 使用主 App ActivityKit 与独立 Widget 扩展，共享秒级 Unix 时间和 Decimal 格式化的内容结构；后台为独立 APNs 推送，不依赖手机进程持续运行。当前后端 `mobile.test_live_activities` **54 项通过（0.251 秒）**；实际线上基线只叠加 9 条允许路径的 317 文件快照 **108 项通过（6.946 秒，0 跳过）**，涵盖 mobile 通知、信号隔离及 scheduler。这两组有重叠，不相加。均使用 SQLite／LocMem、外部 socket 禁用及投递替身，没有真实通知、开平仓、划转或保护单操作。新增迁移仅建独立注册表；隔离库执行 `mobile.0002 → 0003 → 0002 → 0003`，保留原普通通知数据，`makemigrations --check --dry-run` 通过。发布快照、哈希审查与测试见 `.integration-runtime/LivePositions/{package.json,snapshot-verification.json,snapshot-tests.log}`，迁移证据在 `.integration-runtime/activitykit-migration-check.log`。

最终 generic iOS Release 无签名编译通过，主 App 与 `PositionLiveWidget` 同时构建；generic iOS Simulator arm64 的单测／UI 目标 `build-for-testing` 通过，仅编译。最后静态检查发现两套 DEBUG fixture 缺少新增 live 控制器注入，已补齐后重新编译通过，未运行 UI。最终日志为 `.integration-runtime/LivePositions/{release-final.log,unit-compile-final.log}`。macOS 离屏渲染实际共享 SwiftUI 卡片辅助视图，375 × 157 pt 的当前／过期两种布局已查看，过期隐藏金额；这不是 iOS 截图或真机 UI 验收。本轮未启动模拟器、未上传 TestFlight。新签名包的 PiP 自动切出／placeholder、锁屏与灵动岛、APNs 后台实际送达、系统刷新预算及手势体感仍需 iPhone 验收。线上发布事实另见 [运维](operations.md#live-后台持仓卡片限定发布2026-11-03)，使用与生命周期见 [持仓浮窗](ios-floating-positions.md)。

## 信号红点与通知分流回归（2026-11-03）

信号红点只保存本机服务器／用户的最新与已读 ID；普通模式前台最新一条探测与可见列表复用，后台／带单停止。账户卡统一黄色、余额标题和数字间距 4 pt，下方钱包间距 18 pt；持仓三项页签宽度收至 248 pt。模式入口使用当前模式品牌色。接口暂停外部 HTTP 接收，普通消息仅 App，已排队外部／Echo 普通信号取消，开平仓暂停也覆盖已移交的 App 记录。

直接编译实际 `USDTStore` 的 macOS host 包 **5 项通过（0.017 秒）**，覆盖重启恢复、打开清除／新 ID、服务器／用户／模式隔离、旧响应／取消和非法 ID。当前后端 SQLite／LocMem、外部 socket 禁用的定向回归 **87 项通过（14.967 秒，0 跳过）**；针对真实线上基线构建的 314 文件限定快照另有 **70 项通过（6.802 秒）**，两组部分重叠，不相加。旧外部 APNs 接受及入站／分流先以失败断言复现。证据在忽略目录 `.integration-runtime/SignalUnreadBadge/`、`SignalNotificationPolicy/`、`SignalBadgePolish/`。

最终 generic iOS Release 无签名编译和 generic iOS Simulator arm64 单测／UI 目标 `build-for-testing` 通过；后者只编译，未启动模拟器或执行 XCTest／UI。另从当前生产解析器与原 XCTest 方法提取的 macOS host 路由测试 **3 项通过（0.003 秒）**，覆盖普通／带单、缺失／非法模式及旧外部 route／source 载荷拒绝；不代替系统通知委托实测。浅深黄色、点击范围、红点实机及新通知点击仍待新包验收；本轮没有发送测试通知或执行真实交易／资金操作。服务端版本和实际验收见 [运维](operations.md#外部接收暂停与-app-通知分流2026-11-03)，当前交互见 [页面对照](ios-web-parity.md)。

## 持仓文字页签、方向标记与行情编辑图标（2026-11-03）

持仓页签改为选中 20 pt 粗体、未选中 15 pt 灰字及 4 pt 高圆角黄短线，保留等宽 44 pt 点击区。行情编辑图标按用户 SVG 原路径绘制，适配浅深正文色和 44 pt 点击区。当前持仓 K 线添加固定 10 pt 红 S／绿 B，复用当前持仓读取及原生交互变换，清仓后移除；价格标签重叠时沿原方向避让。时间锚点现用接口的本地订单创建时间，精确成交时间限制见 [行情](market-data.md#当前持仓方向标记2026-11-03本地)，样式见 [页面对照](ios-web-parity.md#顶部选择器与时间筛选2026-11-03本地)。

从当前文件提取实际标记筛选、日期解析、二分定位及坐标投影，在 macOS host 包运行 **6 项测试通过（0.009 秒）**，包括非零活动仓／方向／清空、ISO 与秒毫秒时间、真实桶边界和缺口、2／3 倍屏及平移缩放下固定尺寸、价格标签避让、离屏不吸附。初次 host 编译暴露 Foundation 的 CGRect 重载解析失败，显式导入 CoreGraphics 后通过；没有替换被测算法。最终 generic iOS Release 无签名编译，以及 `TradeTool` 单测／`TradeTool Chart Calibration` UI 目标的 generic iOS Simulator arm64 `build-for-testing` 均通过，未执行 iOS 测试；编译日志与 host 包在忽略目录 `.integration-runtime/PositionMarkers/`。

按用户偏好未启动模拟器，浅深页签／SVG、B／S 字号和持续拖动的视觉效果待新包实机验收；本次没有真实交易、资金操作或后端变更。沿用用户“先不提交”要求保留当前及此前工作区改动，未提交、推送、部署或上传 TestFlight。

## 策略卡片选择与绿色统一（2026-11-03）

策略卡片改为直接保存选择，移除独立“使用”按钮及选择确认弹窗，右下角“编辑 ›”为独立按钮；已选策略保留黄框和标题行对勾。选择后只重读策略列表，读取序号避免首屏旧响应覆盖新选择，scope 校验阻止跨账户回写；手动止盈不把未加载的空列表误判为已保存。浅色头像／余额卡统一绿渐变，深色分支保持原样；开多、选止损提示与 auto 共享 `BinanceTheme.positive`，不改变交易计算及开空色。当前界面规则见 [页面对照](ios-web-parity.md#策略编辑与指标设置2026-11-03)。

从当前生产文件提取 `USDTStore`／`JSONValue`，仅替换传输层的 macOS host 包运行 **2 项回归通过（0.015 秒）**，覆盖先前页面响应晚到及账户切换隔离。generic iOS `Release` 无签名编译通过，`TradeTool` 单测目标及 `TradeTool Chart Calibration` UI 目标的 generic iOS Simulator `build-for-testing` 均通过；UI 用例已同步整卡不进编辑、独立编辑及删除断言。初次测试目标编译因磁盘空间不足失败，清理可重建的缓存后重试通过，未删除源码或验收记录。证据位于忽略目录 `.integration-runtime/StrategyCardSelection/`，host 包不会加入交付源码。

按用户偏好未启动模拟器、未执行 iOS XCTest／UI 或真机验收，卡片点击区域和浅深视觉效果仍待新包确认。本轮按用户要求只保留本地，不提交、推送、部署或上传 TestFlight，无真实交易／资金操作。

## 仓位通知暂停回归（2026-11-03）

新增三个回归先复现旧版在总开关关闭时仍领取投递／调用 sender：覆盖无数据库访问的 dispatcher 拦截、有效凭据下直接 sender 拦截，以及真实事件／外部投递在暂停期间保留 status、attempt_count、next_retry_at 并在恢复后各发送一次。实现为 `TRADE_NOTIFICATION_ENABLED` 对两个 dispatcher／直接 sender 的前置保护，原事件保存和订单逻辑保持原样。

以 47.80.22.243（首尔服务器）实际 `app-push-privacy` 为基线，仅叠加三个通知／配置文件、回归和环境模板，`positions.test_notifications` 在 SQLite／LocMem、禁止外部 socket、网络替身下 **39 项通过（5.408 秒）**。313 个发布文件逐项核对，允许差异仅五个路径；证据在忽略目录 `.integration-runtime/TradeNotificationsOff/`。发布后 API 和 scheduler 分别用 HTTP 替身调用实际入口确认返回／拦截、零 HTTP 请求、队列状态不变；没有发送测试通知或执行交易。线上配置及版本见 [运维](operations.md#仓位事件通知关闭2026-11-03)。

## App 通知限定包验证（2026-11-03）

为用户要求的普通通知实测，以实际运行的信号／杠杆限定包为基线，只增加 App 注册／注销、登出停用、HTTP/2 依赖、普通信号派发任务和私钥挂载。新增任务移除后，scheduler AST 与原版完全一致；本机另验证任务间隔为 10 秒且只调用 `dispatch_notifications`，不启动浮盈任务。

在限定源码快照上复用当前 `mobile.test_push` 及基线的连接／信号独立性测试，SQLite／LocMem、禁止外部 socket，Echo 作为独立外发边界替身：**16 项通过（0.063 秒）**。覆盖鉴权注册、账号隔离注销、登出停用、topic／环境／HTTP2、失效 token、重试和租约上限、普通信号仅 App、旧 Echo 队列取消及信号保存独立性。来源 313 个文件哈希逐项核对，仅六个允许路径变化；证据在忽略目录 `.integration-runtime/SignalPushTest/`。实测又复现 HTTPX 默认日志向 root 输出 APNs 请求路径；新增真实 logging 调用回归，httpx／httpcore 改为 NullHandler 且不传播后，限定包最终 **17 项通过（0.063 秒）**，证据为 `tests-final.log`。这些是隔离回归，真实发布与发送结果分别见 [运维](operations.md#app-普通信号通知限定发布2026-11-03) 和 [通知](signals-and-notifications.md#普通通知真机测试2026-11-03)，不等同于手机已收到。

## 策略编辑、指标设置与触摸归属（2026-11-03）

本轮将默认杠杆接到既有只读最大倍数接口；Super 默认填充调为 16%，用连续四边形贴合趋势线，增加持久化透明度；同次长按始终移动十字线，抬手后的新拖动才平移。策略草稿、名称焦点、紧凑数字、列表整行编辑／左滑删除和独立使用按钮已调整，账户按钮与归集按钮同尺寸并对齐，持仓筛选等宽。普通信号只生成 App APNs 投递，浮盈继续独立走 Echobell。实现口径见 [行情](market-data.md#拖动一致性当前价与尾线修复2026-11-03)、[策略与指标界面](ios-web-parity.md#策略编辑与指标设置2026-11-03) 和 [通知](signals-and-notifications.md#ios-信号-app-通知2026-11-03源码规则)。

新增故障回归先复现同触点长按被 pan 接管和信号误入 Echo。自查又以价格轴 2／4 倍放大复现填充越界的四个断言失败，修复为按主图边界交点切分再裁剪。最终 `TradeTool`／`Debug-Seoul` 在 `3E685E56-9767-43E7-81DD-35972DE7FAD7` 实际运行 **158 项通过（24.662 秒，0 失败、0 跳过）**：ChartEngineCore 149、ChartOrderTicket 6、StrategyDraftEditing 3；覆盖历史／实时填充精确端点、两主题真实 Metal 斜边像素和平移、纵向裁剪、透明度旧偏好兼容、独立策略值及默认杠杆的账户隔离。

实际模拟器 UI 四项分轮通过：持仓进入图表及默认／手选杠杆保存；浅深色四列指标卡、Super 滑杆应用后保留、模式／归集按钮宽高和左边缘一致、持仓三项等宽及自有信号不评分；名称直接聚焦、清空减仓仍选中、两个止损值分别输入和添加层级；列表整行编辑、左滑删除及二次确认。初轮发现容器覆盖内部控件标识，已改为独立字段及包含式分组；左滑按钮显式恢复 `.automatic`，避免继承全页 `.plain` 导致不显示。输入测试在字段末端删除并断言实际清空，滚动到固定保存栏上方再切换焦点；滑杆测试核对实际落点的持久化，不假定系统拖动必然精确落在 65%。已实际打开最终浅深图表、指标设置、模式按钮、持仓筛选、策略编辑和左滑截图检查。

后端使用隔离 SQLite／LocMem 和通知替身，`mobile.test_push positions.test_profit_alerts market_analysis.test_notification_independence` **30 项通过（5.740 秒）**，包括旧 Echo 信号记录取消、APNs 关闭仍保存且不回退 Echo，未真实发送通知。最终 generic iOS `Release` 无签名构建通过；未执行真实开平仓、资金划转或保护单操作。

证据在忽略目录 `.integration-runtime/InteractionStrategyReview/`：`before-backend.log`、`before-crosshair.log`、`before-clip.log`、`final-verified-core.log`、`backend-verified.log`、`ui.log`、`ui-verified.log`、`strategy-ui-final.log`、`release-verified.log` 及各 attachments 目录。XCTest 结果在 `.integration-runtime/ChartBusinessBuild/Logs/Test/`。本轮按用户明确授权提交推送全部安全源码，见 [交付记录](changes.md#2026-11-03策略指标交互与通知分流源码交付)；没有追加后端部署或手动 TestFlight 上传，手机触摸／键盘及真实后台通知仍待配套发布验收。

## 图表账户反馈回归（2026-11-03）

用户后续已授权整批提交推送，包含本节及下方顶部控件任务；交付范围见 [变更记录](changes.md#2026-11-03图表账户反馈与顶部控件整批源码交付)。下文未提交状态是本地验证结束时的记录，本次交付沿用既有证据。

本轮修复图表交互矩形、固定右轴当前价、长按转平移、切周期临时尾线与权威快照合并，并调整主题、文案、杠杆前三档、余额手动刷新及资金卡片。实现见 [行情](market-data.md#拖动一致性当前价与尾线修复2026-11-03)、[界面](ios-web-parity.md#图表与账户反馈2026-11-03) 与 [资金](capital-and-transfers.md#原生划转与转账2026-11-02)。

新增三项真实故障回归在修改前均失败：Metal 平移后的空心柱／连续填充像素差异、临时新桶开盘衔接、离屏价格轴位置。修复后 `TradeTool`／`Debug-Seoul` 在 `3E685E56-9767-43E7-81DD-35972DE7FAD7` 实际运行 **181 项通过（38.638 秒，0 跳过）**，覆盖 ChartEngineCore、MarketFastPath、ServerSwitching、RetainedTradeRisk、ChartOrderTicket。包含两主题 GPU 像素平移、历史与未来视口右轴、同触点长按转 pan、快照修正真实 open／报价极值、私有事件不重读余额且显式刷新带 `fresh=1`。旧场景断言同步为新的轴内价格标记和完整绘图区虚线，未删除或跳过必过回归。

`TradeTool Chart Calibration` 的实际持仓／杠杆保存流程通过（27.702 秒）；最终图表账户两主题与资金三页签／方向流程 **2 项通过（102.402 秒）**，验证多余档位被裁到前三、确认后外部倍数、余额刷新可点、合约余额与保留额分别展示、转账仅一处金额、浅黄／浅蓝模式按钮。初轮资金断言误期望整数 `100`，按统一格式器修正为 `100.00` 后通过。已打开最终浅深截图核对提示绿色、Super 填充、MACD、星标、止盈浅绿框、弹窗同底色和两行资金卡；没有以存在控件代替视觉检查。generic iOS Release 无签名构建通过。

后端本地隔离 SQLite／LocMem 和交易所替身 **36 项通过（0.830 秒）**；实际线上基线组合出的限定包再次运行信号、通知独立入库、杠杆与鉴权相关 **26 项通过（0.752 秒）**，迁移一致性检查无遗漏。两组用例重叠，不能相加为独立测试数。后端限定发布与生产只读验收见 [运维](operations.md#信号入库与杠杆金额限定发布2026-11-03)；未执行真实开平仓、划转、撤保护或外发通知。

证据统一在忽略目录 `.integration-runtime/ChartAccountFeedback/`：`before.log`、`final-core.log`、`final-ui.log`、`release-build.log`、`backend.log`、`limited-backend.log`、`limited-schema.log`、`FinalScreenshots/` 与发布／只读验收记录。XCTest 结果保留在 `.integration-runtime/ChartBusinessBuild/Logs/Test/`。本轮未提交、推送或上传 TestFlight，真机拖动流畅度、显示及下一次自然信号仍待新包验收。

## 持仓顶部控件与周期选择（2026-11-03）

本地新增持仓页左侧原生分段选择器、选中项 16 pt 粗体与右侧浮窗图标；信号与持仓顶栏统一 44 pt，历史日期筛选及图表周期面板使用紧凑圆角选项。浮窗沿用已有共享偏好与 overlay，不新增请求任务。实现口径见 [页面对照](ios-web-parity.md#顶部选择器与时间筛选2026-11-03本地) 和 [浮窗](ios-floating-positions.md)。

当前共享工作区执行 `TradeTool`／`Debug-Seoul` 的 generic iOS Simulator arm64 `clean build-for-testing` 通过，客户端与单元测试目标均成功编译；同步删除图表回归 fixture 中 `MarketCandle` 不支持的 `closed` 参数。证据在忽略目录 `.integration-runtime/PositionHeaderReview/build-clean-verified.log`。本轮没有启动模拟器或执行 XCTest／UI，不把编译当成交互或截图验收；浅深色、窄屏原生分段控件及图标与菜单同步仍待新包实机确认。本次追加界面改动未提交、未推送，没有后端发布或真实交易操作。

## 持仓线颜色、固定宽度与模式按钮（2026-11-03）

持仓开仓标签按未格式化 Decimal 浮盈的正负同步切换文字、边框与虚线颜色；持仓标签固定 120 pt，不再以每次实时金额重新测量。账户模式按钮改为双向切换图标和“带单／合约”短文案。现行样式见 [行情](market-data.md#价格轴与图内订单标签2026-11-02)、[原生界面](ios-web-parity.md#账户与资金面板2026-11-02) 与 [带单模式](lead-trading.md#使用范围)。

先新增真实 SwiftUI `ImageRenderer` 像素回归，在原实现复现 **4 个失败断言**：正负盈亏框仍为品牌色，三种金额导致三种宽度。修改后完整 `ChartPositionContextTests` **9 项通过（0.054 秒）**；新用例直接渲染生产覆盖层，检查正负及大数位下开仓／止损框等宽不跳动，分别检查文字与边框绿／红像素，保留原持仓身份、价格择源及旧响应隔离回归。像素缓冲区通过受限指针生命周期读取。

真实模拟器 UI **2 项通过（75.577 秒）**，覆盖模式确认及双向切换、实际持仓 K 线、只读止损和浅深色展示；已打开普通／带单按钮和浅深色图表截图核对。generic iOS Release 未签名编译通过；证据为忽略目录 `.integration-runtime/PositionLabelReview/{Before,Final,UI}.xcresult`、`release.log` 与 `Attachments/`。本轮没有真实交易、资金或后端发布操作；源码按前文授权提交推送，TestFlight 与手机新包待验。

## 持仓卡片与 K 线持仓显示（2026-11-03）

右上角双蜡烛图标替代卡片左下角 K 线入口，普通持仓三项操作等宽；持仓操作统一显式淡入淡出。K 线页持仓按钮使用既有币安黄底／深色字，止损金额改为正常文字颜色的只读数值。卡片正文核对无独立绑定策略名称；完整样式见 [原生界面](ios-web-parity.md#持仓卡片操作区2026-11-03)。`webModal(item:motion:)` 增加可选动画参数，默认仍由共用容器按高度选择，本次持仓操作明确传入 `.fade`。

真实模拟器定向 UI **3 项通过（93.764 秒）**，覆盖图标位置、三按钮宽高、卡片不显示绑定策略名称、持仓／K 线往返、实际持仓字段与只读止损金额、浅深色截图、策略／保本损／止盈弹窗，以及未持仓的止损设置、市价初筛和限价确认。初次验证的新金额断言未按已有显示精度书写，另有旧测试的上方点击点仍低于替身当前价；修正断言为 `10.000 U`，将点击移至替身价格范围顶部后，保留原多空／确认断言并通过。只调整测试坐标，没有修改选价或交易计算。

`AppearanceTests` **7 项通过（0.627 秒）**，包含显式淡入淡出优先级与共享外观检查；generic iOS Release 未签名编译通过。证据位于忽略目录 `.integration-runtime/PositionCardReview/`：`UIFinal.xcresult`、`Appearance.xcresult`、`release.log`；已实际打开最终浅深色持仓卡片、日志弹窗及 K 线持仓截图核对。本轮为本地替身验证，不执行真实交易或资金操作，不代表 TestFlight 或 iPhone 实机通过；源码按本次授权提交推送，手机新包待验。

## 图表持仓杠杆与通知回归（2026-11-02）

用户随后明确授权提交并推送，本节记录本地验收当时的结果；51 个文件已纳入本批源码交付，范围见 [变更记录](changes.md#2026-11-02图表持仓杠杆选择与通知源码交付)。此次交付沿用既有验证，不重复运行测试或部署后端。

本轮按用户确认停止旧构建排障，调整图内短标签、实际持仓下单栏、蓝灰模式按钮、透明右轴及纵向适配、MACD 增强实心／衰减空心、前三档杠杆选择。杠杆选择进入市价／限价的冻结草稿和服务端持久化请求，提交前验证档位与可开上限，已有持仓不因面板选择而改变。界面及接口见 [原生页面](ios-web-parity.md)、[行情](market-data.md) 与 [交易安全](trading-safety.md)。

完整 `TradeToolTests` 在独立 `EC99818A-F4D6-43BF-A460-3918A9385BBC` 模拟器实际运行 **267 项通过（49.115 秒，0 跳过）**，证据为 `.integration-runtime/ChartBusiness/TestsFinal.xcresult`；包含新增正负 MACD 历史／实时柱、图内标签／浮盈、纵轴随高度适配和冻结杠杆意图回归。不是只编译测试目标。

后端隔离 SQLite／LocMem 与交易所替身的广泛回归 **331 项通过（154.014 秒）**；随后通知、信号及交易选档相关补验 **46 项通过（7.376 秒）**，内部信号读取／既有路由补验 **11 项通过（0.753 秒）**。最终新加旧杠杆缓存升级回归，原代码复现 `TypeError: str object is not a mapping`；缓存键升级后完整杠杆文件 **11 项通过（0.012 秒）**。证据依次为 `chart-business-backend-final.log`、`chart-business-backend-followup.log`、`chart-business-signals-read-final.log` 和 `chart-business-leverage-cache-{before,after}.log`，均在忽略目录 `.integration-runtime/`。部分用例重叠，不能相加为独立测试数；SQLite 结果不代表 MySQL 并发已验收。

共用大面板沿用项目贴底 `WebSheet`，高度统一为可用容器 80%。验证中修复键盘高度重复计入底部留白、归集页签父容器覆盖子按钮标识及短动画期间读取 footer 的竞态。最终 `TradeTool Chart Calibration` 的四项真实模拟器 UI 流程 **全部通过（125.650 秒）**，覆盖行情搜索自动键盘／自选和开仓入口不聚焦、选币回调、实际持仓字段、杠杆点选保存、归集三页签／方向切换、浅深色与止损关闭。已打开最终截图核对键盘下列表、纵排卡片、归集固定底栏及持仓数据。结果为 `ChartBusiness/UIFinal.xcresult`，截图位于同目录 `UIFinalAttachments/`；前期失败包保留用于排障。最终 generic iOS Release 未签名构建通过，日志为 `chart-business-release-verified.log`。

信号未入库已复现为缺旧通知出口时扫描整轮退出，修复后入库及独立通知事件不再依赖旧出口；APNs、Echobell 和原 USDT 浮盈阈值移植使用替身验证，详见 [通知](signals-and-notifications.md)。用户随后提供 Echo 地址，且找到与当前工程团队匹配的原 iOS APNs 密钥，已完成本地和 47.80.22.243（首尔服务器）的受限配置准备；没有重启服务或部署通知源码，当前进程尚未加载。迁移一致性检查无缺项。本轮未执行真实交易、资金操作或外发通知，未提交、推送或上传 TestFlight；iPhone 16 Pro Max 的键盘、弹窗与后台通知仍待新包及配套后端上线验收。

## 构建 25 反馈后的测试越界修复（2026-11-02）

用户报告刚推送的客户端版本再次失败，并提供构建号 25。以 `cafc053` 为源码基线，使用 Cloud 的 `TradeTool`／Debug 测试方案在独立 `TradeTool Cloud Test Repair`（iPhone 18 Pro／本机 iOS 27.2）实际运行完整单测；**263 项中 261 项通过、2 项因测试进程数组越界崩溃失败**。不是再次把 `build-for-testing` 当成测试通过。

失败为 `testChartSceneBuilderBuffersNearLiveTailWithOffscreenMarker` 与 `testChartSceneBuilderShowsFullPriceReferenceInHistoricalViewport`。价格参考线限制到绘图区后，返回最新标记贴右边界时只有一条可见虚线；旧测试仍假定两段线、无条件读取 `priceLines[1]`，并把线端点断言为整张画布边界，导致 `Index out of range`。本次仅修改测试：改为检查虚线与标记在同一水平线上、全部位于绘图区、合起来无缺口无重叠地覆盖整个绘图区，并保留最多两段虚线约束；不恢复覆盖价格轴的旧画法，也不跳过测试或降低 Cloud 必过门槛。

同一方案、设备与配置重新实际运行完整 `TradeToolTests`，**263 项全部通过（49.171 秒，0 跳过）**，包含 Metal 离屏、十字光标、指标、持仓缓存、账户隔离及回环网络测试。初次失败证据为 `.integration-runtime/CloudBuild25/Before.xcresult`，修复后为 `After.xcresult` 及对应日志／JSON 摘要。仅测试文件改变，本轮未重复 Release 归档、UI 流程、实机或交易测试，也未部署后端。

GitHub 对 `cafc053` 的公开 Xcode Cloud check 已显示 Archive 成功、0 errors；本次读取时 Test 仍为 in progress，尚无失败 annotations。前一提交 `d533b19` 的 Test 与 Archive 均显示成功。公开 check 没有可确认的构建号字段，因此不能把本地两项崩溃直接写成已取得构建 25 的云端日志；本轮已修复同一源码测试链中的确定失败点，Cloud 编号映射、修复后的云端运行与 TestFlight 分发仍需核验。用户随后授权提交并推送本轮测试修复和文档至 `codex/integrated-ios`；本次源码交付沿用上述 263 项实际运行证据，不另行部署或手动上传 TestFlight。

## 十字光标标签与杠杆面板回归（2026-11-02）

时间标签缩高并按字形居中，右轴标签移除加号／分隔线、统一圆角和文字右对齐位置；自动杠杆改为满宽卡片纵向排列及固定“确定”按钮。两个真实场景回归在原源码下先复现 91 个失败断言，修改后在 host Swift Package **2 项通过（0.084 秒）**，覆盖 320／390／440 pt、2 倍／3 倍屏、主图及副图的标签高度、居中、圆角、无加号控件、完整数字和轴内边界。验证器直接编译生产图表数据／场景／CoreText 字形代码，不是 GPU 像素或手机验收。

杠杆接口新增实际 URL 鉴权／拒绝 POST 回归；当前工作区与限定发布包分别用 SQLite／LocMem 和交易所替身运行档位、适配器首档兼容、带单测试，均 **31 项通过**（6.798 秒／6.739 秒）。generic iOS Release 未签名构建通过；单测／UI 目标 `build-for-testing` 通过，仅编译，不启动模拟器。既有 UI 用例已增加卡片满宽／纵排及底部确定按钮的断言，尚未实际运行；iPhone 标签观感与弹窗布局仍待新包验收。证据在忽略目录 `.integration-runtime/CrosshairLeverage/`，服务端发布与实读结果见 [运维](operations.md)。客户端本轮未提交、推送或上传 TestFlight。

## 开仓面板与持仓切页回归（2026-11-02）

本轮调整开仓信息区底色／高度／分隔线、订单线与合并价格标签、模式切换配色、行情搜索焦点和划转方向菜单；页面规范见 [原生界面](ios-web-parity.md#k-线下单区域2026-11-02)，图表边界见 [行情](market-data.md#价格轴与图内订单标签2026-11-02)。持仓页首次访问后常驻根页面，列表按页签／筛选保留内存快照和分页，事件、主动刷新、前台恢复及账户隔离见 [持仓切页](ios-web-parity.md#持仓切页与内存快照2026-11-02)。

新增 `PositionPageReuseTests` 六项，覆盖反复进入的请求次数、跨页签恢复和分页、交易事件与强制刷新、失败保留／重试、重置／账户代际及恢复快照后拒绝其他页签晚到结果；旧模型实际复现五个用例、九个断言失败。图表新增绘图区裁剪回归（320／390／440 pt、2 倍／3 倍屏），补充离屏当前价线条边界并同步原生产场景断言；把旧场景源码放入同一隔离检查器，可复现三项用例共 23 个断言失败。

host Swift Package 直接编译生产 `USDTPageModel`／`USDTStore`、JSONValue、完整图表数据／指标／场景／CoreText 字形代码，复用上述六项与三项图表测试方法，最终 **9 项全部通过（0.125 秒）**。网络请求外壳使用替身，不涉及真实账户。证据在忽略目录 `.integration-runtime/TradingPanel/`。该结果验证模型和场景数据，不是 GPU 像素、iOS 交互或手机截图验收；本轮按用户偏好不启动模拟器、不执行 iOS XCTest／UI。

generic iOS Release 未签名构建及 `TradeTool Chart Calibration` 的 generic iOS Simulator `build-for-testing` 均通过；后者仅编译单测和 UI 目标，不运行模拟器。共享选币 UI 用例增加行情入口自动键盘、自选／开仓入口不聚焦的断言。浅深色观感、小屏布局、iPhone 触摸与焦点行为仍待新包实机验收。本轮保留本地修改，未提交、推送、后端部署或上传 TestFlight，未执行真实交易。

## 云端构建图表断言修复（2026-11-02）

用户反馈连续三次构建失败，提供的 Cloud 截图可见构建 22：Archive 成功、Test 失败。原始三项定向测试在当前 `3fb1859` 基线实际运行：图例完整性、离屏价格标记边界两项失败，底栏四项顺序已通过；截图中的五项底栏对应旧实现，云端具体构建与提交映射尚未从后台核实。首次结果保存在 `.integration-runtime/CloudBuild22/Before.xcresult`，不能以此前 `build-for-testing` 成功替代实际测试结果。

先增加两项真实场景回归，修复前共复现 34 个断言失败：`testIndicatorLegendsPreserveEveryValueAcrossWidthsAndDisplayScales` 覆盖 320／390／600 pt、2 倍／3 倍屏、实时和十字线图例的全部指标、字形数量与边界；`testOffscreenPriceMarkerStaysInsidePlotAcrossDisplayScales` 覆盖两种倍率和两个历史视口。修复内容见 [行情与图表](market-data.md#图例完整性与离屏价格边界2026-11-02)，保留原失败断言，没有跳过用例或关闭 Cloud 必过测试。

独立 `TradeTool Cloud Test Repair`（iPhone 18 Pro／iOS 27.2）使用 `TradeTool`、Debug-Seoul、关闭并行和覆盖率实际运行完整 `TradeToolTests`：**255 项全部通过（43.307 秒）**，含核心图表 138 项、Metal 离屏／十字线遮盖／一万次移动、行情快速路径、真实回环 WSS、持仓与账户隔离测试。证据为 `.integration-runtime/CloudBuild22/AllUnitTests.xcresult` 及对应日志；测试使用替身／回环，不执行真实交易。该结果是本地模拟器 XCTest，不代表新 Cloud 构建、TestFlight 分发或实机通过；Release 编译与源码交付状态见 [变更记录](changes.md#2026-11-02云端测试失败修复)。

## 图表下单与周期回归（2026-11-02）

图表复用标准 USDT 开仓流程，行为见 [页面](ios-web-parity.md#k-线下单区域2026-11-02)，确认与估算边界见 [交易安全](trading-safety.md#图表与标准开仓共用流程2026-11-02)。新增 `ChartOrderTicketTests` 五项覆盖 Decimal 金额／费用、无效和相等止损、方向变化、确认快照／原命令字段、限价线交叉、不同屏宽／比例下的正方形价格绘图区及快捷周期偏好。

`ChartOrderTicketTests`、`ChartEngineCoreTests`、`MarketFastPathTests` 共 **162 项通过（41.147 秒）**。后端 `manage.py test market_stream --noinput` 共 **73 项通过（最终隔离源码 8.681 秒，5 项独立 Redis 条件跳过）**；新增 3m 聚合和不调度不受支持统计的回归先失败再修复。首轮全量暴露旧任务数断言仍为六个，更新为七个后通过。隔离 SQLite／LocMem 与交易所替身不能代表 MySQL 并发或出口长稳。

专用 `Chart Order Review` 模拟器验证布局、周期编辑、主图十字线、限价线拖动与共用止损／开仓确认，测试只取消确认。首轮发现校准 fixture 缺少 AppContainer 环境导致崩溃，以及父容器无障碍标识覆盖子按钮；已补齐 fixture 并将容器设为独立分组。第二轮修正布局断言的浮点误差，并为确认流程单独指定资金已就绪 fixture；一轮补测在启动前因专用模拟器关闭导致 runner 超时，保留失败证据。最终从仅含本任务的源码快照验证：三项 UI 全部通过（121.981 秒），generic iOS Release 未签名构建通过；截图复核后将确认框的费用合计按已有 Decimal 金额工具保留两位，随后仅补构建。Release 及最终 UI 证据保存在忽略目录 `.integration-runtime/ChartTicket/`；不作为 TestFlight 或手机验收。

2026-11-02 后续底栏样式调整仅作编译验证：两行信息、含手续费开关、方向按钮同 K 线色、铺满底部安全区、选币系统档位及周期短下划线已接入。原 USDT 计算和提交函数未修改；从当前 Git 基线提取本任务三份源文件的隔离快照，generic iOS Release 未签名构建通过，证据位于 `.integration-runtime/ChartTicketPolish/release-build.log`。按用户“简单调整不启动模拟器测试”的偏好，本轮未启动模拟器或重跑单测／UI；iOS 26 大尺寸交易对面板、不同屏宽排布及实机手势仍需新包验收。

## 图表持仓上下文与杠杆回归（2026-11-02）

行为与接口见 [页面](ios-web-parity.md#k-线下单区域2026-11-02)、[行情](market-data.md#图表持仓线与杠杆档位2026-11-02本地) 及 [交易安全](trading-safety.md#图表与标准开仓共用流程2026-11-02)。新增 `ChartPositionContextTests` 六项，覆盖币种／零数量／关闭过滤、市价止损择源、已挂市价与限价止盈、非法价格、多空标识、页面重置及账户切换拒绝晚到响应。使用 host Swift Package 编译实际 JSONValue、USDTStore、持仓模型和价格线数据模型，只有网络／事件依赖使用替身；复用六个测试方法全部通过（0.012 秒）。

`trading.test_leverage_brackets`、原适配器首档兼容测试与 `trading.test_lead_mode` 共 **30 项通过（6.976 秒）**。SQLite／LocMem 与交易所替身覆盖全部档位精度、只读调用、缓存命中、用户／模式／绑定隔离、读取中重新绑定、无绑定、失败／空数据、非法参数和 POST 拒绝，不执行真实交易所写入。

generic iOS Release 未签名构建、`TradeTool` 单测目标及 `TradeTool Chart Calibration` UI 目标的 generic iOS Simulator `build-for-testing` 均通过。新增 UI 用例覆盖持仓按钮／三条价格线、标准图表导航、杠杆卡片和空设置页；本轮仅编译，没有启动模拟器或执行 iOS XCTest／UI，也没有截图、实机或 TestFlight 验收。证据在忽略目录 `.integration-runtime/ChartPositions/`。本轮未提交、推送或部署；新杠杆接口需配套发布后才可在线使用。

## 持仓逆势建议与底栏回归（2026-11-02）

活动持仓建议与四项底栏规则见 [页面说明](ios-web-parity.md#持仓估值与四项底栏2026-11-0211-04-更新)。新增 `PositionTrendAdviceTests` 八项，覆盖多空方向的双条件、均线相等／交错、三个高周期真实指标计算、数据不足／过期／近期缺口、未收盘线反转、账户切换后旧响应拒绝、取消清理及失败后移除旧建议。既有底栏断言同步四项；登录 UI 检查的未绑定下单禁用断言改至 K 线下单区，独立开仓表单 fixture 继续用于共用组件检查。

本轮通过 host Swift 检查器执行上述八项逻辑：复用测试方法、生产 EMA／Supertrend 计算器及完整建议模型；仅 API 协议／请求外壳为本地替身，Supertrend 绘图插件未纳入 host 编译。八项全部通过。最终 generic iOS Release 未签名构建，以及 `TradeTool Chart Calibration` 的 generic iOS Simulator `build-for-testing` 均通过，后者只编译单测与 UI 工程，没有启动模拟器或执行 XCTest／UI 用例。证据位于忽略目录 `.integration-runtime/PositionAdvice/`。未执行真实交易、后端部署、TestFlight 上传或实机验收；本轮未执行提交与推送。

## 持仓市价与浮盈实时回归（2026-11-02）

`PositionLiveValuationTests` 新增十项：逐条 ticker 同步市价／盈亏且忽略接口旧 `pnl`、减仓剩余量和加仓后均价、空仓方向、杠杆不重复相乘、小币价 Decimal 精度、零／未知数量、旧协议数量回退、乱序／非法／非持仓币种过滤、账户代际／旧任务清理、断线／重连清理及延迟／未来包过滤。`AppearanceTests` 原真实回环 WebSocket 订阅用例同步加入持仓币种优先级，覆盖自选／搜索／恢复订阅后保留持仓与所选开仓币种；本轮只编译该用例，没有执行。

本轮使用 host Swift 检查器复用上述十项测试方法，编译真实 `PositionLiveValuation`／`PositionLiveQuotes`、从生产文件提取的 JSONValue／事件模型及 JSON 扩展，十项全部通过。generic iOS Release 未签名构建、generic iOS Simulator `build-for-testing` 均通过；没有启动模拟器或执行 iOS XCTest／UI。证据保存在忽略目录 `.integration-runtime/PositionRealtime/`。官方限流与展示范围核对结果归并至 [行情说明](market-data.md#持仓市价与浮盈推送限流边界2026-11-02)；手机网络下的刷新、断线恢复及新包实机仍待验收。本轮未执行提交、推送、后端部署或 TestFlight 上传，也未发起真实交易。

## K 线协调与出口保护回归

构建 13／14 速度排查新增 `HistoryFastPathTests.test_cold_first_page_does_not_materialize_unused_history`，在实际 `load_history` 冷读路径填入 3001 根并检查只物化所需 1500 根，同时核对返回窗口和非 stale 状态；修复前断言为 `3000 != 1500`。2026-11-01 使用下文临时 Redis 配置执行 `manage.py test market_stream --noinput`，58 项全部通过。这一步仅本地后端窗口减量，未部署；随后新增持久诊断，见下节。隔离源码副本上的 4 轮首帧 UI 对照和 36 个进入样本见 [行情排查](market-data.md#构建-1314-速度回退排查2026-11-01)，不能用它替代手机 TestFlight 13／14 的验收。

2026-11-01 本地实现及待发布范围见 [行情](market-data.md#读取协调与出口保护2026-11-01本地)。回归先复现同历史重建、刷新丢旧分页和首屏／恢复重复读取，再验证对象与指标复用、旧页及修订保留、取消／旧 epoch、并发快照／分页／配置一致性，以及 historyPending 等待通知。

专用模拟器 `A9B09AF9-195A-4F50-B706-7F07A0EB4CD4`、Debug-Seoul、关闭覆盖率及并行测试：`ChartEngineCoreTests` 131 项加 `MarketFastPathTests` 20 项全部通过（30.903 秒，`.integration-runtime/KlineCoordination/IOSVerified.xcresult`）。本轮未重新采样首帧、执行业务 UI 或安装手机。

后端 `market_stream.tests market_stream.test_fast_path market_stream.test_coordination common.tests mobile.tests` 共 196 项通过（8.807 秒，`KlineCoordination/backend-verified.log`），显式指定独立临时 Redis，无相关跳过。覆盖窗口合并与等待到期、缓存失联、公共 REST 共享预算失败时不出站、已知冷却任务不领取、独立 Redis 客户端共享滚动建连预算／封禁、无共享进程锁时的 owner lease、短连接退避、主动轮换与取消，以及慢发送／队列满／订阅超时／Redis／无效事件／过期／正常断开的诊断与资源清理。首轮故障测试暴露超时取消竞态，真实 Redis 测试暴露冷却 Lua 语法问题，修复后重跑通过。

调用命令与下方既有行情回归相同，只需加入 `market_stream.test_coordination`；所有交易所访问使用替身，无真实交易或生产限频试验。generic iOS Release 构建结果与最终静态检查见 [变更](changes.md)。Redis 共享接口测试不代替 MySQL 事务、真实 NAT 全流量及长稳验收。

连续纵轴适配已在本地接入：横拖／捏合／惯性按显示帧合并，单个交互场景在途，新场景保持手指基准和惯性时钟；主图／MACD 复用同一场景映射。`ChartEngineCoreTests` 新增 5 项真实 UIKit 宿主回归，包含回到起始比例时覆盖中间请求；模拟器使用 `ChartCalibrationUITests.testContinuousScalePinchPanAndCrosshairFixture` 和 `--chart-calibration-fixture`，无需账号或真实交易。离线优化基准保留 20 次预热、500 次采样及源码哈希，范围和结果见 [行情主文档](market-data.md#连续纵轴适配2026-11-01本地实现)。完整核心、UI 与 Release 的实际结果见 [变更](changes.md)；Mac／模拟器不能代替 iPhone 60／120 Hz、功耗及实时行情并发 A/B。

## 历史仓位加载回归（2026-11-01，隔离验证）

`positions.test_review_fixes` 的快照回归覆盖不访问交易所、不写结算、无需补查的已结算页、重试退避、外部手动仓估算，以及日期／分页／用户／模式／Key 隔离。先运行新增两项检查复现失败，再修复；原 `positions.tests` 保留部分平仓、真实零费用、结算修复和每次最多两笔的回归。

```bash
PYTHON_DOTENV_DISABLED=1 DB_ENGINE=sqlite USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false \
  server/.venv/bin/python server/manage.py test positions.test_review_fixes positions.tests --noinput
```

最终组合 **106 项通过（45.430 秒）**，包含五项新增快照边界检查。SQLite／LocMem 和全部交易所替身仅用于隔离验证。

客户端定向入口为 `TradeToolTests/PositionHistoryLoadingTests` 和 `NativeIntegrationTests`：10 项通过（1.832 秒），覆盖本地先显示、旧服务端兼容、解绑清空、切页、取消和补查失败保留记录。UI 使用 `WebParityUITests/testAllUnboundPositionTabsOnlyShowBindingPrompt`、`testBoundHistoryShowsRecordsWhileExchangeSupplementIsSlow`、`testAllPositionTabsRefreshFromEmptyLists`，最终三项通过（62.433 秒），已检查截图；generic iOS Release 未签名编译通过。证据保存在忽略目录 `.integration-runtime/PositionHistory/`；后端已配套部署，手机新版安装、实际绑定账户与真实网络耗时仍待验，初轮失败及修复见 [变更记录](changes.md)。

## 自选与共用交易对回归（2026-11-01）

`market_stream.test_symbol_catalog` 先复现旧搜索响应缺少五个客户端必填分页字段，再验证修复；覆盖采集器筛选／持久化／下架、空快照保留及缓存丢失后读数据库，列表请求不访问 Binance。与 `market_stream`、`positions.test_review_fixes`、`positions.tests` 组合 **177 项／57.324 秒通过，5 项独立 Redis 条件跳过**；SQLite／LocMem／交易所替身不等于生产 MySQL 验收。

`WatchlistInteractionTests` 覆盖自选增删、隐藏项不参与排序、旧固顶偏好兼容、用户持久化、共享目录缓存和刷新失败保留；与历史／原生接口检查 12 项通过（1.893 秒）。追加 `RetainedTradeRiskTests` 与真实 loopback WSS 检查两项通过（0.528 秒），验证账户核对不清空旧值、相同风险额不发布，选中币种在超过 200 个候选、自选删除／搜索退订及切币种时持续收到所需报价。

UI 用 DEBUG 无网络业务替身：原生排序手柄实际长按拖动并核对顺序、移到顶部；三个交易对入口、自选添加／取消删除／确认删除、过滤和开仓选币；开仓／我的共用止损滑杆与固定按钮、默认头像和紧凑绑定按钮；协议／隐私 X 关闭返回注册表单。首轮纠正搜索可访问名称与父容器覆盖关闭标识，系统删除确认改为显式“取消／删除”警告框。图表退订／恢复的补查复现了并发发送订阅乱序，已按连接串行发送；扩展 `AppearanceTests`／`MarketFastPathTests`／自选与风险回归共 31 项通过（19.332 秒），覆盖旧连接失效及真实 loopback 的最终订阅。最终四个 UI 流程分别通过；共享流程 30.172 秒，原生拖动最终 12.013 秒，其余见 `.integration-runtime/PairPicker/` 的结果包。已查看截图。generic iOS Release 未签名构建最终通过，迁移漂移检查通过；生产目录及只读 HTTP／WSS 验收见 [变更](changes.md)；本地结果不表示 TestFlight／手机完成。

### 交易对名称与自选操作分离（2026-11-02）

追加 `WebParityUITests.testPairNamesOpenChartsWithoutChangingWatchlist`，覆盖行情搜索／编辑添加入口点名称打开图表、图表顶部下拉复用完整列表、未自选币种查看后仍未自选、按钮添加／取消删除／确认删除及切币后状态保留。DEBUG 行情替身补齐实际图表导航和本地合成 K 线；图表校准替身提供共用目录及环境对象。本轮属于简单交互调整，遵守用户偏好只编译，不启动模拟器运行回归；实际编译和交付范围见 [变更记录](changes.md)。

## 后端主链瘦身回归（2026-11-02）

实现、扫描范围和未实施项见 [架构](architecture.md#后端扫描与主链瘦身2026-11-02本地) 与 [行情实施进度](market-data.md#websocket-优先与多用户容量评估2026-11-02部分已实现)。新增 `mobile.test_stream_lifecycle`／`mobile.test_event_delivery` 共 13 项，覆盖建连准入等待、短断退避、握手冷却与日志脱敏、轮换、保活、租约丢失取消、纯余额通知、风险事件继续对账、陈旧事实、批量投递、失败待重试及每轮 100 条上限。先复现失败后，连同原生命令与共享守卫的 45 项定向回归通过。

`mobile market_stream trading.test_scheduler_connections` 的独立 Redis 组合最终 **119 项通过（9.921 秒）**，包括新增私有批次只用一次 pipeline、序号顺序、账户／模式筛选与真实 ASGI 投递；初轮发现协议 fixture 仍调用已合并的旧发布入口及新 fixture 缺筛选字段，修正后通过。随后新增 scheduler 注册回归先复现重复任务，`trading.test_scheduler_connections trading.test_public_market_klines trading.test_snapshot_prewarm` **25 项通过（0.041 秒）**，覆盖原生／旧预热切换、CDN 显式开关和普通／带单保护任务保留。

最终固定源码快照的全量回归 **Ran 1005 tests／310.659 秒，OK，6 项专用集成条件跳过**；发现计数为 1022，部分专用集成类在 setUpClass 时整体跳过，执行数按 runner 的 Ran 口径记录。证据与冻结源码清单位于忽略目录 `.integration-runtime/BackendSlim/`。`server/.env` 未复制，测试使用 SQLite／LocMem、临时独立 Redis 和交易所替身，额外阻止外部 DNS／socket，仅允许回环连接。初次全量为 1004 项、6 项条件跳过；增加预热调度修改后以上述最终结果为准。快照保留当时工作区已有的其他任务改动，不能把全部差异归为本次瘦身。

复现主要回归的命令：

```bash
PYTHON_DOTENV_DISABLED=1 DB_ENGINE=sqlite USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false \
  MARKET_TEST_REDIS_BINARY=/absolute/path/to/isolated/redis-server \
  server/.venv/bin/python server/manage.py test mobile market_stream trading.test_scheduler_connections --noinput
```

系统检查和 `makemigrations --check --dry-run` 通过，无 migration 漂移。以上不替代 MySQL 行锁、跨进程账户 lease、网络故障长稳或用户容量压测；本轮没有实盘操作、提交、推送、部署及客户端构建。

## Python

使用 Python 3.11，按锁定依赖创建本地环境：

```bash
python3.11 -m venv server/.venv
server/.venv/bin/python -m pip install -r server/requirements.txt
cp server/.env.example server/.env
```

开发配置使用 SQLite、独立 Redis 和无交易绑定账号。HTTP / WSS 由 ASGI 运行：

```bash
cd server
.venv/bin/python manage.py migrate
.venv/bin/python -m uvicorn riskon.asgi:application --host 127.0.0.1 --port 8787
```

行情、命令和调度分别运行 `manage.py market_stream`、`mobile_worker`、`run_scheduler`；测试期间不启动实际账户维护进程。只有需要完整本地链路时，才配置独立 Redis 并分别启动。

不读取本地真实 `.env` 的基础验证：

```bash
cd server
export PYTHON_DOTENV_DISABLED=1 DB_ENGINE=sqlite USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false
.venv/bin/python manage.py check
.venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test
```

SQLite / LocMem 不能替代 MySQL 事务、唯一约束及 Redis 跨进程验收。相关测试位于 `server/integration_tests/`，使用测试专用数据库和 Redis；不得指向生产环境。普通回归使用交易所替身，不实际开平仓、划转或撤保护单。

## iOS

打开 `frontend/ios-app/TradeTool.xcodeproj`。保留的 Scheme 为 `TradeTool`、`TradeTool Seoul`、`TradeTool Release`、`TradeTool Chart Calibration`；Debug / Debug-Seoul / Release 默认均指向整合服务器。本地开发入口可在 App 服务器设置中选择，手机的 `127.0.0.1` 指手机自身。

```bash
xcodebuild -project frontend/ios-app/TradeTool.xcodeproj -scheme TradeTool   -configuration Debug-Seoul -destination 'platform=iOS Simulator,name=iPhone 18 Pro'   -derivedDataPath .integration-runtime/DerivedData   CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=- test
```

本机 Xcode 27.2 的模拟器窗口从 `Xcode → Open Developer Tool → Device Hub` 打开；本轮专用设备名为 `TradeTools Integrated`（iPhone 18 Pro / iOS 27.2）。完成验证后保留该设备的已登录行情页面，方便继续查看。

模拟器 Keychain 测试保留临时签名与 simulated entitlements。发布构建及 TestFlight 使用有效 Apple 团队签名，见 [手机发布指南](testflight.md)。

Xcode Cloud 的 Test action 选 `TradeTool`（包含单测），Archive action 选 `TradeTool Release`（Release）；后者的 TestAction 无测试列表。工程旁的 `ci_scripts/ci_pre_xcodebuild.sh` 自动检查 Metal Toolchain 并按需下载，可用以下替身测试检查安装、已安装、并发导入及持续失败分支，不访问 Apple 或交易所：

```bash
sh frontend/ios-app/ci_scripts/tests/ci_pre_xcodebuild_test.sh "$PWD/frontend/ios-app/ci_scripts/ci_pre_xcodebuild.sh"
```

Cloud 分发使用平台自动递增的构建号，首次在后台核对 Next Build Number；不在脚本里修改版本或提交回 Git。隐私清单已加入主 App 资源。云端签名、上传、Apple 处理和手机安装仍要分别验收，具体工作流设置见 [TestFlight 指南](testflight.md#xcode-cloud自动构建与-testflight-分发)。

图表压力测试在 Cloud 继续检查呈现覆盖、帧并发、缓冲区拒绝与命令错误，并保留 4Hz / 20Hz 的 P95 报告；共享云端模拟器不使用本地 150ms 呈现耗时阈值作为分发条件。仅在 Apple 提供的 `CI_XCODE_CLOUD=TRUE` 测试环境记录该耗时，本地模拟器仍执行原阈值；实机性能仍由前台 Debug harness 单独验证。Apple 会把 Cloud 环境变量传入测试进程，见[环境变量文档](https://developer.apple.com/documentation/xcode/environment-variable-reference)。

`IntegratedNativeUITests.testConfiguredLoginMarketAndBusinessPages` 为 opt-in 的登录 / 页面检查。测试进程读取 `INTEGRATION_QA_ACCOUNT`、`INTEGRATION_QA_PASSWORD`、`INTEGRATION_QA_API_BASE`，默认账号 / API 为本地隔离环境；兼容旧 `INTEGRATION_LOCAL_QA_PASSWORD`，缺少密码时跳过。通过 xcodebuild 传入时使用 `TEST_RUNNER_` 前缀，凭证从受限文件读取并避免日志泄露。远程验证使用专用无绑定 QA 账号，目标明确为 47.80.22.243（首尔服务器）；不能误用有资金权限的账号。

测试覆盖真实 BTC 列表、图表加载、持仓、无绑定开仓禁用、信号、我的和 API 表单；若启动时已有会话，先通过页面退出，再执行新登录，避免只测到会话恢复。进入图表前等待系统保存密码按钮消失及行情行可点击，避免在系统弹窗退场时误点。其他 UI 校准脚本和 Debug harness 用于行情 / Metal，不把离屏测试当作真机帧率或长稳结果。实际结果见 [变更](changes.md)。

`IntegratedNativeUITests.testConfiguredKlineFirstFramePerformance` 是另一个显式 opt-in 的只读采样入口。除上述三个 QA 变量外，测试进程必须收到 `INTEGRATION_KLINE_PERFORMANCE=1`；xcodebuild 同样使用 `TEST_RUNNER_` 前缀。默认连续 20 次热进入及 5 次 App 重启后进入 BTCUSDT 1h，不通过清理服务端缓存制造冷读。可用 `INTEGRATION_KLINE_WARM_COUNT`／`INTEGRATION_KLINE_COLD_COUNT` 缩小排障批次；这些名称中的 cold 只代表 App 重启，缓存命中须另测。测试处理登录后延迟出现的保存密码弹窗，返回使用 `market-chart-back`，避免选中隐藏导航栏的同名按钮。

使用专用模拟器，关闭覆盖率以减少测量干扰，例如：

```bash
xcodebuild -project frontend/ios-app/TradeTool.xcodeproj \
  -scheme 'TradeTool Chart Calibration' -configuration Debug-Seoul \
  -destination 'platform=iOS Simulator,id=<专用模拟器 UDID>' \
  -derivedDataPath .integration-runtime/KlineFirstFrame/DerivedData \
  -parallel-testing-enabled NO -enableCodeCoverage NO \
  -only-testing:TradeToolChartCalibrationUITests/IntegratedNativeUITests/testConfiguredKlineFirstFramePerformance \
  CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=- test
```

AX 的存在／label 等待用于操作与确认，不作为点击到首帧的时间；阶段测量使用单调时钟，并区分模拟器 GPU completion 与真机 drawable presentedTime。必要临时探针测完删除，日志、凭证、xcresult 和构建目录保持忽略。当前维护结论见 [首屏补验](market-data.md#按首屏交接计划补验2026-11-01)。

业务页面的原 Web 对照、DEBUG 隔离数据和 `WebParityUITests` 命令见 [Web 原生复刻](ios-web-parity.md)。该模式无需账号，不连接真实交易；只有本地资金预检和 EMA 预览返回静态响应。Release 不包含该入口。

认证页现采用 USDC 原生布局和底部 sheet；显示名、图标、已有接口及注册开关替身见 [品牌与认证](ios-authentication.md)。认证 UI 测试只提交本地验证失败的表单，后端协议用 SQLite / LocMem 的 `users.tests.AuthApiTests` 和 `mobile.tests.MobileAuthTests` 验证，重置邮件使用 locmem。

`TradeToolTests/NetworkLatencyAndModalTests` 覆盖 WSS RTT 匹配、中位数、超时重置、颜色阈值、保留读数重测和健康连接、大小弹窗动画及编译后启动 storyboard 的 96 pt 尺寸和资源透明圆角。延迟刷新及原生止损回归入口为 `WebParityUITests.testLatencyRefreshRetainsValueAndNativeStopLossFooterStaysFixed` 与 `testSwipeCanCancelAndStopLossModalClosesWithoutMovingPage`；相关既有入口还有 `testMarketLatencySignalAndInternalOnlyHeader`、`testCollectionButtonAndSmallConfirmationCanReopen` 及认证面板流程。

修改发布图标后，在 macOS 重新生成启动专用连续圆角资源，再构建并检查冷启动（保留工程发布版本号，缓存排查见品牌文档）：

```bash
swift frontend/ios-app/scripts/render_launch_mark.swift \
  frontend/ios-app/TradeTool/Resources/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png \
  frontend/ios-app/TradeTool/Resources/Assets.xcassets/LaunchBrandMark.imageset
```

持仓浮窗的数据生命周期、单测、两项 App 内与一项跨 App UI 测试见 [持仓浮窗](ios-floating-positions.md)。视觉模式使用独立 UserDefaults suite，每次启动重置开关和位置；普通运行的浮窗偏好保持不变。App 内测试显式传 `--fixture-inline-floating`；跨 App 测试使用系统 AVKit，仅在明确不支持时跳过，不能把跳过当作画中画通过。

## 行情补全与交互回归

2026-11-01 本地补全任务测试位于 `market_stream.tests`，使用隔离 SQLite / LocMem 与公共交易所替身。覆盖快照读取不调用交易所、任务合并、过期租约恢复、失败退避、轮询不重置退避、各周期缺口、上市／保留边界、历史分页及提交后缓存版本更新。`common.tests` 补充 continuousKlines 的请求权重回归。

```bash
PYTHON_DOTENV_DISABLED=1 DB_ENGINE=sqlite USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false \
  server/.venv/bin/python server/manage.py test market_stream.tests mobile.tests common.tests
```

`ChartEngineCoreTests` 增加兼容旧响应、晚到快照不回退 Socket 数据、K 线横拖让出 50 pt 返回范围及业务／行情暗色色板一致性测试。两项 `WebParityUITests` 为 `testWideSwipeReturnsFromBusinessPagesAndNestedStrategy`、`testSwipeCanCancelAndStopLossModalClosesWithoutMovingPage`，使用无网络 fixture，覆盖业务多层导航、40 pt 起手、取消手势、表格边界、暗色止损和按钮／拖动关闭。本轮使用独立 `Binance Navigation Review` 模拟器，避免其他本地 UI 校验干扰。

### USDC 行情关键路径回归

`market_stream.test_fast_path` 覆盖 live 无数据库依赖、慢收线不阻塞 live、并发更新保持收盘状态、缓冲上限、主题路由、历史／统计任务隔离、共享窗口、上市边界与分钟部分桶。协议测试可指定本机 Redis 可执行文件；测试自行选择临时回环端口并启动无持久化实例，结束后关闭，不连接已有或远程 Redis：

```bash
PYTHON_DOTENV_DISABLED=1 DB_ENGINE=sqlite USE_REDIS_CACHE=False RUN_SCHEDULER_IN_WEB=false \
  MARKET_TEST_REDIS_BINARY=/absolute/path/to/redis-server \
  server/.venv/bin/python server/manage.py test \
  market_stream.tests market_stream.test_fast_path mobile.tests common.tests --keepdb --noinput
```

真实 Redis ASGI 测试覆盖 ready 能力、订阅确认、币种／周期主题、序号、就绪事件、账户模式隔离与退订；另一项并发生产者暂停回归确保分配 sequence 与发布保持原子性，容量测试检查历史缓存只淘汰自身旧窗口、限制单窗大小、预热不挤占空间并保留模拟账户锁。未传入可执行文件时这三项跳过，不能把跳过写为协议验证通过。

iOS `MarketFastPathTests` 覆盖账户范围准备不请求业务接口、pending 分页立即合并、统计不短轮询、匹配的就绪通知、订阅确认恢复漏通知与旧后端兼容。图表无网络 UI 入口为 `TradeTool Chart Calibration` 的 `testCaptureTradeToolChartOnlyDetail`、`testCaptureTradeToolQuickSwitcherFlow` 和 `testCaptureTradeToolIndicatorSettingsShortcut`；固定 OHLC 替身用于交互与布局，不代表不同币种真实价格或链路耗时。

2026-11-01 本地 177 项后端回归（含三项独立真实 Redis）、190 项 iOS 单测通过；图表／切币切周期／指标返回三项 UI 流程分轮通过，已查看截图；generic iOS Release 未签名构建通过，具体报告见 [变更](changes.md)。MySQL 跨进程锁、生产 Redis 缓存配置、线上首屏延迟与物理手机仍待验收。新任务表及 API / market 配套升级与回滚见 [行情](market-data.md#后台自动补全与首屏读取)。

## 回归范围

- 行情延迟：`NetworkLatencyAndModalTests` 用临时回环端口的真实 WebSocket 服务与 `URLSessionWebSocketTask` 收发应用层 ping / pong，服务延迟 120 ms 后回复，验证实际 RTT、重复连接后继续采样；另覆盖匹配、超时、数值上限和弹窗动画策略。该服务不使用生产账号，UI 的固定延迟替身只检查呈现，不能替代收发链路测试。
- 行情与命令：`market_stream.tests`、`mobile.tests`，覆盖聚合、缺口、分页、鉴权、模式及绑定代际、幂等与恢复。
- 交易与资金：既有 `trading`、`positions`、`accounts`、`api_bindings` 测试覆盖精度、保护、未知结果及账户隔离。
- iOS：图表、Keychain、服务器切换和业务会话测试；设备运行单独记录。
- 提交前检查文档链接、敏感信息、`git diff --check` 和未追踪文件。实际结果写入 [变更记录](changes.md)。

## 计划与手动校验退役的本轮范围

2026-11-01 移除看盘计划、校准问答、手动指标清单及无调用的旧 Java 账户／风控／杠杆适配、图表标注和 Signpost。同步删除仅验证已移除实现的测试；保留仍服务于当前图表的数据、指标、GPU、安全和压力测试。`common.test_retired_modules` 更新旧接口不可解析的断言；UI 用例更新未绑定链接的居中／打开绑定界面及菜单移除断言。用户安排先不测试，本轮仅执行 `TradeTool` 的 `build-for-testing` 编译（没有运行 XCTest）、Python AST／Django check／migration 漂移检查和项目文件解析；报告 `.integration-runtime/retire-watch-checklist-build.log`。UI 源码使用 Swift parser 检查，没有启动模拟器验收。实际发布与设备待验范围见 [变更](changes.md)。

## HarmonyOS

独立工程为 `frontend/harmony-app/`，不接应用市场。2026-11-03 首两批复刻完成54项无网络替身测试、核心 strict 与工程检查，正常源码真实 ArkTS／签名 HAP 构建及 Mate 80 更新安装通过。黑边先用旧真机截图复现，再检查深浅主题；认证表单、协议和自选行情在 `.local-build/preview-project/` 的内存替身中作真机交互检查，未进行真实账户或交易联调。两项新增自选同步／旧账户错误竞争在旧实现失败、修复后通过。

2026-11-03第三批另完成122项无网络测试、TypeScript 5.9.3 strict、14份配置／148个导入／55项资源检查及真实ArkTS签名构建（7.740秒）。新增 `generate-ios-chart-reference.py` 从当前Swift源码生成连续／缺口两组180根数据，来源SHA-256随基准保存；默认20类指标逐值验证，包含预热、统计缺值及末根替换。图表票据覆盖Decimal含费估算、参数／策略快照改变、EMA过期、确认取消、页面／账户变化、持仓读取失败与未决命令阻断。

Mate 80离线真机验证了深浅图表、13周期及收藏／重置、指标无效输入／重置／应用、Super透明度、同次触摸跟随及松手保留／后续平移清除、auto与手动价格域、限价线及多空联动、杠杆／手动策略、确认取消与持仓只读；换币种清空旧意图；持仓读取失败只重试、不进入开仓确认。测试后恢复正常签名包并核对登录首屏与深色系统栏。初次真机截图暴露的Canvas物理字号、提示按钮变暗、周期旧高亮和票据第一行旧值已复现并修复后复测。收尾同步图表配色及双指接管十字线状态，新增接管／迟到回调回归先失败后通过。未测真实订单、HTTP／WSS、双指缩放、帧耗时或长稳；不能将替身、单指手势或数值测试写成这些范围已通过。

正常工程 `.local-build/project/` 与离线预览工程隔离，签名仅存在忽略目录。每次编译前先同步公开源码；预览结束重新安装正常包。完整工具链、验收范围及后续批次见 [鸿蒙主文档](harmony-client.md) 与 [复刻计划](plans/2026-11-03-harmony-ios-parity.md)，具体命令见 [工程 README](../frontend/harmony-app/README.md)。

## 图表加载诊断回归

2026-11-01 后续取得实际 iPhone `1.0.1 (15)` 的三轮九次 BTC1h 报告，确认 URLSession／图表／Metal 呈现／鉴权上报／生产落库链路实际贯通。前六次首帧 2.00～6.94 秒，蜂窝、无 VPN 的连接实测 TCP 重传及缩窗；单目的地址 BBR 对照后，三次为 503.60／433.48／453.03 ms，内核确认连接为 BBR，用户体感一致。随后固化宿主配置，撤销临时路由／采样，新建 HTTPS 连接确认 BBR 且健康 200。当前三次达到约 1 秒目标，不作为其他网络长期保证；这轮没有改动产品代码或为配置／文档重复运行既有单测，配置应用检查及真实链路证据与以下本地替身测试分开，见 [真机排查](market-data.md#构建-15-真机传输排查2026-11-01)。

2026-11-01 本地 `market_stream` 67 项通过，包含五项独立临时 Redis 回归及九项诊断入口测试：鉴权、合法网络字段、未知字段拒绝、实际 24 KiB 正文限制、非有限数值、用户节流、容量／重复报告幂等、用户隔离、retention 和 K 线关联响应头。migration 漂移检查通过，仅新增诊断表。

专用模拟器 `A9B09AF9-195A-4F50-B706-7F07A0EB4CD4` 上 `ChartEngineCoreTests` 136、`MarketFastPathTests` 21、`ChartLoadDiagnosticsTests` 4，共 161 项通过（33.188 秒）。覆盖旧 epoch 首帧拒绝、周期替换和结束一次、取消、固定诊断字段／事件上限、HTTP 追踪头及解码边界、诊断 401 不全局登出、Metal 有效首帧 observer 可重入且只触发一次。日志保存在忽略目录 `.integration-runtime/KlineDiagnostics/`。

在独立 SQLite 数据库与回环 HTTP API 中迁移新表，种入 1500 根合成 BTC1h，禁止外部交易所请求，以真实 URLSession、图表 pipeline、Metal 模拟器完成回调、异步 POST 和 Django 入库串通验证。三次进入均保存 displayed、首尾时间、网络 metrics 和完整图表阶段；模拟器完成属于 GPU 代理，不是物理手机呈现或公网性能。初次配置用不在已知列表的回环端口，App 回落到了既有远端选择，因此那一轮 UI 虽通过但没有本地记录，不计入隔离贯通；随后通过构建设置显式指定回环 API，并核对实际数据库三条记录。

最后补充网络／本地缓存来源字段及隐私清单后，九项后端诊断与五项 iOS 定向回归再次通过，隔离 UI 再次完成三次加载并入库；数据库确认缓存来源标记存在，原始网络读取在前一轮已验证。只读 trace 查询通过，最终 generic iOS Release 无签名编译通过并确认成品清单包含新增声明。两轮隔离验证均不作为手机／公网性能数据；没有上传 TestFlight 或执行真实交易。


## 账户与资金双页签回归（2026-11-02）

`trading.test_capital_wallet`、`trading.test_balance_cap`、`trading.test_lead_mode` 组合 128 项通过（33.806 秒），使用 SQLite / LocMem 和交易所替身。覆盖合约超额加资金钱包只转现货、两个独立补入方向、独立现货转出、原 UUID 终态重试、余额变化重新核对、超时只查回执、逐步骤持仓检查、旧链隔离、Key 隔离及带单路径拒绝。执行命令与前文的隔离环境变量相同；migration 漂移和 `git diff --check` 通过。

DEBUG 无网络 `WebParityUITests` 新增 `testCapitalWalletSheetTabsAndDirections`、`testCapitalCollectionAccountAndModeEntry`、`testCapitalWalletBlockedAndEmptyStates`：三项通过（合计 179.423 秒），已打开浅深色、转账和账号历史截图检查。资金提交接口在视觉替身中始终拒绝，未确认真实划转；原生大面板的方向菜单、模式确认、脱敏地址和原账号编辑窗口已覆盖。首屏合计改为固定底栏后，该页签 / 方向流程再次通过（126.091 秒），确认金额始终在按钮上方可见并重新检查截图。旧归集核对入口移至主按钮后，空态 / 阻断 / 旧链恢复组合再次通过（28.488 秒）。证据位于忽略目录 `.integration-runtime/CapitalUI/`；generic iOS Release 未签名构建通过，手机 / TestFlight 和真实资金动作未验收。

## 归集资金三页签与账号空态（2026-11-02）

将资金面板改为圆角矩形“划转 / 转账 / 记录”三页签，复用现有历史组件并提供嵌入模式；记录页移除账号接口、卡片与编辑入口。转账页补齐未配置账号的 ＋ 卡片，沿用原编辑弹窗；已配置账号保留脱敏卡片与管理入口。现有 UI 流程同步调整为三个页签、无账号历史页、两种账号卡片和菜单直达记录；DEBUG 未配置替身保持资金写请求拒绝。

generic iOS Release 未签名构建及 generic iOS Simulator 的 `build-for-testing` 均通过，证据位于忽略目录 `.integration-runtime/CapitalTabs/`。按用户“简单调整不启动模拟器测试”的偏好，本轮未启动模拟器、未执行 XCTest / UI 测试；编译不等于交互、截图或实机验收。未执行真实资金动作，未上传 TestFlight；本轮只改客户端，不发布后端。

## 账户顶栏与统一数字精度（2026-11-02）

账户顶栏的绑定 API 紧跟头像，模式切换位于同一行最右侧；绑定与切换按钮均为 36 pt 高、12 pt 中等字重。新增 Foundation 层 `DisplayNumber`，行情、开仓 / 确认、持仓 / 历史、资金、策略摘要、浮窗 / 画中画及图表共用按绝对值分档的显示规则，详见 [统一数字显示](ios-web-parity.md#统一数字显示2026-11-02)。原输入与交易请求保持完整精度。

在本机临时 Swift Package 中直接编译实际 `DisplayNumber.swift`、`MarketSnapshot.swift` 与 `DisplayNumberTests.swift`，5 项测试通过，覆盖分档、四位有效数字 / 尾零、跨档进位、负值 / 零、大额 Decimal、无效值、行情和缩放单位。既有浮窗 / 图表参数 / 开仓估算断言按新格式更新，UI 顶栏流程增加头像间距、同行和按钮高度断言。

本任务源码快照的 generic iOS Release 未签名构建、单测工程和 UI 工程 `build-for-testing` 通过；工作区并行交付的已提交图表布局纳入最终编译。证据保存在忽略目录 `.integration-runtime/ProfileNumbers/`。按用户偏好未启动模拟器、未执行 iOS 单测 / UI 测试，页面截图、TestFlight 与实机验收待核；本轮没有后端发布或真实资金操作。

## 账户归集、服务器自选与图表修正（2026-11-02）

`market_stream mobile.tests trading.test_strategy_loading` 共 100 项（95 通过、5 项独立 Redis 条件跳过，9.290 秒），使用隔离 SQLite／LocMem、公共数据替身和无绑定账号。新增自选顺序／空列表／用户隔离／缓存丢失、无效目录拒绝、市值排序／倍数币种、七天刷新／失败退避／分页失败保留旧快照、手动止盈默认项隔离测试。migration 漂移检查通过。

市值接口限流补充回归先在旧实现复现一项失败、一项错误，加入 429 `Retry-After`、永久错误不重试和重试上限覆盖后，目录／移动端／策略定向 34 项通过（6.973 秒）。全部网络均为替身，等待被替换，不用真实资金操作测试重试。

实际 `DisplayNumber.swift` 与 `MarketSnapshot.swift` 在本机临时 Swift Package 运行 5 项测试通过；将同样断言放回前版格式器可复现 8 个失败，修复后通过，涵盖用户给出的两个小数示例与尾零、零值、进位。iOS 增加服务器自选恢复与离线重试测试，更新当前价全宽线／轴内标记及 UI 入口断言。

本轮 generic iOS Release 未签名构建、单测工程与 UI 工程 `build-for-testing` 通过，证据在忽略目录 `.integration-runtime/InterfaceRefinement/`。按既有用户偏好未启动模拟器、未执行 iOS XCTest／UI 测试，iPhone 16 Pro Max 底部贴边及真机触摸仍待手机新版确认；没有上传 TestFlight。线上后端与公共数据结果见 [变更](changes.md)，不能用本地测试代替生产验证。

## 页面保留、模式菜单与 Super 范围（2026-11-03）

本轮将 Super 滑杆显示值 0–100% 映射为实际 80–100% 透明度，保留 alpha 存储格式；“我的”移除顶部模式按钮及重复浮窗入口，切换模式改为下方菜单和目标模式蓝／黄图标。持仓三项选择器居中，共用交易对列表改用与 K 线一致的星标。持仓报价跨切页／重连保留，信号列表及滚动状态由生产根容器保留；账户 scope 变化、解绑和旧响应仍隔离。当前实现见 [界面](ios-web-parity.md#信号列表保留2026-11-03本地)、[行情](market-data.md#持仓市价与浮盈推送限流边界2026-11-02) 与 [浮窗入口](ios-floating-positions.md)。

先在旧实现运行新增报价保留回归，10 项中出现 3 个预期失败断言（重订阅／结束订阅清空报价、暂停和 ready 后盈亏为空）。修复后 `TradeTool`／`Debug-Seoul` 的 `PositionLiveValuationTests` 11 项、`PositionPageReuseTests` 6 项及 Super 映射／持久化 2 项，共 **19 项通过**，0 失败／跳过。验证包含默认滑杆 20%、完整滑程 alpha 0.20→0、旧 alpha 边界、历史／实时样式、过期包拒绝、旧会话清理不能影响新会话及账户变化清空。

模拟器 UI 使用 `RetainedTradingPages` 生产容器和无网络替身，`--fixture-page-state` 提供带读取次数的 20 条信号；已确认切页／退后台后继续显示同一列表及滚动位置，30 秒内没有重复读取。交易对新增／删除二次确认及开仓选币流程通过。首轮发现旧模拟器偏好使默认滑杆断言不成立，改为验证端点与保存后重开；同时为持仓顶栏增加独立辅助功能容器，避免父标识覆盖浮窗按钮标识。

同一 iPhone 模拟器（`3E685E56-9767-43E7-81DD-35972DE7FAD7`）下，4 项不同 UI 流程最终分别通过：交易对自选／选币（27.709 秒）、信号保留与退后台（15.269 秒）、浮窗空仓／未绑定／带单深色（42.658 秒）、指标保存／模式双向切换／居中页签的浅深色（72.126 秒）。原生 XCTest 滑杆拖到最右端可能落在 99%，UI 断言容许一个原生步长，精确 100% 到 alpha 0 由单测覆盖。已打开最终浅深色截图核对模式图标、星标、透明度滑杆、页签及浮窗入口。generic iOS Release 无签名编译通过。

证据在忽略目录 `.integration-runtime/PageStateReview/`：旧实现 `Before.xcresult`、`CoreFinal.xcresult`、`UI.xcresult` 中的两个通过流程、`UIFinal.xcresult` 中的浮窗通过流程、`MenuUI.xcresult`、`release-final.log` 及截图目录。失败的早期整组结果保留，不能称为整组通过；上述为修正后的独立流程结果。本轮没有服务端发布、真实交易／资金动作，源码和文档留本地，未提交、推送或上传 TestFlight，手机显示仍待新包验收。

## 快捷周期与 auto 回归（2026-11-03）

先按用户要求将本轮开始时全部安全改动提交为 `df77ba2` 并成功推送 GitHub `codex/integrated-ios`；此后新增的周期、auto、限价线和间距调整仍为本地未提交内容。实现规则见 [行情](market-data.md#快捷周期与自动价格视窗2026-11-03)，页面尺寸见 [原生界面](ios-web-parity.md#当前实现)。

- 六周期上限回归先在旧代码产生 3 个失败断言（`ChartAutoRed.xcresult`）；新增后端周期目录回归先产生 6 个缺失周期失败（`ChartIntervalsBackendRed.log`）。随后实现快捷栏分区和最多六项、固定手动价格域、主图上下平移／手指锚点缩放、auto 恢复、跨 stream 重建价格域、限价止损正价格越界和右侧画布贯通。扩展六种周期，16h 由 8h 连续聚合，周线在后端和客户端按 UTC 周一对齐。
- `ChartEngineCoreTests`／`ChartOrderTicketTests` 首批 161 项通过（`ChartAutoCoreFixed.xcresult`）。加入周线与完整行情校对后，183 项运行中 182 项通过，一项快捷切换顺序断言仍按旧七周期编写（3 个失败断言，`ChartAutoFinalCore.xcresult`）；同步 30m／2h 邻接及新回绕位置后，与手动 pan＋pinch 和新增跨 stream 回归一同 3 项通过（`ChartAutoSupplement.xcresult`）。最终源码的 156 项核心、7 项开仓、21 项行情用例共 184 项已有分批通过记录，未把重复运行累计为新增用例。
- 后端完整 `market_stream` 共 91 项，84 项通过、7 项需独立 Redis 的用例未启用（5.852 秒，`ChartIntervalsBackendFinal.log`）。覆盖新 HTTP／WSS 目录、全部周期内部缺口补全、16h 两页有界 8h 聚合及缺首桶拒绝、形成中尾线、周线小时＋当前分钟合并、无效统计请求不排队；种子仍为原七周期。首轮形成中尾线测试在退出模拟时钟后读取已过期缓存，已将断言移入同一时钟范围再通过。
- 模拟器 `3E685E56-9767-43E7-81DD-35972DE7FAD7`、Debug-Seoul：`ChartCalibrationUITests.testChartIntervalShortcutsAndSettings` 和 `WebParityUITests.testChartAutoIntervalPanelAndLimitLinesInBothAppearances` 两项通过（59.457 秒，`ChartAutoUIExpanded.xcresult`）。覆盖分区、六项增减、设置按钮紧随尾项、auto 开关、上下拖动、六种新增入口、浅深色绿底白字、限价线到画布右端及视窗外止损草稿。首轮两处 UI 断言分别受文字可访问区域的外侧留白及偏好更新时序影响，已按实际点击区域／异步偏好更新修正；最终截图已导出并检查。
- generic iOS、无签名 Release 构建通过（`ChartAutoRelease.log`）。全部日志、xcresult 和截图位于忽略目录 `.integration-runtime/`。本轮未执行真实交易、划转、撤保护单，未部署后端或上传 TestFlight；实机手感、新周期线上补全和长稳仍待新版配套验收。


## 主题填充与账户策略界面回归（2026-11-03）

Super 滑杆保留同一偏好值，深色映射实际 80–100%、浅色 40–60% 透明度，历史和实时填充在 Metal 配色编码层按主题解析。MACD 空心柱从约 0.5 pt 加粗到 1 pt，受窄柱尺寸限制时保留空心区域，边框取整为物理像素。“我的”账户卡间距收紧，模式入口移至设置下方最后一项；持仓页签改左对齐。止损面板隐藏灰色控制柄并统一表面色，金额最多 3 位小数／去尾零、百分比整数。策略列表恢复 52 pt 满宽黄色新建按钮，选中项黄框与标题行黄勾，独立“编辑 ›”位于摘要下方右下角。当前规则见 [界面](ios-web-parity.md#策略编辑与指标设置2026-11-03) 和 [行情](market-data.md#拖动一致性当前价与尾线修复2026-11-03)。

先将真实生产场景的 Super 历史／实时主题断言和 MACD 边框覆盖断言放入 host Swift Package，在旧代码下两项均失败：浅色仍为 alpha 0.16；3 倍屏边框为 1.5 像素，分数像素平移时左右分别覆盖 1／2 个像素。修正后复用生产测试方法、实际图表数据／指标／场景／配色和 Decimal 格式代码，最终 **8 项通过，0 失败／跳过（0.063 秒）**。范围包括红绿双主题滑杆全程、历史及实时默认值、偏好兼容／持久化、MACD 强弱及正负柱／实时边框、分数像素平移覆盖、止损 3 位四舍五入／进位／去尾零、大额 Decimal 和原向上取整步长，以及既有其他图表颜色／坐标标签对比。网络依赖使用替身，没有调用真实交易。

`TradeTool Release` 的 generic iOS 无签名构建、`TradeTool Chart Calibration` 和 `TradeTool` 的 generic iOS Simulator `build-for-testing` 均通过。更新 UI 断言覆盖右下角编辑入口、标题行选择标识、满宽新建按钮、模式菜单顺序、左对齐页签、止损无灰柄／整数百分比和去尾零金额；本轮按用户偏好没有启动模拟器或执行 iOS XCTest／UI，也没有新增截图或实机验收。host 结果验证生产场景和物理像素覆盖计算，不代表 GPU 像素截图验证。证据在忽略目录 `.integration-runtime/ThemePolish/` 的 `before.log`、`final.log`、`release.log`、`test-build.log` 和 `unit-build.log`。本轮保留本地，未提交／推送、部署或上传 TestFlight，实机布局、点击及观感待新包确认。
