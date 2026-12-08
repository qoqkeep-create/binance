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

// StochRSI level calculation (high since latest golden cross, low since latest death cross) & label layout checks.
const kSample = [
  { time: 1 as never, value: 98.0 }, // early high before later crosses
  { time: 2 as never, value: 80.0 },
  { time: 3 as never, value: 30.0 }, // death cross (k drops below d)
  { time: 4 as never, value: 12.5 }, // low after death cross #1
  { time: 5 as never, value: 45.0 }, // golden cross #1 (k rises above d)
  { time: 6 as never, value: 78.0 }, // high after golden cross #1
  { time: 7 as never, value: 40.0 }, // death cross #2
  { time: 8 as never, value: 0.6 },  // low after latest death cross
  { time: 9 as never, value: 14.0 }, // golden cross #2 (latest golden cross)
];
const dSample = [
  { time: 1 as never, value: 90.0 },
  { time: 2 as never, value: 85.0 },
  { time: 3 as never, value: 50.0 },
  { time: 4 as never, value: 25.0 },
  { time: 5 as never, value: 35.0 },
  { time: 6 as never, value: 65.0 },
  { time: 7 as never, value: 55.0 },
  { time: 8 as never, value: 10.0 },
  { time: 9 as never, value: 8.0 },
];
const crossLevels = computeStochLevels(kSample, dSample);
assert(crossLevels.high?.value === 14.0 && crossLevels.high.time === (9 as never), "high must come from latest golden cross onward");
assert(crossLevels.low?.value === 0.6 && crossLevels.low.time === (8 as never), "low must come from latest death cross onward");
assert(crossLevels.current?.value === 14.0 && crossLevels.current.time === (9 as never), "current must pick latest valid point");

// Before golden cross #2 (at index 7..8), high should be 78.0 (after golden cross #1, not the ancient 98.0)
const beforeSecondGolden = computeStochLevels(kSample.slice(0, 8), dSample.slice(0, 8));
assert(beforeSecondGolden.high?.value === 78.0 && beforeSecondGolden.high.time === (6 as never), "high must ignore peaks before latest golden cross");
assert(beforeSecondGolden.low?.value === 0.6 && beforeSecondGolden.low.time === (8 as never), "low must track minimum after latest death cross");

const laid = layoutStochLabels(
  [{ id: "a", targetY: 10 }, { id: "b", targetY: 12 }, { id: "c", targetY: 98 }],
  100,
  16,
  2,
  26,
);
assert(laid[0].top >= 26 && laid[1].top >= laid[0].top + 18, "overlapping labels must clear top eye button and separate vertically");
assert(laid[2].top + 16 <= 98, "bottom label must stay inside pane bounds");
