"use client";

import { RouteError } from "@/components/app-route-error";

export default function RootError({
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
      title="This page could not be loaded"
      description="Something went wrong opening this page. Your plans were not changed. Educational, not advice."
    />
  );
}
