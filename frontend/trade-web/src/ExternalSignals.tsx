import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { fetchExternalSignals, type ExternalSignal } from "./lib/tradeApi";

export function useExternalSignals(active: boolean, attempt: number) {
  const [items, setItems] = useState<ExternalSignal[] | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let timer: number | undefined;
    const refresh = async () => {
      setRefreshing(true);
      try {
        const rows = await fetchExternalSignals(AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]));
        if (controller.signal.aborted) return;
        setItems(rows);
        setError("");
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "外部信号同步失败");
      } finally {
        if (!controller.signal.aborted) {
          setRefreshing(false);
          timer = window.setTimeout(refresh, 30_000);
        }
      }
    };
    void refresh();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [active, attempt]);
  return { items, error, refreshing };
}

export function ExternalSignals({ feed, onOpen, selected, markets }: {
  feed: ReturnType<typeof useExternalSignals>;
  onOpen: (symbol: string) => void;
  selected: string;
  markets: readonly { symbol: string }[];
}) {
  return <div className="signal-market-list external-signals" aria-label="外部信号原文">
    {feed.error && <p className="signal-market-error" role="alert">{feed.error}，可点击右上角刷新</p>}
    {!feed.error && !feed.items?.length && <p className="signal-market-empty" role="status">
      {feed.items ? "最近 3 天暂无外部信号" : "正在同步外部信号…"}
    </p>}
    {feed.items?.map((row) => {
      const canOpen = markets.some(({ symbol }) => symbol === row.symbol);
      const content = <>
        <span className="external-signal-meta">
          <strong>{canOpen ? row.symbol : "暂无对应 K 线"}</strong>
          <time dateTime={row.received_at}>{new Date(row.received_at).toLocaleString("zh-CN", { hour12: false })}</time>
          {canOpen && <ChevronRight size={14} aria-hidden="true" />}
        </span>
        <span className="external-signal-text">{row.raw_text || row.comment || row.title}</span>
      </>;
      return canOpen
        ? <button key={row.id} type="button" className="external-signal" aria-current={selected === row.symbol || undefined}
            title={`查看 ${row.symbol} K 线`} onClick={() => onOpen(row.symbol)}>{content}</button>
        : <article key={row.id} className="external-signal">{content}</article>;
    })}
  </div>;
}
