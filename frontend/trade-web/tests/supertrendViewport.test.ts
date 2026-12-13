import { createSupertrendLineView } from "../src/lib/supertrendLine.js";
import { createSupertrendBandView } from "../src/lib/supertrendBand.js";

// Panning only updates x for bars in [from, to). Times include the ATR warm-up offset.
// Both neighbours were in the middle of a previous viewport.
const visibleRange = () => ({ from: 170, to: 350 });
const line = createSupertrendLineView({ upColor: "green", downColor: "red", lineWidth: 1.3, visibleRange });
const band = createSupertrendBandView({ fillUpColor: "#00aa88", fillDownColor: "#f63c55", fillOpacity: 0.16, visibleRange });
const bars = Array.from({ length: 360 }, (_, i) => {
  const time = i + 9;
  const value = time < 325 ? 750 : 798;
  return { time, x: time < 170 ? 980 : time > 350 ? 351 : (time - 170) * 7 + 3,
    originalData: { time, value, direction: time < 325 ? 1 : -1, close: 763, st: value } };
});
const data = { bars, barSpacing: 7, visibleRange: { from: 161, to: 342 } };
for (const { view, visiblePriceRange } of [line, band]) {
  const spans: number[][] = [];
  let points: number[] = [];
  const record = () => spans.push([Math.min(...points), Math.max(...points)]);
  const context = {
    beginPath() { points = []; }, moveTo(x: number) { points.push(x); }, lineTo(x: number) { points.push(x); },
    stroke: record, fill: record, closePath() {},
  };
  const target = { useMediaCoordinateSpace(draw: (input: unknown) => void) { draw({ context, mediaSize: { width: 1267 } }); } };
  view.update(data as never, view.defaultOptions());
  view.renderer().draw(target as never, (value) => value as never, false);
  const invalid = spans.find(([left, right]) => !(right - left <= 7));
  if (invalid) throw Error(`Supertrend joined nonadjacent screen positions ${invalid.join(" to ")}`);
  if (!spans.some(([left, right]) => left === 1263 && right === 1270)) throw Error("Right boundary lost its outgoing segment");
  if (!spans.some(([left, right]) => left === -4 && right === 3)) throw Error("Left boundary lost its incoming segment");
  if (spans.some(([left, right]) => left === 1081 && right === 1088)) throw Error("Joined across a trend reversal");
  if (visiblePriceRange()?.max !== 798 || visiblePriceRange()?.min !== 750) throw Error("Wrong scale after pan");
}
