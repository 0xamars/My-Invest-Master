import { TickerLookup } from "@/components/ticker/ticker-lookup";

export function DiscoverSearchPanel() {
  return (
    <section className="budget-panel px-5 py-5" aria-labelledby="discover-search-title">
      <h2
        id="discover-search-title"
        className="text-sm font-semibold tracking-tight text-foreground"
      >
        Search
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Look up a public company by name or ticker.
      </p>
      <TickerLookup
        className="mt-4 max-w-xl"
        destination="discover"
      />
    </section>
  );
}
