import Foundation
import SwiftUI

enum ChartLineOrientation: String, Codable, Equatable, Sendable {
  case horizontal
  case vertical

  var title: String { self == .horizontal ? "横线" : "竖线" }
}

enum ChartLineStyle: String, Codable, CaseIterable, Equatable, Sendable {
  case solid
  case dashed
  case dotted

  var label: String {
    switch self {
    case .solid: return "实线"
    case .dashed: return "虚线"
    case .dotted: return "点线"
    }
  }

  func dashPattern(lineWidth: CGFloat) -> [CGFloat] {
    switch self {
    case .solid: return []
    case .dashed: return [max(5, lineWidth * 3), max(4, lineWidth * 2)]
    case .dotted: return [max(1.5, lineWidth), max(3, lineWidth * 2)]
    }
  }
}

enum ChartLinePalette {
  struct Option: Identifiable, Equatable {
    let hex: String
    let name: String
    var id: String { hex }
  }

  // Matches Web LINE_COLORS
  static let presets: [Option] = [
    Option(hex: "#0ECB81", name: "绿"),
    Option(hex: "#F6465D", name: "红"),
    Option(hex: "#2D7FF9", name: "蓝"),
    Option(hex: "#F5B942", name: "金"),
    Option(hex: "#FFFFFF", name: "白"),
    Option(hex: "#A78BFA", name: "紫"),
    Option(hex: "#F06292", name: "粉"),
  ]

  static let widths: [Int] = [1, 2, 3, 4, 5, 6]

  static func color(from hex: String) -> Color {
    var clean = hex.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
    if clean.hasPrefix("#") { clean.removeFirst() }
    guard clean.count == 6, let value = UInt32(clean, radix: 16) else {
      return Color(red: 0.055, green: 0.796, blue: 0.506)
    }
    return Color(
      red: Double((value >> 16) & 0xFF) / 255,
      green: Double((value >> 8) & 0xFF) / 255,
      blue: Double(value & 0xFF) / 255
    )
  }

  // Matches Web axisTagForeground: NTSC luminance > 160 uses black text, otherwise white.
  static func contrastingText(for hex: String) -> Color {
    var clean = hex.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
    if clean.hasPrefix("#") { clean.removeFirst() }
    guard clean.count == 6, let value = UInt32(clean, radix: 16) else { return .white }
    let r = Double((value >> 16) & 0xFF)
    let g = Double((value >> 8) & 0xFF)
    let b = Double(value & 0xFF)
    return (0.199 * r + 0.687 * g + 0.114 * b) > 160 ? .black : .white
  }
}

struct ChartLineDefaults: Codable, Equatable, Sendable {
  var colorHex: String = ChartLinePalette.presets[0].hex
  var lineWidth: Int = 1
  var lineStyle: ChartLineStyle = .solid
}

struct ChartLine: Identifiable, Codable, Equatable, Sendable {
  let id: String
  let orientation: ChartLineOrientation
  var price: Double?
  var timeMs: Int64?
  var colorHex: String
  var lineWidth: Int
  var lineStyle: ChartLineStyle
  let createdAtMs: Int64
}

@MainActor
final class ChartLineStore: ObservableObject {
  @Published private(set) var items: [ChartLine] = []
  @Published private(set) var defaults: ChartLineDefaults

  private var currentSymbol = ""
  private let maxItems = 48
  private let keyPrefix = "integrated.chart.lines.v1."
  private let defaultsKey = "integrated.chart.lineDefaults.v1"

  init() {
    if let data = UserDefaults.standard.data(forKey: defaultsKey),
       let decoded = try? JSONDecoder().decode(ChartLineDefaults.self, from: data) {
      defaults = decoded
    } else {
      defaults = ChartLineDefaults()
    }
  }

  func load(symbol: String) {
    let normalized = symbol.uppercased()
    guard normalized != currentSymbol else { return }
    currentSymbol = normalized
    guard let data = UserDefaults.standard.data(forKey: keyPrefix + normalized),
          let decoded = try? JSONDecoder().decode([ChartLine].self, from: data)
    else {
      items = []
      return
    }
    items = decoded.filter { line in
      switch line.orientation {
      case .horizontal: return (line.price ?? 0) > 0
      case .vertical: return line.timeMs != nil
      }
    }
  }

  @discardableResult
  func addHorizontal(price: Double) -> ChartLine {
    let line = ChartLine(
      id: "line-\(Int(Date().timeIntervalSince1970 * 1000))-\(Int.random(in: 100...999))",
      orientation: .horizontal,
      price: max(1e-8, price),
      timeMs: nil,
      colorHex: defaults.colorHex,
      lineWidth: defaults.lineWidth,
      lineStyle: defaults.lineStyle,
      createdAtMs: Int64(Date().timeIntervalSince1970 * 1000)
    )
    items = Array((items + [line]).suffix(maxItems))
    save()
    return line
  }

  @discardableResult
  func addVertical(timeMs: Int64) -> ChartLine {
    let line = ChartLine(
      id: "line-\(Int(Date().timeIntervalSince1970 * 1000))-\(Int.random(in: 100...999))",
      orientation: .vertical,
      price: nil,
      timeMs: timeMs,
      colorHex: defaults.colorHex,
      lineWidth: defaults.lineWidth,
      lineStyle: defaults.lineStyle,
      createdAtMs: Int64(Date().timeIntervalSince1970 * 1000)
    )
    items = Array((items + [line]).suffix(maxItems))
    save()
    return line
  }

  func update(id: String, _ transform: (inout ChartLine) -> Void) {
    guard let index = items.firstIndex(where: { $0.id == id }) else { return }
    transform(&items[index])
    save()
  }

  func applyStyle(id: String, colorHex: String? = nil, lineWidth: Int? = nil, lineStyle: ChartLineStyle? = nil) {
    guard let index = items.firstIndex(where: { $0.id == id }) else { return }
    if let colorHex {
      items[index].colorHex = colorHex
      defaults.colorHex = colorHex
    }
    if let lineWidth {
      items[index].lineWidth = lineWidth
      defaults.lineWidth = lineWidth
    }
    if let lineStyle {
      items[index].lineStyle = lineStyle
      defaults.lineStyle = lineStyle
    }
    save()
    saveDefaults()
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

  private func saveDefaults() {
    guard let data = try? JSONEncoder().encode(defaults) else { return }
    UserDefaults.standard.set(data, forKey: defaultsKey)
  }
}

struct ChartLineOverlay: View {
  @ObservedObject var store: ChartLineStore
  let projection: ChartPriceProjection
  @Binding var activeLineTool: ChartLineOrientation?
  @Binding var selectedLineId: String?
  var onSelectLine: (() -> Void)? = nil
  let formatPrice: (Double) -> String

  private enum MenuKind: Equatable {
    case width
    case lineStyle
    case color
  }

  @State private var menuKind: MenuKind?

  var body: some View {
    let plotWidth = max(1, projection.plotRight - projection.plotLeft)
    let plotHeight = max(1, projection.plotBottom - projection.plotTop)

    ZStack(alignment: .topLeading) {
      // Plot-clipped lines & hit corridors
      ZStack {
        if selectedLineId != nil && activeLineTool == nil {
          Color.clear
            .contentShape(Rectangle())
            .onTapGesture {
              selectedLineId = nil
              menuKind = nil
            }
        }

        ForEach(store.items) { line in
          lineView(line, plotWidth: plotWidth, plotHeight: plotHeight)
        }

        // Tap-to-place surface when horizontal/vertical tool is active
        if let orientation = activeLineTool {
          Color.black.opacity(0.001)
            .contentShape(Rectangle())
            .gesture(
              DragGesture(minimumDistance: 0)
                .onEnded { value in
                  placeLine(orientation: orientation, at: value.location)
                }
            )
            .accessibilityLabel("点击图表放置\(orientation.title)")
        }
      }
      .frame(width: plotWidth, height: plotHeight)
      .clipped()
      .position(
        x: (projection.plotLeft + projection.plotRight) / 2,
        y: (projection.plotTop + projection.plotBottom) / 2
      )

      // Right price axis tags for horizontal lines (matches Web chart-line-axis-tag)
      ForEach(store.items) { line in
        if line.orientation == .horizontal,
           let price = line.price,
           let y = projection.screenY(for: price),
           y >= projection.plotTop,
           y <= projection.plotBottom {
          Text(formatPrice(price))
            .font(.system(size: 10, weight: .semibold)).monospacedDigit()
            .foregroundStyle(ChartLinePalette.contrastingText(for: line.colorHex))
            .padding(.horizontal, 5).padding(.vertical, 2)
            .background(ChartLinePalette.color(from: line.colorHex), in: RoundedRectangle(cornerRadius: 3))
            .position(x: projection.plotRight + 28, y: y)
            .allowsHitTesting(false)
        }
      }

      // Floating style editor bar when a line is selected
      if let selectedLineId,
         let selected = store.items.first(where: { $0.id == selectedLineId }) {
        VStack(spacing: 6) {
          editorBar(selected)
          if let menuKind {
            styleSubmenu(selected, kind: menuKind)
          }
        }
        .frame(maxWidth: .infinity)
        .padding(.horizontal, 10)
        .padding(.top, max(6, projection.plotTop + 6))
      }
    }
    .allowsHitTesting(activeLineTool != nil || !store.items.isEmpty)
    .onChange(of: selectedLineId) { _, _ in
      menuKind = nil
    }
  }

  private func placeLine(orientation: ChartLineOrientation, at localPoint: CGPoint) {
    let screenX = Double(localPoint.x) + projection.plotLeft
    let screenY = Double(localPoint.y) + projection.plotTop
    let created: ChartLine
    switch orientation {
    case .horizontal:
      guard let price = projection.price(atScreenY: screenY), price > 0 else { return }
      created = store.addHorizontal(price: price)
    case .vertical:
      guard let timeMs = projection.timeMs(atScreenX: screenX) else { return }
      created = store.addVertical(timeMs: timeMs)
    }
    onSelectLine?()
    selectedLineId = created.id
    activeLineTool = nil
  }

  @ViewBuilder
  private func lineView(_ line: ChartLine, plotWidth: Double, plotHeight: Double) -> some View {
    let color = ChartLinePalette.color(from: line.colorHex)
    let width = CGFloat(line.lineWidth)
    let selected = selectedLineId == line.id
    let dash = line.lineStyle.dashPattern(lineWidth: width)
    let stroke = StrokeStyle(lineWidth: width, lineCap: .butt, dash: dash)

    if line.orientation == .horizontal,
       let price = line.price,
       let rawY = projection.screenY(for: price) {
      let y = rawY - projection.plotTop
      ZStack {
        Path { p in
          p.move(to: CGPoint(x: 0, y: y))
          p.addLine(to: CGPoint(x: plotWidth, y: y))
        }
        .stroke(color, style: stroke)
        .allowsHitTesting(false)

        if selected {
          Circle()
            .fill(Color.white)
            .frame(width: 10, height: 10)
            .overlay(Circle().stroke(color, lineWidth: 2))
            .position(x: plotWidth * 0.5, y: y)
            .allowsHitTesting(false)
        }

        Color.clear
          .frame(width: plotWidth, height: 28)
          .contentShape(Rectangle())
          .position(x: plotWidth / 2, y: y)
          .onTapGesture {
            if selected {
              selectedLineId = nil
            } else {
              onSelectLine?()
              selectedLineId = line.id
            }
          }
          .gesture(
            DragGesture(minimumDistance: 3)
              .onChanged { value in
                onSelectLine?()
                selectedLineId = line.id
                let screenY = Double(value.location.y) + projection.plotTop
                if let newPrice = projection.price(atScreenY: screenY), newPrice > 0 {
                  store.update(id: line.id) { $0.price = newPrice }
                }
              }
          )
      }
    } else if line.orientation == .vertical,
              let timeMs = line.timeMs,
              let rawX = projection.screenX(for: timeMs) {
      let x = rawX - projection.plotLeft
      ZStack {
        Path { p in
          p.move(to: CGPoint(x: x, y: 0))
          p.addLine(to: CGPoint(x: x, y: plotHeight))
        }
        .stroke(color, style: stroke)
        .allowsHitTesting(false)

        if selected {
          Circle()
            .fill(Color.white)
            .frame(width: 10, height: 10)
            .overlay(Circle().stroke(color, lineWidth: 2))
            .position(x: x, y: plotHeight * 0.5)
            .allowsHitTesting(false)
        }

        Color.clear
          .frame(width: 28, height: plotHeight)
          .contentShape(Rectangle())
          .position(x: x, y: plotHeight / 2)
          .onTapGesture {
            if selected {
              selectedLineId = nil
            } else {
              onSelectLine?()
              selectedLineId = line.id
            }
          }
          .gesture(
            DragGesture(minimumDistance: 3)
              .onChanged { value in
                onSelectLine?()
                selectedLineId = line.id
                let screenX = Double(value.location.x) + projection.plotLeft
                if let newTime = projection.timeMs(atScreenX: screenX) {
                  store.update(id: line.id) { $0.timeMs = newTime }
                }
              }
          )
      }
    }
  }

  private func editorBar(_ line: ChartLine) -> some View {
    let color = ChartLinePalette.color(from: line.colorHex)
    return HStack(spacing: 8) {
      Text(line.orientation.title)
        .font(.system(size: 11, weight: .bold))
        .foregroundStyle(WebTheme.text)

      Button {
        menuKind = menuKind == .width ? nil : .width
      } label: {
        HStack(spacing: 4) {
          Rectangle().fill(color).frame(width: 14, height: CGFloat(min(4, max(1, line.lineWidth))))
          Text("\(line.lineWidth)px").font(.system(size: 11, weight: .medium)).monospacedDigit()
          Image(systemName: "chevron.down").font(.system(size: 8, weight: .semibold))
        }
        .foregroundStyle(WebTheme.text)
        .padding(.horizontal, 8).padding(.vertical, 5)
        .background(menuKind == .width ? WebTheme.brand.opacity(0.18) : WebTheme.secondaryButton, in: RoundedRectangle(cornerRadius: 6))
      }
      .buttonStyle(.plain)

      Button {
        menuKind = menuKind == .lineStyle ? nil : .lineStyle
      } label: {
        HStack(spacing: 4) {
          Text(line.lineStyle.label).font(.system(size: 11, weight: .medium))
          Image(systemName: "chevron.down").font(.system(size: 8, weight: .semibold))
        }
        .foregroundStyle(WebTheme.text)
        .padding(.horizontal, 8).padding(.vertical, 5)
        .background(menuKind == .lineStyle ? WebTheme.brand.opacity(0.18) : WebTheme.secondaryButton, in: RoundedRectangle(cornerRadius: 6))
      }
      .buttonStyle(.plain)

      Button {
        menuKind = menuKind == .color ? nil : .color
      } label: {
        HStack(spacing: 4) {
          Circle().fill(color).frame(width: 12, height: 12)
            .overlay(Circle().stroke(WebTheme.border, lineWidth: 0.7))
          Image(systemName: "chevron.down").font(.system(size: 8, weight: .semibold))
        }
        .foregroundStyle(WebTheme.text)
        .padding(.horizontal, 8).padding(.vertical, 5)
        .background(menuKind == .color ? WebTheme.brand.opacity(0.18) : WebTheme.secondaryButton, in: RoundedRectangle(cornerRadius: 6))
      }
      .buttonStyle(.plain)

      Button {
        store.delete(id: line.id)
        selectedLineId = nil
        menuKind = nil
      } label: {
        Image(systemName: "trash")
          .font(.system(size: 12, weight: .semibold))
          .foregroundStyle(WebTheme.danger)
          .frame(width: 28, height: 28)
      }
      .buttonStyle(.plain)
      .accessibilityLabel("删除线条")
    }
    .padding(.horizontal, 10).padding(.vertical, 6)
    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 10))
    .overlay(RoundedRectangle(cornerRadius: 10).stroke(WebTheme.border, lineWidth: 0.8))
    .shadow(color: .black.opacity(0.18), radius: 6, y: 2)
  }

  @ViewBuilder
  private func styleSubmenu(_ line: ChartLine, kind: MenuKind) -> some View {
    let color = ChartLinePalette.color(from: line.colorHex)
    HStack(spacing: 6) {
      switch kind {
      case .width:
        ForEach(ChartLinePalette.widths, id: \.self) { w in
          Button {
            store.applyStyle(id: line.id, lineWidth: w)
            menuKind = nil
          } label: {
            VStack(spacing: 3) {
              Rectangle().fill(color).frame(width: 18, height: CGFloat(w))
              Text("\(w)").font(.system(size: 9, weight: .medium)).monospacedDigit()
            }
            .foregroundStyle(line.lineWidth == w ? WebTheme.brand : WebTheme.secondary)
            .frame(width: 34, height: 32)
            .background(line.lineWidth == w ? WebTheme.brand.opacity(0.18) : WebTheme.secondaryButton, in: RoundedRectangle(cornerRadius: 6))
            .overlay(RoundedRectangle(cornerRadius: 6).stroke(line.lineWidth == w ? WebTheme.brand : Color.clear, lineWidth: 1))
          }.buttonStyle(.plain)
        }
      case .lineStyle:
        ForEach(ChartLineStyle.allCases, id: \.self) { st in
          Button {
            store.applyStyle(id: line.id, lineStyle: st)
            menuKind = nil
          } label: {
            VStack(spacing: 4) {
              Path { p in
                p.move(to: CGPoint(x: 0, y: 1))
                p.addLine(to: CGPoint(x: 24, y: 1))
              }
              .stroke(color, style: StrokeStyle(lineWidth: 2, dash: st.dashPattern(lineWidth: 2)))
              .frame(width: 24, height: 2)
              Text(st.label).font(.system(size: 10, weight: .medium))
            }
            .foregroundStyle(line.lineStyle == st ? WebTheme.brand : WebTheme.secondary)
            .frame(width: 52, height: 36)
            .background(line.lineStyle == st ? WebTheme.brand.opacity(0.18) : WebTheme.secondaryButton, in: RoundedRectangle(cornerRadius: 6))
            .overlay(RoundedRectangle(cornerRadius: 6).stroke(line.lineStyle == st ? WebTheme.brand : Color.clear, lineWidth: 1))
          }.buttonStyle(.plain)
        }
      case .color:
        ForEach(ChartLinePalette.presets) { opt in
          let active = line.colorHex.uppercased() == opt.hex.uppercased()
          Button {
            store.applyStyle(id: line.id, colorHex: opt.hex)
            menuKind = nil
          } label: {
            VStack(spacing: 3) {
              Circle().fill(ChartLinePalette.color(from: opt.hex))
                .frame(width: 18, height: 18)
                .overlay(Circle().stroke(active ? WebTheme.brand : WebTheme.border, lineWidth: active ? 2 : 0.7))
              Text(opt.name).font(.system(size: 9, weight: .medium))
                .foregroundStyle(active ? WebTheme.brand : WebTheme.secondary)
            }
            .frame(width: 30, height: 36)
          }.buttonStyle(.plain)
        }
      }
    }
    .padding(.horizontal, 10).padding(.vertical, 8)
    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 10))
    .overlay(RoundedRectangle(cornerRadius: 10).stroke(WebTheme.border, lineWidth: 0.8))
    .shadow(color: .black.opacity(0.22), radius: 8, y: 3)
  }
}
