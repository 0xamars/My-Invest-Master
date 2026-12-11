import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Kpi({
  label,
  value,
  hint,
  icon,
  tone = "neutral",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "neutral" | "positive" | "negative";
  className?: string;
}) {
  return (
    <div className={cn("stat-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="stat-label">{label}</p>
        {icon ? (
          <span className="desk-empty-icon mb-0 size-9">{icon}</span>
        ) : null}
      </div>
      <p
        className={cn(
          "stat-value num",
          tone === "positive" && "num-pos",
          tone === "negative" && "num-neg",
        )}
      >
        {value}
      </p>
      {hint ? <p className="stat-sub">{hint}</p> : null}
    </div>
  );
}
