import SwiftUI
import UIKit

enum TradingOrderType: String, Codable, CaseIterable, Identifiable {
    case makerOnly = "MAKER_ONLY"
    case limit = "LIMIT"
    case market = "MARKET"

    var id: String { rawValue }

    var title: String {
        switch self {
        case .makerOnly: "只做Maker"
        case .limit: "限价单"
        case .market: "市价单"
        }
    }
}

enum ChartOrderSide: Equatable {
    case long
    case short

    var title: String {
        switch self {
        case .long: "做多"
        case .short: "做空"
        }
    }

}

enum ChartOrderLineKind: Equatable {
    case entry
    case stopLoss
}

struct ChartOrderDrawingState: Equatable {
    let side: ChartOrderSide
    let entryOrderType: TradingOrderType
    let referencePrice: Double
    let riskAmount: Double
    var entryPrice: Double?
    var stopLossPrice: Double
    var allowsSideChange = false
    var isEditable = true

    var inferredSide: ChartOrderSide {
        allowsSideChange ? (stopLossPrice < effectiveEntryPrice ? .long : .short) : side
    }

    static func make(
        side: ChartOrderSide,
        entryOrderType: TradingOrderType,
        referencePrice: Double,
        riskAmount: Double = 0
    ) -> ChartOrderDrawingState? {
        guard referencePrice.isFinite, referencePrice > 0 else {
            return nil
        }
        let direction = side == .long ? -1.0 : 1.0
        let entryPrice = entryOrderType == .market
            ? nil
            : referencePrice * (1 + direction * 0.004)
        let stopLossPrice = referencePrice * (1 + direction * 0.014)
        return ChartOrderDrawingState(
            side: side,
            entryOrderType: entryOrderType,
            referencePrice: referencePrice,
            riskAmount: riskAmount,
            entryPrice: entryPrice,
            stopLossPrice: stopLossPrice
        )
    }

    var entryLineTitle: String {
        switch entryOrderType {
        case .makerOnly: "Maker建仓"
        case .limit: "限价建仓"
        case .market: "市价建仓"
        }
    }

    var modeSummary: String {
        entryOrderType == .market
            ? "市价建仓 · 拖动止损线"
            : "\(entryLineTitle) · 拖动价格线"
    }

    var effectiveEntryPrice: Double {
        entryPrice ?? referencePrice
    }

    var stopDrawdownPercent: Double {
        guard effectiveEntryPrice.isFinite,
              effectiveEntryPrice > 0 else {
            return 0
        }
        return abs(effectiveEntryPrice - stopLossPrice)
            / effectiveEntryPrice * 100
    }

    var plannedPositionNotional: Double? {
        let distance = abs(effectiveEntryPrice - stopLossPrice)
        guard riskAmount.isFinite,
              riskAmount > 0,
              effectiveEntryPrice.isFinite,
              effectiveEntryPrice > 0,
              distance.isFinite,
              distance > 0 else {
            return nil
        }
        let value = riskAmount / distance * effectiveEntryPrice
        return value.isFinite && value > 0 ? value : nil
    }

    mutating func move(
        _ line: ChartOrderLineKind,
        to proposedPrice: Double,
        within range: ClosedRange<Double>,
        allowsOffscreenStopLoss: Bool = false
    ) {
        guard isEditable, proposedPrice.isFinite,
              range.lowerBound.isFinite,
              range.upperBound.isFinite,
              range.upperBound > range.lowerBound else {
            return
        }
        let minimumGap = max(
            referencePrice * 0.0001,
            (range.upperBound - range.lowerBound) * 0.001
        )
        if allowsOffscreenStopLoss, line == .stopLoss, entryOrderType != .market {
            guard proposedPrice > 0 else { return }
            if allowsSideChange {
                stopLossPrice = proposedPrice
            } else {
                let entry = effectiveEntryPrice
                let candidate = side == .long ? min(proposedPrice, entry - minimumGap)
                    : max(proposedPrice, entry + minimumGap)
                if candidate > 0, candidate.isFinite { stopLossPrice = candidate }
            }
            return
        }
        if allowsSideChange {
            let price = clamp(proposedPrice, range)
            if line == .entry, entryPrice != nil { entryPrice = price }
            if line == .stopLoss { stopLossPrice = price }
            return
        }

        switch line {
        case .entry:
            guard entryPrice != nil else { return }
            switch side {
            case .long:
                let lower = min(
                    range.upperBound,
                    max(range.lowerBound, stopLossPrice + minimumGap)
                )
                entryPrice = clamp(
                    proposedPrice,
                    lower...range.upperBound
                )
            case .short:
                let upper = max(
                    range.lowerBound,
                    min(range.upperBound, stopLossPrice - minimumGap)
                )
                entryPrice = clamp(
                    proposedPrice,
                    range.lowerBound...upper
                )
            }
        case .stopLoss:
            let entry = entryPrice ?? referencePrice
            switch side {
            case .long:
                let upper = max(
                    range.lowerBound,
                    min(range.upperBound, entry - minimumGap)
                )
                stopLossPrice = clamp(
                    proposedPrice,
                    range.lowerBound...upper
                )
            case .short:
                let lower = min(
                    range.upperBound,
                    max(range.lowerBound, entry + minimumGap)
                )
                stopLossPrice = clamp(
                    proposedPrice,
                    lower...range.upperBound
                )
            }
        }
    }

    private func clamp(
        _ value: Double,
        _ range: ClosedRange<Double>
    ) -> Double {
        min(range.upperBound, max(range.lowerBound, value))
    }
}

struct ChartPositionLine: Identifiable, Equatable {
    enum Kind: String {
        case entry, stopLoss, takeProfit, pendingEntry, pendingStopLoss

        var isPendingLimit: Bool { self == .pendingEntry || self == .pendingStopLoss }
    }
    let id: String
    let kind: Kind
    let price: Decimal
    let title: String
    var detail: String = ""
    var profit: Decimal? = nil

    static func positions(in rows: [JSONValue], symbol: String) -> [JSONValue] {
        rows.filter { row in
            guard row.value("symbol", fallback: "").uppercased() == symbol.uppercased() else { return false }
            if let status = row["status"], status.text != "0" { return false }
            if let size = row["exchange_size"] ?? row["size"] {
                guard let amount = size.decimal, !amount.isNaN, amount != 0 else { return false }
            }
            return true
        }
    }

    static func lines(in rows: [JSONValue], symbol: String, currentPrice: Decimal? = nil) -> [Self] {
        let matching = positions(in: rows, symbol: symbol)
        return matching.enumerated().flatMap { index, row -> [Self] in
            let prefix = row.value("id", fallback: String(index)) + "." + row.value("side")
            let side = matching.count > 1 ? (row.value("side") == "0" ? "多 · " : "空 · ") : ""
            let profit = currentPrice.flatMap {
                PositionLiveValuation(row: row, quote: PositionMarketQuote(price: $0, eventTime: 0))?.profit
            }
            func valid(_ key: String) -> Decimal? {
                guard let value = row[key]?.decimal, !value.isNaN, value > 0 else { return nil }
                return value
            }
            func detail(_ kind: Kind) -> String {
                if kind == .entry { return "" }
                if kind == .stopLoss {
                    return row["stop_loss_amount"]?.decimal.map {
                        DisplayNumber.amount(-abs($0), maximumFractionDigits: 1) + " U"
                    } ?? "-"
                }
                let projected = PositionEntryFeePresentation.finiteDecimal(row["manual_take_profit_pnl"])
                    ?? {
                        guard let target = PositionEntryFeePresentation.finiteDecimal(row["manual_take_profit_price"]),
                              target > 0,
                              let entry = PositionEntryFeePresentation.finiteDecimal(row["open_price"]),
                              entry > 0,
                              let quantity = PositionEntryFeePresentation.finiteDecimal(row["exchange_size"] ?? row["size"]),
                              quantity > 0 else { return nil }
                        return (row.value("side") == "0" ? target - entry : entry - target) * quantity
                    }()
                return projected.map {
                    DisplayNumber.amount($0, maximumFractionDigits: 1, signed: true) + " U"
                } ?? "-"
            }
            var result: [Self] = []
            func append(_ kind: Kind, _ price: Decimal?, _ title: String) {
                if let price { result.append(Self(id: prefix + "." + kind.rawValue,
                    kind: kind, price: price, title: kind == .entry ? title : side + title, detail: detail(kind),
                    profit: kind == .entry ? profit : nil)) }
            }
            append(.entry, valid("open_price"), "开仓")
            append(.stopLoss, row["market_stop_set"]?.flag == true
                ? valid("market_stop_price") ?? valid("stop_loss_price") : valid("stop_loss_price"), "止损")
            if row["manual_take_profit_set"]?.flag == true {
                append(.takeProfit, valid("manual_take_profit_price"), "止盈")
            }
            return result
        }
    }

    static func pendingLimitLines(in rows: [JSONValue], symbol: String) -> [Self] {
        rows.flatMap { row -> [Self] in
            guard row.value("symbol") == symbol, row.value("order_kind") == "limit",
                  row.value("status") == "0", let identity = USDTPageModel.recordIdentity(row) else { return [] }
            func positive(_ key: String) -> Decimal? {
                guard let number = PositionEntryFeePresentation.finiteDecimal(row[key]), number > 0 else { return nil }
                return number
            }
            var lines: [Self] = []
            if let entry = positive("limit_price") {
                let amount = positive("position_amount").map { DisplayNumber.amount($0, maximumFractionDigits: 2) + " U" } ?? "—"
                lines.append(Self(id: identity + ".entry", kind: .pendingEntry, price: entry, title: "限价委托：", detail: amount))
            }
            if let stop = positive("stop_loss_price") {
                let risk = positive("stop_loss_amount").map { DisplayNumber.amount(-$0, maximumFractionDigits: 2) } ?? "—"
                lines.append(Self(id: identity + ".stopLoss", kind: .pendingStopLoss, price: stop, title: "止损：", detail: risk))
            }
            return lines
        }
    }

    func color(neutral: ChartColor) -> ChartColor {
        switch kind {
        case .entry:
            if let profit, profit > 0 { .rgb(0x0ECB81) }
            else if let profit, profit < 0 { .rgb(0xF6465D) }
            else { neutral }
        case .stopLoss, .pendingStopLoss: .rgb(0xF6465D)
        case .takeProfit: .rgb(0x0ECB81)
        case .pendingEntry: .rgb(0x3179F5)
        }
    }
}

/// Uses the displayed chart price so the amount and the Metal current-price line agree.
struct ChartPositionProfitLoss: Equatable {
    let price: Decimal
    let amount: Decimal

    var text: String { DisplayNumber.amount(amount, maximumFractionDigits: 1, signed: true) + " U" }
    var isLoss: Bool { amount < 0 }

    static func make(in rows: [JSONValue], symbol: String, currentPrice: Decimal?) -> Self? {
        guard let currentPrice, !currentPrice.isNaN, currentPrice > 0 else { return nil }
        let positions = ChartPositionLine.positions(in: rows, symbol: symbol)
        guard !positions.isEmpty else { return nil }
        var amount = Decimal.zero
        for row in positions {
            guard let value = PositionLiveValuation(row: row,
                quote: PositionMarketQuote(price: currentPrice, eventTime: 0)),
                  !value.profit.isNaN else { return nil }
            amount += value.profit
        }
        guard !amount.isNaN else { return nil }
        return Self(price: currentPrice, amount: amount)
    }
}

enum ChartPositionEntryMarkers {
    static func markers(in rows: [JSONValue], symbol: String) -> [ChartCandleMarker] {
        ChartPositionLine.positions(in: rows, symbol: symbol).enumerated().compactMap { index, row in
            guard let quantity = (row["exchange_size"] ?? row["size"])?.decimal,
                  !quantity.isNaN, quantity != 0,
                  let side = row["side"]?.text, ["0", "1"].contains(side),
                  let date = ["opened_at", "created_at"].compactMap({ key in
                      row[key].flatMap { WebFormat.date($0.text) }
                  }).first else { return nil }
            let milliseconds = date.timeIntervalSince1970 * 1_000
            guard milliseconds.isFinite, milliseconds > 0, milliseconds < Double(Int64.max) else { return nil }
            let isLong = side == "0"
            return ChartCandleMarker(id: "position-entry." + row.value("id", fallback: String(index)) + "." + side,
                symbol: symbol.uppercased(), timestamp: Int64(milliseconds.rounded(.down)), text: isLong ? "B" : "S",
                placement: isLong ? .below : .above, color: isLong ? .positive : .negative,
                accessibilityLabel: isLong ? "当前多仓开仓标记" : "当前空仓开仓标记")
        }
    }
}

struct ChartPositionLinesOverlay: View {
    let lines: [ChartPositionLine]
    let projection: ChartPriceProjection
    var profitLoss: ChartPositionProfitLoss? = nil

    static func labelFrames(lines: [ChartPositionLine], projection: ChartPriceProjection,
                            profitLoss: ChartPositionProfitLoss? = nil) -> [CGRect] {
        var frames = lines.compactMap { line -> CGRect? in
            guard let y = projection.screenY(for: NSDecimalNumber(decimal: line.price).doubleValue),
                  y >= projection.plotTop, y <= projection.plotBottom else { return nil }
            let label = labelLayout(for: line, projection: projection)
            let height = 20.0
            return CGRect(x: label.centerX - label.width / 2, y: y - height / 2, width: label.width, height: height)
        }
        if let profitLoss, let frame = profitLabelFrame(profitLoss, projection: projection, avoiding: frames) {
            frames.append(frame)
        }
        return frames
    }

    static func profitLabelFrame(_ value: ChartPositionProfitLoss, projection: ChartPriceProjection,
                                 avoiding frames: [CGRect] = []) -> CGRect? {
        guard let projectedY = projection.screenY(for: NSDecimalNumber(decimal: value.price).doubleValue) else { return nil }
        // Match Metal's 16 pt current-price marker, including its offscreen clamp.
        let height = min(16, projection.plotBottom - projection.plotTop)
        let centerY = min(projection.plotBottom - height / 2, max(projection.plotTop + height / 2, projectedY))
        let inset = min(6, (projection.plotRight - projection.plotLeft) / 4)
        let left = projection.plotLeft + inset, right = projection.plotRight - inset
        let width = min(80, right - left)
        let occupied = frames.filter { $0.maxY > centerY - height / 2 - 2 && $0.minY < centerY + height / 2 + 2 }
        // At entry or a protection price, keep both captions readable on the same line.
        let nextX = occupied.map { Double($0.maxX) }.max().map { $0 + 4 } ?? left
        let x = min(max(left, nextX), right - min(40, width))
        return CGRect(x: x, y: centerY - height / 2, width: min(width, right - x), height: height)
    }

    private static func labelLayout(for line: ChartPositionLine, projection: ChartPriceProjection) -> ChartPriceLineLabelLayout {
        if line.kind.isPendingLimit {
            return ChartPriceLineLabelLayout(projection: projection, texts: [line.title + line.detail], trailing: true)
        }
        return ChartPriceLineLabelLayout(projection: projection, texts: [], fixedWidth: line.kind == .entry ? 40 : 80)
    }

    var body: some View {
        GeometryReader { _ in
            ZStack(alignment: .topLeading) {
                ForEach(lines) { line in
                    let label = Self.labelLayout(for: line, projection: projection)
                    let price = NSDecimalNumber(decimal: line.price).doubleValue
                    if let y = projection.screenY(for: price),
                       y >= projection.plotTop, y <= projection.plotBottom {
                        Path { path in
                            path.move(to: CGPoint(x: projection.plotLeft, y: y))
                            path.addLine(to: CGPoint(x: projection.plotRight, y: y))
                        }.stroke(color(line), style: StrokeStyle(lineWidth: line.kind.isPendingLimit ? 1 : 0.5,
                            lineCap: line.kind.isPendingLimit ? .round : .butt,
                            dash: line.kind.isPendingLimit ? [0.5, 3] : [4, 4]))
                        ChartPriceLineLabel(title: line.title, price: line.detail,
                            color: color(line), width: label.width, compact: true)
                            .position(x: label.centerX, y: y)
                            .accessibilityIdentifier("position-line." + line.id)
                            .accessibilityLabel(line.kind.isPendingLimit ? line.title + line.detail : line.title)
                            .accessibilityValue(DisplayNumber.text(line.price))
                    }
                }
                if let profitLoss,
                   let frame = Self.profitLabelFrame(profitLoss, projection: projection,
                       avoiding: Self.labelFrames(lines: lines, projection: projection)) {
                    ChartPriceLineLabel(title: "", price: profitLoss.text,
                        color: profitLoss.isLoss ? WebTheme.danger : WebTheme.success,
                        width: frame.width, compact: true, compactHeight: frame.height)
                        .position(x: frame.midX, y: frame.midY)
                        .accessibilityIdentifier("position-profit-loss")
                        .accessibilityLabel(profitLoss.isLoss ? "浮亏" : "浮盈")
                        .accessibilityValue(profitLoss.text)
                }
            }
        }.clipped().allowsHitTesting(false)
    }

    private func color(_ line: ChartPositionLine) -> Color {
        switch line.kind {
        case .entry:
            if let profit = line.profit, profit > 0 { WebTheme.success }
            else if let profit = line.profit, profit < 0 { WebTheme.danger }
            else { WebTheme.brand }
        case .stopLoss, .pendingStopLoss: WebTheme.danger
        case .takeProfit: WebTheme.success
        case .pendingEntry: Color(red: 49 / 255, green: 121 / 255, blue: 245 / 255)
        }
    }
}

struct ChartPriceLineLabelLayout {
    let width: Double
    let centerX: Double

    init(projection: ChartPriceProjection, texts: [String], draggable: Bool = false, fixedWidth: Double? = nil,
         trailing: Bool = false) {
        let plotWidth = max(1, projection.plotRight - projection.plotLeft)
        let longest = texts.map { ($0 as NSString).size(withAttributes: [.font: UIFont.systemFont(ofSize: 10, weight: .medium)]).width }.max() ?? 0
        width = min(fixedWidth ?? ceil(longest) + 14 + (draggable ? 16 : 0), max(1, plotWidth - 12))
        centerX = trailing ? projection.plotRight - 6 - width / 2 : projection.plotLeft + 6 + width / 2
    }
}

private struct ChartPriceLineLabel: View {
    @Environment(\.colorScheme) private var colorScheme
    let title: String
    let price: String
    let color: Color
    let width: Double
    var draggable = false
    var compact = false
    var compactHeight: Double = 20

    var body: some View {
        HStack(spacing: compact ? 3 : 5) {
            if draggable {
                Image(systemName: "line.3.horizontal").font(.system(size: 9, weight: .medium))
            }
            Text(title).fixedSize().layoutPriority(1)
            if !price.isEmpty { Text(price).monospacedDigit().truncationMode(.middle) }
        }.font(.system(size: compact ? 9 : 10, weight: .medium)).lineLimit(1)
            .minimumScaleFactor(compact ? 1 : 0.6)
            .foregroundStyle(color)
            .brightness(colorScheme == .light ? -0.35 : 0.15)
            .padding(.horizontal, compact ? 5 : 7)
            .frame(width: width, height: compact ? compactHeight : 24)
            .background {
                RoundedRectangle(cornerRadius: 4).fill(BinanceTheme.background)
                    .overlay {
                        RoundedRectangle(cornerRadius: 4)
                            .fill(color.opacity(colorScheme == .light ? 0.12 : 0.16))
                    }
            }
            .overlay {
                RoundedRectangle(cornerRadius: 4).strokeBorder(color, lineWidth: 0.75)
            }
            .accessibilityElement(children: .ignore).accessibilityLabel(title).accessibilityValue(price)
    }
}

struct ChartOrderDrawingOverlay: View {
    @Binding var drawing: ChartOrderDrawingState
    let projection: ChartPriceProjection
    let formatPrice: (Double) -> String
    var showsSummary = true
    var allowsOffscreenStopLoss = false

    private let coordinateSpaceName = "chart-order-drawing-overlay"

    var body: some View {
        GeometryReader { proxy in
            ZStack(alignment: .topLeading) {
                riskArea(canvasRight: proxy.size.width)

                if let entryPrice = drawing.entryPrice {
                    orderLine(
                        kind: .entry,
                        title: drawing.entryLineTitle,
                        price: entryPrice,
                        color: BinanceTheme.accentText,
                        canvasRight: proxy.size.width
                    )
                }

                orderLine(
                    kind: .stopLoss,
                    title: "止损价",
                    price: drawing.stopLossPrice,
                    color: BinanceTheme.negative,
                    canvasRight: proxy.size.width
                )

                if showsSummary { modeBadge }
            }
            .coordinateSpace(name: coordinateSpaceName)
            .mask(alignment: .topLeading) {
                Rectangle().frame(height: projection.plotBottom - projection.plotTop)
                    .offset(y: projection.plotTop)
            }
        }
        .clipped()
    }

    @ViewBuilder
    private func riskArea(canvasRight: Double) -> some View {
        if let entryY = projectedY(drawing.effectiveEntryPrice),
           let stopY = projectedY(drawing.stopLossPrice) {
            let top = min(entryY, stopY)
            let height = max(1, abs(stopY - entryY))
            Rectangle()
                .fill(BinanceTheme.negative.opacity(0.075))
                .frame(
                    width: max(projection.plotRight, canvasRight) - projection.plotLeft,
                    height: height
                )
                .position(
                    x: (projection.plotLeft + max(projection.plotRight, canvasRight)) / 2,
                    y: top + height / 2
                )
                .allowsHitTesting(false)
        }
    }

    private var modeBadge: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 7) {
                Text(drawing.inferredSide.title)
                    .font(.system(size: 10, weight: .bold))
                    .foregroundStyle(BinanceTheme.onColor)
                    .padding(.horizontal, 7)
                    .frame(height: 21)
                    .background(sideColor, in: Capsule())

                Text(drawing.modeSummary)
                    .font(.system(size: 10, weight: .medium))
                    .foregroundStyle(BinanceTheme.primaryText)
            }

            HStack(spacing: 7) {
                Text("仓位 \(positionText) U")
                Rectangle()
                    .fill(BinanceTheme.border)
                    .frame(width: 0.5, height: 10)
                Text(
                    "止损回撤 "
                        + DisplayNumber.text(drawing.stopDrawdownPercent)
                        + "%"
                )
            }
            .font(.system(size: 10, weight: .semibold))
            .foregroundStyle(BinanceTheme.secondaryText)
            .monospacedDigit()
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 6)
        .background(
            BinanceTheme.surface.opacity(0.96),
            in: RoundedRectangle(cornerRadius: 6, style: .continuous)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 6, style: .continuous)
                .stroke(BinanceTheme.border.opacity(0.9), lineWidth: 0.7)
        }
        .padding(.leading, projection.plotLeft + 6)
        .padding(.top, projection.plotTop + 5)
        .allowsHitTesting(false)
    }

    private var positionText: String {
        drawing.plannedPositionNotional.map { DisplayNumber.text($0, grouped: true) } ?? "--"
    }

    private func orderLine(
        kind: ChartOrderLineKind,
        title: String,
        price: Double,
        color: Color,
        canvasRight: Double
    ) -> some View {
        let plotWidth = max(projection.plotRight, canvasRight) - projection.plotLeft
        let label = ChartPriceLineLabelLayout(projection: projection, texts: [], draggable: drawing.isEditable, fixedWidth: 72)
        let y = projectedY(price) ?? projection.plotTop
        let labelY = allowsOffscreenStopLoss || !drawing.isEditable ? y
            : min(projection.plotBottom - 10, max(projection.plotTop + 10, y))
        return ZStack {
            Path { path in
                path.move(to: CGPoint(x: 0, y: 18))
                path.addLine(to: CGPoint(x: projection.plotRight - projection.plotLeft, y: 18))
            }
            .stroke(
                color.opacity(0.95),
                style: StrokeStyle(
                    lineWidth: 0.5,
                    dash: kind == .entry ? [5, 3] : [3, 3]
                )
            )

            ChartPriceLineLabel(title: title, price: "", color: color,
                width: label.width, draggable: drawing.isEditable, compact: true)
                .position(x: label.centerX - projection.plotLeft, y: 18 + labelY - y)
        }
        .frame(width: plotWidth, height: 36)
        .contentShape(Rectangle())
        .position(
            x: projection.plotLeft + plotWidth / 2,
            y: y
        )
        .highPriorityGesture(
            DragGesture(
                minimumDistance: 0,
                coordinateSpace: .named(coordinateSpaceName)
            )
            .onChanged { value in
                guard let price = projection.price(
                    atScreenY: Double(value.location.y),
                    clampsToPlot: !allowsOffscreenStopLoss || kind != .stopLoss
                ) else {
                    return
                }
                drawing.move(
                    kind,
                    to: price,
                    within: projection.priceRange,
                    allowsOffscreenStopLoss: allowsOffscreenStopLoss
                )
            }
        )
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier(kind == .entry ? "chart-order-line.entry" : "chart-order-line.stopLoss")
        .accessibilityLabel("\(title)价格线")
        .accessibilityValue(formatPrice(price))
        .accessibilityHint(drawing.isEditable ? "上下拖动调整价格" : "")
        .allowsHitTesting(drawing.isEditable)
    }

    private var sideColor: Color {
        drawing.inferredSide == .long
            ? BinanceTheme.positive
            : BinanceTheme.negative
    }

    private func projectedY(_ price: Double) -> Double? {
        guard let y = projection.screenY(for: price) else {
            return nil
        }
        // Submitted prices stay at their price coordinate and clip out of view;
        // they must not become draggable handles pinned to the plot edge.
        return allowsOffscreenStopLoss || !drawing.isEditable ? y : min(projection.plotBottom, max(projection.plotTop, y))
    }
}
