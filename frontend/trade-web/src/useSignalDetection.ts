import { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount, usePreference } from "./AccountProvider";
import { getMarketGroups, type MarketRow } from "./lib/binance";
import { type MarketGroups } from "./lib/marketGroups";
import { marketRealtime } from "./lib/realtime";
import {
  DEFAULT_SYMBOL_GROUP_ID,
  defaultSignalSymbolGroups,
  fixedSignalPeriods,
  getSignalDetectionConfig,
  getSignalNotificationConfig,
  isCustomSignalGroupId,
  isSignalConfigurations,
  isSignalSymbolGroups,
  normalizeSignalIntervals,
  normalizeSignalNotifications,
  normalizeSignalSymbolGroups,
  normalizeSignalTargetGroups,
  resolveSignalGroupLabel,
  selectSignalTargets,
  type SignalConfigurations,
  type SignalDetectionConfig,
  type SignalNotificationConfig,
  type SignalSymbolGroup,
  type SignalTargetGroup,
} from "./lib/signalConfig";
import { useMarketWatchlist } from "./useMarketWatchlist";

export function useSignalConfigurations() {
  return usePreference<SignalConfigurations>("signalConfigs", {}, isSignalConfigurations);
}

export function useSignalSymbolGroups(): [SignalSymbolGroup[], (next: SignalSymbolGroup[] | ((current: SignalSymbolGroup[]) => SignalSymbolGroup[])) => void] {
  const [rawGroups, setRawGroups] = usePreference<SignalSymbolGroup[]>("signalSymbolGroups", defaultSignalSymbolGroups(), isSignalSymbolGroups);
  const groups = useMemo(() => normalizeSignalSymbolGroups(rawGroups), [rawGroups]);
  const updateGroups = useCallback(
    (next: SignalSymbolGroup[] | ((current: SignalSymbolGroup[]) => SignalSymbolGroup[])) => {
      setRawGroups((current) => {
        const normalizedCurrent = normalizeSignalSymbolGroups(current);
        const resolved = typeof next === "function" ? next(normalizedCurrent) : next;
        return normalizeSignalSymbolGroups(resolved);
      });
    },
    [setRawGroups],
  );
  return [groups, updateGroups];
}

export function useSignalDetection(type: string) {
  const { user, hydrating } = useAccount();
  const [configs, setConfigs] = useSignalConfigurations();
  const [symbolGroups, setSymbolGroups] = useSignalSymbolGroups();
  const rawConfig = useMemo(() => getSignalDetectionConfig(configs, type), [configs, type]);
  const notifications = useMemo(() => getSignalNotificationConfig(configs, type), [configs, type]);
  const validGroupIds = useMemo(() => new Set(symbolGroups.map((group) => group.id)), [symbolGroups]);
  const config = useMemo(() => ({
    ...rawConfig,
    targetGroups: rawConfig.targetGroups.filter((id) => !isCustomSignalGroupId(id) || validGroupIds.has(id)),
  }), [rawConfig, validGroupIds]);
  const requiresWatchlist = config.targetGroups.some((id) => id !== DEFAULT_SYMBOL_GROUP_ID && !isCustomSignalGroupId(id));
  const watchlist = useMarketWatchlist(requiresWatchlist ? user?.id ?? null : null);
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
      const existingRaw = current[type];
      const existingNotifications = existingRaw && "notifications" in existingRaw && existingRaw.notifications
        ? normalizeSignalNotifications(existingRaw.notifications)
        : undefined;
      const nextEntry: SignalDetectionConfig = {
        intervals,
        targetGroups: normalizeSignalTargetGroups(patch.targetGroups ?? previous.targetGroups),
        ...(patch.notifications
          ? { notifications: normalizeSignalNotifications({ ...getSignalNotificationConfig(current, type), ...patch.notifications }) }
          : existingNotifications
            ? { notifications: existingNotifications }
            : {}),
      };
      const next = { ...current, [type]: nextEntry };
      return isSignalConfigurations(next) ? next : current;
    });
  }, [setConfigs, type]);

  const updateNotifications = useCallback((patch: Partial<SignalNotificationConfig>) => {
    setConfigs((current) => {
      const previous = getSignalDetectionConfig(current, type);
      const merged = normalizeSignalNotifications({ ...getSignalNotificationConfig(current, type), ...patch });
      const next: SignalConfigurations = {
        ...current,
        [type]: {
          intervals: fixedSignalPeriods(type) ? previous.intervals : normalizeSignalIntervals(previous.intervals),
          targetGroups: normalizeSignalTargetGroups(previous.targetGroups),
          notifications: merged,
        },
      };
      return isSignalConfigurations(next) ? next : current;
    });
  }, [setConfigs, type]);

  const removeSymbolFromGroup = useCallback((groupId: SignalTargetGroup, symbol: string) => {
    if (groupId === DEFAULT_SYMBOL_GROUP_ID || isCustomSignalGroupId(groupId)) {
      setSymbolGroups((current) => current.map((group) => (
        group.id === groupId
          ? { ...group, symbols: group.symbols.filter((item) => item !== symbol) }
          : group
      )));
      return;
    }
    void watchlist.remove(symbol);
  }, [setSymbolGroups, watchlist.remove]);

  const deleteSymbolGroup = useCallback((groupId: string) => {
    if (groupId === DEFAULT_SYMBOL_GROUP_ID) return;
    setSymbolGroups((current) => current.filter((group) => group.id !== groupId));
    setConfigs((current) => {
      let changed = false;
      const next: SignalConfigurations = { ...current };
      for (const [signalType, entry] of Object.entries(current)) {
        if ("targetGroups" in entry && Array.isArray(entry.targetGroups) && entry.targetGroups.includes(groupId as never)) {
          next[signalType] = {
            ...entry,
            targetGroups: entry.targetGroups.filter((id) => id !== groupId),
          };
          changed = true;
        }
      }
      return changed && isSignalConfigurations(next) ? next : current;
    });
  }, [setConfigs, setSymbolGroups]);

  const scoped = snapshot.owner === user?.id;
  const catalog = scoped ? snapshot.markets : null;
  const markets = catalog;
  const marketLoading = hydrating || !scoped || (!markets && !snapshot.error);
  const marketError = scoped ? snapshot.error : null;
  const groups = useMemo(() => config.targetGroups.map((id) => {
    const editable = id === DEFAULT_SYMBOL_GROUP_ID || isCustomSignalGroupId(id);
    return {
      id,
      label: resolveSignalGroupLabel(id, symbolGroups),
      editable,
      rows: markets ? selectSignalTargets(markets, watchlist.symbols, id, symbolGroups) : [],
      loading: marketLoading || (!editable && watchlist.loading),
      error: marketError ?? (!editable ? watchlist.error : null) ??
        (id === "top20" && catalog && !catalog.top20.length ? "市值排名暂未就绪，请稍后重试。" : null),
    };
  }), [config.targetGroups, symbolGroups, catalog, markets, watchlist.symbols, watchlist.loading, watchlist.error, marketLoading, marketError]);
  const retry = useCallback(() => { setAttempt((value) => value + 1); if (requiresWatchlist) void watchlist.reload(); }, [requiresWatchlist, watchlist.reload]);
  return {
    config,
    notifications,
    updateConfig,
    updateNotifications,
    removeSymbolFromGroup,
    symbolGroups,
    setSymbolGroups,
    deleteSymbolGroup,
    allMarkets: markets?.all ?? [],
    groups,
    loading: marketLoading,
    error: marketError,
    retry,
  };
}
