import Link from "next/link";
import { Landmark, PieChart, Sunrise, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  homeOverviewFigureRows,
  type HomeOverviewCardModel,
  type HomeOverviewFigureRow,
} from "@/lib/journey/home-overview-cards";
import { cn } from "@/lib/utils";

function FigureValue({ row }: { row: HomeOverviewFigureRow }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{row.label}</dt>
      <dd
        className={cn(
          "mt-1 break-words font-semibold tracking-tight text-foreground tabular-nums",
          row.role === "primary"
            ? "text-[1.65rem] leading-tight"
            : "text-base leading-snug",
        )}
      >
        {row.value}
      </dd>
    </div>
  );
}

export function HomeOverviewFigures({ card }: { card: HomeOverviewCardModel }) {
  const rows = homeOverviewFigureRows(card);
  if (rows.length === 0) return null;
  return (
    <dl className="flex flex-col gap-4">
      {rows.map((row) => (
        <FigureValue key={`${row.role}-${row.label}`} row={row} />
      ))}
    </dl>
  );
}

const PILLAR_ICON: Record<HomeOverviewCardModel["id"], LucideIcon> = {
  budget: Landmark,
  invest: PieChart,
  retire: Sunrise,
};

const quietLinkClass =
  "rounded-sm font-medium text-foreground underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none";

const actionButtonClass =
  "min-h-11 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function HomeOverviewCard({ card }: { card: HomeOverviewCardModel }) {
  const state = card.pending ? "pending" : card.empty ? "empty" : "ready";
  const titleId = `home-${card.id}-title`;
  const Icon = PILLAR_ICON[card.id];

  return (
    <section
      className="budget-panel flex h-full min-h-52 flex-col px-6 py-6"
      data-home-section={card.id}
      data-home-state={state}
      aria-labelledby={titleId}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id={titleId}
          className="type-eyebrow text-muted-foreground"
        >
          {card.title}
        </h2>
        <span className="desk-empty-icon mb-0 size-9">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="mt-4 flex flex-1 flex-col gap-4">
        {card.pending ? (
          <p className="text-sm leading-relaxed text-muted-foreground" role="status">
            {card.pending}
          </p>
        ) : card.empty ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm leading-relaxed text-foreground">
              {card.empty.message}
            </p>
            <Button
              variant="outline"
              size="sm"
              className={actionButtonClass}
              render={<Link href={card.empty.action.href} />}
            >
              {card.empty.action.label}
            </Button>
          </div>
        ) : (
          <HomeOverviewFigures card={card} />
        )}
        {card.note ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {card.note.text}{" "}
            <Link href={card.note.href} className={quietLinkClass}>
              {card.note.actionLabel}
            </Link>
          </p>
        ) : null}
        {card.disclaimer ? (
          <p className="mt-auto pt-1 text-xs text-muted-foreground">
            {card.disclaimer}
          </p>
        ) : null}
      </div>
      <div className="mt-5">
        <Button
          size="sm"
          className={cn(actionButtonClass, "w-full")}
          render={<Link href={card.button.href} />}
        >
          {card.button.label}
        </Button>
      </div>
    </section>
  );
}
