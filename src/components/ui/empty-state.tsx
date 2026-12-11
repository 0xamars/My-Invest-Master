import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("empty-stack", className)} data-empty-state="panel">
      {icon ? <div className="desk-empty-icon">{icon}</div> : null}
      <p className="empty-stack-title">{title}</p>
      {description ? <p className="empty-stack-line">{description}</p> : null}
      {action ? <div className="empty-stack-actions">{action}</div> : null}
    </div>
  );
}
