import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { SUPERTREND_PROFILES, supertrendKey, type IndicatorSettings, type SupertrendFactor, type SupertrendSettings } from "./lib/indicatorSettings";
import { hexToHsv, hexToRgb, hsvToHex, normalizeHex, parseRgbDraft, rgbToHex, type HsvColor } from "./lib/colorFormat";
import "./indicator-settings.css";

type TabKey = "supertrend3" | "supertrend" | "ema" | "boll" | "macd" | "rsi" | "kdj";

const TABS: Array<{ key: TabKey; label: string }> = [
  ...SUPERTREND_PROFILES,
  { key: "ema", label: "EMA" },
  { key: "boll", label: "BOLL" },
  { key: "macd", label: "MACD" },
  { key: "rsi", label: "RSI" },
  { key: "kdj", label: "KDJ" },
];

// 点击区域只落在输入框/颜色块本身，标签文字不参与交互。
function NumberField({ label, value, min = 1, max = 500, decimal = false, onChange }: { label: string; value: number; min?: number; max?: number; decimal?: boolean; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return <div className="ind-field"><span>{label}</span><input type="text" className="ind-number" aria-label={label}
    inputMode={decimal ? "decimal" : "numeric"} autoComplete="off" spellCheck={false}
    value={draft ?? String(value)} onChange={(event) => setDraft(event.target.value)}
    onBlur={() => {
      if (draft === null) return;
      const text = draft.trim();
      const next = Number(text);
      if ((decimal ? /^(?:\d+(?:\.\d*)?|\.\d+)$/ : /^\d+$/).test(text)
          && Number.isFinite(next) && next >= min && next <= max && next !== value) onChange(next);
      setDraft(null);
    }}
    onKeyDown={(event) => {
      if (event.key === "Enter" && !event.nativeEvent.isComposing) event.currentTarget.blur();
    }} /></div>;
}

type ColorFormat = "hex" | "rgb";
type RgbDraft = { r: string; g: string; b: string };
const DEFAULT_HSV: HsvColor = { h: 0, s: 0, v: 0 };

const rgbDraftFrom = (value: string): RgbDraft => {
  const rgb = hexToRgb(value) ?? { r: 0, g: 0, b: 0 };
  return { r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) };
};

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* fall through to the legacy copy path */ }
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "true");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [hexDraft, setHexDraft] = useState(() => normalizeHex(value) ?? "#000000");
  const [rgbDraft, setRgbDraft] = useState<RgbDraft>(() => rgbDraftFrom(value));
  const [error, setError] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [paletteHsv, setPaletteHsv] = useState<HsvColor>(() => hexToHsv(value) ?? DEFAULT_HSV);
  const [pickerPosition, setPickerPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  const currentHex = normalizeHex(value) ?? "#000000";
  const validHex = normalizeHex(hexDraft);
  const validRgb = parseRgbDraft(rgbDraft);
  const draftHex = format === "hex" ? validHex : validRgb ? rgbToHex(validRgb) : null;

  useLayoutEffect(() => {
    if (!open) return;
    const updatePickerPosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const picker = pickerRef.current;
      const margin = 8;
      const gap = 7;
      const width = picker?.offsetWidth || Math.min(252, window.innerWidth * 0.72);
      const height = picker?.offsetHeight || 300;
      const maxLeft = Math.max(margin, window.innerWidth - width - margin);
      const left = Math.min(Math.max(margin, rect.right - width), maxLeft);
      const below = rect.bottom + gap;
      const preferredTop = below + height <= window.innerHeight - margin || rect.top <= height + gap
        ? below
        : Math.max(margin, rect.top - height - gap);
      const top = Math.max(margin, Math.min(preferredTop, window.innerHeight - height - margin));
      setPickerPosition({ top, left });
    };
    updatePickerPosition();
    window.addEventListener("resize", updatePickerPosition);
    window.addEventListener("scroll", updatePickerPosition, true);
    return () => {
      window.removeEventListener("resize", updatePickerPosition);
      window.removeEventListener("scroll", updatePickerPosition, true);
    };
  }, [copyState, error, format, open]);

  function openPicker() {
    setHexDraft(currentHex);
    setRgbDraft(rgbDraftFrom(currentHex));
    setFormat("hex");
    setError("");
    setCopyState("idle");
    setPaletteHsv(hexToHsv(currentHex) ?? DEFAULT_HSV);
    setPickerPosition(null);
    setOpen(true);
  }

  function closePicker() {
    setOpen(false);
    setError("");
    setCopyState("idle");
  }

  function updateHex(next: string) {
    setHexDraft(next);
    const normalized = normalizeHex(next);
    if (normalized) {
      setRgbDraft(rgbDraftFrom(normalized));
      setPaletteHsv(hexToHsv(normalized) ?? DEFAULT_HSV);
    }
    setError("");
    setCopyState("idle");
  }

  function updateRgb(channel: keyof RgbDraft, next: string) {
    const updated = { ...rgbDraft, [channel]: next };
    setRgbDraft(updated);
    const rgb = parseRgbDraft(updated);
    if (rgb) {
      const nextHex = rgbToHex(rgb) ?? hexDraft;
      setHexDraft(nextHex);
      setPaletteHsv(hexToHsv(nextHex) ?? DEFAULT_HSV);
    }
    setError("");
    setCopyState("idle");
  }

  function updatePalette(next: HsvColor) {
    const nextHex = hsvToHex(next);
    setPaletteHsv(next);
    setHexDraft(nextHex);
    setRgbDraft(rgbDraftFrom(nextHex));
    setError("");
    setCopyState("idle");
  }

  function updateSaturationValue(element: HTMLDivElement, clientX: number, clientY: number) {
    const rect = element.getBoundingClientRect();
    const s = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const v = Math.max(0, Math.min(100, (1 - (clientY - rect.top) / rect.height) * 100));
    updatePalette({ ...paletteHsv, s, v });
  }

  async function copyHex() {
    if (!draftHex) {
      setError(format === "hex" ? "请输入 6 位十六进制色值" : "请输入有效的 RGB 色值");
      return;
    }
    setCopyState(await copyText(draftHex) ? "copied" : "failed");
  }

  function confirm() {
    if (!draftHex) {
      setError(format === "hex" ? "请输入 6 位十六进制色值" : "请输入有效的 RGB 色值");
      return;
    }
    onChange(draftHex);
    closePicker();
  }

  return <div className="ind-field ind-color"><span>{label}</span><div className="ind-color-control">
    <button ref={triggerRef} type="button" className="ind-color-trigger" aria-label={`编辑${label}颜色`} aria-expanded={open} onClick={() => open ? closePicker() : openPicker()}><i className="ind-color-swatch" style={{ backgroundColor: currentHex }} aria-hidden="true" /><code>{currentHex}</code></button>
    {open && createPortal(<div ref={pickerRef} className="ind-color-picker" role="dialog" aria-label={`${label}颜色设置`} style={pickerPosition ? { top: pickerPosition.top, left: pickerPosition.left } : { visibility: "hidden" }} onPointerDown={(event) => event.stopPropagation()}>
      <div className="ind-color-palette-surface" role="group" aria-label="颜色色盘">
        <div className="ind-color-sv" style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${paletteHsv.h} 100% 50%))` }} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); updateSaturationValue(event.currentTarget, event.clientX, event.clientY); }} onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) updateSaturationValue(event.currentTarget, event.clientX, event.clientY); }}><i className="ind-color-sv-marker" style={{ left: `${paletteHsv.s}%`, top: `${100 - paletteHsv.v}%` }} aria-hidden="true" /></div>
        <input className="ind-color-hue" type="range" min={0} max={360} step={1} value={paletteHsv.h} aria-label="色相" onChange={(event) => updatePalette({ ...paletteHsv, h: Number(event.target.value) })} />
      </div>
      <div className="ind-color-picker-toolbar"><div className="ind-color-format" role="group" aria-label="颜色格式"><button type="button" className={format === "hex" ? "active" : ""} aria-pressed={format === "hex"} onClick={() => setFormat("hex")}>HEX</button><button type="button" className={format === "rgb" ? "active" : ""} aria-pressed={format === "rgb"} onClick={() => setFormat("rgb")}>RGB</button></div></div>
      {format === "hex" ? <div className="ind-color-value-row"><input type="text" className="ind-color-value" aria-label="十六进制色值" value={hexDraft} inputMode="text" autoComplete="off" spellCheck={false} onChange={(event) => updateHex(event.target.value)} placeholder="#RRGGBB" /><button type="button" className="ind-color-copy" onClick={() => void copyHex()}>{copyState === "copied" ? "已复制" : "复制"}</button></div> : <div className="ind-color-value-row ind-rgb-value-row">{(["r", "g", "b"] as const).map((channel) => <label key={channel}><span>{channel.toUpperCase()}</span><input type="number" min={0} max={255} inputMode="numeric" aria-label={`${channel.toUpperCase()} 色值`} value={rgbDraft[channel]} onChange={(event) => updateRgb(channel, event.target.value)} /></label>)}<button type="button" className="ind-color-copy" onClick={() => void copyHex()}>{copyState === "copied" ? "已复制" : "复制 HEX"}</button></div>}
      {error && <p className="ind-color-error" role="alert">{error}</p>}
      {copyState === "failed" && <p className="ind-color-error" role="status">复制失败，请手动选择色值。</p>}
      <footer className="ind-color-picker-footer"><button type="button" onClick={closePicker}>取消</button><button type="button" className="is-primary" onClick={confirm}>确定</button></footer>
    </div>, document.body)}
  </div></div>;
}

export default function IndicatorSettingsPanel({ settings, selectedSupertrend, onSelectSupertrend, onChange, onClose }: {
  settings: IndicatorSettings;
  selectedSupertrend: SupertrendFactor | null;
  onSelectSupertrend: (factor: SupertrendFactor) => void;
  onChange: (next: IndicatorSettings) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<TabKey>(() => supertrendKey(selectedSupertrend ?? 6));
  useEffect(() => { dialogRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (patch: Partial<IndicatorSettings>) => onChange({ ...settings, ...patch });
  const profile = SUPERTREND_PROFILES.find(({ key }) => key === active);
  const trend = profile ? settings[profile.key] : null;
  const patchTrend = (key: "supertrend3" | "supertrend", patch: Partial<SupertrendSettings>) =>
    set({ [key]: { ...settings[key], ...patch } });

  return <div className="ind-backdrop" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="ind-panel" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
      <header className="ind-panel-heading"><h2 id={titleId}>指标设置</h2><button type="button" className="ind-close" aria-label="关闭指标设置" onClick={onClose}><X size={16} /></button></header>
      <nav className="ind-tabs" aria-label="指标">
        {TABS.map((tab) => <button key={tab.key} type="button" className={`ind-tab ${active === tab.key ? "active" : ""}`} aria-pressed={active === tab.key} onClick={() => {
          setActive(tab.key);
          const nextProfile = SUPERTREND_PROFILES.find(({ key }) => key === tab.key);
          if (nextProfile) onSelectSupertrend(nextProfile.factor);
        }}>{tab.label}</button>)}
      </nav>
      <div className="ind-panel-body">
        {profile && trend && <Fragment key={profile.key}>
          <div className="ind-row">
            <NumberField label="ATR 周期" value={trend.period} onChange={(period) => patchTrend(profile.key, { period })} />
            <NumberField label="倍数" value={trend.multiplier} min={0.5} max={50} decimal onChange={(multiplier) => patchTrend(profile.key, { multiplier })} />
          </div>
          <div className="ind-row">
            <ColorField label="多头线" value={trend.upColor} onChange={(upColor) => patchTrend(profile.key, { upColor })} />
            <ColorField label="空头线" value={trend.downColor} onChange={(downColor) => patchTrend(profile.key, { downColor })} />
          </div>
          <div className="ind-row">
            <ColorField label="多头填充" value={trend.fillUpColor} onChange={(fillUpColor) => patchTrend(profile.key, { fillUpColor })} />
            <ColorField label="空头填充" value={trend.fillDownColor} onChange={(fillDownColor) => patchTrend(profile.key, { fillDownColor })} />
          </div>
          <div className="ind-field ind-opacity"><span>填充透明度 <strong>{Math.round(trend.fillOpacity * 100)}%</strong></span><input type="range" min={0} max={100} aria-label="填充透明度" aria-valuetext={`${Math.round(trend.fillOpacity * 100)}%`} value={Math.round(trend.fillOpacity * 100)} style={{ "--ind-range-progress": `${Math.round(trend.fillOpacity * 100)}%` } as CSSProperties} onChange={(event) => patchTrend(profile.key, { fillOpacity: Number(event.target.value) / 100 })} /></div>
        </Fragment>}
        {active === "ema" && <>
          {(["短期", "中期", "长期"] as const).map((label, index) => <div className="ind-row" key={label}>
            <NumberField label={`${label}周期`} value={settings.ema.periods[index]} onChange={(value) => {
              const periods = [...settings.ema.periods] as [number, number, number];
              periods[index] = value;
              set({ ema: { ...settings.ema, periods } });
            }} />
            <ColorField label="颜色" value={settings.ema.colors[index]} onChange={(value) => {
              const colors = [...settings.ema.colors] as [string, string, string];
              colors[index] = value;
              set({ ema: { ...settings.ema, colors } });
            }} />
          </div>)}
        </>}
        {active === "boll" && <>
          <div className="ind-row">
            <NumberField label="周期" value={settings.boll.period} onChange={(value) => set({ boll: { ...settings.boll, period: value } })} />
            <NumberField label="倍数" value={settings.boll.multiplier} min={0.5} max={50} decimal onChange={(value) => set({ boll: { ...settings.boll, multiplier: value } })} />
          </div>
          <div className="ind-row">
            <ColorField label="上轨" value={settings.boll.upColor} onChange={(value) => set({ boll: { ...settings.boll, upColor: value } })} />
            <ColorField label="中轨" value={settings.boll.midColor} onChange={(value) => set({ boll: { ...settings.boll, midColor: value } })} />
            <ColorField label="下轨" value={settings.boll.lowColor} onChange={(value) => set({ boll: { ...settings.boll, lowColor: value } })} />
          </div>
        </>}
        {active === "macd" && <>
          <div className="ind-row">
            <NumberField label="快线" value={settings.macd.fast} onChange={(value) => set({ macd: { ...settings.macd, fast: value } })} />
            <NumberField label="慢线" value={settings.macd.slow} onChange={(value) => set({ macd: { ...settings.macd, slow: value } })} />
            <NumberField label="信号" value={settings.macd.signal} onChange={(value) => set({ macd: { ...settings.macd, signal: value } })} />
          </div>
          <div className="ind-row">
            <ColorField label="DIF" value={settings.macd.difColor} onChange={(value) => set({ macd: { ...settings.macd, difColor: value } })} />
            <ColorField label="DEA" value={settings.macd.deaColor} onChange={(value) => set({ macd: { ...settings.macd, deaColor: value } })} />
          </div>
          <div className="ind-row">
            <ColorField label="正柱" value={settings.macd.upColor} onChange={(value) => set({ macd: { ...settings.macd, upColor: value } })} />
            <ColorField label="负柱" value={settings.macd.downColor} onChange={(value) => set({ macd: { ...settings.macd, downColor: value } })} />
          </div>
        </>}
        {active === "rsi" && <>
          <div className="ind-row">
            <NumberField label="RSI" value={settings.stoch.rsi} onChange={(value) => set({ stoch: { ...settings.stoch, rsi: value } })} />
            <NumberField label="随机窗口" value={settings.stoch.stoch} onChange={(value) => set({ stoch: { ...settings.stoch, stoch: value } })} />
            <NumberField label="K 平滑" value={settings.stoch.k} onChange={(value) => set({ stoch: { ...settings.stoch, k: value } })} />
            <NumberField label="D 平滑" value={settings.stoch.d} onChange={(value) => set({ stoch: { ...settings.stoch, d: value } })} />
          </div>
          <div className="ind-row">
            <ColorField label="K 线" value={settings.stoch.kColor} onChange={(value) => set({ stoch: { ...settings.stoch, kColor: value } })} />
            <ColorField label="D 线" value={settings.stoch.dColor} onChange={(value) => set({ stoch: { ...settings.stoch, dColor: value } })} />
          </div>
        </>}
        {active === "kdj" && <>
          <div className="ind-row">
            <NumberField label="周期" value={settings.kdj.period} onChange={(value) => set({ kdj: { ...settings.kdj, period: value } })} />
            <NumberField label="K 平滑" value={settings.kdj.k} onChange={(value) => set({ kdj: { ...settings.kdj, k: value } })} />
            <NumberField label="D 平滑" value={settings.kdj.d} onChange={(value) => set({ kdj: { ...settings.kdj, d: value } })} />
          </div>
          <div className="ind-row">
            <ColorField label="K 线" value={settings.kdj.kColor} onChange={(value) => set({ kdj: { ...settings.kdj, kColor: value } })} />
            <ColorField label="D 线" value={settings.kdj.dColor} onChange={(value) => set({ kdj: { ...settings.kdj, dColor: value } })} />
            <ColorField label="J 线" value={settings.kdj.jColor} onChange={(value) => set({ kdj: { ...settings.kdj, jColor: value } })} />
          </div>
        </>}
      </div>
    </div>
  </div>;
}
