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
import "./globals.css";
import "./heat-brand.css";
import "./design-system.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#16110C",
  colorScheme: "dark",
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL("https://investsalsa.com"),
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    icons: {
      icon: [
        { url: "/brand/heat-mark.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "any" },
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
  return (
    <html
      lang="en"
      data-brand="heat"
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
