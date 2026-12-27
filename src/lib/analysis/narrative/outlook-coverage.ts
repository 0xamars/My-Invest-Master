/**
 * Post-parse Outlook coverage: drop foreign/generic items, then fill
 * distinctive EV+energy themes. Kept free of AI/cache imports so unit tests
 * can apply the same pass generate.ts runs before the final rewrite check.
 */
import { stripUnhookedSectorGenericItems } from "@/lib/analysis/narrative/parse";
import { fillMissingOutlookThemes } from "@/lib/analysis/narrative/outlook-fallback";
import { stripForeignOutlookItems } from "@/lib/analysis/narrative/outlook-lock";
import type {
  AnalysisNarrativeBundle,
  NarrativeContext,
} from "@/lib/analysis/narrative/types";

export function sanitizeOutlook(
  outlook: AnalysisNarrativeBundle["futureOutlook"],
  ctx: NarrativeContext,
): AnalysisNarrativeBundle["futureOutlook"] {
  const stripped = stripUnhookedSectorGenericItems(
    stripForeignOutlookItems(outlook, ctx),
    ctx,
  );
  const filled = fillMissingOutlookThemes(stripped, ctx);
  return {
    opportunities: filled.opportunities,
    risks: filled.risks,
  };
}

export function ensureOutlookCoverage(
  bundle: AnalysisNarrativeBundle,
  ctx: NarrativeContext,
): AnalysisNarrativeBundle {
  return {
    ...bundle,
    futureOutlook: sanitizeOutlook(bundle.futureOutlook, ctx),
  };
}
