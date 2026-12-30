import {
  formatEast8FullTime,
  formatEast8ShortTime,
  formatHoldingDuration,
  parseHistoryTimeMs,
} from "../src/lib/historyTime.js";

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const now2026 = Date.parse("2026-12-30T15:00:00Z"); // 2026-12-30 23:00 UTC+8

assertEqual(
  formatEast8ShortTime("2026-12-30T15:15:30.123456+00:00", now2026),
  "12-30 23:15",
  "UTC ISO string converts to East-8",
);
assertEqual(
  formatEast8ShortTime("2026-12-29T18:05:00Z", now2026),
  "12-30 02:05",
  "UTC -> East-8 cross-day rollover",
);
assertEqual(
  formatEast8ShortTime("2026-12-30T23:15:00+08:00", now2026),
  "12-30 23:15",
  "East-8 ISO string stays identical",
);
assertEqual(
  formatEast8ShortTime("2025-12-31T16:30:00Z", now2026),
  "01-01 00:30",
  "UTC Dec 31 16:30 is East-8 Jan 1 of same year",
);
assertEqual(
  formatEast8ShortTime("2025-12-31T15:30:00Z", now2026),
  "25-12-31 23:30",
  "Previous East-8 year includes 2-digit year",
);
assertEqual(
  formatEast8FullTime("2026-12-30T15:15:09.456000+00:00"),
  "2026-12-30 23:15:09 (UTC+8)",
  "Full tooltip includes seconds and UTC+8",
);
assertEqual(formatEast8ShortTime(null, now2026, "待核对"), "待核对", "Null uses fallback");
assertEqual(parseHistoryTimeMs(""), null, "Empty string parses as null");

assertEqual(
  formatHoldingDuration("2026-12-30T10:00:00Z", "2026-12-30T10:33:00Z"),
  "33 分钟",
  "33 minutes duration",
);
assertEqual(
  formatHoldingDuration("2026-12-30T10:00:00Z", "2026-12-30T11:33:00Z"),
  "1 时 33 分钟",
  "1 hour 33 minutes duration",
);
assertEqual(
  formatHoldingDuration("2026-12-30T10:00:00Z", "2026-12-30T12:00:00Z"),
  "2 时",
  "Exact hours duration",
);
assertEqual(
  formatHoldingDuration("2026-12-30T10:00:00Z", "2026-12-30T10:00:45Z"),
  "45 秒",
  "Sub-minute duration in seconds",
);
assertEqual(
  formatHoldingDuration("2026-12-30T10:00:00Z", "2026-12-30T10:00:00Z"),
  "< 1 分钟",
  "Zero duration",
);
assertEqual(
  formatHoldingDuration("2026-12-29T10:00:00Z", "2026-12-30T11:33:00Z"),
  "1 天 1 时 33 分",
  "Multi-day duration",
);
assertEqual(
  formatHoldingDuration("2026-12-30T11:00:00Z", "2026-12-30T10:00:00Z", "待核对"),
  "待核对",
  "Negative duration uses fallback",
);
assertEqual(
  formatHoldingDuration(null, "2026-12-30T10:00:00Z", "待核对"),
  "待核对",
  "Missing open time uses fallback",
);

console.log("historyTime: East-8 short/full formatting and holding duration passed");
