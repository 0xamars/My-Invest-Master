import {
  TickerStatementCharts,
  TickerTrendCharts,
} from "@/components/ticker/ticker-statement-charts";
import { RetirePanel } from "@/components/retirement/retire-ui";
import {
  formatTickerField,
  TICKER_UNKNOWN,
} from "@/lib/ticker/format";
import {
  PAST_NA,
  buildPastSummary,
  formatCagr,
  formatCagrSpanLabel,
  formatEps,
  formatMarginPct,
  formatPoints,
  formatSignedPercent,
  slowestYearLabel,
} from "@/lib/ticker/past-metrics";
import { PAST_LOOK_LINE } from "@/lib/ticker/score";
import { FUND_FIGURES_NOTE } from "@/lib/ticker/vehicle";
import type { TickerSnapshot } from "@/lib/ticker/types";
import { cn } from "@/lib/utils";

function Fact({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  if (!value || value === TICKER_UNKNOWN) return null;
  return (
    <div>
      <p className="budget-metric-label">{label}</p>
      <p className="mt-1 text-sm tabular-nums">{value}</p>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: "up" | "down" | "flat";
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border/60 bg-card/50 px-3 py-2.5">
      <p className="budget-metric-label">{label}</p>
      <p
        className={cn(
          "mt-1 text-base font-semibold tabular-nums tracking-tight",
          tone === "up" && "text-[var(--number-positive)]",
          tone === "down" && "text-[var(--number-negative)]",
        )}
      >
        {value}
      </p>
      {detail ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
      ) : null}
    </div>
  );
}

function PastSummaryStrip({ snapshot }: { snapshot: TickerSnapshot }) {
  const summary = buildPastSummary(snapshot.charts.annual, snapshot.charts.trends);
  const trend = summary.fcfMarginPointChange;
  const trendTone =
    trend == null ? undefined : trend > 0 ? "up" : trend < 0 ? "down" : "flat";
  const trendWord =
    trend == null ? PAST_NA : trend > 0 ? "up" : trend < 0 ? "down" : "flat";

  return (
    <div data-past-summary="1" className="mt-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
        <SummaryTile
          label={formatCagrSpanLabel("Revenue CAGR", summary.revenueCagr5y.years, 5)}
          value={formatCagr(summary.revenueCagr5y.value)}
        />
        <SummaryTile
          label={formatCagrSpanLabel("Revenue CAGR", summary.revenueCagr10y.years, 10)}
          value={formatCagr(summary.revenueCagr10y.value)}
        />
        <SummaryTile
          label={formatCagrSpanLabel("EPS CAGR", summary.epsCagr5y.years, 5)}
          value={formatCagr(summary.epsCagr5y.value)}
        />
        <SummaryTile
          label={formatCagrSpanLabel("EPS CAGR", summary.epsCagr10y.years, 10)}
          value={formatCagr(summary.epsCagr10y.value)}
        />
        <SummaryTile
          label="FCF margin trend"
          value={trend == null ? PAST_NA : formatPoints(trend)}
          detail={
            trend == null
              ? "Latest vs 5 years ago"
              : `${trendWord} · ${formatMarginPct(summary.fcfMarginLatest)} vs ${formatMarginPct(summary.fcfMarginFiveYearsAgo)}`
          }
          tone={trendTone}
        />
        <SummaryTile
          label="Best year · revenue growth"
          value={
            summary.bestYear
              ? `${summary.bestYear.year} · ${formatSignedPercent(summary.bestYear.growth)}`
              : PAST_NA
          }
        />
        <SummaryTile
          label={slowestYearLabel(summary.worstYear?.growth)}
          value={
            summary.worstYear
              ? `${summary.worstYear.year} · ${formatSignedPercent(summary.worstYear.growth)}`
              : PAST_NA
          }
        />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        CAGR is n/a when the start or end figure is missing or not positive.
        Best and slowest years rank consecutive fiscal years by revenue growth.
        A slowest year stays labeled worst only when that growth is negative.
        Educational figures only.
      </p>
    </div>
  );
}

export function TickerPastSection({
  snapshot,
  fund = false,
}: {
  snapshot: TickerSnapshot;
  fund?: boolean;
}) {
  if (fund) {
    return (
      <RetirePanel className="px-5 py-4" data-ticker-tab="past">
        <h2 className="text-sm font-semibold">Past</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {FUND_FIGURES_NOTE}
        </p>
      </RetirePanel>
    );
  }

  const past = snapshot.past;
  const tooFewYears = past.years.length < 2;

  return (
    <RetirePanel
      className="px-5 py-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-4"
      data-ticker-tab="past"
    >
      <h2 className="text-sm font-semibold">Past</h2>
      <p className="mt-1 text-sm text-muted-foreground">{PAST_LOOK_LINE}</p>
      <PastSummaryStrip snapshot={snapshot} />

      <div className="mt-4 space-y-6">
        <TickerStatementCharts title="Annual" points={snapshot.charts.annual} />
        <TickerTrendCharts
          title="Cash and margins"
          points={snapshot.charts.trends}
        />
        <TickerStatementCharts
          title="Quarterly"
          points={snapshot.charts.quarterly}
          sequential
        />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Fact
          label="Revenue streak"
          value={tooFewYears ? TICKER_UNKNOWN : past.revenueStreak}
        />
        <Fact
          label="Net-income streak"
          value={tooFewYears ? TICKER_UNKNOWN : past.netIncomeStreak}
        />
        <Fact
          label="Diluted EPS"
          value={formatEps(past.epsDiluted)}
        />
        <Fact
          label="ROE"
          value={
            past.roe == null
              ? TICKER_UNKNOWN
              : formatTickerField({ label: "ROE", value: past.roe, kind: "percent" })
          }
        />
        <Fact
          label="ROCE"
          value={
            past.roce == null
              ? TICKER_UNKNOWN
              : formatTickerField({ label: "ROCE", value: past.roce, kind: "percent" })
          }
        />
        <Fact
          label="ROA"
          value={
            past.roa == null
              ? TICKER_UNKNOWN
              : formatTickerField({ label: "ROA", value: past.roa, kind: "percent" })
          }
        />
        <Fact
          label="Share-count change"
          value={formatTickerField({
            label: "Share-count change",
            value: past.shareCountChange,
            kind: "percent",
          })}
        />
        <Fact
          label="Stock-based compensation"
          value={formatTickerField({
            label: "SBC",
            value: past.stockBasedCompensation,
            kind: "money",
          })}
        />
        <Fact
          label="SBC vs net income"
          value={formatTickerField({
            label: "SBC vs NI",
            value: past.sbcVsNetIncome,
            kind: "percent",
          })}
        />
      </div>

      {past.years.length > 0 ? (
        <div
          className="past-statement-scroll mt-5"
          data-past-statement-table=""
        >
          <div className="past-statement-year">
            <table className="desk-table">
              <thead>
                <tr>
                  <th>Year</th>
                </tr>
              </thead>
              <tbody>
                {past.years.map((year) => (
                  <tr key={year.fiscalYear ?? "unknown"}>
                    <td>{year.fiscalYear ?? TICKER_UNKNOWN}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="past-statement-metrics overflow-x-auto">
            <table className="desk-table">
              <thead>
                <tr>
                  <th className="whitespace-nowrap">Revenue</th>
                  <th className="whitespace-nowrap">Net income</th>
                  <th className="whitespace-nowrap">Diluted EPS</th>
                  <th className="whitespace-nowrap">Diluted shares</th>
                </tr>
              </thead>
              <tbody>
                {past.years.map((year) => (
                  <tr key={year.fiscalYear ?? "unknown"}>
                    <td className="py-2 pr-3 tabular-nums whitespace-nowrap">
                      {formatTickerField({
                        label: "",
                        value: year.revenue,
                        kind: "money",
                      })}
                    </td>
                    <td className="py-2 pr-3 tabular-nums whitespace-nowrap">
                      {formatTickerField({
                        label: "",
                        value: year.netIncome,
                        kind: "money",
                      })}
                    </td>
                    <td className="py-2 pr-3 tabular-nums whitespace-nowrap">
                      {formatEps(year.epsDiluted)}
                    </td>
                    <td className="py-2 pr-3 tabular-nums whitespace-nowrap">
                      {formatTickerField({
                        label: "",
                        value: year.sharesDiluted,
                        kind: "shares",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Annual income rows · {TICKER_UNKNOWN}
        </p>
      )}
    </RetirePanel>
  );
}
