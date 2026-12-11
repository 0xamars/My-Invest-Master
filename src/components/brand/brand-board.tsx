import { ThemeMarks, ThemeWordmarks } from "@/components/brand/theme-logos";
import {
  BRAND_PALETTE_ROLES,
  brandTheme,
  paletteHex,
  type BrandMode,
  type BrandModeName,
  type BrandThemeId,
} from "@/lib/brand/themes";

function Swatches({ mode }: { mode: BrandMode }) {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
      {BRAND_PALETTE_ROLES.map((role) => {
        const hex = paletteHex(mode, role);
        return (
          <li key={role} className="min-w-0">
            <div className="h-12 rounded-md border border-black/10" style={{ background: hex }} />
            <p className="mt-1.5 text-xs font-medium capitalize" style={{ color: "var(--foreground)" }}>
              {role}
            </p>
            <p className="font-mono text-[11px]" style={{ color: "var(--muted-foreground)" }}>
              {hex}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Tone({
  modeName,
  mode,
}: {
  modeName: BrandModeName;
  mode: BrandMode;
}) {
  return (
    <section
      className={`brand-tone-${modeName} flex min-w-0 flex-1 flex-col gap-6 p-8`}
      style={{ background: "var(--background)", color: "var(--foreground)" }}
      data-board-tone={modeName}
    >
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <ThemeMarks />
          <ThemeWordmarks />
        </div>
        <div className="flex items-center gap-2">
          <ThemeMarks />
          <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
            32px
          </span>
          <ThemeMarks className="size-4" />
          <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
            16px
          </span>
        </div>
      </div>
      <p className="text-sm font-semibold capitalize">{modeName}</p>
      <Swatches mode={mode} />
      <div className="mt-auto flex items-center gap-3">
        <span
          className="inline-flex h-10 items-center rounded-[var(--radius)] px-4 text-sm font-medium"
          style={{
            background:
              mode.gradientFrom === mode.gradientTo
                ? mode.primary
                : `linear-gradient(128deg, ${mode.gradientFrom}, ${mode.gradientTo})`,
            color: mode.primaryForeground,
          }}
        >
          Open Budget
        </span>
        <span className="text-sm" style={{ color: "var(--muted-foreground)" }}>
          Button text on primary
        </span>
      </div>
    </section>
  );
}

export function BrandBoard({ id }: { id: BrandThemeId }) {
  const theme = brandTheme(id);
  return (
    <div
      className="brand-board mx-auto flex w-[1400px] flex-col"
      data-brand-board={id}
      style={{ minHeight: 860 }}
    >
      <header className="flex items-end justify-between gap-6 px-8 py-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Direction {id.toUpperCase()}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{theme.name}</h1>
          <p className="mt-1 text-base text-muted-foreground">{theme.line}</p>
        </div>
        <p className="text-sm text-muted-foreground">InvestSalsa</p>
      </header>
      <div className="flex flex-1 border-t border-border">
        <Tone modeName="light" mode={theme.light} />
        <Tone modeName="dark" mode={theme.dark} />
      </div>
    </div>
  );
}
