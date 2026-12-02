import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/IndicatorSettingsPanel.tsx", import.meta.url)), "utf8");
const styles = readFileSync(fileURLToPath(new URL("../src/kline-chart.css", import.meta.url)), "utf8");
const pickerStyles = readFileSync(fileURLToPath(new URL("../src/indicator-settings.css", import.meta.url)), "utf8");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

assert(source.includes('type ColorFormat = "hex" | "rgb"'), "Color picker must expose a HEX/RGB two-way format switch");
assert(source.includes('useState<ColorFormat>("hex")'), "Color picker must default to HEX format");
assert(source.includes('type="text"') && source.includes('className="ind-color-value"') && source.includes('placeholder="#RRGGBB"') && source.includes("autoComplete=\"off\""), "HEX input must be deletable and pasteable as a text value");
assert(source.includes("ind-rgb-value-row") && source.includes("parseRgbDraft"), "RGB mode must expose validated channel inputs");
assert(source.includes("navigator.clipboard") && source.includes('className="ind-color-copy"'), "Color picker must provide a clipboard copy action");
assert(source.includes('className="ind-color-palette-surface"') && source.includes("ind-color-sv") && !source.includes("paletteOpen") && !source.includes('type="color"'), "Opening the color editor must expose the complete in-page palette directly");
assert(source.includes("createPortal") && source.includes("document.body") && source.includes("getBoundingClientRect"), "Color picker must render outside the scrolling settings body and follow its trigger");
assert(source.includes("onChange(draftHex)") && source.includes("onClick={closePicker}"), "Confirm must commit the draft and cancel must discard it");
assert(source.includes('className="ind-color-picker-footer"') && source.includes('>确定</button>'), "Color picker must have confirm and cancel actions at the bottom");
assert(styles.includes("height: min(50vh, 420px)") && styles.includes("min-height: min(360px, 90vh)") && styles.includes(".ind-color-picker { position: fixed") && pickerStyles.includes(".ind-color-palette-surface") && styles.includes(".ind-color-sv") && styles.includes(".ind-color-value { flex: 1") && styles.includes(".ind-color-copy { flex: none; width: 68px") && styles.includes(".ind-rgb-value-row input { width: 46px") && styles.includes(".ind-color-picker-footer { display: grid; grid-template-columns: repeat(2") && styles.includes(".ind-color-picker-footer button { width: 100%"), "Settings panel height, custom palette and equal footer button styles must be present");
assert(source.includes('aria-label="填充透明度"') && pickerStyles.includes("::-webkit-slider-runnable-track") && pickerStyles.includes("::-moz-range-progress") && pickerStyles.includes("var(--ind-range-progress)") && pickerStyles.includes("var(--green)"), "Opacity control must retain an accessible native range with themed progress and thumb styles");
assert(source.includes('{ key: "kdj", label: "KDJ" }') && source.includes("settings.kdj.period") && source.includes('label="K 平滑"') && source.includes('label="D 平滑"') && source.includes("J 线"), "Settings panel must expose a KDJ tab with iOS 周期/K 平滑/D 平滑 params and K/D/J colors");

console.log("indicator settings: compact HEX/RGB picker contract passed");
