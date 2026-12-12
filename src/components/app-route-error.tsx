"use client";

import { useEffect } from "react";

export function RouteError({
  error,
  reset,
  title,
  description,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title: string;
  description: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="budget-panel mx-auto max-w-lg px-5 py-8" role="alert">
      <h1 className="text-lg font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      {error.digest ? (
        <p className="mt-3 text-xs text-muted-foreground">Reference {error.digest}</p>
      ) : null}
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex h-10 items-center rounded-[var(--radius)] bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Try again
      </button>
    </section>
  );
}
