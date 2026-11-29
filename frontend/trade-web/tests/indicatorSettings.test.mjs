import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/IndicatorSettingsPanel.tsx", import.meta.url)), "utf8");
const styles = readFileSync(fileURLToPath(new URL("../src/kline-chart.css", import.meta.url)), "utf8");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

assert(source.includes('type ColorFormat = "hex" | "rgb"'), "Color picker must expose a HEX/RGB two-way format switch");
assert(source.includes('useState<ColorFormat>("hex")'), "Color picker must default to HEX format");
assert(source.includes('className="ind-color-value"') && source.includes('placeholder="#RRGGBB"'), "HEX input must show the six-digit value format");
assert(source.includes("ind-rgb-value-row") && source.includes("parseRgbDraft"), "RGB mode must expose validated channel inputs");
assert(source.includes("navigator.clipboard") && source.includes('className="ind-color-copy"'), "Color picker must provide a clipboard copy action");
assert(source.includes("createPortal") && source.includes("document.body") && source.includes("getBoundingClientRect"), "Color picker must render outside the scrolling settings body and follow its trigger");
assert(source.includes("onChange(draftHex)") && source.includes("onClick={closePicker}"), "Confirm must commit the draft and cancel must discard it");
assert(source.includes('className="ind-color-picker-footer"') && source.includes('>确定</button>'), "Color picker must have confirm and cancel actions at the bottom");
assert(styles.includes("height: min(50vh, 420px)") && styles.includes("min-height: min(360px, 90vh)") && styles.includes(".ind-color-picker { position: fixed") && styles.includes(".ind-color-value { width: 104px") && styles.includes(".ind-color-picker-footer"), "Settings panel height and independent color picker styles must be present");

console.log("indicator settings: compact HEX/RGB picker contract passed");
