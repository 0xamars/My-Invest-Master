import { NextResponse } from "next/server";
import { getNarrativeTimeoutMs, resolveAiFeature } from "@/lib/ai/config";
import { getNarrativeBundle } from "@/lib/analysis/narrative/generate";
import { fallbackNarrativeBundle } from "@/lib/analysis/narrative/parse";
import { buildServerNarrativeContext } from "@/lib/analysis/narrative/server-context";
import { requireAssistantAuth } from "@/lib/assistant/auth";
import { fmpDisplayDeniedResponse } from "@/lib/market-data/display-gate-server";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

function cleanSymbol(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.toUpperCase().replace(/[^A-Z0-9.-]/g, "");
}

export async function POST(request: Request) {
  const auth = await requireAssistantAuth();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error ?? "Authentication required." },
      { status: 401 },
    );
  }

  const denied = await fmpDisplayDeniedResponse({
    bundle: null,
    source: "fallback",
    configured: false,
    model: null,
  });
  if (denied) return denied;

  const rate = checkRateLimit(`analysis-narrative:${auth.userId ?? "anon"}`, {
    max: 60,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rate.retryAfterSec}s.` },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  let body: { symbol?: unknown; context?: { symbol?: unknown } };
  try {
    body = (await request.json()) as {
      symbol?: unknown;
      context?: { symbol?: unknown };
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const symbol = cleanSymbol(body.symbol ?? body.context?.symbol);
  if (!symbol) {
    return NextResponse.json({ error: "Symbol is required." }, { status: 400 });
  }

  const ctx = await buildServerNarrativeContext(symbol);
  if (!ctx) {
    return NextResponse.json(
      { error: "Narrative context is unavailable for this symbol." },
      { status: 404 },
    );
  }

  const budgetMs = getNarrativeTimeoutMs() + 3_000;
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const result = await Promise.race([
      getNarrativeBundle(ctx),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Narrative timed out")),
          budgetMs,
        );
      }),
    ]);
    return NextResponse.json({
      ...result,
      periodLabel: ctx.datedFacts?.periodLabel ?? null,
    });
  } catch (error) {
    const timedOut =
      error instanceof Error && /timed out/i.test(error.message);
    if (!timedOut) {
      console.error("Narrative bundle error:", error);
    }
    const configuredModel = resolveAiFeature("analysis.narrative_bundle").config.model;
    return NextResponse.json({
      bundle: fallbackNarrativeBundle(
        timedOut
          ? "Narrative timed out. Scores above are unchanged."
          : "Narrative unavailable right now. Scores above are unchanged.",
        ctx,
      ),
      source: "fallback",
      configured: true,
      model: configuredModel,
      error: timedOut ? "timeout" : "unavailable",
      periodLabel: ctx.datedFacts?.periodLabel ?? null,
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}
