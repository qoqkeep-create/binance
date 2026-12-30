import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, LoaderCircle, Search, Star, X } from "lucide-react";
import type { MarketRow } from "./lib/binance";
import "./market-watchlist.css";

type Contract = Pick<MarketRow, "symbol" | "baseAsset" | "rank" | "profile">;

export default function MarketWatchlistDialog({ equity = false, markets, symbols, loading, saving, error, onToggle, onSelect, onRetry, onReload, onClose }: {
  equity?: boolean;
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
  const saved = useMemo(() => new Set(symbols), [symbols]);
  const normalized = query.trim().replace(/\//g, "").toUpperCase();
  const results = useMemo(() => {
    const filtered = markets.filter(row =>
      row.symbol.includes(normalized) || (equity && (
        (row.symbol === "STXXUSDT" && normalized === "STXUSDT") ||
        row.profile?.name.toUpperCase().includes(normalized) || row.profile?.category.toUpperCase().includes(normalized)
      )));
    const added: Contract[] = [];
    const others: Contract[] = [];
    for (const row of filtered) {
      if (saved.has(row.symbol)) added.push(row);
      else others.push(row);
    }
    return [...added, ...others];
  }, [equity, markets, normalized, saved]);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    searchRef.current?.focus();
    return () => dialog?.close();
  }, []);

  return createPortal(<dialog ref={dialogRef} className="market-watchlist-dialog market-favorites-dialog" aria-labelledby="market-watchlist-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }}>
    <header><h2 id="market-watchlist-title"><Star size={17} aria-hidden="true" />添加自选</h2><button type="button" className="icon-btn" aria-label="关闭添加自选" onClick={onClose}><X size={18} /></button></header>
    <div className="watchlist-search"><Search size={17} aria-hidden="true" /><input ref={searchRef} value={query} maxLength={80} placeholder={equity ? "搜索合约、名称或类别" : "搜索币种，例如 BTC"} aria-label={equity ? "搜索美股永续合约" : "搜索自选币种"} autoComplete="off" spellCheck={false} onChange={(event) => setQuery(event.target.value.replace(/\p{C}/gu, ""))} />{query && <button type="button" className="icon-btn" aria-label={equity ? "清除合约搜索" : "清除币种搜索"} onClick={() => { setQuery(""); searchRef.current?.focus(); }}><X size={15} /></button>}</div>
    {error && <div className="watchlist-error" role="alert"><span>{error}</span><button type="button" disabled={saving || loading} onClick={onRetry}>重试</button>{onReload && <button type="button" disabled={saving || loading} onClick={onReload}>重新读取</button>}</div>}
    <div className="watchlist-results" aria-label={equity ? "合约搜索结果" : "币种搜索结果"} aria-busy={loading}>
      {loading && <p className="watchlist-empty" role="status"><LoaderCircle size={16} className="spin" />{equity ? "正在读取合约…" : "正在读取币种…"}</p>}
      {!loading && results.length === 0 && <p className="watchlist-empty">{markets.length ? (equity ? "未找到相关合约" : "未找到相关币种") : "行情目录暂时不可用，请关闭后重试行情加载"}</p>}
      {!loading && results.map((row) => {
        const added = saved.has(row.symbol);
        const action = added ? "取消自选" : "加自选";
        const label = row.rank ? `市值 #${row.rank}` : row.profile?.category;
        const contract = <><strong>{row.baseAsset}<small>/USDT</small></strong>
          {equity && row.profile && <span className="watchlist-issuer" title={row.profile.name}>{row.profile.name}</span>}
          <span>{equity ? label : "永续合约"}</span></>;
        return <div className="watchlist-result" key={row.symbol}>
          {onSelect ? <button type="button" className="watchlist-result-symbol" aria-label={`查看 ${row.symbol} K 线`} onClick={() => onSelect(row.symbol)}>{contract}</button>
            : <div className="watchlist-result-symbol">{contract}</div>}
          <button
            type="button"
            className={`watchlist-add${added ? " is-added" : ""}`}
            disabled={saving || !!error}
            aria-label={`${action} ${row.symbol}`}
            aria-pressed={added}
            title={action}
            onClick={() => onToggle(row.symbol)}
          >
            {added ? (
              <>
                <Check size={13} className="watchlist-add-idle" aria-hidden="true" />
                <X size={13} className="watchlist-add-hover" aria-hidden="true" />
                <span className="watchlist-add-idle">已加自选</span>
                <span className="watchlist-add-hover">取消自选</span>
              </>
            ) : (
              <>
                <Star size={13} aria-hidden="true" />
                <span>{action}</span>
              </>
            )}
          </button>
        </div>;
      })}
    </div>
    <footer><span>{results.length} 个合约</span><span>{saving ? "正在保存…" : equity ? "市值前 30 + 精选公司和 ETF" : "自选与 iOS 账号同步"}</span></footer>
  </dialog>, document.body);
}
