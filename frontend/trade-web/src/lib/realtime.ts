import { ensureFreshToken } from "./account.js";
import { websocketPath } from "./runtime.js";
import type { StreamEvent } from "./binance.js";

export interface RealtimeSubscription {
  symbol: string;
  interval: string;
  tickerSymbols?: readonly string[] | (() => readonly string[]);
  handler: (event: StreamEvent) => void;
}

type WireEnvelope = { type?: string; channel?: string; sequence?: number; closedSequence?: number; data?: Record<string, unknown> };
type SocketKind = "ticker" | "kline";

interface SocketState {
  socket?: WebSocket;
  reconnectTimer?: ReturnType<typeof setTimeout>;
  pingTimer?: ReturnType<typeof setInterval>;
  generation: number;
  backoff: number;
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
    ticker: { generation: 0, backoff: 1000 },
    kline: { generation: 0, backoff: 1000 },
  };
  private restartTimer?: ReturnType<typeof setTimeout>;
  private latencySamples: number[] = [];
  private requestId = 0;
  private klineSequences = new Map<string, number>();
  private closedKlineSequences = new Map<string, number>();

  subscribe(sub: RealtimeSubscription): () => void {
    this.subs.add(sub);
    this.scheduleSync();
    return () => {
      this.subs.delete(sub);
      this.scheduleSync();
    };
  }

  private scheduleSync() {
    if (this.restartTimer) clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => {
      this.restartTimer = undefined;
      if (!this.subs.size) {
        this.teardown("ticker");
        this.teardown("kline");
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

  private async connect(kind: SocketKind) {
    const state = this.sockets[kind];
    this.teardown(kind);
    const generation = ++state.generation;
    if (!this.subs.size) return;
    let token: string | null = null;
    try {
      token = await ensureFreshToken();
    } catch {
      this.broadcast({ type: "disconnected" });
      this.scheduleReconnect(kind, state, generation);
      return;
    }
    if (generation !== state.generation || !this.subs.size) return;
    let socket: WebSocket;
    try {
      socket = token ? new WebSocket(websocketPath(), [`bearer.${token}`]) : new WebSocket(websocketPath());
    } catch {
      this.broadcast({ type: "disconnected" });
      this.scheduleReconnect(kind, state, generation);
      return;
    }
    state.socket = socket;
    socket.onopen = () => {
      if (generation !== state.generation) return;
      state.backoff = 1000;
      if (kind === "kline") {
        this.klineSequences.clear();
        this.closedKlineSequences.clear();
      }
      this.sendSubscribe(kind, socket);
      if (state.pingTimer) clearInterval(state.pingTimer);
      state.pingTimer = window.setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "ping", requestId: `ping-${++this.requestId}`, timestamp: Date.now() }));
        }
      }, 2000);
    };
    socket.onmessage = (message) => {
      if (generation !== state.generation) return;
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
    socket.onclose = () => {
      if (generation !== state.generation) return;
      if (state.pingTimer) clearInterval(state.pingTimer);
      state.socket = undefined;
      state.pingTimer = undefined;
      if (kind === "kline") {
        this.klineSequences.clear();
        this.closedKlineSequences.clear();
      }
      if (kind === "ticker") this.latencySamples = [];
      this.broadcast({ type: "disconnected" });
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
          quoteVolume: item.quoteVolume24h == null ? undefined : Number(item.quoteVolume24h) });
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
      });
    }
  }

  private broadcast(event: StreamEvent) {
    for (const sub of this.subs) sub.handler(event);
  }
}

export const marketRealtime = new MarketRealtime();
