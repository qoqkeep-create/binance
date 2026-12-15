import Foundation

/// The unverified expiry is only a scheduling hint. The API verifies every credential.
enum AccessTokenExpiry {
    private struct Claims: Decodable { let exp: TimeInterval }

    static func needsRefresh(_ token: String, now: Date = Date()) -> Bool {
        let parts = token.split(separator: ".", omittingEmptySubsequences: false)
        guard parts.count == 3, parts.allSatisfy({ !$0.isEmpty }) else { return false }
        var payload = parts[1].replacingOccurrences(of: "-", with: "+")
            .replacingOccurrences(of: "_", with: "/")
        payload += String(repeating: "=", count: (4 - payload.count % 4) % 4)
        guard let data = Data(base64Encoded: payload),
              let claims = try? JSONDecoder().decode(Claims.self, from: data) else { return false }
        return claims.exp <= now.timeIntervalSince1970 + 60
    }
}

extension URLRequest {
    var bearerToken: String? {
        guard let value = value(forHTTPHeaderField: "Authorization"),
              value.hasPrefix("Bearer ") else { return nil }
        return String(value.dropFirst(7))
    }
}

/// Reads and the socket share a single rotation of the same account cookie.
actor MobileSessionRefresher {
    private let accountClient: URLSessionAPIClient
    private let store: any AuthSessionStoring
    private var pending: (id: UUID, session: AuthSession, task: Task<String, Error>)?
    private var lastRotation: (from: String, to: String)?

    init(accountClient: URLSessionAPIClient, store: any AuthSessionStoring) {
        self.accountClient = accountClient
        self.store = store
    }

    func refresh(replacing token: String?) async throws -> String {
        try Task.checkCancellation()
        guard let original = try store.load() else { throw APIError.unauthorized(message: "请重新登录") }
        if let token, token != original.accessToken {
            // A delayed 401 may arrive after another request already rotated the cookie.
            guard lastRotation?.from == token, lastRotation?.to == original.accessToken else {
                throw CancellationError()
            }
            return original.accessToken
        }
        if let pending, pending.session == original { return try await pending.task.value }
        let id = UUID()
        let task = Task { try await self.rotate(original) }
        pending = (id, original, task)
        defer { if pending?.id == id { pending = nil } }
        return try await task.value
    }

    private func rotate(_ original: AuthSession) async throws -> String {
        for attempt in 0...1 {
            guard try store.load() == original else { throw CancellationError() }
            // Reuse the scoped cookie store, never the suspended connection pool.
            let session = URLSession(configuration: accountClient.session.configuration)
            defer { session.finishTasksAndInvalidate() }
            let client = URLSessionAPIClient(baseURL: accountClient.baseURL, session: session,
                notificationCenter: accountClient.notificationCenter)
            do {
                let next = try await APIAuthenticationService.renew(userID: original.user.id,
                    using: client, timeout: attempt == 0 ? 5 : 8)
                try store.replace(original, with: next)
                lastRotation = (original.accessToken, next.accessToken)
                return next.accessToken
            } catch {
                guard try store.load() == original else { throw CancellationError() }
                switch APIError.map(error) {
                case .timeout, .connectionFailed:
                    if attempt == 0 { continue }
                default: break
                }
                throw error
            }
        }
        throw APIError.timeout
    }
}

#if DEBUG && targetEnvironment(macCatalyst)
/// Local UI checks without an Apple signing identity. Never persists a login.
final class EphemeralDevelopmentSessionStore: AuthSessionStoring {
    private var session: AuthSession?
    func load() throws -> AuthSession? { session }
    func save(_ session: AuthSession) throws { self.session = session }
    func delete() throws { session = nil }
}
#endif
