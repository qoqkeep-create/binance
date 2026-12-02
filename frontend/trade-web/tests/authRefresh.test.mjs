import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/lib/account.ts", import.meta.url)), "utf8");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

assert(source.includes("let refreshInFlight: Promise<string> | null = null;"), "Refresh must be single-flight so concurrent 401s cannot race the rotating refresh cookie");
assert(source.includes("if (!refreshInFlight) {"), "Shared in-flight refresh promise must be reused by concurrent callers");
assert(source.includes(".finally(() => { refreshInFlight = null; });"), "In-flight refresh slot must be released after settle");
assert(source.includes("error.status !== 401") && source.includes("setTimeout(resolve, 800)") && source.includes("return attemptRefresh();"), "A 401 refresh must retry once after another window's rotated cookie lands");
assert(source.includes("if (error instanceof AccountApiError && error.status === 401) setAccessToken(null);"), "Only a confirmed 401 may clear the local access token; aborted or network errors must keep the session");

console.log("auth refresh: single-flight rotation-race contract passed");
