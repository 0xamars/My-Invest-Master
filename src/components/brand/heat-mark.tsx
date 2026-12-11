import { cn } from "@/lib/utils";

/**
 * Placeholder Heat mark. Swap this component when a logo is chosen.
 * The favicon at /brand/heat-mark.svg is the same drawing.
 */
export function HeatMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("heat-mark size-8 shrink-0", className)}
      role="img"
      aria-label="InvestSalsa"
    >
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <text
        x="16"
        y="22"
        textAnchor="middle"
        fill="var(--primary-foreground)"
        style={{
          fontFamily: "var(--font-heat-sans), ui-sans-serif, sans-serif",
          fontWeight: 700,
          fontSize: 18,
        }}
      >
        S
      </text>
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
