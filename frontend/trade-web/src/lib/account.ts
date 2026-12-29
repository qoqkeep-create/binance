import { forgetAccount, initialAccount, rememberAccount } from "./savedAccounts.js";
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
}

export type AccountSettings = Record<string, unknown>;
export interface SettingsResponse {
  settings: AccountSettings;
  version: number;
  updatedAt: string | number | null;
}

export const preferenceKeys = ["theme", "activeNav", "marketGroup", "selectedSymbol", "equitySymbol", "equityChart", "equityWatchlist", "equitySignalWatchlist", "marketQuery", "showInsightPanel", "skipCloseConfirmation", "assistantTopInterval", "chart", "chartNote", "signalConfigs", "signalSymbolGroups", "signalWatchlist"] as const;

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
  for (const key of ["chart", "equityChart"]) {
    if (isPreferenceObject(base[key]) && isPreferenceObject(patch[key])) merged[key] = { ...base[key], ...patch[key] };
  }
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
  if ((key !== "chart" && key !== "equityChart") || !isPreferenceObject(next)) return { [key]: next };
  const prior = isPreferenceObject(previous) ? previous : {};
  const changed = Object.fromEntries(Object.entries(next).filter(([field, value]) => value !== undefined && JSON.stringify(value) !== JSON.stringify(prior[field])));
  return Object.keys(changed).length ? { [key]: changed } : {};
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
    } else if ((key === "chart" || key === "equityChart") && isPreferenceObject(value) && isPreferenceObject(remaining[key])) {
      const chart = { ...remaining[key] };
      for (const [field, setting] of Object.entries(value)) if (JSON.stringify(chart[field]) === JSON.stringify(setting)) delete chart[field];
      if (Object.keys(chart).length) remaining[key] = chart;
      else delete remaining[key];
    } else if (JSON.stringify(remaining[key]) === JSON.stringify(value)) delete remaining[key];
  }
  return remaining;
}

// A live document is bound to exactly one account. Switching opens a new
// document so old timers, sockets and delayed retries cannot use the new JWT.
let owner: string | null = null;
let accessToken: string | null = null;
let leaving = false;
let changing = false;
let writes = 0;

export async function accountWrite<T>(operation: () => Promise<T>): Promise<T> {
  if (changing || leaving) throw new AccountApiError(409, { message: "正在切换账号，请稍后重试。" });
  writes++;
  try { return await operation(); } finally { writes--; }
}

export async function changeAccount(operation: () => Promise<void>) {
  if (changing || leaving || writes) throw new AccountApiError(409, { message: "账户操作尚未完成，请稍后再切换。" });
  changing = true;
  try { await operation(); } finally { changing = false; }
}

function setAccessToken(token: string | null) {
  accessToken = leaving ? null : token;
  scheduleProactiveRefresh();
}

export function leaveAccount() {
  leaving = true;
  setAccessToken(null);
  window.location.reload();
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
export async function ensureFreshToken(force = false): Promise<string | null> {
  if (leaving) return null;
  if (!accessToken) {
    if (!owner) return null;
    try { return await refreshToken(); } catch { return null; }
  }
  const exp = tokenExpiry(accessToken);
  if (force || (exp !== null && exp - Date.now() < 90_000)) {
    try { await refreshToken(); } catch { /* keep current token unless cleared on 401 */ }
  }
  return accessToken;
}

type RequestOptions = { settingsOwner?: string; method?: string; body?: unknown; signal?: AbortSignal; retryAuth?: boolean };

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

interface SignedIn { user: AccountUser; accessToken: string }

function sessionPayload(value: unknown, expected?: string): SignedIn {
  const data = value as { accessToken?: unknown; user?: unknown };
  const user = normalizeUser(data?.user);
  if (expected && user.id !== expected) throw new AccountApiError(403, { message: "登录账号不匹配，请重新登录。" });
  if (typeof data.accessToken !== "string" || !data.accessToken) throw new AccountApiError(401, { message: "请重新登录。" });
  return { user, accessToken: data.accessToken };
}

function sessionLock<T>(id: string, action: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request("trade-web.session." + id, action) : action();
}

async function restore(id: string, migrate = false, signal?: AbortSignal): Promise<SignedIn> {
  return sessionLock(id, async () => {
    const attempt = async () => sessionPayload(await request(`/web/auth/${id}/refresh`, {
      method: "POST", body: { migrate }, signal, retryAuth: false,
    }), id);
    try { return await attempt(); }
    catch (error) {
      if (!(error instanceof AccountApiError) || error.status !== 401) throw error;
      // A browser without Web Locks may still be installing a rotated cookie.
      await new Promise((resolve) => window.setTimeout(resolve, 800));
      try { return await attempt(); }
      catch (retryError) {
        if (retryError instanceof AccountApiError && retryError.status === 401) {
          forgetAccount(id);
          if (id === owner && !leaving) leaveAccount();
        }
        throw retryError;
      }
    }
  });
}

function install(session: SignedIn, makeDefault: boolean): AccountSession {
  if (leaving) throw new DOMException("Aborted", "AbortError");
  try { rememberAccount(session.user, makeDefault); }
  catch {
    throw new AccountApiError(400, { message: "浏览器无法保存登录状态，请允许本站使用本地存储。" });
  }
  if (owner && owner !== session.user.id) {
    leaveAccount();
    return { user: null };
  }
  owner = session.user.id;
  setAccessToken(session.accessToken);
  return { user: session.user };
}

let refreshInFlight: Promise<string> | null = null;
async function attemptRefresh(): Promise<string> {
  if (!owner || leaving) throw new DOMException("Aborted", "AbortError");
  const session = await restore(owner);
  if (leaving) throw new DOMException("Aborted", "AbortError");
  setAccessToken(session.accessToken);
  return session.accessToken;
}

function refreshToken(signal?: AbortSignal): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = attemptRefresh()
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
  if (leaving) throw new DOMException("Aborted", "AbortError");
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener("abort", abort, { once: true });
  if (options.signal?.aborted) controller.abort();
  const timeout = window.setTimeout(abort, 12000);
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Trading-Mode": "ordinary",
      ...(options.settingsOwner ? { "X-Web-Settings-Owner": options.settingsOwner } : {}),
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(!path.startsWith("/web/auth/") && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    };
    const response = await fetch(apiUrl(path), {
      method: options.method ?? "GET",
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
      headers,
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
    if (response.status === 204) return undefined as T;
    let data: unknown;
    try { data = await response.json(); } catch { throw new AccountApiError(response.status, { message: "账户服务返回异常，请稍后重试。" }); }
    if (response.status === 401 && options.retryAuth !== false) {
      try {
        await refreshToken(options.signal);
        return request<T>(path, { ...options, retryAuth: false });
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
  session: async (signal?: AbortSignal): Promise<AccountSession> => {
    if (!owner) {
      const initial = initialAccount();
      if (!initial.owner) return { user: null };
      const session = await restore(initial.owner, initial.migrate, signal);
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      return install(session, initial.migrate);
    }
    const data = await request<{ user?: unknown }>("/auth/me", { signal });
    const user = normalizeUser(data?.user ?? data);
    if (user.id !== owner) throw new AccountApiError(403, { message: "登录账号不匹配，请重新登录。" });
    return { user };
  },
  login: async (identifier: string, password: string, signal?: AbortSignal) =>
    install(sessionPayload(await request("/web/auth/login", { method: "POST", body: { account: identifier, password, agreed: true }, signal, retryAuth: false })), true),
  register: async (body: { email: string; password: string; displayName?: string }, signal?: AbortSignal) =>
    install(sessionPayload(await request("/web/auth/register", { method: "POST", body: { account: body.email, password: body.password, confirm_password: body.password, agreed: true }, signal, retryAuth: false })), true),
  resetPasswordWithCode: async (
    body: { account: string; code: string; newPassword: string; confirmPassword: string },
    signal?: AbortSignal,
  ) =>
    request("/web/auth/password-reset/code", {
      method: "POST",
      body: {
        account: body.account,
        code: body.code,
        new_password: body.newPassword,
        confirm_password: body.confirmPassword,
      },
      signal,
      retryAuth: false,
    }),
  switchTo: async (id: string, signal?: AbortSignal) => install(await restore(id, false, signal), true),
  remove: async (id: string) => sessionLock(id, async () => {
    await request(`/web/auth/${id}/logout`, { method: "POST", body: {}, retryAuth: false });
    forgetAccount(id);
    if (id === owner) leaveAccount();
  }),
  settings: async (settingsOwner: string, signal?: AbortSignal) => {
    const data = await request<SettingsResponse>("/web/settings", { settingsOwner, signal });
    return parseSettings(data);
  },
  saveSettings: async (settingsOwner: string, patch: AccountSettings, baseVersion: number, signal?: AbortSignal) => parseSettings(await request<SettingsResponse>("/web/settings", { settingsOwner, method: "PATCH", body: { patch, baseVersion }, signal })),
  wsTicket: async (signal?: AbortSignal) =>
    request<{ ticket: string; expiresIn: number }>("/web/ws-ticket", { method: "POST", body: {}, signal }),
  testEchobell: async (channel: "message" | "call", url: string, signal?: AbortSignal) =>
    request<{ sent: boolean; channel: string }>("/web/signal-notifications/echobell-test", { method: "POST", body: { channel, url }, signal }),
};
