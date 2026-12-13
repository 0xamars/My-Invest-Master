"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePublicSignupEnabled } from "@/components/auth/public-signup-provider";
import { useAuth } from "@/hooks/use-auth";
import {
  CHECK_YOUR_EMAIL_MESSAGE,
  explainSignupError,
  SIGNUPS_CLOSED_MESSAGE,
  signupNextStep,
} from "@/lib/auth/confirmation";

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultMode?: "sign-in" | "sign-up";
  onSuccess?: () => void;
}

export function AuthDialog({
  open,
  onOpenChange,
  defaultMode = "sign-in",
  onSuccess,
}: AuthDialogProps) {
  const { isConfigured, signIn, signUp } = useAuth();
  const signupEnabled = usePublicSignupEnabled();
  const [mode, setMode] = useState<"sign-in" | "sign-up">(
    defaultMode === "sign-up" && signupEnabled ? "sign-up" : "sign-in",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const errorText = explainSignupError(error);

  useEffect(() => {
    if (open) {
      setMode(defaultMode === "sign-up" && signupEnabled ? "sign-up" : "sign-in");
      setError(null);
      setMessage(null);
    }
  }, [open, defaultMode, signupEnabled]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setIsSubmitting(true);

    if (mode === "sign-in") {
      const result = await signIn(email, password);
      setIsSubmitting(false);
      if (result.error) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
      onSuccess?.();
      return;
    }

    if (!signupEnabled) {
      setIsSubmitting(false);
      setMode("sign-in");
      setError(SIGNUPS_CLOSED_MESSAGE);
      return;
    }

    const result = await signUp(email, password);
    setIsSubmitting(false);
    const next = signupNextStep(result);
    if (next === "show-error") {
      setError(explainSignupError(result.error));
      return;
    }
    if (next === "check-email") {
      setMessage(CHECK_YOUR_EMAIL_MESSAGE);
      return;
    }

    onOpenChange(false);
    onSuccess?.();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "sign-in" ? "Sign in" : "Create account"}
          </DialogTitle>
          <DialogDescription>
            {mode === "sign-in"
              ? "Sign in to access your portfolio and options. Credentials are stored securely by Supabase Auth."
              : "Create an account to store portfolio and options in Supabase. Access your holdings from any browser or device."}
          </DialogDescription>
        </DialogHeader>

        {!isConfigured ? (
          <p className="text-sm text-muted-foreground">
            Cloud auth is not configured. Add Supabase credentials to{" "}
            <code className="text-xs">.env.local</code> and run the database
            migration.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="auth-password">Password</Label>
              <Input
                id="auth-password"
                type="password"
                autoComplete={
                  mode === "sign-in" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
              />
            </div>

            {errorText ? <p className="text-sm text-destructive">{errorText}</p> : null}
            {message && (
              <p className="text-sm text-muted-foreground">{message}</p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                {mode === "sign-in" ? "Sign in" : "Create account"}
              </Button>
              {signupEnabled ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setMode(mode === "sign-in" ? "sign-up" : "sign-in");
                    setError(null);
                    setMessage(null);
                  }}
                >
                  {mode === "sign-in"
                    ? "Need an account? Create account"
                    : "Already have an account? Sign in"}
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
