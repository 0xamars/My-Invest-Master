import type { HTMLAttributes, ReactNode } from "react";
import {
  DeskEmptyMark,
} from "@/components/layout/desk-empty-mark";
import { cn } from "@/lib/utils";
import type { RetirementVerdict } from "@/lib/retirement/dashboard";

export function RetirePageHeader({
  title,
  titleAddon,
  description,
  action,
}: {
  title: ReactNode;
  titleAddon?: ReactNode;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {typeof title === "string" ? (
            <h1 className="page-title">
              {title}
            </h1>
          ) : (
            title
          )}
          {titleAddon}
        </div>
        {description ? (
          <p className="page-description mt-0">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function RetirePanel({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("budget-panel", className)} {...rest}>
      {children}
    </div>
  );
}

export function RetireEmptyState({
  icon,
  mark = "retire",
  title,
  description,
  actions,
  art,
}: {
  icon?: ReactNode;
  mark?: "budget" | "invest" | "retire";
  title: string;
  description: string;
  actions?: ReactNode;
  art?: ReactNode;
}) {
  if (art) {
    return (
      <div className="empty-stack">
        {art}
        <p className="empty-stack-title">{title}</p>
        <p className="empty-stack-line">{description}</p>
        {actions ? <div className="empty-stack-actions">{actions}</div> : null}
      </div>
    );
  }

  return (
    <div className="premium-empty">
      {icon ? (
        <div className="desk-empty-icon">{icon}</div>
      ) : (
        <DeskEmptyMark kind={mark} />
      )}
      <p className="text-base font-semibold tracking-tight">{title}</p>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {actions ? <div className="mt-6 flex flex-wrap gap-4">{actions}</div> : null}
    </div>
  );
}

export function RetireVerdictChip({
  verdict,
  className,
}: {
  verdict: RetirementVerdict;
  className?: string;
}) {
  const label =
    verdict === "ahead"
      ? "Ahead"
      : verdict === "behind"
        ? "Behind"
        : verdict === "empty"
          ? "Inputs missing"
          : "On track";

  return (
    <span
      className={cn(
        "budget-available-chip justify-center",
        verdict === "ahead" && "budget-available-chip--healthy",
        verdict === "on-track" && "budget-available-chip--healthy",
        verdict === "behind" && "budget-available-chip--low",
        verdict === "empty" && "bg-muted text-muted-foreground",
        className,
      )}
    >
      {label}
    </span>
  );
}

export function RetireMoney({
  value,
  tone = "neutral",
  className,
}: {
  value: string;
  tone?: "in" | "out" | "danger" | "neutral";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "tabular-nums tracking-tight",
        tone === "in" && "text-[var(--brand-green-text)]",
        tone === "out" && "text-[var(--brand-orange-text)]",
        tone === "danger" && "text-[var(--fg-danger-text)]",
        className,
      )}
    >
      {value}
    </span>
  );
}

export function RetireDisclosure({
  title,
  children,
  defaultOpen = false,
  testId,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  testId?: string;
}) {
  return (
    <details
      className="budget-panel group px-5 py-4 sm:px-6"
      open={defaultOpen || undefined}
      data-retire-disclosure={testId}
    >
      <summary className="cursor-pointer list-none text-sm font-semibold tracking-tight marker:content-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-3">
          {title}
          <span className="text-xs font-medium text-muted-foreground group-open:hidden">
            Show
          </span>
          <span className="hidden text-xs font-medium text-muted-foreground group-open:inline">
            Hide
          </span>
        </span>
      </summary>
      <div className="mt-4 space-y-4">{children}</div>
    </details>
  );
}

export function RetireField({
  id,
  label,
  hint,
  children,
}: {
  id?: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-xs font-medium text-muted-foreground"
      >
        {label}
      </label>
      {children}
      {hint ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
