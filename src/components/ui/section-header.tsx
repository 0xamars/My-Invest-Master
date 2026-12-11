import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
  heading = "h2",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  heading?: "h1" | "h2";
  className?: string;
}) {
  const Title = heading;
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0 space-y-1">
        {eyebrow ? <p className="type-eyebrow text-muted-foreground">{eyebrow}</p> : null}
        <Title className={heading === "h1" ? "page-title text-foreground" : "type-h3 text-foreground"}>
          {title}
        </Title>
        {subtitle ? (
          <p className="type-small max-w-2xl text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}
