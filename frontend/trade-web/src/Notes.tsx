import { useEffect, useRef, useState } from "react";
import { Check, Circle, Trash2 } from "lucide-react";
import "./notes.css";

interface Note {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

const LEGACY_STORAGE_KEY = "orbital.notes.v1";

function notesStorageKey(scope?: string | number | null): string {
  const normalized = scope === undefined || scope === null || String(scope).trim() === "" ? "default" : String(scope).trim();
  return `${LEGACY_STORAGE_KEY}:${normalized}`;
}

function parseNotes(raw: string | null): Note[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is Note =>
        !!n && typeof n.id === "string" && typeof n.text === "string" && typeof n.done === "boolean",
    );
  } catch {
    return [];
  }
}

function loadNotes(storageKey: string): Note[] {
  try {
    const scopedRaw = localStorage.getItem(storageKey);
    if (scopedRaw !== null) return parseNotes(scopedRaw);
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw !== null) {
      const migrated = parseNotes(legacyRaw);
      localStorage.setItem(storageKey, JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return migrated;
    }
    return [];
  } catch {
    return [];
  }
}

function nextId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function NotesPage({ storageScope }: { storageScope?: string | number | null }) {
  const storageKey = notesStorageKey(storageScope);
  const [notes, setNotes] = useState<Note[]>(() => loadNotes(storageKey));
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNotes(loadNotes(storageKey));
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(notes));
    } catch {
      // 存储不可用时仅保留内存状态
    }
  }, [notes, storageKey]);

  const createNote = () => {
    const text = draft.trim();
    if (!text) return;
    setNotes((prev) => [{ id: nextId(), text, done: false, createdAt: Date.now() }, ...prev]);
    setDraft("");
    inputRef.current?.focus();
  };

  const toggleNote = (id: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, done: !n.done } : n)));
  };

  const removeNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const sorted = [...notes].sort(
    (a, b) => Number(a.done) - Number(b.done) || b.createdAt - a.createdAt,
  );

  return (
    <div className="note-page">
      <div className="note-compose">
        <input
          ref={inputRef}
          className="note-input"
          value={draft}
          maxLength={200}
          placeholder="记点什么，回车或点击确认新建…"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") createNote(); }}
        />
        <button className="note-confirm" type="button" onClick={createNote} disabled={!draft.trim()}>确认</button>
      </div>
      <ul className="note-list">
        {sorted.map((note) => (
          <li key={note.id} className={`note-row ${note.done ? "is-done" : ""}`}>
            <button
              className="note-toggle"
              type="button"
              onClick={() => toggleNote(note.id)}
              aria-label={note.done ? "标记为未完成" : "标记为已完成"}
            >
              {note.done ? <Check size={15} /> : <Circle size={15} />}
            </button>
            <span className="note-text">{note.text}</span>
            <button className="note-delete" type="button" onClick={() => removeNote(note.id)} aria-label="删除这条记事"><Trash2 size={14} /></button>
          </li>
        ))}
        {sorted.length === 0 && <li className="note-empty">暂无记事，在上方输入后点击确认新建</li>}
      </ul>
    </div>
  );
}
