"use client";

import Link from "next/link";
import { Loader2, Lock, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { usePublicSignupEnabled } from "@/components/auth/public-signup-provider";
import { useAuth } from "@/hooks/use-auth";
import { useGoToMarketingHome } from "@/lib/navigation/marketing-home";
import { LOGIN_PATH, SIGNUP_PATH } from "@/lib/routes";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface RequireAuthProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
}

export function RequireAuth({
  children,
  title = "Sign in required",
  description = "Budget, Invest, and Retire are available after you sign in. Your plans are stored in Supabase.",
}: RequireAuthProps) {
  const { user, isLoading } = useAuth();
  const signupEnabled = usePublicSignupEnabled();
  const goToMarketingHome = useGoToMarketingHome();

  if (isLoading) {
    return (
      <div
        className="flex flex-1 items-center justify-center gap-2 py-24 text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="size-4 animate-spin" />
        Checking account…
      </div>
    );
  }

  if (!isSupabaseConfigured()) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Cloud auth not configured</CardTitle>
          <CardDescription>
            Add Supabase credentials and run the migration to enable sign-in and
            cross-browser plan sync.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" type="button" onClick={goToMarketingHome}>
            Back to InvestSalsa
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="size-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button render={<Link href={LOGIN_PATH} />}>
            <LogIn className="size-4" />
            Sign in
          </Button>
          {signupEnabled ? (
            <Button variant="outline" render={<Link href={SIGNUP_PATH} />}>
              Create account
            </Button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}
