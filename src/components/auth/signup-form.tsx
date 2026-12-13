"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import {
  CHECK_YOUR_EMAIL_MESSAGE,
  explainSignupError,
  signupNextStep,
} from "@/lib/auth/confirmation";
import { signedInLandingPath } from "@/lib/journey/landing";
import { LOGIN_PATH, PRIVACY_PATH, TERMS_PATH } from "@/lib/routes";

export function SignupForm() {
  const { isConfigured, signUp } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const errorText = explainSignupError(error);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const result = await signUp(email, password);
    setIsSubmitting(false);
    const next = signupNextStep(result);
    if (next === "show-error") {
      setError(explainSignupError(result.error));
      return;
    }
    if (next === "check-email") {
      setNeedsEmailConfirmation(true);
      return;
    }
    router.push(signedInLandingPath(false));
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="type-h1">Create your account</h1>
        <p className="type-small text-[var(--fg-muted)]">
          Budget, Invest, and Retire are included. Not investment advice.
        </p>
      </div>

      {needsEmailConfirmation ? (
        <div className="space-y-4" data-signup-state="check-email">
          <h2 className="type-h2">Check your email</h2>
          <p className="type-small text-[var(--fg-muted)]">{CHECK_YOUR_EMAIL_MESSAGE}</p>
          <p className="type-small text-[var(--fg-muted)]">
            We sent the link to <span className="text-foreground">{email}</span>.
          </p>
          <Button
            render={<Link href={`${LOGIN_PATH}?notice=confirm-email`} />}
            className="premium-cta w-full"
          >
            Go to sign in
          </Button>
        </div>
      ) : !isConfigured ? (
        <p className="type-small text-[var(--fg-muted)]">
          Cloud auth is not configured. Add Supabase credentials to{" "}
          <code className="text-xs">.env.local</code>.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="signup-email">Email</Label>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="h-11 text-foreground"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signup-password">Password</Label>
            <Input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
              className="h-11 text-foreground"
            />
          </div>

          {errorText ? (
            <p className="type-small text-[var(--fg-danger)]" role="alert">
              {errorText}
            </p>
          ) : null}

          <Button type="submit" className="premium-cta w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
            Create account
          </Button>
        </form>
      )}

      <p className="type-small text-[var(--fg-muted)]">
        Already have an account?{" "}
        <Link href={LOGIN_PATH} className="text-[var(--brand-green-text)] hover:underline">
          Sign in
        </Link>
      </p>
      <p className="type-small text-[var(--fg-footer)]">
        By creating an account you agree to the{" "}
        <Link href={TERMS_PATH} className="hover:text-foreground">
          Terms
        </Link>{" "}
        and{" "}
        <Link href={PRIVACY_PATH} className="hover:text-foreground">
          Privacy
        </Link>{" "}
        pages. This is not investment advice.
      </p>
    </div>
  );
}
