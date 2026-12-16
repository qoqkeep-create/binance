import { useEffect, useState, useSyncExternalStore } from "react";

function subscribeVisibility(changed: () => void) {
  document.addEventListener("visibilitychange", changed);
  return () => document.removeEventListener("visibilitychange", changed);
}

const pageVisible = () => document.visibilityState === "visible";

export function useSignalPageVisible() {
  return useSyncExternalStore(subscribeVisibility, pageVisible);
}

export function useSignalClock(active = true) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}
