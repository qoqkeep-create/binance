import Foundation

protocol AuthenticationService {
    func storedSession() throws -> AuthSession?
    func refresh(_ session: AuthSession) async throws -> AuthSession
    func clearStoredSession() throws
    func login(account: String, password: String) async throws -> AuthSession
    func register(account: String, password: String) async throws -> AuthSession
    func logout() async throws
    func detachInstallation() async
    func savedUsers() throws -> [AuthUser]
    func activate(_ session: AuthSession) throws
    func resume(userID: String) async throws -> AuthSession
    func remove(userID: String) async throws
    func retire()
}

// Non-persistent preview and calibration services expose only the fixture user.
extension AuthenticationService {
    func savedUsers() throws -> [AuthUser] { try storedSession().map { [$0.user] } ?? [] }
    func activate(_ session: AuthSession) throws {}
    func resume(userID: String) async throws -> AuthSession { throw APIError.invalidResponse }
    func detachInstallation() async {}
    func remove(userID: String) async throws { if try storedSession()?.user.id == userID { try await logout() } }
    func retire() {}
}

struct APIAuthenticationService: AuthenticationService {
    let apiClient: any APIClient
    let sessionStore: any AuthSessionStoring
    // No active bearer, retry interceptor, or active-session 401 observer here.
    let accountClient: any APIClient

    func storedSession() throws -> AuthSession? { try sessionStore.load() }
    func savedUsers() throws -> [AuthUser] { try sessionStore.users() }
    func activate(_ session: AuthSession) throws { try sessionStore.save(session) }
    func retire() { sessionStore.retire() }

    func refresh(_ session: AuthSession) async throws -> AuthSession {
        let user = try await apiClient.send(APIRequest<AuthUser>(
            path: "/api/auth/me", showsErrorToast: false, timeoutInterval: 8
        ))
        guard user.id == session.user.id, let active = try storedSession(),
              active.user.id == user.id else { throw CancellationError() }
        let refreshed = AuthSession(accessToken: active.accessToken, user: user)
        if refreshed != active { try sessionStore.replace(active, with: refreshed) }
        return refreshed
    }

    func clearStoredSession() throws {
        if let id = try storedSession()?.user.id { try sessionStore.remove(userID: id) }
    }

    func login(account: String, password: String) async throws -> AuthSession {
        try await accountClient.send(.json(path: "/api/web/auth/login", method: .post,
            body: LoginRequestBody(account: account, password: password)))
    }

    func register(account: String, password: String) async throws -> AuthSession {
        try await accountClient.send(.json(path: "/api/web/auth/register", method: .post,
            body: RegisterRequestBody(account: account, password: password)))
    }

    static func renew(userID: String, using client: any APIClient, timeout: TimeInterval = 10) async throws -> AuthSession {
        guard Int64(userID).map({ $0 > 0 && String($0) == userID }) == true else { throw APIError.invalidResponse }
        // The backend checks the signed owner before migrating an old single-account cookie.
        let result: AuthSession = try await client.send(.json(
            path: "/api/web/auth/\(userID)/refresh", method: .post,
            body: ["migrate": true], showsErrorToast: false, timeoutInterval: timeout))
        guard result.user.id == userID, !result.accessToken.isEmpty else { throw APIError.invalidResponse }
        return result
    }

    func resume(userID: String) async throws -> AuthSession {
        guard try savedUsers().contains(where: { $0.id == userID }),
              try storedSession()?.user.id != userID else { throw APIError.invalidResponse }
        do { return try await Self.renew(userID: userID, using: accountClient) }
        catch APIError.unauthorized {
            try sessionStore.remove(userID: userID)
            throw APIError.unauthorized(message: "该账号登录已过期，请重新登录")
        }
    }

    func remove(userID: String) async throws {
        guard Int64(userID).map({ $0 > 0 && String($0) == userID }) == true,
              try savedUsers().contains(where: { $0.id == userID }) else { throw APIError.invalidResponse }
        let _: EmptyResponse = try await accountClient.send(.json(
            path: "/api/web/auth/\(userID)/logout", method: .post,
            body: [String: Bool](), showsErrorToast: false, timeoutInterval: 10))
        if try sessionStore.legacyUserID() == userID {
            // Only the pre-upgrade user owns the old unscoped cookie.
            let _: EmptyResponse = try await accountClient.send(APIRequest(
                path: "/api/auth/logout", method: .post, showsErrorToast: false, timeoutInterval: 8))
        }
        if try storedSession()?.user.id == userID { await detachInstallation() }
        try sessionStore.remove(userID: userID)
    }

    func logout() async throws {
        if let id = try storedSession()?.user.id { try await remove(userID: id) }
    }

    func detachInstallation() async {
        // End the outgoing user's native push and Live Activity registration.
        // A saved account may still own the legacy refresh cookie.
        var request = APIRequest<EmptyResponse>(path: "/api/auth/logout", method: .post,
            headers: ["X-Push-Installation-ID": PushInstallationIdentity.current()],
            showsErrorToast: false, timeoutInterval: 4, invalidatesSessionOnUnauthorized: false)
        request.handlesCookies = false
        _ = try? await apiClient.send(request)
    }
}
