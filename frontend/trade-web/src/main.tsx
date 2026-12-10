import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./ErrorBoundary";
import { isBitgetSite } from "./lib/siteBrand";

if (isBitgetSite()) {
  document.documentElement.dataset.provider = "bitget";
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary label="交易终端">
    <App />
  </ErrorBoundary>,
);
