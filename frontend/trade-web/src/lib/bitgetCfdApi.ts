import { accountApi, accountWrite, getAccessToken } from "./account.js";
import { v1Path } from "./runtime.js";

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

export type GoldInterval = "1m" | "5m" | "15m" | "30m" | "1h" | "4h" | "1d";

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
  instrument: GoldInstrument;
  updatedAt?: string | null;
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
  exposure: GoldExposure;
}

export interface GoldOrderPreview {
  symbol: string;
  orderType: "market" | "limit";
  side: "buy" | "sell";
  sizingMode: "risk" | "manual";
  entryPrice: string;
  stopLoss: string | null;
  takeProfit: string | null;
  qty: string;
  ounces: string;
  contractSize: string;
  pointValueUsd: string;
  notionalUsd: string;
  estimatedMarginUsd: string | null;
  marginSufficient: boolean;
  estimatedCommissionUsd: string | null;
  stopDistanceUsd: string | null;
  actualRiskUsd: string | null;
  expectedProfitUsd: string | null;
  rrRatio: string | null;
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
    interval: GoldInterval,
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
      interval: GoldInterval;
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
  saveStopLoss: (amount: string | number) => post<GoldBinding>("/bitget-cfd/settings/stop-loss", { amount }),
  summary: (fresh = false, signal?: AbortSignal) =>
    get<GoldSummary>(`/bitget-cfd/account/summary${fresh ? "?fresh=1" : ""}`, signal),
  preview: (body: {
    side: "buy" | "sell";
    orderType: "market" | "limit";
    price?: string;
    stopLoss?: string;
    takeProfit?: string;
    riskAmountUsd?: string;
    qty?: string;
  }) => post<GoldOrderPreview>("/bitget-cfd/trade/preview", body),
  open: (body: {
    side: "buy" | "sell";
    orderType: "market" | "limit";
    price?: string;
    stopLoss?: string;
    takeProfit?: string;
    riskAmountUsd?: string;
    qty?: string;
  }) => post<{ preview: GoldOrderPreview; exchange: unknown }>("/bitget-cfd/trade/open", body),
  modify: (body: { positionId?: string; orderId?: string; stopLoss?: string; takeProfit?: string; price?: string; qty?: string }) =>
    post<{ orderId: string; price: string | null; stopLoss: string | null; takeProfit: string | null }>("/bitget-cfd/trade/modify", body),
  breakEven: (positionId: string, offsetUsd = "0") =>
    post<{ positionId: string; stopLoss: string }>("/bitget-cfd/trade/break-even", { positionId, offsetUsd }),
  closePosition: (positionId: string, qty?: string) =>
    post<{ positionId: string; qty: string }>("/bitget-cfd/trade/close", { positionId, ...(qty ? { qty } : {}) }),
  closeAll: () => post<{ symbol: string }>("/bitget-cfd/trade/close-all", {}),
  cancelOrder: (orderId: string) => post<{ orderId: string }>("/bitget-cfd/trade/cancel", { orderId }),
  cancelAll: () => post<{ symbol: string }>("/bitget-cfd/trade/cancel-all", {}),
  history: (limit = 30, signal?: AbortSignal) =>
    get<{ orders: GoldHistoryOrder[]; logs: GoldActionLog[] }>(`/bitget-cfd/trade/history?limit=${limit}`, signal),
};
