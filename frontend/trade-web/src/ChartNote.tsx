import { useEffect, useRef, useState } from "react";
import { Clock3, LoaderCircle, LockKeyhole, Plus, Trash2, X } from "lucide-react";
import { useAccount, usePreference } from "./AccountProvider";
import "./chart-note.css";

const weights = [400, 500, 600, 700] as const;
const colors = ["#00A88F", "#F4A622", "#F05268", "#4185FF", "#A875F5"];
const rotationSeconds = 20;
const maxLength = 256;
type NoteStyle = { color: string | null; weight: typeof weights[number] };
type Note = NoteStyle & { text: string; additional?: string[] };
const defaults: NoteStyle = { color: null, weight: 400 };
const initial: Note = { ...defaults, text: "" };
function isNote(value: unknown): value is Note {
  const note = value as Note | null;
  return typeof note?.text === "string" && weights.includes(note.weight)
    && (note.additional === undefined || (Array.isArray(note.additional) && note.additional.every(line => typeof line === "string")))
    && (note.color === null || (typeof note.color === "string" && /^#[a-f0-9]{6}$/i.test(note.color)));
}

function textStyle({ color, weight }: NoteStyle) {
  return { color: color ?? "var(--text)", fontWeight: weight };
}

function NoteRotation({ lines, style }: { lines: string[]; style: NoteStyle }) {
  const count = lines.length;
  // Keep the random starting line separate from the number of animated transitions.
  const [startIndex] = useState(() => Math.floor(Math.random() * count));
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (count < 2) return;
    const timer = window.setInterval(() => setStep(current => current + 1), rotationSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [count]);

  const index = (startIndex + step) % count;
  return <>
    <span className="chart-note-text" title={lines[index]} style={textStyle(style)}>
      <span className="chart-note-track" key={step}>
        {step > 0 && <span aria-hidden>{lines[(index + count - 1) % count]}</span>}
        <span>{lines[index]}</span>
      </span>
    </span>
    {count > 1 && <span className="chart-note-count">{index + 1} / {count}</span>}
  </>;
}

type EditorProps = { note: Note; onClose: () => void; onSave: (note: Note) => void };
function NoteEditor({ note, onClose, onSave }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState([note.text, ...(note.additional ?? [])]);
  const [active, setActive] = useState(0);
  const [style, setStyle] = useState<NoteStyle>({ color: note.color, weight: note.weight });
  const entries = lines.map(line => line.trim()).filter(Boolean);
  const [text = "", ...additional] = entries;
  const preview = lines[active]?.trim() || text || "在这里预览文字样式";
  const tooLong = entries.some(line => Array.from(line).length > maxLength);

  useEffect(() => { dialog.current?.showModal(); }, []);

  function focusLine(index: number) {
    requestAnimationFrame(() => list.current?.querySelectorAll("input")[index]?.focus());
  }

  function addLine(index: number) {
    setLines([...lines.slice(0, index), "", ...lines.slice(index)]);
    focusLine(index);
  }

  function removeLine(index: number) {
    setLines(lines.length === 1 ? [""] : lines.filter((_, i) => i !== index));
    focusLine(Math.max(0, index - 1));
  }

  function save() {
    if (tooLong) return;
    onSave(additional.length ? { ...style, text, additional } : { ...style, text });
    dialog.current?.close();
  }

  return <dialog className="chart-note-dialog" ref={dialog} aria-labelledby="chart-note-title" onClose={onClose}
    onKeyDown={event => event.stopPropagation()}>
    <header>
      <h2 id="chart-note-title">文字记录</h2>
      <span><LockKeyhole size={12} />仅自己可见</span>
      <button type="button" aria-label="关闭文字记录" onClick={() => dialog.current?.close()}><X size={18} /></button>
    </header>
    <section>
      <div className="chart-note-heading">
        <strong>轮播内容</strong>
        <span><Clock3 size={13} />每 {rotationSeconds} 秒切换</span>
      </div>
      <div className="chart-note-list" ref={list}>
        {lines.map((line, i) => {
          const invalid = Array.from(line.trim()).length > maxLength;
          return <div className="chart-note-row" key={i}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <input type="text" aria-label={`第 ${i + 1} 条文字`} aria-invalid={invalid} autoComplete="off" spellCheck={false}
              placeholder="输入文字，回车添加下一条" value={line} onFocus={() => setActive(i)}
              onChange={event => {
                const value = event.currentTarget.value.replace(/[\p{Cc}\p{Cs}\u2028\u2029]/gu, "");
                setLines(lines.map((item, j) => i === j ? value : item));
              }}
              onKeyDown={event => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return;
                event.preventDefault();
                addLine(i + 1);
              }} />
            <button type="button" aria-label={`删除第 ${i + 1} 条文字`} title="删除" onClick={() => removeLine(i)}>
              <Trash2 size={15} />
            </button>
          </div>;
        })}
      </div>
      <div className="chart-note-add-row">
        <button type="button" onClick={() => addLine(lines.length)}><Plus size={15} />添加一条</button>
        {tooLong && <span role="alert">每条最多 {maxLength} 个字符</span>}
      </div>
      <div className="chart-note-options" role="group" aria-label="统一文字样式">
        <div className="chart-note-heading">
          <strong>文字样式</strong>
          <button type="button" onClick={() => setStyle(defaults)}>恢复默认</button>
        </div>
        <div className="chart-note-preview" style={textStyle(style)}>{preview}</div>
        <div className="chart-note-option">
          <span>字体颜色</span>
          <div className="chart-note-colors">
            <button type="button" aria-pressed={style.color === null} onClick={() => setStyle({ ...style, color: null })}>自动</button>
            {colors.map(color => <button key={color} type="button" aria-label={`字体颜色 ${color}`}
              className="chart-note-swatch" style={{ backgroundColor: color }} aria-pressed={style.color === color}
              onClick={() => setStyle({ ...style, color })} />)}
            <input type="color" aria-label="自定义字体颜色" title="自定义颜色" value={style.color ?? "#00A88F"}
              onChange={event => setStyle({ ...style, color: event.currentTarget.value.toUpperCase() })} />
          </div>
        </div>
        <div className="chart-note-option">
          <span>字体粗细</span>
          <div className="chart-note-weights">
            {weights.map((weight, i) => <button type="button" key={weight} style={{ fontWeight: weight }}
              aria-pressed={weight === style.weight} onClick={() => setStyle({ ...style, weight })}>
              {["常规", "中等", "半粗", "粗体"][i]}
            </button>)}
          </div>
        </div>
      </div>
    </section>
    <footer>
      <span>共 {entries.length} 条</span>
      <button type="button" onClick={() => dialog.current?.close()}>取消</button>
      <button type="button" disabled={tooLong} onClick={save}>保存</button>
    </footer>
  </dialog>;
}

export default function ChartNote() {
  const { syncStatus, hydrating, authPending, retrySync, flushPreferences } = useAccount();
  const [saved, setSaved] = usePreference("chartNote", initial, isNote);
  const [submitted, setSubmitted] = useState(false);
  const [open, setOpen] = useState(false);
  const lines = [saved.text, ...(saved.additional ?? [])].filter(Boolean);
  const failed = submitted && syncStatus === "error";
  const saving = submitted && syncStatus === "syncing";

  useEffect(() => {
    if (syncStatus === "saved") setSubmitted(false);
  }, [syncStatus]);

  function save(note: Note) {
    if (note.text === saved.text && note.color === saved.color && note.weight === saved.weight
      && JSON.stringify(note.additional) === JSON.stringify(saved.additional) && syncStatus !== "error") return;
    setSubmitted(true);
    setSaved(note);
    if (syncStatus === "error") retrySync();
    else flushPreferences();
  }

  return <div className="chart-note" role="group" aria-label="个人文字">
    <LockKeyhole size={13} aria-hidden />
    {lines.length ? <NoteRotation key={JSON.stringify(lines)} lines={lines} style={saved} />
      : <span className="chart-note-placeholder">添加文字记录，仅自己可见</span>}
    {failed && <button className="chart-note-retry" type="button" onClick={retrySync} title="个人文字同步失败">重试</button>}
    <button className="chart-note-add" type="button" aria-label="添加或编辑文字记录" title="添加或编辑文字记录"
      disabled={hydrating || authPending || saving} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
      {saving ? <LoaderCircle size={14} className="spin" /> : <Plus size={17} />}
    </button>
    {open && <NoteEditor note={saved} onClose={() => setOpen(false)} onSave={save} />}
  </div>;
}
