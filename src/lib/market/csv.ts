/**
 * Exchange suffixes FMP keeps dotted (SHOP.TO, VOD.L).
 * A one-letter class (BRK.B) is not an exchange and becomes a dash.
 */
const FMP_EXCHANGE_SUFFIXES = new Set([
  "TO",
  "V",
  "CN",
  "NE",
  "L",
  "PA",
  "DE",
  "F",
  "HK",
  "AX",
  "NZ",
  "SA",
  "MX",
  "SI",
  "TW",
  "TWO",
  "KS",
  "KQ",
  "T",
  "SS",
  "SZ",
  "NS",
  "BO",
  "JK",
  "BK",
  "AS",
  "BR",
  "SW",
  "ST",
  "HE",
  "OL",
  "CO",
  "TA",
  "JO",
  "MC",
  "MI",
  "LS",
  "IR",
  "IC",
  "PR",
  "VI",
  "WA",
  "SR",
]);

/**
 * Symbol FMP stable quote and history endpoints accept.
 * Uppercase. SHOP.TO stays dotted. BRK.B becomes BRK-B.
 */
export function toFmpEquitySymbol(symbol: string): string {
  const upper = symbol.trim().toUpperCase().replace(/[^A-Z0-9.-]/g, "");
  if (!upper) return "";
  const dot = upper.lastIndexOf(".");
  if (dot <= 0 || dot === upper.length - 1) {
    return upper.replace(/\./g, "-");
  }
  const suffix = upper.slice(dot + 1);
  if (FMP_EXCHANGE_SUFFIXES.has(suffix)) return upper;
  return upper.replace(/\./g, "-");
}

/** FMP quote symbols. Share classes use dashes (BRK-B); exchanges stay dotted (SHOP.TO). */
export function toQuoteSymbol(symbol: string): string {
  return toFmpEquitySymbol(symbol);
}

export function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === '"') {
      if (inQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
}
