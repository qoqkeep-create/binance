import { computeStochLevels, layoutStochLabels, syncIndicatorPanes } from "../src/lib/indicatorPanes.js";
import { DEFAULT_INDICATORS } from "../src/lib/indicatorSettings.js";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }

// Like Lightweight Charts, removing the last series drops the pane and shifts subsequent pane indices.
interface SeriesOptions { autoscaleInfoProvider?: () => { priceRange: { minValue: number; maxValue: number } } }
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
select();
console.log("indicator panes: eight combinations, order, removal and remount passed");

// StochRSI level calculation & right-edge label anti-overlap checks.
const sample = [
  { time: 1 as never, value: null },
  { time: 2 as never, value: 92.5 },
  { time: 3 as never, value: 18.2 },
  { time: 4 as never, value: 84.1 },
  { time: 5 as never, value: 18.2 },
  { time: 6 as never, value: 61.75 },
];
const fullLevels = computeStochLevels(sample, null);
assert(fullLevels.high?.value === 92.5 && fullLevels.high.time === (2 as never), "full high must pick highest point");
assert(fullLevels.low?.value === 18.2 && fullLevels.low.time === (5 as never), "tied low must pick the more recent point");
assert(fullLevels.current?.value === 61.75 && fullLevels.current.time === (6 as never), "current must pick latest valid point");

const visibleLevels = computeStochLevels(sample, { from: 3, to: 5 });
assert(visibleLevels.high?.value === 84.1 && visibleLevels.high.time === (4 as never), "visible high must respect visible logical range");
assert(visibleLevels.low?.value === 18.2 && visibleLevels.low.time === (5 as never), "visible low must respect visible logical range");
assert(visibleLevels.current?.value === 61.75, "current must remain latest valid point");

const laid = layoutStochLabels(
  [{ id: "a", targetY: 10 }, { id: "b", targetY: 12 }, { id: "c", targetY: 98 }],
  100,
  16,
  2,
);
assert(laid[0].top >= 2 && laid[1].top >= laid[0].top + 18, "overlapping labels must be separated vertically");
assert(laid[2].top + 16 <= 98, "bottom label must stay inside pane bounds");
