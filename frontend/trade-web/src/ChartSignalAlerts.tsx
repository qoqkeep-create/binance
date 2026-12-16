import { createContext, useContext, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useMarketData } from "./MarketData";
import { BellRing, Volume2, VolumeX, X } from "lucide-react";
import { signalCandleKey } from "./lib/chartSignals";
import { priceScaleFormatter } from "./lib/priceFormat";
import type { SignalRow } from "./lib/signals";
import { useSignalChime } from "./useSignalChime";
import "./chart-signal-alerts.css";

const time = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
});
const EMPTY: SignalRow[] = [];
const MAX_AGE = 5 * 60_000;

// Separate market inboxes live with this signed-in terminal, across chart and page switches.
type Inboxes = Record<string, SignalRow[]>;
const AlertContext = createContext<[Inboxes, Dispatch<SetStateAction<Inboxes>>] | null>(null);

export function SignalAlertProvider({ children }: { children: ReactNode }) {
  const state = useState<Inboxes>({});
  return <AlertContext.Provider value={state}>{children}</AlertContext.Provider>;
}

type Props = {
  source: string;
  detected: SignalRow[];
  onOpen: (row: SignalRow) => void;
  monitored?: SignalRow[];
  excluded?: readonly string[];
};

export default function ChartSignalAlerts({ source, detected, onOpen, monitored = EMPTY, excluded }: Props) {
  const { ring, blocked } = useSignalChime();
  const [started] = useState(Date.now);
  const local = useRef({ source, since: started });
  const seen = useRef(new Map<string, number>());
  const { chartKey } = useMarketData();
  const [inboxes, setInboxes] = useContext(AlertContext)!;
  const alerts = inboxes[chartKey] ?? EMPTY;
  const stack = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const now = Date.now();
    // Switching symbols/periods and loading history must not replay past candles.
    if (local.current.source !== source) local.current = { source, since: now };
    const cutoff = Math.max(started, now - MAX_AGE);
    for (const [key, stamp] of seen.current) if (stamp < cutoff) seen.current.delete(key);
    const fresh: SignalRow[] = [];
    function collect(rows: SignalRow[], since: number) {
      for (const row of rows) {
        if (row.trigger_time < since || row.trigger_time > now || excluded?.includes(row.symbol)) continue;
        const key = signalCandleKey(row);
        if (seen.current.has(key)) continue;
        seen.current.set(key, row.trigger_time);
        fresh.push(row);
      }
    }
    collect(detected, Math.max(cutoff, local.current.since));
    collect(monitored, cutoff);
    if (!fresh.length) return;
    fresh.sort((a, b) => b.trigger_time - a.trigger_time);
    setInboxes(previous => ({ ...previous, [chartKey]: [...fresh, ...(previous[chartKey] ?? EMPTY)] }));
    if (stack.current) stack.current.scrollTop = 0;
    void ring();
  }, [source, detected, monitored, excluded, started, ring, chartKey, setInboxes]);

  function dismiss(key: string) {
    setInboxes(previous => ({ ...previous, [chartKey]: previous[chartKey].filter(item => signalCandleKey(item) !== key) }));
  }

  const visible = alerts.filter(row => !excluded?.includes(row.symbol));
  if (!visible.length) return null;
  return <div className="chart-alert-stack" role="region" aria-label="新信号提醒" aria-live="polite" ref={stack}>
    {visible.map((row, index) => {
      const key = signalCandleKey(row);
      const side = row.direction === "long" ? "做多" : "做空";
      const sound = blocked ? "点击开启并试听提示音" : "试听信号提示音";
      return <article className="chart-alert" key={key}>
        <button type="button" className="chart-alert-open" title="定位到信号 K 线"
          aria-label={`查看 ${row.symbol} ${row.interval} ${row.name} ${side} 信号 K 线`} onClick={() => onOpen(row)}>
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
          {index === 0 && <button type="button" title={sound} aria-label={sound} onClick={() => void ring(true)}
            className={blocked ? "enable-chime" : undefined}>
            {blocked ? <><VolumeX size={14} />开启声音</> : <Volume2 size={16} />}
          </button>}
          <button type="button" title="关闭" aria-label={`关闭 ${row.symbol} ${row.interval} ${row.name} 提醒`}
            onClick={() => dismiss(key)}><X size={17} /></button>
        </div>
      </article>;
    })}
  </div>;
}
