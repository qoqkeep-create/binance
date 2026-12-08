import {
  cloneFibStyle,
  computeFibBands,
  computeFibLevels,
  createDefaultFibStyle,
  DEFAULT_FIB_LEVELS,
  fibLevelPrice,
  formatFibLevelValue,
  hexToRgba,
  normalizeFibStyle,
  sanitizeFibTool,
  type FibTool,
} from "../src/lib/fibTools.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function approx(actual: number, expected: number, epsilon: number, message: string) {
  if (Math.abs(actual - expected) > epsilon) {
    throw new Error(`${message}: ${actual} !== ${expected} (±${epsilon})`);
  }
}

// 1. Validate TradingView math against user's reference screenshot (Point1=1@0.04847, Point2=0@0.04761)
approx(fibLevelPrice(0.04847, 0.04761, 0), 0.04761, 1e-6, "level 0 equals endPrice");
approx(fibLevelPrice(0.04847, 0.04761, 1), 0.04847, 1e-6, "level 1 equals startPrice");
approx(fibLevelPrice(0.04847, 0.04761, 0.236), 0.047813, 1e-5, "level 0.236 matches reference");
approx(fibLevelPrice(0.04847, 0.04761, 0.382), 0.047939, 1e-5, "level 0.382 matches reference");
approx(fibLevelPrice(0.04847, 0.04761, 0.5), 0.04804, 1e-5, "level 0.5 matches reference");
approx(fibLevelPrice(0.04847, 0.04761, 0.618), 0.048141, 1e-5, "level 0.618 matches reference");
approx(fibLevelPrice(0.04847, 0.04761, 0.786), 0.048286, 1e-5, "level 0.786 matches reference");
approx(fibLevelPrice(0.04847, 0.04761, 1.618), 0.049001, 2e-5, "level 1.618 extends above level 1");

// Reverse flips 0 and 1
approx(fibLevelPrice(0.04847, 0.04761, 0, true), 0.04847, 1e-6, "reversed level 0 equals startPrice");
approx(fibLevelPrice(0.04847, 0.04761, 1, true), 0.04761, 1e-6, "reversed level 1 equals endPrice");

// 2. Default style matches TradingView reference layout (24 levels, 13 enabled by default)
const defaults = createDefaultFibStyle();
assert(defaults.levels.length === 24 && DEFAULT_FIB_LEVELS.length === 24, "must define 24 fib levels");
assert(defaults.levels.filter((l) => l.enabled).length === 13, "13 levels enabled by default");
assert(defaults.showTrendLine && defaults.trendLineStyle === "dashed", "trendline defaults to dashed");
assert(defaults.levelLineStyle === "solid" && defaults.levelLineWidth === 1, "level lines default to 1px solid");
assert(defaults.extendMode === "none", "extend mode defaults to none");
assert(!defaults.useSingleColor, "multi-color enabled by default");

// 3. Level computation, sorting, single-color override, and band generation
const sample: FibTool = {
  id: "fib-1",
  startTime: 1000,
  startPrice: 200,
  endTime: 2000,
  endPrice: 100,
  style: cloneFibStyle(defaults),
  createdAt: 1000,
};
const levels = computeFibLevels(sample);
assert(levels.length === 13, "computed levels include only enabled rows");
assert(levels[0].value === 0 && levels[levels.length - 1].value === 4.236, "computed levels sorted ascending");
assert(levels.find((l) => l.value === 0.618)?.color === "#089981", "0.618 uses teal green");
assert(levels.find((l) => l.value === 1.618)?.color === "#2962FF", "1.618 uses royal blue");

const bands = computeFibBands(levels);
assert(bands.length === levels.length - 1, "adjacent enabled levels produce n-1 shaded bands");
assert(bands[0].fromValue === 0 && bands[0].toValue === 0.236 && bands[0].color === "#F23645", "0..0.236 band uses red");

sample.style.useSingleColor = true;
sample.style.singleColor = "#00D2E6";
assert(computeFibLevels(sample).every((l) => l.color === "#00D2E6"), "single color mode overrides all level colors");

// 4. Normalization and sanitization
const normalized = normalizeFibStyle({ extendMode: "invalid", levelLineWidth: 99, backgroundOpacity: 2, showPrices: false });
assert(normalized.extendMode === "none", "invalid extendMode falls back to none");
assert(normalized.levelLineWidth === 1, "invalid width falls back to 1");
assert(normalized.backgroundOpacity === 0.6, "opacity is clamped to max 0.6");
assert(normalized.showPrices === false, "valid boolean fields preserved");
assert(sanitizeFibTool({ id: "bad", startPrice: -1 }) === null, "invalid fib tools are rejected");
assert(sanitizeFibTool(sample)?.id === "fib-1", "valid fib tool passes sanitization");
assert(formatFibLevelValue(0.618) === "0.618" && formatFibLevelValue(1.0) === "1", "level value formatting strips trailing zeroes");
assert(hexToRgba("#F23645", 0.16) === "rgba(242, 54, 69, 0.16)", "hexToRgba formats alpha correctly");

console.log("fibTools: TradingView math, defaults, 24-level style, bands, reverse, and sanitization passed");
