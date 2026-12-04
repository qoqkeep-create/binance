import { createSignalMarkerView, type SignalMarkerPoint } from "../src/lib/signalMarkerView.js";
import type { Time, Coordinate } from "lightweight-charts";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
const start = 1_800_000_000;
const marker = createSignalMarkerView({ visibleRange: () => ({ from: 71, to: 72 }) });
marker.setMarkers([{ time: start + 900, price: 120 }]);
const dummyPoint = { time: start as Time, candleTime: start, value: 0 };
const priceValues = marker.view.priceValueBuilder(dummyPoint);
assert(priceValues.length > 0 && priceValues.every(Number.isFinite), "valid marker-series data must provide a finite value for the library price formatter even when lastValueVisible is false");
marker.view.update({
  bars: [0, 1, 2].map((index) => ({ x: 10 + index * 11, time: 70 + index, originalData: { candleTime: start + index * 900, value: 0 } as SignalMarkerPoint, barColor: "" })),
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
assert(paths[0].color === "#F0B90B", "the signal triangle must be yellow");
assert(paths[0].points[0][0] === 21, "triangle tip must use the actual candle x coordinate, never interpolate timestamps");
assert(marker.visiblePriceRange()?.min === 120, "visible marker price uses the logical range and original timestamp independently");
marker.setMarkers([{ time: start + 450, price: 300 }]);
draw();
assert(paths.length === 1, "timestamps without an actual candle must not create a misleading interpolated marker");
assert(marker.visiblePriceRange() === null, "missing-candle markers must not stretch the price scale");
marker.setMarkers([{ time: start + 900, price: 120, position: "below-candle", shape: "triangle-up" }]);
draw();
const upward = paths[paths.length - 1];
assert(upward.color === "#F0B90B" && upward.points[0][0] === 21, "new-rule triangle stays yellow and centered on its actual candle");
assert(upward.points[0][1] > 80, "the upward tip must sit below the recorded candle low with a visible gap");
assert(upward.points.slice(1).every((point) => point[1] > upward.points[0][1]), "the triangle base must lie below its tip so the new marker points upward");
marker.setMarkers([{ time: start + 900, price: 120, position: "above-candle", shape: "triangle-down" }]);
draw();
const downward = paths[paths.length - 1];
assert(downward.points[0][0] === 21 && downward.points[0][1] < 80, "the short triangle is centered above the high");
assert(downward.points.slice(1).every((point) => point[1] < downward.points[0][1]), "the short triangle points down");
console.log("Signal triangle renderer regression tests passed");
