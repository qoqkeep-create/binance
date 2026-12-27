import { useEffect, useMemo, useRef, useState } from "react";
import { LockKeyhole, PanelRightClose, PanelRightOpen, RefreshCw, Search } from "lucide-react";
import { useAccount, usePreference } from "./AccountProvider";
import { SignalLayerNotice, useChartSignals, type SignalFocusTarget } from "./ChartSignals";
import { IndicatorCandles, useIndicatorCandles } from "./IndicatorCandles";
import { MarketRailSwitch, type RailMode } from "./MarketRailSwitch";
import MarketWatchlistDialog from "./MarketWatchlistDialog";
import { SignalRailList } from "./SignalMarketRail";
import { useSignalClock, useSignalPageVisible } from "./useSignalClock";
import KlineChart from "./KlineChart";
import ChartSignalAlerts from "./ChartSignalAlerts";
import ContractQuote from "./ContractQuote";
import { MarketData, equityMarket } from "./MarketData";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import { getEquityQuotes, type MarketRow, type Ticker24h } from "./lib/binance";
import { detectChartSignals, mergeSignalRows, signalCandleKey } from "./lib/chartSignals";
import { isUsdtMarketSymbol } from "./lib/marketSymbol";
import { priceScaleFormatter } from "./lib/priceFormat";
import { signalIdentity, signalRowToMarker, type SignalRow } from "./lib/signals";
import "./equity-perps.css";

type Status = "loading" | "ready" | "error";
type Props = { theme: "dark" | "light"; expanded: boolean; onToggle: () => void; onStatus: (state: Status) => void; onRule: (id?: string) => void };
const amount = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const base = (symbol: string) => symbol.slice(0, -4);
const price = (value: number) => value > 0 ? priceScaleFormatter(value) : "—";
const change = (row: Ticker24h) => row.lastPrice ? (row.priceChangePercent > 0 ? "+" : "") + row.priceChangePercent.toFixed(2) + "%" : "—";
const tone = (row: Ticker24h) => row.priceChangePercent > 0 ? "positive" : row.priceChangePercent < 0 ? "negative" : "";

function useEquityCatalog(onStatus: Props["onStatus"]) {
  const [quotes, setQuotes] = useState<MarketRow[]>([]);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let refresh: number;
    const pending = new Map<string, Ticker24h>();
    onStatus("loading");
    setError(false);
    async function load() {
      try {
        const rows = await getEquityQuotes(AbortSignal.any([signal, AbortSignal.timeout(15000)]));
        if (signal.aborted) return;
        if (!rows.length) throw new Error("empty");
        setQuotes(previous => {
          const latest = new Map(previous.map(row => [row.symbol, row]));
          return rows.map(row => {
            const old = latest.get(row.symbol);
            return old && (old.eventTime ?? 0) > (row.eventTime ?? 0) ? { ...old, rank: row.rank, profile: row.profile } : row;
          });
        });
        setError(false);
        onStatus("ready");
        refresh = window.setTimeout(load, 60000);
      } catch {
        if (signal.aborted) return;
        onStatus("error");
        setError(true);
        refresh = window.setTimeout(load, 10000);
      }
    }
    void load();
    const unsubscribe = equityMarket.marketRealtime.subscribe({ symbol: "*", interval: "1m", handler(event) {
      if (event.type !== "ticker" || !(event.price > 0) || !Number.isFinite(event.changePercent)) return;
      pending.set(event.symbol, { symbol: event.symbol, eventTime: event.eventTime, lastPrice: event.price,
        priceChangePercent: event.changePercent, highPrice: event.highPrice ?? 0, lowPrice: event.lowPrice ?? 0,
        quoteVolume: event.quoteVolume ?? 0, volume: 0 });
    } });
    const timer = window.setInterval(() => {
      if (!pending.size) return;
      const ticks = new Map(pending);
      pending.clear();
      setQuotes(rows => rows.map(row => {
        const next = ticks.get(row.symbol);
        return next && (next.eventTime ?? 0) >= (row.eventTime ?? 0) ? { ...row, ...next } : row;
      }));
    }, 500);
    return () => { controller.abort(); unsubscribe(); window.clearTimeout(refresh); window.clearInterval(timer); };
  }, [attempt, onStatus]);
  return { quotes, error, reload: () => retry(n => n + 1) };
}

// The chart and multi-interval list use the same 720-bar warmup plus 300 visible bars.
// Live ticks update the forming bar frequently. Rescan only when closed bars change.
function useEquitySignals(symbol: string) {
  const { bars, now, loading } = useIndicatorCandles();
  const scans = useRef(new Map<string, { last: unknown; rows: SignalRow[] }>());
  const [snapshot, setSnapshot] = useState<{ symbol: string; rows: SignalRow[] }>();
  useEffect(() => { scans.current.clear(); setSnapshot(undefined); }, [symbol]);
  useEffect(() => {
    let changed = false;
    for (const [key, candles] of Object.entries(bars)) {
      const interval = key as ChartInterval;
      const width = intervalSeconds[interval];
      const cutoff = Math.floor(now / width) * width - width;
      const last = candles[candles.length - 1]?.time <= cutoff ? candles[candles.length - 1] : candles[candles.length - 2];
      if (!last || last === scans.current.get(interval)?.last) continue;
      const first = candles[Math.max(0, candles.length - 300)].time;
      scans.current.set(interval, { last, rows: detectChartSignals(candles, symbol, interval, first, cutoff) });
      changed = true;
    }
    if (changed) setSnapshot({ symbol, rows: mergeSignalRows([], [...scans.current.values()].flatMap(item => item.rows)) });
  }, [symbol, bars, now]);
  return { rows: snapshot?.symbol === symbol ? snapshot.rows : [], loading, incomplete: Object.keys(bars).length < 6 };
}

const validSymbols = (value: unknown): value is string[] => Array.isArray(value) && value.every(isUsdtMarketSymbol);
const validStars = (value: unknown): value is string[] => Array.isArray(value) && value.every(v => typeof v === "string");

function EquityMarkets({ rows, symbol, onSelect, onAdd }: {
  rows: MarketRow[]; symbol?: string; onSelect: (s: string) => void; onAdd: () => void;
}) {
  return <>
    <button type="button" className="search-box search-trigger" aria-haspopup="dialog" onClick={onAdd}><Search size={15} /><span>添加自选</span></button>
    <div className="rail-label-row"><span>交易对</span><span>最新价 / 24H</span></div>
    <div className="market-list">
      {!rows.length && <div className="watchlist-empty" role="status">暂无自选</div>}
      {rows.map(row => <button key={row.symbol} className={`market-row ${row.symbol === symbol ? "selected" : ""}`}
        onClick={() => onSelect(row.symbol)} aria-current={row.symbol === symbol}>
        <div className="market-name"><strong>{row.baseAsset}<span>/USDT</span></strong>
          <small>{row.rank ? `市值 #${row.rank}` : row.profile?.category} · {row.quoteVolume ? amount.format(row.quoteVolume) : "—"} vol</small></div>
        <div className="market-quote"><strong>{price(row.lastPrice)}</strong><small className={tone(row)}>{change(row)}</small></div>
      </button>)}
    </div>
    <div className="rail-footer"><span>Binance 美股永续</span><span>{rows.length} 个合约</span></div>
  </>;
}

// Deliberately has no account reads, order callbacks or imports from the execution path.
function EquityTradePreview({ lastPrice }: { lastPrice: number }) {
  return <section className="insight-card trade-card equity-preview" aria-label="币安美股交易区" aria-disabled="true">
    <header><h2>币安美股交易</h2><span><LockKeyhole size={12} />暂未开放</span></header>
    <fieldset className="trade-panel" disabled>
      <div className="trade-type-row"><button className="active" type="button">市价开仓</button><button type="button">限价挂单</button></div>
      <div className="trade-field trade-static"><span>当前价格</span><strong>{price(lastPrice)}</strong></div>
      <label className="trade-field"><span>止损价</span><input placeholder="—" /></label>
      <div className="trade-field trade-static"><span>止盈策略</span><strong>—</strong></div>
      <div className="trade-field trade-static"><span>止损金额</span><strong>—</strong></div>
      <div className="trade-info">
        <div><span>预估仓位</span><strong>—</strong></div>
        <div><span>预估手续费</span><strong>—</strong></div>
        <div><span>止损回撤</span><strong>—</strong></div>
      </div>
      <button type="button" className="trade-submit">暂未开放下单</button>
    </fieldset>
  </section>;
}

function EquityWorkspace({ selected, theme, onRule, markets, expanded, onToggle, onSelect }: Omit<Props, "onStatus"> & {
  selected: MarketRow; markets: React.ReactNode; onSelect: (symbol: string) => void;
}) {
  const { symbol, lastPrice } = selected;
  const [chart, setChart] = usePreference<{ interval: string }>("equityChart", { interval: "15m" });
  const [target, setTarget] = useState<SignalFocusTarget>();
  useEffect(() => setTarget(previous => previous?.row.symbol === symbol ? previous : undefined), [symbol]);
  const signals = useChartSignals(symbol, chart.interval);
  const { rows, loading, incomplete } = useEquitySignals(symbol);
  const [mode, setMode] = useState<RailMode>("markets");
  const pageVisible = useSignalPageVisible();
  const now = useSignalClock(mode === "signals");
  const [starred, saveStars] = usePreference<string[]>("equitySignalWatchlist", [], validStars);
  const watched = useMemo(() => new Set(starred), [starred]);
  const toggleWatch = (row: SignalRow) => {
    const key = signalIdentity(row);
    saveStars(previous => previous.includes(key) ? previous.filter(s => s !== key) : [...previous, key].slice(-300));
  };
  const focus = target?.row.symbol === symbol && target.row.interval === chart.interval && signals.visible.has(signalCandleKey(target.row)) ? target : null;
  const open = (row: SignalRow, onFocused?: () => void) => {
    if (row.symbol !== symbol) onSelect(row.symbol);
    signals.setRowVisible(row, true);
    setChart(previous => ({ ...previous, interval: row.interval }));
    setTarget(previous => ({ row, onFocused, key: (previous?.key ?? 0) + 1 }));
  };
  return <>
    {signals.notice && <SignalLayerNotice added={signals.notice.added} />}
    <aside className="market-rail" aria-label="美股永续">
      <MarketRailSwitch railMode={mode} setRailMode={setMode} />
      {mode === "markets" ? markets : <SignalRailList recent={rows} watchRows={rows} watched={watched} now={now}
        loaded={!loading && !incomplete} refreshing={loading} scanActive selectedSymbol={symbol} selectedInterval={chart.interval}
        visibleSignals={signals.visible} signalControls={signals.controls} onOpenSignal={open} onCancelSignal={row => signals.setRowVisible(row, false)}
        toggleWatch={toggleWatch} onShowRules={() => onRule()} />}
    </aside>
    <main className="chart-workspace">
      <KlineChart symbol={symbol} theme={theme} showStochOverview showTradeLevels={false} tradeContextVisible={false}
        symbolQuote={<><span className="kline-price">{price(lastPrice)}</span><span className="kline-change"><small>24h</small><span className={tone(selected)}>{change(selected)}</span></span></>}
        signalAlerts={pageVisible && <ChartSignalAlerts source={symbol} detected={rows} onOpen={open} />}
        signalControls={{ ...signals.controls, onShowRule: onRule }} markers={signals.markers}
        focusKey={focus?.key} onSignalFocused={focus?.onFocused} focusTime={focus ? signalRowToMarker(focus.row).time : undefined}
        insightToggle={<button className="insight-toggle" aria-label={expanded ? "收起合约速览" : "显示合约速览"} aria-expanded={expanded}
          onClick={onToggle}>{expanded ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}</button>} />
    </main>
  </>;
}

export default function EquityPerpsPage({ onStatus, ...props }: Props) {
  const { quotes, error, reload } = useEquityCatalog(onStatus);
  const [symbol, saveSymbol] = usePreference("equitySymbol", "TSLAUSDT", isUsdtMarketSymbol);
  const [watchlist, saveList] = usePreference<string[] | null>("equityWatchlist", null, validSymbols);
  const [dialog, setDialog] = useState(false);
  const { flushPreferences } = useAccount();
  const closeDialog = () => {
    flushPreferences();
    setDialog(false);
  };
  const defaults = quotes.filter(row => row.rank && row.rank <= 20).map(row => row.symbol);
  const saved = watchlist ?? defaults;
  // null means first use. An intentionally cleared account list stays empty.
  useEffect(() => {
    if (watchlist === null && defaults.length === 20) saveList(current => current ?? defaults);
  }, [defaults, watchlist, saveList]);
  const rows = quotes.filter(row => saved.includes(row.symbol));
  // A retained alert can outlive its watchlist entry. Preview it without adding it back.
  const [preview, setPreview] = useState<string>();
  const selected = quotes.find(row => row.symbol === preview) ?? rows.find(row => row.symbol === symbol) ?? rows[0];
  const select = (s: string) => {
    setPreview(undefined);
    saveSymbol(s);
  };
  const toggle = (s: string) => {
    const eligible = new Set(quotes.map(row => row.symbol));
    if (!eligible.has(s)) return;
    saveList(previous => {
      const active = (previous ?? defaults).filter(value => eligible.has(value));
      return active.includes(s) ? active.filter(value => value !== s) : [...active, s];
    });
  };
  const markets = <EquityMarkets rows={rows} symbol={selected?.symbol} onSelect={select} onAdd={() => setDialog(true)} />;
  const loading = !quotes.length && !error;
  const showPanel = props.expanded && (!!selected || (loading && watchlist?.length !== 0));
  return <MarketData.Provider value={equityMarket}>
    <div className={`workspace equity-workspace${showPanel ? "" : " without-insight"}`}>
      {error && <button className="equity-error" onClick={reload}><RefreshCw size={14} /> 行情同步失败，点击重试</button>}
      {selected ? <IndicatorCandles symbol={selected.symbol} active>
        <EquityWorkspace selected={selected} markets={markets} {...props}
          onSelect={s => saved.includes(s) ? select(s) : setPreview(s)} />
      </IndicatorCandles> : quotes.length ? <>
        <aside className="market-rail"><EmptyEquityRail markets={markets} /></aside>
        <button className="equity-empty" onClick={() => setDialog(true)}>从美股永续池添加自选</button>
      </> : loading && <div className="equity-empty" role="status">正在加载美股永续行情…</div>}
      {showPanel && <aside className="insight-panel equity-insight" aria-label="合约速览">
        <ContractQuote symbol={selected?.symbol ?? "—"} ticker={selected} />
        {selected && <EquityTradePreview lastPrice={selected.lastPrice} />}
        {selected?.profile && <section className="equity-profile" aria-label="标的简介">
          <header><h2>标的简介</h2><span data-kind={selected.profile.kind}>{selected.profile.category}</span></header>
          <h3>{selected.profile.name}</h3>
          <p>{selected.profile.description}</p>
        </section>}
      </aside>}
      {dialog && <MarketWatchlistDialog equity markets={quotes} symbols={saved} loading={false} saving={false} error={null}
        onToggle={toggle} onSelect={s => { select(s); closeDialog(); }} onRetry={reload} onClose={closeDialog} />}
    </div>
  </MarketData.Provider>;
}

function EmptyEquityRail({ markets }: { markets: React.ReactNode }) {
  const [mode, setMode] = useState<RailMode>("markets");
  return <><MarketRailSwitch railMode={mode} setRailMode={setMode} />
    {mode === "markets" ? markets : <p className="signal-market-empty">添加自选后查看信号</p>}</>;
}
