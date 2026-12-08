import { createRoot } from "react-dom/client";
import App from "./App";
import { isBitgetSite } from "./lib/siteBrand";

if (isBitgetSite()) {
  document.documentElement.dataset.provider = "bitget";
}

createRoot(document.getElementById("root")!).render(<App />);
