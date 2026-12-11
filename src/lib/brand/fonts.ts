import localFont from "next/font/local";
import { DM_Sans, Instrument_Sans, Space_Grotesk } from "next/font/google";

/** Exploration faces. preload is off so the production default stays on Geist. */
const spaceGrotesk = Space_Grotesk({
  variable: "--font-brand-a",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-brand-b-sans",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

/**
 * Fraunces italic is self-hosted. next/font's Google loader throws while
 * parsing this face during `next build` (the file URL does not end in a
 * known extension). SIL Open Font License: ./files/Fraunces-OFL.txt
 */
const fraunces = localFont({
  src: "./files/fraunces-italic-600.woff2",
  variable: "--font-brand-b-display",
  weight: "600",
  style: "italic",
  preload: false,
  display: "swap",
  adjustFontFallback: false,
});

const instrument = Instrument_Sans({
  variable: "--font-brand-c",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

export const brandFontVariables = [
  spaceGrotesk.variable,
  dmSans.variable,
  fraunces.variable,
  instrument.variable,
].join(" ");
