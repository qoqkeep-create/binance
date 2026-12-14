import Foundation

/// One refresh per server session. A logout or account change cannot be overwritten.
actor MobileSessionRefresher {
    let accountClient: any APIClient
    let store: any AuthSessionStoring
    private var pending: Task<String, Error>?
    init(accountClient: any APIClient, store: any AuthSessionStoring) {
        self.accountClient = accountClient
        self.store = store
    }
    func refresh() async throws -> String {
        if let pending { return try await pending.value }
        guard let original = try store.load() else { throw APIError.unauthorized(message: "请重新登录") }
        let task = Task<String, Error> {
            let next = try await APIAuthenticationService.renew(userID: original.user.id, using: accountClient)
            try store.replace(original, with: next)
            return next.accessToken
        }
        pending = task
        defer { pending = nil }
        return try await task.value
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
