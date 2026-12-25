import SwiftUI

struct USDTProfileView: View {
  @EnvironmentObject private var store: USDTStore
  @EnvironmentObject private var auth: AuthStore
  @AppStorage(AppAppearance.storageKey) private var appearance: AppAppearance = .defaultValue
  @State private var logout = false
  @State private var more = false
  @State private var binding = false
  @State private var stopLoss = false
  @State private var normalize = false
  @State private var capitalTab: USDTCapitalView.Tab = .move
  @State private var modeConfirm = false
  @State private var collectAccount: JSONValue = .null
  @Environment(\.colorScheme) private var scheme
  private var lead: Bool { store.mode == "lead" }
  var body: some View {
    WebRefreshScrollView {
      VStack(spacing: 16) {
        VStack(alignment: .leading, spacing: 0) {
          HStack(alignment: .center, spacing: 8) {
            RoundedRectangle(cornerRadius: 14).fill(WebTheme.gradient).overlay {
              Text(String((auth.session?.user.email ?? "").prefix(1)).uppercased())
                .font(.system(size: 20, weight: .bold)).foregroundStyle(.black)
            }.frame(width: 48, height: 48)
              .accessibilityLabel("账号头像").accessibilityIdentifier("profile.avatar")
              .accessibilityValue(String((auth.session?.user.email ?? "").prefix(1)).uppercased())
            if store.isBound {
              VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 6) {
                  Text(store.binding.value("alias", fallback: store.profile.value("display_name")))
                    .font(.system(size: 16, weight: .bold)).lineLimit(1).layoutPriority(1)
                  Text(collectAccount.value("account_type") == "master" ? "主账户"
                    : collectAccount.value("account_type") == "sub" ? "子账户" : "同步中")
                    .font(.system(size: 11, weight: .semibold)).foregroundStyle(WebTheme.brand)
                    .padding(.horizontal, 6).padding(.vertical, 3)
                    .background(WebTheme.brand.opacity(0.1), in: Capsule()).fixedSize()
                    .accessibilityIdentifier("profile.accountType")
                }.frame(minHeight: 20)
                HStack(spacing: 8) {
                  Text(store.binding.value("api_key_masked", fallback: "**"))
                    .font(.system(size: 12, design: .monospaced)).foregroundStyle(WebTheme.secondary)
                    .lineLimit(1).accessibilityIdentifier("profile.apiKeyLabel")
                  Button("解除 API 绑定") { binding = true }.font(.system(size: 12)).underline()
                    .foregroundStyle(WebTheme.danger)
                }.frame(height: 28)
              }
            }
            if !store.isBound {
              Button { binding = true } label: {
                WebLabel("请先绑定 API", "link")
                  .font(.system(size: 12, weight: .medium)).foregroundStyle(WebTheme.danger)
                  .padding(.horizontal, 12).frame(height: 36).lineLimit(1)
                  .background(WebTheme.danger.opacity(0.12), in: RoundedRectangle(cornerRadius: 8))
                  .contentShape(RoundedRectangle(cornerRadius: 8))
              }.buttonStyle(.plain).accessibilityIdentifier("profile.bind")
            }
            Spacer(minLength: 4)
          }.padding(.bottom, 12)
          Rectangle().fill(accountBorder.opacity(0.5)).frame(height: 1).padding(.bottom, 4)
          HStack(alignment: .top, spacing: 8) {
            VStack(alignment: .leading, spacing: 4) {
              Text(lead ? "带单组合可用余额 (USDT)" : "合约余额 (USDT)")
                .font(.system(size: 14, weight: .medium)).foregroundStyle(WebTheme.secondary)
              Text(balance("balance")).font(.system(size: 36, weight: .bold)).tracking(-0.9)
                .frame(height: 40).foregroundStyle(scheme == .dark ? WebTheme.brand : WebTheme.text)
                .lineLimit(1).minimumScaleFactor(0.6)
            }.frame(maxWidth: .infinity, alignment: .leading)
            Button {
              Task { await store.refresh(freshBalance: true) }
            } label: {
              HStack(spacing: 4) {
                if store.isLoading { ProgressView().controlSize(.mini) }
                else { WebIcon("refresh-cw", size: 14) }
                Text("刷新").underline()
              }.font(.system(size: 12)).foregroundStyle(WebTheme.secondary)
                .frame(minWidth: 60, minHeight: 44).contentShape(Rectangle())
            }.buttonStyle(.plain).disabled(store.isLoading)
              .accessibilityIdentifier("profile.refreshBalance").accessibilityLabel("刷新合约余额")
          }
          if !lead {
            HStack(alignment: .bottom, spacing: 16) {
              VStack(alignment: .leading, spacing: 6) {
                wallet("资金", "funding_balance")
                wallet("现货", "spot_balance")
              }
              Spacer(minLength: 0)
              Button {
                capitalTab = .move
                normalize = true
              } label: {
                WebLabel("归集余额", "wallet.bifold")
              }.buttonStyle(WebButtonStyle(height: 36, fontSize: 12)).frame(width: 104)
                .accessibilityIdentifier("profile.collectBalance").disabled(!store.isBound)
            }.padding(.top, 18)
          }
          if lead {
            Text("组合充值、转出请在币安「我的带单」页面操作。此处止损额度仅用于带单交易。").font(.system(size: 12)).foregroundStyle(
              WebTheme.secondary
            ).lineSpacing(4).padding(.top, 16)
          }
        }.padding(.horizontal, 20).padding(.vertical, 16)
          .background(accountBackground, in: RoundedRectangle(cornerRadius: 16)).overlay
        {
          RoundedRectangle(cornerRadius: 16).stroke(accountBorder, lineWidth: 1)
        }.shadow(color: scheme == .dark ? .clear : .black.opacity(0.1), radius: 3, y: 3)
        VStack(spacing: 0) {
          Button {
            stopLoss = true
          } label: {
            menuRow(
              "止损额设置", "chart.line.uptrend.xyaxis",
              value: "\(DisplayNumber.text(store.riskAmount)) USDT", amount: true)
          }
          separator
          NavigationLink {
            USDTStrategiesView()
          } label: {
            menuRow("止盈止损策略", "target")
          }
          separator
          Button {
            more.toggle()
          } label: {
            menuRow("更多功能", "doc.text", arrow: more ? "chevron.up" : "chevron.down")
          }
          if more {
            NavigationLink {
              USDTRecordsView(kind: .operations)
            } label: {
              menuRow("日志", "clock.arrow.circlepath", small: true)
            }
            NavigationLink {
              USDTCommandsView()
            } label: {
              menuRow("交易命令", "clock", small: true)
            }
          }
          separator
          HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 14).fill(WebTheme.brand.opacity(scheme == .dark ? 0.1 : 0.15))
              .frame(width: 40, height: 40).overlay {
                WebIcon(appearance == .dark ? "moon" : "sun", size: 20).foregroundStyle(WebTheme.brand)
              }
            Text("颜色模式").font(.system(size: 16, weight: .medium))
            Spacer(minLength: 0)
            Text(appearance == .dark ? "深色" : "浅色").font(.system(size: 14, weight: .medium))
              .foregroundStyle(WebTheme.secondary)
            Toggle("颜色模式", isOn: Binding(
              get: { appearance == .dark }, set: { appearance = $0 ? .dark : .light }
            )).labelsHidden().toggleStyle(AccountSwitchStyle(label: "切换颜色模式"))
              .accessibilityLabel("切换颜色模式").accessibilityValue(appearance == .dark ? "深色" : "浅色")
              .accessibilityIdentifier("profile.appearance")
          }.padding(.horizontal, 16).padding(.vertical, 12)
          separator
          NavigationLink {
            USDTSettingsView()
          } label: {
            menuRow("设置", "gearshape")
          }
          separator
          Button {
            modeConfirm = true
          } label: {
            menuRow(lead ? "切换合约模式" : "切换带单模式",
              lead ? "chart-candlestick" : "person.2.wave.2.fill",
              iconColor: WebTheme.brand)
          }.accessibilityIdentifier("profile.switchMode")
            .accessibilityLabel(lead ? "切换合约模式" : "切换带单模式")
        }.background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 16)).overlay {
          RoundedRectangle(cornerRadius: 16).stroke(WebTheme.border, lineWidth: 1)
        }.clipShape(RoundedRectangle(cornerRadius: 16)).shadow(
          color: scheme == .dark ? .clear : .black.opacity(0.1), radius: 3, y: 3)
        USDTNotice(text: store.notice)
        SavedLoginAccounts()
        Text("版本号：\(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "--")")
          .font(.system(size: 12)).foregroundStyle(WebTheme.muted).frame(maxWidth: .infinity)
        Button {
          logout = true
        } label: {
          Text("退出登录").font(.system(size: 16, weight: .medium))
            .foregroundStyle(WebTheme.danger)
            .frame(maxWidth: .infinity, minHeight: 48)
            .background(WebTheme.danger.opacity(0.12), in: RoundedRectangle(cornerRadius: 10))
            .contentShape(RoundedRectangle(cornerRadius: 10))
        }.buttonStyle(.plain).accessibilityIdentifier("profile.logout")
      }.padding(.horizontal, 16).padding(.top, 8).padding(.bottom, 32).frame(maxWidth: 448).frame(
        maxWidth: .infinity)
    }.scrollIndicators(.hidden).usdtPage("我的")
      .task(id: store.scope) {
        await store.refresh(freshBalance: true)
        collectAccount = (try? await store.get("/v1/account/capital-collect-account")) ?? .null
      }.webRefreshable { await store.refresh(freshBalance: true) }
      .webModal(isPresented: $binding, motion: .fade) { USDTBindingView() }
      .largeTradingSheet(isPresented: $stopLoss, background: WebTheme.surface, showsDragIndicator: false) { USDTStopLossView() }
      .largeTradingSheet(isPresented: $normalize, background: WebTheme.page) { USDTCapitalView(initialTab: capitalTab) }
      .webModal(isPresented: $logout) {
        WebModal(title: "确认退出登录") {
          Text("确认要退出登录吗？").foregroundStyle(WebTheme.secondary)
          HStack(spacing: 12) {
            Button("取消") { logout = false }.buttonStyle(
              WebButtonStyle(kind: .secondary, radius: 14))
            Button("确认") {
              logout = false
              auth.logout()
            }.buttonStyle(WebButtonStyle(radius: 14))
          }
        }
      }
      .webModal(isPresented: $modeConfirm) {
        WebModal(title: lead ? "切换合约模式" : "切换带单模式") {
          Text("切换后显示该账户的余额和订单，当前持仓及保护继续运行。").foregroundStyle(WebTheme.secondary)
          HStack(spacing: 12) {
            Button("取消") { modeConfirm = false }.buttonStyle(WebButtonStyle(kind: .secondary))
            Button("确认切换") {
              modeConfirm = false
              store.switchMode(lead ? "ordinary" : "lead")
            }.buttonStyle(WebButtonStyle())
          }
        }
      }
  }
  private var separator: some View {
    Rectangle().fill(WebTheme.border).frame(height: 1).padding(.horizontal, 16)
  }
  private var accountBorder: Color {
    if scheme == .dark { return WebTheme.brand.opacity(0.2) }
    if lead { return Color(red: 169 / 255, green: 218 / 255, blue: 247 / 255) }
    return Color(red: 246 / 255, green: 220 / 255, blue: 128 / 255)
  }
  private var accountBackground: LinearGradient {
    LinearGradient(
      colors: scheme == .dark
        ? [WebTheme.brand.opacity(0.10), WebTheme.brand.opacity(0.18)]
        : lead ? [
          Color(red: 235 / 255, green: 247 / 255, blue: 254 / 255),
          Color(red: 210 / 255, green: 237 / 255, blue: 252 / 255),
        ] : [
          Color(red: 255 / 255, green: 248 / 255, blue: 214 / 255),
          Color(red: 255 / 255, green: 238 / 255, blue: 168 / 255),
        ], startPoint: .topLeading, endPoint: .bottomTrailing)
  }
  private func balance(_ key: String) -> String {
    guard let amount = store.account[key]?.decimal else { return "--" }
    return DisplayNumber.text(amount)
  }
  private func wallet(_ title: String, _ key: String) -> some View {
    HStack(spacing: 8) {
      Text(title).foregroundStyle(WebTheme.secondary).frame(width: 28, alignment: .leading)
      Text("\(balance(key)) USDT").fontWeight(.semibold)
    }.font(.system(size: 12))
  }
  private var total: Decimal {
    ["balance", "spot_balance", "funding_balance"].reduce(Decimal.zero) {
      $0 + (store.account[$1]?.decimal ?? 0)
    }
  }
  private func menuRow(
    _ title: String, _ icon: String, value: String = "", amount: Bool = false, small: Bool = false,
    arrow: String = "chevron.right", iconColor: Color? = nil
  ) -> some View {
    HStack(spacing: 12) {
      RoundedRectangle(cornerRadius: small ? 10 : 14).fill(
        small
          ? WebTheme.secondary.opacity(0.1) : (iconColor ?? WebTheme.brand).opacity(scheme == .dark ? 0.1 : 0.15)
      ).frame(width: small ? 32 : 40, height: small ? 32 : 40).overlay {
        WebIcon(icon, size: small ? 16 : 20).foregroundStyle(
          small ? WebTheme.secondary : (iconColor ?? WebTheme.brand))
      }
      Text(title).font(.system(size: small ? 14 : 16, weight: small ? .regular : .medium))
        .foregroundStyle(small ? WebTheme.secondary : WebTheme.text)
      Spacer(minLength: 0)
      if !value.isEmpty {
        Text(value).font(.system(size: amount ? 14 : 12, weight: amount ? .bold : .medium))
          .foregroundStyle(
            amount ? (scheme == .dark ? WebTheme.brand : WebTheme.text) : WebTheme.muted
          ).lineLimit(1)
      }
      WebIcon(arrow, size: small ? 16 : 18).foregroundStyle(WebTheme.muted)
    }.padding(.vertical, small ? 12 : 16).padding(.leading, small ? 28 : 16).padding(.trailing, 16)
      .contentShape(Rectangle())
  }
}

struct USDTBindingView: View {
  @EnvironmentObject private var store: USDTStore
  @State private var apiKey = ""
  @State private var secret = ""
  @State private var alias = ""
  @State private var notice = ""
  @State private var busy = false
  @State private var unbind = false
  var body: some View {
    WebModal(title: store.isBound ? "API管理" : "绑定API") {
      if store.mode == "lead" {
        USDTNotice(text: "请在币安「合约跟单 → 我的带单 → 对应组合 → API」创建专用 Key，开启合约交易并设置 IP 白名单。")
      }
      if store.isBound {
        VStack(spacing: 6) {
          USDTMetric(title: "API别名", value: store.binding.value("alias"))
          USDTMetric(title: "连接状态", value: store.binding.value("status") == "1" ? "已连接" : "连接异常")
        }.padding(16).background(WebTheme.input, in: RoundedRectangle(cornerRadius: 14))
        Button("解除 API 绑定") { unbind = true }.buttonStyle(WebButtonStyle(kind: .danger, radius: 14))
          .disabled(busy)
      } else {
        USDTField(
          title: "API Key", text: $apiKey, secure: true, placeholder: "请输入API Key", radius: 14)
        USDTField(
          title: "Secret Key", text: $secret, secure: true, placeholder: "请输入Secret Key", radius: 14
        )
        USDTField(title: "API别名", text: $alias, placeholder: "请输入API别名，便于区分和记忆", radius: 14)
        Button(busy ? "绑定中..." : "确认绑定") { bind() }.buttonStyle(WebButtonStyle(radius: 14))
          .disabled(busy || apiKey.isEmpty || secret.isEmpty || alias.isEmpty)
      }
      USDTNotice(text: notice)
    }.task { await store.refresh() }.onDisappear {
      apiKey = ""
      secret = ""
    }
    .webModal(isPresented: $unbind) {
      WebModal(title: "确认解除绑定") {
        Text("确认解绑当前模式的 API？").foregroundStyle(WebTheme.secondary)
        HStack(spacing: 12) {
          Button("取消") { unbind = false }.buttonStyle(WebButtonStyle(kind: .secondary))
          Button("解除绑定") {
            unbind = false
            busy = true
            Task {
              defer { busy = false }
              do {
                _ = try await store.send("/v1/api/unbind")
                store.invalidate()
                await store.refresh()
                notice = "已解绑"
              } catch { notice = error.localizedDescription }
            }
          }.buttonStyle(WebButtonStyle(kind: .danger))
        }
      }
    }
  }
  private func bind() {
    busy = true
    Task {
      defer {
        busy = false
        apiKey = ""
        secret = ""
      }
      do {
        _ = try await store.send(
          "/v1/api/bind",
          ["api_key": .string(apiKey), "secret_key": .string(secret), "alias": .string(alias)])
        store.invalidate()
        await store.refresh()
        notice = "绑定成功"
      } catch { notice = error.localizedDescription }
    }
  }
}

struct USDTStopLossView: View {
  @EnvironmentObject private var store: USDTStore
  @Environment(\.dismiss) private var dismiss
  @State private var value: JSONValue = .null
  @State private var amount: Decimal = 30
  @State private var loading = true
  @State private var saving = false
  @State private var notice = ""
  @State private var confirm = false
  @State private var cancelPending = false
  @State private var completed: (from: Decimal, to: Decimal)?
  private var minimum: Decimal { value["minimum_amount"]?.decimal ?? 30 }
  private var maximumRaw: Decimal? { value["maximum_amount"]?.decimal }
  private var canUpdate: Bool {
    if let flag = value["can_update"] { return flag.flag }
    return maximumRaw != nil
  }
  private var maximum: Decimal { max(minimum, maximumRaw ?? minimum) }
  private var currentAmount: Decimal { value["current_amount"]?.decimal ?? 0 }
  private var isInitialized: Bool { value["initialized"]?.flag ?? false }
  private var cooldownActive: Bool { value["cooldown_active"]?.flag ?? false }
  private var sliderDisabled: Bool { loading || saving || !canUpdate || maximum <= minimum }
  private var submitDisabled: Bool {
    loading || saving || !canUpdate || target < minimum || target > maximum
      || (isInitialized && target == currentAmount)
  }
  private var sliderRange: ClosedRange<Double> {
    let minVal = NSDecimalNumber(decimal: minimum).doubleValue
    let maxVal = max(minVal + 1, NSDecimalNumber(decimal: maximum).doubleValue)
    return minVal...maxVal
  }
  private var confirmMessage: String {
    if cancelPending { return "确认取消调整止损金额？" }
    if isInitialized && target > currentAmount {
      return "您将调高止损金额由 \(money(currentAmount)) 到 \(money(target)) USDT，确认后立即生效并触发 24 小时调高冷却，是否确认？"
    }
    if isInitialized && target < currentAmount {
      return "您将调低止损金额由 \(money(currentAmount)) 到 \(money(target)) USDT，确认后立即生效，是否确认？"
    }
    return "您将设置止损金额为 \(money(target)) USDT，确认后立即生效且不随账户余额变动，是否确认？"
  }
  var body: some View {
    VStack(spacing: 0) {
      HStack {
        Text("止损设置").font(.system(size: 20, weight: .bold))
        Spacer()
        Button { dismiss() } label: {
          WebIcon("xmark", size: 20).foregroundStyle(WebTheme.muted).frame(width: 44, height: 44)
            .contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityLabel("关闭").disabled(saving)
      }.padding(.horizontal, 24).padding(.top, 12).padding(.bottom, 8)
      ScrollView {
        VStack(alignment: .leading, spacing: 24) {
          VStack(spacing: 12) {
            HStack {
              Text("单笔止损金额").font(.system(size: 14)).foregroundStyle(WebTheme.secondary)
              Spacer()
              Text(canUpdate && maximumRaw != nil ? "\(money(minimum))～\(money(maximum)) USDT" : "最低 \(money(minimum)) USDT")
                .font(.system(size: 13)).foregroundStyle(WebTheme.secondary)
            }
            VStack(alignment: .leading, spacing: 4) {
              HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text("\(money(target)) USDT").font(.system(size: 24, weight: .bold))
                  .accessibilityIdentifier("stop-loss.amount")
                if !loading && target == currentAmount {
                  Text("当前").font(.system(size: 11))
                }
              }.foregroundStyle(WebTheme.brand)
            }.frame(maxWidth: .infinity, alignment: .leading).padding(16).background(
              WebTheme.input, in: RoundedRectangle(cornerRadius: 14))
            Slider(value: Binding(get: { NSDecimalNumber(decimal: min(maximum, max(minimum, amount))).doubleValue },
              set: { amount = Decimal(Int($0.rounded())) }), in: sliderRange, step: 1)
              .tint(WebTheme.brand).disabled(sliderDisabled)
              .accessibilityLabel("单笔止损金额").accessibilityValue("\(money(target)) USDT")
              .accessibilityIdentifier("stop-loss.amount-slider")
            HStack {
              Text("\(money(minimum)) USDT")
              Spacer()
              Text(canUpdate && maximumRaw != nil ? "\(money(maximum)) USDT" : "—")
            }.font(.system(size: 12)).foregroundStyle(WebTheme.muted)
            HStack {
              Text("当前止损额：\(money(currentAmount)) USDT")
              if let futures = value["futures_balance"]?.decimal {
                Text("｜ 合约总权益：\(money(futures)) USDT")
              }
            }.font(.system(size: 12)).foregroundStyle(WebTheme.secondary)
          }
          VStack(alignment: .leading, spacing: 8) {
            Text("1. 止损金额 \(money(minimum))～50 USDT 必定可选；超过 50 USDT 时，最高不超过设置时合约总权益的 20%")
            Text("2. 首次设置不限倍数；后续单次调高不超过当前金额的 2 倍，确认后立即生效并触发 24 小时冷却")
            Text("3. 冷却期内不可再次调高，但可随时调低并立即生效（不解除原冷却）；设定后金额固定")
          }.font(.system(size: 12)).foregroundStyle(WebTheme.muted).lineSpacing(4)
          if cooldownActive {
            TimelineView(.periodic(from: .now, by: 60)) { timeline in
              Text("调高冷却中：还剩 \(cooldownText(at: timeline.date)) 可再次调高，当前仍可立即调低（最低 \(money(minimum)) USDT）")
                .font(.system(size: 13))
            }.foregroundStyle(WebTheme.brand).padding(12).frame(maxWidth: .infinity, alignment: .leading)
              .background(WebTheme.brand.opacity(0.1), in: RoundedRectangle(cornerRadius: 10))
          }
          if let pending = value["pending_amount"], pending != .null {
            HStack {
              TimelineView(.periodic(from: .now, by: 1)) { timeline in
                Text("您已调整止损金额\(money(value["pending_from_amount"]?.decimal ?? 0)) → \(money(pending.decimal ?? 0))，\(countdownText(at: timeline.date))后生效")
                  .font(.system(size: 14))
              }
              Spacer()
              Button("取消") {
                cancelPending = true
                confirm = true
              }.underline()
            }.foregroundStyle(WebTheme.brand).padding(12).background(
              WebTheme.brand.opacity(0.1), in: RoundedRectangle(cornerRadius: 10))
          }
          if let completed {
            HStack {
              Text("您已调整止损金额\(money(completed.from)) → \(money(completed.to))。")
              Spacer()
              Button("知道了") { self.completed = nil }.underline()
            }.font(.system(size: 14)).foregroundStyle(WebTheme.success).padding(12)
              .background(WebTheme.success.opacity(0.1), in: RoundedRectangle(cornerRadius: 10))
          }
          if !loading && !canUpdate, let statusMsg = value["status_message"]?.text, !statusMsg.isEmpty {
            USDTNotice(text: statusMsg)
          }
          USDTNotice(text: notice)
        }.padding(.horizontal, 24).padding(.vertical, 8)
      }.scrollIndicators(.hidden)
    }.frame(maxWidth: 448).frame(maxWidth: .infinity)
    .font(.system(size: 14)).foregroundStyle(WebTheme.text)
    .background(WebTheme.surface.ignoresSafeArea())
    .safeAreaInset(edge: .bottom, spacing: 0) {
      Button(saving ? "提交中..." : "确定") {
        cancelPending = false
        confirm = true
      }.buttonStyle(WebButtonStyle(height: 56, radius: 14, weight: .bold, mutedDisabled: true))
        .disabled(submitDisabled)
        .accessibilityIdentifier("stop-loss.submit")
        .padding(.horizontal, 24).padding(.vertical, 12)
        .frame(maxWidth: 448).frame(maxWidth: .infinity).background(WebTheme.surface)
    }

    .webModalDismissDisabled(saving)
    .task {
      do {
        let response = try await store.get("/v1/account/stop-loss")
        var transaction = Transaction(animation: nil)
        transaction.disablesAnimations = true
        withTransaction(transaction) {
          value = response
          applyLoadedAmount()
          loading = false
        }
      } catch { notice = error.localizedDescription; loading = false }
    }
    .webModal(isPresented: $confirm) {
      WebModal(title: "", overlayOpacity: 0.45, contentSpacing: 24) {
        Text(confirmMessage).font(.system(size: 16)).lineSpacing(4)
        HStack(spacing: 12) {
          Button("取消") { confirm = false }.buttonStyle(WebButtonStyle(kind: .secondary))
          Button("确定") {
            confirm = false
            update(cancel: cancelPending)
          }.buttonStyle(WebButtonStyle())
        }
      }
    }
  }
  private func applyLoadedAmount() {
    let minVal = minimum
    let maxVal = maximum
    let curVal = currentAmount
    amount = canUpdate ? min(maxVal, max(minVal, curVal > 0 ? curVal : minVal)) : minVal
  }
  private func cooldownText(at now: Date) -> String {
    let deadline = WebFormat.date(value.value("cooldown_until"))
    let seconds = max(0, Int(deadline?.timeIntervalSince(now) ?? Double(value["cooldown_seconds"]?.integerValue ?? 0)))
    let days = seconds / 86400
    let hours = (seconds % 86400) / 3600
    let minutes = (days == 0 && hours == 0) ? max(1, (seconds % 3600 + 59) / 60) : (seconds % 3600) / 60
    var parts: [String] = []
    if days > 0 { parts.append("\(days) 天") }
    if hours > 0 { parts.append("\(hours) 小时") }
    if days == 0 && minutes > 0 { parts.append("\(minutes) 分钟") }
    return parts.isEmpty ? "1 分钟" : parts.joined()
  }
  private func countdownText(at now: Date) -> String {
    let deadline = WebFormat.date(value.value("pending_effective_at"))
    let seconds = max(0, Int(deadline?.timeIntervalSince(now) ?? 0))
    return String(format: "%02d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
  }
  private var target: Decimal { amount }
  private func money(_ value: Decimal) -> String {
    WebStopLossAmount.text(value)
  }
  private func update(cancel: Bool) {
    guard !saving else { return }
    saving = true
    Task {
      defer { saving = false }
      do {
        let previous = currentAmount
        value = try await store.send(
          cancel ? "/v1/account/stop-loss/cancel" : "/v1/account/stop-loss",
          cancel ? [:] : ["amount": .string(NSDecimalNumber(decimal: amount).stringValue)])
        await store.refresh()
        applyLoadedAmount()
        if let current = value["current_amount"]?.decimal, previous != current {
          completed = (previous, current)
        }
        notice = ""
      } catch { notice = error.localizedDescription }
    }
  }
}

/// Explicit wallet operations use the same native presentation as the pair picker.
struct USDTCapitalView: View {
  enum Tab: String, CaseIterable {
    case move = "划转", transfer = "转账", records = "记录"
  }
  @Environment(\.dismiss) private var dismiss
  @EnvironmentObject private var store: USDTStore
  @State private var tab: Tab
  @State private var direction = "to_spot"
  @State private var preview: JSONValue = .null
  @State private var busy = false
  @State private var loading = false
  @State private var loadID: UUID?
  @State private var notice = ""
  @State private var requestID = UUID().uuidString
  @State private var legacy = false
  @State private var editor = false
  @State private var submitted = false
  init(initialTab: Tab = .move) { _tab = State(initialValue: initialTab) }
  private var action: String { tab == .transfer ? "transfer" : direction }
  private var pending: Bool { preview.value("status") == "collection_pending" }
  private var completed: Bool { preview.value("reason") == "normalization_completed" }
  private var legacyPending: Bool { pending && preview.value("operation", fallback: "").isEmpty }
  private var tabsLocked: Bool { busy || pending || submitted }
  private var canSubmit: Bool {
    tab != .records && !busy && !loading && (pending || preview.value("status") == "normalization_required")
      && preview.value("operation") == action
  }
  private var requestStorageKey: String { "capital.request.\(store.scope).\(action)" }

  var body: some View {
    VStack(spacing: 0) {
      HStack {
        Text("归集资金").font(.system(size: 20, weight: .bold))
        Spacer()
        Button { dismiss() } label: {
          Image(systemName: "xmark").font(.system(size: 18, weight: .medium))
            .frame(width: 44, height: 44).contentShape(Rectangle())
        }.buttonStyle(.plain).disabled(busy).accessibilityLabel("关闭")
          .accessibilityIdentifier("capital.close")
      }.padding(.horizontal, 20).padding(.top, 12)
      tabs
      if tab == .records {
        USDTRecordsView(kind: .transfers, embedded: true)
      } else {
        walletContent
      }
    }.foregroundStyle(WebTheme.text).background(WebTheme.page.ignoresSafeArea())
      .safeAreaInset(edge: .bottom, spacing: 0) {
        if tab != .records { walletFooter }
      }
      .webModalDismissDisabled(busy)
      .task(id: tab == .records ? "records" : action) {
        if tab != .records { await load() }
      }
      .onChange(of: store.scope) { _, _ in dismiss() }
      .webModal(isPresented: $editor) {
        USDTCollectAccountView(initialData: .object([
          "account_type": preview["account_type"] ?? .null,
          "capital_collect_address": preview["destination_address"] ?? .null,
          "capital_collect_network": preview["destination_network"] ?? .null,
        ]))
      }
      .onChange(of: editor) { _, shown in if !shown { Task { await load() } } }
      .webModal(isPresented: $legacy) { USDTLegacyCapitalView() }
      .onChange(of: legacy) { _, shown in if !shown { Task { await load() } } }
  }
  private var tabs: some View {
    TradingSegmentedControl(titles: Tab.allCases.map(\.rawValue), selection: Binding(
      get: { Tab.allCases.firstIndex(of: tab) ?? 0 },
      set: { index in
        guard Tab.allCases.indices.contains(index) else { return }
        selectTab(Tab.allCases[index])
      }))
      .frame(height: 44).padding(4)
      .padding(.horizontal, 20).padding(.vertical, 12)
      .disabled(tabsLocked)
  }
  private var walletContent: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 20) {
        if tab == .move {
          VStack(alignment: .leading, spacing: 10) {
            HStack {
              Text("划转账户").font(.system(size: 13, weight: .medium)).foregroundStyle(WebTheme.secondary)
              Spacer()
              refreshButton
            }
            transferRouteCard
          }
          transferAmountCard
        } else {
          VStack(spacing: 18) {
            moneyRow("现货账户", key: "spot_available")
            moneyRow("本次转出金额", key: "operation_amount", emphasis: true)
          }.padding(20).background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 16))
          VStack(alignment: .leading, spacing: 12) {
            HStack {
              Text("收款账号").font(.system(size: 15, weight: .semibold))
              Spacer()
              if preview.value("account_type") == "master" && !preview.value("destination_address", fallback: "").isEmpty {
                Button("管理") { editor = true }.font(.system(size: 14, weight: .medium))
                  .frame(minWidth: 44, minHeight: 44).disabled(busy || pending || submitted)
                  .accessibilityIdentifier("collection.manageAccount")
              }
            }
            if preview.value("account_type") == "master" && preview.value("destination_address", fallback: "").isEmpty {
              Button { editor = true } label: {
                VStack(spacing: 12) {
                  Image(systemName: "plus").font(.system(size: 22, weight: .medium))
                    .frame(width: 48, height: 48)
                    .foregroundStyle(Color.black)
                    .background(WebTheme.brand, in: RoundedRectangle(cornerRadius: 12))
                  Text("添加收款账号").font(.system(size: 15, weight: .medium))
                  Text("设置收款网络与地址").font(.system(size: 13)).foregroundStyle(WebTheme.secondary)
                }.foregroundStyle(WebTheme.text).frame(maxWidth: .infinity).padding(.vertical, 24)
                  .background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 16))
                  .overlay { RoundedRectangle(cornerRadius: 16).stroke(WebTheme.border, style: StrokeStyle(lineWidth: 1, dash: [6, 4])) }
                  .contentShape(RoundedRectangle(cornerRadius: 16))
              }.buttonStyle(.plain).disabled(busy || pending || submitted)
                .accessibilityIdentifier("collection.addAccount")
            } else {
              USDTCollectionAccountCard(data: preview == .null ? .null : .object([
                "account_type": preview["account_type"] ?? .null,
                "capital_collect_address": preview["destination_address"] ?? .null,
                "capital_collect_network": preview["destination_network"] ?? .null,
              ]))
            }
          }
          Text("转出金额按现货可用余额计算。子账户转至所属主账户；主账户按已设置的链和地址转出，以交易所最终回执为准。")
            .font(.system(size: 13)).foregroundStyle(WebTheme.secondary).lineSpacing(5)
        }
        if busy || loading { HStack(spacing: 8) { ProgressView(); Text(busy ? "正在提交，请稍候…" : "正在读取资金状态…") }.font(.system(size: 13)).foregroundStyle(WebTheme.secondary) }
        if completed { Label("本次操作已完成", systemImage: "checkmark.circle.fill").foregroundStyle(WebTheme.success).font(.system(size: 15, weight: .semibold)).accessibilityIdentifier("capital.completed") }
        if tab == .transfer && !notice.isEmpty {
          Text(notice).font(.system(size: 13)).foregroundStyle(WebTheme.danger)
            .lineSpacing(5).accessibilityIdentifier("capital.notice")
        }
        if tab == .transfer && !busy && !loading && preview.value("status") == "ready" && !completed {
          Text("暂无可转出的现货资金")
            .font(.system(size: 14)).foregroundStyle(WebTheme.muted)
        }
      }.padding(20)
    }.scrollIndicators(.hidden)
  }
  private var walletFooter: some View {
    VStack(spacing: 12) {
      if tab == .move {
        Text(futuresCapLabel)
          .font(.system(size: 13)).foregroundStyle(WebTheme.secondary)
          .frame(maxWidth: .infinity, alignment: .center)
          .accessibilityIdentifier("capital.futuresCap")
      }
      Button(busy ? "处理中…" : completed ? "完成" : legacyPending ? "核对之前的归集" : pending ? "核对 / 继续原操作" : tab == .transfer ? "转账" : "确认划转") {
        if completed { dismiss() } else if legacyPending { legacy = true } else { Task { await execute() } }
      }.buttonStyle(WebButtonStyle(height: 48, radius: 12)).disabled(busy || loading || (!completed && !legacyPending && !canSubmit))
        .accessibilityIdentifier("capital.submit")
    }.padding(.horizontal, 20).padding(.top, 12).padding(.bottom, 8).background(WebTheme.page)
  }
  private var refreshButton: some View {
    Button("刷新") { Task { await load() } }
      .font(.system(size: 12, weight: .medium)).foregroundStyle(WebTheme.secondary)
      .frame(minWidth: 44, minHeight: 32).contentShape(Rectangle())
      .disabled(busy || loading || pending || submitted)
      .accessibilityLabel("刷新金额").accessibilityIdentifier("capital.refresh")
  }
  private var sourceName: String {
    direction == "to_spot" ? "合约、资金" : direction == "funding_to_futures" ? "资金" : "现货"
  }
  private var destinationName: String { direction == "to_spot" ? "现货" : "合约" }
  private var sourceBalance: String {
    if direction == "to_spot" {
      guard let futures = preview["futures_balance"]?.decimal,
        let funding = preview["funding_available"]?.decimal else { return "--" }
      return NSDecimalNumber(decimal: futures + funding).stringValue
    }
    return preview.value(direction == "funding_to_futures" ? "funding_available" : "spot_available")
  }
  private var destinationBalance: String {
    preview.value(direction == "to_spot" ? "spot_available" : "futures_balance")
  }
  private var futuresCapLabel: String {
    let amount = preview["maximum_futures_balance"]?.decimal ?? Decimal(5000)
    return "合约资金上限 \(NSDecimalNumber(decimal: amount).stringValue) USDT"
  }
  private var unavailableReason: String? {
    guard !loading, !busy, !completed else { return nil }
    if !notice.isEmpty { return notice }
    if preview == .null { return nil }
    guard !pending, !completed else { return nil }
    if preview.value("status") == "blocked" { return "当前账户状态不支持划转，请刷新后重试。" }
    guard preview.value("operation") == direction,
      let amount = preview["operation_amount"]?.decimal else { return "暂时无法读取资金状态，请刷新后重试。" }
    guard amount <= 0 else { return nil }
    if direction != "to_spot",
      let maximum = preview["maximum_futures_balance"]?.decimal,
      let futures = preview["futures_balance"]?.decimal, futures >= maximum {
      return "合约余额已达到保留上限，无需转入。"
    }
    if direction == "to_spot" { return "合约余额未超过保留上限，资金账户暂无可划转余额。" }
    return "\(sourceName)账户暂无可划转余额。"
  }
  private var transferRouteCard: some View {
    VStack(alignment: .leading, spacing: 12) {
      Menu {
        Picker("划转方向", selection: $direction) {
          Text("合约、资金 → 现货").tag("to_spot")
          Text("资金 → 合约").tag("funding_to_futures")
          Text("现货 → 合约").tag("spot_to_futures")
        }
      } label: {
        HStack(spacing: 12) {
          HStack(spacing: 6) {
            Text(sourceName).accessibilityIdentifier("capital.route.sourceName")
            Image(systemName: "chevron.down").font(.system(size: 11, weight: .semibold))
              .foregroundStyle(WebTheme.muted)
          }.font(.system(size: 16, weight: .medium))
          Spacer(minLength: 8)
          routeBalance(sourceBalance, identifier: "capital.route.sourceBalance")
        }.foregroundStyle(WebTheme.text).frame(minHeight: 44).contentShape(Rectangle())
      }.buttonStyle(.plain).disabled(busy || pending || submitted)
        .accessibilityIdentifier("capital.direction").accessibilityLabel("划转方向")
        .accessibilityValue("\(sourceName) → \(destinationName)")
        .transaction { $0.animation = nil }
      HStack(spacing: 10) {
        Image(systemName: "arrow.down").font(.system(size: 16, weight: .medium))
          .frame(width: 30, height: 30)
          .foregroundStyle(WebTheme.secondary)
          .background(WebTheme.input, in: Circle())
        Text("划转").font(.system(size: 13)).foregroundStyle(WebTheme.secondary)
      }.accessibilityHidden(true)
      HStack(spacing: 12) {
        Text(destinationName).font(.system(size: 16, weight: .medium))
          .accessibilityIdentifier("capital.route.destinationName")
        Spacer(minLength: 8)
        routeBalance(destinationBalance, identifier: "capital.route.destinationBalance",
          isFutures: direction != "to_spot")
      }.frame(minHeight: 44)
    }.padding(20).background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 16))
      .overlay { RoundedRectangle(cornerRadius: 16).stroke(WebTheme.border, lineWidth: 1) }
  }
  private func routeBalance(_ value: String, identifier: String, isFutures: Bool = false) -> some View {
    HStack(alignment: .firstTextBaseline, spacing: 5) {
      Text(formatted(value)).font(.system(size: 17, weight: .semibold)).monospacedDigit()
        .accessibilityIdentifier(isFutures ? "capital.futuresBalance" : identifier + ".amount")
      Text("USDT").font(.system(size: 11, weight: .medium)).foregroundStyle(WebTheme.muted)
    }.lineLimit(1).minimumScaleFactor(0.65)
      .accessibilityElement(children: .contain).accessibilityIdentifier(identifier)
      .accessibilityValue(formatted(value) + " USDT")
  }
  private var transferAmountCard: some View {
    VStack(alignment: .leading, spacing: 14) {
      Text(unavailableReason == nil ? "划转金额" : "不可划转")
        .font(.system(size: 14, weight: .medium)).foregroundStyle(WebTheme.secondary)
      if let reason = unavailableReason {
        Text(reason).font(.system(size: 14)).foregroundStyle(WebTheme.danger)
          .lineSpacing(5).fixedSize(horizontal: false, vertical: true)
          .accessibilityIdentifier("capital.unavailableReason")
      } else {
        HStack(alignment: .firstTextBaseline, spacing: 7) {
          Text(formatted(preview.value(legacyPending ? "transfer_amount" : "operation_amount")))
            .font(.system(size: 36, weight: .semibold)).monospacedDigit()
            .lineLimit(1).minimumScaleFactor(0.6).accessibilityIdentifier("capital.amount")
          Text("USDT").font(.system(size: 14, weight: .medium)).foregroundStyle(WebTheme.secondary)
        }
      }
    }.frame(maxWidth: .infinity, alignment: .leading).padding(20)
      .background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 16))
      .overlay { RoundedRectangle(cornerRadius: 16).stroke(WebTheme.border, lineWidth: 1) }
  }
  private func moneyRow(_ label: String, key: String, emphasis: Bool = false) -> some View {
    moneyRow(label, value: preview.value(key), emphasis: emphasis)
  }
  private func moneyRow(_ label: String, value: String, emphasis: Bool = false) -> some View {
    HStack(alignment: .firstTextBaseline, spacing: 12) {
      Text(label).font(.system(size: 13)).foregroundStyle(WebTheme.secondary).fixedSize(horizontal: false, vertical: true)
      Spacer(minLength: 0)
      Text(formatted(value) + " USDT").font(.system(size: emphasis ? 20 : 14, weight: emphasis ? .bold : .medium))
        .monospacedDigit().multilineTextAlignment(.trailing).foregroundStyle(emphasis ? WebTheme.text : WebTheme.secondary)
    }.accessibilityElement(children: .combine)
  }
  private func formatted(_ value: String) -> String {
    guard let amount = Decimal(string: value) else { return "--" }
    return DisplayNumber.text(amount)
  }
  private func selectTab(_ item: Tab) {
    guard !tabsLocked, item != tab else { return }
    tab = item
    loadID = nil
    loading = false
    preview = .null
    notice = ""
  }
  private func apply(_ result: JSONValue) {
    preview = .object(preview.fields.merging(result.fields) { _, new in new })
    if result.value("status") == "collection_pending" {
      let operation = result.value("operation", fallback: "")
      if operation == "transfer" { tab = .transfer }
      else if ["to_spot", "funding_to_futures", "spot_to_futures"].contains(operation) {
        direction = operation
        tab = .move
      }
    }
    notice = result.value("message", fallback: result.value("collection_error", fallback: ""))
    if result["plan_changed"]?.flag == true { notice = "余额或收款设置已变化，请核对最新金额后再次确认。" }
  }
  private func load() async {
    guard !busy, tab != .records, !Task.isCancelled else { return }
    let scope = store.scope
    let requestedTab = tab
    let requestedAction = action
    let request = UUID()
    loadID = request
    loading = true
    if preview.value("operation") != requestedAction { preview = .null }
    notice = ""
    defer {
      if loadID == request {
        loading = false
        loadID = nil
      }
    }
    do {
      let result = try await store.send("/v1/trade/capital/wallet/precheck", ["action": .string(requestedAction)])
      guard !Task.isCancelled, loadID == request, scope == store.scope,
        requestedTab == tab, requestedAction == action else { return }
      apply(result)
      requestID = UserDefaults.standard.string(forKey: requestStorageKey) ?? UUID().uuidString
    } catch is CancellationError { } catch {
      guard !Task.isCancelled, loadID == request, scope == store.scope,
        requestedTab == tab, requestedAction == action else { return }
      notice = error.localizedDescription
    }
  }
  private func execute() async {
    guard canSubmit else { return }
    let scope = store.scope
    let storageKey = requestStorageKey
    busy = true
    submitted = true
    UserDefaults.standard.set(requestID, forKey: storageKey)
    defer { if scope == store.scope { busy = false } }
    var payload: [String: JSONValue] = ["action": .string(action), "request_id": .string(requestID),
      "expected_plan": preview["plan_token"] ?? .string("")]
    if pending { payload["collection_id"] = preview["collection_id"] }
    do {
      let result = try await store.send("/v1/trade/capital/wallet/execute", payload)
      guard scope == store.scope else { return }
      apply(result)
      if result.value("status") != "collection_pending" {
        submitted = false
        UserDefaults.standard.removeObject(forKey: storageKey)
        requestID = UUID().uuidString
      }
      await store.refresh()
    } catch {
      if scope == store.scope { notice = error.localizedDescription + "。请核对原操作结果后重试。" }
    }
  }
}

struct USDTCollectionAccountCard: View {
  let data: JSONValue
  private var address: String { data.value("capital_collect_address", fallback: "") }
  static func masked(_ address: String) -> String {
    guard address.count > 12 else { return address.isEmpty ? "未设置收款账号" : String(address.prefix(2)) + "••••" + String(address.suffix(2)) }
    return String(address.prefix(6)) + "••••••" + String(address.suffix(4))
  }
  var body: some View {
    HStack(alignment: .top, spacing: 12) {
      Image(systemName: "building.columns").font(.system(size: 20)).foregroundStyle(WebTheme.brand)
        .frame(width: 40, height: 40).background(WebTheme.brand.opacity(0.1), in: RoundedRectangle(cornerRadius: 12))
      VStack(alignment: .leading, spacing: 8) {
        if data == .null || data.fields.isEmpty {
          Text("正在读取收款账号…").font(.system(size: 14)).foregroundStyle(WebTheme.secondary)
        } else if data.value("account_type") == "sub" {
          Text("所属主账户").font(.system(size: 15, weight: .semibold))
          Text("币安站内 · 自动识别所属账号").font(.system(size: 13)).foregroundStyle(WebTheme.secondary)
        } else if data.value("account_type") != "master" {
          Text("暂无法读取收款账号").font(.system(size: 14)).foregroundStyle(WebTheme.secondary)
          Text("请刷新资金状态后重试").font(.system(size: 13)).foregroundStyle(WebTheme.muted)
        } else {
          Text(address.isEmpty ? "收款账号" : data.value("capital_collect_network", fallback: "--") + " · USDT")
            .font(.system(size: 15, weight: .semibold))
          Text(Self.masked(address)).font(.system(size: 14, design: .monospaced)).foregroundStyle(WebTheme.secondary)
            .textSelection(.disabled).lineLimit(1).minimumScaleFactor(0.7)
        }
      }.frame(maxWidth: .infinity, alignment: .leading)
    }.padding(16).background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 16))
      .overlay { RoundedRectangle(cornerRadius: 16).stroke(WebTheme.border, lineWidth: 1) }
      .accessibilityElement(children: .combine).accessibilityIdentifier("collection.account")
  }
}

struct USDTLegacyCapitalView: View {
  @Environment(\.webDismiss) private var dismiss
  @EnvironmentObject private var store: USDTStore
  @State private var notice = ""
  @State private var preview: JSONValue = .null
  @State private var confirm = false
  @State private var busy = false
  @State private var followup: Task<Void, Never>?
  var body: some View {
    WebFinanceModal(title: capitalTitle) {
      if !capitalExplanation.isEmpty {
        Text(capitalExplanation).font(.system(size: 14)).foregroundStyle(WebTheme.secondary)
          .lineSpacing(6)
      }
      if ["normalization_required", "collection_pending", "shortfall", "ready"].contains(
        preview.value("status"))
      {
        VStack(spacing: 0) {
          WebFinanceRow(
            label: "开仓最低线",
            value: amount(
              preview.value("minimum_open_balance", fallback: preview.value("refill_trigger"))))
          WebFinanceRow(
            label: "合约最高保留",
            value: amount(
              preview.value(
                "maximum_futures_balance",
                fallback: preview.value("upper_limit", fallback: preview.value("target")))))
          if preview["futures_balance"] != nil {
            WebFinanceRow(label: "合约余额", value: amount(preview.value("futures_balance")))
          }
          ForEach(
            [
              ("资金 → 合约", "funding_to_futures"), ("现货 → 合约", "spot_to_futures"),
              ("合约 → 现货", "futures_collect"), ("资金 → 现货", "funding_collect"),
              ("现货 → 主账户", "transfer_amount"),
            ], id: \.0
          ) { label, key in
            if (collection[key]?.decimal ?? 0) > 0 {
              WebFinanceRow(
                label: label, value: amount(collection.value(key)),
                color: key == "transfer_amount" ? WebTheme.brand : .white)
            }
          }
          if !collection.value("destination_address", fallback: "").isEmpty {
            WebFinanceRow(
              label: "目标 Spot 地址",
              value: collection.value("destination_address") + " ("
                + collection.value("destination_network") + ")")
          }
          if preview.value("status") == "shortfall" {
            WebFinanceRow(label: "账户总余额", value: amount(preview.value("account_total")))
            WebFinanceRow(
              label: "至少补充", value: amount(preview.value("minimum_topup")), color: WebTheme.danger)
            WebFinanceRow(
              label: "最多补充", value: amount(preview.value("maximum_topup")), color: WebTheme.brand)
          }
        }.overlay(alignment: .top) { Rectangle().fill(.white.opacity(0.1)).frame(height: 1) }
      }
      if preview.value("status") == "normalization_required" {
        Text("确认后按上方计划保留合约资金，将超额部分转出；合约不足保留上限时，先从其他钱包补足。结果未确认前不会重复转账。").font(.system(size: 12))
          .foregroundStyle(WebTheme.secondary).lineSpacing(5)
      }
      if pendingID != nil {
        Text(collection.value("collection_error", fallback: "交易所划转结果正在确认，可重新确认结果。归集确认不影响开仓判定。"))
          .font(.system(size: 12)).foregroundStyle(WebTheme.brand).lineSpacing(5)
      }
      USDTNotice(text: notice)
      HStack(spacing: 12) {
        Button(canNormalize ? "取消" : "知道了") { dismiss() }.buttonStyle(
          WebButtonStyle(kind: .secondary))
        if canNormalize {
          Button(busy ? "处理中..." : pendingID != nil ? "重新确认结果" : "确认调整") { confirm = true }
            .buttonStyle(WebButtonStyle()).disabled(busy)
        }
      }.padding(.top, 4)
    }.task { loadPreview() }.onDisappear {
      followup?.cancel()
      followup = nil
    }
    .onChange(of: store.scope) { _, _ in
      followup?.cancel()
      followup = nil
      preview = .null
      busy = false
    }
    .webModal(isPresented: $confirm) {
      WebModal(title: "确认资金整理") {
        Text("请确认金额、网络与目标地址。").foregroundStyle(WebTheme.secondary)
        USDTMetric(
          title: "金额（USDT）",
          value: DisplayNumber.text(collection.value("transfer_amount", fallback: collection.value("collection_total")))
        )
        USDTMetric(title: "网络", value: collection.value("destination_network"))
        USDTMetric(title: "地址", value: collection.value("destination_address"))
        HStack(spacing: 12) {
          Button("取消") { confirm = false }.buttonStyle(WebButtonStyle(kind: .secondary))
          Button(pendingID == nil ? "确认整理" : "继续核对") {
            confirm = false
            normalize()
          }.buttonStyle(WebButtonStyle())
        }
      }
    }
  }
  private var capitalTitle: String {
    pendingID != nil
      ? "确认归集结果"
      : preview.value("reason") == "normalization_completed"
        ? "资金调整完成"
        : preview.value("status") == "ready" || preview.value("status") == "not_required"
          ? "无需归集" : preview.value("status") == "normalization_required" ? "调整账户资金" : "暂时无法归集"
  }
  private var capitalExplanation: String {
    if preview.value("status") == "blocked" {
      return preview.value("reason") == "active_position"
        ? "交易所当前存在真实持仓。持仓期间资金作为保证金使用，不能执行余额归集。"
        : preview.value("message", fallback: "交易所仍有未成交的普通挂单或条件单。请先处理挂单，再执行余额归集。")
    }
    if ["ready", "not_required"].contains(preview.value("status")) {
      return preview.value("reason") == "normalization_completed"
        ? preview.value("message", fallback: "本次资金调整已完成。") : "当前没有超过保留上限的可归集资金。"
    }
    return ""
  }
  private func amount(_ value: String) -> String {
    guard let decimal = Decimal(string: value) else { return "--" }
    return DisplayNumber.text(decimal) + " U"
  }
  private var collection: JSONValue {
    preview.value("status") == "collection_pending"
      ? preview : preview["pending_collection"] ?? preview
  }
  private var pendingID: JSONValue? {
    guard preview.value("status") == "collection_pending" || preview["pending_collection"] != nil
    else { return nil }
    let value = collection["collection_id"]
    return value == .null ? nil : value
  }
  private var canNormalize: Bool {
    pendingID != nil
      || (preview.value("status") == "normalization_required"
        && !preview.value("plan_token", fallback: "").isEmpty)
  }
  private func normalize() {
    let scope = store.scope
    let original = preview
    let originalID = pendingID
    busy = true
    followup?.cancel()
    followup = Task {
      defer { if scope == store.scope { busy = false } }
      var id = originalID
      for delay in [0, 2, 5, 10, 20, 30, 30, 30] {
        do {
          if delay > 0 { try await Task.sleep(for: .seconds(delay)) }
          guard !Task.isCancelled, scope == store.scope else { return }
          var payload: [String: JSONValue] = [
            "expected_status": .string(id == nil ? "normalization_required" : "collection_pending"),
            "purpose": .string("manual_sweep"),
          ]
          if let id {
            payload["collection_id"] = id
          } else {
            payload["expected_plan"] = original["plan_token"]
            preview = .null
          }
          let result = try await store.send("/v1/trade/capital/normalize", payload)
          guard !Task.isCancelled, scope == store.scope else { return }
          preview = result
          notice = result.value("message", fallback: result.value("status"))
          guard result.value("status") == "collection_pending",
            let nextID = result["collection_id"], nextID != .null
          else {
            await store.refresh()
            return
          }
          guard id == nil || id == nextID else {
            notice = "流水已变化，请重新检查资金状态"
            return
          }
          id = nextID
        } catch is CancellationError { return } catch {
          guard scope == store.scope else { return }
          notice = error.localizedDescription
          if id == nil {
            notice += "。请求结果未确认，请重新预览核对。"
            return
          }
        }
      }
      notice = "归集仍在确认，请稍后继续核对同一流水。"
    }
  }
  private func loadPreview() {
    busy = true
    Task {
      defer { busy = false }
      do {
        preview = try await store.send(
          "/v1/trade/capital/precheck", ["purpose": .string("manual_sweep")])
        notice = preview.value("message", fallback: "请核对资金状态")
      } catch { notice = error.localizedDescription }
    }
  }
}

struct USDTSettingsView: View {
  @EnvironmentObject private var store: USDTStore
  @EnvironmentObject private var notifications: StrategySignalNotificationManager
  @Environment(\.openURL) private var openURL
  @Environment(\.scenePhase) private var scenePhase
  @State private var enabled = false
  @State private var isAdmin = false
  @State private var saving = false
  @State private var notice = ""
  var body: some View {
    WebForm {
      WebSection {
        HStack(spacing: 12) {
          RoundedRectangle(cornerRadius: 14).fill(WebTheme.brand.opacity(0.15))
            .frame(width: 40, height: 40).overlay {
              Image(systemName: "bell").font(.system(size: 20)).foregroundStyle(WebTheme.brand)
            }
          Text("开启通知").font(.system(size: 16, weight: .medium))
          Spacer(minLength: 0)
          Toggle("开启通知", isOn: Binding(
            get: { notifications.isEnabled }, set: { notifications.setEnabled($0) }
          )).labelsHidden().toggleStyle(AccountSwitchStyle(label: "开启通知")).fixedSize()
            .accessibilityIdentifier("settings.notifications")
        }
        if notifications.isEnabled && notifications.systemNotificationsDenied {
          Text("系统通知权限未开启，请在系统设置中允许通知。")
            .font(.system(size: 12)).foregroundStyle(WebTheme.secondary)
          Button("前往系统设置") {
            if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
          }.font(.system(size: 14, weight: .medium)).foregroundStyle(WebTheme.brand)
            .frame(minHeight: 44).accessibilityIdentifier("settings.notificationPermission")
        }
      }
      if isAdmin {
        WebSection {
          HStack(spacing: 12) {
            WebLabel("管理员", "gearshape").font(.system(size: 14)).foregroundStyle(WebTheme.secondary)
            Spacer(minLength: 0)
            Toggle("开启注册", isOn: Binding(get: { enabled }, set: { value in save(value) }))
              .labelsHidden().toggleStyle(WebSwitchStyle()).fixedSize().disabled(saving)
              .accessibilityIdentifier("settings.registration")
          }
          VStack(alignment: .leading, spacing: 4) {
            Text("开启注册").font(.system(size: 16, weight: .medium))
            Text("开启后其他用户可以注册新账号；关闭后注册将被拒绝").font(.system(size: 12)).foregroundStyle(
              WebTheme.muted)
          }
        }
      }
      USDTNotice(text: notice)
    }.usdtPage("设置").task(id: store.scope) {
      isAdmin = false
      await notifications.refreshAuthorizationStatus()
      if let result = try? await store.get("/v1/auth/admin-settings") {
        isAdmin = result["is_admin"]?.flag ?? false
        enabled = result["open_registration"]?.flag ?? false
      }
    }.onChange(of: scenePhase) { _, phase in
      if phase == .active { Task { await notifications.refreshAuthorizationStatus() } }
    }
  }
  private func save(_ value: Bool) {
    saving = true
    Task {
      defer { saving = false }
      do {
        _ = try await store.send("/v1/auth/admin-settings", ["open_registration": .bool(value)])
        enabled = value
      } catch { notice = error.localizedDescription }
    }
  }
}

private struct AccountSwitchStyle: ToggleStyle {
  let label: String
  func makeBody(configuration: Configuration) -> some View {
    Toggle(configuration).toggleStyle(.switch).tint(WebTheme.brand)
      .accessibilityLabel(label).frame(minHeight: 44)
  }
}

struct USDTCollectAccountView: View {
  @EnvironmentObject private var store: USDTStore
  @Environment(\.webDismiss) private var dismiss
  @State private var address = ""
  @State private var network = ""
  @State private var accountType = ""
  @State private var configured = false
  @State private var busy = false
  @State private var notice = ""
  private let hasInitialData: Bool
  init(initialData: JSONValue = .null) {
    hasInitialData = initialData != .null
    let initialAddress = initialData.value("capital_collect_address", fallback: "")
    _address = State(initialValue: initialAddress)
    _network = State(initialValue: initialData.value("capital_collect_network", fallback: ""))
    _accountType = State(initialValue: initialData.value("account_type", fallback: ""))
    _configured = State(initialValue: !initialAddress.isEmpty)
  }
  var body: some View {
    WebModal(title: "资金归集账号") {
      if accountType == "sub" {
        Text("当前是子账户，资金将归集到该账户从属的主账户，无需配置归集账户。").font(.system(size: 14)).foregroundStyle(
          WebTheme.success
        ).padding(16).background(WebTheme.input, in: RoundedRectangle(cornerRadius: 14))
        Button("知道了") { dismiss() }.buttonStyle(WebButtonStyle(radius: 14))
      } else if accountType == "master" {
        Text(
          "当绑定的是币安主账户时，系统会使用 Spot 提现接口向目标主账户的充值地址发起申请。如果地址属于 Binance 且 Fast Withdraw 条件满足，通常会内部到账、无需上链；请以目标主账户 Spot 充值页面显示的网络和地址为准。子账户归集到所属主账户时无需配置。"
        ).font(.system(size: 12)).foregroundStyle(WebTheme.muted).lineSpacing(4)
        WebSelect(
          selection: $network,
          options: [
            ("", "请选择网络"), ("BSC", "BSC（BEP20）"), ("TRX", "TRX（TRC20）"), ("ETH", "ETH（ERC20）"),
          ])
        USDTField(title: "", text: $address, placeholder: "目标主账户 Spot 充值地址（与网络匹配）", radius: 14)
        VStack(alignment: .leading, spacing: 4) {
          Text("支持网络：BSC（BEP20）、TRX（TRC20）、ETH（ERC20）").foregroundStyle(WebTheme.success)
          Text("当前资金归集仅支持以上三种网络，请确保充值地址与所选网络一致。").font(.system(size: 12)).foregroundStyle(
            WebTheme.muted)
        }.padding(16).background(WebTheme.input, in: RoundedRectangle(cornerRadius: 14))
        HStack(spacing: 12) {
          Button("取消") { dismiss() }.buttonStyle(WebButtonStyle(kind: .secondary, radius: 14))
          if configured {
            Button("清除") {
              address = ""
              network = ""
              save()
            }.buttonStyle(WebButtonStyle(kind: .secondary, radius: 14)).foregroundStyle(
              WebTheme.danger
            ).disabled(busy)
          }
          Button(busy ? "保存中…" : "保存") { save() }.buttonStyle(WebButtonStyle(radius: 14)).disabled(
            busy || address.isEmpty || network.isEmpty)
        }
      } else {
        Text(store.isBound ? "暂时无法确认当前 Binance 账户类型，请刷新页面后重试。" : "请先绑定 Binance API。").font(
          .system(size: 14)
        ).foregroundStyle(WebTheme.muted)
        Button("知道了") { dismiss() }.buttonStyle(WebButtonStyle(radius: 14))
      }
      USDTNotice(text: notice)
    }.task {
      guard !hasInitialData else { return }
      do {
        let data = try await store.get("/v1/account/capital-collect-account")
        address = data.value("capital_collect_address", fallback: "")
        network = data.value("capital_collect_network", fallback: "")
        configured = !address.isEmpty
        accountType = data.value("account_type", fallback: "")
      } catch { notice = error.localizedDescription }
    }
  }
  private func save() {
    busy = true
    Task {
      defer { busy = false }
      do {
        _ = try await store.send(
          "/v1/account/capital-collect-account",
          [
            "capital_collect_address": .string(address),
            "capital_collect_network": .string(network),
          ])
        dismiss()
      } catch { notice = error.localizedDescription }
    }
  }
}

struct USDTCapitalReminderView: View {
  @EnvironmentObject private var store: USDTStore
  @Environment(\.webDismiss) private var dismiss
  @State private var preview: JSONValue = .null
  @State private var busy = false
  @State private var notice = ""
  var body: some View {
    WebFinanceModal(title: "补资提醒预览", icon: "mail") {
      VStack(spacing: 0) {
        WebFinanceRow(label: "账户总余额", value: amount(preview.value("account_total")))
        WebFinanceRow(
          label: "开仓最低线",
          value: amount(
            preview.value("minimum_open_balance", fallback: preview.value("refill_trigger"))))
        WebFinanceRow(
          label: "补资上限",
          value: amount(preview.value("maximum_futures_balance", fallback: preview.value("target")))
        )
        WebFinanceRow(
          label: "至少补充",
          value: amount(
            preview.value("minimum_topup", fallback: preview.value("remaining_after_transfer"))),
          color: WebTheme.danger)
        WebFinanceRow(
          label: "最多补充", value: amount(preview.value("maximum_topup")), color: WebTheme.brand)
        WebFinanceRow(
          label: "建议转入", value: amount(preview.value("recommended_topup")), color: WebTheme.brand)
      }.overlay(alignment: .top) { Rectangle().fill(.white.opacity(0.1)).frame(height: 1) }
      VStack(alignment: .leading, spacing: 8) {
        Text("邮件标题").font(.system(size: 12)).foregroundStyle(WebTheme.muted)
        Text(preview.value("email_subject", fallback: "")).font(.system(size: 14)).padding(
          .horizontal, 12
        ).padding(.vertical, 8).frame(maxWidth: .infinity, alignment: .leading).background(
          .black.opacity(0.2), in: RoundedRectangle(cornerRadius: 8))
      }
      VStack(alignment: .leading, spacing: 8) {
        Text("邮件正文").font(.system(size: 12)).foregroundStyle(WebTheme.muted)
        Text(preview.value("email_body", fallback: "")).font(.system(size: 14)).lineSpacing(6)
          .padding(12).frame(maxWidth: .infinity, alignment: .leading).background(
            .black.opacity(0.2), in: RoundedRectangle(cornerRadius: 8))
      }
      USDTNotice(text: notice)
      HStack(spacing: 12) {
        Button("取消") { dismiss() }.buttonStyle(WebButtonStyle(kind: .secondary))
        Button(busy ? "发送中..." : "发送通知") {
          busy = true
          Task {
            defer { busy = false }
            do {
              _ = try await store.send("/v1/trade/capital/remind")
              dismiss()
            } catch { notice = error.localizedDescription }
          }
        }.buttonStyle(WebButtonStyle()).disabled(busy || preview.value("status") != "shortfall")
      }
    }.task {
      do { preview = try await store.get("/v1/trade/capital/remind") } catch {
        notice = error.localizedDescription
      }
    }
  }
  private func amount(_ value: String) -> String {
    guard let decimal = Decimal(string: value) else { return "--" }
    return DisplayNumber.text(decimal) + " U"
  }

}

/// Decimal display and legacy rounding used by historical previews.
enum WebStopLossAmount {
  /// Display only; fixed settings submit the original Decimal amount.
  static func text(_ value: Decimal) -> String {
    guard !value.isNaN else { return "--" }
    var source = value
    var rounded = Decimal()
    NSDecimalRound(&rounded, &source, 3, .plain)
    return NSDecimalNumber(decimal: rounded).stringValue
  }

  static func roundUp(_ value: Decimal) -> Decimal {
    let step: Decimal = value < 20 ? 1 : value < 100 ? 5 : 10
    var units = value / step
    var rounded = Decimal()
    NSDecimalRound(&rounded, &units, 0, .up)
    return max(step, rounded * step)
  }
}
