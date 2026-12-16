import type { Metadata } from "next";
import { Suspense } from "react";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { GoogleAnalyticsPageTracker } from "@/components/google-analytics-page-tracker";
import { SiteStructuredData } from "@/components/seo-structured-data";
import { siteName, siteUrl, socialImage } from "@/lib/seo";

const googleAnalyticsId = "G-FJW83YS86M";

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
    "Discover free online tools to compress images, manage PDFs, format text, convert files and simplify everyday tasks.",
  metadataBase: new URL(siteUrl),
  other: {
    "google-adsense-account": "ca-pub-4263739365396567",
  },
  openGraph: {
    title: "All Your Essential Tools in One Place",
    description:
      "Discover free online tools to compress images, manage PDFs, format text, convert files and simplify everyday tasks.",
    url: siteUrl,
    siteName,
    type: "website",
    images: [socialImage],
  },
  twitter: {
    card: "summary",
    title: "All Your Essential Tools in One Place",
    description:
      "Discover free online tools to compress images, manage PDFs, format text, convert files and simplify everyday tasks.",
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
        <Script
          id="google-analytics-initialization"
          strategy="beforeInteractive"
        >
          {`
            window.dataLayer = window.dataLayer || [];
            window.gtag = function () { window.dataLayer.push(arguments); };
            window.gtag('js', new Date());
            window.gtag('config', '${googleAnalyticsId}', { send_page_view: false });
          `}
        </Script>
        <Script
          id="google-analytics"
          src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
          strategy="afterInteractive"
        />
        <Suspense fallback={null}>
          <GoogleAnalyticsPageTracker />
        </Suspense>
        <SiteStructuredData />
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
