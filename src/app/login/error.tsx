"use client";

import { RouteError } from "@/components/app-route-error";

export default function LoginError({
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
      title="Sign-in could not be loaded"
      description="This page hit an error. Try again. Educational, not advice."
    />
  );
}
