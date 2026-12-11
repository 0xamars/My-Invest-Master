import localFont from "next/font/local";

/**
 * Exploration faces, self-hosted.
 * next/font's Google loader throws during `next build` when a file URL
 * does not end in a known extension, which failed the Vercel preview.
 * preload is off so the production default stays on Geist.
 * Licenses: ./files/*-OFL.txt
 */
const spaceGrotesk = localFont({
  src: "./files/space-grotesk.woff2",
  variable: "--font-brand-a",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const dmSans = localFont({
  src: "./files/dm-sans.woff2",
  variable: "--font-brand-b-sans",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const fraunces = localFont({
  src: "./files/fraunces-italic-600.woff2",
  variable: "--font-brand-b-display",
  weight: "600",
  style: "italic",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const instrument = localFont({
  src: "./files/instrument-sans.woff2",
  variable: "--font-brand-c",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const brandFontVariables = [
  spaceGrotesk.variable,
  dmSans.variable,
  fraunces.variable,
  instrument.variable,
].join(" ");
