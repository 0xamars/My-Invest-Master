"use client";

import { RouteError } from "@/components/app-route-error";

export default function DiscoverError({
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
      title="Discover could not be loaded"
      description="This theme did not open. Try again. Educational, not advice."
    />
  );
}
