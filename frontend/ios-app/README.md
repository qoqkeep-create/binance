# TradeTools 原生 iOS

当前整合客户端使用 SwiftUI / Metal，最低 iOS 17.0，独立 Bundle ID `com.waibao2025.trade.integrated`。导航为行情、持仓、信号、我的；开仓入口在 K 线页面。

打开 `TradeTool.xcodeproj`。可用 Scheme：

| Scheme | 用途 |
| --- | --- |
| `TradeTool` | 日常运行与单元测试，Archive 使用 Release |
| `TradeTool Seoul` | 整合服务器调试 |
| `TradeTool Release` | Release 运行与归档 |
| `TradeTool Chart Calibration` | 图表和原生流程 UI 检查 |

工程位于独立项目的 `frontend/ios-app/`，相对项目根目录的构建及许可证路径随根目录整体搬迁仍有效。

Release 源码默认使用 `https://ba.wow211.com/integrated/`，域名当前解析到 8.216.45.0（东京服务器）。Debug 和 Debug-Seoul 默认使用 `https://8.216.45.0/integrated/`，可在登录页及我的页面切换调试服务器。本地开发使用独立 ASGI 服务。

Release 的登录、行情、交易和信号使用同一个 HTTPS 基址，实时行情使用 `wss://ba.wow211.com/integrated/ws/v1`。沿用域名、TLS 和接口时，迁移服务器通过更新 DNS 生效。登录会话按服务器地址存储，从固定 IP 切到域名时需重新登录一次。系统远程推送使用 Apple APNs。

`Features/USDT/` 是整合后的业务页面，`Dashboard/`、`Chart/`、`ChartEngine/` 为行情与图表；`Core/` 包含共享模型、网络、Keychain 与样式。旧 Java 专属页面和 LAN Scheme 已删除。

- [开发与 XCTest](../../docs/development.md)
- [签名与 TestFlight](../../docs/testflight.md)
- [行情架构](../../docs/market-data.md)
- [图表内核](docs/KLINE_CHART_ARCHITECTURE.md)
- [图表校准](docs/KLINE_CHART_CALIBRATION.md)
- [原项目历史查询](../../docs/sources.md)

真实交易、转账和保护单操作不作为普通安装或 UI 测试。实际验证范围见 [变更](../../docs/changes.md)。
