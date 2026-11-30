import { useCallback, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { getMarketWatchlist, saveMarketWatchlist } from "./lib/binance";
import { MarketWatchlistStore } from "./lib/marketWatchlist";

/** Self-contained account scope; no guest or cross-account browser cache. */
export function useMarketWatchlist(userId: string | null) {
  const storeRef = useRef<MarketWatchlistStore | null>(null);
  if (!storeRef.current) storeRef.current = new MarketWatchlistStore({ load: getMarketWatchlist, save: saveMarketWatchlist });
  const store = storeRef.current;
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);

  useLayoutEffect(() => {
    store.setOwner(userId);
    return () => store.setOwner(null);
  }, [store, userId]);

  const reload = useCallback(() => store.reload(userId), [store, userId]);
  const retry = useCallback(() => store.retry(userId), [store, userId]);
  const add = useCallback((symbol: string) => store.add(symbol, userId), [store, userId]);
  const remove = useCallback((symbol: string) => store.remove(symbol, userId), [store, userId]);
  const toggle = useCallback((symbol: string) => store.toggle(symbol, userId), [store, userId]);
  // The new account's first render must not expose the previous owner's list.
  const scoped = snapshot.ownerId === userId;
  return {
    symbols: scoped ? snapshot.symbols : [],
    loading: scoped ? snapshot.loading : userId !== null,
    saving: scoped && snapshot.saving,
    ready: scoped && snapshot.ready,
    error: scoped ? snapshot.error : null,
    reload, retry, add, remove, toggle,
  };
}
