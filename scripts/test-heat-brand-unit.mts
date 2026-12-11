/**
 * Heat stays behind the flag, and its tokens stay at WCAG AA.
 *   npx tsx --tsconfig tsconfig.json scripts/test-heat-brand-unit.mts
 */
import { readFileSync } from "node:fs";
import {
  HEAT_DARK,
  HEAT_LIGHT,
  devHeatPreview,
  heatContrastFailures,
  heatDataBrand,
} from "../src/lib/brand/heat.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const failures = heatContrastFailures();
assert(failures.length === 0, failures.join("\n"));

assert(heatDataBrand(true) === "heat", "flag on sets heat");
assert(heatDataBrand(false) === undefined, "flag off leaves the current brand");

assert(devHeatPreview("production", "heat") === null, "production ignores the query");
assert(devHeatPreview("development", "b") === "heat", "b previews heat");
assert(devHeatPreview("development", "heat") === "heat", "heat previews heat");
assert(devHeatPreview("development", "off") === "off", "off clears heat");
assert(devHeatPreview("development", "a") === null, "other directions are not this brand");

const css = readFileSync(new URL("../src/app/heat-brand.css", import.meta.url), "utf8").toLowerCase();
for (const mode of [HEAT_LIGHT, HEAT_DARK]) {
  for (const hex of Object.values(mode)) {
    assert(css.includes(hex.toLowerCase()), `missing ${hex} in heat-brand.css`);
  }
}

console.log("heat brand ok");
