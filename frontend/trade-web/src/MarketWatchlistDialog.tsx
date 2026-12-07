import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Ban, Check, LoaderCircle, Search, Star, Undo2, X } from "lucide-react";
import { getPerpetualSymbols, type MarketRow } from "./lib/binance";
import { MAX_EXCLUDED_SYMBOLS } from "./lib/marketSymbol";
import "./market-watchlist.css";

type Contract = Pick<MarketRow, "symbol" | "baseAsset">;

export default function MarketWatchlistDialog({ mode = "watchlist", markets, symbols, loading, saving, error, onToggle, onSelect, onRetry, onReload, onClose }: {
  mode?: "watchlist" | "exclude";
  markets: Contract[];
  symbols: readonly string[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  onToggle: (symbol: string) => void;
  onSelect?: (symbol: string) => void;
  onRetry: () => void;
  onReload?: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<Contract[] | null>(null);
  const excluding = mode === "exclude";
  const title = excluding ? "排除币种" : "添加自选";
  const Icon = excluding ? Ban : Star;
  const saved = useMemo(() => new Set(symbols), [symbols]);
  const normalized = query.trim().replace(/\//g, "").toUpperCase();
  const results = useMemo(() => {
    if (!excluding) return markets.filter((row) => row.symbol.includes(normalized));
    const rows = new Map<string, Contract>();
    for (const symbol of symbols) rows.set(symbol, { symbol, baseAsset: symbol.replace(/USDT$/, "") });
    if (normalized) for (const row of catalog?.length ? catalog : markets) rows.set(row.symbol, row);
    return [...rows.values()].filter((row) => row.symbol.includes(normalized));
  }, [catalog, excluding, markets, normalized, symbols]);

  useEffect(() => {
    if (!excluding) return;
    const request = new AbortController();
    getPerpetualSymbols(AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]))
      .then((rows) => { if (!request.signal.aborted) setCatalog(rows); })
      .catch(() => { if (!request.signal.aborted) setCatalog([]); });
    return () => request.abort();
  }, [excluding]);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    searchRef.current?.focus();
    return () => dialog?.close();
  }, []);

  const searching = loading || (excluding && !!normalized && catalog === null && !markets.length);
  const full = excluding && symbols.length >= MAX_EXCLUDED_SYMBOLS;
  return createPortal(<dialog ref={dialogRef} className={`market-watchlist-dialog ${excluding ? "market-exclusion-dialog" : "market-favorites-dialog"}`} aria-labelledby="market-watchlist-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}>
    <header><h2 id="market-watchlist-title"><Icon size={17} aria-hidden="true" />{title}</h2><button type="button" className="icon-btn" aria-label={`关闭${title}`} onClick={onClose}><X size={18} /></button></header>
    <div className="watchlist-search"><Search size={17} aria-hidden="true" /><input ref={searchRef} value={query} maxLength={80} placeholder="搜索币种，例如 BTC" aria-label={excluding ? "搜索排除币种" : "搜索自选币种"} autoComplete="off" spellCheck={false} onChange={(event) => setQuery(event.target.value.replace(/\p{C}/gu, ""))} />{query && <button type="button" className="icon-btn" aria-label="清除币种搜索" onClick={() => { setQuery(""); searchRef.current?.focus(); }}><X size={15} /></button>}</div>
    {error && <div className="watchlist-error" role="alert"><span>{error}</span><button type="button" disabled={saving || loading} onClick={onRetry}>重试</button>{onReload && <button type="button" disabled={saving || loading} onClick={onReload}>重新读取</button>}</div>}
    <div className="watchlist-results" aria-label={excluding && !normalized ? "已排除币种" : "币种搜索结果"} aria-busy={searching}>
      {searching && <p className="watchlist-empty" role="status"><LoaderCircle size={16} className="spin" />正在读取币种…</p>}
      {!searching && results.length === 0 && <p className="watchlist-empty">{excluding && !normalized ? "暂无排除币种，搜索后可添加" : (catalog?.length || markets.length) ? "未找到相关币种" : "行情目录暂时不可用，请关闭后重试行情加载"}</p>}
      {!searching && results.map((row) => {
        const added = saved.has(row.symbol);
        const action = excluding ? (added ? "恢复显示" : "排除") : (added ? "取消自选" : "加自选");
        const ActionIcon = added ? (excluding ? Undo2 : Check) : Icon;
        const contract = <><strong>{row.baseAsset}<small>/USDT</small></strong><span>永续合约</span></>;
        return <div className="watchlist-result" key={row.symbol}>
          {onSelect ? <button type="button" className="watchlist-result-symbol" aria-label={`查看 ${row.symbol} K 线`} onClick={() => onSelect(row.symbol)}>{contract}</button>
            : <div className="watchlist-result-symbol">{contract}</div>}
          <button type="button" className={`watchlist-add${added ? " is-added" : ""}`} disabled={saving || !!error || (full && !added)} aria-label={`${action} ${row.symbol}`} aria-pressed={added} title={action} onClick={() => onToggle(row.symbol)}><ActionIcon size={13} aria-hidden="true" />{added && !excluding ? "已自选" : action}</button>
        </div>;
      })}
    </div>
    <footer><span>{excluding ? `已排除 ${symbols.length} 个合约` : `${results.length} 个合约`}</span><span>{saving ? "正在保存…" : excluding ? (full ? "已达排除上限" : "") : "自选与 iOS 账号同步"}</span></footer>
  </dialog>, document.body);
}
