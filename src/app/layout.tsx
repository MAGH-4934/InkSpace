
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const fraunces = localFont({
  variable: "--font-fraunces",
  display: "swap",
  src: [
    {
      path: "../fonts/fraunces-latin-opsz-normal.woff2",
      style: "normal",
      weight: "100 900",
    },
    {
      path: "../fonts/fraunces-latin-opsz-italic.woff2",
      style: "italic",
      weight: "100 900",
    },
  ],
});

const newsreader = localFont({
  variable: "--font-newsreader",
  display: "swap",
  src: [
    {
      path: "../fonts/newsreader-latin-opsz-normal.woff2",
      style: "normal",
      weight: "200 800",
    },
    {
      path: "../fonts/newsreader-latin-opsz-italic.woff2",
      style: "italic",
      weight: "200 800",
    },
  ],
});

const instrument = localFont({
  variable: "--font-instrument",
  display: "swap",
  src: [
    {
      path: "../fonts/instrument-sans-latin-wght-normal.woff2",
      weight: "400 700",
    },
  ],
});

// WEBSITE METADATA
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "InkSpace — Stories worth your time",
    template: "%s · InkSpace",
  },

  description:
    "An independent publication for thoughtful writing on technology, culture and ideas.",

  openGraph: {
    type: "website",
    siteName: "InkSpace",
    title: "InkSpace — Stories worth your time",
    description:
      "An independent publication for thoughtful writing on technology, culture and ideas.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "InkSpace — Stories Worth Sharing",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f4ee",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${newsreader.variable} ${instrument.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col md:pl-16">
        <a href="#main" className="sr-only focus:not-sr-only">
          Skip to content
        </a>

        <Providers>
          <SiteHeader />
          {children}
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
