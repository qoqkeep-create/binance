import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useAccount } from "./AccountProvider";
import { useMarketData } from "./MarketData";
import { BellRing, ChevronDown, Volume2, VolumeX, X } from "lucide-react";
import { mergeSignalRows, signalCandleKey } from "./lib/chartSignals";
import { priceScaleFormatter } from "./lib/priceFormat";
import { getSignalNotificationConfig } from "./lib/signalConfig";
import type { SignalRow } from "./lib/signals";
import { useSignalChime } from "./useSignalChime";
import { useSignalConfigurations } from "./useSignalDetection";
import "./chart-signal-alerts.css";

const time = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
});
const EMPTY: SignalRow[] = [];
const MAX_AGE = 30 * 60_000;

// Persist one trigger timestamp per Web account and market. Never persist the cards themselves.
const sessionRead = new Map<string, number>();
function readThrough(key: string) {
  const now = Date.now();
  const valid = (value: number) => Number.isSafeInteger(value) && value > 0 && value <= now ? value : 0;
  const fallback = valid(sessionRead.get(key) ?? 0);
  try { return Math.max(fallback, valid(Number(localStorage.getItem(key)))); }
  catch { return fallback; }
}

function markRead(key: string, time: number) {
  if (time <= readThrough(key)) return;
  sessionRead.set(key, time);
  try { localStorage.setItem(key, String(time)); } catch { /* Memory only when storage is disabled. */ }
}

// Separate market inboxes live with this signed-in terminal, across chart and page switches.
type Inboxes = Record<string, SignalRow[]>;
const AlertContext = createContext<[Inboxes, Dispatch<SetStateAction<Inboxes>>] | null>(null);

export function SignalAlertProvider({ children }: { children: ReactNode }) {
  const state = useState<Inboxes>({});
  return <AlertContext.Provider value={state}>{children}</AlertContext.Provider>;
}

// Compare inboxes, not DOM position. A restored card and a promoted card are both
// first in the stack, but only a newly received signal should drop from above.
function useCardTransition(rows: SignalRow[], expanded: boolean) {
  const previous = useRef(rows);
  const [motion, setMotion] = useState<{ head?: SignalRow; enter?: "drop" | "rise"; leaving?: SignalRow }>({});
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = rows;
    const head = rows[0];
    if (before[0] === head) {
      if (expanded) setMotion(current => current.leaving ? { ...current, leaving: undefined } : current);
      return;
    }
    if (head && !before.includes(head)) {
      setMotion({ head, enter: "drop" });
      return;
    }
    const fade = !expanded && (head || before.length === 1) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Keep the last card's alignment until its fade completes.
    setMotion(current => ({ head, enter: head ? "rise" : current.enter, leaving: fade ? before[0] : undefined }));
  }, [rows, expanded]);
  return {
    enter: motion.head === rows[0] ? motion.enter : undefined,
    leaving: motion.leaving,
    finish: () => setMotion(current => ({ ...current, leaving: undefined })),
  };
}

type Props = {
  source: string;
  detected: SignalRow[];
  onOpen: (row: SignalRow, onFocused: () => void) => void;
  monitored?: SignalRow[];
  excluded?: readonly string[];
};

export default function ChartSignalAlerts({ source, detected, onOpen, monitored = EMPTY, excluded }: Props) {
  const { ring, blocked } = useSignalChime();
  const { user } = useAccount();
  const { chartKey } = useMarketData();
  const [configs] = useSignalConfigurations();
  const readKey = `trade-web.chartAlerts.readThrough.${user!.id}.${chartKey}`;
  // The current chart and the monitored intervals arrive independently. Both must see the
  // same entry boundary, even when a newer local hit precedes the first network response.
  const [entryRead] = useState(() => readThrough(readKey));
  const local = useRef({ source, since: 0 });
  const seen = useRef(new Map<string, number>());
  const [inboxes, setInboxes] = useContext(AlertContext)!;
  const alerts = inboxes[chartKey] ?? EMPTY;
  const [expanded, setExpanded] = useState(false);
  const stack = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (document.hidden) return;
    const now = Date.now();
    // An explicit chart change is not another foreground entry.
    if (local.current.source !== source) local.current = { source, since: now };
    const cutoff = Math.max(entryRead + 1, now - MAX_AGE);
    for (const [key, stamp] of seen.current) if (stamp < cutoff) seen.current.delete(key);
    const fresh: SignalRow[] = [];
    function collect(rows: SignalRow[], since: number) {
      for (const row of rows) {
        if (row.trigger_time < since || row.trigger_time > now || excluded?.includes(row.symbol)) continue;
        if (!getSignalNotificationConfig(configs, row.signal_type).web) continue;
        const key = signalCandleKey(row);
        if (seen.current.has(key)) continue;
        seen.current.set(key, row.trigger_time);
        fresh.push(row);
      }
    }
    collect(detected, Math.max(cutoff, local.current.since));
    collect(monitored, cutoff);
    if (!fresh.length) return;
    setInboxes(previous => ({ ...previous, [chartKey]: mergeSignalRows(fresh, previous[chartKey] ?? EMPTY) }));
    if (stack.current) stack.current.scrollTop = 0;
    void ring();
  }, [source, detected, monitored, excluded, configs, entryRead, ring, chartKey, setInboxes]);

  const visible = useMemo(() => alerts.filter(row => !excluded?.includes(row.symbol)), [alerts, excluded]);
  // Only a foreground render can acknowledge delivery. Never advance on an empty poll.
  const newest = visible[0]?.trigger_time;
  useEffect(() => {
    if (!document.hidden && newest !== undefined) markRead(readKey, newest);
  }, [readKey, newest]);

  const count = visible.length;
  const showList = expanded && count > 1;
  const { enter, leaving, finish } = useCardTransition(visible, showList);
  function dismiss(key: string) {
    if (count <= 2) setExpanded(false);
    setInboxes(previous => ({ ...previous, [chartKey]: previous[chartKey].filter(item => signalCandleKey(item) !== key) }));
  }

  function dismissAll() {
    setExpanded(false);
    setInboxes(previous => ({ ...previous, [chartKey]: [] }));
  }

  if (!count && !leaving) return null;
  const displayed = showList ? visible : visible.slice(0, 1);
  if (leaving && !showList) displayed.push(leaving);
  const toggleTitle = showList ? "收起通知" : "展开通知";
  return <div className="chart-alert-stack" role="region" aria-label="新信号提醒" aria-live="polite"
    data-promoted={enter === "rise"} data-expanded={showList} onKeyDown={event => { if (event.key === "Escape") setExpanded(false); }}>
    <div className="chart-alert-list" ref={stack}>
      {!showList && visible.slice(1, 3).map(row =>
        <span key={`peek-${signalCandleKey(row)}`} aria-hidden className="chart-alert-peek" data-direction={row.direction} />
      )}
      {displayed.map((row, index) => {
        const fading = row === leaving;
        const Card = fading ? "div" : "article";
        const first = index === 0 || fading;
        const key = signalCandleKey(row);
        const side = row.direction === "long" ? "做多" : "做空";
        const sound = blocked ? "点击开启并试听提示音" : "试听信号提示音";
        return <Card className="chart-alert" data-direction={row.direction} key={key}
          data-motion={fading ? "fade" : first ? enter : undefined}
          inert={fading} aria-hidden={fading || undefined} onAnimationEnd={fading ? finish : undefined}>
          <button type="button" className="chart-alert-open" title="定位到信号 K 线"
            aria-label={`查看 ${row.symbol} ${row.interval} ${row.name} ${side} 信号 K 线`} onClick={() => {
              setExpanded(false);
              onOpen(row, () => dismiss(key));
            }}>
            <span className="chart-alert-top">
              <BellRing size={15} aria-hidden />
              <strong>{row.symbol}</strong><span>{row.interval}</span><b>{side}</b>
            </span>
            <span className="chart-alert-rule">{row.name}</span>
            <span className="chart-alert-data">
              <span>触发价 {priceScaleFormatter(row.price)}</span>
              <time title="北京时间" dateTime={new Date(row.trigger_time).toISOString()}>{time.format(row.trigger_time)}</time>
            </span>
          </button>
          <div className="chart-alert-actions">
            {first && <button type="button" title={sound} aria-label={sound} onClick={() => void ring(true)}
              className={blocked ? "enable-chime" : undefined}>
              {blocked ? <><VolumeX size={14} /><span>开启声音</span></> : <Volume2 size={16} />}
            </button>}
            <button type="button" title="关闭" aria-label={`关闭 ${row.symbol} ${row.interval} ${row.name} 提醒`}
              onClick={() => dismiss(key)}><X size={17} /></button>
          </div>
        </Card>;
      })}
    </div>
    {count > 1 && <div className="chart-alert-tools">
      <button type="button" className="chart-alert-total" title={toggleTitle}
        aria-expanded={showList} onClick={() => {
          if (stack.current) stack.current.scrollTop = 0;
          setExpanded(!showList);
        }}>
        <span><strong>{count}</strong> 次通知</span>
        <ChevronDown size={14} aria-hidden />
      </button>
      <button type="button" className="chart-alert-clear" onClick={dismissAll}>全部关闭</button>
    </div>}
  </div>;
}
