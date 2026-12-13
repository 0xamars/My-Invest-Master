"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePublicSignupEnabled } from "@/components/auth/public-signup-provider";
import { useAuth } from "@/hooks/use-auth";
import { CHECK_YOUR_EMAIL_MESSAGE } from "@/lib/auth/confirmation";
import { SIGNUP_PATH, safeAuthNextPath } from "@/lib/routes";

export function LoginForm({
  nextPath,
  authError = false,
  confirmEmailNotice = false,
}: {
  nextPath?: string;
  authError?: boolean;
  confirmEmailNotice?: boolean;
}) {
  const { isConfigured, signIn, requestPasswordReset } = useAuth();
  const signupEnabled = usePublicSignupEnabled();
  const router = useRouter();
  const next = safeAuthNextPath(nextPath);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    authError ? "That sign-in link expired or failed. Try again." : null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setIsSubmitting(true);
    const result = await signIn(email, password);
    setIsSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.push(next);
  }

  async function handleReset() {
    setError(null);
    setMessage(null);
    if (!email.trim()) {
      setError("Enter your email, then request a reset.");
      return;
    }
    setIsResetting(true);
    const result = await requestPasswordReset(email.trim());
    setIsResetting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setMessage("If that account exists, a reset email is on its way.");
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="type-h1">Sign in</h1>
        <p className="type-small text-[var(--fg-muted)]">
          Email and password. After you sign in you land on Home. Budget, Invest, and Retire are in the nav.
        </p>
      </div>

      {!isConfigured ? (
        <p className="type-small text-[var(--fg-muted)]">
          Cloud auth is not configured. Add Supabase credentials to{" "}
          <code className="text-xs">.env.local</code>.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="h-11 text-foreground"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={6}
              className="h-11 text-foreground"
            />
          </div>

          {confirmEmailNotice && !error ? (
            <p className="type-small text-[var(--fg-muted)]" role="status">
              {CHECK_YOUR_EMAIL_MESSAGE}
            </p>
          ) : null}
          {error ? (
            <p className="type-small text-[var(--fg-danger)]" role="alert">
              {error}
            </p>
          ) : null}
          {message ? <p className="type-small text-[var(--fg-muted)]">{message}</p> : null}

          <Button type="submit" className="premium-cta w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
            Sign in
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => void handleReset()}
            disabled={isResetting}
          >
            {isResetting ? "Sending reset…" : "Forgot password?"}
          </Button>
        </form>
      )}

      {signupEnabled ? (
        <p className="type-small text-[var(--fg-muted)]">
          Need an account?{" "}
          <Link href={SIGNUP_PATH} className="text-[var(--brand-green-text)] hover:underline">
            Create account
          </Link>
        </p>
      ) : null}
    </div>
  );
}
