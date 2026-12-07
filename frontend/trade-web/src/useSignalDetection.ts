import { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount, usePreference } from "./AccountProvider";
import { getMarketGroups, type MarketRow } from "./lib/binance";
import { filterExcludedMarkets, type MarketGroups } from "./lib/marketGroups";
import { marketRealtime } from "./lib/realtime";
import { fixedSignalPeriods, getSignalDetectionConfig, isSignalConfigurations, normalizeSignalIntervals, normalizeSignalTargetGroups, selectSignalTargets, type SignalConfigurations, type SignalDetectionConfig } from "./lib/signalConfig";
import { useMarketWatchlist } from "./useMarketWatchlist";

export function useSignalConfigurations() {
  return usePreference<SignalConfigurations>("signalConfigs", {}, isSignalConfigurations);
}

export function useSignalDetection(type: string, excluded: ReadonlySet<string>) {
  const { user, hydrating } = useAccount();
  const [configs, setConfigs] = useSignalConfigurations();
  const config = useMemo(() => getSignalDetectionConfig(configs, type), [configs, type]);
  const watchlist = useMarketWatchlist(config.targetGroups.includes("watchlist") ? user?.id ?? null : null);
  const [attempt, setAttempt] = useState(0);
  const [snapshot, setSnapshot] = useState<{ owner: string | null; markets: MarketGroups | null; error: string | null }>({ owner: null, markets: null, error: null });

  useEffect(() => {
    const owner = user?.id ?? null;
    let cancelled = false;
    setSnapshot({ owner, markets: null, error: null });
    if (owner) getMarketGroups().then((markets) => {
      if (!cancelled) setSnapshot({ owner, markets, error: null });
    }).catch((cause: unknown) => {
      if (!cancelled) setSnapshot({ owner, markets: null, error: cause instanceof Error ? cause.message : "行情读取失败，请重试。" });
    });
    return () => { cancelled = true; };
  }, [user?.id, attempt]);

  useEffect(() => {
    if (!user) return;
    const pending = new Map<string, { price: number; change: number }>();
    const unsubscribe = marketRealtime.subscribe({ symbol: "*", interval: "15m", tickerSymbols: () => [], handler: (event) => {
      if (event.type === "ticker") pending.set(event.symbol, { price: event.price, change: event.changePercent });
    } });
    const timer = window.setInterval(() => {
      if (!pending.size) return;
      const updates = new Map(pending);
      pending.clear();
      setSnapshot((current) => {
        if (current.owner !== user.id || !current.markets) return current;
        const update = (row: MarketRow) => { const tick = updates.get(row.symbol); return tick ? { ...row, lastPrice: tick.price, priceChangePercent: tick.change } : row; };
        return { ...current, markets: { all: current.markets.all.map(update), top20: current.markets.top20.map(update) } };
      });
    }, 500);
    return () => { unsubscribe(); window.clearInterval(timer); pending.clear(); };
  }, [user?.id]);

  const updateConfig = useCallback((patch: Partial<SignalDetectionConfig>) => {
    setConfigs((current) => {
      const previous = getSignalDetectionConfig(current, type);
      const intervals = fixedSignalPeriods(type) ? previous.intervals : normalizeSignalIntervals(patch.intervals ?? previous.intervals);
      const next = { ...current, [type]: { intervals, targetGroups: normalizeSignalTargetGroups(patch.targetGroups ?? previous.targetGroups) } };
      return isSignalConfigurations(next) ? next : current;
    });
  }, [setConfigs, type]);
  const scoped = snapshot.owner === user?.id;
  const catalog = scoped ? snapshot.markets : null;
  const markets = useMemo(() => catalog && filterExcludedMarkets(catalog, excluded), [catalog, excluded]);
  const requiresWatchlist = config.targetGroups.includes("watchlist");
  const marketLoading = hydrating || !scoped || (!markets && !snapshot.error);
  const marketError = scoped ? snapshot.error : null;
  const groups = useMemo(() => config.targetGroups.map((id) => ({
    id,
    rows: markets ? selectSignalTargets(markets, watchlist.symbols, id) : [],
    loading: marketLoading || (id === "watchlist" && watchlist.loading),
    error: marketError ?? (id === "watchlist" ? watchlist.error : id === "top20" && catalog && !catalog.top20.length ? "市值排名暂未就绪，请稍后重试。" : null),
  })), [config.targetGroups, catalog, markets, watchlist.symbols, watchlist.loading, watchlist.error, marketLoading, marketError]);
  const retry = useCallback(() => { setAttempt((value) => value + 1); if (requiresWatchlist) void watchlist.reload(); }, [requiresWatchlist, watchlist.reload]);
  return { config, updateConfig, groups, loading: marketLoading, error: marketError, retry };
}
