import { useEffect, useMemo, useRef, useState } from "react";
import type { MarketRow } from "./lib/binance";
import type { SignalConfigurations, SignalSymbolGroup } from "./lib/signalConfig";
import { SIGNAL_TYPES, readNotificationSignal, type SignalRow } from "./lib/signals";
import {
  NOTIFY_POLL_MS, buildSignalScopes, deliverNotifyRows, fetchScopedSignals, inNotifyScope, notifyIntervalKey, notifyScopeKey,
  readNotifyEnabled, showSignalNotification, withNotifyTabLock,
} from "./lib/signalNotifications";

export function useSignalNotifier({ enabled, chartActive, markets, watchlistSymbols, configs, symbolGroups = [], onOpen }: {
  enabled: boolean;
  chartActive: boolean;
  markets: { all: MarketRow[]; top20: MarketRow[] };
  watchlistSymbols: readonly string[];
  configs: SignalConfigurations;
  symbolGroups?: readonly SignalSymbolGroup[];
  onOpen: (row: SignalRow) => void;
}) {
  const scopes = useMemo(() => buildSignalScopes(configs, markets, watchlistSymbols, SIGNAL_TYPES.map(({ id }) => id), symbolGroups), [configs, markets, watchlistSymbols, symbolGroups]);
  const intervalKey = notifyIntervalKey(scopes);
  const scopeKey = notifyScopeKey(scopes);
  const scopesRef = useRef(scopes);
  scopesRef.current = scopes;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const [error, setError] = useState("");
  const [monitored, setMonitored] = useState<SignalRow[]>([]);
  // One poll for both in-chart and opt-in OS notifications, even when the rail is closed.
  const scanChart = chartActive && [...scopes.values()].some(scope => scope.symbols.size > 0);

  useEffect(() => {
    const open = (value: unknown) => {
      try {
        const row = readNotificationSignal(value);
        if (row) onOpenRef.current(row);
      } catch { /* Ignore malformed notification data. */ }
    };
    if (location.hash.startsWith("#signal=")) {
      const hash = location.hash.slice(8);
      history.replaceState(history.state, "", location.pathname + location.search);
      try { open(JSON.parse(decodeURIComponent(hash))); } catch { /* Invalid link. */ }
    }
    const clicked = (event: MessageEvent) => {
      if (event.origin === location.origin && event.data?.type === "open-signal") open(event.data.row);
    };
    navigator.serviceWorker?.addEventListener("message", clicked);
    return () => navigator.serviceWorker?.removeEventListener("message", clicked);
  }, []);

  useEffect(() => {
    setError("");
    setMonitored([]);
    if ((!enabled && !scanChart) || !intervalKey) return;
    const controller = new AbortController();
    const active = () => enabled && !controller.signal.aborted && readNotifyEnabled();
    let timer = 0;
    let bootstrap = true;
    const tick = async () => {
      try {
        if (!scanChart && !active()) return;
        const rows = await fetchScopedSignals(scopesRef.current, controller.signal);
        if (controller.signal.aborted) return;
        if (scanChart) setMonitored(rows.filter(row => inNotifyScope(row, scopesRef.current)
          && scopesRef.current.get(row.signal_type)?.webNotify !== false));
        if (!active()) return;
        await withNotifyTabLock(async () => {
          if (!active()) return;
          try {
            const visible = rows.filter((row) => inNotifyScope(row, scopesRef.current)
              && scopesRef.current.get(row.signal_type)?.webNotify !== false);
            await deliverNotifyRows(visible, bootstrap, Date.now(), (row) => showSignalNotification(row, onOpenRef.current, active), active);
          } finally {
            bootstrap = false;
          }
        });
        if (active()) setError("");
      } catch (cause) {
        if (active()) setError(cause instanceof Error ? cause.message : "新信号通知同步失败，将自动重试。");
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(tick, NOTIFY_POLL_MS);
      }
    };
    void tick();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [enabled, scanChart, intervalKey, scopeKey]);
  return { error, monitored };
}
