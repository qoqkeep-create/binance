import { listenChartPointer } from "../src/lib/chartPointer.js";

// Model a canvas that consumes input at its target. Only capture listeners receive it.
const capture = new Map<string, (event: Event) => void>();
const fakeWindow = {
  addEventListener(name: string, fn: (event: Event) => void, useCapture: boolean) {
    if (useCapture) capture.set(name, fn);
  },
  removeEventListener(name: string, fn: (event: Event) => void, useCapture: boolean) {
    if (useCapture && capture.get(name) === fn) capture.delete(name);
  },
};
Object.defineProperty(globalThis, "window", { value: fakeWindow, configurable: true });
const calls: string[] = [];
const stop = (["move", "down", "up"] as const).map((phase) =>
  listenChartPointer(phase, (event) => calls.push(event.type)));
function send(type: string, timeStamp: number, primary = true) {
  capture.get(type)?.({ type, timeStamp, clientX: 15, clientY: 24, target: fakeWindow, isPrimary: primary } as unknown as Event);
}
send("pointermove", 1); send("mousemove", 1);
send("pointerdown", 2); send("mousedown", 2);
send("pointerup", 110); send("mouseup", 110);
send("mousemove", 250); send("mousedown", 252); send("mouseup", 260);
send("pointerdown", 300, false);
stop.forEach((unsubscribe) => unsubscribe());
send("pointermove", 400); send("mousedown", 401);
if (calls.join(",") !== "pointermove,pointerdown,pointerup,mousemove,mousedown,mouseup" || capture.size !== 0) {
  throw new Error("Chart input must accept both streams, deduplicate native compatibility events and detach on unmount");
}
