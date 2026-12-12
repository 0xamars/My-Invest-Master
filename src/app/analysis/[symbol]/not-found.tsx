import Link from "next/link";
import { INVEST_PATH } from "@/lib/chrome/nav";

export default function TickerNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-1 flex-col gap-3 py-16" data-ticker-not-found="1">
      <h1 className="text-lg font-semibold text-foreground">Ticker not found</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Financial Modeling Prep has no profile or price for that symbol.
        Check the letters and try again. Educational, not advice.
      </p>
      <Link href={INVEST_PATH} className="text-sm text-foreground underline">
        Back to Invest
      </Link>
    </div>
  );
}
