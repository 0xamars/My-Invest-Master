import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/require-auth";
import { BrandExampleHome } from "@/components/brand/brand-example";
import { SignedInHomeContent } from "@/components/home/signed-in-home-content";
import { isDevBrandExample } from "@/lib/brand/preview";

export const metadata: Metadata = {
  title: "Home — InvestSalsa",
  description:
    "Signed-in overview of Budget, Invest, and Retire. Educational, not advice.",
};

type HomeSearch = { brand?: string | string[]; example?: string | string[] };

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignedInHomePage({
  searchParams,
}: {
  searchParams: Promise<HomeSearch>;
}) {
  const params = await searchParams;
  if (
    isDevBrandExample(process.env.NODE_ENV, {
      brand: firstParam(params.brand),
      example: firstParam(params.example),
    })
  ) {
    return <BrandExampleHome />;
  }

  return (
    <RequireAuth
      title="Sign in to open Home"
      description="Home combines Budget, Invest, and Retire for your account. Sign in to continue."
    >
      <SignedInHomeContent />
    </RequireAuth>
  );
}
