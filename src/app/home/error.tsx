"use client";

import { RouteError } from "@/components/layout/route-error";

export default function HomeError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError {...props} />;
}
