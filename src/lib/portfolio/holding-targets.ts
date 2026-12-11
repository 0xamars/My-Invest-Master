/**
 * User-entered target share for one holding, and the gap versus today's share.
 * These are the person's own numbers. Nothing here is a suggested mix.
 */

export function normalizeTargetPercent(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return value;
}

export function withHoldingTarget<T extends { targetPercent?: number | null }>(
  holding: T,
): T {
  const target = normalizeTargetPercent(holding.targetPercent);
  if (target === undefined) {
    if (holding.targetPercent === undefined) return holding;
    const next = { ...holding };
    delete next.targetPercent;
    return next;
  }
  if (holding.targetPercent === target) return holding;
  return { ...holding, targetPercent: target };
}

/**
 * Share of portfolio minus the user's target, in percentage points.
 * Null when either number is missing.
 */
export function gapToTarget(
  portfolioPercent: number | null | undefined,
  targetPercent: number | null | undefined,
): number | null {
  if (typeof targetPercent !== "number" || !Number.isFinite(targetPercent)) {
    return null;
  }
  if (
    typeof portfolioPercent !== "number" ||
    !Number.isFinite(portfolioPercent)
  ) {
    return null;
  }
  return portfolioPercent - targetPercent;
}

export function formatTargetPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return `${rounded}%`;
  return `${rounded.toFixed(2)}%`;
}

export function formatGapPoints(gap: number): string {
  const sign = gap > 0 ? "+" : "";
  return `${sign}${gap.toFixed(2)} pp`;
}

export type TargetSum = {
  /** Null when no holding has a target. */
  sum: number | null;
  /** Plain sentence when at least one target is set and the sum is not 100%. */
  warning: string | null;
};

function formatSumPercent(sum: number): string {
  const rounded = Math.round(sum * 10) / 10;
  if (Number.isInteger(rounded)) return `${rounded}%`;
  return `${rounded.toFixed(1)}%`;
}

/**
 * Sum of entered targets only. Missing targets are not treated as zero.
 * Does not block a save. Warns when the entered sum is not 100%.
 */
export function sumHoldingTargets(
  targets: readonly (number | null | undefined)[],
): TargetSum {
  const entered = targets.filter(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value),
  );
  if (entered.length === 0) return { sum: null, warning: null };
  const sum = entered.reduce((total, value) => total + value, 0);
  if (Math.abs(sum - 100) <= 0.05) return { sum, warning: null };
  return {
    sum,
    warning: `Targets add up to ${formatSumPercent(sum)}, not 100%`,
  };
}
