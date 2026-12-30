import { useEffect, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useTradeApi } from "./TradeModeContext";
import { formatCapitalAmount, type TransferHistoryPage } from "./lib/capitalSweep";
import "./capital-details.css";

const capitalDate = (value: string | null | undefined, dateOnly = false) => {
  if (!value) return "--";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "--";
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", ...(dateOnly ? {} : { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) }).format(date);
};

export function CapitalTransferHistory({ scope = "ordinary" }: { scope?: string }) {
  const tradeApi = useTradeApi();
  const [data, setData] = useState<TransferHistoryPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState("");
  const generation = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    const requestGeneration = ++generation.current;
    const controller = new AbortController();
    activeRequest.current = controller;
    busy.current = true;
    setData(null);
    setNotice("");
    setLoading(true);
    setSyncing(false);
    void tradeApi.transferHistory(1, controller.signal).then((result) => {
      if (requestGeneration === generation.current) setData(result);
    }).catch((error: unknown) => {
      if (requestGeneration === generation.current && !controller.signal.aborted) setNotice(error instanceof Error ? error.message : "读取转账记录失败，请重试。");
    }).finally(() => {
      if (requestGeneration === generation.current) { setLoading(false); busy.current = false; }
    });
    return () => { generation.current++; controller.abort(); activeRequest.current?.abort(); busy.current = false; };
  }, [scope]);

  async function loadPage(page: number) {
    if (busy.current) return;
    busy.current = true;
    const requestGeneration = generation.current;
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setNotice("");
    try {
      const result = await tradeApi.transferHistory(page, controller.signal);
      if (requestGeneration === generation.current) setData(result);
    } catch (error) {
      if (requestGeneration === generation.current && !controller.signal.aborted) setNotice(error instanceof Error ? error.message : "读取转账记录失败，请重试。");
    } finally {
      if (requestGeneration === generation.current) { setLoading(false); busy.current = false; }
    }
  }

  async function sync() {
    if (busy.current) return;
    busy.current = true;
    const requestGeneration = generation.current;
    setSyncing(true);
    setNotice("");
    try {
      const result = await tradeApi.syncTransferHistory();
      if (requestGeneration === generation.current) setData(result);
    } catch (error) {
      if (requestGeneration === generation.current) setNotice(`${error instanceof Error ? error.message : "同步转账记录失败"}。已保存的记录会继续保留。`);
    } finally {
      if (requestGeneration === generation.current) { setSyncing(false); busy.current = false; }
    }
  }

  const negative = /^-/.test(data?.net_amount ?? "");
  const locked = loading || syncing;
  const page = data?.pagination.page ?? 1;
  return <section className="capital-history" aria-label="资金归集记录" aria-busy={locked}>
    <div className="capital-history-summary">
      <div className="capital-history-summary-top"><span>{capitalDate(data?.start_at, true)} 起</span><span className="capital-history-account-type">{data?.account_type === "master" ? "主账户" : data?.account_type === "sub" ? "子账户" : "待同步"}</span></div>
      <div className="capital-history-net"><span>{negative ? "累计净收到" : "累计净转出"}</span><strong>{formatCapitalAmount(data?.net_amount)}<small>USDT</small></strong></div>
      <div className="capital-history-totals"><div><span>累计转出</span><strong>{formatCapitalAmount(data?.outgoing_total)} <small>USDT</small></strong></div><div><span>累计收到</span><strong>{formatCapitalAmount(data?.incoming_total)} <small>USDT</small></strong></div></div>
    </div>
    <div className="capital-history-heading"><div><strong>历史记录</strong><span>共 {data?.pagination.total ?? "--"} 笔 · 北京时间</span></div><button type="button" disabled={locked} onClick={() => void sync()} aria-label="刷新并同步转账记录"><RefreshCw size={14} className={syncing ? "spin" : ""} />{syncing ? "同步中…" : "刷新记录"}</button></div>
    <div className={`capital-history-sync${data?.sync_status === "error" ? " is-error" : ""}`} role="status">{syncing ? "正在同步交易所记录…" : loading ? "正在读取已保存的记录…" : !data ? "记录尚未读取成功。" : data.sync_status === "error" ? "上次同步未完成，当前显示已保存的记录。" : data.last_synced_at ? `上次同步：${capitalDate(data.last_synced_at)}` : "尚未同步，点击刷新记录获取交易所历史。"}</div>
    {notice && <div className="capital-details-notice" role="alert">{notice}{!data && !locked && <button type="button" onClick={() => void loadPage(1)}>重新读取</button>}</div>}
    {data?.records.length ? <div className="capital-history-table-wrap"><table className="capital-history-table"><thead><tr><th>转账路径</th><th>时间 / 渠道</th><th>金额</th></tr></thead><tbody>{data.records.map((row) => <tr key={row.id}><td><span className={`capital-history-route ${row.direction === "outgoing" ? "is-outgoing" : "is-incoming"}`}>{row.direction === "outgoing" ? <ArrowUpRight size={15} /> : <ArrowDownLeft size={15} />}<span>{row.route}</span></span></td><td><time dateTime={row.occurred_at}>{capitalDate(row.occurred_at)}</time><small>{row.channel}</small></td><td><strong>{row.direction === "outgoing" ? "+" : "−"}{formatCapitalAmount(row.amount)} <small>{row.asset}</small></strong><small>{row.direction === "outgoing" ? "转出" : "收到"}</small></td></tr>)}</tbody></table></div> : <div className="capital-history-empty">{loading ? "正在读取记录…" : notice ? "暂时无法读取记录" : "暂无转账记录"}</div>}
    {data && data.pagination.total_pages > 1 && <nav className="capital-history-pagination" aria-label="转账记录分页"><span>第 {page} / {data.pagination.total_pages} 页</span><button type="button" disabled={locked || page <= 1} aria-label="上一页转账记录" onClick={() => void loadPage(page - 1)}><ChevronLeft size={14} />上一页</button><button type="button" disabled={locked || !data.pagination.has_next} aria-label="下一页转账记录" onClick={() => void loadPage(page + 1)}>下一页<ChevronRight size={14} /></button></nav>}
  </section>;
}
