import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, LoaderCircle, Search, Star, X } from "lucide-react";
import type { MarketRow } from "./lib/binance";
import "./market-watchlist.css";

export default function MarketWatchlistDialog({ markets, symbols, loading, saving, error, onToggle, onSelect, onRetry, onReload, onClose }: {
  markets: MarketRow[];
  symbols: readonly string[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  onToggle: (symbol: string) => void;
  onSelect: (symbol: string) => void;
  onRetry: () => void;
  onReload: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const favorites = useMemo(() => new Set(symbols), [symbols]);
  const results = useMemo(() => {
    const normalized = query.trim().replace(/\//g, "").toUpperCase();
    return markets.filter((row) => row.symbol.includes(normalized));
  }, [markets, query]);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    searchRef.current?.focus();
    return () => dialog?.close();
  }, []);

  return createPortal(<dialog ref={dialogRef} className="market-watchlist-dialog" aria-labelledby="market-watchlist-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}>
    <header><h2 id="market-watchlist-title"><Star size={17} aria-hidden="true" />添加自选</h2><button type="button" className="icon-btn" aria-label="关闭添加自选" onClick={onClose}><X size={18} /></button></header>
    <div className="watchlist-search"><Search size={17} aria-hidden="true" /><input ref={searchRef} value={query} maxLength={80} placeholder="搜索币种，例如 BTC" aria-label="搜索自选币种" autoComplete="off" spellCheck={false} onChange={(event) => setQuery(event.target.value.replace(/\p{C}/gu, ""))} />{query && <button type="button" className="icon-btn" aria-label="清除币种搜索" onClick={() => { setQuery(""); searchRef.current?.focus(); }}><X size={15} /></button>}</div>
    {error && <div className="watchlist-error" role="alert"><span>{error}</span><button type="button" disabled={saving || loading} onClick={onRetry}>重试</button><button type="button" disabled={saving || loading} onClick={onReload}>重新读取</button></div>}
    <div className="watchlist-results" aria-label="币种搜索结果" aria-busy={loading}>
      {loading && <p className="watchlist-empty" role="status"><LoaderCircle size={16} className="spin" />正在读取自选…</p>}
      {!loading && results.length === 0 && <p className="watchlist-empty">{markets.length ? "未找到相关币种" : "行情目录暂时不可用，请关闭后重试行情加载"}</p>}
      {!loading && results.map((row) => {
        const added = favorites.has(row.symbol);
        return <div className="watchlist-result" key={row.symbol}>
          <button type="button" className="watchlist-result-symbol" aria-label={`查看 ${row.symbol} K 线`} onClick={() => onSelect(row.symbol)}>
            <strong>{row.baseAsset}<small>/USDT</small></strong><span>永续合约</span>
          </button>
          <button type="button" className={`watchlist-add${added ? " is-added" : ""}`} disabled={saving || !!error} aria-label={`${added ? "取消自选" : "加自选"} ${row.symbol}`} aria-pressed={added} title={added ? "点击取消自选" : "添加自选"} onClick={() => onToggle(row.symbol)}>{added ? <Check size={13} aria-hidden="true" /> : <Star size={13} aria-hidden="true" />}{added ? "已自选" : "加自选"}</button>
        </div>;
      })}
    </div>
    <footer><span>{results.length} 个合约</span><span>{saving ? "正在保存…" : "自选与 iOS 账号同步"}</span></footer>
  </dialog>, document.body);
}
