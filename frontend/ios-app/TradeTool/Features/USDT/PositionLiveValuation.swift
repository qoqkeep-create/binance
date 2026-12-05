import Foundation
import Combine

struct PositionMarketQuote: Equatable {
  let price: Decimal
  let eventTime: Int64

}

/// USD-M quantities are base-asset units, including multiplier symbols such as 1000SHIB.
struct PositionLiveValuation: Equatable {
  let price: Decimal
  let profit: Decimal

  init?(row: JSONValue, quote: PositionMarketQuote?, snapshotPrice: Decimal? = nil) {
    let marketPrice = quote?.price ?? snapshotPrice
    guard let marketPrice, !marketPrice.isNaN, marketPrice > 0,
      ["0", "1"].contains(row.value("side")),
      let entry = row["open_price"]?.decimal, !entry.isNaN, entry > 0,
      let quantity = (row["exchange_size"] ?? row["size"])?.decimal,
      !quantity.isNaN, quantity > 0 else { return nil }
    price = marketPrice
    profit = (row.value("side") == "0" ? price - entry : entry - price) * quantity
  }
}

@MainActor
final class PositionLiveQuotes: ObservableObject {
  @Published private(set) var quotes: [String: PositionMarketQuote] = [:]
  private struct Subscription {
    let owner: String
    let symbols: Set<String>
  }
  private var subscriptions: [UUID: Subscription] = [:]
  private var owners: [String: UUID] = [:]
  private var scope: String?

  /// Each visible consumer owns its lifetime; leaving the positions page must not stop PiP quotes.
  func begin(scope: String, symbols: [String], owner: String = "positions") -> UUID {
    if self.scope != scope { reset(); self.scope = scope }
    if let previous = owners[owner] { subscriptions.removeValue(forKey: previous) }
    let session = UUID()
    owners[owner] = session
    subscriptions[session] = Subscription(owner: owner, symbols: Set(symbols.map { $0.uppercased() }))
    return session
  }

  @discardableResult
  func end(_ session: UUID) -> Bool {
    guard let subscription = subscriptions.removeValue(forKey: session),
      owners[subscription.owner] == session else { return false }
    owners.removeValue(forKey: subscription.owner)
    // A paused consumer keeps the last quote for a seamless return to its page.
    return true
  }

  func reset() {
    subscriptions = [:]
    owners = [:]
    scope = nil
    clear()
  }

  func seed(_ initialQuotes: [String: PositionMarketQuote], session: UUID, now: Date = .now) {
    guard let subscription = subscriptions[session] else { return }
    var updated = quotes
    for (rawSymbol, quote) in initialQuotes {
      let symbol = rawSymbol.uppercased()
      guard subscription.symbols.contains(symbol), canAccept(quote, for: symbol, now: now) else { continue }
      updated[symbol] = quote
    }
    if updated != quotes { quotes = updated }
  }

  private func clear() {
    if !quotes.isEmpty { quotes = [:] }
  }

  func receive(_ message: RealtimeServerMessage, session: UUID, now: Date = .now) {
    guard let subscription = subscriptions[session] else { return }
    guard message.type == "event", message.channel == "market.ticker",
      let data = message.data,
      let symbol = data["symbol"]?.text.uppercased(), subscription.symbols.contains(symbol),
      let price = data["lastPrice"]?.decimal,
      let time = data["eventTime"].flatMap({ Int64($0.text) }) else { return }
    let quote = PositionMarketQuote(price: price, eventTime: time)
    guard canAccept(quote, for: symbol, now: now) else { return }
    quotes[symbol] = quote
  }

  private func canAccept(_ quote: PositionMarketQuote, for symbol: String, now: Date) -> Bool {
    let age = now.timeIntervalSince1970 - Double(quote.eventTime) / 1_000
    return !quote.price.isNaN && quote.price > 0 && quote.eventTime > 0 && age >= -5 && age <= 30
      && (quotes[symbol].map { $0.eventTime < quote.eventTime } ?? true)
  }
}
