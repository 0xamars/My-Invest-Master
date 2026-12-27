"use client";

import {
  FORECAST_RATING_ORDER,
  type ForecastRatingKey,
  type ForecastRatings,
} from "@/lib/analysis/forecast";
import { consensusNeedle } from "@/lib/analysis/forecast-chart";
import { cn } from "@/lib/utils";

const SEGMENT_ORDER: ForecastRatingKey[] = [
  "strongSell",
  "sell",
  "hold",
  "buy",
  "strongBuy",
];

const SEGMENT_COLOR: Record<ForecastRatingKey, string> = {
  strongSell: "#e25a42",
  sell: "#f0a04a",
  hold: "#b7a898",
  buy: "#3cb8a0",
  strongBuy: "#34d399",
};

const BAR_CLASS: Record<ForecastRatingKey, string> = {
  strongBuy: "bg-emerald-400",
  buy: "bg-teal-400",
  hold: "bg-stone-400",
  sell: "bg-amber-400",
  strongSell: "bg-orange-600",
};

const BREAKDOWN_LABEL: Record<ForecastRatingKey, string> = {
  strongBuy: "Strong buy",
  buy: "Buy",
  hold: "Hold",
  sell: "Sell",
  strongSell: "Strong sell",
};

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function arcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  // Sweep 0 walks from the left (180°) toward the right (0°) across the top.
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 0 ${end.x} ${end.y}`;
}

export function AnalysisForecastGauge({ ratings }: { ratings: ForecastRatings }) {
  const needle = consensusNeedle(ratings);
  const cx = 120;
  const cy = 108;
  const radius = 78;
  const gap = 3.2;

  return (
    <div className="space-y-3" data-forecast-gauge="1">
      <div className="relative mx-auto w-full max-w-[240px]">
        <svg
          viewBox="0 0 240 128"
          className="h-auto w-full"
          role="img"
          aria-label={
            needle
              ? `Analyst consensus ${needle.label}`
              : "Analyst rating gauge"
          }
        >
          {SEGMENT_ORDER.map((key, index) => {
            const start = 180 - index * 36 - (index === 0 ? 0 : gap / 2);
            const end = 180 - (index + 1) * 36 + (index === 4 ? 0 : gap / 2);
            return (
              <path
                key={key}
                d={arcPath(cx, cy, radius, start, end)}
                fill="none"
                stroke={SEGMENT_COLOR[key]}
                strokeWidth="14"
                strokeLinecap="butt"
              />
            );
          })}
          {needle ? (
            <g data-forecast-needle={needle.angleDeg.toFixed(2)}>
              <line
                x1={cx}
                y1={cy}
                x2={polar(cx, cy, radius - 16, needle.angleDeg).x}
                y2={polar(cx, cy, radius - 16, needle.angleDeg).y}
                stroke="var(--foreground)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx={cx} cy={cy} r="5" fill="var(--foreground)" />
            </g>
          ) : null}
        </svg>
        {needle ? (
          <p className="mt-1 text-center text-base font-semibold tracking-tight">
            {needle.label}
          </p>
        ) : null}
      </div>

      <ul className="space-y-1.5">
        {FORECAST_RATING_ORDER.map(({ key }) => {
          const n = ratings[key];
          const pct = ratings.total > 0 ? (n / ratings.total) * 100 : 0;
          return (
            <li
              key={key}
              className="grid grid-cols-[5.6rem_minmax(0,1fr)_2rem] items-center gap-2 text-xs"
            >
              <span className="truncate text-muted-foreground">
                {BREAKDOWN_LABEL[key]}
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn("block h-full rounded-full", BAR_CLASS[key])}
                  style={{ width: `${pct}%` }}
                />
              </span>
              <span className="text-right tabular-nums text-muted-foreground">
                {n}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
