import SwiftUI

private enum InternalSignalFilter: String, CaseIterable {
  case all
  case emaCross = "ema-dual-cross"
  case ema55Touch = "ema55-stoch-macd"
  case dailyTouch = "ema-daily-dual-touch"
  case stFlip = "st-flip-ema55"

  var title: String {
    switch self {
    case .all: "全部类型"
    case .emaCross: "EMA 双线穿越"
    case .ema55Touch: "EMA55/144 触线"
    case .dailyTouch: "日线双触"
    case .stFlip: "ST6 翻转首触 EMA55"
    }
  }

  var periods: [String] {
    switch self {
    case .all: USDTTrendSignalFeed.periods
    case .emaCross, .ema55Touch: ["15m", "1h", "4h", "1d"]
    case .dailyTouch: ["1d"]
    case .stFlip: ["3m", "5m"]
    }
  }
}

struct USDTSignalsView: View {
  var isVisible = true
  @EnvironmentObject private var store: USDTStore
  @StateObject private var model = USDTPageModel()
  @StateObject private var trendSignals = USDTTrendSignalFeed()
  @State private var source = "internal"
  @State private var signalType = InternalSignalFilter.all
  @State private var period = "all"
  @State private var rules = false
  @State private var modelScope = ""
  @State private var nextRefreshAt = Date.distantPast
  @Environment(\.scenePhase) private var scenePhase
  let openChart: (String, String, ChartCandleMarker?) -> Void

  private var cards: [JSONValue] {
    guard modelScope == store.scope, store.mode == "ordinary" else { return [] }
    let matches = signalType == .all ? model.items + trendSignals.items
      : trendSignals.items.filter { $0.value("signal_type") == signalType.rawValue }
    return matches.sorted { left, right in
      let leftDate = left.signalDate
      let rightDate = right.signalDate
      return leftDate == rightDate ? left.signalIdentity < right.signalIdentity : leftDate > rightDate
    }
  }

  var body: some View {
    let cards = cards
    let counts = Dictionary(grouping: cards) { $0.value("interval").lowercased() }.mapValues(\.count)
    let visibleCards = period == "all" ? cards : cards.filter { $0.value("interval").lowercased() == period }
    VStack(spacing: 0) {
      HStack(spacing: 4) {
        WebTabs(tabs: [("internal", "内部"), ("external", "外部")], selection: $source,
                compact: true, identifier: "signals.tabs")
          .frame(maxWidth: 150).padding(.leading, 12)
        Spacer(minLength: 0)
        if source == "internal" {
          Button { rules = true } label: {
            WebIcon("info.circle", size: 18).foregroundStyle(WebTheme.muted)
              .frame(width: 44, height: 44).contentShape(Rectangle())
          }.buttonStyle(.plain).accessibilityLabel("内部信号规则")
          if store.mode == "ordinary" { signalTypePicker }
        }
      }.padding(.horizontal, 8).frame(height: WebTheme.rootHeaderHeight)
        .background(WebTheme.surface).overlay(alignment: .bottom) {
          Rectangle().fill(WebTheme.border).frame(height: 1)
        }.accessibilityElement(children: .contain).accessibilityIdentifier("signals.header")
      if source == "external" {
        ExternalSignalList(isVisible: isVisible) { symbol, interval in
          openChart(symbol, interval, nil)
        }.id(store.scope)
      } else {
        if store.mode == "ordinary" {
          periodPicker(total: cards.count, counts: counts)
            .padding(.horizontal, 16).padding(.top, 8).frame(maxWidth: 448)
            .frame(maxWidth: .infinity)
        }
        WebRefreshScrollView(isActive: isVisible && scenePhase == .active) {
          LazyVStack(spacing: 10) {
            if trendSignals.hasError, modelScope == store.scope {
              Text("部分信号同步失败，下拉可重试").font(.footnote)
                .foregroundStyle(WebTheme.muted).frame(maxWidth: .infinity, alignment: .leading)
            }
            ForEach(visibleCards, id: \.signalIdentity) { row in
              Button {
                openChart(row.value("symbol"), row.value("interval"), row.signalMarker)
              } label: {
                signalCard(row)
              }.buttonStyle(.plain).accessibilityIdentifier("signals.card.\(row.signalIdentity)")
            }
            if visibleCards.isEmpty {
              Text(
                model.loading || trendSignals.loading
                  ? "加载中..."
                  : store.mode != "ordinary" ? "带单模式暂不支持信号"
                  : model.error.isEmpty ? "暂无内部信号" : model.error
              ).font(.system(size: 14)).foregroundStyle(WebTheme.muted).frame(maxWidth: .infinity)
                .padding(.top, 64)
            }
          }.padding(16).frame(maxWidth: 448).frame(maxWidth: .infinity)
        }.scrollIndicators(.hidden).accessibilityIdentifier("signals.list")
          .webRefreshable { await load() }
      }
    }.usdtPage("信号").task(id: "\(store.scope):\(scenePhase):\(isVisible):\(source)") {
      if modelScope != store.scope {
        model.reset(); trendSignals.reset(); period = "all"; signalType = .all
        modelScope = store.scope; nextRefreshAt = .distantPast
      }
      guard store.mode == "ordinary" else { model.reset(); return }
      guard source == "internal", isVisible, scenePhase == .active else { return }
      while !Task.isCancelled {
        let delay = nextRefreshAt.timeIntervalSinceNow
        if delay > 0 {
          do { try await Task.sleep(for: .seconds(delay)) } catch { return }
        }
        guard !Task.isCancelled else { return }
        await load()
      }
    }
      .webModal(isPresented: $rules) {
        WebModal(title: "信号规则") {
          ScrollView {
            VStack(alignment: .leading, spacing: 16) {
              ForEach(Array(signalRuleGroups.enumerated()), id: \.offset) { _, group in
                VStack(alignment: .leading, spacing: 6) {
                  Text(group.0).font(.system(size: 14, weight: .medium)).foregroundStyle(
                    WebTheme.brand)
                  ForEach(group.1, id: \.self) { line in
                    HStack(alignment: .top, spacing: 8) {
                      Circle().fill(WebTheme.muted).frame(width: 4, height: 4).padding(.top, 8)
                      Text(line).font(.system(size: 14)).lineSpacing(5).foregroundStyle(
                        WebTheme.secondary)
                    }
                  }
                }
              }
            }
          }.frame(maxHeight: 440).scrollIndicators(.hidden)
          Button("我知道了") { rules = false }.buttonStyle(WebButtonStyle(radius: 14))
        }
      }
  }

  private var signalTypePicker: some View {
    Menu {
      Picker("信号类型", selection: $signalType) {
        ForEach(InternalSignalFilter.allCases, id: \.self) { option in
          Text(option.title).tag(option)
        }
      }
    } label: {
      HStack(spacing: 5) {
        Text(signalType.title).font(.footnote.weight(.medium)).lineLimit(1)
        WebIcon("chevron.down", size: 10).foregroundStyle(WebTheme.muted)
      }
      .foregroundStyle(WebTheme.text)
      .padding(.horizontal, 9).frame(height: 30)
      .background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 8))
      .overlay { RoundedRectangle(cornerRadius: 8).strokeBorder(WebTheme.border).allowsHitTesting(false) }
      .frame(minHeight: 44).contentShape(Rectangle())
    }
    .accessibilityLabel("信号类型")
    .accessibilityValue(signalType.title)
    .accessibilityIdentifier("signals.type")
    .onChange(of: signalType) { _, _ in period = "all" }
  }

  private func periodPicker(total: Int, counts: [String: Int]) -> some View {
    let periods = ["all"] + signalType.periods
    return HStack(spacing: 0) {
      ForEach(periods, id: \.self) { option in
        let active = period == option
        let title = option == "all" ? "全部" : option == "1d" ? "1D" : option
        let count = option == "all" ? total : counts[option, default: 0]
        let available = modelScope == store.scope && (
          option == "all" ? signalType.periods.allSatisfy { trendSignals.hasSnapshot(for: $0) }
            : trendSignals.hasSnapshot(for: option)
        )
        let countLabel = available ? String(count) : "—"
        Button { period = option } label: {
          ViewThatFits(in: .horizontal) {
            HStack(spacing: 4) { periodTitle(title, count: countLabel, active: active) }
            VStack(spacing: 2) { periodTitle(title, count: countLabel, active: active) }
          }
          .lineLimit(1)
          .padding(.horizontal, 3)
          .frame(maxWidth: .infinity, minHeight: 44)
          .background(active ? BinanceTheme.positive.opacity(0.13) : .clear,
                      in: RoundedRectangle(cornerRadius: 7))
          .contentShape(Rectangle())
        }.buttonStyle(.plain)
          .accessibilityLabel(title)
          .accessibilityValue(available ? "\(count) 条信号" : "数量待同步")
          .accessibilityAddTraits(active ? .isSelected : [])
          .accessibilityIdentifier("signals.period." + option)
      }
    }
    .padding(3)
    .background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 10))
    .overlay { RoundedRectangle(cornerRadius: 10).strokeBorder(WebTheme.border).allowsHitTesting(false) }
  }

  @ViewBuilder
  private func periodTitle(_ title: String, count: String, active: Bool) -> some View {
    Text(title).font(.subheadline.weight(active ? .semibold : .medium))
      .foregroundStyle(active ? BinanceTheme.positive : WebTheme.text)
    Text(count).font(.caption.monospacedDigit())
      .foregroundStyle(active ? BinanceTheme.positive : WebTheme.muted)
  }

  private func signalCard(_ row: JSONValue) -> some View {
    USDTCard(radius: 10, padding: 14, spacing: 8) {
      HStack(spacing: 8) {
        WebDirection(long: ["LONG", "long", "0"].contains(row.value("direction")))
        Text(row.value("symbol").replacingOccurrences(of: "USDT", with: "")).font(
          .system(size: 16, weight: .semibold))
        WebBadge(text: "自有", color: WebTheme.muted)
        Spacer(minLength: 0)
        Text(WebFormat.time(row.value("signal_time", fallback: row.value("received_at")))).font(
          .system(size: 12)
        ).monospacedDigit().foregroundStyle(WebTheme.muted)
      }
      HStack(spacing: 6) {
        if !row.value("interval", fallback: "").isEmpty {
          WebBadge(text: row.value("period_label", fallback: row.value("interval")), color: WebTheme.muted)
        }
        if row.value("strategy") != "Unknown" {
          Text(row.value("strategy", fallback: "")).font(.system(size: 14)).foregroundStyle(
            WebTheme.secondary)
        }
        if !row.value("final_action", fallback: "").isEmpty {
          WebBadge(text: row.value("final_action"))
        }
        Spacer(minLength: 0)
      }
      if !row.value("comment", fallback: "").isEmpty {
        Text(row.value("comment")).font(.system(size: 14)).foregroundStyle(WebTheme.secondary)
      }
      if !row.value("entry_condition", fallback: "").isEmpty {
        Text("触发条件：" + row.value("entry_condition")).font(.system(size: 12)).foregroundStyle(
          WebTheme.muted
        ).lineSpacing(4)
      }
      if let risks = row["risk_points"]?.rows, !risks.isEmpty {
        Text("风险：" + risks.map(\.text).joined(separator: "；")).font(.system(size: 12))
          .foregroundStyle(WebTheme.muted).lineSpacing(4)
      }
    }.overlay { RoundedRectangle(cornerRadius: 10).stroke(WebTheme.border, lineWidth: 1) }
      .contentShape(Rectangle())
  }
  private func load() async {
    guard store.mode == "ordinary" else { model.reset(); return }
    let scope = store.scope
    async let current: Void = trendSignals.refresh(store)
    async let legacy: Void = model.load(
      store, path: "/v1/trade/tradingview/signals", query: [.init(name: "source", value: "internal")])
    _ = await (current, legacy)
    guard !Task.isCancelled, scope == store.scope else { return }
    if model.error.isEmpty {
      store.recordSignalSnapshot(model.items, markRead: isVisible && scenePhase == .active)
    }
    nextRefreshAt = .now.addingTimeInterval(30)
  }
}

private struct ExternalSignalList: View {
  let isVisible: Bool
  let openChart: (String, String) -> Void
  @EnvironmentObject private var store: USDTStore
  @Environment(\.scenePhase) private var scenePhase
  @StateObject private var model = USDTPageModel()

  var body: some View {
    WebRefreshScrollView(isActive: isVisible && scenePhase == .active) {
      LazyVStack(spacing: 10) {
        if store.mode != "ordinary" {
          Text("带单模式暂不支持信号")
        } else {
          if !model.error.isEmpty { Text(model.error) }
          if model.items.isEmpty && model.error.isEmpty {
            Text(model.loading ? "加载中..." : "最近 3 天暂无外部信号")
          }
          ForEach(model.items, id: \.signalIdentity) { row in
            let symbol = row.value("symbol")
            let canOpen = symbol.range(of: "^[A-Z0-9]+USDT$", options: .regularExpression) != nil
            let raw = row.value("raw_text", fallback: "")
            let comment = row.value("comment", fallback: "")
            Button { openChart(symbol, "1h") } label: {
              USDTCard(radius: 10, padding: 14, spacing: 8) {
                HStack {
                  Text(canOpen ? symbol : "暂无对应 K 线").font(.headline)
                  Spacer()
                  Text(WebFormat.time(row.value("received_at"))).font(.caption)
                  if canOpen { Image(systemName: "chevron.right").font(.caption) }
                }
                Text(verbatim: raw.isEmpty ? (comment.isEmpty ? row.value("title") : comment) : raw)
                  .font(.body).multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: true)
              }.contentShape(Rectangle())
            }.buttonStyle(.plain).disabled(!canOpen)
              .accessibilityIdentifier("signals.external." + row.signalIdentity)
          }
        }
      }.padding(16).frame(maxWidth: 448).frame(maxWidth: .infinity)
    }.accessibilityIdentifier("signals.external.list")
      .webRefreshable { await load() }
      .task(id: "\(scenePhase):\(isVisible)") {
        guard isVisible, scenePhase == .active else { return }
        while !Task.isCancelled {
          await load()
          do { try await Task.sleep(for: .seconds(30)) } catch { return }
        }
      }
  }

  private func load() async {
    guard store.mode == "ordinary" else { return }
    await model.load(store, path: "/v1/trade/tradingview/signals",
                     query: [.init(name: "source", value: "external")])
  }
}

private extension JSONValue {
  var signalMarker: ChartCandleMarker? {
    guard let openTime = Int64(value("trigger_open_time")), openTime > 0 else { return nil }
    let isLong = value("direction") == "long"
    let color: ChartColor = switch value("signal_type") {
    case "ema55-stoch-macd": .rgb(0xA855F7)
    case "ema-daily-dual-touch": .rgb(0xE47B19)
    case "st-flip-ema55": .rgb(0x089DB5)
    default: .rgb(0x385BC6)
    }
    return ChartCandleMarker(id: "chart-signal-trigger", symbol: value("symbol"), timestamp: openTime,
      text: isLong ? "▲" : "▼", placement: isLong ? .below : .above,
      color: color, accessibilityLabel: isLong ? "多头信号触发 K 线" : "空头信号触发 K 线",
      style: .signalTriangle)
  }

  var signalIdentity: String {
    value("id", fallback: value("symbol") + ":" + value("interval") + ":" + value("signal_time"))
  }
  var signalDate: Date {
    WebFormat.date(value("signal_time", fallback: value("received_at"))) ?? .distantPast
  }
}

@MainActor
final class USDTTrendSignalFeed: ObservableObject {
  nonisolated static let periods = ["3m", "5m", "15m", "1h", "4h", "1d"]
  @Published private(set) var loading = false
  @Published private(set) var hasError = false
  @Published private var perPeriod: [String: [JSONValue]] = [:]
  private var requestID: UUID?

  var items: [JSONValue] {
    let cutoff = Date.now.addingTimeInterval(-3 * 24 * 60 * 60)
    return perPeriod.values.flatMap { $0 }.filter { $0.signalDate >= cutoff }
  }

  func hasSnapshot(for period: String) -> Bool {
    perPeriod[period] != nil
  }

  func reset() {
    requestID = nil
    loading = false
    hasError = false
    perPeriod = [:]
  }

  func refresh(_ store: USDTStore) async {
    guard requestID == nil, !Task.isCancelled else { return }
    let scope = store.scope
    let id = UUID()
    requestID = id
    loading = true
    defer {
      if requestID == id { requestID = nil; loading = false }
    }
    let results = await withTaskGroup(of: (String, [JSONValue]?).self) { group in
      for period in Self.periods {
        group.addTask {
          do {
            let response = try await store.get("/v1/signal/list", query: [
              .init(name: "interval", value: period), .init(name: "include_history", value: "1"),
            ])
            guard response.value("interval") == period, case let .array(rows)? = response["items"] else {
              throw APIError.invalidResponse
            }
            return (period, Self.cards(from: rows, period: period))
          } catch { return (period, nil) }
        }
      }
      var results: [(String, [JSONValue]?)] = []
      for await result in group { results.append(result) }
      return results
    }
    guard !Task.isCancelled, requestID == id, store.scope == scope else { return }
    var updated = perPeriod
    for (period, rows) in results {
      if let rows { updated[period] = rows }
    }
    perPeriod = updated
    hasError = results.contains { $0.1 == nil }
  }

  nonisolated static func cards(from rows: [JSONValue], period: String) -> [JSONValue] {
    var ids = Set<String>()
    return rows.compactMap { row in
      let symbol = row.value("symbol", fallback: "")
      let direction = row.value("direction")
      let name = row.value("name", fallback: "")
      let time = row.value("trigger_time")
      let type = row.value("signal_type")
      guard let rule = InternalSignalFilter(rawValue: type), rule != .all,
        rule.periods.contains(period) else { return nil }
      guard row.value("interval") == period,
        symbol.hasSuffix("USDT"), symbol.count > 4, ["long", "short"].contains(direction),
        !name.isEmpty, let timestamp = Int64(time), timestamp > 0 else { return nil }
      let id = "trend:\(symbol):\(period):\(direction):\(type):\(time)"
      guard ids.insert(id).inserted else { return nil }
      let periodTitle = period == "1d" ? "1D" : period
      let periodLabel = rule == .stFlip ? "\(periodTitle)·ST6" : periodTitle
      return .object(["id": .string(id), "symbol": .string(symbol), "direction": .string(direction),
        "interval": .string(period), "signal_type": .string(type), "period_label": .string(periodLabel), "strategy": .string(name),
        "signal_time": .string(time), "trigger_open_time": row["trigger_open_time"] ?? .null])
    }
  }
}

struct USDTRecordsView: View {
  enum Kind {
    case transfers, operations
    case strategyLog(String)
    var title: String {
      switch self {
      case .transfers: "资金归集"
      case .operations: "日志"
      case .strategyLog: "策略执行记录"
      }
    }
    var path: String {
      switch self {
      case .transfers: "/v1/account/transfer-history"
      case .operations: "/v1/account/operation-logs"
      case .strategyLog: "/v1/strategy/log"
      }
    }
    var transfers: Bool {
      if case .transfers = self { return true }
      return false
    }
  }
  @EnvironmentObject private var store: USDTStore
  @StateObject private var model = USDTPageModel()
  let kind: Kind
  var embedded = false
  @State private var cursor = ""
  @State private var notice = ""
  var body: some View {
    Group {
      if embedded { records }
      else { records.usdtPage(kind.title, refresh: { Task { await refresh() } }) }
    }.task(id: store.scope) { await load(reset: true) }
      .webRefreshable { await refresh() }
  }
  private var records: some View {
    WebRefreshScrollView {
      VStack(alignment: .leading, spacing: 12) {
        if kind.transfers {
          transferSummary
          HStack {
            Text("历史记录").font(.system(size: 14, weight: .semibold))
            Spacer()
            Text("共 \(model.value["pagination"]?.value("total", fallback: "0") ?? "0") 笔").font(
              .system(size: 12)
            ).foregroundStyle(WebTheme.muted)
            if embedded {
              Button { Task { await refresh() } } label: {
                Image(systemName: "arrow.clockwise").font(.system(size: 15, weight: .medium))
                  .frame(width: 44, height: 44).contentShape(Rectangle())
              }.buttonStyle(.plain).disabled(model.loading).accessibilityLabel("刷新记录")
                .accessibilityIdentifier("collection.refresh")
            }
          }.padding(.top, 8).padding(.horizontal, 4)
        } else {
          Text("北京时间 · 最新记录在前").font(.system(size: 12)).foregroundStyle(WebTheme.muted)
        }
        USDTNotice(text: notice)
        ForEach(Array(model.items.enumerated()), id: \.offset) { _, row in
          if kind.transfers { transferCard(row) } else { operationCard(row) }
        }
        if model.items.isEmpty {
          VStack(spacing: 12) {
            Image(systemName: kind.transfers ? "clock.arrow.circlepath" : "list.clipboard").font(
              .system(size: 28, weight: .light))
            Text(
              model.error.isEmpty
                ? (model.loading ? "正在加载..." : kind.transfers ? "暂无转账记录" : "暂无日志") : model.error
            ).font(.system(size: 14))
          }.foregroundStyle(WebTheme.muted).frame(maxWidth: .infinity).frame(
            minHeight: kind.transfers ? 240 : 168
          ).background(
            kind.transfers ? WebTheme.surface : Color.clear, in: RoundedRectangle(cornerRadius: 16))
        }
        if model.hasNext || model.value["has_more"]?.flag == true {
          Button(model.loading ? "加载中..." : "加载更多") {
            model.page += 1
            cursor = model.value.value("next_cursor", fallback: "")
            Task { await load(reset: false) }
          }.buttonStyle(WebButtonStyle(kind: .secondary, height: 44, radius: 14, fontSize: 14))
            .disabled(model.loading)
        } else if !model.items.isEmpty && !kind.transfers {
          Text("已显示全部日志").font(.system(size: 12)).foregroundStyle(WebTheme.muted).frame(
            maxWidth: .infinity
          ).padding(.top, 8)
        }
      }.padding(16).frame(maxWidth: 448).frame(maxWidth: .infinity)
    }.scrollIndicators(.hidden).accessibilityIdentifier("collection.history")
  }
  private var transferSummary: some View {
    VStack(spacing: 0) {
      VStack(alignment: .leading, spacing: 0) {
        HStack {
          Text("\(WebFormat.time(model.value.value("start_at"), format: "yyyy.MM.dd")) 起").font(
            .system(size: 12, weight: .medium)
          ).foregroundStyle(WebTheme.muted)
          Spacer()
          WebBadge(
            text: model.value.value("account_type") == "sub"
              ? "子账户" : model.value.value("account_type") == "master" ? "主账户" : "待同步",
            color: WebTheme.muted)
        }
        Text((model.value["net_amount"]?.decimal ?? 0) < 0 ? "累计净收到" : "累计净转出").font(
          .system(size: 14, weight: .medium)
        ).foregroundStyle(WebTheme.secondary).padding(.top, 20)
        Text(WebFormat.amount(model.value.value("net_amount", fallback: "0"), signed: true)).font(
          .system(size: 30, weight: .bold)
        ).foregroundStyle(WebTheme.success).padding(.top, 4)
      }.padding(.horizontal, 20).padding(.top, 16).padding(.bottom, 20).frame(
        maxWidth: .infinity, alignment: .leading)
      Rectangle().fill(WebTheme.border).frame(height: 1)
      HStack(spacing: 0) {
        transferTotal(
          "累计转出", model.value.value("outgoing_total", fallback: "0.00"), WebTheme.success)
        Rectangle().fill(WebTheme.border).frame(width: 1)
        transferTotal("累计收到", model.value.value("incoming_total", fallback: "0.00"), WebTheme.brand)
      }.fixedSize(horizontal: false, vertical: true)
    }.background(WebTheme.surface, in: RoundedRectangle(cornerRadius: 16)).overlay {
      RoundedRectangle(cornerRadius: 16).stroke(WebTheme.border, lineWidth: 1)
    }.accessibilityIdentifier("collection.summary")
  }
  private func transferTotal(_ label: String, _ value: String, _ color: Color) -> some View {
    VStack(alignment: .leading, spacing: 6) {
      Text(label).font(.system(size: 12)).foregroundStyle(WebTheme.muted)
      Text(WebFormat.amount(value)).font(.system(size: 16, weight: .semibold)).foregroundStyle(
        color)
    }.frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 20).padding(
      .vertical, 16)
  }
  private func transferCard(_ row: JSONValue) -> some View {
    let outgoing = row.value("direction") == "outgoing"
    let color = outgoing ? WebTheme.success : WebTheme.brand
    return HStack(spacing: 12) {
      WebIcon(outgoing ? "arrow.up.right" : "arrow.down.left", size: 20).foregroundStyle(color)
        .frame(width: 40, height: 40).background(
          color.opacity(0.1), in: RoundedRectangle(cornerRadius: 14))
      VStack(alignment: .leading, spacing: 4) {
        Text(row.value("route")).font(.system(size: 14, weight: .medium)).lineLimit(1)
        Text("\(WebFormat.time(row.value("occurred_at"))) · \(row.value("channel"))").font(
          .system(size: 12)
        ).foregroundStyle(WebTheme.muted).lineLimit(1)
      }.frame(maxWidth: .infinity, alignment: .leading)
      VStack(alignment: .trailing, spacing: 4) {
        Text((outgoing ? "+" : "-") + WebFormat.amount(row.value("amount"))).font(
          .system(size: 14, weight: .semibold)
        ).foregroundStyle(color)
        Text(outgoing ? "转出" : "收到").font(.system(size: 11)).foregroundStyle(WebTheme.muted)
      }
    }.padding(16).frame(minHeight: 96).background(
      WebTheme.surface, in: RoundedRectangle(cornerRadius: 16)
    ).overlay { RoundedRectangle(cornerRadius: 16).stroke(WebTheme.border, lineWidth: 1) }
  }
  private func operationCard(_ row: JSONValue) -> some View {
    let status = row.value("status")
    let label =
      ["success": "已执行", "pending": "待确认", "failed": "失败", "info": "记录"][status] ?? status
    return USDTCard(radius: 14, spacing: 8) {
      HStack(spacing: 8) {
        Text(row.value("symbol", fallback: row.value("action"))).font(
          .system(size: 16, weight: .semibold))
        Text(row.value("side") == "long" ? "多" : "空").font(.system(size: 12)).foregroundStyle(
          row.value("side") == "long" ? WebTheme.success : WebTheme.danger)
        if row.value("position_origin") == "exchange_external" { WebBadge(text: "手动仓") }
        Spacer()
        WebBadge(
          text: label,
          color: status == "success"
            ? WebTheme.success
            : status == "failed"
              ? WebTheme.danger : status == "pending" ? WebTheme.brand : WebTheme.secondary)
      }
      HStack(spacing: 12) {
        Text(
          ["system": "系统", "user": "手动", "strategy": "策略", "trade": "成交"][row.value("source")]
            ?? "系统")
        Text("仓位 #" + row.value("order_id"))
        Text(
          WebFormat.time(
            row.value("occurred_at", fallback: row.value("created_at")),
            format: "yyyy/MM/dd HH:mm:ss"))
      }.font(.system(size: 12)).foregroundStyle(WebTheme.muted)
      Text(
        row.value(
          "message",
          fallback: row.value("content", fallback: row.value("behavior_desc", fallback: "")))
      ).font(.system(size: 14)).foregroundStyle(WebTheme.secondary).lineSpacing(6).padding(.top, 4)
    }.overlay { RoundedRectangle(cornerRadius: 14).stroke(WebTheme.border, lineWidth: 1) }
  }
  private func refresh() async {
    if kind.transfers {
      do { _ = try await store.send("/v1/account/transfer-history/sync") } catch {
        notice = error.localizedDescription
      }
    }
    await load(reset: true)
  }
  private func load(reset: Bool) async {
    if reset {
      model.page = 1
      cursor = ""
    }
    var query: [URLQueryItem] = [
      .init(name: "page", value: String(model.page)), .init(name: "page_size", value: "20"),
      .init(name: "limit", value: "20"), .init(name: "cursor", value: cursor),
    ]
    if case .strategyLog(let id) = kind { query.append(.init(name: "position_id", value: id)) }
    await model.load(store, path: kind.path, query: query, append: !reset)
  }
}

private let signalRuleGroups: [(String, [String])] = [
  (
    "EMA 双线穿越（15m / 1h / 4h / 1D）",
    [
      "收盘时确认实体同时穿过 EMA55 和 EMA144。做多要求 EMA21 > EMA144，阳线开盘价低于两线且收盘价高于两线。",
      "做空要求 EMA21 < EMA144，阴线开盘价高于两线且收盘价低于两线。仅影线穿越、刚好碰线或只穿过一条线均不触发。",
    ]
  ),
  (
    "EMA55/144 触线（15m / 1h / 4h / 1D）",
    [
      "K 线触及 EMA55 或 EMA144 任一条即可（影线碰线有效）。做多要求 EMA21 > EMA144、StochRSI %K < 20、MACD 水上死叉（0 < DIF < DEA）。",
      "做空要求 EMA21 < EMA144、StochRSI %K > 80、MACD 水下金叉（DEA < DIF < 0）。同向各均线触发后需间隔 10 根 K 线才可再次触发。",
    ]
  ),
  (
    "日线双触（1D）",
    [
      "同一根已收盘日 K 须同时触及 EMA55 和 EMA144，影线碰到有效，不限制阴阳。",
      "EMA21 > EMA144 做多，EMA21 < EMA144 做空。",
    ]
  ),
  (
    "ST6 翻转首触 EMA55（3m / 5m）",
    [
      "3m 和 5m 独立检测 Supertrend（ATR 10，倍数 6）翻转，从翻转后的下一根已收盘 K 线起等待首次触及本周期 EMA55。",
      "每次翻转只提示一次，再次翻转后重新等待。列表展示最近 3 天的已收盘触发记录。",
    ]
  ),
]
