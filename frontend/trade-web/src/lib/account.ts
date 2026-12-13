import type { ReviewResult } from "./tradeReview";
import { apiPath } from "./runtime.js";

export interface AccountUser {
  id: string;
  email: string | null;
  username: string;
  displayName: string;
  role: "user";
}

export interface AccountSession {
  user: AccountUser | null;
  csrfToken: string | null;
}

export type AccountSettings = Record<string, unknown>;
export interface SettingsResponse {
  settings: AccountSettings;
  version: number;
  updatedAt: string | number | null;
}

export const preferenceKeys = ["theme", "activeNav", "marketGroup", "selectedSymbol", "marketQuery", "showInsightPanel", "skipCloseConfirmation", "assistantTopInterval", "chart", "chartNote", "signalConfigs", "signalSymbolGroups", "signalWatchlist"] as const;

export class AccountApiError extends Error {
  readonly status: number;
  readonly data: Record<string, unknown>;

  constructor(status: number, data: Record<string, unknown>) {
    super(typeof data.message === "string" ? data.message : status === 429 ? "操作较频繁，请稍后再试。" : "账户服务暂时不可用，请重试。");
    this.name = "AccountApiError";
    this.status = status;
    this.data = data;
  }
}

export function sanitizeSettings(value: unknown): AccountSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(preferenceKeys.filter((key) => Object.prototype.hasOwnProperty.call(value, key))
    .map((key) => [key, (value as AccountSettings)[key]]));
}

export function isPreferenceObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Chart fields are independent preferences, so another device's field survives. */
export function mergePreferenceSettings(base: AccountSettings, patch: AccountSettings): AccountSettings {
  const merged = { ...base, ...patch };
  if (isPreferenceObject(base.chart) && isPreferenceObject(patch.chart)) merged.chart = { ...base.chart, ...patch.chart };
  if (isPreferenceObject(patch.signalConfigs)) {
    const configs = isPreferenceObject(base.signalConfigs) ? { ...base.signalConfigs } : {};
    for (const [type, fields] of Object.entries(patch.signalConfigs)) {
      configs[type] = isPreferenceObject(configs[type]) && isPreferenceObject(fields) ? { ...configs[type], ...fields } : fields;
    }
    merged.signalConfigs = configs;
  }
  return merged;
}

export function preferencePatch(key: string, previous: unknown, next: unknown): AccountSettings {
  if (key === "signalConfigs" && isPreferenceObject(next)) {
    const prior = isPreferenceObject(previous) ? previous : {};
    const changed: AccountSettings = {};
    for (const [type, fields] of Object.entries(next)) {
      if (!isPreferenceObject(fields)) continue;
      const previousFields = isPreferenceObject(prior[type]) ? prior[type] : {};
      const patch = Object.fromEntries(Object.entries(fields).filter(([field, value]) => value !== undefined && JSON.stringify(value) !== JSON.stringify(previousFields[field])));
      if (Object.keys(patch).length) changed[type] = patch;
    }
    return Object.keys(changed).length ? { signalConfigs: changed } : {};
  }
  if (key !== "chart" || !isPreferenceObject(next)) return { [key]: next };
  const prior = isPreferenceObject(previous) ? previous : {};
  const changed = Object.fromEntries(Object.entries(next).filter(([field, value]) => value !== undefined && JSON.stringify(value) !== JSON.stringify(prior[field])));
  return Object.keys(changed).length ? { chart: changed } : {};
}

/** Only clear values still equal to the request; newer local edits remain dirty. */
export function acknowledgePreferencePatch(pending: AccountSettings, sent: AccountSettings): AccountSettings {
  const remaining = { ...pending };
  for (const [key, value] of Object.entries(sent)) {
    if (key === "signalConfigs" && isPreferenceObject(value) && isPreferenceObject(remaining.signalConfigs)) {
      const configs = { ...remaining.signalConfigs };
      for (const [type, fields] of Object.entries(value)) {
        if (!isPreferenceObject(fields) || !isPreferenceObject(configs[type])) continue;
        const pendingFields = { ...configs[type] };
        for (const [field, setting] of Object.entries(fields)) if (JSON.stringify(pendingFields[field]) === JSON.stringify(setting)) delete pendingFields[field];
        if (Object.keys(pendingFields).length) configs[type] = pendingFields;
        else delete configs[type];
      }
      if (Object.keys(configs).length) remaining.signalConfigs = configs;
      else delete remaining.signalConfigs;
    } else if (key === "chart" && isPreferenceObject(value) && isPreferenceObject(remaining.chart)) {
      const chart = { ...remaining.chart };
      for (const [field, setting] of Object.entries(value)) if (JSON.stringify(chart[field]) === JSON.stringify(setting)) delete chart[field];
      if (Object.keys(chart).length) remaining.chart = chart;
      else delete remaining.chart;
    } else if (JSON.stringify(remaining[key]) === JSON.stringify(value)) delete remaining[key];
  }
  return remaining;
}

const ACCESS_TOKEN_KEY = "trade-web.access-token";
let accessToken: string | null = null;
try { accessToken = window.localStorage.getItem(ACCESS_TOKEN_KEY); } catch { /* storage can be unavailable in private contexts */ }

function setAccessToken(token: string | null) {
  accessToken = token;
  try {
    if (token) window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
    else window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch { /* an in-memory session remains usable when storage is blocked */ }
  scheduleProactiveRefresh();
}

export function getAccessToken() { return accessToken; }

let proactiveTimer: ReturnType<typeof setTimeout> | undefined;
function tokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch { return null; }
}
// 主动在到期前 90s 续期，避免 WS/REST 持过期 token 被拒（连接中断根因之一）。
function scheduleProactiveRefresh() {
  if (proactiveTimer) clearTimeout(proactiveTimer);
  const exp = accessToken ? tokenExpiry(accessToken) : null;
  if (exp === null) return;
  const delay = exp - Date.now() - 90_000;
  if (delay <= 0) { void refreshToken().catch(() => undefined); return; }
  proactiveTimer = setTimeout(() => { void refreshToken().catch(() => undefined); }, delay);
}
export async function ensureFreshToken(): Promise<string | null> {
  if (!accessToken) {
    try { await refreshToken(); } catch { /* remain signed-out */ }
    return accessToken;
  }
  const exp = tokenExpiry(accessToken);
  if (exp !== null && exp - Date.now() < 90_000) {
    try { await refreshToken(); } catch { /* keep current token */ }
  }
  return accessToken;
}

type RequestOptions = { settingsOwner?: string; timeoutMs?: number; method?: string; body?: unknown; csrfToken?: string | null; signal?: AbortSignal; retryAuth?: boolean };

function apiUrl(path: string) {
  return apiPath(path);
}

function envelope<T>(value: unknown, status: number): T {
  if (!value || typeof value !== "object") throw new AccountApiError(status, { message: "服务返回异常，请稍后重试。" });
  const response = value as { code?: unknown; message?: unknown; data?: unknown };
  if (response.code !== 200) {
    throw new AccountApiError(status, {
      message: typeof response.message === "string" ? response.message : "账户服务暂时不可用，请重试。",
      code: response.code,
      data: response.data,
    });
  }
  return response.data as T;
}

function normalizeUser(value: unknown): AccountUser {
  if (!value || typeof value !== "object") throw new AccountApiError(502, { message: "账户返回异常，请重新登录。" });
  const item = value as Record<string, unknown>;
  const email = typeof item.email === "string" ? item.email : null;
  const displayName = typeof item.displayName === "string" && item.displayName ? item.displayName : email?.split("@")[0] ?? "账户";
  const username = typeof item.username === "string" && item.username ? item.username : email?.split("@")[0] ?? String(item.id ?? "user");
  if (typeof item.id !== "string" || !item.id) throw new AccountApiError(502, { message: "账户返回异常，请重新登录。" });
  return { id: item.id, email, username, displayName, role: "user" };
}

function sessionPayload(value: unknown, status: number): AccountSession {
  if (!value || typeof value !== "object") throw new AccountApiError(status, { message: "账户返回异常，请重新登录。" });
  const data = value as { accessToken?: unknown; user?: unknown };
  const token = typeof data?.accessToken === "string" && data.accessToken ? data.accessToken : null;
  if (token) setAccessToken(token);
  if (!data?.user) return { user: null, csrfToken: token };
  return { user: normalizeUser(data.user), csrfToken: token ?? accessToken };
}

// 单飞刷新：并发 401/主动定时器共用一次请求，避免多路刷新互相把对方刚轮换出的 Cookie 打成黑名单。
let refreshInFlight: Promise<string> | null = null;
async function attemptRefresh(): Promise<string> {
  const response = await fetch(apiUrl("/auth/refresh"), {
    method: "POST", credentials: "include", cache: "no-store",
    headers: { Accept: "application/json", "Content-Type": "application/json", "X-Trading-Mode": "ordinary" }, body: "{}",
  });
  let data: unknown;
  try { data = await response.json(); } catch { throw new AccountApiError(response.status, {}); }
  const payload = envelope<{ accessToken?: unknown }>(data, response.status);
  if (typeof payload?.accessToken !== "string" || !payload.accessToken) throw new AccountApiError(401, { message: "登录状态已过期，请重新登录。" });
  setAccessToken(payload.accessToken);
  return payload.accessToken;
}

function refreshToken(signal?: AbortSignal): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = attemptRefresh()
      .catch(async (error: unknown) => {
        if (!(error instanceof AccountApiError) || error.status !== 401) throw error;
        // 其他窗口可能刚好轮换共享刷新 Cookie，稍候重试一次即可拿到新令牌。
        await new Promise((resolve) => window.setTimeout(resolve, 800));
        return attemptRefresh();
      })
      .finally(() => { refreshInFlight = null; });
  }
  const flight = refreshInFlight;
  if (!signal) return flight;
  if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  return new Promise<string>((resolve, reject) => {
    const abort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", abort, { once: true });
    flight.then(
      (token) => { signal.removeEventListener("abort", abort); resolve(token); },
      (error: unknown) => { signal.removeEventListener("abort", abort); reject(error); },
    );
  });
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener("abort", abort, { once: true });
  if (options.signal?.aborted) controller.abort();
  const timeout = window.setTimeout(abort, options.timeoutMs ?? 12000);
  try {
    const form = options.body instanceof FormData ? options.body : null;
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Trading-Mode": "ordinary",
      ...(options.settingsOwner ? { "X-Web-Settings-Owner": options.settingsOwner } : {}),
      ...(form || options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(options.csrfToken || accessToken ? { Authorization: `Bearer ${options.csrfToken || accessToken}` } : {}),
    };
    const response = await fetch(apiUrl(path), {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
      headers,
      ...(options.body === undefined ? {} : { body: form ?? JSON.stringify(options.body) }),
    });
    if (response.status === 204) return undefined as T;
    let data: unknown;
    try { data = await response.json(); } catch { throw new AccountApiError(response.status, { message: "账户服务返回异常，请稍后重试。" }); }
    if (response.status === 401 && options.retryAuth !== false && !path.includes("/auth/refresh") && !path.includes("/auth/login") && !path.includes("/auth/register") && !path.includes("/auth/logout")) {
      try {
        const token = await refreshToken(options.signal);
        return request<T>(path, { ...options, csrfToken: token, retryAuth: false });
      } catch (error) {
        // 仅在刷新确认过期时退出登录；请求被取消等错误不应清掉本地令牌。
        if (error instanceof AccountApiError && error.status === 401) setAccessToken(null);
        throw error;
      }
    }
    if (!response.ok) {
      if (data && typeof data === "object" && "message" in data) throw new AccountApiError(response.status, data as Record<string, unknown>);
      throw new AccountApiError(response.status, { message: "账户服务暂时不可用，请重试。" });
    }
    return envelope<T>(data, response.status);
  } finally {
    window.clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abort);
  }
}

function parseSettings(value: SettingsResponse): SettingsResponse {
  if (!value || !Number.isSafeInteger(value.version) || value.version < 0 || !value.settings || typeof value.settings !== "object" || Array.isArray(value.settings)) {
    throw new AccountApiError(502, { message: "云端设置返回异常，请重试同步。" });
  }
  return { settings: sanitizeSettings(value.settings), version: value.version, updatedAt: value.updatedAt ?? null };
}

export const accountApi = {
  reviewTrades: (image: Blob, signal: AbortSignal) => {
    const body = new FormData();
    body.append("image", image, image.type === "image/png" ? "review.png" : "review.jpg");
    return request<ReviewResult>("/web/trade-review", { method: "POST", body, signal, timeoutMs: 75_000 });
  },
  session: async (signal?: AbortSignal): Promise<AccountSession> => {
    if (!accessToken) return { user: null, csrfToken: null };
    try {
      const data = await request<{ user?: unknown }>("/auth/me", { signal });
      return { user: normalizeUser(data?.user ?? data), csrfToken: accessToken };
    } catch (error) {
      if (error instanceof AccountApiError && error.status === 401) setAccessToken(null);
      throw error;
    }
  },
  login: async (identifier: string, password: string, _csrfToken?: string | null, signal?: AbortSignal) => sessionPayload(await request("/auth/login", { method: "POST", body: { account: identifier, password, agreed: true }, signal, retryAuth: false }), 200),
  register: async (body: { email: string; password: string; displayName?: string }, _csrfToken?: string | null, signal?: AbortSignal) => sessionPayload(await request("/auth/register", { method: "POST", body: { account: body.email, password: body.password, confirm_password: body.password, agreed: true }, signal, retryAuth: false }), 201),
  logout: async (_csrfToken: string | null, signal?: AbortSignal) => { try { await request<void>("/auth/logout", { method: "POST", body: {}, signal, retryAuth: false }); } finally { setAccessToken(null); } },
  settings: async (settingsOwner: string, signal?: AbortSignal) => {
    const data = await request<SettingsResponse>("/web/settings", { settingsOwner, signal });
    return parseSettings(data);
  },
  saveSettings: async (settingsOwner: string, patch: AccountSettings, baseVersion: number, csrfToken: string, signal?: AbortSignal) => parseSettings(await request<SettingsResponse>("/web/settings", { settingsOwner, method: "PATCH", body: { patch, baseVersion }, csrfToken, signal })),
};
