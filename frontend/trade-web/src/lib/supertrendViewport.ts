// Lightweight Charts refreshes x only inside [from, to). Both renderers need a
// neighbour beyond each edge, whose cached x may still belong to a previous pan.
// Use a fresh point and logical spacing, including any leading ATR whitespace.
export function supertrendViewport(
  bars: readonly { time: number; x: number }[],
  visible: { from: number; to: number } | null,
  spacing: number,
) {
  if (!visible || visible.from >= visible.to) return null;
  const first = bars[visible.from];
  const last = bars[visible.to - 1];
  if (!first || !last || !Number.isFinite(first.x) || !(spacing > 0)) return null;
  return {
    range: { from: first.time, to: last.time },
    xAt: (index: number) => first.x + (index - first.time) * spacing,
  };
}
