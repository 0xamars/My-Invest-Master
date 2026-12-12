/**
 * Discover list scores. The full rating engine is not run per row.
 * A cached FMP Piotroski score (0–9) scales to the 0–10 display.
 * Missing cache stays null so the column can be omitted.
 */

export function score10FromPiotroski(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value) || value < 0 || value > 9) return null;
  return ((value / 9) * 10).toFixed(1);
}

export function piotroskiFromMetricsRow(data: unknown): number | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return null;
  const raw = (row as { piotroskiScore?: unknown }).piotroskiScore;
  const value = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(value)) return null;
  return value;
}

/** Stable fixture score for browser smoke. Not a market figure. */
export function e2eDiscoverScore(symbol: string): string {
  let n = 0;
  for (const ch of symbol) n = (n + ch.charCodeAt(0)) % 40;
  return (5 + n / 10).toFixed(1);
}
