import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChartCandlestick, Info, PanelRightClose, PanelRightOpen, RefreshCw, Search, Star, X } from "lucide-react";
import { useAccount, usePreference } from "./AccountProvider";
import { SignalLayerButton, SignalLayerNotice, useChartSignals } from "./ChartSignals";
import { IndicatorCandles, useIndicatorCandles } from "./IndicatorCandles";
import KlineChart from "./KlineChart";
import { MarketData, equityMarket } from "./MarketData";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import { getEquityQuotes, type Ticker24h } from "./lib/binance";
import { detectChartSignals, mergeSignalRows, signalCandleKey } from "./lib/chartSignals";
import { isUsdtMarketSymbol } from "./lib/marketSymbol";
import { priceScaleFormatter } from "./lib/priceFormat";
import { DAILY_TOUCH_TYPE, SIGNAL_TYPES, ST_FLIP_TYPE, signalRowToMarker, signalRule, type SignalRow } from "./lib/signals";
import "./equity-perps.css";

type Status = "loading" | "ready" | "error";
type Props = { theme: "dark" | "light"; onStatus: (state: Status) => void; onRule: (id: string) => void };
const amount = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Shanghai" });
const base = (symbol: string) => symbol.slice(0, -4);
const price = (value: number) => value > 0 ? priceScaleFormatter(value) : "—";
const change = (row: Ticker24h) => row.lastPrice ? (row.priceChangePercent > 0 ? "+" : "") + row.priceChangePercent.toFixed(2) + "%" : "—";
const tone = (row: Ticker24h) => row.priceChangePercent > 0 ? "positive" : row.priceChangePercent < 0 ? "negative" : "";

function useEquityCatalog(onStatus: Props["onStatus"]) {
  const [quotes, setQuotes] = useState<Ticker24h[]>([]);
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
            return old && (old.eventTime ?? 0) > (row.eventTime ?? 0) ? old : row;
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
        return next && (next.eventTime ?? 0) >= (row.eventTime ?? 0) ? next : row;
      }));
    }, 500);
    return () => { controller.abort(); unsubscribe(); window.clearTimeout(refresh); window.clearInterval(timer); };
  }, [attempt, onStatus]);
  return { quotes, error, reload: () => retry(n => n + 1) };
}

function EquityRail({ quotes, selected, onSelect }: {
  quotes: Ticker24h[]; selected: string; onSelect: (symbol: string) => void;
}) {
  const { user } = useAccount();
  const storage = "trade-web.equity-favorites." + user?.id;
  const [stars, setStars] = useState(() => {
    try {
      const rows = JSON.parse(localStorage.getItem(storage) || "[]");
      return new Set<string>(Array.isArray(rows) ? rows.filter(isUsdtMarketSymbol) : []);
    } catch { return new Set<string>(); }
  });
  const toggle = (s: string) => {
    const next = new Set(stars);
    if (stars.has(s)) next.delete(s); else next.add(s);
    setStars(next);
    try { localStorage.setItem(storage, JSON.stringify([...next])); } catch { /* Session only. */ }
  };
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [sort, setSort] = useState<"quoteVolume" | "priceChangePercent">("quoteVolume");
  const [reverse, setReverse] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (list.current) list.current.scrollTop = 0; }, [favorites, query, sort, reverse]);
  const filtered = quotes.filter(row => (!favorites || stars.has(row.symbol)) && row.symbol.includes(query.trim().toUpperCase()))
    .sort((a, b) => (reverse ? -1 : 1) * (b[sort] - a[sort]) || a.symbol.localeCompare(b.symbol));
  const Arrow = reverse ? ArrowUp : ArrowDown;
  const order = (key: typeof sort, label: string) => <button aria-pressed={sort === key} onClick={() => {
    setReverse(sort === key && !reverse); setSort(key);
  }}>{label}{sort === key && <Arrow size={11} />}</button>;
  return <aside className="market-rail equity-rail" aria-label="美股永续行情">
    <header><ChartCandlestick size={17} /><h2>美股永续</h2><span>USDT</span></header>
    <div className="search-box"><Search size={14} /><input value={query} aria-label="搜索美股永续合约" placeholder="搜索合约代码" onChange={e => setQuery(e.target.value)} />
      {query && <button className="clear-search" aria-label="清空搜索" onClick={() => setQuery("")}><X size={14} /></button>}</div>
    <div className="equity-tabs"><button aria-pressed={!favorites} onClick={() => setFavorites(false)}>全部</button>
      <button aria-pressed={favorites} onClick={() => setFavorites(true)}>自选</button><small>{filtered.length} 个合约</small></div>
    <div className="equity-columns">{order("quoteVolume", "成交额")}<span>最新价</span>{order("priceChangePercent", "24h 涨跌")}</div>
    <div className="market-list" ref={list}>
      {filtered.map(row => <div className="equity-item" key={row.symbol} data-selected={row.symbol === selected}>
        <button className="equity-star" aria-pressed={stars.has(row.symbol)} aria-label={base(row.symbol) + (stars.has(row.symbol) ? "移出自选" : "加入自选")}
          onClick={() => toggle(row.symbol)}><Star size={13} fill={stars.has(row.symbol) ? "currentColor" : "none"} /></button>
        <button className="equity-contract" aria-current={row.symbol === selected} title={row.symbol + " 永续"} onClick={() => onSelect(row.symbol)}>
          <span><strong>{base(row.symbol)}</strong><small>{row.quoteVolume ? amount.format(row.quoteVolume) : "—"}</small></span>
          <span>{price(row.lastPrice)}</span><span className={tone(row)}>{change(row)}</span>
        </button>
      </div>)}
      {!filtered.length && <p className="equity-empty">{query ? "没有匹配的合约" : "点击星标添加自选"}</p>}
    </div>
    <div className="rail-footer"><span>Binance Futures</span><span>仅行情</span></div>
  </aside>;
}

// The chart and multi-interval list use the same 720-bar warmup plus 300 visible bars.
// Live ticks update the forming bar frequently. Rescan only when closed bars change.
function useEquitySignals(symbol: string) {
  const { bars, now, loading } = useIndicatorCandles();
  const scans = useRef(new Map<string, { last: unknown; rows: SignalRow[] }>());
  const [rows, setRows] = useState<SignalRow[]>([]);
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
    if (changed) setRows(mergeSignalRows([], [...scans.current.values()].flatMap(item => item.rows)));
  }, [symbol, bars, now]);
  return { rows, loading, incomplete: Object.keys(bars).length < 6 };
}

function EquityWorkspace({ selected, theme, onRule }: Pick<Props, "theme" | "onRule"> & { selected: Ticker24h }) {
  const { symbol, lastPrice, highPrice, lowPrice, quoteVolume } = selected;
  const [chart, setChart] = usePreference<{ interval: string }>("equityChart", { interval: "15m" });
  const [expanded, setExpanded] = useState(() => window.innerWidth > 1020);
  const [target, setTarget] = useState<{ row: SignalRow; key: number }>();
  const signals = useChartSignals(symbol, chart.interval);
  const { rows, loading, incomplete } = useEquitySignals(symbol);
  const [filter, setFilter] = useState("");
  const recent = useMemo(() => rows.filter(row => !filter || row.signal_type === filter), [rows, filter]);
  const focus = target && target.row.interval === chart.interval && signals.visible.has(signalCandleKey(target.row)) ? target : null;
  const open = (row: SignalRow) => {
    signals.setRowVisible(row, true);
    setChart(previous => ({ ...previous, interval: row.interval }));
    setTarget(previous => ({ row, key: (previous?.key ?? 0) + 1 }));
  };
  const range = highPrice - lowPrice;
  const at = range > 0 ? Math.min(100, Math.max(0, 100 * (lastPrice - lowPrice) / range)) : 50;
  return <>
    {signals.notice && <SignalLayerNotice added={signals.notice.added} />}
    <main className="chart-workspace">
      <KlineChart symbol={symbol} theme={theme} showStochOverview showTradeLevels={false} tradeContextVisible={false}
        symbolQuote={<><span className="kline-price">{price(lastPrice)}</span><span className="kline-change"><small>24h</small><span className={tone(selected)}>{change(selected)}</span></span></>}
        signalControls={{ ...signals.controls, onShowRule: onRule }} markers={signals.markers}
        focusKey={focus?.key} focusTime={focus ? signalRowToMarker(focus.row).time : undefined}
        insightToggle={<button className="insight-toggle" aria-label={expanded ? "收起合约速览" : "显示合约速览"} aria-expanded={expanded}
          onClick={() => setExpanded(value => !value)}>{expanded ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}</button>} />
    </main>
    {expanded && <aside className="equity-insight" aria-label="合约速览">
      <section className="equity-stats">
        <header><h2>{base(symbol)}<small> / USDT</small></h2><span>永续</span></header>
        <div className="equity-price"><strong>{price(lastPrice)}</strong><span className={tone(selected)}>{change(selected)}</span></div>
        <div className="equity-label"><span>24h 最低</span><span>最高</span></div>
        <div className="equity-range">{range > 0 && <i style={{ left: at + "%" }} />}</div>
        <div className="equity-label"><b>{price(lowPrice)}</b><b>{price(highPrice)}</b></div>
        <div className="equity-label equity-turnover">24h 成交额<b>{quoteVolume ? amount.format(quoteVolume) + " USDT" : "—"}</b></div>
      </section>
      <section className="equity-rules">
        <header><h2>信号图层</h2><small>收盘确认</small></header>
        {SIGNAL_TYPES.map(rule => <div className="equity-rule" key={rule.id}>
          <SignalLayerButton {...signals.controls} id={rule.id} name={rule.name} />
          <button title="信号规则说明" aria-label={rule.name + "说明"} onClick={() => onRule(rule.id)}>
            <i style={{ background: rule.color }} />{rule.name}<Info size={12} /></button>
          <small>{rule.id === DAILY_TOUCH_TYPE ? "1D" : rule.id === ST_FLIP_TYPE ? "3m · 5m" : "全周期"}</small>
        </div>)}
      </section>
      <section className="equity-recent">
        <header><h2>最近信号</h2><select aria-label="筛选信号" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">全部规则</option>{SIGNAL_TYPES.map(rule => <option key={rule.id} value={rule.id}>{rule.name}</option>)}
        </select></header>
        <small>{loading ? "同步中" : incomplete ? "部分周期加载中" : "各周期近 300 根"} · 北京时间</small>
        <div className="equity-events">
          {recent.map(row => <button key={signalCandleKey(row)} onClick={() => open(row)} title="定位到 K 线"
            aria-current={!!focus && signalCandleKey(focus.row) === signalCandleKey(row)}>
            <span className={row.direction === "long" ? "positive" : "negative"}>{row.direction === "long" ? "多" : "空"}</span>
            <span><strong><i style={{ background: signalRule(row.signal_type).color }} />{row.name}</strong><small>{date.format(row.trigger_time + 1)} · {price(row.price)}</small></span>
            <b>{row.interval}</b>
          </button>)}
          {!recent.length && <p className="equity-empty">{loading ? "正在计算信号…" : "暂无符合条件的信号"}</p>}
        </div>
      </section>
    </aside>}
  </>;
}

export default function EquityPerpsPage({ onStatus, ...props }: Props) {
  const { quotes, error, reload } = useEquityCatalog(onStatus);
  const [symbol, select] = usePreference("equitySymbol", "TSLAUSDT", isUsdtMarketSymbol);
  const selected = quotes.find(row => row.symbol === symbol) ?? quotes[0];
  return <MarketData.Provider value={equityMarket}>
    <div className="workspace equity-workspace">
      {error && <button className="equity-error" onClick={reload}><RefreshCw size={14} /> 行情同步失败，点击重试</button>}
      {selected ? <>
        <EquityRail quotes={quotes} selected={selected.symbol} onSelect={select} />
        <IndicatorCandles key={selected.symbol} symbol={selected.symbol} active>
          <EquityWorkspace selected={selected} {...props} />
        </IndicatorCandles>
      </> : !error && <div className="equity-empty" role="status">正在加载美股永续行情…</div>}
    </div>
  </MarketData.Provider>;
}
