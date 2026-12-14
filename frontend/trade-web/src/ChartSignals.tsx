import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Plus, X } from "lucide-react";
import { getKlines, type Candle } from "./lib/binance";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import { detectChartSignals, type SignalDisplay, type SignalLayers } from "./lib/chartSignals";
import { SIGNAL_TYPES } from "./lib/signals";

export interface ChartSignalControls {
  layers: SignalLayers;
  onChange: (id: string, display: SignalDisplay) => void;
}

export function ChartSignalLegend({ layers, onChange }: ChartSignalControls) {
  const removed = SIGNAL_TYPES.filter(({ id }) => layers[id] === "removed");
  return <div className="chart-signals" role="group" aria-label="主图信号">
    {SIGNAL_TYPES.map(({ id, color, name }) => {
      if (layers[id] === "removed") return null;
      const shown = layers[id] === "visible";
      const action = (shown ? "隐藏" : "显示") + name;
      return <div key={id} className="chart-signal-row" data-visible={shown}>
        <span className="chart-signal-name"><span style={{ color }} aria-hidden="true">▲</span>{name}</span>
        <button type="button" aria-label={action} title={action} aria-pressed={shown}
          onClick={() => onChange(id, shown ? "hidden" : "visible")}>
          {shown ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>
        <button type="button" aria-label={`移除${name}`} title="从主图移除" onClick={() => onChange(id, "removed")}><X size={14} /></button>
      </div>;
    })}
    {removed.length > 0 && <button type="button" className="chart-signal-restore"
      onClick={() => removed.forEach(({ id }) => onChange(id, "visible"))}
      title={removed.map(({ name }) => name).join("、")}><Plus size={13} />恢复信号</button>}
  </div>;
}

interface Snapshot {
  symbol: string;
  interval: ChartInterval;
  candles: Candle[];
  closedThrough: number;
  confirmed: number;
}

const WARMUP = 720; // Same maximum prefix as signal_engine.constants.WARMUP_BARS.
export function useChartSignals(enabled: boolean, symbol: string, interval: ChartInterval) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const latest = useRef<Snapshot | undefined>(undefined);
  const [prefix, setPrefix] = useState<{ key: string; candles: Candle[] }>();
  const collect = useCallback((symbol: string, interval: ChartInterval, candles: Candle[], closed: number, tail: boolean) => {
    if (!enabled || !candles.length) return;
    const width = intervalSeconds[interval];
    const last = candles[candles.length - 1].time;
    const cutoff = Math.max(closed, Math.floor(Date.now() / 1000 / width) * width - width);
    const closedThrough = Math.min(last, cutoff);
    const old = latest.current;
    // A delayed final exchange update may arrive after the wall-clock boundary.
    if (old?.symbol === symbol && old.interval === interval && old.closedThrough === closedThrough && old.confirmed === closed
        && old.candles[0].time === candles[0].time && (tail || old.candles === candles)) return;
    latest.current = { symbol, interval, candles, closedThrough, confirmed: closed };
    setSnapshot(latest.current);
  }, [enabled]);

  const current = snapshot?.symbol === symbol && snapshot.interval === interval ? snapshot : undefined;
  const first = current?.candles[0].time;
  const key = `${symbol}/${interval}/${first}`;
  useEffect(() => {
    if (!enabled || first === undefined) return;
    const request = new AbortController();
    // Fetch the seed separately so it never shifts the viewport or blocks the first chart paint.
    const timer = setTimeout(() => {
      getKlines(symbol, interval, WARMUP, AbortSignal.any([request.signal, AbortSignal.timeout(12000)]), first * 1000)
        .then(rows => {
          if (!request.signal.aborted) setPrefix({ key, candles: rows.filter(row => row.time < first) });
        })
        .catch(() => { /* The visible candles can still seed their own indicators. */ });
    }, 120);
    return () => { clearTimeout(timer); request.abort(); };
  }, [enabled, key, symbol, interval, first]);

  const groups = useMemo(() => {
    if (!current || first === undefined) return {};
    const rows = prefix?.key === key ? prefix.candles.concat(current.candles) : current.candles;
    return detectChartSignals(rows, intervalSeconds[interval], first, current.closedThrough);
  }, [current, first, interval, key, prefix]);
  return { groups, collect };
}
