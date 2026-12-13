import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import { PublicSignupProvider } from "@/components/auth/public-signup-provider";
import { Providers } from "@/components/providers";
import { AppShell } from "@/components/layout/app-shell";
import { isPublicSignupEnabled } from "@/lib/auth/public-signup";
import {
  BRAND,
  BRAND_SIZE,
  OG_IMAGE_ALT,
  SITE_DESCRIPTION,
  SITE_TITLE,
} from "@/lib/brand/assets";
import { heatFontVariables } from "@/lib/brand/fonts";
import "./globals.css";
import "./design-system.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#16110C",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://investsalsa.com"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  icons: {
    icon: [
      { url: BRAND.favicon, type: "image/svg+xml" },
      { url: "/favicon.ico?v=paso", sizes: "any" },
    ],
    apple: [{ url: BRAND.appleIcon, sizes: "180x180", type: "image/png" }],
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geistMono.variable} ${heatFontVariables} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans">
        <PublicSignupProvider enabled={isPublicSignupEnabled()}>
          <Providers>
            <AppShell>{children}</AppShell>
          </Providers>
        </PublicSignupProvider>
      </body>
    </html>
  );
}
