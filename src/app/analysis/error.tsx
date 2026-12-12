"use client";

import { RouteError } from "@/components/app-route-error";

export default function AnalysisError({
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
      title="This stock page could not be loaded"
      description="The ticker did not open. Try again. Educational, not advice."
    />
  );
}
