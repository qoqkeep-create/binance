import { accountApi, accountWrite, getAccessToken } from "./account.js";
import type { ChartInterval } from "./analysisIndicators.js";
import { v1Path } from "./runtime.js";
import type { PositionStrategyLevel } from "./tradeApi.js";

interface Envelope<T> {
  code: number;
  message?: string;
  data: T;
}

async function send<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(v1Path(path), {
    ...init,
    headers,
    credentials: "include",
    signal: init.signal ?? AbortSignal.timeout(15_000),
  });
  if (response.status === 401 && retry) {
    try {
      await accountApi.session(init.signal ?? undefined);
      return send<T>(path, init, false);
    } catch {
      /* fall through */
    }
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Bitget CFD 服务响应异常 (${response.status})`);
  }
  if (!response.ok || !payload || typeof payload !== "object" || (payload as Envelope<unknown>).code !== 200) {
    const message =
      payload && typeof payload === "object" && typeof (payload as { message?: unknown }).message === "string"
        ? (payload as { message: string }).message
        : `Bitget CFD 请求失败 (${response.status})`;
    throw new Error(message);
  }
  return (payload as Envelope<T>).data;
}

const get = <T>(path: string, signal?: AbortSignal) => send<T>(path, { signal });
const post = <T>(path: string, body: unknown, signal?: AbortSignal) =>
  accountWrite(() =>
    send<T>(
      path,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      },
      true,
    ),
  );
const del = <T>(path: string) => accountWrite(() => send<T>(path, { method: "DELETE" }, true));

export type GoldInterval = ChartInterval;

export interface GoldTicker {
  symbol: string;
  accountMode: "ecn" | "zero_fee" | "pro" | string;
  bid: number | null;
  ask: number | null;
  mid: number | null;
  spread: number | null;
  highPrice: number | null;
  lowPrice: number | null;
  changePercent: number | null;
  quoteTime: number;
  serverTime: number;
  marketClosed: boolean;
}

export interface GoldCandle {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface GoldInstrument {
  symbol: string;
  contractSize: string;
  minQty: string;
  maxQty: string;
  qtyStep: string;
  tickSize: string;
  tickValue: string;
  pricePrecision: number;
  leverage: string;
  commissionType: string;
  commissionRate: string;
  tradeTime: string;
  currentTimezone: string;
  priceCurrency: string;
}

export interface GoldBinding {
  bound: boolean;
  symbol: string;
  accountMode: "ecn" | "zero_fee" | "pro" | string;
  alias: string;
  apiKeyMasked: string;
  stopLossAmount: string;
  stopLossInitialized?: boolean;
  activeStrategyId?: number | null;
  instrument: GoldInstrument;
  updatedAt?: string | null;
}

export interface GoldStopLossState {
  bound: boolean;
  current_amount: string;
  initialized: boolean;
  can_update: boolean;
  equity: string | null;
  minimum_amount: string;
  maximum_amount: string;
  equity_max_amount: string;
  single_raise_max_amount: string;
  cooldown_active: boolean;
  cooldown_until: string | null;
  cooldown_seconds: number;
}

export interface GoldStrategyRow {
  id: number;
  name: string;
  is_active: boolean;
  is_gold_active: boolean;
  levels: PositionStrategyLevel[];
}

export interface GoldFund {
  balance: string;
  equity: string;
  available: string;
  marginUsed: string;
  unrealizedPnl: string;
  marginLevel: string;
  marginCall: string;
  marginStopOut: string;
  credit: string;
  frozen: string;
  leverage: string;
  swap: string;
  status: string;
  currency: string;
}

export interface GoldPosition {
  positionId: string;
  orderId: string;
  symbol: string;
  side: "buy" | "sell" | string;
  qty: string;
  openPrice: string;
  currentPrice: string;
  unrealizedPnl: string;
  livePnlUsd: string;
  slPnlUsd: string | null;
  tpPnlUsd: string | null;
  stopLoss: string;
  takeProfit: string;
  margin: string;
  swap: string;
  openTime: string;
  strategyStatus: number;
  strategyId: number | null;
  strategyName: string;
  strategyConfig: PositionStrategyLevel[];
  initialStopPrice: string;
  initialQty: string;
  triggeredLevels: number[];
}

export interface GoldOrder {
  orderId: string;
  symbol: string;
  side: "buy" | "sell" | string;
  orderType: string;
  qty: string;
  price: string;
  stopLoss: string;
  takeProfit: string;
  createTime: string;
}

export interface GoldExposure {
  longLots: string;
  shortLots: string;
  netLots: string;
  totalPnl: string;
}

export interface GoldSummary {
  binding: GoldBinding;
  ticker: GoldTicker;
  fund: GoldFund | null;
  positions: GoldPosition[];
  orders: GoldOrder[];
  strategies: { activeStrategyId: number | null; items: GoldStrategyRow[] };
  exposure: GoldExposure;
}

export interface GoldHistoryOrder {
  orderId: string;
  symbol: string;
  side: string;
  orderType: string;
  qty: string;
  price: string;
  pnl: string;
  status: string;
  time: string;
}

export interface GoldActionLog {
  id: number;
  action: string;
  symbol: string;
  side: string;
  qty: string;
  ok: boolean;
  errorMessage: string;
  requestPayload: Record<string, unknown>;
  createdAt: string;
}

export const bitgetCfdApi = {
  ticker: (symbol?: string, signal?: AbortSignal) =>
    get<GoldTicker>(`/bitget-cfd/market/ticker${symbol ? `?symbol=${encodeURIComponent(symbol)}` : ""}`, signal),
  klines: (
    interval: string,
    side: "buy" | "sell" = "buy",
    limit = 500,
    symbol?: string,
    signal?: AbortSignal,
    before?: number,
  ) => {
    const qs = new URLSearchParams({ interval, side, limit: String(limit) });
    if (symbol) qs.set("symbol", symbol);
    if (before !== undefined) qs.set("before", String(before));
    return get<{
      symbol: string;
      interval: string;
      side: "buy" | "sell";
      items: GoldCandle[];
      hasMoreHistory?: boolean;
      totalCached?: number;
      oldestOpenTime?: number | null;
      newestOpenTime?: number | null;
    }>(`/bitget-cfd/market/klines?${qs.toString()}`, signal);
  },
  binding: (signal?: AbortSignal) => get<GoldBinding>("/bitget-cfd/binding", signal),
  bind: (body: { apiKey: string; secretKey: string; passphrase: string; alias?: string }) =>
    post<{ binding: GoldBinding; fund: GoldFund }>("/bitget-cfd/binding", body),
  refreshBinding: () => post<GoldBinding>("/bitget-cfd/binding/refresh", {}),
  unbind: () => del<{ unbound: boolean }>("/bitget-cfd/binding"),
  stopLossState: (signal?: AbortSignal) => get<GoldStopLossState>("/bitget-cfd/settings/stop-loss", signal),
  saveStopLoss: (amount: string | number) => post<GoldStopLossState>("/bitget-cfd/settings/stop-loss", { amount }),
  strategies: (signal?: AbortSignal) =>
    get<{ activeStrategyId: number | null; items: GoldStrategyRow[] }>("/bitget-cfd/strategies", signal),
  setActiveStrategy: (strategyId: number | null) =>
    post<{ activeStrategyId: number | null; items: GoldStrategyRow[] }>("/bitget-cfd/strategies/set-active", { strategyId }),
  cancelPositionStrategy: (positionId: string) =>
    post<{ positionId: string; cancelled: boolean }>("/bitget-cfd/position/strategy/cancel", { positionId }),
  rebindPositionStrategy: (positionId: string, strategyId: number) =>
    post<{ positionId: string; strategyId: number; strategyName: string }>("/bitget-cfd/position/strategy/rebind", {
      positionId,
      strategyId,
    }),
  summary: (fresh = false, symbol?: string, signal?: AbortSignal) => {
    const qs = new URLSearchParams();
    if (fresh) qs.set("fresh", "1");
    if (symbol) qs.set("symbol", symbol);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return get<GoldSummary>(`/bitget-cfd/account/summary${suffix}`, signal);
  },
  open: (body: {
    symbol?: string;
    side?: "buy" | "sell";
    orderType: "market" | "limit";
    sizingVariant?: "conservative" | "aggressive";
    price?: string;
    stopLoss?: string;
    takeProfit?: string;
    riskAmountUsd?: string;
    qty?: string;
    useStrategy?: boolean;
    strategyId?: number | null;
  }) => post<{ preview: Record<string, unknown>; exchange: unknown }>("/bitget-cfd/trade/open", body),
  modify: (body: { symbol?: string; positionId?: string; orderId?: string; stopLoss?: string; takeProfit?: string; price?: string; qty?: string }) =>
    post<{ orderId: string; price: string | null; stopLoss: string | null; takeProfit: string | null }>("/bitget-cfd/trade/modify", body),
  breakEven: (positionId: string, offsetUsd = "0") =>
    post<{ positionId: string; stopLoss: string }>("/bitget-cfd/trade/break-even", { positionId, offsetUsd }),
  closePosition: (positionId: string, qty?: string) =>
    post<{ positionId: string; qty: string }>("/bitget-cfd/trade/close", { positionId, ...(qty ? { qty } : {}) }),
  closeAll: (symbol?: string) => post<{ symbol: string }>("/bitget-cfd/trade/close-all", symbol ? { symbol } : {}),
  cancelOrder: (orderId: string) => post<{ orderId: string }>("/bitget-cfd/trade/cancel", { orderId }),
  cancelAll: (symbol?: string) => post<{ symbol: string }>("/bitget-cfd/trade/cancel-all", symbol ? { symbol } : {}),
  history: (limit = 30, symbol?: string, signal?: AbortSignal) => {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (symbol) qs.set("symbol", symbol);
    return get<{ orders: GoldHistoryOrder[]; logs: GoldActionLog[] }>(`/bitget-cfd/trade/history?${qs.toString()}`, signal);
  },
};
