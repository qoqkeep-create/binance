# iOS 品牌与认证界面

## iOS 访问凭证与自动续期（2026-12-15）

iOS 在登录或注册时发送 `X-Platform: ios`。账号作用域接口在签名的续期凭证中写入 `session_client=ios`，将访问凭证有效期设为 2 小时。续期时同时核对签名中的标记与本次请求平台。平台字段用于选择有效期，不能证明设备身份。Web 和鸿蒙继续使用 15 分钟。旧会话没有标记，仍支持自动续期，需在新版认证逻辑生效后用密码登录一次才能获得 2 小时有效期。

自动续期凭证仍为 14 天，每次成功后轮换并废弃上一张。访问凭证临近到期（含剩余 60 秒）时，iOS 在读取和实时连接握手前先续期。设备本地只读取过期时间用于调度，鉴权仍由后端执行。不可解析的凭证沿用 401 或实时连接 4401 处理。退出和切换账号时旧任务不能写回新账号。延长访问有效期会增加已泄露访问凭证的可用时间。

## 安装或更新后的首次启动（2026-12-15）

没有已保存的会话时显示登录页。已有会话时，`AuthStore.restore()` 先显示当前账号的主界面，并在后台请求 `/api/auth/me`。主界面和实时活动可能先后调用 `USDTStore.prepareSession`。新建的交易数据对象首次接收账号时没有旧账号需要清理，因此保留已经排队的登录校验和首屏读取。同一账号、同一服务地址的重复初始化也保留这些请求。

首次加载仍会清理旧页面状态，结束等待中的共享刷新，并通过账号和版本号校验丢弃迟到的旧页面结果。切换已有账号或服务地址还会使旧网络读取失效。网络切换时，读取层等已取消的任务退出后再关闭原有的网络会话，避免在已关闭的会话上创建请求。交易和资金写入不参与读取重试。复现步骤及验证范围见[开发与验证](development.md#ios-安装或更新后的首次启动2026-12-15)。

## 当前实现

手机桌面名称为 **Binance Tools**，Debug、Debug-Seoul、Release 均一致；Bundle ID 仍为 `com.waibao2025.trade.integrated`，更新安装继续使用同一个应用身份。桌面名称由 Xcode 工程的 `INFOPLIST_KEY_CFBundleDisplayName` 指定，不等同于 App Store Connect 中的商店名称。

App 图标采用橙色到珊瑚红的渐变底色与象牙白折带 B 标记。`Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png` 是 1024 × 1024、无透明通道的发布图标；`BrandMark.imageset` 保存同源的 64 / 128 / 192 像素标记，供 App 内品牌组件使用。桌面圆角由系统裁切，App 内标记由 `BinanceLogoMark` 使用连续圆角裁切。

系统启动页使用 `Info.plist` 的 `UILaunchStoryboardName = BrandLaunchScreen`，固定 RGB 纯白，居中图标从 64 pt 放大 50% 至 96 pt；会话恢复页 `AppLaunchView` 同样为固定白底、96 pt 图标，深色模式也保持白底。两阶段都相对完整窗口居中，整个 `AppLaunchView` 容器忽略安全区，并共用专用 `LaunchBrandMark.imageset`。启动 storyboard 不应用运行时圆角属性，因此该图集在 96 / 192 / 288 像素资源中预渲染 SwiftUI 连续圆角（半径为边长的 22%），四角透明。资源由 [生成脚本](../frontend/ios-app/scripts/render_launch_mark.swift) 从发布图标生成，命令见 [开发文档](development.md)。启动背景独立于业务主题，不能只修改登录页背景。

2026-11-05 定位到启动交接轻微位移：旧 SwiftUI 实现只有背景忽略安全区，图标按安全区居中，而 storyboard 按整个窗口居中；上下安全区不等时，两者相差 `(top - bottom) / 2`，59／34 pt 场景像素复现下移约 13 pt。修复同时统一上述布局基准和图标资源，避免运行时再次缩放裁切造成外观跳变。回归与实机待验边界见 [开发验证](development.md#启动图标交接2026-11-05本地)。

同一个本地构建号反复更换启动资源会复用旧资源缓存：此前替换图集并重装后仍见旧黑底图标，更换图集名称后曾只显示白底；重启模拟器也未解除。当时以命令行临时 `CURRENT_PROJECT_VERSION=4` 重新安装后，冷启动显示白底、当时的 64 pt 新图标；当前尺寸已调整为上述 96 pt。未改工程中的发布版本号或 Cloud 自动递增规则。后续启动页验收需使用新构建号，不能把相同构建号的旧缓存当成包内资源；手机需安装此次新的 TestFlight 构建后再核对。

登录、注册布局依据 [USDC 原始工程](sources.md) 的 `Features/Auth/LoginView.swift`，使用现有 `BinanceTheme`：左右 24 pt、品牌标记 42 pt、品牌区下方间距 48 pt、标题 32 pt、字段标签与输入间距 9 pt、字段间距 18 pt、输入和主按钮圆角 10 pt，保留来源黄色主按钮与浅深色。新增品牌色用于图标，其他业务页面沿用原主题。

登录页只保留居中的“注册账号”入口，移除其前方“没有账号”文案。全局浮字提示最大宽度从 240 pt 调为 180 pt，纯文字纵向内边距从 11 pt 调为 14 pt，长文字自动折成最多两行。

登录是根页面；注册、找回密码、重置密码通过共用 `webSheet` 入口使用系统 `.sheet` 的 96% detent，保留控制柄、24 pt 圆角及关闭按钮。协议和隐私页使用与交易对、归集、杠杆一致的 80% 系统 sheet；在注册面板内阅读后回到原表单。2026-11-06 已从自绘底板和 0.18／0.14 秒动画迁移为系统展示、键盘／安全区和交互关闭，转场与边缘外观由系统决定，详见 [原生页面](ios-web-parity.md#大面板开关与资金分段迁移2026-11-06本地)。表单过高或键盘弹出时仍可以滚动，提交锁同步阻止系统下拉和共用关闭动作。显式关闭会取消当前页面请求；切到其他表单清空密码，新开注册表单不沿用上一次输入的密码。此批按用户后续授权完整提交推送，状态见 [交付](changes.md#2026-11-06系统组件与透明小圆角分段源码交付)；验证范围见 [开发](development.md#系统大面板开关与资金分段迁移2026-11-06本地)。

协议内容复用 `USDTLegalView`；标题和 X 关闭位于正文同一表面，已移除独立标题条与“完成”。每种认证表单使用独立的控件标识，避免注册 sheet 与背后的登录页混淆；共用面板及验证见 [原生页面](ios-web-parity.md#自选与交易对底部列表2026-11-01)。

邮箱与密码通过 `AuthTextInput` 使用同一套 UIKit 编辑与焦点桥接；密码保持同一个 UITextField 与右侧显隐按钮，切换时修改 secure entry 并保留文本和选区。SwiftUI 负责来源布局，原生事件确认当前焦点；避免在显隐切换时替换编辑器或混用两套焦点系统。

## 对应接口

| 功能 | 整合后端接口 | 行为 |
| --- | --- | --- |
| 登录 | `POST /api/web/auth/login` | `account` 为邮箱，提交 `password` 和 `agreed`，沿用 AuthStore / Keychain 与刷新机制 |
| 注册状态 | `GET /v1/auth/admin-settings` | 读取 `open_registration` 仅作前置提示：仅当客户端确知“已关闭”时禁用注册按钮；加载中或获取失败一律放行，由服务端 `POST /api/web/auth/register` 最终裁决（2026-11-29 收紧，避免一次网络抖动把已开放的注册误锁死） |
| 注册 | `POST /api/web/auth/register` | 沿用邮箱、密码、确认密码和同意协议字段；后端仍执行开关、限流和密码校验 |
| 续期 | `POST /api/web/auth/{userID}/refresh` | 只使用该账号的 HttpOnly Cookie，兼容原有单账号迁移 |
| 退出 | `POST /api/web/auth/{userID}/logout` | 撤销该账号的续期凭证 |
| 找回密码 | `POST /v1/auth/password-reset/request` | 提交 `email`，统一提示避免泄露账号是否存在；禁用重复请求 |
| 确认重置 | `POST /v1/auth/password-reset/confirm` | 解析已交给 App 的 `reset_uid` / `reset_token`，提交 `uid`、`token`、`new_password`、`confirm_password` |
| 用户协议 / 隐私政策 | 本地原生内容 | 不依赖新接口，品牌名称同步更新 |

仅呈现上述已有能力，不增加第三方登录、短信或验证码入口。UI 使用邮箱字段以符合当前后端的 EmailField，未沿用来源“账号或邮箱”中后端不支持的任意用户名含义。认证沿用原有服务模块，未修改 Python 资金、交易与订单业务。

SMTP 实际投递与邮件 HTTPS 自动唤起不由界面改造自动完成；Universal Links 仍待配置和验收。外部链接需要先由 iOS 路由交给 App，才能打开重置 sheet；限制见 [已知事项](known-issues.md) 和 [TestFlight](testflight.md)。

2026-11-01 已按用户授权在 47.80.22.243（首尔服务器）将持久化的 `SystemSetting.open_registration` 从关闭改为开启，公网匿名状态接口已核对为 true。开关保存在数据库，不通过客户端写死或修改默认策略；当时管理员可在设置中关闭；最新本地源码已按下节收紧为指定账号，尚未部署。操作及最后核对时间见 [运维](operations.md#注册开关) 和 [变更与验收](changes.md)。

## 账户标识与注册权限（2026-11-06，本地）

“我的”头像固定使用已登录邮箱的首字符并大写；绑定、解绑或切换 API 模式不改变账号头像，不读取币安头像。解绑按钮左侧读取 `GET /v1/api/info` 的 `api_key_masked`：最多前 5 字符 + `**` + 后 5 字符，总长 ≤12；短 Key 至少隐藏一个原字符，解密失败仅返回 `**`。响应不返回完整 Key、Secret 或 passphrase，不为展示而验证交易所或修改绑定。旧后端未返回此字段时客户端显示 `**`。

设置中的“开启注册”复用持久化开关接口，后端仅允许有效登录邮箱 `qqqqqq@qq.com` 操作，与 `User.is_admin`、Django staff／superuser 无关；指定账号无需额外管理员标志。GET 的 `is_admin` 在此接口仅表示能否控制注册，匿名及其他账号仍可读开放状态但 POST 返回 403；客户端按该响应展示入口。其他管理员权限不变。源码已推送 GitHub，权限及短 Key 接口字段已随 2026-11-06 [完整同源发布](operations.md#完整同源发布2026-11-06)部署至 **47.80.22.243（首尔服务器）**；UI 需安装新包。未修改持久化注册开关值，公网 QA 读取仍为 open=true／is_admin=false。验证见 [开发](development.md#账户入口与保证金通知2026-11-06本地)。

## 注册前置拦截收紧与联调测试账号（2026-11-29，本地）

主账号 `qqqqqq@qq.com` 在 iOS 设置中已把 `SystemSetting.open_registration` 置为开启（数据库 `1`，公网匿名 `GET /v1/auth/admin-settings` 核对为 `open_registration=true`），但注册页仍可能提示不允许注册。根因：注册页 `LoginView` 原先要求客户端预检 `registration == .open` 才放行提交，而该预检经 `USDTStore.get` 读取，状态获取失败／加载中／作用域取消都会落到非 `.open`，把已经开放的注册在客户端误锁死（设备日志显示切换开关后注册页的状态 GET 未再到达服务端）。服务端 `RegisterSerializer` 始终按 `open_registration` 裁决，是唯一权威。

修复（`frontend/ios-app/TradeTool/Features/Auth/LoginView.swift`）：`canSubmit` 改为仅在客户端确知 `.closed` 时前置禁用；`.loading`／`.unavailable` 一律放行，交服务端裁决。确知关闭仍保留“暂未开放注册”提示与禁用（`WebParityUITests` 既有断言不变），不确定状态不再误锁。属客户端逻辑改动，需安装新包后在真机生效。

公网注册链路已用 iOS 实际调用的路径核对通过：`GET /integrated/v1/auth/admin-settings` 返回 `open_registration=true`；`POST /integrated/api/auth/register`（`account/password/confirm_password/agreed`）返回注册成功并自动登录；`POST /integrated/api/auth/login` 可用同凭证登录。调查期创建的 `probe-*` 临时账号已在服务端删除。

后续 iOS／后端联调统一使用生产测试账号 **`test@qq.com` / `mimashi123`**（47.80.22.243 首尔服务器，user id 13，普通用户无管理权）。该账号为共享联调账号，仅用于功能验证，不承载真实资金或 API 绑定；如需重置由主账号 `qqqqqq@qq.com` 或服务端 shell 处理。

## 验证与维护

`WebParityUITests` 的认证流程使用 DEBUG 无网络页面替身。`--fixture-registration-open` / `--fixture-registration-unavailable` 分别模拟开放和状态读取失败，默认模拟关闭；这些标记不进入 Release。测试使用保留的邮箱 / 密码验证与无效表单，不注册真实账号、不发送真实邮件、不调用交易写接口。界面结果与构建报告记录在 [变更与验收](changes.md)，截图需实际打开检查。

自动化注册输入先切换为明文并核对完整文本，避开系统复杂密码建议打断快速输入的情况，再切回密文检查不一致提示。生产继续保留系统密码自动填充，未禁用后端复杂度校验；该自动化绕过不代表系统密码建议在真机上已专项验收。

图标由内置 imagegen 生成，交付资源保存在工程内。原图仅做发布尺寸缩放；最终生成提示词如下，后续换图时同步更新本节与资源，不依赖个人生成缓存目录。

```text
Use case: logo-brand. Asset type: final iOS app icon for Binance Tools, one single square icon, 1024 by 1024. Create a premium, exceptionally minimal financial tools icon. Full bleed smooth warm gradient background flowing from luminous tangerine orange at upper left through vivid vermilion to deep coral red at lower right. Center a single bold ivory-white abstract geometric mark: an elegant ascending folded ribbon forming a subtle capital B, with two precise negative-space cuts. Flat crisp vector-like silhouette, balanced proportions, large readable at tiny app-icon size, centered with generous optical padding. Understated, refined, precise, modern. Gradient is soft and rich with a restrained diffuse glow; foreground mark has no bulky extrusion. Fill the entire square edge to edge, no rounded outer corners, no frame, no device mockup, no surrounding canvas, no lettering, no words, no numbers, no watermarks.
```
