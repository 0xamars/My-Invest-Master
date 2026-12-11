import { DM_Sans, Fraunces, Instrument_Sans, Space_Grotesk } from "next/font/google";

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

const fraunces = Fraunces({
  variable: "--font-brand-b-display",
  weight: "600",
  style: "italic",
  subsets: ["latin"],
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
