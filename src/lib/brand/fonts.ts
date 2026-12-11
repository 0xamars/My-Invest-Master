import localFont from "next/font/local";

/**
 * Heat faces, self-hosted. next/font's Google loader throws during
 * `next build` when a file URL does not end in a known extension.
 * preload is off so accounts without Heat do not download these faces.
 * Licenses: ./files/DMSans-OFL.txt and ./files/Fraunces-OFL.txt
 */
const dmSans = localFont({
  src: "./files/dm-sans.woff2",
  variable: "--font-heat-sans",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const fraunces = localFont({
  src: "./files/fraunces-italic-600.woff2",
  variable: "--font-heat-display",
  weight: "600",
  style: "italic",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const heatFontVariables = `${dmSans.variable} ${fraunces.variable}`;
