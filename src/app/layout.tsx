import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { HeatPreviewScript } from "@/components/brand/heat-preview-script";
import { Providers } from "@/components/providers";
import { AppShell } from "@/components/layout/app-shell";
import {
  BRAND,
  BRAND_SIZE,
  OG_IMAGE_ALT,
  SITE_DESCRIPTION,
  SITE_TITLE,
} from "@/lib/brand/assets";
import { heatFontVariables } from "@/lib/brand/fonts";
import { heatBrandEnabled } from "@/lib/brand/heat-request";
import { heatDataBrand } from "@/lib/brand/heat";
import "./globals.css";
import "./heat-brand.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#0B0C0E",
  colorScheme: "dark",
};

export async function generateMetadata(): Promise<Metadata> {
  const heat = await heatBrandEnabled();
  return {
    metadataBase: new URL("https://investsalsa.com"),
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    icons: heat
      ? {
          icon: [
            { url: "/brand/heat-mark.svg", type: "image/svg+xml" },
            { url: "/favicon.ico", sizes: "any" },
          ],
          apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
        }
      : {
          icon: [
            { url: BRAND.favicon, type: "image/svg+xml" },
            { url: "/favicon.ico", sizes: "any" },
            { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
            { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
            { url: BRAND.appIcon, sizes: "192x192", type: "image/png" },
          ],
          apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
        },
    openGraph: {
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      images: [
        {
          url: BRAND.ogImage,
          width: BRAND_SIZE.ogImage.width,
          height: BRAND_SIZE.ogImage.height,
          alt: OG_IMAGE_ALT,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      images: [BRAND.ogImage],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const brand = heatDataBrand(await heatBrandEnabled());
  return (
    <html
      lang="en"
      data-brand={brand}
      className={`dark ${geistSans.variable} ${geistMono.variable} ${heatFontVariables} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans">
        <HeatPreviewScript />
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
