"use client";

import { Button } from "@/components/ui/button";

export function RouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-1 flex-col items-start gap-4 py-16">
      <h1 className="text-lg font-semibold text-foreground">Something went wrong</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        This page hit an error. Your plans were not changed. Educational, not advice.
      </p>
      <Button type="button" onClick={() => reset()}>
        Try again
      </Button>
    </div>
  );
}
