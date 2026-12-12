import { parseEnvFlag } from "@/lib/flags/env";
import { outlookListText } from "@/lib/analysis/narrative/types";
import type { AnalysisNarrativeBundle } from "@/lib/analysis/narrative/types";

/**
 * Discover AI copy stays off until this is exactly `1` or `true`.
 * Unset, `0`, and `false` show the placeholders and do not call OpenRouter.
 */
export function isDiscoverAiEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return parseEnvFlag(env.DISCOVER_AI_ENABLED);
}

export const DISCOVER_PLACEHOLDER = {
  overview: "AI overview coming soon",
  opportunity: "AI opportunity coming soon",
  risk: "AI risk coming soon",
} as const;

export type DiscoverSectionId = keyof typeof DISCOVER_PLACEHOLDER;

export type DiscoverNarrativeInput = {
  source: "ai" | "cache" | "fallback";
  overview: string;
  opportunity: string;
  risk: string;
};

export type DiscoverSections = {
  overview: string;
  opportunity: string;
  risk: string;
  /** True when every section is the intentional placeholder. */
  placeholder: boolean;
  /** True when a live summary failed and the page should keep the ticker only. */
  omitted: boolean;
};

export function discoverSectionIsPlaceholder(
  id: DiscoverSectionId,
  text: string,
): boolean {
  return text === DISCOVER_PLACEHOLDER[id];
}

function placeholderSections(): DiscoverSections {
  return {
    overview: DISCOVER_PLACEHOLDER.overview,
    opportunity: DISCOVER_PLACEHOLDER.opportunity,
    risk: DISCOVER_PLACEHOLDER.risk,
    placeholder: true,
    omitted: false,
  };
}

function pick(value: string, id: DiscoverSectionId): string {
  const text = value.trim();
  return text || DISCOVER_PLACEHOLDER[id];
}

/**
 * Live AI text only when the switch is on and the bundle came from the model
 * or the per-ticker daily cache. A fallback draft stays behind the placeholder.
 */
export function discoverSections(input: {
  enabled: boolean;
  narrative: DiscoverNarrativeInput | null;
}): DiscoverSections {
  const narrative =
    input.enabled &&
    input.narrative &&
    (input.narrative.source === "ai" || input.narrative.source === "cache")
      ? input.narrative
      : null;
  if (!narrative) return placeholderSections();

  const overview = pick(narrative.overview, "overview");
  const opportunity = pick(narrative.opportunity, "opportunity");
  const risk = pick(narrative.risk, "risk");
  return {
    overview,
    opportunity,
    risk,
    placeholder:
      discoverSectionIsPlaceholder("overview", overview) &&
      discoverSectionIsPlaceholder("opportunity", opportunity) &&
      discoverSectionIsPlaceholder("risk", risk),
    omitted: false,
  };
}

/** Map the recovered narrative bundle onto the three Discover sections. */
export function narrativeToDiscoverInput(
  source: DiscoverNarrativeInput["source"],
  bundle: Pick<AnalysisNarrativeBundle, "fundamentalOverview" | "summary" | "futureOutlook">,
): DiscoverNarrativeInput {
  const overview =
    bundle.fundamentalOverview.trim() || bundle.summary.trim();
  return {
    source,
    overview,
    opportunity: outlookListText(bundle.futureOutlook.opportunities),
    risk: outlookListText(bundle.futureOutlook.risks),
  };
}
