// Run after the production build, optionally passing the deployed market URL.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const dist = new URL("../dist/", import.meta.url);
const read = path => readFileSync(new URL(path, dist));
const base = process.argv[2];
const assets = readdirSync(new URL("assets/", dist)).filter(file => /\.(js|css)$/.test(file));
assert(assets.some(file => file.endsWith(".js")) && assets.some(file => file.endsWith(".css")));

const chimes = readdirSync(new URL("assets/", dist)).filter(file => /^heaven-[\w-]+\.mp3$/.test(file));
assert.equal(chimes.length, 1, "one versioned notification sound");
const chimePath = "assets/" + chimes[0];
const chime = read(chimePath);
assert(chime.equals(readFileSync(new URL("../src/assets/heaven.mp3", import.meta.url))));
assert.match(read("Heaven-LICENSE.txt").toString(), /Apache License/);
if (base) {
  const response = await fetch(new URL(chimePath, base), { signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^audio\/mpeg/);
  assert.match(response.headers.get("cache-control") ?? "", /immutable/);
  assert(Buffer.from(await response.arrayBuffer()).equals(chime));
}

const icon = read("favicon.png");
assert.equal(icon.toString("ascii", 1, 4), "PNG");
assert.equal(icon.readUInt32BE(16), 180);
assert.equal(icon.readUInt32BE(20), 180);
assert.match(read("index.html").toString(), /rel="apple-touch-icon" sizes="180x180" href="\.\/favicon.png"/);

if (base) {
  const response = await fetch(new URL("favicon.png", base), { signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /\bmax-age=86400\b/);
  assert(Buffer.from(await response.arrayBuffer()).equals(icon));
}

for (const file of assets) {
  const path = "assets/" + file;
  const original = read(path);
  const compressed = read(path + ".gz");
  assert(compressed.length < original.length, file);
  assert(gunzipSync(compressed).equals(original), file);
  console.log(file, original.length, "->", compressed.length, "bytes");
  if (!base) continue;

  for (const encoding of ["gzip", "identity"]) {
    const response = await fetch(new URL(path, base), {
      headers: { "Accept-Encoding": encoding }, signal: AbortSignal.timeout(20000),
    });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-encoding") ?? "identity", encoding);
    assert.match(response.headers.get("vary") ?? "", /Accept-Encoding/i);
    assert.match(response.headers.get("cache-control") ?? "", /immutable/);
    const expected = encoding === "gzip" ? compressed : original;
    assert.equal(Number(response.headers.get("content-length")), expected.length);
    // fetch decodes the selected representation before exposing its body.
    assert(Buffer.from(await response.arrayBuffer()).equals(original), path);
  }
}
console.log("Static assets verified. Icon size:", icon.length, "bytes");
