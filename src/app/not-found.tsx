import Link from "next/link";
import { INVEST_PATH } from "@/lib/chrome/nav";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-1 flex-col gap-3 py-16">
      <h1 className="text-lg font-semibold text-foreground">Page not found</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        That link does not match a page in InvestSalsa.
      </p>
      <Link href={INVEST_PATH} className="text-sm text-foreground underline">
        Back to Invest
      </Link>
    </div>
  );
}
