"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AnalysisForecastPanel } from "@/components/analysis/analysis-forecast-panel";
import { AnalysisFundamentalPanel } from "@/components/analysis/analysis-fundamental-panel";
import { AnalysisRatingRadar } from "@/components/analysis/analysis-rating-radar";
import { ScoreBar } from "@/components/analysis/score-bar";
import { useAnalysisNarrative } from "@/hooks/use-analysis-narrative";
import type { InvestSalsaRating } from "@/lib/analysis/rating/types";
import { isFilingContextBullet } from "@/lib/analysis/narrative/parse";
import type { AnalysisForecast } from "@/lib/analysis/forecast";
import type { ForecastHistoryPoint } from "@/lib/analysis/forecast-chart";
import type { AnalysisRecentEvent } from "@/lib/analysis/recent-events";
import type { NarrativeOutlookItem } from "@/lib/analysis/narrative/types";
import { formatScore10 } from "@/lib/analysis/rating/score-display";
import {
  formatDrawdownPct,
  relativeDepthHint,
  RELATIVE_DEPTH_TOOLTIP,
} from "@/lib/analysis/rating/relative-drawdown";
import {
  extensionLocationHint,
  priceZoneLocationHint,
  scoreChipStyle,
  scoreHeatTextClass,
  scoreTextStyle,
  TECH_BLOOD_CHIP_CLASS,
} from "@/lib/analysis/rating/tech-palette";
import { cn } from "@/lib/utils";

/** Shared chip style for Price zone + Price mean extension. */
const TECH_CHIP_CLASS =
  "max-w-full border text-left text-xs font-medium uppercase tracking-wide whitespace-normal";

function ZoneChip({
  zone,
  label,
  score,
}: {
  zone: string | null | undefined;
  label: string | null | undefined;
  score: number | null | undefined;
}) {
  // BLOOD IN THE STREETS! — forced red chip regardless of numeric score band.
  if (zone === "grey") {
    return (
      <Badge
        variant="outline"
        className={cn(TECH_CHIP_CLASS, TECH_BLOOD_CHIP_CLASS)}
      >
        {label ?? "Unavailable"}
      </Badge>
    );
  }

  const chipStyle = scoreChipStyle(score);
  return (
    <Badge
      variant="outline"
      className={cn(
        TECH_CHIP_CLASS,
        !chipStyle && "border-border bg-muted/40 text-muted-foreground",
      )}
      style={chipStyle}
    >
      {label ?? "Unavailable"}
    </Badge>
  );
}

function ExtensionChip({
  label,
  score,
}: {
  label: string | null | undefined;
  score: number | null | undefined;
}) {
  if (!label) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }
  const chipStyle = scoreChipStyle(score);
  return (
    <Badge
      variant="outline"
      className={cn(
        TECH_CHIP_CLASS,
        !chipStyle && "border-border bg-muted/40 text-muted-foreground",
      )}
      style={chipStyle}
    >
      {label}
    </Badge>
  );
}

function SectionHint({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="ml-1 inline-flex flex-col items-start align-middle">
      <button
        type="button"
        className="inline-flex size-4 items-center justify-center rounded-full border border-border/70 text-[9px] font-semibold text-muted-foreground hover:text-foreground"
        aria-label="More info"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        ?
      </button>
      {open ? (
        <span
          role="note"
          className="mt-1 max-w-xs text-xs font-normal normal-case leading-snug tracking-normal text-muted-foreground"
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}

function NarrativeSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="h-3 animate-pulse rounded bg-muted/70" />
      <div className="h-3 w-4/5 animate-pulse rounded bg-muted/70" />
      <div className="h-3 w-2/3 animate-pulse rounded bg-muted/70" />
    </div>
  );
}

function OutlookNumberedList({ items }: { items: NarrativeOutlookItem[] }) {
  return (
    <ol className="mt-1.5 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-muted-foreground">
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`}>
          <span className="font-semibold text-foreground">
            {item.title.replace(/[.]+$/, "")}.
          </span>{" "}
          {item.body}
        </li>
      ))}
    </ol>
  );
}

export function AnalysisRatingSection({
  rating,
  symbol,
  name,
  description,
  recentEvents,
  forecast,
  forecastHistory,
  price,
  currency,
  isLoading,
  includeNarrative = true,
}: {
  rating: InvestSalsaRating | null;
  symbol?: string;
  name?: string | null;
  description?: string | null;
  recentEvents?: AnalysisRecentEvent[];
  forecast?: AnalysisForecast | null;
  forecastHistory?: ForecastHistoryPoint[] | null;
  price?: number | null;
  currency?: string | null;
  isLoading?: boolean;
  /** AI summary/outlook grounded in FMP/rating context. */
  includeNarrative?: boolean;
}) {
  const {
    bundle: narrative,
    loading: narrativeLoading,
    error: narrativeError,
    periodLabel: narrativePeriodLabel,
    retry: retryNarrative,
  } = useAnalysisNarrative({
    symbol: includeNarrative ? symbol : undefined,
    name,
    description,
    rating,
    recentEvents,
    forecast,
    price,
  });
  const [techDetailsOpen, setTechDetailsOpen] = useState(false);

  if (isLoading && !rating) {
    return (
      <Card className="surface-card border-primary/20 shadow-none">
        <CardContent className="flex min-h-[220px] items-center justify-center text-sm text-muted-foreground">
          Computing InvestSalsa Rating…
        </CardContent>
      </Card>
    );
  }

  if (!rating) {
    return (
      <Card className="surface-card shadow-none">
        <CardContent className="flex min-h-[160px] items-center justify-center text-sm text-muted-foreground">
          Rating unavailable for this ticker.
        </CardContent>
      </Card>
    );
  }

  const { fundamental, technical } = rating;
  const summaryBullets = narrative?.summaryBullets?.length
    ? narrative.summaryBullets
    : narrative?.summary
      ? [narrative.summary]
      : [];
  const showFilingFooter = summaryBullets.some((b) => isFilingContextBullet(b));
  const zoneHint = priceZoneLocationHint(technical.fib.zone);
  const relative = technical.fib.relative;
  const relativeHint = relativeDepthHint(relative.status);
  const drawdownLabel = formatDrawdownPct(relative.drawdown);
  // Absolute label/color story — chip uses absolute zone score when present.
  const absoluteChipScore =
    technical.fib.absoluteScore ?? technical.fib.score;

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="surface-card overflow-visible border-primary/25 shadow-none">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Overview</CardTitle>
                  <CardDescription>Scores on a 0–10 scale</CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="border-border/70 text-[10px] font-normal uppercase tracking-wide text-muted-foreground"
                >
                  Confidence {rating.confidence}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
              <div
                className={cn(
                  "flex size-32 flex-col items-center justify-center rounded-full border-2 border-primary/35 bg-primary/5",
                  scoreHeatTextClass(rating.score),
                )}
                style={scoreTextStyle(rating.score)}
              >
                <span className="text-4xl font-semibold tabular-nums tracking-tight">
                  {formatScore10(rating.score)}
                </span>
                <span className="mt-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {rating.label ?? "N/A"}
                </span>
              </div>
              <div className="grid w-full grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Fundamental
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 text-lg font-semibold tabular-nums",
                      scoreHeatTextClass(fundamental.score),
                    )}
                    style={scoreTextStyle(fundamental.score)}
                  >
                    {fundamental.nonOperatingVehicle
                      ? "N/A"
                      : formatScore10(fundamental.score)}
                  </p>
                  {fundamental.nonOperatingVehicle ? (
                    <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                      {fundamental.nonOperatingVehicle.label.toUpperCase()}{" "}
                      vehicle
                    </p>
                  ) : null}
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Technical
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 text-lg font-semibold tabular-nums",
                      scoreHeatTextClass(technical.score),
                    )}
                    style={scoreTextStyle(technical.score)}
                  >
                    {formatScore10(technical.score)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="surface-card overflow-visible shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Score mix</CardTitle>
              <CardDescription>
                Financial Strength · Profitability · Growth · Valuation · Price
                Action
              </CardDescription>
            </CardHeader>
            <CardContent className="min-w-0 overflow-visible">
              <AnalysisRatingRadar axes={rating.radar} />
            </CardContent>
          </Card>
        </div>

        <Card className="surface-card min-w-0 overflow-x-hidden shadow-none" data-forecast-card="1">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Forecast</CardTitle>
            <CardDescription>Street consensus</CardDescription>
          </CardHeader>
          <CardContent className="min-w-0">
            <AnalysisForecastPanel
              forecast={forecast}
              price={price}
              history={forecastHistory}
              currency={currency}
            />
          </CardContent>
        </Card>

        <div className={includeNarrative ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
          {includeNarrative ? (
          <div className="space-y-4">
            <Card className="surface-card shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">InvestSalsa Summary</CardTitle>
                <CardDescription>
                  Generated from FMP and rating context — not part of the score.
                </CardDescription>
                {narrativePeriodLabel ? (
                  <p className="text-[11px] leading-snug text-muted-foreground/80">
                    {narrativePeriodLabel}
                  </p>
                ) : null}
              </CardHeader>
              <CardContent className="space-y-3">
                {narrativeLoading && summaryBullets.length === 0 ? (
                  <NarrativeSkeleton label="Generating…" />
                ) : narrativeError ? (
                  <div className="space-y-2">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {narrativeError}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={retryNarrative}
                    >
                      Retry
                    </Button>
                  </div>
                ) : summaryBullets.length ? (
                  <ul className="list-disc space-y-1 pl-4 text-sm leading-relaxed text-muted-foreground">
                    {summaryBullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Summary unavailable. Scores above are unchanged.
                  </p>
                )}
                {showFilingFooter ? (
                  <p className="text-[11px] leading-snug text-muted-foreground/80">
                    Filing context — not part of the InvestSalsa score.
                  </p>
                ) : null}
                <p className="text-[11px] leading-snug text-muted-foreground/80">
                  Cached figures. Educational, not advice.
                </p>
              </CardContent>
            </Card>
            <Card className="surface-card shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Future outlook</CardTitle>
                <CardDescription>
                  Generated opportunities and risks — not part of the score.
                </CardDescription>
                {narrativePeriodLabel ? (
                  <p className="text-[11px] leading-snug text-muted-foreground/80">
                    {narrativePeriodLabel}
                  </p>
                ) : null}
              </CardHeader>
              <CardContent className="space-y-4">
                {narrativeLoading && !narrative ? (
                  <NarrativeSkeleton label="Generating…" />
                ) : narrativeError ? (
                  <p className="text-sm text-muted-foreground">
                    Outlook will appear when summary generates.
                  </p>
                ) : (
                  <>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Future opportunities
                      </p>
                      {narrative?.futureOutlook.opportunities.length ? (
                        <OutlookNumberedList
                          items={narrative.futureOutlook.opportunities}
                        />
                      ) : (
                        <p className="mt-1.5 text-sm text-muted-foreground">
                          No grounded opportunities listed.
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Key risks
                      </p>
                      {narrative?.futureOutlook.risks.length ? (
                        <OutlookNumberedList
                          items={narrative.futureOutlook.risks}
                        />
                      ) : (
                        <p className="mt-1.5 text-sm text-muted-foreground">
                          No grounded risks listed.
                        </p>
                      )}
                    </div>
                    {narrative &&
                    (narrative.futureOutlook.opportunities.length > 0 ||
                      narrative.futureOutlook.risks.length > 0) ? (
                      <p className="text-[11px] leading-snug text-muted-foreground/80">
                        Forward-looking context — not part of the InvestSalsa
                        score.
                      </p>
                    ) : null}
                  </>
                )}
                <p className="text-[11px] leading-snug text-muted-foreground/80">
                  Cached figures. Educational, not advice.
                </p>
              </CardContent>
            </Card>
          </div>
          ) : null}

          <div className="space-y-4">
          <AnalysisFundamentalPanel
            fundamental={fundamental}
            narrative={includeNarrative ? narrative : null}
            narrativeLoading={includeNarrative && narrativeLoading}
          />

          <Card className="surface-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Technical Assessment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {includeNarrative && narrativeLoading && !narrative?.technicalOverview ? (
                <NarrativeSkeleton label="Generating…" />
              ) : includeNarrative && narrative?.technicalOverview ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {narrative.technicalOverview}
                </p>
              ) : includeNarrative ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Overview unavailable. Technical scores below are unchanged.
                </p>
              ) : null}
              <div className="rounded-xl border border-border/60 bg-muted/15 px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      Price zone
                    </p>
                    <div className="mt-1.5">
                      <ZoneChip
                        zone={technical.fib.zone}
                        label={technical.fib.zoneLabel}
                        score={absoluteChipScore}
                      />
                    </div>
                    {zoneHint ? (
                      <p className="mt-1.5 text-xs leading-snug text-muted-foreground">
                        {zoneHint}
                      </p>
                    ) : null}
                  </div>
                  <p
                    className={cn(
                      "shrink-0 text-sm font-semibold tabular-nums",
                      scoreHeatTextClass(technical.fib.score),
                    )}
                    style={scoreTextStyle(technical.fib.score)}
                  >
                    {formatScore10(technical.fib.score)}
                  </p>
                </div>

                <div className="mt-3 border-t border-border/50 pt-3">
                  <p className="flex items-center text-[11px] uppercase tracking-wide text-muted-foreground">
                    Vs its own history
                    <SectionHint text={RELATIVE_DEPTH_TOOLTIP} />
                  </p>
                  {!relative.available ? (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Not enough history for this stock’s own depth
                    </p>
                  ) : (
                    <div className="mt-1.5 space-y-1">
                      <ExtensionChip
                        label={relative.statusLabel}
                        score={relative.score}
                      />
                      {drawdownLabel ? (
                        <p className="text-xs font-medium tabular-nums text-foreground/80">
                          {drawdownLabel}
                        </p>
                      ) : null}
                      {relativeHint ? (
                        <p className="text-xs leading-snug text-muted-foreground">
                          {relativeHint}
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>

                {narrative?.technical.priceZone ? (
                  <p className="mt-2 text-xs leading-snug text-muted-foreground">
                    {narrative.technical.priceZone}
                  </p>
                ) : null}
                <ScoreBar score={technical.fib.score} className="mt-2" />
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/15 px-3 py-2.5">
                <p className="mb-2 text-[11px] uppercase tracking-wide text-muted-foreground">
                  Price mean extension
                </p>
                {narrative?.technical.meanExtension ? (
                  <p className="mb-2 text-xs leading-snug text-muted-foreground">
                    {narrative.technical.meanExtension}
                  </p>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-1.5 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => setTechDetailsOpen((v) => !v)}
                >
                  {techDetailsOpen ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                  {techDetailsOpen ? "Hide details" : "Show details"}
                </Button>
                {techDetailsOpen ? (
                <div className="mt-2 divide-y divide-border/50 border-t border-border/50 pt-2">
                  {(
                    [
                      { key: "h4" as const },
                      { key: "daily" as const },
                      { key: "weekly" as const },
                    ] as const
                  ).map(({ key }) => {
                    const tf = technical[key];
                    const locationHint = extensionLocationHint(tf.heat);
                    return (
                      <div
                        key={key}
                        className="py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium tracking-wide">
                              {tf.label}
                            </p>
                            <div className="mt-1.5">
                              {!tf.available ? (
                                <p className="text-xs text-muted-foreground">
                                  Not enough history
                                </p>
                              ) : (
                                <>
                                  <ExtensionChip
                                    label={tf.heatLabel}
                                    score={tf.score}
                                  />
                                  {locationHint ? (
                                    <p className="mt-1.5 text-xs leading-snug text-muted-foreground">
                                      {locationHint}
                                    </p>
                                  ) : null}
                                </>
                              )}
                            </div>
                          </div>
                          <p
                            className={cn(
                              "shrink-0 text-sm font-semibold tabular-nums",
                              scoreHeatTextClass(tf.score),
                            )}
                            style={scoreTextStyle(tf.score)}
                          >
                            {formatScore10(tf.score)}
                          </p>
                        </div>
                        <ScoreBar
                          score={tf.score}
                          available={tf.available}
                          className="mt-2"
                        />
                      </div>
                    );
                  })}
                </div>
                ) : null}
              </div>
            </CardContent>
          </Card>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
