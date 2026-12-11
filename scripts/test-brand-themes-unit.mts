/**
 * Brand exploration palettes stay at WCAG AA, and the preview
 * never turns on outside development.
 *   npx tsx --tsconfig tsconfig.json scripts/test-brand-themes-unit.mts
 */
import { brandContrastFailures, BRAND_THEMES } from "../src/lib/brand/themes.ts";
import { devBrandThemeId, isDevBrandExample } from "../src/lib/brand/preview.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const failures = brandContrastFailures();
assert(failures.length === 0, failures.join("\n"));

assert(BRAND_THEMES.length === 3, "three directions");
assert(
  BRAND_THEMES.map((theme) => theme.id).join("") === "abc",
  "directions a, b, and c",
);

assert(devBrandThemeId("production", "a", "b", "c") === null, "production ignores brand");
assert(devBrandThemeId("development", "a", null, null) === "a", "query wins");
assert(devBrandThemeId("development", "off", "a", "b") === null, "off clears");
assert(devBrandThemeId("development", null, "b", "c") === "b", "stored theme");
assert(devBrandThemeId("development", null, null, "c") === "c", "env theme in dev");
assert(
  isDevBrandExample("production", { brand: "a", example: "1" }) === false,
  "production does not show example figures",
);
assert(
  isDevBrandExample("development", { brand: "a", example: "1" }) === true,
  "dev example preview",
);
assert(
  isDevBrandExample("development", { brand: "a", example: null }) === false,
  "theme alone does not replace figures",
);

console.log("brand themes ok");
