"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  FORECAST_HORIZON_MS,
  FORECAST_PAST_FRACTION,
  forecastConeKind,
  forecastPillText,
  forecastPriceDomain,
  forecastXTicks,
  formatForecastAxis,
  formatForecastPrice,
  layoutForecastPills,
  pastWindowLabel,
  priceToY,
  timeToPlotX,
  type ForecastHistoryPoint,
  type ForecastPillId,
} from "@/lib/analysis/forecast-chart";
import { cn } from "@/lib/utils";

const PILL_CLASS: Record<ForecastPillId, string> = {
  max: "border-emerald-400/50 bg-emerald-500/15 text-emerald-300",
  avg: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200",
  current: "border-sky-300/45 bg-sky-400/10 text-sky-100",
  min: "border-rose-400/50 bg-rose-500/15 text-rose-300",
};

function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || 1;
  const raw = span / Math.max(1, count - 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.01; v += step) {
    ticks.push(Number(v.toFixed(6)));
    if (ticks.length > 8) break;
  }
  return ticks;
}

function TargetRangeFallback({
  low,
  average,
  high,
  current,
}: {
  low: number;
  average: number;
  high: number;
  current: number | null;
}) {
  const min = Math.min(low, current ?? low);
  const max = Math.max(high, current ?? high);
  const span = max - min || 1;
  const pos = (v: number) => `${((v - min) / span) * 100}%`;
  return (
    <div
      className="rounded-xl border border-border/60 bg-muted/15 px-3 py-4"
      data-forecast-fallback="range"
    >
      <p className="mb-3 text-[11px] text-muted-foreground">
        Price history unavailable — showing the target range only.
      </p>
      <div className="relative h-10">
        <div className="absolute top-1/2 right-0 left-0 h-1.5 -translate-y-1/2 rounded-full bg-muted" />
        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sky-400/50"
          style={{ left: pos(low), width: `calc(${pos(high)} - ${pos(low)})` }}
        />
        <span
          className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300"
          style={{ left: pos(average) }}
          title={`Avg ${formatForecastPrice(average)}`}
        />
        {current != null && current > 0 ? (
          <span
            className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky-200 bg-background"
            style={{ left: pos(current) }}
            title={`Current ${formatForecastPrice(current)}`}
          />
        ) : null}
      </div>
      <div className="mt-2 flex justify-between text-[11px] tabular-nums text-muted-foreground">
        <span>Min {formatForecastPrice(low)}</span>
        <span>Avg {formatForecastPrice(average)}</span>
        <span>Max {formatForecastPrice(high)}</span>
      </div>
    </div>
  );
}

function Pill({
  id,
  price,
  current,
}: {
  id: ForecastPillId;
  price: number;
  current: number | null;
}) {
  return (
    <div
      className={cn(
        "truncate rounded-full border px-1.5 py-0.5 text-center text-[10px] leading-tight tabular-nums sm:text-[11px]",
        PILL_CLASS[id],
      )}
      data-forecast-pill={id}
    >
      {forecastPillText({ id, price, current })}
    </div>
  );
}

export function AnalysisForecastChart({
  history,
  current,
  low,
  average,
  high,
}: {
  history: ForecastHistoryPoint[];
  current: number | null;
  low: number;
  average: number;
  high: number;
}) {
  const plotRef = useRef<HTMLDivElement>(null);
  const [plotWidthPx, setPlotWidthPx] = useState(520);
  const [hover, setHover] = useState<{
    x: number;
    y: number;
    point: ForecastHistoryPoint;
  } | null>(null);

  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const update = () => {
      const next = Math.max(220, Math.round(el.clientWidth));
      setPlotWidthPx(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hasHistory = history.length >= 2;
  const domain = forecastPriceDomain({
    history,
    current,
    low,
    average,
    high,
  });

  const layout = useMemo(() => {
    if (!domain) return null;
    const width = plotWidthPx;
    const height = Math.round(Math.min(300, Math.max(230, width * 0.52)));
    const padTop = 16;
    const padBottom = 40;
    const padLeft = 6;
    const yAxis = width < 420 ? 40 : 48;
    const plotWidth = Math.max(120, width - padLeft - yAxis);
    const plotHeight = height - padTop - padBottom;
    const pastEnd = history[history.length - 1]?.time ?? Date.now();
    const pastStart =
      history[0]?.time ?? pastEnd - 2 * 365.25 * 24 * 60 * 60 * 1000;
    const forecastEnd = pastEnd + FORECAST_HORIZON_MS;
    const y = (price: number) => priceToY(price, domain, padTop, plotHeight);
    const xTime = (time: number) =>
      padLeft +
      timeToPlotX({
        time,
        pastStart,
        pastEnd,
        forecastEnd,
        plotWidth,
      });
    const pills = layoutForecastPills({
      current,
      low,
      average,
      high,
      domain,
      top: padTop,
      height: plotHeight,
      pillHeight: 22,
      gap: 4,
    });
    return {
      width,
      height,
      padTop,
      padLeft,
      plotWidth,
      plotHeight,
      y,
      xTime,
      pills,
      ticks: niceTicks(domain.min, domain.max),
      xTicks: forecastXTicks({
        history,
        stepMonths: width < 420 ? 12 : 6,
      }),
    };
  }, [average, current, domain, high, history, low, plotWidthPx]);

  if (!hasHistory || !domain || !layout) {
    return (
      <TargetRangeFallback
        low={low}
        average={average}
        high={high}
        current={current}
      />
    );
  }

  const {
    width,
    height,
    padTop,
    padLeft,
    plotWidth,
    plotHeight,
    y,
    xTime,
    pills,
    ticks,
    xTicks,
  } = layout;

  const line = history
    .map(
      (point, i) =>
        `${i === 0 ? "M" : "L"} ${xTime(point.time).toFixed(2)} ${y(point.close).toFixed(2)}`,
    )
    .join(" ");
  const area = `${line} L ${xTime(history[history.length - 1]!.time).toFixed(2)} ${(padTop + plotHeight).toFixed(2)} L ${xTime(history[0]!.time).toFixed(2)} ${(padTop + plotHeight).toFixed(2)} Z`;

  const xNow = padLeft + plotWidth * FORECAST_PAST_FRACTION;
  const xEnd = padLeft + plotWidth;
  const yCurrent =
    current != null ? y(current) : y(history[history.length - 1]!.close);
  const yMax = y(high);
  const yMin = y(low);
  const yAvg = y(average);
  const cone = forecastConeKind(current, low, high);
  const pastLabel = pastWindowLabel(history);

  const upperPath =
    cone === "above"
      ? `M ${xNow} ${yCurrent} L ${xEnd} ${yMax} L ${xEnd} ${yMin} Z`
      : cone === "split" && high > (current ?? high)
        ? `M ${xNow} ${yCurrent} L ${xEnd} ${yMax} L ${xEnd} ${yCurrent} Z`
        : null;
  const lowerPath =
    cone === "below"
      ? `M ${xNow} ${yCurrent} L ${xEnd} ${yMin} L ${xEnd} ${yMax} Z`
      : cone === "split" && low < (current ?? low)
        ? `M ${xNow} ${yCurrent} L ${xEnd} ${yMin} L ${xEnd} ${yCurrent} Z`
        : null;

  function onMove(event: MouseEvent<SVGSVGElement>) {
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    if (px > xNow + 2) {
      setHover(null);
      return;
    }
    let best = history[0]!;
    let bestDist = Infinity;
    for (const point of history) {
      const dist = Math.abs(xTime(point.time) - px);
      if (dist < bestDist) {
        best = point;
        bestDist = dist;
      }
    }
    setHover({ x: xTime(best.time), y: y(best.close), point: best });
  }

  return (
    <div className="w-full min-w-0 space-y-2" data-forecast-chart="1">
      <div className="grid w-full min-w-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-[minmax(0,1fr)_8.6rem]">
        <div ref={plotRef} className="relative min-w-0">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label="Past price and 1-year forecast range"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id="forecastHistFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7eb6e0" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#7eb6e0" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {ticks.map((tick) => {
              const ty = y(tick);
              return (
                <g key={`y-${tick}`}>
                  <line
                    x1={padLeft}
                    x2={padLeft + plotWidth}
                    y1={ty}
                    y2={ty}
                    stroke="rgb(255 255 255 / 8%)"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft + plotWidth + 6}
                    y={ty + 3}
                    fill="var(--chart-axis)"
                    fontSize="11"
                    className="tabular-nums"
                  >
                    {formatForecastAxis(tick)}
                  </text>
                </g>
              );
            })}

            <path d={area} fill="url(#forecastHistFill)" />
            <path
              d={line}
              fill="none"
              stroke="#7eb6e0"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {upperPath ? (
              <path d={upperPath} fill="#6ee7a0" fillOpacity="0.22" />
            ) : null}
            {lowerPath ? (
              <path d={lowerPath} fill="#ff9a9a" fillOpacity="0.22" />
            ) : null}

            {current != null ? (
              <line
                x1={xNow}
                x2={xEnd}
                y1={yCurrent}
                y2={yCurrent}
                stroke="#7eb6e0"
                strokeOpacity="0.7"
                strokeWidth="1.25"
              />
            ) : null}

            <line
              x1={xNow}
              y1={yCurrent}
              x2={xEnd}
              y2={yMax}
              stroke="#6ee7a0"
              strokeWidth="1.25"
              strokeDasharray="4 3"
            />
            <line
              x1={xNow}
              y1={yCurrent}
              x2={xEnd}
              y2={yAvg}
              stroke="#6ee7a0"
              strokeOpacity="0.75"
              strokeWidth="1.15"
              strokeDasharray="3 3"
            />
            <line
              x1={xNow}
              y1={yCurrent}
              x2={xEnd}
              y2={yMin}
              stroke="#ff9a9a"
              strokeWidth="1.25"
              strokeDasharray="4 3"
            />

            <line
              x1={xNow}
              x2={xNow}
              y1={padTop}
              y2={padTop + plotHeight}
              stroke="rgb(255 255 255 / 12%)"
              strokeWidth="1"
            />

            {xTicks.map((tick) => {
              const tx = xTime(tick.time);
              if (tx < padLeft - 2 || tx > padLeft + plotWidth + 2) return null;
              return (
                <text
                  key={`x-${tick.time}`}
                  x={tx}
                  y={height - 18}
                  textAnchor="middle"
                  fill="var(--chart-axis)"
                  fontSize="11"
                >
                  {tick.label}
                </text>
              );
            })}

            <g>
              <rect
                x={padLeft + plotWidth * FORECAST_PAST_FRACTION * 0.5 - 30}
                y={padTop + plotHeight - 18}
                width="60"
                height="14"
                rx="7"
                fill="rgb(22 17 12 / 72%)"
              />
              <text
                x={padLeft + (plotWidth * FORECAST_PAST_FRACTION) / 2}
                y={padTop + plotHeight - 8}
                textAnchor="middle"
                fill="var(--muted-foreground)"
                fontSize="9"
                letterSpacing="0.08em"
              >
                {pastLabel}
              </text>
            </g>
            <text
              x={xNow + (plotWidth * (1 - FORECAST_PAST_FRACTION)) / 2}
              y={padTop + plotHeight - 8}
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="9"
              letterSpacing="0.08em"
            >
              1Y FORECAST
            </text>

            {hover ? (
              <g>
                <line
                  x1={hover.x}
                  x2={hover.x}
                  y1={padTop}
                  y2={padTop + plotHeight}
                  stroke="#7eb6e0"
                  strokeOpacity="0.45"
                />
                <circle cx={hover.x} cy={hover.y} r="3.5" fill="#7eb6e0" />
              </g>
            ) : null}
          </svg>

          {hover ? (
            <div
              className="pointer-events-none absolute z-10 rounded-md border border-border bg-popover px-2 py-1 text-[11px] tabular-nums text-popover-foreground shadow-sm"
              style={{
                left: `${(hover.x / width) * 100}%`,
                top: `${(hover.y / height) * 100}%`,
                transform: "translate(-50%, calc(-100% - 8px))",
              }}
            >
              {new Date(hover.point.time).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}{" "}
              · {formatForecastPrice(hover.point.close)}
            </div>
          ) : null}
        </div>

        <div className="relative hidden min-h-[12rem] sm:block" aria-hidden="true">
          {pills.map((pill) => (
            <div
              key={pill.id}
              className="absolute right-0 left-0 -translate-y-1/2"
              style={{ top: `${(pill.y / height) * 100}%` }}
            >
              <Pill id={pill.id} price={pill.price} current={current} />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:hidden">
        {(["max", "avg", "current", "min"] as ForecastPillId[]).map((id) => {
          const pill = pills.find((item) => item.id === id);
          if (!pill) return null;
          return (
            <Pill
              key={id}
              id={pill.id}
              price={pill.price}
              current={current}
            />
          );
        })}
      </div>

      <span className="sr-only">
        {pastLabel} historical closes and 1-year forecast cone
      </span>
    </div>
  );
}
