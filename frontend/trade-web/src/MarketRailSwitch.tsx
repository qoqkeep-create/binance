import { Activity, Radio } from "lucide-react";

export type RailMode = "markets" | "signals";

export function MarketRailSwitch({ railMode, setRailMode }: { railMode: RailMode; setRailMode: (mode: RailMode) => void }) {
  return <div className="market-rail-top">
    <div className="market-rail-switch" data-mode={railMode} role="group" aria-label="左侧列表">
      <button type="button" aria-pressed={railMode === "markets"} onClick={() => setRailMode("markets")}><Activity size={14} aria-hidden="true" />行情</button>
      <button type="button" aria-pressed={railMode === "signals"} onClick={() => setRailMode("signals")}><Radio size={14} aria-hidden="true" />信号</button>
    </div>
  </div>;
}
