import { hexToHsv, hexToRgb, hsvToHex, normalizeHex, parseRgbDraft, rgbToHex } from "../src/lib/colorFormat.js";

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(message);
};

assert(normalizeHex("#2dbd85") === "#2DBD85", "HEX values must normalize to uppercase six-digit form");
assert(normalizeHex("2DBD85") === "#2DBD85", "HEX input may omit the leading hash");
assert(normalizeHex("#12345") === null, "Short HEX values must be rejected");
assert(JSON.stringify(hexToRgb("#2DBD85")) === JSON.stringify({ r: 45, g: 189, b: 133 }), "HEX must convert to RGB channels");
assert(rgbToHex({ r: 45, g: 189, b: 133 }) === "#2DBD85", "RGB channels must convert to HEX");
assert(parseRgbDraft({ r: "45", g: "189", b: "133" })?.b === 133, "RGB draft values must parse");
assert(parseRgbDraft({ r: "256", g: "0", b: "0" }) === null, "RGB channels outside 0-255 must be rejected");
assert(hsvToHex(hexToHsv("#2DBD85")!) === "#2DBD85", "HSV palette conversion must preserve HEX colors");
assert(hsvToHex({ h: 0, s: 100, v: 100 }) === "#FF0000", "HSV palette must convert pure red");

console.log("colorFormat: HEX/RGB conversion and validation checks passed");
