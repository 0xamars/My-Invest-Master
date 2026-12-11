import { DiscoverStockSearch } from "@/components/invest/discover-stock-search";

export function DiscoverStocksSection() {
  return (
    <section
      className="budget-panel px-5 py-5"
      aria-labelledby="discover-stocks-title"
      data-discover-stocks="true"
    >
      <h2
        id="discover-stocks-title"
        className="text-sm font-semibold tracking-tight text-foreground"
      >
        Discover Stocks
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Look up a public company by name or ticker.
      </p>
      <DiscoverStockSearch />
    </section>
  );
}
