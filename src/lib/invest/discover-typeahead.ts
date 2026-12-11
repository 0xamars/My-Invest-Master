/** Live search waits this long after the last keystroke. */
export const DISCOVER_SEARCH_DEBOUNCE_MS = 250;

export function cycleTypeaheadIndex(
  current: number,
  count: number,
  direction: "up" | "down",
): number {
  if (count <= 0) return 0;
  const index = Number.isFinite(current) ? current : 0;
  if (direction === "down") return (index + 1) % count;
  return (index - 1 + count) % count;
}
