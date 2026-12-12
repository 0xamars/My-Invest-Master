"use client";

import { RouteError } from "@/components/app-route-error";

export default function RetireError({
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
      title="Retire could not be loaded"
      description="This page hit an error. Your plans were not changed. Educational, not advice."
    />
  );
}
