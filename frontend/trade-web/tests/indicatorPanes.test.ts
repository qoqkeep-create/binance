import { computeStochLevels, layoutStochLabels, STOCH_BAND_LEVELS, stochBandLabelPositions, syncIndicatorPanes } from "../src/lib/indicatorPanes.js";
import { DEFAULT_INDICATORS } from "../src/lib/indicatorSettings.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }

// Like Lightweight Charts, removing the last series drops the pane and shifts subsequent pane indices.
interface SeriesOptions {
  lastValueVisible?: boolean;
  priceFormat?: {
    type: string;
    formatter?: (price: number) => string;
    tickmarksFormatter?: (prices: number[]) => string[];
  };
  autoscaleInfoProvider?: () => { priceRange: { minValue: number; maxValue: number } };
}
interface Series { getPane(): Pane; options: SeriesOptions }
class Pane {
  series: Series[] = [];
  stretch = 1;
  autoScale = true;
  priceScale(side: string) {
    assert(side === "right", "indicator data uses the right price axis");
    return { setAutoScale: (enabled: boolean) => { this.autoScale = enabled; } };
  }
  paneIndex() { return layout.indexOf(this); }
  setStretchFactor(value: number) { this.stretch = value; }
  getStretchFactor() { return this.stretch; }
}
const layout = [new Pane()];
const main = layout[0];
const priceSeries = { getPane: () => main, options: {} };
main.series.push(priceSeries);
function addPane() {
  const pane = new Pane();
  pane.autoScale = main.autoScale;
  layout.push(pane);
  return pane;
}
function addSeries(_definition: unknown, options: SeriesOptions, paneIndex = 0): Series {
  assert(paneIndex >= 0 && paneIndex <= layout.length, "must not create intervening empty panes");
  if (paneIndex === layout.length) addPane();
  const pane = layout[paneIndex];
  const series = { getPane: () => pane, options };
  pane.series.push(series);
  return series;
}
const chart = {
  panes: () => layout,
  addPane, addSeries, addCustomSeries: addSeries,
  removeSeries(series: Series) {
    const pane = series.getPane();
    const index = pane.series.indexOf(series);
    assert(pane !== main && index >= 0, "only attached indicator series may be removed");
    pane.series.splice(index, 1);
    if (!pane.series.length) layout.splice(pane.paneIndex(), 1);
  },
  swapPanes(a: number, b: number) {
    assert(a > 0 && b > 0 && a < layout.length && b < layout.length, "can only reorder existing indicator panes");
    [layout[a], layout[b]] = [layout[b], layout[a]];
  },
};
const api = chart as unknown as Parameters<typeof syncIndicatorPanes>[0];
const groups: Parameters<typeof syncIndicatorPanes>[1] = {};
const settings = structuredClone(DEFAULT_INDICATORS);
const colors = { upColor: "green", downColor: "red", zeroColor: "gray" };
const indicators = ["macd", "stoch", "kdj"] as const;
type Indicator = typeof indicators[number];

function select(...enabled: Indicator[]) {
  const before = new Map(indicators.filter(id => groups[id]).map(id => [id, Object.values(groups[id]!)]));
  const scales = new Map(layout.map(pane => [pane, pane.autoScale]));
  for (const id of indicators) settings[id].enabled = enabled.includes(id);
  const expected = indicators.filter(id => settings[id].enabled);
  const changed = indicators.some(id => before.has(id) !== settings[id].enabled);
  assert(syncIndicatorPanes(api, groups, settings, colors) === changed, "topology result must reflect actual membership changes");
  assert(layout.length === expected.length + 1, "only enabled indicators may have a pane and separator");
  assert(layout[0] === main && main.series.length === 1 && main.series[0] === priceSeries, "main price pane and series must survive every switch");
  for (const pane of layout) {
    assert(pane.autoScale === (scales.get(pane) ?? true), "new panes must auto-scale and existing panes must retain their price scale mode");
  }
  assert(layout.every(pane => pane.stretch > 0), "every mounted pane must have room to display its series");
  for (const id of indicators) {
    if (!settings[id].enabled) {
      assert(!groups[id], "closed indicator must release its series handles");
      continue;
    }
    const pane = layout[expected.indexOf(id) + 1];
    const series = Object.values(groups[id]!);
    assert(pane.series.length === series.length && series.length === (id === "stoch" ? 2 : 3), "group must own a complete pane");
    const backToFront = id === "macd" ? [groups.macd!.hist, groups.macd!.dea, groups.macd!.dif]
      : id === "kdj" ? [groups.kdj!.j, groups.kdj!.d, groups.kdj!.k] : [groups.stoch!.d, groups.stoch!.k];
    for (const [index, member] of backToFront.entries()) {
      const actual = pane.series[index];
      assert(actual === (member as unknown as Series), "panes and their lines must retain their drawing order");
      if (id !== "macd") {
        const range = actual.options.autoscaleInfoProvider?.().priceRange;
        assert(range?.minValue === 0 && range.maxValue === 100, "each StochRSI and KDJ line must provide the fixed 0–100 price range");
      }
    }
    for (const previous of before.get(id) ?? []) assert(series.includes(previous), "switching another group must preserve the existing series handles");
  }
}

main.priceScale("right").setAutoScale(false);
select();
select("kdj");
layout[1].priceScale("right").setAutoScale(false);
select("kdj", "stoch");
select("kdj", "stoch", "macd");
const firstK = groups.kdj!.k;
select("macd", "stoch");
select("macd");
select("macd", "kdj");
assert(firstK !== groups.kdj!.k, "reopening must mount fresh series after their previous pane was collected");
select("stoch");
layout[1].setStretchFactor(18);
select("stoch");
assert(layout[1].getStretchFactor() === 18, "regular updates must preserve a user's manual pane height");
const stochKSeries = groups.stoch!.k as unknown as Series;
const stochDSeries = groups.stoch!.d as unknown as Series;
assert(stochKSeries.options.lastValueVisible === true, "StochRSI K series must use native right-axis lastValueVisible label like the main price series");
assert(stochDSeries.options.lastValueVisible === false, "StochRSI D series must keep lastValueVisible hidden");
assert(stochKSeries.options.priceFormat?.type === "custom" && stochDSeries.options.priceFormat?.type === "custom", "StochRSI series must suppress default 0/40/80/120 tick marks via custom priceFormat");
assert(stochKSeries.options.priceFormat?.formatter?.(51.334) === "51.33", "StochRSI value formatter must preserve 2-decimal formatting");
const suppressedTicks = stochKSeries.options.priceFormat?.tickmarksFormatter?.([0, 40, 80, 120]);
assert(Array.isArray(suppressedTicks) && suppressedTicks.every((t) => t === ""), "StochRSI default price-axis tick marks must be hidden");
select();
console.log("indicator panes: eight combinations, order, removal and remount passed");

// StochRSI level calculation (current value only) & label layout checks.
const kSample = [
  { time: 1 as never, value: 98.0 },
  { time: 2 as never, value: 80.0 },
  { time: 3 as never, value: 14.0 },
  { time: 4 as never, value: null },
];
const currentLevels = computeStochLevels(kSample);
assert(currentLevels.current?.value === 14.0 && currentLevels.current.time === (3 as never), "current must pick latest valid point");
assert(computeStochLevels([]).current === null, "empty series must yield null current");

const laid = layoutStochLabels(
  [{ id: "a", targetY: 10 }, { id: "b", targetY: 12 }, { id: "c", targetY: 98 }],
  100,
  16,
  2,
  26,
);
assert(laid[0].top >= 26 && laid[1].top >= laid[0].top + 18, "overlapping labels must clear top eye button and separate vertically");
assert(laid[2].top + 16 <= 98, "bottom label must stay inside pane bounds");

assert(STOCH_BAND_LEVELS[0] === 90 && STOCH_BAND_LEVELS[1] === 10, "StochRSI purple band must span 10–90");
const bandLabels = stochBandLabelPositions(12, 78, 56, 90, 12);
assert(bandLabels.length === 2 && bandLabels[0].text === "90.00" && bandLabels[1].text === "10.00", "band labels must render 90.00 and 10.00 in native tick format");
assert(bandLabels[0].x === 10 && bandLabels[1].x === 10, "band labels must align with native right-axis tick text offset");
assert(bandLabels[0].y === 12 && bandLabels[1].y === 78, "band labels must align with 90 and 10 coordinates");
