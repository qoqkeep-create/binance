import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import KlineChart from "./KlineChart";
import { isChartInterval } from "./lib/analysisIndicators";
import { allArchiveSignals, archiveSymbol, fetchSignalArchive, type ArchiveFilters, type ArchivePage } from "./lib/signalArchive";
import { signalRule, SIGNAL_TYPES, signalIntervals, SIGNAL_INTERVAL_LABEL, signalIdentity, signalPeriodLabel, signalRowToMarker, type SignalRow } from "./lib/signals";
import "./signal-archive.css";

const statusNames = { pending: "等待扫描", running: "扫描中", completed: "扫描完成" };
const dateOptions = { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" } as const;
const date = new Intl.DateTimeFormat("zh-CN", dateOptions);
const datetime = new Intl.DateTimeFormat("zh-CN", { ...dateOptions, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const emptyCursors: (string | null)[] = [null];

export default function SignalArchive({ theme, navigation, signalType, onTypeChange }: { signalType: string; onTypeChange: (kind: string) => void; theme: "light" | "dark"; navigation: ReactNode }) {
  const periods = signalIntervals(signalType);
  const initial = periods.length === 1 ? { ...allArchiveSignals, interval: periods[0] } : allArchiveSignals;
  const [filters, setFilters] = useState<ArchiveFilters>(initial);
  const [draft, setDraft] = useState<ArchiveFilters>(initial);
  const [inputError, setInputError] = useState("");
  const [cursors, setCursors] = useState(emptyCursors);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<ArchivePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<SignalRow | null>(null);
  const firstPage = useRef<ArchivePage | null>(null);
  const lastButton = useRef<HTMLButtonElement | null>(null);
  const goBack = useRef<HTMLButtonElement | null>(null);
  const cursor = cursors[cursors.length - 1];

  useEffect(() => {
    // Only later pages carry the server's snapshot cursor. Going back to page one
    // must show its original snapshot even if the archive has grown meanwhile.
    if (!cursor && firstPage.current) {
      setPage(firstPage.current);
      setLoading(false);
      return;
    }
    const request = new AbortController();
    fetchSignalArchive(filters, cursor, request.signal, signalType)
      .then((result) => {
        if (request.signal.aborted) return;
        if (!cursor) firstPage.current = result;
        setPage(result);
      })
      .catch((cause: unknown) => { if (!request.signal.aborted) setError(cause instanceof Error ? cause.message : "读取历史信号失败"); })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [filters, cursor, attempt, signalType]);

  useEffect(() => {
    if (selected) goBack.current?.focus();
    else lastButton.current?.focus({ preventScroll: true });
  }, [selected]);

  function startRead() {
    setSelected(null);
    setLoading(true);
    setError("");
    setPage(null);
  }
  function applyFilters(event: FormEvent) {
    event.preventDefault();
    try {
      const normalized = { ...draft, symbol: archiveSymbol(draft.symbol) };
      setInputError("");
      setDraft(normalized);
      firstPage.current = null;
      startRead();
      setFilters(normalized);
      setCursors(emptyCursors);
    } catch (cause) {
      setInputError(cause instanceof Error ? cause.message : "币种格式有误");
    }
  }
  function refresh() {
    firstPage.current = null;
    startRead();
    setCursors(emptyCursors);
    setAttempt((n) => n + 1);
  }

  const progress = page?.progress;
  const markers = useMemo(() => selected ? [signalRowToMarker(selected)] : [], [selected]);
  return <>
    <aside className="signal-rail">
      <div className="signal-rail-head"><h2>历史信号</h2></div>
      {navigation}
      <form className="signal-archive-filters" onSubmit={applyFilters}>
        <label>信号类型<select value={signalType} onChange={(event) => onTypeChange(event.target.value)}>
          {SIGNAL_TYPES.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
        </select></label>
        <label>币种<input value={draft.symbol} maxLength={40} autoComplete="off" spellCheck={false} placeholder="全部币种"
          onChange={(event) => { setDraft({ ...draft, symbol: event.target.value }); setInputError(""); }} /></label>
        <label><span id="archive-interval-label">周期</span><select aria-labelledby="archive-interval-label" value={draft.interval} onChange={(event) => setDraft({ ...draft, interval: event.target.value })}>
          {periods.length > 1 && <option value="">全部周期</option>}{periods.map((interval) => <option key={interval} value={interval}>{SIGNAL_INTERVAL_LABEL[interval]}</option>)}
        </select></label>
        <label><span id="archive-direction-label">方向</span><select aria-labelledby="archive-direction-label" value={draft.direction} onChange={(event) => setDraft({ ...draft, direction: event.target.value })}>
          <option value="">全部方向</option><option value="long">多头</option><option value="short">空头</option>
        </select></label>
        {inputError && <p role="alert" className="signal-archive-error">{inputError}</p>}
        <button type="submit" className="signal-verify-go">应用筛选</button>
      </form>
      {progress && <section className="signal-archive-progress" aria-label="全市场归档进度">
        <h3>一次性历史扫描 <span>{statusNames[progress.status]}</span></h3>
        <dl>
          <dt>币种与周期组合</dt><dd>{progress.completed_series.toLocaleString()} / {progress.total_series.toLocaleString()}</dd>
          <dt>全市场已归档</dt><dd>{progress.matched_signals.toLocaleString()} 条</dd>
          {progress.covered_from_ms && progress.covered_to_ms && <><dt>已扫描 K 线跨度</dt><dd>{date.format(progress.covered_from_ms)} – {date.format(progress.covered_to_ms)}</dd></>}
        </dl>
      </section>}
    </aside>
    <main className="signal-main signal-archive-main" aria-label={selected ? "历史信号图表" : "全市场历史结果"}>
      <section className="signal-archive-results" hidden={!!selected}>
        <header className="signal-archive-heading">
          <div><h2>全市场历史信号</h2><p>{signalRule(signalType).name} · 按触发时间倒序</p></div>
          <button type="button" className="signal-archive-control" disabled={loading} onClick={refresh} aria-label="刷新历史结果"><RefreshCw size={14} aria-hidden="true" />刷新</button>
        </header>
        {loading && <p className="signal-archive-status" role="status">正在读取历史信号…</p>}
        {error && <div role="alert" className="signal-archive-status signal-archive-error">{error}<button type="button" className="signal-archive-control" onClick={() => { startRead(); setAttempt((n) => n + 1); }}>重试</button></div>}
        {page && (page.items.length ? <>
          <div className="signal-archive-columns" aria-hidden="true"><span>合约 / 信号</span><span>周期</span><span>方向</span><span>触发时间（北京时间）</span></div>
          <ul className="signal-archive-list" aria-label="历史信号列表">
            {page.items.map((row) => <li key={signalIdentity(row)}><button type="button" onClick={(event) => { lastButton.current = event.currentTarget; setSelected(row); }}>
              <span className="signal-archive-contract"><strong>{row.symbol.replace(/USDT$/, "")}<small>/USDT</small></strong><small>{row.name}</small></span>
              <span className={`signal-interval-badge interval-${row.interval}`}>{signalPeriodLabel(row)}</span><span>{row.direction === "long" ? "多头" : "空头"}</span>
              <time dateTime={new Date(row.trigger_time).toISOString()}>{datetime.format(row.trigger_time)}</time>
            </button></li>)}
          </ul>
        </> : <p className="signal-archive-status">{progress?.status === "completed" ? "没有符合条件的历史信号" : "当前已扫描的数据中暂无符合条件的历史信号"}</p>)}
        {(page || cursors.length > 1) && <footer className="signal-archive-paging">
          <span>第 {cursors.length} 页{page && ` · 本页 ${page.items.length} 条`}</span>
          <button type="button" className="signal-archive-control" disabled={loading || cursors.length < 2} onClick={() => { startRead(); setCursors(cursors.slice(0, -1)); }}><ChevronLeft size={14} aria-hidden="true" />上一页</button>
          <button type="button" className="signal-archive-control" disabled={loading || !page?.next_cursor} onClick={() => { if (page?.next_cursor) { startRead(); setCursors([...cursors, page.next_cursor]); } }}>下一页<ChevronRight size={14} aria-hidden="true" /></button>
        </footer>}
      </section>
      {selected && isChartInterval(selected.interval) && <>
        <header className="signal-archive-detail"><button type="button" ref={goBack} className="signal-archive-control" onClick={() => setSelected(null)}><ArrowLeft size={14} aria-hidden="true" />返回结果</button>
          <span>历史信号 · {selected.symbol} · {selected.interval} · {datetime.format(selected.trigger_time)} 北京时间</span>
        </header>
        <KlineChart symbol={selected.symbol} signalInterval={selected.interval} theme={theme} showTradeLevels={false} markers={markers} focusTime={markers[0].time} />
      </>}
    </main>
  </>;
}
