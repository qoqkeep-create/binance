import { useEffect, useMemo, useRef } from "react";
import type { MarketRow } from "./lib/binance";
import type { SignalConfigurations } from "./lib/signalConfig";
import { SIGNAL_TYPES, signalIdentity, type SignalRow } from "./lib/signals";
import {
  NOTIFY_POLL_MS,
  buildSignalScopes,
  computeNotifyRows,
  fetchScopedSignals,
  loadSeen,
  notifyIntervalKey,
  notifyScopeKey,
  saveSeen,
  showSignalNotification,
  withNotifyTabLock,
} from "./lib/signalNotifications";

/** Keep notifying while the tab stays open, even in the background; independent from SignalMarketRail mounting. */
export function useSignalNotifier({ enabled, markets, watchlistSymbols, configs, onOpen }: {
  enabled: boolean;
  markets: { all: MarketRow[]; top20: MarketRow[] };
  watchlistSymbols: readonly string[];
  configs: SignalConfigurations;
  onOpen: (row: SignalRow) => void;
}) {
  const scopes = useMemo(() => buildSignalScopes(configs, markets, watchlistSymbols, SIGNAL_TYPES.map(({ id }) => id)), [configs, markets, watchlistSymbols]);
  const intervalKey = notifyIntervalKey(scopes);
  const scopeKey = notifyScopeKey(scopes);
  const scopesRef = useRef(scopes);
  scopesRef.current = scopes;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    if (!enabled || !intervalKey || typeof Notification === "undefined") return;
    let cancelled = false;
    let timer = 0;
    let bootstrap = true;
    const tick = async () => {
      try {
        if (Notification.permission === "granted") {
          const rows = await fetchScopedSignals(scopesRef.current);
          if (!cancelled) {
            const now = Date.now();
            const fresh = await withNotifyTabLock(() => {
              const seen = loadSeen(now);
              const pending = computeNotifyRows(rows, seen, now, bootstrap);
              bootstrap = false;
              if (pending.length) {
                pending.forEach((row) => seen.add(signalIdentity(row)));
                saveSeen(seen, now);
              }
              return pending;
            });
            fresh?.forEach((row) => showSignalNotification(row, onOpenRef.current));
          }
        }
      } catch {
        // Silent retry on the next round; a missed round never re-notifies seeded signals.
      } finally {
        if (!cancelled) timer = window.setTimeout(tick, NOTIFY_POLL_MS);
      }
    };
    void tick();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [enabled, intervalKey, scopeKey]);
}
