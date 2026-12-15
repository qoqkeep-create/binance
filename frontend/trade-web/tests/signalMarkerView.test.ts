import { createSignalMarkerView, signalMarkerPoint, type SignalHover } from "../src/lib/signalMarkerView.js";
import type { Coordinate } from "lightweight-charts";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
const start = 1_800_000_000;
const hits: (SignalHover | null)[] = [];
const marker = createSignalMarkerView({ onHover: hit => hits.push(hit), visibleRange: () => ({ from: 71, to: 72 }) });
marker.setMarkers([{ time: start + 900, price: 120 }]);
const dummyPoint = signalMarkerPoint({ time: start, open: 115, close: 119, high: 130, low: 110, volume: 3 });
const priceValues = marker.view.priceValueBuilder(dummyPoint);
assert(priceValues.length > 0 && priceValues.every(Number.isFinite), "valid marker-series data must provide a finite value for the library price formatter even when lastValueVisible is false");
marker.view.update({
  bars: [0, 1, 2].map((index) => ({ x: 10 + index * 11, time: 70 + index, originalData: { ...dummyPoint, candleTime: start + index * 900 }, barColor: "" })),
  visibleRange: { from: 1, to: 3 }, barSpacing: 11, conflationFactor: 1,
}, marker.view.defaultOptions());
const paths: Array<{ color: string; points: number[][] }> = [];
let points: number[][] = [];
const context = {
  fillStyle: "", beginPath() { points = []; },
  moveTo(x: number, y: number) { points.push([x, y]); },
  lineTo(x: number, y: number) { points.push([x, y]); },
  closePath() {}, arc() {},
  fill() { paths.push({ color: this.fillStyle, points }); },
};
const renderer = marker.view.renderer();
const draw = () => renderer.draw({ useMediaCoordinateSpace: (action: (scope: unknown) => void) => action({ context, mediaSize: { width: 300, height: 200 } }) } as unknown as Parameters<typeof renderer.draw>[0], (price) => (200 - price) as Coordinate, false);
draw();
assert(paths.length === 1, "the actual Unix-timed signal must render when library bars use logical indices and originalData strips the reserved time field");
assert(paths[0].points.length === 3, "the signal must be a triangle");
assert(paths[0].color === "#385BC6", "the signal triangle must be blue");
assert(paths[0].points[0][0] === 21, "triangle tip must use the actual candle x coordinate, never interpolate timestamps");
assert(marker.visiblePriceRange()?.min === 120, "visible marker price uses the logical range and original timestamp independently");
marker.setMarkers([{ time: start + 450, price: 300 }]);
draw();
assert(paths.length === 1, "timestamps without an actual candle must not create a misleading interpolated marker");
assert(marker.visiblePriceRange() === null, "missing-candle markers must not stretch the price scale");
marker.setMarkers([{ time: start + 900, price: 120, position: "below-candle", shape: "triangle-up" }]);
draw();
const upward = paths[paths.length - 1];
assert(upward.color === "#385BC6" && upward.points[0][0] === 21, "new-rule triangle stays blue and centered on its actual candle");
assert(upward.points[0][1] > 80, "the upward tip must sit below the recorded candle low with a visible gap");
assert(upward.points.slice(1).every((point) => point[1] > upward.points[0][1]), "the triangle base must lie below its tip so the new marker points upward");
marker.setMarkers([{ time: start + 900, price: 120, position: "above-candle", shape: "triangle-down" }]);
draw();
const downward = paths[paths.length - 1];
assert(downward.points[0][0] === 21 && downward.points[0][1] < 80, "the short triangle is centered above the high");
assert(downward.points.slice(1).every((point) => point[1] < downward.points[0][1]), "the short triangle points down");
marker.setMarkers([
  { time: start + 900, price: 118, position: "above-candle", shape: "triangle-down", color: "#A855F7" },
  { time: start + 1800, price: 118, position: "below-candle", shape: "triangle-up" },
]);
draw();
assert(paths[paths.length - 2].color === "#A855F7" && paths[paths.length - 1].color === "#385BC6",
  "each triangle uses its own rule color without leaking it to the next candle");
for (const [position, price, gap] of [["above-candle", 130, -6], ["below-candle", 110, 6]] as const) {
  marker.setMarkers([{ time: start + 900, price: 500, position, useDisplayWick: true }]);
  draw();
  const tip = paths[paths.length - 1].points[0];
  assert(tip[0] === 21 && tip[1] === 200 - price + gap, "a cross-interval marker must follow the displayed candle wick");
  assert(marker.visiblePriceRange()?.min === price && marker.visiblePriceRange()?.max === price, "the original signal price must not distort the new timeframe's scale");
}
marker.view.update({
  bars: [{ x: 21, time: 71, originalData: { ...dummyPoint, candleTime: start + 900, low: 105 }, barColor: "" }],
  visibleRange: { from: 0, to: 1 }, barSpacing: 11, conflationFactor: 1,
}, marker.view.defaultOptions());
draw();
assert(paths[paths.length - 1].points[0][1] === 200 - 105 + 6 && marker.visiblePriceRange()?.min === 105, "a forming display candle's wick and autoscale must update together");
marker.setMarkers([{ time: start, price: 500, position: "above-candle", useDisplayWick: true }]);
const beforeMissing = paths.length;
draw();
assert(paths.length === beforeMissing && marker.visiblePriceRange() === null, "a missing display candle must never fall back to a neighboring wick");
const details = { time: start + 903, direction: "long" as const, open: 99, close: 105, high: 110, low: 98,
  ema21: 103, ema55: 102, ema144: 101 };
marker.setMarkers([{ time: start + 900, price: 98, position: "below-candle", shape: "triangle-up", useDisplayWick: true, details }]);
draw();
marker.setPointer({ x: 21, y: 107 });
assert(hits[hits.length - 1]?.details.time === start + 903, "hit the displayed wick but retain the original event");
marker.setPointer({ x: 27, y: 101 });
assert(hits[hits.length - 1] === null, "a corner outside the triangular shape must not keep the tooltip");
marker.setPointer({ x: 21, y: 107 });
marker.view.update({
  bars: [{ x: 53, time: 71, originalData: { ...dummyPoint, candleTime: start + 900, low: 105 }, barColor: "" }],
  visibleRange: { from: 0, to: 1 }, barSpacing: 16, conflationFactor: 1,
}, marker.view.defaultOptions());
draw();
assert(hits[hits.length - 1] === null, "pan and zoom invalidate the old hit area");
marker.setPointer({ x: 53, y: 107 });
assert(hits[hits.length - 1]?.x === 53, "hover follows the triangle after pan");
const one = marker.markerExtent(start + 900, "below-candle");
assert(one > 0 && marker.markerExtent(start + 900, "above-candle") === 0, "entry badges only avoid triangles on the corresponding side");
const stacked = { time: start + 900, price: 98, position: "below-candle" as const, shape: "triangle-up" as const, useDisplayWick: true, details };
marker.setMarkers([stacked, stacked, stacked]);
assert(marker.visiblePriceRange()?.below === marker.markerExtent(start + 900, "below-candle"), "three long signals fit above the bottom axis");
assert(marker.markerExtent(start + 900, "below-candle") > one, "reserve space for the whole signal stack");
marker.setMarkers([]);
assert(marker.markerExtent(start + 900, "below-candle") === 0, "hidden signals no longer offset the entry badge");
assert(hits[hits.length - 1] === null, "hiding the last signal clears its hover immediately");
console.log("Signal triangle renderer regression tests passed");
