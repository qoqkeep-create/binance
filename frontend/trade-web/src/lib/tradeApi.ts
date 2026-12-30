import { accountApi, accountWrite, getAccessToken } from "./account.js";
import { apiPath, v1Path } from "./runtime.js";
import type { CapitalAccount, CapitalAction, CapitalNormalizeInput, CapitalPreview, CapitalWalletExecute, TransferHistoryPage } from "./capitalSweep.js";

export type TradeApiMode = "ordinary" | "equity";

let activeTradeMode: TradeApiMode = "ordinary";

export function setTradeApiMode(mode: TradeApiMode) {
  activeTradeMode = mode;
}

export function getTradeApiMode(): TradeApiMode {
  return activeTradeMode;
}

interface Envelope<T> { code: number; message?: string; data: T }

async function request<T>(url: string, init: RequestInit = {}, retry = true, mode?: TradeApiMode): Promise<T> {
  if (retry && init.method && init.method !== "GET") {
    return accountWrite(() => send<T>(url, init, retry, mode));
  }
  return send<T>(url, init, retry, mode);
}

async function send<T>(url: string, init: RequestInit, retry: boolean, mode?: TradeApiMode): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  // 按当前工作区或调用方显式作用域发送模式头（ordinary=数字货币，equity=美股子账户）。
  headers.set("X-Trading-Mode", mode ?? activeTradeMode);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url, { ...init, headers, credentials: "include", signal: init.signal ?? AbortSignal.timeout(15_000) });
  if (response.status === 401 && retry) {
    try { await accountApi.session(init.signal ?? undefined); return request<T>(url, init, false, mode); } catch { /* fall through */ }
  }
  let payload: unknown;
  try { payload = await response.json(); } catch { throw new Error(`服务 ${response.status}`); }
  if (!response.ok || !payload || typeof payload !== "object" || (payload as Envelope<unknown>).code !== 200) {
    const message = payload && typeof payload === "object" && typeof (payload as { message?: unknown }).message === "string" ? (payload as { message: string }).message : `服务 ${response.status}`;
    throw new Error(message);
  }
  return (payload as Envelope<T>).data;
}

export interface PositionStrategyLevel { profitRR: number; reducePosition: number; stopLossType: string; stopLossRR: number | null; stopLossAbsoluteRR: number | null }
export interface PositionRow {
  id: number; symbol: string; side: number | string; leverage: number; position_amount: number | string;
  margin: number | string; pnl: number | string; pnl_ratio: number | string; open_price: number | string;
  current_price: number | string; stop_loss_price?: number | string | null; stop_loss_pnl?: number | string | null;
  market_stop_price: number | string | null; manual_take_profit_price: number | string | null;
  maker_close_price?: string; maker_close_pending?: boolean;
  manual_take_profit_order_type?: string; manual_take_profit_pnl?: number | string | null;
  manual_take_profit_source?: string; break_even_set?: boolean;
  initial_stop_price?: number | string | null; size?: number | string | null; exchange_size?: number | string | null;
  estimated_total_fee: number | string; entry_realized_fee?: number | string | null;
  entry_fee_status?: string; entry_fee_asset?: string;
  position_origin: string; opened_at: string | number | null; created_at?: string | number | null; strategy_status?: number;
  strategy_cleanup_pending?: boolean; can_bind_strategy?: boolean; can_switch_strategy?: boolean;
  strategy_id?: string; strategy_name?: string; strategy_config?: PositionStrategyLevel[] | null;
}
export interface MarginInfo {
  margin_ratio_percent: number | string; liquidation_reached: boolean;
  wallet_balance: number | string; margin_balance: number | string; available_balance: number | string;
}
export interface HistoryRow {
  id: number; symbol: string; side: number | string; pnl: number | string; pnl_ratio: number | string;
  open_price: number | string; close_price: number | string; position_amount: number | string;
  fee: number | string; funding_fee: number | string; opened_at: string; closed_at: string; settlement_status?: string;
  position_origin?: string; realized_pnl?: number | string | null; settlement_note?: string;
}
export interface HistoryPage {
  items: HistoryRow[];
  exchange_refresh_required?: boolean;
  pagination: { page: number; page_size: number; total: number; has_next: boolean; has_previous: boolean };
}
export interface OrderRow {
  id: string; record_key: string; source_id: number; order_kind: "limit" | "maker" | string;
  client_request_id: string; symbol: string; side: number | string;
  limit_price: number | string | null; stop_loss_price: number | string | null; stop_loss_amount: number | string | null;
  size: number | string | null; position_amount: number | string | null; filled_size: number | string | null;
  filled_amount: number | string | null; average_price: number | string | null; filled_at: string | null;
  leverage: number; status: number | string; status_text: string; position_id: number | null;
  can_cancel: boolean; can_chase: boolean; created_at: string; updated_at: string;
}
export interface AccountInfo {
  balance: number | string; total_balance: number | string; spot_balance: number | string; funding_balance: number | string;
  today_pnl: number | string; stop_loss_amount: number | string;
}
export interface Profile { bound: boolean; display_name: string; position_mode: string; avatar_url: string | null; email?: string; username?: string }
export interface ApiInfo { alias: string; status: number; api_key_masked: string }

// 后端 side 为整数 0=多 1=空；交易所字符串 BUY/SELL、long/short 并存，统一判定。
export const isLongSide = (side: number | string) => ["0", "long", "buy"].includes(String(side).toLowerCase());

export interface CommandResult { code?: number; message?: string; data?: unknown }

export function createTradeApi(mode?: TradeApiMode) {
  const get = <T>(path: string, signal?: AbortSignal) => request<T>(v1Path(path), { signal }, true, mode);
  const post = <T>(path: string, body: unknown, headers?: Record<string, string>, signal?: AbortSignal) =>
    request<T>(v1Path(path), { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal }, true, mode);
  const del = <T>(path: string, body: unknown) =>
    request<T>(v1Path(path), { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, true, mode);

  return {
    positions: (signal?: AbortSignal) => get<PositionRow[]>("/position/list", signal),
    margin: (signal?: AbortSignal) => get<MarginInfo>("/position/margin?fresh=1", signal),
    history: (filter: string, page: number, signal?: AbortSignal, pageSize = 20, localSnapshot = false) =>
      get<HistoryPage>(`/position/history?filter=${filter}&page=${page}&page_size=${pageSize}${localSnapshot ? "&snapshot=local" : ""}`, signal),
    orders: (page: number, signal?: AbortSignal) =>
      get<{ items: OrderRow[]; pagination: { page: number; page_size: number; total: number; has_next: boolean; has_previous: boolean } }>(`/trade/order/list?page=${page}&page_size=20`, signal),
    dockOrders: (signal: AbortSignal) =>
      get<{ items: OrderRow[]; active_count: number }>("/trade/order/list?dock=1", signal),
    pendingLimits: (symbol: string, signal: AbortSignal) =>
      get<{ items: OrderRow[] }>(`/trade/order/list?pending_limit_symbol=${encodeURIComponent(symbol)}`, signal),
    activeSymbolOrders: (symbol: string, signal?: AbortSignal) =>
      get<{ items: OrderRow[] }>(`/trade/order/list?active_symbol=${encodeURIComponent(symbol)}`, signal),
    accountInfo: (fresh: boolean, signal?: AbortSignal) => get<AccountInfo>(`/account/info${fresh ? "?fresh=1" : ""}`, signal),
    profile: (signal?: AbortSignal) => get<Profile>("/account/profile", signal),
    apiInfo: (signal?: AbortSignal) => get<ApiInfo | null>("/api/info", signal),
    setStopLoss: (amount: number) => post<unknown>("/account/stop-loss", { amount: String(amount) }),
    getStopLoss: (signal?: AbortSignal) => get<{
      current_amount: string;
      initialized?: boolean;
      can_update?: boolean;
      status_message?: string | null;
      futures_balance?: string | null;
      balance?: string | null;
      total_balance?: string | null;
      minimum_amount: string;
      maximum_amount: string | null;
      equity_max_amount?: string | null;
      single_raise_max_amount?: string | null;
      cooldown_active?: boolean;
      cooldown_until?: string | null;
      cooldown_seconds?: number;
      pending_amount: string | null;
      pending_from_amount: string | null;
      pending_effective_at: string | null;
      countdown_seconds: number;
    }>("/account/stop-loss", signal),
    cancelStopLoss: () => post<unknown>("/account/stop-loss/cancel", {}),
    capitalAccount: (signal?: AbortSignal) => get<CapitalAccount>("/account/capital-collect-account", signal),
    saveCapitalAccount: (body: { capital_collect_address: string; capital_collect_network: string }) =>
      post<CapitalAccount>("/account/capital-collect-account", body),
    capitalWalletPrecheck: (action: CapitalAction, signal?: AbortSignal) =>
      post<CapitalPreview>("/trade/capital/wallet/precheck", { action }, undefined, signal),
    capitalWalletExecute: (body: CapitalWalletExecute) => post<CapitalPreview>("/trade/capital/wallet/execute", body),
    capitalPrecheck: (signal?: AbortSignal) =>
      post<CapitalPreview>("/trade/capital/precheck", { purpose: "manual_sweep" }, undefined, signal),
    capitalNormalize: (body: CapitalNormalizeInput) => post<CapitalPreview>("/trade/capital/normalize", body),
    transferHistory: (page: number, signal?: AbortSignal) =>
      get<TransferHistoryPage>(`/account/transfer-history?page=${page}&page_size=20`, signal),
    syncTransferHistory: () => post<TransferHistoryPage>("/account/transfer-history/sync", {}),
    strategyList: (signal?: AbortSignal) => get<Array<{ id: string; name: string; is_active: boolean; levels: unknown[] }>>("/strategy/list", signal),
    strategySave: (body: { strategy_id?: string; name: string; levels: unknown[] }) => post<unknown>("/strategy/save", body),
    strategyDelete: (strategyId: string) => post<unknown>("/strategy/delete", { strategy_id: strategyId }),
    strategySetActive: (strategyId: string) => post<unknown>("/strategy/set-active", { strategy_id: strategyId }),
    cancelTakeProfit: (positionId: number) => del<unknown>("/position/take-profit", { position_id: positionId }),
    apiBind: (body: { api_key: string; secret_key: string; alias: string }) => post<unknown>("/api/bind", body),
    apiUnbind: () => post<unknown>("/api/unbind", {}),
    async submitCommand(action: string, payload: Record<string, unknown>, idempotencyKey?: string) {
      const key = idempotencyKey ?? `web-${action}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const data = await request<{ id: string; status: string }>(apiPath("/commands"), {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify({ action, payload }),
      }, true, mode);
      return data.id;
    },
    pollCommand: (id: string, timeoutMs = 20_000) => accountWrite(async () => {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        const data = await request<{ status: string; result?: CommandResult }>(apiPath(`/commands/${id}`), {}, true, mode);
        if (data.status === "SUCCEEDED" || data.status === "FAILED") return data;
        await new Promise((resolve) => setTimeout(resolve, 700));
      }
      return { status: "UNKNOWN" as const };
    }),
  };
}

export type TradeApiClient = ReturnType<typeof createTradeApi>;
export const ordinaryTradeApi = createTradeApi("ordinary");
export const equityTradeApi = createTradeApi("equity");
export function tradeApiFor(mode: TradeApiMode): TradeApiClient {
  return mode === "equity" ? equityTradeApi : ordinaryTradeApi;
}

export const tradeApi = createTradeApi();
