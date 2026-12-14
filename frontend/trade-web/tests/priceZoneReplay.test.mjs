import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import { join } from "node:path";

const { priceZoneHistory } = await import(pathToFileURL(join(process.argv[2], "src/lib/priceZones.js")));
const file = new URL("../../../server/signal_engine/fixtures/japan-btcusdt-1h-20261019.json.gz", import.meta.url);
const { rows } = JSON.parse(gunzipSync(readFileSync(file)).toString());
const candles = rows.map(([ms, open, high, low, close]) => ({
  time: ms / 1000, open: +open, high: +high, low: +low, close: +close, volume: 1,
}));
const full = priceZoneHistory(candles, 3600, candles.at(-1).time);
let both = 0;
for (const [index, { time }] of candles.entries()) {
  const replay = priceZoneHistory(candles.slice(0, index + 1), 3600, time);
  assert.deepEqual(full.get(time), replay.get(time), "future candles changed the snapshot at " + time);
  const { support, resistance } = full.get(time) ?? {};
  if (support && resistance) {
    assert(support.center + support.radius < resistance.center - resistance.radius);
    both++;
  }
}
assert(both > 0 && both < candles.length);
console.log("Price zone BTCUSDT 1h replay passed for %d bars, %d with both sides", candles.length, both);
