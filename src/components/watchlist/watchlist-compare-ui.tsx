"use client";

import type { CSSProperties, ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MATCH_SCORE_HELP } from "@/lib/watchlist/criteria";
import { COLOR_SCALE_LEGEND } from "@/lib/watchlist/color-scale";
import { cn } from "@/lib/utils";

export function ColorScaleNote() {
  return (
    <p className="text-xs leading-snug text-muted-foreground">{COLOR_SCALE_LEGEND}</p>
  );
}

export function scaleTintStyle(
  tint: string | null | undefined,
): CSSProperties | undefined {
  if (!tint) return undefined;
  return { backgroundColor: tint };
}

export function MatchBadge({ score }: { score: number | null }) {
  if (score == null) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className="inline-flex min-w-9 items-center justify-center rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground"
            aria-label={`Match ${score}. ${MATCH_SCORE_HELP}`}
          >
            {score}
          </span>
        }
      />
      <TooltipContent className="max-w-64">{MATCH_SCORE_HELP}</TooltipContent>
    </Tooltip>
  );
}

export function CompareCheck({
  symbol,
  checked,
  disabled,
  onToggle,
}: {
  symbol: string;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <label className="flex size-11 cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        className="size-4 accent-foreground"
        checked={checked}
        disabled={disabled}
        aria-label={`Select ${symbol} to compare`}
        onChange={onToggle}
      />
    </label>
  );
}

export function OwnershipLabel({ owned }: { owned: boolean }) {
  if (owned) {
    return (
      <span className="inline-flex rounded-full border border-[var(--brand-green)]/30 bg-[var(--brand-green)]/10 px-2 py-0.5 text-xs text-[var(--brand-green)]">
        In portfolio
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">Not owned</span>;
}

export function FilterChip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border px-3 py-1 text-sm",
        pressed
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-background text-foreground",
      )}
    >
      {children}
    </button>
  );
}
