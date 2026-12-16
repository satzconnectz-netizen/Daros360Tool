import type { Metadata } from "next";
import { Suspense } from "react";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { GoogleAnalyticsConsent } from "@/components/google-analytics-consent";
import { SiteStructuredData } from "@/components/seo-structured-data";
import { siteName, siteUrl, socialImage } from "@/lib/seo";

const geistSans = Geist({
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

const themeInitializationScript = `
  (function () {
    var theme = null;
    try {
      theme = localStorage.getItem("daros-360-tools-theme");
      if (theme === null) {
        theme = localStorage.getItem("toolora-theme");
        if (theme !== null) {
          localStorage.setItem("daros-360-tools-theme", theme);
          localStorage.removeItem("toolora-theme");
        }
      }
    } catch (error) {}
    document.documentElement.classList.toggle("dark", theme === "dark");
  })();
`;

export const metadata: Metadata = {
  applicationName: "Daros 360 Tools",
  title: {
    default: "All Your Essential Tools in One Place | Daros 360 Tools",
    template: "%s | Daros 360 Tools",
  },
  description:
    "Use free browser-based image, PDF, text, developer, designer, and local AI tools for everyday work. Process supported content on your device.",
  metadataBase: new URL(siteUrl),
  robots: { index: true, follow: true },
  other: {
    "google-adsense-account": "ca-pub-4263739365396567",
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  openGraph: {
    title: "All Your Essential Tools in One Place",
    description:
      "Use free browser-based image, PDF, text, developer, designer, and local AI tools for everyday work. Process supported content on your device.",
    url: siteUrl,
    siteName,
    type: "website",
    images: [socialImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "All Your Essential Tools in One Place",
    description:
      "Use free browser-based image, PDF, text, developer, designer, and local AI tools for everyday work. Process supported content on your device.",
    images: [socialImage.url],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.className} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <Script id="daros-theme-initialization" strategy="beforeInteractive">
          {themeInitializationScript}
        </Script>
        <Suspense fallback={null}>
          <GoogleAnalyticsConsent />
        </Suspense>
        <SiteStructuredData />
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
