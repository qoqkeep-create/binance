import Foundation
import Security

protocol AuthSessionStoring: AnyObject {
    func load() throws -> AuthSession?
    func save(_ session: AuthSession) throws
    func delete() throws
    func users() throws -> [AuthUser]
    func legacyUserID() throws -> String?
    func remove(userID: String) throws
    func replace(_ original: AuthSession, with refreshed: AuthSession) throws
    func retire()
}

extension AuthSessionStoring {
    func legacyUserID() throws -> String? { nil }
    func users() throws -> [AuthUser] { try load().map { [$0.user] } ?? [] }
    func remove(userID: String) throws { if try load()?.user.id == userID { try delete() } }
    func replace(_ original: AuthSession, with refreshed: AuthSession) throws {
        guard try load() == original, refreshed.user.id == original.user.id else { throw CancellationError() }
        try save(refreshed)
    }
    func retire() {}
}

enum AuthSessionStoreError: LocalizedError {
    case encoding
    case decoding
    case keychain(OSStatus)

    var errorDescription: String? {
        switch self {
        case .encoding:
            return "登录保存失败"
        case .decoding:
            return "请重新登录"
        case .keychain:
            return "安全存储不可用"
        }
    }
}

enum AuthSessionKeychainNamespace {
    static func service(
        bundleIdentifier: String,
        baseURL: URL
    ) -> String {
        let scheme = baseURL.scheme?.lowercased() ?? "unknown"
        let host = baseURL.host?.lowercased() ?? "unknown"
        let port = baseURL.port
            ?? defaultPort(for: scheme)

        return [
            bundleIdentifier,
            "auth-session",
            scheme,
            host,
            port.map(String.init) ?? "default",
        ].joined(separator: ".")
    }

    private static func defaultPort(for scheme: String) -> Int? {
        switch scheme {
        case "http":
            return 80
        case "https":
            return 443
        default:
            return nil
        }
    }
}

enum LegacyBinanceCredentialScrubber {
    static func deleteAll(bundleIdentifier: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String:
                "\(bundleIdentifier).binance-usdm-api",
        ]
        SecItemDelete(query as CFDictionary)
    }
}

final class KeychainAuthSessionStore: AuthSessionStoring {
    private let service: String
    private let account = "authenticated-session"

    init(service: String) {
        self.service = service
    }

    // One atomic Keychain item per origin. Inactive accounts only need identity
    // metadata. URLSession holds the separate, path-scoped refresh cookies.
    private struct Accounts: Codable {
        var active: AuthSession?
        var users: [AuthUser]
        var legacyUserID: String?
    }
    private let lock = NSLock()
    private var retired = false

    func retire() { lock.withLock { retired = true } }
    func legacyUserID() throws -> String? { try lock.withLock { try read().legacyUserID } }
    func load() throws -> AuthSession? { try lock.withLock { try read().active } }
    func users() throws -> [AuthUser] { try lock.withLock { try read().users } }

    func save(_ session: AuthSession) throws {
        try lock.withLock {
            var accounts: Accounts
            do { accounts = try read() }
            catch AuthSessionStoreError.decoding { accounts = Accounts(active: nil, users: []) }
            let switching = accounts.active.map { $0.user.id != session.user.id } ?? false
            accounts.active = session
            accounts.users.removeAll { $0.id == session.user.id }
            accounts.users.insert(session.user, at: 0)
            try write(accounts)
            // An outgoing HTTP or WebSocket client must never see the next token.
            if switching { retired = true }
        }
    }

    func replace(_ original: AuthSession, with refreshed: AuthSession) throws {
        try lock.withLock {
            var accounts = try read()
            guard accounts.active == original, refreshed.user.id == original.user.id else { throw CancellationError() }
            accounts.active = refreshed
            accounts.users = accounts.users.map { $0.id == original.user.id ? refreshed.user : $0 }
            try write(accounts)
        }
    }

    func remove(userID: String) throws {
        try lock.withLock {
            var accounts = try read()
            accounts.users.removeAll { $0.id == userID }
            if accounts.legacyUserID == userID { accounts.legacyUserID = nil }
            let leaving = accounts.active?.user.id == userID
            if leaving { accounts.active = nil }
            if accounts.users.isEmpty { try erase() } else { try write(accounts) }
            if leaving { retired = true }
        }
    }

    private func read() throws -> Accounts {
        guard !retired else { throw CancellationError() }
        var query = baseQuery
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne

        var result: CFTypeRef?
        let status = SecItemCopyMatching(
            query as CFDictionary,
            &result
        )

        if status == errSecItemNotFound {
            return Accounts(active: nil, users: [])
        }

        guard status == errSecSuccess else {
            throw AuthSessionStoreError.keychain(status)
        }

        guard let data = result as? Data else { throw AuthSessionStoreError.decoding }
        let decoder = JSONDecoder()
        if let accounts = try? decoder.decode(Accounts.self, from: data) { return accounts }
        // Previous releases stored AuthSession directly in this item.
        guard let legacy = try? decoder.decode(AuthSession.self, from: data) else {
            throw AuthSessionStoreError.decoding
        }
        return Accounts(active: legacy, users: [legacy.user], legacyUserID: legacy.user.id)
    }

    private func write(_ accounts: Accounts) throws {
        guard let data = try? JSONEncoder().encode(accounts) else {
            throw AuthSessionStoreError.encoding
        }

        let attributes = [
            kSecValueData as String: data,
            kSecAttrAccessible as String:
                kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
        ] as [String: Any]

        let updateStatus = SecItemUpdate(
            baseQuery as CFDictionary,
            attributes as CFDictionary
        )

        if updateStatus == errSecSuccess {
            return
        }

        guard updateStatus == errSecItemNotFound else {
            throw AuthSessionStoreError.keychain(updateStatus)
        }

        var insertion = baseQuery
        attributes.forEach { insertion[$0.key] = $0.value }

        let insertionStatus = SecItemAdd(
            insertion as CFDictionary,
            nil
        )

        guard insertionStatus == errSecSuccess else {
            throw AuthSessionStoreError.keychain(insertionStatus)
        }
    }

    func delete() throws {
        try lock.withLock {
            guard !retired else { throw CancellationError() }
            try erase()
        }
    }

    private func erase() throws {
        let status = SecItemDelete(baseQuery as CFDictionary)

        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw AuthSessionStoreError.keychain(status)
        }
    }

    private var baseQuery: [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
    }
}
