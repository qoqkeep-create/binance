import { AccountApiError, accountApi, ensureFreshToken, getAccessToken } from "./account.js";
import { websocketPath } from "./runtime.js";
import { get24hTickers, getEquityKlines, getEquityQuotes, getKlines, type StreamEvent } from "./binance.js";

export interface RealtimeSubscription {
  symbol: string;
  interval: string;
  tickerSymbols?: readonly string[] | (() => readonly string[]);
  handler: (event: StreamEvent) => void;
}

type WireEnvelope = { type?: string; channel?: string; sequence?: number; closedSequence?: number; data?: Record<string, unknown> };
type SocketKind = "ticker" | "kline";

const PING_INTERVAL_MS = 2000;
const ACTIVITY_TIMEOUT_MS = 10_000;
const REST_FALLBACK_DELAY_MS = 5000;
const REST_FALLBACK_INTERVAL_MS = 4000;

interface SocketState {
  socket?: WebSocket;
  reconnectTimer?: ReturnType<typeof setTimeout>;
  pingTimer?: ReturnType<typeof setInterval>;
  generation: number;
  backoff: number;
  opened: boolean;
  timedOut: boolean;
  forceRefreshAuth: boolean;
  lastActivityAt: number;
}

/**
 * One shared Web realtime client backed by two physical sockets. The ticker
 * burst cannot occupy the selected-symbol K-line socket, while subscribers
 * and authentication remain shared at the application level.
 */
export class MarketRealtime {
  constructor(private readonly scope: "market" | "equity" = "market") {}

  private subs = new Set<RealtimeSubscription>();
  private sockets: Record<SocketKind, SocketState> = {
    ticker: { generation: 0, backoff: 1000, opened: false, timedOut: false, forceRefreshAuth: false, lastActivityAt: 0 },
    kline: { generation: 0, backoff: 1000, opened: false, timedOut: false, forceRefreshAuth: false, lastActivityAt: 0 },
  };
  private restartTimer?: ReturnType<typeof setTimeout>;
  private restFallbackDelayTimer?: ReturnType<typeof setTimeout>;
  private restFallbackTimer?: ReturnType<typeof setInterval>;
  private restFallbackActive = false;
  private restPollInFlight = false;
  private envListenersAttached = false;
  private latencySamples: number[] = [];
  private requestId = 0;
  private klineSequences = new Map<string, number>();
  private closedKlineSequences = new Map<string, number>();

  private readonly handleOnline = () => {
    this.recoverConnections(true);
  };

  private readonly handleVisibility = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      this.recoverConnections(false);
    }
  };

  subscribe(sub: RealtimeSubscription): () => void {
    this.subs.add(sub);
    this.attachEnvListeners();
    this.scheduleSync();
    return () => {
      this.subs.delete(sub);
      this.scheduleSync();
    };
  }

  private attachEnvListeners() {
    if (this.envListenersAttached || typeof window === "undefined") return;
    this.envListenersAttached = true;
    window.addEventListener?.("online", this.handleOnline);
    if (typeof document !== "undefined") {
      document.addEventListener?.("visibilitychange", this.handleVisibility);
    }
  }

  private detachEnvListeners() {
    if (!this.envListenersAttached || typeof window === "undefined") return;
    this.envListenersAttached = false;
    window.removeEventListener?.("online", this.handleOnline);
    if (typeof document !== "undefined") {
      document.removeEventListener?.("visibilitychange", this.handleVisibility);
    }
  }

  private recoverConnections(resetAuth: boolean) {
    if (!this.subs.size) return;
    for (const kind of ["ticker", "kline"] as const) {
      const state = this.sockets[kind];
      const socket = state.socket;
      if (socket?.readyState === WebSocket.OPEN) {
        // Probe existing socket immediately after tab resume / network change
        // so half-open sockets after proxy switch trip the watchdog quickly.
        try {
          socket.send(JSON.stringify({ type: "ping", requestId: `ping-${++this.requestId}`, timestamp: Date.now() }));
        } catch {
          try { socket.close(); } catch { /* ignore */ }
        }
        continue;
      }
      state.backoff = 1000;
      if (resetAuth) state.forceRefreshAuth = false;
      if (state.reconnectTimer) {
        clearTimeout(state.reconnectTimer);
        state.reconnectTimer = undefined;
      }
      if (!socket || socket.readyState === WebSocket.CLOSED) {
        void this.connect(kind);
      }
    }
  }

  private scheduleSync() {
    if (this.restartTimer) clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => {
      this.restartTimer = undefined;
      if (!this.subs.size) {
        this.teardown("ticker");
        this.teardown("kline");
        this.stopRestFallback();
        this.detachEnvListeners();
        return;
      }
      this.syncSocket("ticker");
      this.syncSocket("kline");
    }, 120);
  }

  private syncSocket(kind: SocketKind) {
    const state = this.sockets[kind];
    const socket = state.socket;
    if (socket?.readyState === WebSocket.OPEN) {
      this.sendSubscribe(kind, socket);
      return;
    }
    if (!socket || socket.readyState === WebSocket.CLOSED) void this.connect(kind);
  }

  private sendSubscribe(kind: SocketKind, socket: WebSocket) {
    if (kind === "ticker") {
      socket.send(JSON.stringify({
        version: 1, type: "subscribe", requestId: `web-${++this.requestId}`,
        subscriptions: [{ channel: `${this.scope}.ticker.batch`, filters: { symbols: [], intervals: [] } }],
      }));
      return;
    }
    const klineSymbols = [...new Set([...this.subs]
      .map((sub) => sub.symbol)
      .filter((symbol) => symbol !== "*"))];
    if (this.scope === "equity" && !klineSymbols.length) return;
    socket.send(JSON.stringify({
      version: 1, type: "subscribe", requestId: `web-${++this.requestId}`,
      subscriptions: [{ channel: `${this.scope}.kline`, filters: { symbols: klineSymbols, intervals: ["1m"] } }],
    }));
  }

  private teardown(kind: SocketKind) {
    const state = this.sockets[kind];
    if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
    if (state.pingTimer) clearInterval(state.pingTimer);
    state.reconnectTimer = undefined;
    state.pingTimer = undefined;
    const socket = state.socket;
    state.socket = undefined;
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;
      try { socket.close(); } catch { /* already closed */ }
    }
  }

  private scheduleReconnect(kind: SocketKind, state: SocketState, generation: number) {
    if (generation !== state.generation || !this.subs.size) return;
    if (state.reconnectTimer) clearTimeout(state.reconnectTimer);
    const delay = state.backoff;
    state.backoff = Math.min(15_000, state.backoff * 2);
    state.reconnectTimer = setTimeout(() => {
      state.reconnectTimer = undefined;
      void this.connect(kind);
    }, delay);
  }

  private scheduleRestFallback() {
    if (this.restFallbackActive || this.restFallbackDelayTimer || !this.subs.size) return;
    this.restFallbackDelayTimer = setTimeout(() => {
      this.restFallbackDelayTimer = undefined;
      if (!this.subs.size || this.allSocketsOpen()) return;
      this.restFallbackActive = true;
      void this.pollRestFallback();
      this.restFallbackTimer = setInterval(() => {
        void this.pollRestFallback();
      }, REST_FALLBACK_INTERVAL_MS);
    }, REST_FALLBACK_DELAY_MS);
  }

  private stopRestFallback() {
    if (this.restFallbackDelayTimer) {
      clearTimeout(this.restFallbackDelayTimer);
      this.restFallbackDelayTimer = undefined;
    }
    if (this.restFallbackTimer) {
      clearInterval(this.restFallbackTimer);
      this.restFallbackTimer = undefined;
    }
    this.restFallbackActive = false;
  }

  private allSocketsOpen() {
    return this.sockets.ticker.socket?.readyState === WebSocket.OPEN
      && this.sockets.kline.socket?.readyState === WebSocket.OPEN;
  }

  private async pollRestFallback() {
    if (!this.subs.size || this.allSocketsOpen()) {
      this.stopRestFallback();
      return;
    }
    if (this.restPollInFlight) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    if (!getAccessToken()) return;
    this.restPollInFlight = true;
    const controller = new AbortController();
    try {
      const tickerDown = this.sockets.ticker.socket?.readyState !== WebSocket.OPEN;
      const klineDown = this.sockets.kline.socket?.readyState !== WebSocket.OPEN;
      const tasks: Promise<void>[] = [];
      if (tickerDown) {
        tasks.push((async () => {
          const rows = this.scope === "equity"
            ? await getEquityQuotes(controller.signal)
            : await get24hTickers(controller.signal);
          if (!rows.length || !this.subs.size) return;
          const now = Date.now();
          const resolvedSubs = [...this.subs].map((sub) => {
            const filter = typeof sub.tickerSymbols === "function" ? sub.tickerSymbols() : sub.tickerSymbols;
            return { sub, filterSet: filter?.length ? new Set(filter) : null };
          });
          for (const row of rows) {
            for (const { sub, filterSet } of resolvedSubs) {
              const wanted = filterSet ? filterSet.has(row.symbol) : sub.symbol === row.symbol || sub.symbol === "*";
              if (wanted) {
                sub.handler({
                  type: "ticker",
                  symbol: row.symbol,
                  price: row.lastPrice,
                  changePercent: row.priceChangePercent,
                  highPrice: row.highPrice,
                  lowPrice: row.lowPrice,
                  quoteVolume: row.quoteVolume,
                  eventTime: row.eventTime ?? now,
                  source: "rest",
                });
              }
            }
          }
        })().catch(() => undefined));
      }
      if (klineDown) {
        const klineSymbols = [...new Set([...this.subs]
          .map((sub) => sub.symbol)
          .filter((symbol) => symbol !== "*"))].slice(0, 4);
        for (const symbol of klineSymbols) {
          tasks.push((async () => {
            const candles = this.scope === "equity"
              ? await getEquityKlines(symbol, "1m", 2, controller.signal)
              : await getKlines(symbol, "1m", 2, controller.signal);
            const latest = candles[candles.length - 1];
            if (!latest || !this.subs.size) return;
            const now = Date.now();
            for (const sub of this.subs) {
              if (sub.symbol !== "*" && sub.symbol !== symbol) continue;
              sub.handler({ type: "kline", symbol, candle: latest, closed: false, eventTime: now, source: "rest" });
            }
          })().catch(() => undefined));
        }
      }
      await Promise.all(tasks);
    } finally {
      this.restPollInFlight = false;
    }
  }

  private async openAuthenticatedSocket(token: string): Promise<WebSocket> {
    const baseUrl = websocketPath();
    try {
      const { ticket } = await accountApi.wsTicket();
      if (ticket) {
        const sep = baseUrl.includes("?") ? "&" : "?";
        return new WebSocket(`${baseUrl}${sep}ticket=${encodeURIComponent(ticket)}`);
      }
    } catch (error) {
      if (error instanceof AccountApiError && error.status === 401) {
        throw error;
      }
      // Graceful fallback to bearer subprotocol if /ws-ticket is unavailable (e.g. rolling deploy)
    }
    return new WebSocket(baseUrl, [`bearer.${token}`]);
  }

  private async connect(kind: SocketKind) {
    const state = this.sockets[kind];
    this.teardown(kind);
    const generation = ++state.generation;
    state.opened = false;
    state.timedOut = false;
    if (!this.subs.size) return;
    const forceRefresh = state.forceRefreshAuth;
    state.forceRefreshAuth = false;
    let token: string | null = null;
    try {
      token = await ensureFreshToken(forceRefresh);
    } catch {
      this.broadcast({ type: "disconnected", reason: "auth", fallbackActive: this.restFallbackActive });
      this.scheduleRestFallback();
      this.scheduleReconnect(kind, state, generation);
      return;
    }
    if (generation !== state.generation || !this.subs.size) return;
    if (!token) {
      // Never open an unauthenticated WebSocket (guarantees backend 403).
      this.broadcast({ type: "disconnected", reason: "auth", fallbackActive: this.restFallbackActive });
      this.scheduleRestFallback();
      this.scheduleReconnect(kind, state, generation);
      return;
    }
    let socket: WebSocket;
    try {
      socket = await this.openAuthenticatedSocket(token);
    } catch (error) {
      const isAuthError = error instanceof AccountApiError && error.status === 401;
      if (isAuthError) state.forceRefreshAuth = true;
      this.broadcast({ type: "disconnected", reason: isAuthError ? "auth" : "network", fallbackActive: this.restFallbackActive });
      this.scheduleRestFallback();
      this.scheduleReconnect(kind, state, generation);
      return;
    }
    if (generation !== state.generation || !this.subs.size) {
      try { socket.close(); } catch { /* ignore */ }
      return;
    }
    state.socket = socket;
    socket.onopen = () => {
      if (generation !== state.generation) return;
      state.opened = true;
      state.timedOut = false;
      state.forceRefreshAuth = false;
      state.backoff = 1000;
      state.lastActivityAt = Date.now();
      if (this.allSocketsOpen()) this.stopRestFallback();
      if (kind === "kline") {
        this.klineSequences.clear();
        this.closedKlineSequences.clear();
      }
      this.sendSubscribe(kind, socket);
      if (state.pingTimer) clearInterval(state.pingTimer);
      state.pingTimer = window.setInterval(() => {
        if (socket.readyState !== WebSocket.OPEN) return;
        if (Date.now() - state.lastActivityAt > ACTIVITY_TIMEOUT_MS) {
          state.timedOut = true;
          try { socket.close(); } catch { /* ignore */ }
          return;
        }
        try {
          socket.send(JSON.stringify({ type: "ping", requestId: `ping-${++this.requestId}`, timestamp: Date.now() }));
        } catch {
          try { socket.close(); } catch { /* ignore */ }
        }
      }, PING_INTERVAL_MS);
    };
    socket.onmessage = (message) => {
      if (generation !== state.generation) return;
      state.lastActivityAt = Date.now();
      try {
        const envelope = JSON.parse(message.data as string) as WireEnvelope;
        const data = envelope.data ?? {};
        if (envelope.type === "pong") {
          if (kind === "ticker") this.receiveLatency(data);
          return;
        }
        if (envelope.type !== "event") return;
        if (kind === "ticker" && envelope.channel === `${this.scope}.ticker.batch`) {
          this.dispatchTickerBatch(data);
        } else if (kind === "kline" && envelope.channel === `${this.scope}.kline`) {
          this.dispatchKline(envelope, data);
        }
      } catch { /* ignore malformed frame */ }
    };
    socket.onclose = (event) => {
      if (generation !== state.generation) return;
      if (state.pingTimer) clearInterval(state.pingTimer);
      state.socket = undefined;
      state.pingTimer = undefined;
      if (kind === "kline") {
        this.klineSequences.clear();
        this.closedKlineSequences.clear();
      }
      if (kind === "ticker") this.latencySamples = [];
      const authRejected = !state.opened || event?.code === 4401;
      if (authRejected) state.forceRefreshAuth = true;
      const reason = authRejected ? "auth" : state.timedOut ? "timeout" : "network";
      this.broadcast({ type: "disconnected", reason, fallbackActive: this.restFallbackActive });
      this.scheduleRestFallback();
      this.scheduleReconnect(kind, state, generation);
    };
    socket.onerror = () => { /* onclose follows */ };
  }

  private receiveLatency(data: Record<string, unknown>) {
    const sent = Number(data.clientTimestamp);
    if (!Number.isFinite(sent) || sent <= 0) return;
    this.latencySamples.push(Date.now() - sent);
    if (this.latencySamples.length > 3) this.latencySamples.shift();
    const sorted = [...this.latencySamples].sort((a, b) => a - b);
    this.broadcast({ type: "latency", ms: sorted[Math.floor(sorted.length / 2)] });
  }

  private dispatchTickerBatch(data: Record<string, unknown>) {
    const eventTime = Number(data.eventTime);
    const items = Array.isArray(data.items) ? data.items : [];
    if (!items.length || !this.subs.size) return;
    const resolvedSubs = [...this.subs].map((sub) => {
      const filter = typeof sub.tickerSymbols === "function" ? sub.tickerSymbols() : sub.tickerSymbols;
      return { sub, filterSet: filter?.length ? new Set(filter) : null };
    });
    for (const raw of items) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const symbol = String(item.symbol ?? "");
      const price = Number(item.lastPrice);
      const change = Number(item.priceChangePercent24h);
      const itemTime = Number(item.eventTime ?? eventTime);
      for (const { sub, filterSet } of resolvedSubs) {
        const wanted = filterSet ? filterSet.has(symbol) : sub.symbol === symbol || sub.symbol === "*";
        if (wanted) sub.handler({ type: "ticker", symbol, price, changePercent: change, eventTime: itemTime,
          highPrice: item.highPrice == null ? undefined : Number(item.highPrice),
          lowPrice: item.lowPrice == null ? undefined : Number(item.lowPrice),
          quoteVolume: item.quoteVolume24h == null ? undefined : Number(item.quoteVolume24h),
          source: "ws" });
      }
    }
  }

  private dispatchKline(envelope: WireEnvelope, data: Record<string, unknown>) {
    const symbol = String(data.symbol ?? "");
    const interval = String(data.interval ?? "1m");
    const closed = data.closed === true;
    const sequence = Number(envelope.sequence);
    const sequenceKey = `${symbol}:${interval}`;
    const previous = this.klineSequences.get(sequenceKey);
    if (Number.isFinite(sequence) && sequence > 0) {
      if (previous !== undefined && sequence <= previous) return;
      this.klineSequences.set(sequenceKey, sequence);
    }
    const closedSequence = Number(envelope.closedSequence);
    const previousClosed = this.closedKlineSequences.get(sequenceKey);
    if (closed && Number.isFinite(closedSequence) && closedSequence > 0) {
      if (previousClosed !== undefined && closedSequence > previousClosed + 1) {
        this.broadcast({ type: "gap", symbol, interval, expected: previousClosed + 1, received: closedSequence });
      }
      if (previousClosed === undefined || closedSequence > previousClosed) {
        this.closedKlineSequences.set(sequenceKey, closedSequence);
      }
    }
    for (const sub of this.subs) {
      if (sub.symbol !== "*" && sub.symbol !== symbol) continue;
      sub.handler({
        type: "kline", symbol,
        candle: {
          time: Math.floor(Number(data.openTime) / 1000),
          open: Number(data.openPrice), high: Number(data.highPrice),
          low: Number(data.lowPrice), close: Number(data.closePrice), volume: Number(data.volume),
        },
        closed, eventTime: Number(data.eventTime),
        source: "ws",
      });
    }
  }

  private broadcast(event: StreamEvent) {
    for (const sub of this.subs) sub.handler(event);
  }
}

export const marketRealtime = new MarketRealtime();
