"use client";

import { RouteError } from "@/components/app-route-error";

export default function InvestError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Invest could not be loaded"
      description="This page hit an error. Try again. Educational, not advice."
    />
  );
}
