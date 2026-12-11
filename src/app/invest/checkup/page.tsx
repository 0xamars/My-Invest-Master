import { RequireAuth } from "@/components/auth/require-auth";
import { InvestCheckupGate } from "@/components/invest/invest-checkup-gate";

export default function InvestCheckupPage() {
  return (
    <RequireAuth
      title="Sign in to open Invest"
      description="Your investments are tied to your account. Sign in to continue."
    >
      <InvestCheckupGate />
    </RequireAuth>
  );
}
