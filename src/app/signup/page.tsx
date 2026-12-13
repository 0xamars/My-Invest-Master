import type { Metadata } from "next";
import { AuthPageShell } from "@/components/auth/auth-page-shell";
import { SignupClosed } from "@/components/auth/signup-closed";
import { SignupForm } from "@/components/auth/signup-form";
import { isPublicSignupEnabled } from "@/lib/auth/public-signup";

export function generateMetadata(): Metadata {
  if (!isPublicSignupEnabled()) {
    return {
      title: "Signups are closed · InvestSalsa",
      description: "Signups are closed for now. Sign in if you already have an account.",
    };
  }
  return {
    title: "Create account · InvestSalsa",
    description:
      "Create an InvestSalsa account for Budget, Invest, and Retire. Not investment advice.",
  };
}

export default function SignupPage() {
  if (!isPublicSignupEnabled()) {
    return (
      <AuthPageShell>
        <SignupClosed />
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell>
      <SignupForm />
    </AuthPageShell>
  );
}
