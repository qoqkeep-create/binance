import Foundation

@MainActor
final class AppRuntime: ObservableObject {
    @Published private(set) var container: AppContainer
    @Published private(set) var isSwitching = false

    private let store: ServerSelectionStore
    private let probe: any ServerNetworkProbing
    private let makeContainer: @MainActor (URL) -> AppContainer

    var servers: [AppServer] { store.servers }
    var currentServer: AppServer {
        servers.first(where: { $0.url == container.baseURL })
            ?? servers.first
            ?? AppServer(name: "整合服务器", url: container.baseURL)
    }

    init(
        store: ServerSelectionStore? = nil,
        probe: any ServerNetworkProbing = ServerNetworkProbe(),
        makeContainer: (@MainActor (URL) -> AppContainer)? = nil
    ) {
        let store = store ?? ServerSelectionStore(
            defaults: .standard,
            configuredURL: AppEnvironment.apiBaseURL
        )
        self.store = store
        self.probe = probe
        let factory = makeContainer ?? { AppContainer(baseURL: $0) }
        self.makeContainer = factory
        container = factory(store.current.url)
        bindAccountChanges()
    }

    private func bindAccountChanges() {
        container.authStore.tradingStore = container.usdt
        container.authStore.onSessionChange = { [weak self, weak source = container] in
            guard let self, let source, self.container === source else { return }
            source.prepareForServerChange()
            self.container = self.makeContainer(source.baseURL)
            self.bindAccountChanges()
        }
    }

    func switchServer(to server: AppServer) async throws {
        guard servers.contains(server), server != currentServer, !isSwitching else { return }
        isSwitching = true
        defer { isSwitching = false }
        _ = try await probe.check(server, samples: 1)
        try Task.checkCancellation()
        container.prepareForServerChange()
        store.save(server)
        container = makeContainer(server.url)
        bindAccountChanges()
    }
}
