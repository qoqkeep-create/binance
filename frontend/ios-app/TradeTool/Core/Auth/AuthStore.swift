import Foundation

@MainActor
final class AuthStore: ObservableObject {
    enum State {
        case restoring
        case signedOut
        case signedIn(AuthSession)
    }

    @Published private(set) var state: State = .restoring
    @Published private(set) var isSubmitting = false

    @Published private(set) var accounts: [AuthUser] = []
    @Published private(set) var loginRevision = 0
    var onSessionChange: (() -> Void)?
    weak var tradingStore: USDTStore?
    private var retired = false
    private let service: any AuthenticationService
    private let toastCenter: AppToastCenter
    private let notificationCenter: NotificationCenter
    private var unauthorizedObserver: NSObjectProtocol?
    private var restoreTask: Task<Void, Never>?

    init(
        service: any AuthenticationService,
        toastCenter: AppToastCenter,
        notificationCenter: NotificationCenter = .default
    ) {
        self.service = service
        self.toastCenter = toastCenter
        self.notificationCenter = notificationCenter

        unauthorizedObserver = notificationCenter.addObserver(
            forName: .apiSessionUnauthorized,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor [weak self] in
                self?.expireSession()
            }
        }
    }

    deinit {
        if let unauthorizedObserver {
            notificationCenter.removeObserver(
                unauthorizedObserver
            )
        }
        restoreTask?.cancel()
    }

    var session: AuthSession? {
        guard case let .signedIn(session) = state else {
            return nil
        }
        return session
    }

    func restore() async {
        restoreTask?.cancel()
        do {
            accounts = try service.savedUsers()
            guard let session = try service.storedSession() else {
                state = .signedOut
                return
            }

            // Do not make the first screen depend on the network. A valid
            // Keychain session is enough to enter the app; validation can
            // finish in the background and later requests will still expire
            // an actually invalid session through the normal 401 path.
            state = .signedIn(session)
            let service = self.service
            restoreTask = Task { @MainActor [weak self] in
                guard let self else { return }
                guard let refreshed = try? await service.refresh(session),
                      !Task.isCancelled else { return }
                // A logout or a new login supersedes this cold-launch refresh.
                guard self.session?.accessToken == session.accessToken else { return }
                guard refreshed.user.id == session.user.id else { return }
                self.state = .signedIn(refreshed)
                self.reloadAccounts()
            }
        } catch {
            state = .signedOut
            toastCenter.error(
                error.localizedDescription,
                title: "登录信息不可用"
            )
        }
    }

    func login(account: String, password: String) async {
        let normalizedAccount = account.trimmingCharacters(
            in: .whitespacesAndNewlines
        )

        guard !normalizedAccount.isEmpty else {
            toastCenter.warning("请输入邮箱或账号")
            return
        }

        guard password.count >= 6 else {
            toastCenter.warning("密码至少6位")
            return
        }

        await authenticate(message: "登录成功") {
            try await service.login(account: normalizedAccount, password: password)
        }
    }

    func register(
        account: String,
        password: String,
        confirmPassword: String
    ) async {
        let normalizedAccount = account.trimmingCharacters(
            in: .whitespacesAndNewlines
        )

        guard !normalizedAccount.isEmpty else {
            toastCenter.warning("请输入账号")
            return
        }

        guard password.count >= 8 else {
            toastCenter.warning("密码至少8位")
            return
        }

        guard password == confirmPassword else {
            toastCenter.warning("两次密码不一致")
            return
        }

        await authenticate(message: "注册成功") {
            try await service.register(account: normalizedAccount, password: password)
        }
    }

    func switchAccount(_ id: String) async {
        guard id != session?.user.id, accounts.contains(where: { $0.id == id }) else { return }
        await authenticate(message: "已切换账号") {
            let next = try await service.resume(userID: id)
            guard next.user.id == id else { throw APIError.invalidResponse }
            return next
        }
    }

    private func beginChange() -> Bool {
        guard !retired, !isSubmitting else { return false }
        if let tradingStore, !tradingStore.beginAccountChange() {
            toastCenter.warning("账户操作尚未完成，请稍后再切换")
            return false
        }
        isSubmitting = true
        return true
    }

    private func endChange() {
        if !retired {
            tradingStore?.endAccountChange()
            reloadAccounts()
        }
        isSubmitting = false
    }

    private func reloadAccounts() {
        if let users = try? service.savedUsers() { accounts = users }
    }

    private func authenticate(message: String, action: () async throws -> AuthSession) async {
        guard beginChange() else { return }
        defer { endChange() }
        let previous = session?.user.id
        do {
            let next = try await action()
            try Task.checkCancellation()
            guard !retired, previous == session?.user.id else { return }
            if let previous, previous != next.user.id {
                await service.detachInstallation()
                try Task.checkCancellation()
                guard !retired, previous == session?.user.id else { return }
            }
            try service.activate(next)
            restoreTask?.cancel()
            if let previous, previous != next.user.id, let onSessionChange {
                onSessionChange()
                return
            }
            state = .signedIn(next)
            loginRevision += 1
            toastCenter.success(message)
        } catch {
            if !retired && !Task.isCancelled { toastCenter.error(error.localizedDescription) }
        }
    }

    func removeAccount(_ id: String) async {
        guard accounts.contains(where: { $0.id == id }), beginChange() else { return }
        defer { endChange() }
        do {
            try await service.remove(userID: id)
            guard !retired else { return }
            if session?.user.id == id {
                finishSession()
            } else {
                toastCenter.success("已删除登录状态")
            }
        } catch {
            if !retired { toastCenter.error(error.localizedDescription) }
        }
    }

    func logout() {
        guard let id = session?.user.id else { return }
        Task { await removeAccount(id) }
    }

    func retire() {
        retired = true
        restoreTask?.cancel()
        service.retire()
    }

    private func expireSession() {
        guard !retired, session != nil else { return }
        try? service.clearStoredSession()
        finishSession()
    }

    private func finishSession() {
        restoreTask?.cancel()
        restoreTask = nil
        notificationCenter.post(name: .apiReadContextChanged, object: nil)
        state = .signedOut
        onSessionChange?()
    }
}
