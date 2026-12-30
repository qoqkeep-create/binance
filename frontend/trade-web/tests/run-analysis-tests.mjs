import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = mkdtempSync(join(tmpdir(), "trade-analysis-tests-"));
try {
  execFileSync(process.execPath, [
    join(root, "node_modules/typescript/bin/tsc"), "--ignoreConfig",
    "--target", "ES2020", "--module", "ESNext", "--moduleResolution", "Bundler",
    "--lib", "ES2020,DOM", "--skipLibCheck", "--outDir", output,
    "tests/stochOverview.test.ts", "tests/supertrendViewport.test.ts", "tests/indicatorPanes.test.ts",
    "tests/chartSignals.test.ts", "tests/positionEntryMarkers.test.ts", "tests/tradeHistoryOverlay.test.ts", "tests/historyTime.test.ts",
    "tests/contractAnalysis.test.ts", "tests/analysisIndicators.test.ts", "tests/chartIndicators.test.ts", "tests/chartPointer.test.ts", "tests/accountPreferences.test.ts", "tests/networkReliability.test.ts", "tests/candleMerge.test.ts", "tests/klineStore.test.ts", "tests/priceFormat.test.ts", "tests/positionTools.test.ts", "tests/fibTools.test.ts", "tests/positionPnl.test.ts", "tests/colorFormat.test.ts", "tests/marketWatchlist.test.ts", "tests/signals.test.ts", "tests/marketRanking.test.ts", "tests/signalConfig.test.ts", "tests/signalMarkerView.test.ts", "tests/signalFocus.test.ts", "tests/signalNotifications.test.ts", "tests/capitalSweep.test.ts", "tests/entryIndicatorGuard.test.ts", "tests/practiceSimulation.test.ts",
  ], { cwd: root, stdio: "inherit" });
  writeFileSync(join(output, "package.json"), '{"type":"module"}');
  symlinkSync(join(root, "node_modules"), join(output, "node_modules"), "dir");
  execFileSync(process.execPath, [join(output, "tests/contractAnalysis.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/analysisIndicators.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/chartIndicators.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/stochOverview.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/supertrendViewport.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/indicatorPanes.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/chartPointer.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/accountPreferences.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/networkReliability.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/candleMerge.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/klineStore.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/priceFormat.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/positionPnl.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/positionEntryMarkers.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/tradeHistoryOverlay.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/historyTime.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/positionTools.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/fibTools.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/colorFormat.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/marketWatchlist.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/marketRanking.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/signals.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/chartSignals.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/signalConfig.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/signalMarkerView.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/signalFocus.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/signalNotifications.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/capitalSweep.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/entryIndicatorGuard.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(output, "tests/practiceSimulation.test.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(root, "tests/klineChart.test.mjs")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(root, "tests/transactionDrawer.test.mjs")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(root, "tests/realtime.test.mjs")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(root, "tests/tradePanel.test.mjs")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(root, "tests/indicatorSettings.test.mjs")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(root, "tests/signalPage.test.mjs")], { stdio: "inherit" });
  execFileSync(process.execPath, [join(root, "tests/authRefresh.test.mjs"), output], { stdio: "inherit" });
} finally {
  rmSync(output, { recursive: true, force: true });
}
