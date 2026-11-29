import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/IndicatorSettingsPanel.tsx", import.meta.url)), "utf8");
const styles = readFileSync(fileURLToPath(new URL("../src/kline-chart.css", import.meta.url)), "utf8");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

assert(source.includes('type ColorFormat = "hex" | "rgb"'), "Color picker must expose a HEX/RGB two-way format switch");
assert(source.includes('useState<ColorFormat>("hex")'), "Color picker must default to HEX format");
assert(source.includes('type="text"') && source.includes('className="ind-color-value"') && source.includes('placeholder="#RRGGBB"') && source.includes("autoComplete=\"off\""), "HEX input must be deletable and pasteable as a text value");
assert(source.includes("ind-rgb-value-row") && source.includes("parseRgbDraft"), "RGB mode must expose validated channel inputs");
assert(source.includes("navigator.clipboard") && source.includes('className="ind-color-copy"'), "Color picker must provide a clipboard copy action");
assert(source.includes("ind-color-palette") && source.includes("ind-color-palette-popover") && source.includes("ind-color-sv") && !source.includes('type="color"'), "Web color picker must use an in-page palette without the native RGB fields");
assert(source.includes("createPortal") && source.includes("document.body") && source.includes("getBoundingClientRect"), "Color picker must render outside the scrolling settings body and follow its trigger");
assert(source.includes("onChange(draftHex)") && source.includes("onClick={closePicker}"), "Confirm must commit the draft and cancel must discard it");
assert(source.includes('className="ind-color-picker-footer"') && source.includes('>确定</button>'), "Color picker must have confirm and cancel actions at the bottom");
assert(styles.includes("height: min(50vh, 420px)") && styles.includes("min-height: min(360px, 90vh)") && styles.includes(".ind-color-picker { position: fixed") && styles.includes(".ind-color-palette-popover") && styles.includes(".ind-color-sv") && styles.includes(".ind-color-value { flex: 1") && styles.includes(".ind-color-copy { flex: none; width: 68px") && styles.includes(".ind-rgb-value-row input { width: 46px") && styles.includes(".ind-color-picker-footer { display: grid; grid-template-columns: repeat(2") && styles.includes(".ind-color-picker-footer button { width: 100%"), "Settings panel height, custom palette and equal footer button styles must be present");

console.log("indicator settings: compact HEX/RGB picker contract passed");
