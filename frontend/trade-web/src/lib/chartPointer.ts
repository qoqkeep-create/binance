// Receive chart input before canvas/overlay handlers can stop it bubbling.
// Chromium normally emits a compatibility mouse event immediately after a pointer event.
export function listenChartPointer(phase: "down" | "move" | "up", handle: (event: MouseEvent) => void): () => void {
  let previous: PointerEvent | undefined;
  const pointer = (event: PointerEvent) => {
    previous = event;
    if (event.isPrimary) handle(event);
  };
  const mouse = (event: MouseEvent) => {
    const paired = previous;
    previous = undefined;
    const source = (event as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } }).sourceCapabilities;
    if (source?.firesTouchEvents) return;
    if (paired && paired.target === event.target && Math.floor(paired.clientX) === event.clientX
        && Math.floor(paired.clientY) === event.clientY && Math.abs(event.timeStamp - paired.timeStamp) < 50) return;
    handle(event);
  };
  const pointerType = `pointer${phase}` as const;
  const mouseType = `mouse${phase}` as const;
  window.addEventListener(pointerType, pointer, true);
  window.addEventListener(mouseType, mouse, true);
  return () => {
    window.removeEventListener(pointerType, pointer, true);
    window.removeEventListener(mouseType, mouse, true);
  };
}
