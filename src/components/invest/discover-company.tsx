import { StockPriceCard } from "@/components/invest/stock-price-card";
import { DiscoverSearchPanel } from "@/components/invest/discover-search";
import { DiscoverStocksSection } from "@/components/invest/discover-stocks";
import { InvestToolsNav } from "@/components/layout/invest-tools-nav";
import { RetirePageHeader } from "@/components/retirement/retire-ui";
import {
  DISCOVER_PLACEHOLDER,
  discoverSectionIsPlaceholder,
  type DiscoverSectionId,
  type DiscoverSections,
} from "@/lib/invest/discover-sections";
import type { DiscoverRatingView } from "@/lib/invest/discover-rating";

const SECTION_ORDER: { id: DiscoverSectionId; title: string }[] = [
  { id: "overview", title: "Overview" },
  { id: "opportunity", title: "Opportunity" },
  { id: "risk", title: "Risk" },
];

export function DiscoverCompanyView({
  overview,
  symbol,
  name,
  rating,
  sections,
  unavailable,
}: {
  overview: boolean;
  symbol: string;
  name: string | null;
  rating: DiscoverRatingView;
  sections: DiscoverSections;
  unavailable: string | null;
}) {
  return (
    <div className="desk-stack" data-invest-discover="company">
      <InvestToolsNav overview={overview} />
      <RetirePageHeader
        title={name?.trim() ? name : symbol}
        description={`${symbol}. Educational, not advice.`}
      />

      {overview ? <DiscoverStocksSection /> : <DiscoverSearchPanel />}

      <section
        className="budget-panel px-5 py-5"
        aria-labelledby="discover-rating-title"
        data-discover-rating={rating.available ? "ready" : "unavailable"}
      >
        <h2
          id="discover-rating-title"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          Rating
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          A summary of the loaded figures, on a 0–10 scale. Not a buy or sell signal.
        </p>
        {rating.available && rating.score10 ? (
          <>
            <p className="mt-4 text-3xl font-semibold tabular-nums tracking-tight text-foreground">
              {rating.score10}
            </p>
            {rating.label ? (
              <p className="mt-1 text-sm text-muted-foreground">{rating.label}</p>
            ) : null}
            {rating.pillars.length > 0 ? (
              <ul className="mt-4 grid list-none grid-cols-2 gap-3 sm:grid-cols-3">
                {rating.pillars.map((pillar) => (
                  <li
                    key={pillar.label}
                    className="rounded-[var(--radius)] border border-border px-3 py-2"
                  >
                    <p className="text-xs text-muted-foreground">{pillar.label}</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                      {pillar.score10}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {unavailable ??
              "Rating unavailable. The cached figures are not enough to summarize."}
          </p>
        )}
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Educational, not advice.
        </p>
      </section>

      <StockPriceCard symbol={symbol} />

      {sections.omitted
        ? null
        : SECTION_ORDER.map((section) => {
            const text = sections[section.id];
            const placeholder = discoverSectionIsPlaceholder(section.id, text);
            return (
              <section
                key={section.id}
                className="budget-panel px-5 py-5"
                aria-labelledby={`discover-${section.id}-title`}
              >
                <h2
                  id={`discover-${section.id}-title`}
                  className="text-sm font-semibold tracking-tight text-foreground"
                >
                  {section.title}
                </h2>
                <p
                  className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground"
                  data-discover-section={section.id}
                  data-discover-placeholder={placeholder ? "true" : "false"}
                >
                  {placeholder ? DISCOVER_PLACEHOLDER[section.id] : text}
                </p>
              </section>
            );
          })}
    </div>
  );
}
