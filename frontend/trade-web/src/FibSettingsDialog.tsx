import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Trash2, X } from "lucide-react";
import {
  cloneFibStyle,
  createDefaultFibStyle,
  FIB_COLOR_SWATCHES,
  normalizeFibStyle,
  type FibExtendMode,
  type FibLineStyle,
  type FibStyleSettings,
  type FibTemplate,
} from "./lib/fibTools";

const TEMPLATES_KEY = "trade-web-fib-templates-v1";

function readTemplates(): FibTemplate[] {
  try {
    const raw = window.localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === "object" && typeof item.id === "string" && typeof item.name === "string")
      .map((item) => ({ id: item.id, name: item.name, style: normalizeFibStyle(item.style) }))
      .slice(0, 20);
  } catch {
    return [];
  }
}

function saveTemplates(templates: FibTemplate[]) {
  try {
    window.localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  } catch { /* ignore storage errors */ }
}

type PopoverState =
  | { kind: "trend"; rect: DOMRect }
  | { kind: "levelStyle"; rect: DOMRect }
  | { kind: "levelWidth"; rect: DOMRect }
  | { kind: "levelColor"; index: number; rect: DOMRect }
  | { kind: "singleColor"; rect: DOMRect };

const LINE_STYLES: { value: FibLineStyle; label: string }[] = [
  { value: "solid", label: "实线" },
  { value: "dashed", label: "虚线" },
  { value: "dotted", label: "点线" },
];
const LINE_WIDTHS = [1, 2, 3, 4];

export default function FibSettingsDialog({
  initialStyle,
  onPreview,
  onConfirm,
  onCancel,
}: {
  initialStyle: FibStyleSettings;
  onPreview: (style: FibStyleSettings) => void;
  onConfirm: (style: FibStyleSettings) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<FibStyleSettings>(() => cloneFibStyle(initialStyle));
  const [levelInputs, setLevelInputs] = useState<string[]>(() => initialStyle.levels.map((l) => String(l.value)));
  const [popover, setPopover] = useState<PopoverState | null>(null);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [templates, setTemplates] = useState<FibTemplate[]>(readTemplates);
  const popoverRef = useRef<HTMLDivElement>(null);

  const update = (next: FibStyleSettings) => {
    setDraft(next);
    onPreview(next);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (popover) setPopover(null);
        else if (templateOpen) setTemplateOpen(false);
        else onCancel();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [popover, templateOpen, onCancel]);

  useEffect(() => {
    if (!popover) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && popoverRef.current?.contains(target)) return;
      setPopover(null);
    };
    window.addEventListener("mousedown", onDown, true);
    return () => window.removeEventListener("mousedown", onDown, true);
  }, [popover]);

  const openPopover = (next: PopoverState) => {
    setTemplateOpen(false);
    setPopover((current) => {
      if (!current) return next;
      if (current.kind === next.kind && (current.kind !== "levelColor" || (next.kind === "levelColor" && current.index === next.index))) {
        return null;
      }
      return next;
    });
  };

  const applyTemplateStyle = (style: FibStyleSettings) => {
    const cloned = cloneFibStyle(style);
    setLevelInputs(cloned.levels.map((l) => String(l.value)));
    update(cloned);
    setTemplateOpen(false);
  };

  const handleSaveTemplate = () => {
    setTemplateOpen(false);
    const name = window.prompt("输入模板名称", `模板 ${templates.length + 1}`)?.trim();
    if (!name) return;
    const entry: FibTemplate = { id: `tpl-${Date.now()}`, name: name.slice(0, 24), style: cloneFibStyle(draft) };
    const next = [...templates, entry].slice(-20);
    setTemplates(next);
    saveTemplates(next);
  };

  const handleDeleteTemplate = (id: string) => {
    const next = templates.filter((item) => item.id !== id);
    setTemplates(next);
    saveTemplates(next);
  };

  const popoverStyle = (rect: DOMRect) => {
    const left = Math.min(window.innerWidth - 206, Math.max(12, rect.left));
    const top = rect.bottom + 6 + 170 > window.innerHeight ? Math.max(12, rect.top - 160) : rect.bottom + 6;
    return { left, top };
  };

  const renderPopover = () => {
    if (!popover) return null;
    if (popover.kind === "trend") {
      return (
        <div ref={popoverRef} className="fib-popover" style={popoverStyle(popover.rect)} onMouseDown={(e) => e.stopPropagation()}>
          <div className="fib-popover-swatches">
            {FIB_COLOR_SWATCHES.map((color) => (
              <button key={color} type="button" className={`fib-popover-swatch ${draft.trendLineColor.toLowerCase() === color.toLowerCase() ? "is-active" : ""}`} style={{ background: color }} onClick={() => update({ ...draft, trendLineColor: color })} aria-label={`趋势线颜色 ${color}`} />
            ))}
          </div>
          <div className="fib-popover-section">
            {LINE_STYLES.map((item) => (
              <button key={item.value} type="button" className={`fib-popover-chip ${draft.trendLineStyle === item.value ? "is-active" : ""}`} onClick={() => update({ ...draft, trendLineStyle: item.value })}>{item.label}</button>
            ))}
          </div>
          <div className="fib-popover-section">
            {LINE_WIDTHS.map((width) => (
              <button key={width} type="button" className={`fib-popover-chip ${draft.trendLineWidth === width ? "is-active" : ""}`} onClick={() => update({ ...draft, trendLineWidth: width })}>{width}px</button>
            ))}
          </div>
          <label className="fib-popover-custom">
            <span>自定义颜色</span>
            <input type="color" value={draft.trendLineColor} onChange={(e) => update({ ...draft, trendLineColor: e.target.value })} />
          </label>
        </div>
      );
    }
    if (popover.kind === "levelStyle") {
      return (
        <div ref={popoverRef} className="fib-popover" style={popoverStyle(popover.rect)} onMouseDown={(e) => e.stopPropagation()}>
          <div className="fib-popover-section">
            {LINE_STYLES.map((item) => (
              <button key={item.value} type="button" className={`fib-popover-chip ${draft.levelLineStyle === item.value ? "is-active" : ""}`} onClick={() => { update({ ...draft, levelLineStyle: item.value }); setPopover(null); }}>{item.label}</button>
            ))}
          </div>
        </div>
      );
    }
    if (popover.kind === "levelWidth") {
      return (
        <div ref={popoverRef} className="fib-popover" style={popoverStyle(popover.rect)} onMouseDown={(e) => e.stopPropagation()}>
          <div className="fib-popover-section">
            {LINE_WIDTHS.map((width) => (
              <button key={width} type="button" className={`fib-popover-chip ${draft.levelLineWidth === width ? "is-active" : ""}`} onClick={() => { update({ ...draft, levelLineWidth: width }); setPopover(null); }}>{width}px</button>
            ))}
          </div>
        </div>
      );
    }
    if (popover.kind === "levelColor") {
      const idx = popover.index;
      const currentColor = draft.levels[idx]?.color ?? "#787B86";
      const setColor = (color: string) => {
        const levels = draft.levels.map((l, i) => (i === idx ? { ...l, color } : l));
        update({ ...draft, useSingleColor: false, levels });
      };
      return (
        <div ref={popoverRef} className="fib-popover" style={popoverStyle(popover.rect)} onMouseDown={(e) => e.stopPropagation()}>
          <div className="fib-popover-swatches">
            {FIB_COLOR_SWATCHES.map((color) => (
              <button key={color} type="button" className={`fib-popover-swatch ${currentColor.toLowerCase() === color.toLowerCase() ? "is-active" : ""}`} style={{ background: color }} onClick={() => { setColor(color); setPopover(null); }} aria-label={`选择颜色 ${color}`} />
            ))}
          </div>
          <label className="fib-popover-custom">
            <span>自定义颜色</span>
            <input type="color" value={currentColor} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
      );
    }
    return (
      <div ref={popoverRef} className="fib-popover" style={popoverStyle(popover.rect)} onMouseDown={(e) => e.stopPropagation()}>
        <div className="fib-popover-section">
          <button type="button" className={`fib-popover-chip ${!draft.useSingleColor ? "is-active" : ""}`} onClick={() => { update({ ...draft, useSingleColor: false }); setPopover(null); }}>
            多色独立配色
          </button>
        </div>
        <div className="fib-popover-swatches">
          {FIB_COLOR_SWATCHES.map((color) => (
            <button key={color} type="button" className={`fib-popover-swatch ${draft.useSingleColor && draft.singleColor.toLowerCase() === color.toLowerCase() ? "is-active" : ""}`} style={{ background: color }} onClick={() => { update({ ...draft, useSingleColor: true, singleColor: color }); setPopover(null); }} aria-label={`统一颜色 ${color}`} />
          ))}
        </div>
        <label className="fib-popover-custom">
          <span>自定义单色</span>
          <input type="color" value={draft.singleColor} onChange={(e) => update({ ...draft, useSingleColor: true, singleColor: e.target.value })} />
        </label>
      </div>
    );
  };

  return createPortal(
    <div className="fib-settings-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="fib-settings-dialog" role="dialog" aria-modal="true" aria-label="斐波那契回撤样式设置" onMouseDown={(e) => e.stopPropagation()}>
        <header className="fib-settings-header">
          <h2>斐波那契回撤</h2>
          <button type="button" className="fib-settings-close" aria-label="关闭斐波那契设置" onClick={onCancel}><X size={18} /></button>
        </header>

        <div className="fib-settings-body">
          <div className="fib-row">
            <label className="fib-row-label">
              <input className="fib-checkbox" type="checkbox" checked={draft.showTrendLine} onChange={(e) => update({ ...draft, showTrendLine: e.target.checked })} />
              <span>趋势线</span>
            </label>
            <div className="fib-row-controls">
              <button type="button" className="fib-combo-btn" aria-label="趋势线样式" onClick={(e) => openPopover({ kind: "trend", rect: e.currentTarget.getBoundingClientRect() })}>
                <span className="fib-swatch-box" style={{ background: draft.trendLineColor }} />
                <span className={`fib-line-preview ${draft.trendLineStyle === "dashed" ? "is-dashed" : draft.trendLineStyle === "dotted" ? "is-dotted" : ""}`} style={{ borderTopWidth: `${draft.trendLineWidth}px` }} />
              </button>
            </div>
          </div>

          <div className="fib-row">
            <span className="fib-row-label">水平线</span>
            <div className="fib-row-controls">
              <button type="button" className="fib-combo-btn is-wide" aria-label="水平线线型" onClick={(e) => openPopover({ kind: "levelStyle", rect: e.currentTarget.getBoundingClientRect() })}>
                <span className={`fib-line-preview ${draft.levelLineStyle === "dashed" ? "is-dashed" : draft.levelLineStyle === "dotted" ? "is-dotted" : ""}`} />
              </button>
              <button type="button" className="fib-combo-btn" aria-label="水平线粗细" onClick={(e) => openPopover({ kind: "levelWidth", rect: e.currentTarget.getBoundingClientRect() })}>
                <span className="fib-line-preview is-short" style={{ borderTopWidth: `${draft.levelLineWidth}px` }} />
              </button>
            </div>
          </div>

          <div className="fib-row">
            <label className="fib-row-label" htmlFor="fib-extend-select">延伸</label>
            <div className="fib-row-controls">
              <select id="fib-extend-select" className="fib-select" value={draft.extendMode} onChange={(e) => update({ ...draft, extendMode: e.target.value as FibExtendMode })}>
                <option value="none">不要扩大</option>
                <option value="left">向左延伸</option>
                <option value="right">向右延伸</option>
                <option value="both">两侧延伸</option>
              </select>
            </div>
          </div>

          <div className="fib-levels-grid">
            {draft.levels.map((level, index) => (
              <div key={level.id} className="fib-level-item">
                <input
                  className="fib-checkbox"
                  type="checkbox"
                  checked={level.enabled}
                  aria-label={`启用分档 ${level.value}`}
                  onChange={(e) => {
                    const levels = draft.levels.map((item, i) => (i === index ? { ...item, enabled: e.target.checked } : item));
                    update({ ...draft, levels });
                  }}
                />
                <input
                  className="fib-level-input"
                  type="text"
                  inputMode="decimal"
                  disabled={!level.enabled}
                  value={levelInputs[index] ?? String(level.value)}
                  aria-label={`分档数值 ${index + 1}`}
                  onChange={(e) => {
                    const text = e.target.value;
                    setLevelInputs((prev) => prev.map((v, i) => (i === index ? text : v)));
                    const parsed = Number(text);
                    if (text.trim() !== "" && Number.isFinite(parsed) && parsed >= -10 && parsed <= 100) {
                      const levels = draft.levels.map((item, i) => (i === index ? { ...item, value: parsed } : item));
                      update({ ...draft, levels });
                    }
                  }}
                  onBlur={() => {
                    setLevelInputs((prev) => prev.map((v, i) => (i === index ? String(draft.levels[index].value) : v)));
                  }}
                />
                <button
                  type="button"
                  className={`fib-swatch-btn ${!level.enabled ? "is-dim" : ""}`}
                  aria-label={`分档 ${level.value} 颜色`}
                  onClick={(e) => openPopover({ kind: "levelColor", index, rect: e.currentTarget.getBoundingClientRect() })}
                >
                  <span className="fib-swatch-box" style={{ background: draft.useSingleColor ? draft.singleColor : level.color }} />
                </button>
              </div>
            ))}
          </div>

          <div className="fib-row" style={{ marginTop: 4 }}>
            <span className="fib-row-label">使用一种颜色</span>
            <div className="fib-row-controls">
              <button
                type="button"
                className="fib-swatch-btn"
                aria-label="使用一种颜色"
                onClick={(e) => openPopover({ kind: "singleColor", rect: e.currentTarget.getBoundingClientRect() })}
              >
                <span className={`fib-swatch-box ${draft.useSingleColor ? "" : "fib-swatch-multi"}`} style={draft.useSingleColor ? { background: draft.singleColor } : undefined} />
              </button>
            </div>
          </div>

          <div className="fib-extra-divider" />

          <div className="fib-row">
            <label className="fib-row-label">
              <input className="fib-checkbox" type="checkbox" checked={draft.showBackground} onChange={(e) => update({ ...draft, showBackground: e.target.checked })} />
              <span>背景填充</span>
            </label>
            <div className="fib-opacity-wrap">
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                disabled={!draft.showBackground}
                value={Math.round(draft.backgroundOpacity * 100)}
                aria-label="背景透明度"
                onChange={(e) => update({ ...draft, backgroundOpacity: Number(e.target.value) / 100 })}
              />
              <span>{Math.round(draft.backgroundOpacity * 100)}%</span>
            </div>
          </div>

          <div className="fib-row">
            <span className="fib-row-label">显示选项</span>
            <div className="fib-inline-toggles">
              <label className="fib-row-label">
                <input className="fib-checkbox" type="checkbox" checked={draft.showPrices} onChange={(e) => update({ ...draft, showPrices: e.target.checked })} />
                <span>价格</span>
              </label>
              <label className="fib-row-label">
                <input className="fib-checkbox" type="checkbox" checked={draft.reverse} onChange={(e) => update({ ...draft, reverse: e.target.checked })} />
                <span>翻转</span>
              </label>
            </div>
          </div>
        </div>

        <footer className="fib-settings-footer">
          <div className="fib-template-wrap">
            <button type="button" className="fib-btn" onClick={() => { setPopover(null); setTemplateOpen((o) => !o); }}>
              <span>模板</span>
              <ChevronDown size={14} />
            </button>
            {templateOpen && (
              <div className="fib-template-menu">
                <button type="button" onClick={() => applyTemplateStyle(createDefaultFibStyle())}>应用默认设置</button>
                <button type="button" onClick={handleSaveTemplate}>另存为模板…</button>
                {templates.length > 0 && <div className="fib-extra-divider" />}
                {templates.map((tpl) => (
                  <div key={tpl.id} className="fib-template-row">
                    <button type="button" onClick={() => applyTemplateStyle(tpl.style)}>{tpl.name}</button>
                    <button type="button" className="fib-template-del" aria-label={`删除模板 ${tpl.name}`} onClick={() => handleDeleteTemplate(tpl.id)}><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="fib-footer-actions">
            <button type="button" className="fib-btn" onClick={onCancel}>取消</button>
            <button type="button" className="fib-btn primary" onClick={() => onConfirm(cloneFibStyle(draft))}>确认</button>
          </div>
        </footer>
      </div>
      {renderPopover()}
    </div>,
    document.body,
  );
}
