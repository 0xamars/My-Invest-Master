/**
 * Read-only OpenRouter balance for the Vercel build log.
 * One line, no key, no key label, no headers. Never fails the build.
 */

const PREFIX = "[openrouter-usage]";
const TIMEOUT_MS = 8000;
const CREDITS_URL = "https://openrouter.ai/api/v1/credits";
const KEY_URL = "https://openrouter.ai/api/v1/key";
const MAX_BODY_CHARS = 100_000;

function redact(text, secret) {
  const raw = String(text ?? "");
  if (!secret || secret.length < 8) return raw;
  return raw.split(secret).join("[redacted]");
}

function oneLine(text, max = 300) {
  return String(text).replace(/[\r\n]+/g, " ").slice(0, max);
}

function failureDetail(error) {
  if (error && typeof error.status === "number") return String(error.status);
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return "timeout";
    }
    return error.message || error.name || "unknown";
  }
  return "unknown";
}

function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function numberOrNull(value) {
  if (value == null) return null;
  const number = finiteNumber(value);
  return number === undefined ? null : number;
}

function rateLimitFields(value) {
  if (value == null) return null;
  if (typeof value !== "object" || Array.isArray(value)) return null;
  const fields = {};
  for (const [name, field] of Object.entries(value)) {
    if (/label|key|token|secret|authorization|header/i.test(name)) continue;
    if (field == null || typeof field === "number" || typeof field === "boolean") {
      fields[name] = field;
      continue;
    }
    if (typeof field === "string" && !/sk-or-|bearer\s/i.test(field)) {
      fields[name] = field;
    }
  }
  return fields;
}

class HttpStatusError extends Error {
  constructor(status) {
    super(String(status));
    this.name = "HttpStatusError";
    this.status = status;
  }
}

async function readJson(url, key) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    const reason = new Error("timeout");
    reason.name = "TimeoutError";
    controller.abort(reason);
  }, TIMEOUT_MS);

  try {
    const response = await globalThis.fetch(url, {
      method: "GET",
      redirect: "error",
      headers: { Authorization: `Bearer ${key}` },
      signal: controller.signal,
    });
    if (!response.ok) {
      const status = response.status;
      try {
        await response.body?.cancel();
      } catch {
        /* best-effort; the status is enough */
      }
      throw new HttpStatusError(status);
    }

    const text = await response.text();
    if (text.length > MAX_BODY_CHARS) {
      throw new Error("response too large");
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("invalid json");
    }
  } finally {
    clearTimeout(timer);
  }
}

function objectData(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const data = body.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return data;
}

function reportUnavailable(secret, parts) {
  console.log(`${PREFIX} unavailable: ${oneLine(redact(parts.join("; "), secret))}`);
}

async function main() {
  const key = process.env.OPENROUTER_API_KEY?.trim() ?? "";
  if (!key) {
    console.log(`${PREFIX} OPENROUTER_API_KEY unset`);
    return;
  }

  const [creditsResult, keyResult] = await Promise.allSettled([
    readJson(CREDITS_URL, key),
    readJson(KEY_URL, key),
  ]);

  const problems = [];
  if (creditsResult.status === "rejected") {
    problems.push(`credits ${failureDetail(creditsResult.reason)}`);
  }
  if (keyResult.status === "rejected") {
    problems.push(`key ${failureDetail(keyResult.reason)}`);
  }
  if (problems.length > 0) {
    reportUnavailable(key, problems);
    return;
  }

  const credits = objectData(creditsResult.value);
  const keyData = objectData(keyResult.value);
  const totalCredits = finiteNumber(credits?.total_credits);
  const totalUsage = finiteNumber(credits?.total_usage);
  const usage = finiteNumber(keyData?.usage);
  const limit = numberOrNull(keyData?.limit);
  const limitRemaining = numberOrNull(keyData?.limit_remaining);
  const limitInvalid = keyData?.limit != null && limit === null;
  const limitRemainingInvalid =
    keyData?.limit_remaining != null && limitRemaining === null;

  if (
    totalCredits === undefined ||
    totalUsage === undefined ||
    usage === undefined ||
    limitInvalid ||
    limitRemainingInvalid
  ) {
    reportUnavailable(key, ["missing usage fields"]);
    return;
  }

  const isFreeTier =
    typeof keyData?.is_free_tier === "boolean" ? keyData.is_free_tier : null;

  const line = {
    total_credits: totalCredits,
    total_usage: totalUsage,
    remaining: totalCredits - totalUsage,
    limit,
    limit_remaining: limitRemaining,
    usage,
    is_free_tier: isFreeTier,
    rate_limit: rateLimitFields(keyData?.rate_limit),
  };

  console.log(`${PREFIX} ${redact(JSON.stringify(line), key)}`);
}

try {
  await main();
} catch (error) {
  const secret = process.env.OPENROUTER_API_KEY?.trim() ?? "";
  console.log(
    `${PREFIX} unavailable: ${oneLine(redact(failureDetail(error), secret))}`,
  );
}

process.exitCode = 0;
