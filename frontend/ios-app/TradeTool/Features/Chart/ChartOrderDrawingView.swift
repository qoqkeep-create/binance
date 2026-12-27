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

    static func activeStopPrice(in row: JSONValue) -> Decimal? {
        func valid(_ key: String) -> Decimal? {
            guard let value = row[key]?.decimal, !value.isNaN, value > 0 else { return nil }
            return value
        }
        return row["market_stop_set"]?.flag == true
            ? valid("market_stop_price") ?? valid("stop_loss_price")
            : valid("stop_loss_price")
    }

    static func projectedStopLossPnL(in row: JSONValue, currentPrice: Decimal? = nil) -> Decimal? {
        func valid(_ key: String) -> Decimal? {
            guard let value = row[key]?.decimal, !value.isNaN, value > 0 else { return nil }
            return value
        }
        if let stopPrice = activeStopPrice(in: row), let openPrice = valid("open_price") {
            let referencePrice = currentPrice.flatMap { !$0.isNaN && $0 > 0 ? $0 : nil }
                ?? valid("current_price")
                ?? openPrice
            let quantity = valid("exchange_size")
                ?? valid("size")
                ?? valid("position_amount").map { $0 / referencePrice }
            if let quantity, !quantity.isNaN, quantity > 0 {
                let delta = row.value("side") == "0" ? stopPrice - openPrice : openPrice - stopPrice
                let pnl = delta * quantity
                if !pnl.isNaN { return pnl }
            }
        }
        guard let fallback = row["stop_loss_amount"]?.decimal, !fallback.isNaN else { return nil }
        return -abs(fallback)
    }

    static func lines(in rows: [JSONValue], symbol: String, currentPrice: Decimal? = nil) -> [Self] {
        let matching = positions(in: rows, symbol: symbol)
        return matching.enumerated().flatMap { index, row -> [Self] in
            let prefix = row.value("id", fallback: String(index)) + "." + row.value("side")
            let side = matching.count > 1 ? (row.value("side") == "0" ? "多 · " : "空 · ") : ""
            let profit = currentPrice.flatMap {
                PositionLiveValuation(row: row, quote: PositionMarketQuote(price: $0, eventTime: 0))?.profit
            }
            let stopLossPnL = projectedStopLossPnL(in: row, currentPrice: currentPrice)
            func valid(_ key: String) -> Decimal? {
                guard let value = row[key]?.decimal, !value.isNaN, value > 0 else { return nil }
                return value
            }
            func detail(_ kind: Kind) -> String {
                if kind == .entry { return "" }
                if kind == .stopLoss {
                    return stopLossPnL.map {
                        DisplayNumber.amount($0, maximumFractionDigits: 1, signed: true) + " U"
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
                if let price {
                    let lineProfit: Decimal? = switch kind {
                    case .entry: profit
                    case .stopLoss: stopLossPnL
                    default: nil
                    }
                    result.append(Self(id: prefix + "." + kind.rawValue,
                        kind: kind, price: price, title: kind == .entry ? title : side + title, detail: detail(kind),
                        profit: lineProfit))
                }
            }
            append(.entry, valid("open_price"), "开仓")
            append(.stopLoss, activeStopPrice(in: row), "止损")
            if row["manual_take_profit_set"]?.flag == true {
                append(.takeProfit, valid("manual_take_profit_price"), "止盈")
            } else if row.value("strategy_status") == "1",
                      let levels = row["strategy_config"]?.rows, !levels.isEmpty,
                      let entry = valid("open_price"),
                      let initialStop = valid("initial_stop_price") ?? valid("stop_loss_price") {
                let baseR = abs(entry - initialStop)
                let originalSize = valid("size") ?? valid("exchange_size")
                let currentSize = valid("exchange_size") ?? originalSize
                if baseR > 0, let originalSize, originalSize > 0 {
                    let isLong = row.value("side") == "0"
                    let executedPercent: Decimal = {
                        guard let currentSize else { return 0 }
                        let raw = (Decimal(1) - currentSize / originalSize) * Decimal(100)
                        return min(Decimal(100), max(Decimal.zero, raw))
                    }()
                    var cumulativePercent = Decimal.zero
                    for (levelIndex, level) in levels.enumerated() {
                        guard let reducePercent = PositionEntryFeePresentation.finiteDecimal(level["reducePosition"]),
                              reducePercent > 0,
                              let profitRR = PositionEntryFeePresentation.finiteDecimal(level["profitRR"]),
                              profitRR > 0 else { continue }
                        cumulativePercent += reducePercent
                        if executedPercent >= cumulativePercent - Decimal(1) { continue }
                        let trigger = isLong ? entry + profitRR * baseR : entry - profitRR * baseR
                        guard !trigger.isNaN, trigger > 0 else { continue }
                        let quantity = originalSize * reducePercent / Decimal(100)
                        let projectedPnL = (isLong ? trigger - entry : entry - trigger) * quantity
                        let detailText = !projectedPnL.isNaN
                            ? DisplayNumber.amount(projectedPnL, maximumFractionDigits: 1, signed: true) + " U"
                            : "-"
                        let baseTitle: String = reducePercent >= Decimal(100)
                            ? "止盈"
                            : "减仓" + DisplayNumber.amount(reducePercent, maximumFractionDigits: 2) + "%"
                        result.append(Self(
                            id: "\(prefix).strategyTP.\(levelIndex)",
                            kind: .takeProfit,
                            price: trigger,
                            title: side + baseTitle,
                            detail: detailText,
                            profit: projectedPnL.isNaN ? nil : projectedPnL
                        ))
                    }
                }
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
        case .stopLoss:
            if let profit, profit > 0 { .rgb(0x0ECB81) }
            else { .rgb(0xF6465D) }
        case .pendingStopLoss: .rgb(0xF6465D)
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

    private struct ResolvedLine {
        let line: ChartPositionLine
        let lineY: Double
        let frame: CGRect
    }

    private static let cardHeight = 20.0
    private static let horizontalGap = 4.0
    private static let verticalGap = 2.0

    private static func priority(for kind: ChartPositionLine.Kind) -> Int {
        switch kind {
        case .entry: 0
        case .stopLoss: 1
        case .takeProfit: 2
        case .pendingEntry: 3
        case .pendingStopLoss: 4
        }
    }

    private static func conflicts(_ candidate: CGRect, with placed: [CGRect]) -> [CGRect] {
        placed.filter { existing in
            candidate.maxX + horizontalGap > existing.minX
                && candidate.minX < existing.maxX + horizontalGap
                && candidate.maxY + verticalGap > existing.minY
                && candidate.minY < existing.maxY + verticalGap
        }
    }

    private static func placeLeftCard(
        preferredY: Double,
        width: Double,
        height: Double,
        projection: ChartPriceProjection,
        placed: [CGRect]
    ) -> CGRect {
        let leftBound = projection.plotLeft + 6
        let rightBound = projection.plotRight - 6
        let clampedWidth = min(width, max(1, rightBound - leftBound))
        let minCenterY = projection.plotTop + height / 2
        let maxCenterY = max(minCenterY, projection.plotBottom - height / 2)
        let anchorY = min(maxCenterY, max(minCenterY, preferredY))

        func horizontalFit(at centerY: Double) -> CGRect? {
            var x = leftBound
            for _ in 0...placed.count {
                let candidate = CGRect(x: x, y: centerY - height / 2, width: clampedWidth, height: height)
                let hits = conflicts(candidate, with: placed)
                if hits.isEmpty {
                    return candidate.maxX <= rightBound + 0.001 ? candidate : nil
                }
                guard let nextX = hits.map({ Double($0.maxX) + horizontalGap }).max() else { break }
                if nextX <= x || nextX + clampedWidth > rightBound + 0.001 { return nil }
                x = nextX
            }
            return nil
        }

        // Rule 1: keep card on its true price line by staggering horizontally first.
        if let onLine = horizontalFit(at: anchorY) {
            return onLine
        }

        // Rule 2: when horizontal space on mobile is exhausted, nudge vertically nearest to the price line.
        let step = height + verticalGap
        let maxSteps = max(1, Int(ceil((maxCenterY - minCenterY) / step)) + 1)
        var candidateYs: [Double] = []
        for offset in 1...maxSteps {
            let down = anchorY + Double(offset) * step
            if down <= maxCenterY + 0.001 { candidateYs.append(min(maxCenterY, down)) }
            let up = anchorY - Double(offset) * step
            if up >= minCenterY - 0.001 { candidateYs.append(max(minCenterY, up)) }
        }
        for candidateY in candidateYs {
            if let fit = horizontalFit(at: candidateY) {
                return fit
            }
        }

        // Extreme saturation fallback: stay strictly inside plot bounds at anchorY.
        let fallbackX = max(leftBound, min(rightBound - clampedWidth, leftBound))
        return CGRect(x: fallbackX, y: anchorY - height / 2, width: clampedWidth, height: height)
    }

    private static func placeTrailingCard(
        preferredY: Double,
        width: Double,
        height: Double,
        projection: ChartPriceProjection,
        placed: [CGRect]
    ) -> CGRect {
        let rightBound = projection.plotRight - 6
        let leftBound = projection.plotLeft + 6
        let clampedWidth = min(width, max(1, rightBound - leftBound))
        let x = max(leftBound, rightBound - clampedWidth)
        let minCenterY = projection.plotTop + height / 2
        let maxCenterY = max(minCenterY, projection.plotBottom - height / 2)
        let anchorY = min(maxCenterY, max(minCenterY, preferredY))

        let initial = CGRect(x: x, y: anchorY - height / 2, width: clampedWidth, height: height)
        if conflicts(initial, with: placed).isEmpty { return initial }

        let step = height + verticalGap
        let maxSteps = max(1, Int(ceil((maxCenterY - minCenterY) / step)) + 1)
        for offset in 1...maxSteps {
            for sign in [1.0, -1.0] {
                let y = anchorY + sign * Double(offset) * step
                if y < minCenterY - 0.001 || y > maxCenterY + 0.001 { continue }
                let clampedY = min(maxCenterY, max(minCenterY, y))
                let candidate = CGRect(x: x, y: clampedY - height / 2, width: clampedWidth, height: height)
                if conflicts(candidate, with: placed).isEmpty { return candidate }
            }
        }
        return initial
    }

    private static func resolvedLines(lines: [ChartPositionLine], projection: ChartPriceProjection) -> [ResolvedLine] {
        struct VisibleEntry {
            let index: Int
            let line: ChartPositionLine
            let y: Double
            let layout: ChartPriceLineLabelLayout
        }
        let visible: [VisibleEntry] = lines.enumerated().compactMap { index, line in
            guard let y = projection.screenY(for: NSDecimalNumber(decimal: line.price).doubleValue),
                  y >= projection.plotTop, y <= projection.plotBottom else { return nil }
            return VisibleEntry(index: index, line: line, y: y, layout: labelLayout(for: line, projection: projection))
        }
        let ordered = visible.sorted { lhs, rhs in
            let lp = priority(for: lhs.line.kind), rp = priority(for: rhs.line.kind)
            return lp != rp ? lp < rp : lhs.index < rhs.index
        }
        var placedFrames: [CGRect] = []
        var frameByIndex: [Int: CGRect] = [:]
        for entry in ordered {
            let frame: CGRect
            if entry.line.kind.isPendingLimit {
                frame = placeTrailingCard(preferredY: entry.y, width: entry.layout.width, height: cardHeight,
                                          projection: projection, placed: placedFrames)
            } else {
                frame = placeLeftCard(preferredY: entry.y, width: entry.layout.width, height: cardHeight,
                                      projection: projection, placed: placedFrames)
            }
            placedFrames.append(frame)
            frameByIndex[entry.index] = frame
        }
        return visible.compactMap { entry in
            frameByIndex[entry.index].map { ResolvedLine(line: entry.line, lineY: entry.y, frame: $0) }
        }
    }

    static func labelFrames(lines: [ChartPositionLine], projection: ChartPriceProjection,
                            profitLoss: ChartPositionProfitLoss? = nil) -> [CGRect] {
        var frames = resolvedLines(lines: lines, projection: projection).map(\.frame)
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
        let minCenterY = projection.plotTop + height / 2
        let maxCenterY = max(minCenterY, projection.plotBottom - height / 2)
        let centerY = min(maxCenterY, max(minCenterY, projectedY))
        let inset = min(6, (projection.plotRight - projection.plotLeft) / 4)
        let left = projection.plotLeft + inset, right = projection.plotRight - inset
        let width = min(80, max(1, right - left))
        let minReadableWidth = min(56, width)

        func horizontalSlot(at y: Double) -> CGRect? {
            var x = left
            for _ in 0...frames.count {
                let candidate = CGRect(x: x, y: y - height / 2, width: min(width, right - x), height: height)
                if candidate.width < minReadableWidth - 0.001 { return nil }
                let hits = conflicts(candidate, with: frames)
                if hits.isEmpty { return candidate }
                guard let nextX = hits.map({ Double($0.maxX) + horizontalGap }).max() else { break }
                if nextX <= x || right - nextX < minReadableWidth - 0.001 { return nil }
                x = nextX
            }
            return nil
        }

        if let sameLine = horizontalSlot(at: centerY) {
            return sameLine
        }

        let step = height + verticalGap
        let maxSteps = max(1, Int(ceil((maxCenterY - minCenterY) / step)) + 1)
        for offset in 1...maxSteps {
            for sign in [1.0, -1.0] {
                let y = centerY + sign * Double(offset) * step
                if y < minCenterY - 0.001 || y > maxCenterY + 0.001 { continue }
                if let fit = horizontalSlot(at: min(maxCenterY, max(minCenterY, y))) {
                    return fit
                }
            }
        }

        let occupied = frames.filter { $0.maxY > centerY - height / 2 - 2 && $0.minY < centerY + height / 2 + 2 }
        let nextX = occupied.map { Double($0.maxX) }.max().map { $0 + 4 } ?? left
        let x = min(max(left, nextX), right - min(40, width))
        return CGRect(x: x, y: centerY - height / 2, width: min(width, right - x), height: height)
    }

    private static func labelLayout(for line: ChartPositionLine, projection: ChartPriceProjection) -> ChartPriceLineLabelLayout {
        if line.kind.isPendingLimit {
            return ChartPriceLineLabelLayout(projection: projection, texts: [line.title + line.detail], trailing: true)
        }
        if line.kind == .entry {
            return ChartPriceLineLabelLayout(projection: projection, texts: [], fixedWidth: 40)
        }
        let text = line.detail.isEmpty ? line.title : line.title + " " + line.detail
        let measured = ceil((text as NSString).size(withAttributes: [.font: UIFont.systemFont(ofSize: 9, weight: .medium)]).width) + 14
        return ChartPriceLineLabelLayout(projection: projection, texts: [], fixedWidth: max(80, measured))
    }

    var body: some View {
        let resolved = Self.resolvedLines(lines: lines, projection: projection)
        let placedFrames = resolved.map(\.frame)
        return GeometryReader { _ in
            ZStack(alignment: .topLeading) {
                ForEach(resolved, id: \.line.id) { item in
                    let line = item.line
                    Path { path in
                        path.move(to: CGPoint(x: projection.plotLeft, y: item.lineY))
                        path.addLine(to: CGPoint(x: projection.plotRight, y: item.lineY))
                    }.stroke(color(line), style: StrokeStyle(lineWidth: line.kind.isPendingLimit ? 1 : 0.5,
                        lineCap: line.kind.isPendingLimit ? .round : .butt,
                        dash: line.kind.isPendingLimit ? [0.5, 3] : [4, 4]))
                    ChartPriceLineLabel(title: line.title, price: line.detail,
                        color: color(line), width: item.frame.width, compact: true, compactHeight: item.frame.height)
                        .position(x: item.frame.midX, y: item.frame.midY)
                        .accessibilityIdentifier("position-line." + line.id)
                        .accessibilityLabel(line.kind.isPendingLimit ? line.title + line.detail : line.title)
                        .accessibilityValue(DisplayNumber.text(line.price))
                }
                if let profitLoss,
                   let frame = Self.profitLabelFrame(profitLoss, projection: projection, avoiding: placedFrames) {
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
        case .stopLoss:
            if let profit = line.profit, profit > 0 { WebTheme.success }
            else { WebTheme.danger }
        case .pendingStopLoss: WebTheme.danger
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
