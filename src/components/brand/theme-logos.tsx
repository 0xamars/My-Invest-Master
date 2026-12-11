import type { BrandThemeId } from "@/lib/brand/themes";
import { cn } from "@/lib/utils";

function MarkA({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8 shrink-0", className)}
      role="img"
      aria-label="InvestSalsa"
    >
      <rect width="32" height="32" rx="7" fill="var(--brand-mark-tile, #15243F)" />
      <path d="M6.5 8 L14 25 L16.2 25 L8.7 8 Z" fill="#A78BFF" />
      <path d="M25.5 8 L18 25 L15.8 25 L23.3 8 Z" fill="#C8F04A" />
    </svg>
  );
}

function MarkB({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8 shrink-0", className)}
      role="img"
      aria-label="InvestSalsa"
    >
      <path
        d="M21.5 8.2c-1.4 1.5-2.6 2.2-4 2.4C13 11.4 9.5 15.2 9.5 20.4 9.5 25.2 12.8 28 16.6 28c4.2 0 7.2-3.2 6.8-8.4-.3-3.8-2.2-6.4-4.4-7.8"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M21.5 8.2c1.2-2.6 4.6-2.4 5.2-.2"
        fill="none"
        stroke="var(--brand-accent)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M24.2 5.2c2.4.2 3.6 2 2.2 3.2-1.6-.2-2.8-1-3.4-2.2.2-.6.6-1 .1-1z"
        fill="var(--brand-accent)"
      />
    </svg>
  );
}

function MarkC({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8 shrink-0", className)}
      role="img"
      aria-label="InvestSalsa"
    >
      <rect x="3" y="19" width="10" height="10" rx="2" fill="var(--brand-gradient-from)" />
      <rect x="11" y="11" width="10" height="10" rx="2" fill="var(--primary)" />
      <rect x="19" y="3" width="10" height="10" rx="2" fill="var(--brand-accent)" />
    </svg>
  );
}

const MARKS: Record<BrandThemeId, typeof MarkA> = {
  a: MarkA,
  b: MarkB,
  c: MarkC,
};

export function ThemeMarks({
  variant = "lockup",
  className,
}: {
  variant?: "lockup" | "icon";
  className?: string;
}) {
  return (
    <>
      {(Object.keys(MARKS) as BrandThemeId[]).map((id) => {
        const Mark = MARKS[id];
        const slot = variant === "icon" ? "brand-icon-theme" : "brand-mark";
        return <Mark key={id} className={cn(slot, `${slot}-${id}`, className)} />;
      })}
    </>
  );
}

function Word({
  id,
  investFamily,
  salsaFamily,
  size,
  gap,
  tracking,
  salsaStyle,
  salsaFill,
  width,
}: {
  id: BrandThemeId;
  investFamily: string;
  salsaFamily: string;
  size: number;
  gap: number;
  tracking: string;
  salsaStyle?: "italic" | "normal";
  salsaFill: string;
  width: number;
}) {
  return (
    <svg
      viewBox={`0 0 ${width} 40`}
      className={cn(
        "brand-wordmark-theme h-9 w-auto md:h-11",
        `brand-wordmark-${id}`,
      )}
      role="img"
      aria-label="InvestSalsa"
    >
      <text
        x="0"
        y="31"
        fill="var(--foreground)"
        style={{
          fontFamily: investFamily,
          fontWeight: id === "a" ? 700 : id === "b" ? 600 : 500,
          fontSize: size,
          letterSpacing: tracking,
        }}
      >
        Invest
        <tspan
          dx={gap}
          fill={salsaFill}
          style={{
            fontFamily: salsaFamily,
            fontWeight: id === "a" ? 700 : id === "b" ? 600 : 500,
            fontStyle: salsaStyle ?? "normal",
            letterSpacing: tracking,
          }}
        >
          Salsa
        </tspan>
      </text>
    </svg>
  );
}

export function ThemeWordmarks({ className }: { className?: string }) {
  return (
    <span className={cn("brand-theme-wordmarks", className)}>
      <Word
        id="a"
        investFamily="var(--font-brand-a)"
        salsaFamily="var(--font-brand-a)"
        size={28}
        gap={6}
        tracking="-1.2px"
        salsaFill="var(--brand-primary-text)"
        width={154}
      />
      <Word
        id="b"
        investFamily="var(--font-brand-b-sans)"
        salsaFamily="var(--font-brand-b-display)"
        size={28}
        gap={5}
        tracking="-0.4px"
        salsaStyle="italic"
        salsaFill="var(--primary)"
        width={160}
      />
      <Word
        id="c"
        investFamily="var(--font-brand-c)"
        salsaFamily="var(--font-brand-c)"
        size={26}
        gap={10}
        tracking="1.1px"
        salsaFill="var(--brand-primary-text)"
        width={166}
      />
    </span>
  );
}
