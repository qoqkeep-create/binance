import type { AccountUser } from "./account.js";

// Each account owns its key so two tabs adding/removing accounts can't overwrite
// each other's list. Browser storage contains display details and IDs only.
const prefix = "trade-web.saved-account.";
const lastKey = "trade-web.last-account";
const tabKey = "trade-web.tab-account";
const legacyKey = "trade-web.access-token";

export type SavedAccount = Pick<AccountUser, "id" | "displayName" | "email">;
const validId = (id: unknown): id is string => typeof id === "string" && /^[1-9]\d{0,18}$/.test(id);

export function savedAccounts(): SavedAccount[] {
  const list: SavedAccount[] = [];
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      try {
        const item = JSON.parse(localStorage.getItem(key) ?? "null");
        if (validId(item?.id) && key === prefix + item.id && typeof item.displayName === "string") {
          list.push({ id: item.id, displayName: item.displayName, email: typeof item.email === "string" ? item.email : null });
        }
      } catch { /* Ignore a damaged entry without hiding other accounts. */ }
    }
  } catch { /* Browser storage is disabled. */ }
  return list.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export function initialAccount(): { owner: string | null; migrate: boolean } {
  try {
    // An explicitly signed-out tab must not adopt another tab's next login.
    const selected = sessionStorage.getItem(tabKey) ?? localStorage.getItem(lastKey);
    if (selected !== null) {
      const owner = savedAccounts().some((item) => item.id === selected) ? selected : null;
      return { owner, migrate: false };
    }
    const legacy = localStorage.getItem(legacyKey);
    if (legacy) {
      // This untrusted hint only selects a cookie. Django verifies the signed owner.
      const payload = JSON.parse(atob(legacy.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      const owner = String(payload.user_id);
      if (validId(owner)) return { owner, migrate: true };
    }
  } catch { /* Unusable legacy credentials cannot select a new account. */ }
  return { owner: null, migrate: false };
}

export function orderPreferenceKey(key: string, owner?: string) {
  return key + "." + owner;
}

export function rememberAccount({ id, displayName, email }: SavedAccount, makeDefault: boolean) {
  if (!validId(id)) throw new Error("登录账号格式错误");
  const initial = initialAccount();
  if (initial.migrate && initial.owner === id) {
    // The old browser-wide order options belong only to the migrated login.
    for (const option of ["market-entry-maker", "limit-entry-maker", "take-profit-maker", "include-fee"]) {
      const key = "integrated.chart.order-settings." + option;
      const value = localStorage.getItem(key);
      const scoped = orderPreferenceKey(key, id);
      if (value !== null && localStorage.getItem(scoped) === null) localStorage.setItem(scoped, value);
    }
  }
  localStorage.setItem(prefix + id, JSON.stringify({ id, displayName, email }));
  sessionStorage.setItem(tabKey, id);
  if (makeDefault) localStorage.setItem(lastKey, id);
  localStorage.removeItem(legacyKey);
}

export function forgetAccount(id: string) {
  const initial = initialAccount();
  if (initial.migrate && initial.owner === id) localStorage.removeItem(legacyKey);
  if (localStorage.getItem(lastKey) === id) localStorage.removeItem(lastKey);
  if (sessionStorage.getItem(tabKey) === id) sessionStorage.setItem(tabKey, "");
  localStorage.removeItem(prefix + id);
}

export function observeAccounts(update: () => void, onRevoked: () => void) {
  function check(event: StorageEvent) {
    if (event.key !== null && !event.key.startsWith(prefix)) return;
    const pinned = sessionStorage.getItem(tabKey);
    if (pinned && !localStorage.getItem(prefix + pinned)) {
      sessionStorage.setItem(tabKey, "");
      onRevoked();
    } else update();
  }
  window.addEventListener("storage", check);
  return () => window.removeEventListener("storage", check);
}
