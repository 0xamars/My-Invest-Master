import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { LOGIN_PATH } from "@/lib/routes";

export const SIGNUPS_CLOSED_HEADING = "Signups are closed for now";

export function SignupClosed() {
  return (
    <div className="space-y-6" data-signup-state="closed">
      <div className="space-y-2">
        <h1 className="type-h1">{SIGNUPS_CLOSED_HEADING}</h1>
        <p className="type-small text-[var(--fg-muted)]">
          Existing accounts can still sign in.
        </p>
      </div>
      <Link
        href={LOGIN_PATH}
        className={buttonVariants({ className: "premium-cta w-full" })}
      >
        Sign in
      </Link>
    </div>
  );
}
