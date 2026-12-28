import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleCheck, CircleMinus, Eye, EyeOff, Info, Plus, Triangle, X } from "lucide-react";
import type { Candle } from "./lib/binance";
import { useMarketData } from "./MarketData";
import { intervalSeconds, type ChartInterval } from "./lib/analysisIndicators";
import { detectChartSignals, initialSignalLayers, signalCandleKey, visibleChartSignals, type SignalDisplay, type SignalLayers } from "./lib/chartSignals";
import { chartSupportsRule, SIGNAL_TYPES, signalIntervals, signalRowToMarker, signalsWithinRetentionWindow, type SignalRow } from "./lib/signals";

export type SignalFocusTarget = { row: SignalRow; key: number; onFocused?: () => void };

export interface ChartSignalControls {
  layers: SignalLayers;
  onChange: (id: string, display: SignalDisplay) => void;
}

export interface MainChartSignalControls extends ChartSignalControls {
  onShowRule: (id: string) => void;
  history?: { candles: Candle[]; closedThrough: number; seconds: number };
  collect: (symbol: string, interval: ChartInterval, candles: Candle[], closed: number, tail: boolean) => void;
}

export function SignalChartToggle({ label, shown, onClick }: { label: string; shown: boolean; onClick: () => void }) {
  const title = shown ? "取消在 K 线上显示" : "添加到 K 线";
  const Icon = shown ? X : Plus;
  return <button type="button" className="signal-chart-toggle" title={title} aria-label={title + " " + label}
    aria-pressed={shown} onClick={onClick}><Icon size={15} aria-hidden="true" /></button>;
}

export function SignalLayerButton({ id, name, layers, onChange }: ChartSignalControls & { id: string; name: string }) {
  // Visibility (the chart's eye) is independent of whether this rule is attached.
  const added = layers[id] !== "removed";
  const action = added ? "从 K 线移除" : "添加到 K 线";
  return <button type="button" className="signal-layer-toggle" aria-pressed={added}
    aria-label={name + " · " + action} title={action} onClick={() => onChange(id, added ? "removed" : "visible")}>
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4.5 4v2.5m0 6V15M11.5 1v2.5m0 6V12" />
      <rect x="2.5" y="6.5" width="4" height="6" rx=".75" />
      <rect x="9.5" y="3.5" width="4" height="6" rx=".75" fill="currentColor" />
    </svg>
  </button>;
}

export function SignalLayerNotice({ added }: { added: boolean }) {
  const Icon = added ? CircleCheck : CircleMinus;
  return <div className="signal-layer-notice" data-added={added} role="status" aria-atomic="true">
    <Icon size={17} aria-hidden="true" />{added ? "信号已添加到 K 线" : "信号已从 K 线移除"}
  </div>;
}

export function ChartSignalLegend({ layers, onChange, onShowRule, onOpenStats, onSwitchInterval, interval }: MainChartSignalControls & {
  interval: ChartInterval;
  onOpenStats?: (id: string) => void;
  onSwitchInterval?: (interval: ChartInterval) => void;
}) {
  const attached = SIGNAL_TYPES.filter(({ id }) => layers[id] !== "removed");
  if (!attached.length) return null;
  return <div className="chart-signals" role="group" aria-label="主图信号">
    {attached.map(({ id, color, name }) => {
      const shown = layers[id] === "visible";
      const supported = chartSupportsRule(id, interval);
      const targetInterval = signalIntervals(id)[0] as ChartInterval | undefined;
      const action = (shown ? "隐藏" : "显示") + name;
      return <div key={id} className="chart-signal-row" data-visible={shown} data-supported={supported}>
        <span className="chart-signal-name">
          <span className="chart-signal-icon" style={{ color }} aria-hidden="true">
            <Triangle size={10} fill="currentColor" />
          </span>
          {name}
        </span>
        {!supported && targetInterval && (
          <button
            type="button"
            className="chart-signal-interval-hint"
            title={`当前为 ${interval} 周期，点击切换到 ${targetInterval} 查看${name}`}
            aria-label={`切换到 ${targetInterval} 周期查看${name}`}
            onClick={() => onSwitchInterval?.(targetInterval)}
          >
            仅 {targetInterval === "1d" ? "1D" : targetInterval}
          </button>
        )}
        {supported && onOpenStats && (
          <button
            type="button"
            className="chart-signal-stats-btn"
            aria-label={`${name}统计`}
            title="打开信号统计列表"
            onClick={() => onOpenStats(id)}
          >
            统计
          </button>
        )}
        <button type="button" aria-label={name + "规则说明"} aria-haspopup="dialog" title="信号规则说明"
          onClick={() => onShowRule(id)}><Info size={14} aria-hidden="true" /></button>
        <button type="button" aria-label={action} title={action} aria-pressed={shown}
          onClick={() => onChange(id, shown ? "hidden" : "visible")}>
          {shown ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>
        <button type="button" aria-label={`移除${name}`} title="从主图移除" onClick={() => onChange(id, "removed")}><X size={14} /></button>
      </div>;
    })}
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
export function useChartSignals(symbol: string, interval: string) {
  const { getKlines } = useMarketData();
  const [layers, setLayers] = useState(initialSignalLayers);
  const [overrides, setOverrides] = useState(new Map<string, SignalRow | null>());
  const [recent, setRecent] = useState<SignalRow[]>([]);
  const [notice, setNotice] = useState<{ added: boolean } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const onChange = useCallback((id: string, display: SignalDisplay) => {
    if (layers[id] === display) return;
    if (display === "removed" || layers[id] === "removed") setNotice({ added: display !== "removed" });
    setLayers(previous => ({ ...previous, [id]: display }));
  }, [layers]);
  const setRowVisible = (row: SignalRow, visible: boolean) => {
    if (visible) onChange(row.signal_type, "visible");
    setOverrides(previous => new Map(previous).set(signalCandleKey(row), visible ? row : null));
  };
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const latest = useRef<Snapshot | undefined>(undefined);
  const [prefix, setPrefix] = useState<{ key: string; candles: Candle[] }>();
  const collect = useCallback<MainChartSignalControls["collect"]>((symbol, interval, candles, closed, tail) => {
    if (!candles.length) return;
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
  }, []);

  const current = snapshot?.symbol === symbol && snapshot.interval === interval ? snapshot : undefined;
  const first = current?.candles[0].time;
  const key = `${symbol}/${interval}/${first}`;
  useEffect(() => {
    if (first === undefined) return;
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
  }, [key, symbol, interval, first, getKlines]);

  const history = useMemo(() => current && ({
    candles: prefix?.key === key ? prefix.candles.concat(current.candles) : current.candles,
    closedThrough: current.closedThrough,
    seconds: intervalSeconds[current.interval],
  }), [current, key, prefix]);
  const detected = useMemo(() => {
    if (!current || !history || first === undefined) return [];
    return detectChartSignals(history.candles, current.symbol, current.interval, first, history.closedThrough);
  }, [current, first, history]);

  // Keep recent occurrences from previously viewed charts in this tab's list only.
  // Replace the rescanned window so a corrected candle can retract a previous match.
  useEffect(() => {
    if (!current || first === undefined) return;
    const now = Date.now();
    setRecent(previous => signalsWithinRetentionWindow([
      ...previous.filter(row => row.symbol !== current.symbol || row.interval !== current.interval
        || row.trigger_open_time! < first * 1000 || row.trigger_open_time! > current.closedThrough * 1000),
      ...detected,
    ], now));
  }, [current, first, detected]);

  const visible = useMemo(() => visibleChartSignals(detected, symbol, interval, layers, overrides),
    [detected, symbol, interval, layers, overrides]);
  const markers = useMemo(() => [...visible.values()].map(signalRowToMarker), [visible]);
  return { controls: { layers, onChange, collect, history }, notice, recent, detected, markers, visible, setRowVisible };
}
