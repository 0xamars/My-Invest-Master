/**
 * Temporary Discover model comparison. Runs at the start of a Vercel preview
 * build of this branch only. Always exits 0 and never prints API keys.
 * Remove this file and the build hook after the default model is chosen.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DISCOVER_EVAL_BRANCH = "cursor/discover-ai-model-eval-7b59";

export function shouldRunDiscoverModelEval(env = process.env) {
  return (
    env.VERCEL_ENV === "preview" &&
    env.VERCEL_GIT_COMMIT_REF === DISCOVER_EVAL_BRANCH
  );
}

export function redactDiscoverEvalText(text, env = process.env) {
  let out = String(text);
  for (const name of [
    "OPENROUTER_API_KEY",
    "FMP_API_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  ]) {
    const value = env[name];
    if (value && value.length >= 6) out = out.split(value).join("[redacted]");
  }
  return out
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/sk-or-[A-Za-z0-9_-]+/g, "[redacted]");
}

function pipeRedacted(stream, write) {
  let carry = "";
  const flush = () => {
    if (!carry) return;
    write(redactDiscoverEvalText(carry));
    carry = "";
  };
  stream.on("data", (buf) => {
    const text = carry + buf.toString();
    const keep = 128;
    if (text.length <= keep) {
      carry = text;
      return;
    }
    write(redactDiscoverEvalText(text.slice(0, -keep)));
    carry = text.slice(-keep);
  });
  stream.on("end", flush);
  return flush;
}

function runInner() {
  const script = fileURLToPath(new URL("./discover-model-eval-run.mts", import.meta.url));
  return new Promise((resolve) => {
    const child = spawn(
      "npx",
      ["--yes", "tsx", "--tsconfig", "tsconfig.json", script],
      {
        cwd: process.cwd(),
        env: process.env,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
    }, 18 * 60 * 1000);
    const flushOut = pipeRedacted(child.stdout, (text) => process.stdout.write(text));
    const flushErr = pipeRedacted(child.stderr, (text) => process.stderr.write(text));
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      flushOut();
      flushErr();
      clearTimeout(timer);
      resolve();
    };
    child.on("error", (error) => {
      console.error("[discover-eval]", redactDiscoverEvalText(error.message));
      finish();
    });
    child.on("close", finish);
  });
}

async function main() {
  try {
    if (!shouldRunDiscoverModelEval()) return;
    await runInner();
  } catch (error) {
    const message = error instanceof Error ? error.message : "failed";
    console.error("[discover-eval]", redactDiscoverEvalText(message));
  }
}

const entry = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : "";
if (entry === import.meta.url) {
  main().finally(() => {
    process.exit(0);
  });
}
