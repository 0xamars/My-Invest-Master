import { HeatMark, HeatWordmark } from "@/components/brand/heat-mark";
import { MarketingHomeLink } from "@/components/layout/marketing-home-link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "icon" | "sidebar" | "hero" | "lockup";
  className?: string;
  asLink?: boolean;
  priority?: boolean;
}

const TAGLINE = "Retire, engineered.";

/** Paso tile. The only InvestSalsa mark. */
export function PasoMark({
  className,
  labelled = true,
}: {
  className?: string;
  labelled?: boolean;
}) {
  return <HeatMark className={className} labelled={labelled} />;
}

/** Text lockup: DM Sans “Invest” and Fraunces italic “Salsa”. */
export function BrandWordmark({
  className,
}: {
  className?: string;
  priority?: boolean;
}) {
  return <HeatWordmark className={className} />;
}

export function BrandTagline({ className }: { className?: string }) {
  return (
    <span className={cn("type-small font-normal text-[var(--fg-muted)]", className)}>
      {TAGLINE}
    </span>
  );
}

export function BrandLogo({
  variant = "sidebar",
  className,
  asLink = false,
  priority = false,
}: BrandLogoProps) {
  void priority;
  let content: React.ReactNode;

  switch (variant) {
    case "icon":
      content = <PasoMark className={className} />;
      break;

    case "hero":
      content = (
        <div className={cn("flex flex-col items-start gap-2", className)}>
          <span className="inline-flex items-center gap-3">
            <PasoMark className="size-14 sm:size-16" labelled={false} />
            <BrandWordmark className="h-16 sm:h-20 md:h-20" />
          </span>
          <BrandTagline className="text-sm" />
        </div>
      );
      break;

    default:
      content = (
        <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
          <PasoMark labelled={false} />
          <BrandWordmark />
        </div>
      );
      break;
  }

  if (asLink) {
    return (
      <MarketingHomeLink className="inline-flex shrink-0 items-center transition-opacity duration-200 hover:opacity-80">
        {content}
      </MarketingHomeLink>
    );
  }

  return content;
}
