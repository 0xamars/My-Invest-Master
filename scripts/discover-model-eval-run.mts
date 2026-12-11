/**
 * Temporary inner entry for the preview-build model comparison.
 * The build hook is scripts/discover-model-eval.mjs, which only spawns this
 * on the preview deployment of that branch.
 */
import { shouldRunDiscoverModelEval } from "./discover-model-eval.mjs";
import { runDiscoverModelEval } from "../src/lib/invest/discover-model-eval.ts";

if (!shouldRunDiscoverModelEval()) {
  process.exit(0);
}

try {
  await runDiscoverModelEval();
} catch (error) {
  const message = error instanceof Error ? error.message : "failed";
  console.error("[discover-eval]", message.slice(0, 180));
}
