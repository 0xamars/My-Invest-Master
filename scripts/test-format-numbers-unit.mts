/**
 * One number formatter: currency, percent, compact. No raw floats.
 *   npx tsx --tsconfig tsconfig.json scripts/test-format-numbers-unit.mts
 */
import {
  formatCompactValue,
  formatMoney,
  formatSignedMoney,
  formatSignedPercent,
  numberTone,
  numberToneClass,
} from "../src/lib/format/numbers.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

assert(formatMoney(12.5, "USD").includes("12.50"), "currency keeps two decimals");
assert(!formatMoney(1.2, "USD").includes("1.2000"), "currency does not print a raw float");
assert(formatSignedMoney(3, "USD").startsWith("+"), "gains carry a plus");
assert(formatSignedMoney(-3, "USD").startsWith("−"), "losses carry a minus");
assert(!formatSignedMoney(0, "USD").startsWith("+"), "zero has no sign");
assert(formatSignedPercent(1.5) === "+1.50%", "percent gains carry a plus");
assert(formatSignedPercent(-2) === "-2.00%", "percent losses carry a minus");
assert(formatCompactValue(1_200_000, "USD") === "$1.2M", "compact millions");
assert(numberTone(4) === "positive" && numberTone(-1) === "negative", "tone follows the sign");
assert(numberTone(0) === "zero", "zero is its own tone");
assert(numberToneClass(1).includes("num-pos"), "positive figures use the positive role");
assert(numberToneClass(-1).includes("num-neg"), "negative figures use the negative role");
assert(numberToneClass(2).includes("num"), "figures use tabular number styling");

console.log("format numbers ok");
