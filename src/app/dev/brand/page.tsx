import { notFound } from "next/navigation";
import { BrandBoard } from "@/components/brand/brand-board";
import { isBrandThemeId } from "@/lib/brand/themes";

type BoardSearch = { brand?: string | string[] };

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function DevBrandPage({
  searchParams,
}: {
  searchParams: Promise<BoardSearch>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const params = await searchParams;
  const brand = firstParam(params.brand);
  if (!isBrandThemeId(brand)) notFound();
  return <BrandBoard id={brand} />;
}
