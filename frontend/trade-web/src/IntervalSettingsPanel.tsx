import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Star, X } from "lucide-react";
import { chartIntervalLabels, chartIntervals, type ChartInterval } from "./lib/analysisIndicators";
import { DEFAULT_FAVORITE_INTERVALS, toggleFavoriteInterval } from "./lib/intervalPreferences";

export default function IntervalSettingsPanel({
  favorites,
  onChange,
  onClose,
}: {
  favorites: readonly ChartInterval[];
  onChange: (next: ChartInterval[]) => void;
  onClose: () => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const activeSet = new Set(favorites);
  const activeIntervals = chartIntervals.filter((item) => activeSet.has(item));
  const candidateIntervals = chartIntervals.filter((item) => !activeSet.has(item));

  function handleToggle(interval: ChartInterval) {
    const { next, error } = toggleFavoriteInterval(favorites, interval);
    setNotice(error);
    if (!error) onChange(next);
  }

  function renderOption(interval: ChartInterval, enabled: boolean) {
    return (
      <button
        key={interval}
        type="button"
        className={`interval-option${enabled ? " is-active" : ""}`}
        aria-pressed={enabled}
        aria-label={`${chartIntervalLabels[interval]}${enabled ? "停用快捷周期" : "启用快捷周期"}`}
        onClick={() => handleToggle(interval)}
      >
        <span>{chartIntervalLabels[interval]}</span>
        <Star size={12} fill={enabled ? "currentColor" : "none"} aria-hidden="true" />
      </button>
    );
  }

  return createPortal(
    <div className="interval-settings-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="interval-settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="时间周期设置"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="interval-settings-header">
          <strong>时间周期</strong>
          <button type="button" className="interval-settings-close" aria-label="关闭" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="interval-settings-body">
          <section className="interval-settings-section">
            <h4>图表周期</h4>
            <div className="interval-settings-grid">
              {activeIntervals.map((interval) => renderOption(interval, true))}
            </div>
          </section>
          <section className="interval-settings-section">
            <h4>备选周期</h4>
            <div className="interval-settings-grid">
              {candidateIntervals.map((interval) => renderOption(interval, false))}
            </div>
          </section>
          {notice && <p className="interval-settings-notice" role="alert">{notice}</p>}
          <button
            type="button"
            className="interval-settings-reset"
            onClick={() => {
              setNotice(null);
              onChange([...DEFAULT_FAVORITE_INTERVALS]);
            }}
          >
            恢复默认周期
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
