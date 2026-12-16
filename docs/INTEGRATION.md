# Python 与原生 iOS 整合

> 本轮统一发布目标为 8.216.45.0（东京服务器）。生产切换进度及当前访问方式见 [东京迁移](operations.md#东京生产迁移2026-12-11)。下文按日期保留历史部署记录。

源码核对日期：2026-11-01；云端状态按下方各次验收日期区分。用户已批准在当前目录整合、在本机 Xcode 运行并部署到 47.80.22.243（首尔服务器）。原 USDT、USDC 本地源码只读。按后续授权，目标机的旧 USDC Java 环境已退役，整合数据库已逻辑迁入项目内独立 MySQL；迁移和清理范围见 [运维](operations.md)。

## Web 美股永续行情（2026-12-16）

币安站顶部「数字」后是独立的「美股」页，原来的「行情」导航偏好继续有效。两个市场左侧使用相同的「行情 / 信号」标签。美股页只展示币安 USDT 美股永续，外部资料仅用于公司市值排序和识别证券类别。切入时卸载实际交易组件和持仓抽屉，暂停持仓轮询。右侧交易区为禁用预览，不读取账户或发送指令。退出后原来的加密合约选择与设置仍独立保留。Bitget 站和原生客户端没有新增入口。

`MarketData` 为主图、信号预热、指标概览与上级支撑压力注入同一行情源。两个市场共用绘制和检测算法，独立使用 REST 路径、WebSocket 频道、图表缓存与选中合约。登录设置中 `equitySymbol`、`equityChart` 与 `selectedSymbol`、`chart` 分开合并。美股合约自选和信号观察列表通过 Web 账号设置中的 `equityWatchlist` 和 `equitySignalWatchlist` 单独保存。详见[行情说明](market-data.md)及[信号范围](signals-and-notifications.md)。

## Web 账户页 API 绑定（2026-12-14）

Binance 账户页的「API 绑定」卡片在右上角常驻 IP 白名单说明。点击地址复制 8.216.45.0（东京服务器）的纯 IP，剪贴板权限受限时自动选中地址供手动复制。窄屏将说明移到标题下方，地址仍靠右。

登录账号和交易类型独立于 API 别名。已绑定时仅展示脱敏 Key，解绑需要二次确认。未绑定时点击「绑定 API」展开表单，取消、提交成功或切换绑定后清空草稿。读取失败时可重试，连接异常时保留原绑定信息。卡片沿用现有绑定和解绑接口，不修改币安侧的白名单。

## iOS 多账号登录（2026-12-14）

「我的」列表底部、版本号上方显示本机已登录账号。点「新增账号」登录或注册，验证通过后切入该账号。当前账号排在首位，点其他账号切换。行末垃圾桶需二次确认，删除当前登录后回到登录页，可直接选择其他保存的账号。移除登录状态保留账号、币安 API 绑定和既有持仓保护。可解锁此设备并进入应用的人也能切换账号。

按服务地址隔离的钥匙串记录保存当前会话和账号列表，兼容原单账号记录。其他账号只留身份资料，系统网络会话管理按账号分开的刷新 Cookie。登录与切换沿用下方的按账号认证接口，应用不保存密码。切换时先核验返回的账号，目标登录过期仅移除目标，网络故障保留原登录。交易或资金写入未完成时暂缓切换。成功后重建应用容器，重新加载余额、持仓、推送注册和行情连接，旧请求不能读取新令牌或覆盖新会话。

## Web 多账号登录（2026-12-14）

右上角个人菜单和「账户」页底部的「已登录账号」卡片共用本浏览器的登录列表。卡片位于止损金额之后，余额读取失败时依然可用。选择「新增账号」登录或注册，成功后进入该账号。点击其他账号即可切换，当前账号排在首位。删除行末登录状态会退出本浏览器中使用该账号的标签页，其他账号保留。退出当前账号后可在登录页选择仍保存的账号。只在个人设备上启用，其他能使用该浏览器的人也能快捷切换。

Web 继承已有账号的登录限流、注册开关、密码校验和凭证轮换。新接口为 `POST /api/web/auth/login`、`register`、`<账号 ID>/refresh` 和 `<账号 ID>/logout`。每个账号的刷新 Cookie 设为 HttpOnly，路径限定到对应账号的认证接口，生产环境使用 Secure。续期时先核对签名、实际身份、账号状态和密码变更。旧版浏览器按原账号尝试一次迁移，成功后清除旧凭证。原生客户端和既有认证接口保持兼容。

短期访问令牌只驻留在页面内存。账号列表在本地保存用户编号、显示名和邮箱，当前标签页单独记住所选编号。切换前保存待同步的设置，交易写入、命令轮询或设置保存失败期间阻止切换。确认目标账号后重新加载页面，隔离旧请求、长连接和交易表单。Maker 与止损含手续费选项按账号分开保存在本机。此功能不修改 API 绑定、订单或持仓保护，各账号的后台任务继续独立运行。[当前交易对规则](market-data.md#web-当前交易对2026-12-14)。

## 当前实现

整合版迁往 8.216.45.0（东京服务器），复用 47.80.22.243（首尔服务器）的现有 Binance 生产配置与数据。原 Bitget 环境已隔离保留。应用拓扑与切换状态见 [运维](operations.md#东京生产迁移2026-12-11)。

整合版运行一套 Binance 行情采集器。交易、图表和信号读取同一份已收盘 K 线，信号 API 和信号调度在独立进程中运行。Nginx 将 `/integrated/v1/signal/` 转到本机 8788 端口。两条内部信号均由 EMA21 与 EMA144 的相对位置决定方向。[EMA 双线穿越](signals-and-notifications.md#ema-双线穿越2026-12-14)要求实体穿过 EMA55 和 EMA144。[EMA55/144 触线](signals-and-notifications.md#ema55144-触线2026-12-14)要求价格触及 EMA55 或 EMA144，同时检查 StochRSI %K 和触线时的 MACD 水下金叉或水上死叉状态，允许较早的交叉。实时检测、单币验证和全市场历史共用规则。识别独立于自动交易。

```text
Binance /market WebSocket -> market_stream -> MySQL 收盘线 + Redis 热数据 / PubSub
                                                     -> ASGI 共享接收／内存分发 -> /ws/v1 -> SwiftUI / Metal
原 USDT /v1 HTTP <------------------------------------------ 原生业务页面
原生交易命令 -> mobile 持久化命令 -> 账户 lease / fence -> 原 USDT 交易服务
Binance /private 用户流 -> Inbox -> 账户串行归并 / REST 对账 -> Outbox -> iOS 刷新
原独立 APScheduler -------------------------------------> 原订单保护和维护
```

Web 终端与 iOS 并列放在 `frontend/trade-web/`。它不启动来源项目的 Flask 服务，使用现有 Django 用户和 `market_stream`：页面认证调用 `/api/auth/*`，偏好调用 `/api/web/settings`，行情快照调用 `/api/market/tickers|symbols|klines`，实时 ticker／K 线订阅 `/ws/v1`。浏览器 WebSocket 以 `bearer.<JWT>` subprotocol 完成鉴权，路径按 `/market/` 或 `/integrated/market/` 自动解析；原 Binance REST/WSS 不在浏览器运行。

8.216.45.0（东京服务器）按账号合并监控分组和排除设置。实时扫描沿用 15m、1h、4h、1d 四个周期。全市场历史按现有行情独立回算。Web 已移除交割截图回看及专用上传接口。

Python 保留原交易业务、Decimal 精度、账户模式、绑定代际、原保护及结算口径。Java 的优势转为独立采集进程、账户事件流、持久化命令、账户串行执行和有界推送；运行时不再启动另一套 Java 交易引擎。

Web 自选与信号分组共用合约市值前 100 的候选池。共享 K 线采集范围来自启用账号的自选和手动监控标的，流程见[行情](market-data.md#web-自选与-k-线采集2026-12-13)。`1m` 连续 K 线每组最多 80 个订阅。盘中事件即时发布，ticker 与收线存储独立。收线 upsert，完整源桶聚合高周期。iOS 同时订阅 1m 与目标周期，沿用 Metal 图表的分钟合成及历史分页逻辑。

2026-11-01 改动将历史 HTTP 与外部补线解耦：先返回数据库／共享热窗口快照，由持久化任务在后台补齐全部周期的尾部、内部缺口和保留窗口。启动／定时预热，使用上市边界和本地分钟部分桶；统计由独立的 6 个 worker 并发缓存。客户端行情先连接，账户资料后刷新；已有数据即展示，补全以就绪通知／订阅确认触发重读，保留 15 秒校对。迁移、兼容和验证边界见 [行情与图表](market-data.md#后台自动补全与首屏读取)。相关改动已纳入 GitHub 源码交付；后端于本日部署至 47.80.22.243（首尔服务器）的 `integrated-20261101-74b8e5d-wss`，手机首屏速度待用户验收，见 [运维](operations.md)。

后台按币种、周期和分页边界领取持久化任务，单次最多补入 1500 根原生周期线；先恢复最新尾部，再补内部缺口和更早的保留窗口。补线和统计独立领取任务，共用低优先级 REST 预算；冷数据和断线补齐受交易所限速影响，不保证所有合约瞬间补完。

数据库按周期保留并每小时分批清理，原周期及新增周期的天数以 `market_stream.service.RETENTION_DAYS` 和 [行情](market-data.md#快捷周期与自动价格视窗2026-11-03) 为准。历史分页可以触发后台补全，到保留窗口或上市边界停止向前扩展。

## 协议

所有下列路径均相对于当前 API 基址，生产入口使用 `/integrated/` 前缀。

| 路径 | 用途 |
| --- | --- |
| `/api/auth/login/register/me/refresh/logout` | 原认证适配；JWT、协议同意、原限频和 refresh cookie |
| `/api/market/tickers`、`/popular`、`/search` | 列表、热门和搜索 |
| `/api/market/klines` | `symbol/interval/limit/beforeOpenTime/tradingData`；与原 Swift 模型兼容 |
| `/api/market/watchlist/defaults` | 默认自选；用户编辑由原客户端保存 |
| `/api/web/settings` | Web 页面偏好，按 iOS 用户隔离并以版本号处理并发写入 |
| `/api/push/devices/register`、`/unregister` | 当前登录用户安装的 APNs token 注册／停用 |
| `/api/commands`、`/api/commands/<UUID>` | 带幂等键提交、当前用户/模式查询 |
| `GET /v1/trade/order/list` | 普通限价与 Maker 的统一只读委托列表，保留终态；`page`／`page_size`（默认 20、最大 100），返回 `items` 与 `pagination`；2026-11-11 已部署到 47.80.22.243（首尔服务器），客户端需新包 |
| `/v1/experience/list`、`/create`、`/<id>`、`/upload-url` | 独立交易经验记录；按用户隔离保存标题、正文和最多 5 个图片 URL；`upload-url` 生成短期 OSS PUT 地址，供交易计划网页上传图片，不参与交易执行 |
| `/v1/*` | 原 USDT 业务接口；原生页面使用既有字段与规则 |
| `/ws/v1` | Bearer JWT 与 `X-Trading-Mode`；ready / ack / ping / pong / event |

2026-11-06 本地将每连接 Redis 订阅／解码改成 API 事件循环内共享，按全部连接主题并集合并接收、一次解码后内存投递；实际订阅确认后 ack、私有身份过滤及连接发送队列保留。Redis 中断仍由 WSS 重连与快照恢复；采集服务与 API 继续独立。当前实现及未部署范围见 [共享分发](market-data.md#api-共享行情分发器2026-11-06本地)。

WSS 分发行情及 `trading.account/position/order/fill`，按用户和交易模式过滤。Web 使用独立 ticker／K 线连接，ticker 通过 `market.ticker.batch` 每个快照发送一次，旧 iOS `market.ticker` 订阅由 API fanout 展开兼容。K 线保留全局 sequence，closed 事件增加 `closedSequence` 供 Web 缺口恢复。每连接 128 条有界优先队列，K 线、历史和私有事件优先，ticker 按交易对保留最新值；慢客户端超时断开重连。access token 到期关闭 4401，客户端合并 refresh 后重连。REST 遇 401 最多 refresh 并重试一次；身份已经切换时旧请求不能覆盖新会话。

公共行情改用按频道／币种／周期的 Redis v2 主题，sequence 与发布原子执行。新增 `market.history` 能力协商和后台就绪通知；新客户端不会向旧后端发送未支持的频道。API 与 market 必须配套升级／回滚，不能混用公共事件路由版本，详细字段见 [就绪协议](market-data.md#补全就绪协议)。

`trading.*` 事件在客户端合并 350ms 后读取原业务状态，持仓、委托、详情、命令记录随之刷新。账户 REST 对账完成后再次投递提示，避免首次读到尚未收敛状态。行情与账户推送不直接当作交易成功回执。

## 命令与订单维护

命令保存用户、模式、幂等键、请求哈希及绑定 ID / 指纹 / 创建时间快照。每账户 Redis lease 30 秒、10 秒续期，DB fence 阻止旧 worker 写入新执行结果；原交易生命周期锁内再次核对绑定代际。原调度器继续维护已有保护单，账户事件促使同一套服务尽快对账。

进程中断后的 RUNNING 变为 UNKNOWN，不盲目重发。仍未收敛的 UNKNOWN 暂停本绑定新增风险，原保护及管理类操作继续。worker 先查已持久化订单，再按原交易所订单号做精确只读核对：待成交、成交／部分成交和明确零成交终态分别收敛为可展示状态；缺少订单号、查询失败或事实字段不完整继续 UNKNOWN。已确认成交但当前没有活动本地仓的请求进入 `completed`，由实时持仓投影负责当前仓位发现。网络调用在 lease 丢失前可能已经到达交易所，不能宣称交易所写入 exactly-once。

## 原生页面映射

| 原 USDT Web | 原生入口 / 实现 |
| --- | --- |
| 原 USDC 行情列表与 K 线 | 首个行情 Tab；原 Dashboard / 搜索 / 自选 / Metal 图表和指标布局 |
| 持仓、委托、历史 | 持仓 Tab；委托合并普通限价／Maker 并保留成交记录，数量与金额分列；其他页面沿用原数量、盈亏、价格、保护、结算状态和日志 |
| 市价 / 限价建仓 | K 线下单区复用 `USDTTradeView`；资金预检、止损金额、止盈方式和提交确认；EMA 周期初筛已移除；独立开仓 Tab 已于 2026-11-02 移除 |
| 图表划线下单 | 复用原生 USDT 表单，直接执行资金预检／冻结确认／持久命令 |
| 外部、自有、TV 信号 | 信号 Tab；普通模式展示，可进入同一 K 线 |
| 账户、API、止损、策略 | 我的；独立模式、API 验证、1–5 层策略编辑 |
| 资金、历史、日志 | 我的；金额 / 路径 / 地址确认、固定归集流水跟进、分页与筛选 |
| 协议、注册、密码重置 | 原生认证及协议页面；沿用邮件服务配置 |

客户端底栏为行情、持仓、信号、我的四项。2026-11-04 按用户要求移除持仓卡逆势建议的显示、监控和额外 K 线读取，保留共享 ticker 估值与手动保本损操作；当前规则见 [页面说明](ios-web-parity.md#持仓估值与四项底栏2026-11-0211-04-更新)。本项无需后端升级，客户端交付状态见 [本地验证](development.md#账户图表与外部浮窗调整2026-11-04本地)。

同日持仓页的市价和浮盈改为逐条消费共享 ticker：以已同步的开仓均价、剩余数量和持仓方向本地估值，卡片及总浮盈不再使用接口 `pnl`，行情 tick 不触发仓位 REST 读取。公共推送与数量／订单对账分工、价格口径及上游限流依据见 [行情说明](market-data.md#持仓市价与浮盈推送限流边界2026-11-02)。

Bundle ID 使用 `com.waibao2025.trade.integrated`，与旧客户端隔离。iOS / Release 会话使用 Keychain。仅 Debug Mac Catalyst 且显式传入 `--integration-ephemeral-session` 时允许内存会话，用于本地无 Apple 签名身份的临时 UI 验证。

## 配置与边界

部署配置模板是 [`deploy/integrated/server.env.example`](../deploy/integrated/server.env.example)，实际凭证位于服务器受限文件。`MARKET_WS_URL` 默认 `wss://fstream.binance.com/market`，`ACCOUNT_WS_URL` 默认 `wss://fstream.binance.com/private`；旧无路由前缀入口会出现握手后无数据。`MARKET_WS_PROXY` 仅供本机开发显式配置代理，生产直接连接。HTTPS 证书校验始终开启。

整合环境 SMTP 及未列明的外部通知通道尚未配置；Echo／APNs 已准备受限配置，实际发送能力仍取决于配套发布与验收。看盘计划、校准问答、手动开仓理由／指标校验及信号研究已按 2026-11-01 新要求移除，旧数据及迁移记录的处理见 [功能退役](research.md)。内部信号已在源码接入 Python App APNs 投递与原生注册、点击导航；2026-11-03 起普通信号不走 Echobell，浮盈 Echobell 沿原 USDT 阈值独立投递。2026-11-03 先限定发布内部信号保存／排队及真实余额杠杆 GET，15:22 再补齐 App 注册／派发、HTTP2 和私钥挂载至 47.80.22.243（首尔服务器）；浮盈任务仍未上线。15:44 普通通知三条测试均获苹果接受且用户确认全部收到；首轮密钥 topic 授权缺失、修复及范围见 [通知实测](signals-and-notifications.md#普通通知真机测试2026-11-03)，前台 WSS 与系统通知仍分别验收。链路、去重与待配置边界见 [通知](signals-and-notifications.md)。带单新增风险由 `LEAD_TRADING_ENABLED=false` 保持关闭，已有模式边界照旧。

已完成代码映射不代表每个资金 / 交易分支均实盘验收。没有绑定真实账户，也没有进行真实开平仓、划转、撤保护单或更改旧订单策略。验证记录见 [变更](changes.md)，运维见 [部署](operations.md)。

## 本地 iOS 验证

使用 Xcode 27.2 / iOS 27.2 的 iPhone 18 Pro 模拟器。单元和 Metal 测试通过 `TradeTool` scheme 执行；真实登录及页面 smoke 使用 `TradeTool Chart Calibration` scheme 下的 `IntegratedNativeUITests`，必须显式提供配置化的无绑定 QA 账号、密码和 API 地址，参数见 [开发验证](development.md)。缺少密码时跳过此 opt-in 测试，不在源码保存密码。

模拟器登录验证必须保留 Xcode 的临时签名和 simulated entitlements：`CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=-`。使用 `CODE_SIGNING_ALLOWED=NO` 虽可执行纯测试，但会令登录后 Keychain 保存不可用。原生 iOS 会话不使用内存回退。离屏测试的背景色已按当前 `#212731` 暗色画布校准，像素命中判断比较未绘制角落背景，避免将整块画布当成最新价线。

2026-10-31 17:08（北京时间），`IntegratedNativeUITests` 完整流程通过：本地无绑定 QA 会话、真实 BTC 行情及 Metal 图表、持仓、禁用开仓、信号、我的和 API 绑定表单。已实际查看行情、图表、开仓及账户截图。系统“保存密码”提示由测试处理；我的菜单行使用完整矩形点击区域和 44pt 最小高度，修复点击行中间空白不能导航的问题。完整 XCTest 166 项及随后独立 Keychain 读写测试通过；没有 iPhone 实机或实盘验证。

`Debug-Seoul` 与 `Release` 均默认连接 47.80.22.243（首尔服务器）的整合入口。上述 17:08 UI 结果使用本地 API；本轮远程 UI 验收另见 [变更](changes.md)，不将模拟器结果扩大为所有线上业务、实机或实盘通过。历史运行报告保留在忽略目录 `.integration-runtime/`。

TestFlight 内部分发已完成：`TradeTools USDT` 的 `1.0.1 (7)` 已自动加入“内部测试”组，后台状态为“正在测试”，测试员已邀请；尚未验收 iPhone 接受邀请、安装和运行。已添加 `PrivacyInfo.xcprivacy` 并加入主 App 资源，声明现有 UserDefaults 与图表 `systemUptime` 的访问理由。新 Bundle ID 已注册且启用 Push Notifications，团队、App Store Connect App 记录和内部测试组已建立；本地开发签名 Release Archive 及 162 项单测通过。已重新生成新应用 Cloud manifest，仓库所有者授权与 `iOS TestFlight` 工作流均已保存，包含必过单测、Release 归档及内部测试自动分发。云端 Build 起始号为 4，之后原生递增；修正 Cloud 模拟器耗时测试条件后，提交 `509f2da` 的构建 7 已通过云端测试、分发签名归档、上传和组内自动分发，见 [手机发布指南](testflight.md)。

## 本次服务器验收与性能范围

2026-10-31 首次部署 `integrated-20261031-ddec4af96a86`，随后在 47.80.22.243（首尔服务器）切换为独立数据库版本 `integrated-20261031-d2498172efa6`。HTTPS 登录、Secure refresh cookie、历史分页、认证拒绝及真实 K 线 / ticker WSS 通过。首次部署的私有推送用临时无交易事件验证用户、普通 / 带单模式隔离，未创建交易命令或交易所订单；本轮结果见 [变更](changes.md)。

| 短时采样路径 | 列表读取中位数（5 次） | 300 根 1m / 1h 读取 | 事件延迟中位数 / P95 / 最大值 |
| --- | --- | --- | --- |
| 首尔容器经公网 HTTPS / Nginx 回环 | 12.9ms | 23.5ms / 20.0ms | 239ms / 670ms / 857ms（15 秒、45 条） |
| 本机到首尔 HTTPS / WSS | 280.9ms | 169.2ms / 225.3ms | 302ms / 1179ms / 18265ms（15 秒、33 条） |

事件延迟按接收时钟减 Binance `eventTime` 计算，合并 BTC 1m K 线与 ticker；不是订单执行延迟。服务器当前发现 522 个 USDT 永续合约，历史分页按 `beforeOpenTime` 排除边界。样本较短，本机链路出现 18.265 秒离群点，原因待定位；不能据此承诺稳定性或宣称相对旧 Java 的固定加速倍数。

## 鸿蒙客户端扩展

`frontend/harmony-app/` 为独立 ArkTS／ArkUI 工程，使用现有认证、行情、命令、业务 HTTP 与鉴权 WSS，未复制交易引擎。2026-11-03 已完成 Mate 80 调试签名及安装；按当前 iOS 源码分七批复刻，前三批窗口／认证、四项导航／自选行情、13周期图表／指标参数和嵌入式开仓票据已实现，并用离线替身作真机检查，修复登录上下黑边；20类指标的默认输出按实际Swift计算器逐值对照。持仓、账户等后续批次、真实账户联调、双指手势／性能、系统浮窗与通知仍待完成；主文档为 [鸿蒙客户端](harmony-client.md)，执行顺序见 [复刻计划](plans/2026-11-03-harmony-ios-parity.md)。
