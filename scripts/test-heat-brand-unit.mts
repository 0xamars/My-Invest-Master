/**
 * Heat is the only theme, and its tokens stay at WCAG AA.
 *   npx tsx --tsconfig tsconfig.json scripts/test-heat-brand-unit.mts
 */
import { readFileSync } from "node:fs";
import { HEAT_DARK, HEAT_LIGHT, heatContrastFailures } from "../src/lib/brand/heat.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const failures = heatContrastFailures();
assert(failures.length === 0, failures.join("\n"));

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8").toLowerCase();
for (const mode of [HEAT_LIGHT, HEAT_DARK]) {
  for (const hex of Object.values(mode)) {
    assert(css.includes(hex.toLowerCase()), `missing ${hex} in globals.css`);
  }
}

const retired = ["#64b860", "#4d9a4a", "#f28c33", "#0b0c0e"];
for (const hex of retired) {
  assert(!css.includes(hex), `old palette ${hex} is still in globals.css`);
}

const layout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
assert(!layout.includes("home_overview_v2"), "brand no longer reads the home overview flag");
assert(!layout.includes("heatBrandEnabled"), "brand no longer has a flag helper");
assert(!layout.includes("data-brand"), "Heat is the default, not a data attribute");
assert(layout.includes('import "./design-system.css"'), "the design system stays on every page");
assert(!layout.includes("heat-brand.css"), "the flag-gated brand sheet is gone");
const assets = readFileSync(new URL("../src/lib/brand/assets.ts", import.meta.url), "utf8");
assert(assets.includes("/brand/paso-mark.svg"), "metadata points at the Paso icon");
assert(layout.includes("BRAND.favicon"), "layout uses the shared Paso icon");

const logo = readFileSync(
  new URL("../src/components/layout/brand-logo.tsx", import.meta.url),
  "utf8",
);
assert(!logo.includes("logo-wordmark"), "old wordmark file is not rendered");
assert(!logo.includes("SalsaMark"), "old brush mark is gone");
assert(logo.includes("HeatMark") || logo.includes("PasoMark"), "Paso is the header mark");

const invest = readFileSync(new URL("../src/app/invest/page.tsx", import.meta.url), "utf8");
assert(
  invest.includes('isFeatureEnabled("home_overview_v2"'),
  "home overview flag still gates the Invest hub",
);

console.log("heat brand ok");
