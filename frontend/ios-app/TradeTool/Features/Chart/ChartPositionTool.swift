import Foundation
import SwiftUI

enum ChartPositionToolDirection: String, Codable, Equatable, Sendable {
  case long
  case short

  var title: String { self == .long ? "多头测量" : "空头测量" }
  var shortTitle: String { self == .long ? "做多" : "做空" }
}

/// Anchored in data coordinates (timestamp ms + price) so the box scales & pans with the Metal chart.
struct ChartPositionTool: Identifiable, Codable, Equatable, Sendable {
  let id: String
  var direction: ChartPositionToolDirection
  var startTimeMs: Int64
  var endTimeMs: Int64
  var entryPrice: Double
  var targetPrice: Double
  var stopPrice: Double
  let createdAtMs: Int64

  static func clampedEntry(target: Double, stop: Double, candidate: Double) -> Double {
    let span = abs(target - stop)
    let lo = min(target, stop) + span * 0.05
    let hi = max(target, stop) - span * 0.05
    guard hi > lo else { return (target + stop) / 2 }
    return min(hi, max(lo, candidate))
  }
}

struct ChartPositionToolMetrics: Equatable, Sendable {
  let entryPrice: Double
  let targetPrice: Double
  let stopPrice: Double
  let currentPrice: Double
  let profitPercent: Double
  let lossPercent: Double
  let riskReward: Double
  let riskAmount: Double
  let quantity: Double
  let profitPnl: Double
  let lossPnl: Double
  let openPnl: Double

  static func calculate(
    tool: ChartPositionTool,
    currentPrice: Double,
    riskAmount: Double = 100
  ) -> ChartPositionToolMetrics {
    let sign: Double = tool.direction == .long ? 1 : -1
    let entry = max(1e-8, tool.entryPrice)
    let profitDist = max(0, (tool.targetPrice - entry) * sign)
    let lossDist = max(1e-8, (entry - tool.stopPrice) * sign)
    let profitPct = profitDist / entry * 100
    let lossPct = lossDist / entry * 100
    let effectiveRisk = riskAmount > 0 && riskAmount.isFinite ? riskAmount : 100
    let qty = effectiveRisk / lossDist
    return ChartPositionToolMetrics(
      entryPrice: entry,
      targetPrice: tool.targetPrice,
      stopPrice: tool.stopPrice,
      currentPrice: currentPrice,
      profitPercent: profitPct,
      lossPercent: lossPct,
      riskReward: profitDist / lossDist,
      riskAmount: effectiveRisk,
      quantity: max(0, qty),
      profitPnl: profitDist * qty,
      lossPnl: -lossDist * qty,
      openPnl: (currentPrice - entry) * sign * qty
    )
  }
}

@MainActor
final class ChartPositionToolStore: ObservableObject {
  @Published private(set) var items: [ChartPositionTool] = []
  private var currentSymbol = ""
  private let maxItems = 12
  private let keyPrefix = "integrated.chart.positionTools.v1."

  func load(symbol: String) {
    let normalized = symbol.uppercased()
    guard normalized != currentSymbol else { return }
    currentSymbol = normalized
    guard let data = UserDefaults.standard.data(forKey: keyPrefix + normalized),
          let decoded = try? JSONDecoder().decode([ChartPositionTool].self, from: data)
    else {
      items = []
      return
    }
    items = decoded.filter {
      $0.startTimeMs < $0.endTimeMs && $0.entryPrice > 0 && $0.targetPrice > 0 && $0.stopPrice > 0
    }
  }

  func add(_ tool: ChartPositionTool) {
    items = Array((items + [tool]).suffix(maxItems))
    save()
  }

  func update(id: String, _ transform: (inout ChartPositionTool) -> Void) {
    guard let index = items.firstIndex(where: { $0.id == id }) else { return }
    transform(&items[index])
    save()
  }

  func delete(id: String) {
    items.removeAll { $0.id == id }
    save()
  }

  func clearAll() {
    items = []
    save()
  }

  private func save() {
    guard !currentSymbol.isEmpty,
          let data = try? JSONEncoder().encode(items)
    else { return }
    UserDefaults.standard.set(data, forKey: keyPrefix + currentSymbol)
  }
}

struct ChartPositionToolOverlay: View {
  @ObservedObject var store: ChartPositionToolStore
  let projection: ChartPriceProjection
  let currentPrice: Double
  let riskAmount: Double
  @Binding var activeTool: ChartPositionToolDirection?
  @Binding var selectedId: String?
  let formatPrice: (Double) -> String

  @Environment(\.colorScheme) private var colorScheme
  @State private var dragOrigin: ChartPositionTool?
  @State private var draggingKey: String?

  private var positiveColor: Color { ChartTradingPalette.color(.positive, for: colorScheme) }
  private var negativeColor: Color { ChartTradingPalette.color(.negative, for: colorScheme) }

  var body: some View {
    ZStack(alignment: .top) {
      // Plot-clipped drawings
      ZStack {
        // Tap anywhere outside the selected box to deselect
        if selectedId != nil && activeTool == nil {
          Color.clear
            .contentShape(Rectangle())
            .onTapGesture {
              self.selectedId = nil
            }
        }
        ForEach(store.items) { tool in
          toolView(tool)
        }
        // Tap-to-place capture surface when drawing mode is active
        if let direction = activeTool, projection.hasTimeProjection {
          Color.black.opacity(0.001)
            .contentShape(Rectangle())
            .gesture(
              DragGesture(minimumDistance: 0)
                .onEnded { value in
                  placeTool(direction: direction, at: value.location)
                }
            )
            .accessibilityLabel("点击图表放置\(direction.title)")
        }
      }
      .frame(
        width: max(1, projection.plotRight - projection.plotLeft),
        height: max(1, projection.plotBottom - projection.plotTop)
      )
      .clipped()
      .position(
        x: (projection.plotLeft + projection.plotRight) / 2,
        y: (projection.plotTop + projection.plotBottom) / 2
      )

      // Selected detail bar (matches Web position-tool-detail)
      if let selectedId,
         let selected = store.items.first(where: { $0.id == selectedId }) {
        let metrics = ChartPositionToolMetrics.calculate(
          tool: selected,
          currentPrice: currentPrice,
          riskAmount: riskAmount
        )
        detailBar(tool: selected, metrics: metrics)
          .padding(.horizontal, 8)
          .padding(.top, max(6, projection.plotTop + 6))
      }
    }
    .allowsHitTesting(activeTool != nil || !store.items.isEmpty)
  }

  private func placeTool(direction: ChartPositionToolDirection, at localPoint: CGPoint) {
    let screenX = Double(localPoint.x) + projection.plotLeft
    let screenY = Double(localPoint.y) + projection.plotTop
    guard let startTime = projection.timeMs(atScreenX: screenX),
          let entry = projection.price(atScreenY: screenY),
          entry > 0,
          let intervalMs = projection.intervalMs, intervalMs > 0,
          let visibleSlots = projection.visibleSlotCount, visibleSlots > 0
    else { return }

    // Mobile-friendly initial box: width ~22% of visible bars, height ~1/3 of plot span
    let bars = max(4, Int((visibleSlots * 0.22).rounded()))
    let span = projection.upperBound - projection.lowerBound
    let desired = span / 6
    let maxAllowed = min(projection.upperBound - entry, entry - projection.lowerBound)
    let distance = max(entry * 0.002, min(desired, maxAllowed > 0 ? maxAllowed : desired))
    let target = direction == .long ? entry + distance : entry - distance
    let stop = direction == .long ? entry - distance : entry + distance

    let tool = ChartPositionTool(
      id: "pos-\(Int(Date().timeIntervalSince1970 * 1000))-\(Int.random(in: 100...999))",
      direction: direction,
      startTimeMs: startTime,
      endTimeMs: startTime + Int64(bars) * intervalMs,
      entryPrice: entry,
      targetPrice: max(1e-8, target),
      stopPrice: max(1e-8, stop),
      createdAtMs: Int64(Date().timeIntervalSince1970 * 1000)
    )
    store.add(tool)
    selectedId = tool.id
    activeTool = nil
  }

  @ViewBuilder
  private func toolView(_ tool: ChartPositionTool) -> some View {
    if let rawX1 = projection.screenX(for: tool.startTimeMs),
       let rawX2 = projection.screenX(for: tool.endTimeMs),
       let rawYEntry = projection.screenY(for: tool.entryPrice),
       let rawYTarget = projection.screenY(for: tool.targetPrice),
       let rawYStop = projection.screenY(for: tool.stopPrice) {
      let x1 = rawX1 - projection.plotLeft
      let x2 = rawX2 - projection.plotLeft
      let yEntry = rawYEntry - projection.plotTop
      let yTarget = rawYTarget - projection.plotTop
      let yStop = rawYStop - projection.plotTop
      let left = min(x1, x2)
      let right = max(x1, x2)
      let width = max(12, right - left)
      let selected = selectedId == tool.id
      let metrics = ChartPositionToolMetrics.calculate(
        tool: tool,
        currentPrice: currentPrice,
        riskAmount: riskAmount
      )

      let targetTop = min(yEntry, yTarget)
      let targetHeight = max(1, abs(yTarget - yEntry))
      let stopTop = min(yEntry, yStop)
      let stopHeight = max(1, abs(yStop - yEntry))
      let boxTop = min(yTarget, yStop, yEntry)
      let boxBottom = max(yTarget, yStop, yEntry)
      let midX = left + width / 2

      ZStack {
        // Profit zone
        Rectangle()
          .fill(positiveColor.opacity(selected ? 0.24 : 0.16))
          .frame(width: width, height: targetHeight)
          .position(x: midX, y: targetTop + targetHeight / 2)
        // Loss zone
        Rectangle()
          .fill(negativeColor.opacity(selected ? 0.24 : 0.16))
          .frame(width: width, height: stopHeight)
          .position(x: midX, y: stopTop + stopHeight / 2)
        // Border when selected
        if selected {
          Rectangle()
            .stroke(Color.white.opacity(0.45), lineWidth: 1)
            .frame(width: width, height: max(2, boxBottom - boxTop))
            .position(x: midX, y: (boxTop + boxBottom) / 2)
        }
        // Body tap & drag to move entire box
        Color.clear
          .frame(width: width, height: max(24, boxBottom - boxTop))
          .contentShape(Rectangle())
          .position(x: midX, y: (boxTop + boxBottom) / 2)
          .onTapGesture {
            selectedId = selected ? nil : tool.id
          }
          .gesture(moveGesture(tool: tool))

        // Entry dashed line
        Path { p in
          p.move(to: CGPoint(x: left, y: yEntry))
          p.addLine(to: CGPoint(x: left + width, y: yEntry))
        }
        .stroke(WebTheme.text.opacity(selected ? 0.9 : 0.65), style: StrokeStyle(lineWidth: 1, dash: [4, 3]))
        .allowsHitTesting(false)

        // Target & stop lines
        Path { p in
          p.move(to: CGPoint(x: left, y: yTarget))
          p.addLine(to: CGPoint(x: left + width, y: yTarget))
        }
        .stroke(positiveColor.opacity(0.9), lineWidth: 1)
        .allowsHitTesting(false)

        Path { p in
          p.move(to: CGPoint(x: left, y: yStop))
          p.addLine(to: CGPoint(x: left + width, y: yStop))
        }
        .stroke(negativeColor.opacity(0.9), lineWidth: 1)
        .allowsHitTesting(false)

        // Labels on target/stop & center RR pill
        Text("止盈 \(formatPrice(tool.targetPrice)) (+\(String(format: "%.2f", metrics.profitPercent))%)")
          .font(.system(size: 10, weight: .semibold)).monospacedDigit()
          .foregroundStyle(.white)
          .padding(.horizontal, 5).padding(.vertical, 2)
          .background(positiveColor.opacity(0.92), in: RoundedRectangle(cornerRadius: 4))
          .position(x: midX, y: yTarget < yStop ? max(10, yTarget - 11) : yTarget + 11)
          .allowsHitTesting(false)

        Text("止损 \(formatPrice(tool.stopPrice)) (-\(String(format: "%.2f", metrics.lossPercent))%)")
          .font(.system(size: 10, weight: .semibold)).monospacedDigit()
          .foregroundStyle(.white)
          .padding(.horizontal, 5).padding(.vertical, 2)
          .background(negativeColor.opacity(0.92), in: RoundedRectangle(cornerRadius: 4))
          .position(x: midX, y: yStop < yTarget ? max(10, yStop - 11) : yStop + 11)
          .allowsHitTesting(false)

        Text("RR \(String(format: "%.2f", metrics.riskReward))")
          .font(.system(size: 10, weight: .bold)).monospacedDigit()
          .foregroundStyle(Color.white)
          .padding(.horizontal, 6).padding(.vertical, 2)
          .background(Color.black.opacity(0.68), in: Capsule())
          .position(x: midX, y: yEntry)
          .allowsHitTesting(false)

        // Large finger-friendly drag handles when selected
        if selected {
          handleView(color: positiveColor)
            .position(x: left, y: yTarget)
            .gesture(priceHandleGesture(tool: tool, handle: "targetY"))
          handleView(color: negativeColor)
            .position(x: left, y: yStop)
            .gesture(priceHandleGesture(tool: tool, handle: "stopY"))
          handleView(color: WebTheme.brand)
            .position(x: left, y: yEntry)
            .gesture(entryOrLeftGesture(tool: tool))
          handleView(color: WebTheme.brand)
            .position(x: left + width, y: yEntry)
            .gesture(rightEdgeGesture(tool: tool))
        }
      }
    }
  }

  private func handleView(color: Color) -> some View {
    Circle()
      .fill(Color.white)
      .frame(width: 12, height: 12)
      .overlay(Circle().stroke(color, lineWidth: 2.5))
      .shadow(color: .black.opacity(0.28), radius: 2, y: 1)
      .frame(width: 40, height: 40)
      .contentShape(Rectangle())
  }

  private func moveGesture(tool: ChartPositionTool) -> some Gesture {
    DragGesture(minimumDistance: 3)
      .onChanged { value in
        let key = "\(tool.id):move"
        if draggingKey != key {
          draggingKey = key
          dragOrigin = tool
          selectedId = tool.id
        }
        guard let origin = dragOrigin,
              let startPrice = projection.price(atScreenY: Double(value.startLocation.y) + projection.plotTop, clampsToPlot: false),
              let curPrice = projection.price(atScreenY: Double(value.location.y) + projection.plotTop, clampsToPlot: false),
              let startTime = projection.timeMs(atScreenX: Double(value.startLocation.x) + projection.plotLeft),
              let curTime = projection.timeMs(atScreenX: Double(value.location.x) + projection.plotLeft)
        else { return }
        let dp = curPrice - startPrice
        let dt = curTime - startTime
        store.update(id: tool.id) { item in
          item.startTimeMs = origin.startTimeMs + dt
          item.endTimeMs = origin.endTimeMs + dt
          item.entryPrice = max(1e-8, origin.entryPrice + dp)
          item.targetPrice = max(1e-8, origin.targetPrice + dp)
          item.stopPrice = max(1e-8, origin.stopPrice + dp)
        }
      }
      .onEnded { _ in
        draggingKey = nil
        dragOrigin = nil
      }
  }

  private func priceHandleGesture(tool: ChartPositionTool, handle: String) -> some Gesture {
    DragGesture(minimumDistance: 0)
      .onChanged { value in
        guard let price = projection.price(atScreenY: Double(value.location.y) + projection.plotTop),
              price > 0
        else { return }
        store.update(id: tool.id) { item in
          let minEps = max(1e-8, item.entryPrice * 0.0005)
          if handle == "targetY" {
            item.targetPrice = item.direction == .long
              ? max(item.entryPrice + minEps, price)
              : min(item.entryPrice - minEps, price)
          } else {
            item.stopPrice = item.direction == .long
              ? min(item.entryPrice - minEps, price)
              : max(item.entryPrice + minEps, price)
          }
        }
      }
  }

  private func entryOrLeftGesture(tool: ChartPositionTool) -> some Gesture {
    DragGesture(minimumDistance: 0)
      .onChanged { value in
        guard let intervalMs = projection.intervalMs else { return }
        store.update(id: tool.id) { item in
          if let t = projection.timeMs(atScreenX: Double(value.location.x) + projection.plotLeft) {
            item.startTimeMs = min(t, item.endTimeMs - intervalMs)
          }
          if let p = projection.price(atScreenY: Double(value.location.y) + projection.plotTop) {
            item.entryPrice = ChartPositionTool.clampedEntry(target: item.targetPrice, stop: item.stopPrice, candidate: p)
          }
        }
      }
  }

  private func rightEdgeGesture(tool: ChartPositionTool) -> some Gesture {
    DragGesture(minimumDistance: 0)
      .onChanged { value in
        guard let intervalMs = projection.intervalMs,
              let t = projection.timeMs(atScreenX: Double(value.location.x) + projection.plotLeft)
        else { return }
        store.update(id: tool.id) { item in
          item.endTimeMs = max(t, item.startTimeMs + intervalMs)
        }
      }
  }

  private func detailBar(tool: ChartPositionTool, metrics: ChartPositionToolMetrics) -> some View {
    HStack(spacing: 8) {
      Text(tool.direction.shortTitle)
        .font(.system(size: 11, weight: .bold))
        .foregroundStyle(tool.direction == .long ? positiveColor : negativeColor)
      Text("入 \(formatPrice(metrics.entryPrice))")
      Text("RR \(String(format: "%.2f", metrics.riskReward))")
      Text("止盈 \(String(format: "+%.1f", metrics.profitPnl))U")
        .foregroundStyle(positiveColor)
      Text("止损 \(String(format: "%.1f", metrics.lossPnl))U")
        .foregroundStyle(negativeColor)
      Spacer(minLength: 2)
      Button {
        store.delete(id: tool.id)
        selectedId = nil
      } label: {
        Image(systemName: "trash")
          .font(.system(size: 12, weight: .semibold))
          .foregroundStyle(negativeColor)
          .frame(width: 26, height: 26)
      }
      .buttonStyle(.plain)
      .accessibilityLabel("删除测量工具")
    }
    .font(.system(size: 10.5, weight: .medium)).monospacedDigit()
    .foregroundStyle(WebTheme.text)
    .padding(.horizontal, 10)
    .padding(.vertical, 6)
    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 10))
    .overlay(RoundedRectangle(cornerRadius: 10).stroke(WebTheme.border, lineWidth: 0.7))
  }
}
