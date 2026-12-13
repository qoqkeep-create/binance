import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, LockKeyhole, Settings2 } from "lucide-react";
import { useAccount, usePreference } from "./AccountProvider";
import "./chart-note.css";

const weights = [400, 500, 600, 700] as const;
const colors = ["#00A88F", "#F4A622", "#F05268", "#4185FF", "#A875F5"];
type Note = { text: string; color: string | null; weight: typeof weights[number] };
const initial: Note = { text: "", color: null, weight: 400 };
function isNote(value: unknown): value is Note {
  const note = value as Note | null;
  return typeof note?.text === "string" && weights.includes(note.weight)
    && (note.color === null || (typeof note.color === "string" && /^#[a-f0-9]{6}$/i.test(note.color)));
}

export default function ChartNote() {
  const { syncStatus, hydrating, authPending, retrySync, flushPreferences } = useAccount();
  const [saved, setSaved] = usePreference("chartNote", initial, isNote);
  const [draft, setDraft] = useState<Partial<Note>>({});
  const [submitted, setSubmitted] = useState(false);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const note = { ...saved, ...draft };
  const dirty = note.text !== saved.text || note.color !== saved.color || note.weight !== saved.weight;
  const failed = syncStatus === "error";
  const saving = submitted && syncStatus === "syncing";
  const disabled = hydrating || authPending || saving || (!dirty && !failed);

  useEffect(() => {
    if (syncStatus === "saved") setSubmitted(false);
  }, [syncStatus]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  function save() {
    if (disabled) return;
    setOpen(false);
    setSubmitted(true);
    if (dirty) {
      setSaved(note);
      setDraft({});
    }
    if (failed) retrySync();
    else flushPreferences();
  }

  const label = saving ? "保存中" : failed && !dirty ? "重试" : !dirty && saved.text ? "已保存" : "保存";
  return <div className="chart-note" role="group" aria-label="个人文字" ref={root}
    onKeyDown={(event) => {
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (event.key === "Escape" && open) {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
    <LockKeyhole size={13} aria-hidden="true" />
    <input className="chart-note-text" type="text" aria-label="个人文字内容" autoComplete="off" spellCheck={false}
      placeholder="写下一句话，仅自己可见" disabled={hydrating || authPending}
      style={{ color: note.color ?? "var(--text)", fontWeight: note.weight }}
      value={note.text} maxLength={256}
      onChange={(event) => setDraft({ ...draft, text: event.currentTarget.value.replace(/[\p{Cc}\p{Cs}\u2028\u2029]/gu, "") })}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) {
          event.preventDefault();
          save();
        }
      }} />
    <button ref={trigger} className="chart-note-settings" type="button" aria-label="个人文字设置" title="文字颜色和粗细"
      aria-expanded={open} aria-controls={open ? "chart-note-options" : undefined} onClick={() => setOpen(!open)}>
      <Settings2 size={15} aria-hidden="true" />
    </button>
    <button className="chart-note-save" type="button" onClick={save} disabled={disabled}
      data-failed={failed} aria-live="polite" title={failed ? "个人设置同步失败，点击重试" : "保存个人文字和样式（Enter）"}>
      {saving ? <LoaderCircle size={13} className="spin" /> : label === "已保存" && <Check size={13} />}
      {label}
    </button>
    {open && <div id="chart-note-options" className="chart-note-options" role="group" aria-label="个人文字样式">
      <div className="chart-note-heading">
        <strong>文字样式</strong>
        <button type="button" onClick={() => setDraft({ ...draft, color: null, weight: 400 })}>恢复默认</button>
      </div>
      <span>字体颜色</span>
      <div className="chart-note-colors">
        <button type="button" aria-pressed={note.color === null} onClick={() => setDraft({ ...draft, color: null })}>自动</button>
        {colors.map((color) => <button key={color} type="button" aria-label={`字体颜色 ${color}`}
          className="chart-note-swatch" style={{ backgroundColor: color }} aria-pressed={note.color === color}
          onClick={() => setDraft({ ...draft, color })} />)}
        <input type="color" aria-label="自定义字体颜色" title="自定义颜色" value={note.color ?? "#00A88F"}
          onChange={(event) => setDraft({ ...draft, color: event.currentTarget.value.toUpperCase() })} />
      </div>
      <span>字体粗细</span>
      <div className="chart-note-weights">
        {weights.map((weight, i) => <button type="button" key={weight} style={{ fontWeight: weight }}
          aria-pressed={weight === note.weight} onClick={() => setDraft({ ...draft, weight })}>
          {["常规", "中等", "半粗", "粗体"][i]}
        </button>)}
      </div>
      <div className="chart-note-footer">
        <span>仅自己可见</span>
        <button type="button" disabled={disabled} onClick={save}>保存设置</button>
      </div>
    </div>}
  </div>;
}
