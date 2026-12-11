import { cn } from "@/lib/utils";

/**
 * Paso: two mango steps in a tomato tile.
 * The same drawing is the favicon at /brand/paso-mark.svg.
 */
export function HeatMark({
  className,
  labelled = true,
}: {
  className?: string;
  labelled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("heat-mark size-8 shrink-0", className)}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? "InvestSalsa" : undefined}
      aria-hidden={labelled ? undefined : true}
    >
      <rect width="32" height="32" rx="8" fill="#C42B18" />
      <rect x="3" y="18" width="16" height="10" rx="3" fill="#FFC04A" />
      <rect x="13" y="4" width="16" height="10" rx="3" fill="#FFC04A" />
    </svg>
  );
}

/** DM Sans “Invest” and Fraunces italic “Salsa”. */
export function HeatWordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 40"
      className={cn("heat-wordmark h-9 w-auto md:h-11", className)}
      role="img"
      aria-label="InvestSalsa"
    >
      <text
        x="0"
        y="30"
        fill="var(--foreground)"
        style={{
          fontFamily: "var(--font-heat-sans), ui-sans-serif, sans-serif",
          fontWeight: 600,
          fontSize: 28,
          letterSpacing: "-0.4px",
        }}
      >
        Invest
        <tspan
          dx="5"
          fill="var(--primary)"
          style={{
            fontFamily: "var(--font-heat-display), ui-serif, serif",
            fontStyle: "italic",
            fontWeight: 600,
            letterSpacing: "-0.3px",
          }}
        >
          Salsa
        </tspan>
      </text>
    </svg>
  );
}
