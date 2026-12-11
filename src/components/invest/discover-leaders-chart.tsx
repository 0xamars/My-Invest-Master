"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { DiscoverLeader } from "@/lib/invest/discover-leaders";

const config = {
  marketCap: { label: "Market cap", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function DiscoverLeadersChart({ leaders }: { leaders: DiscoverLeader[] }) {
  if (leaders.length === 0) return null;
  const data = leaders.map((leader) => ({
    symbol: leader.symbol,
    marketCap: leader.marketCap,
    label: leader.marketCapLabel,
  }));

  return (
    <ChartContainer config={config} className="mt-4 h-52 w-full">
      <BarChart data={data} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="symbol" tickLine={false} axisLine={false} tick={{ fill: "var(--chart-axis)", fontSize: 12 }} />
        <YAxis hide />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="marketCap" fill="var(--color-marketCap)" radius={6} maxBarSize={48} />
      </BarChart>
    </ChartContainer>
  );
}
