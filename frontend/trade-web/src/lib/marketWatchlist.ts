export interface MarketWatchlistApi {
  load(signal: AbortSignal): Promise<{ symbols: readonly string[] }>;
  save(symbols: readonly string[], signal: AbortSignal): Promise<{ symbols: readonly string[] }>;
}

export interface MarketWatchlistState {
  ownerId: string | null;
  symbols: readonly string[];
  loading: boolean;
  saving: boolean;
  ready: boolean;
  error: string | null;
}

const validSymbol = (symbol: string) => /^[A-Z0-9]{1,30}USDT$/.test(symbol);
const messageFor = (error: unknown, fallback: string) => error instanceof Error && error.message ? error.message : fallback;

function responseSymbols(value: unknown): string[] {
  if (!Array.isArray(value) || value.some((symbol) => typeof symbol !== "string" || !validSymbol(symbol))) {
    throw new Error("自选数据返回异常，请重试。");
  }
  return [...new Set(value as string[])];
}

/** One active account and one request at a time; stale requests never publish. */
export class MarketWatchlistStore {
  private state: MarketWatchlistState = { ownerId: null, symbols: [], loading: false, saving: false, ready: false, error: null };
  private listeners = new Set<() => void>();
  private generation = 0;
  private controller: AbortController | null = null;
  private pendingSymbols: readonly string[] | null = null;

  constructor(private api: MarketWatchlistApi) {}

  getSnapshot = (): MarketWatchlistState => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };

  private publish(next: Partial<MarketWatchlistState>) {
    this.state = { ...this.state, ...next };
    this.listeners.forEach((listener) => listener());
  }

  private beginRequest() {
    this.generation += 1;
    this.controller?.abort();
    this.controller = new AbortController();
    return { generation: this.generation, controller: this.controller };
  }

  private isCurrent(ownerId: string, generation: number) {
    return this.state.ownerId === ownerId && this.generation === generation;
  }

  setOwner(ownerId: string | null) {
    if (ownerId === this.state.ownerId) return;
    this.beginRequest();
    this.pendingSymbols = null;
    this.publish({ ownerId, symbols: [], ready: false, loading: ownerId !== null, saving: false, error: null });
    if (ownerId) void this.reload(ownerId);
  }

  reload = async (expectedOwnerId: string | null = this.state.ownerId): Promise<void> => {
    if (!expectedOwnerId || expectedOwnerId !== this.state.ownerId || this.state.saving) return;
    const { generation, controller } = this.beginRequest();
    this.pendingSymbols = null;
    this.publish({ loading: true, ready: false, error: null });
    try {
      const result = await this.api.load(controller.signal);
      if (!this.isCurrent(expectedOwnerId, generation)) return;
      this.publish({ symbols: responseSymbols(result.symbols), loading: false, ready: true, error: null });
    } catch (error) {
      if (!this.isCurrent(expectedOwnerId, generation)) return;
      this.publish({ loading: false, ready: false, error: messageFor(error, "自选读取失败，请重试。") });
    }
  };

  private async save(symbols: readonly string[], expectedOwnerId: string | null): Promise<void> {
    if (!expectedOwnerId || expectedOwnerId !== this.state.ownerId || !this.state.ready || this.state.loading || this.state.saving) return;
    const { generation, controller } = this.beginRequest();
    this.pendingSymbols = [...symbols];
    this.publish({ saving: true, error: null });
    try {
      const result = await this.api.save(symbols, controller.signal);
      if (!this.isCurrent(expectedOwnerId, generation)) return;
      const saved = responseSymbols(result.symbols);
      this.pendingSymbols = null;
      this.publish({ symbols: saved, saving: false, error: null });
    } catch (error) {
      if (!this.isCurrent(expectedOwnerId, generation)) return;
      this.publish({ saving: false, error: messageFor(error, "自选保存失败，请重试。") });
    }
  }

  private change(symbol: string, add: boolean | null, expectedOwnerId: string | null): Promise<void> {
    if (!expectedOwnerId || expectedOwnerId !== this.state.ownerId || !this.state.ready || this.state.loading || this.state.saving || this.state.error !== null) return Promise.resolve();
    const normalized = symbol.trim().toUpperCase();
    if (!validSymbol(normalized)) { this.publish({ error: "自选交易对格式不正确。" }); return Promise.resolve(); }
    const exists = this.state.symbols.includes(normalized);
    const shouldAdd = add ?? !exists;
    if (shouldAdd === exists) return Promise.resolve();
    const next = shouldAdd ? [...this.state.symbols, normalized] : this.state.symbols.filter((item) => item !== normalized);
    return this.save(next, expectedOwnerId);
  }

  add = (symbol: string, ownerId: string | null = this.state.ownerId) => this.change(symbol, true, ownerId);
  remove = (symbol: string, ownerId: string | null = this.state.ownerId) => this.change(symbol, false, ownerId);
  toggle = (symbol: string, ownerId: string | null = this.state.ownerId) => this.change(symbol, null, ownerId);
  retry = (ownerId: string | null = this.state.ownerId): Promise<void> => {
    if (this.pendingSymbols !== null) return this.save(this.pendingSymbols, ownerId);
    return this.reload(ownerId);
  };
}
