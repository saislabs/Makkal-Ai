import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import { NavigationProgress } from "@/components/shared/NavigationProgress";
import { SiteTelemetryTracker } from "@/components/shared/SiteTelemetryTracker";
import { MobileBottomNav } from "@/components/public/MobileBottomNav";
import { safeJsonLd } from "@/lib/security/sanitize";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07152D",
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://makkal-ai.vercel.app";
const RAW_GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";
const GA_MEASUREMENT_ID = /^G-[A-Z0-9]{4,20}$/i.test(RAW_GA_ID) ? RAW_GA_ID : "";
const GSC_VERIFICATION = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim() || "";
const BING_VERIFICATION = process.env.NEXT_PUBLIC_BING_VERIFICATION?.trim() || "";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MAKKAL AI – Tamil Nadu Public Service AI Assistant | மக்கள் AI",
    template: "%s | MAKKAL AI",
  },
  description:
    "Discover. Understand. Access. Independent citizen-centric AI guidance platform powered by SAISNOVA Technologies for Tamil Nadu public services, welfare schemes, eligibility rules, and required documents.",
  keywords: [
    "Tamil Nadu Government Services",
    "Makkal AI",
    "Tamil Nadu e-Sevai",
    "Income Certificate",
    "Community Certificate",
    "Kalaignar Magalir Urimai Thittam",
    "Aadhaar Tamil Nadu",
    "Patta Chitta",
    "SAISNOVA Technologies",
  ],
  authors: [{ name: "SAISNOVA Technologies" }],
  alternates: {
    canonical: "/",
    languages: {
      "ta-IN": `${SITE_URL}/ta`,
      "en-IN": `${SITE_URL}/en`,
      "x-default": SITE_URL,
    },
  },
  verification: {
    ...(GSC_VERIFICATION ? { google: GSC_VERIFICATION } : {}),
    ...(BING_VERIFICATION ? { other: { "msvalidate.01": BING_VERIFICATION } } : {}),
  },
  openGraph: {
    type: "website",
    locale: "ta_IN",
    alternateLocale: ["en_IN"],
    siteName: "MAKKAL AI",
    title: "MAKKAL AI – Tamil Nadu Public Service AI Assistant",
    description:
      "Discover. Understand. Access. Independent bilingual AI guide for Tamil Nadu public services and welfare schemes.",
    images: [{ url: "/assets/icon-512x512.png", width: 512, height: 512, alt: "MAKKAL AI Emblem" }],
  },
  twitter: {
    card: "summary",
    title: "MAKKAL AI – Tamil Nadu Public Service AI Assistant",
    description:
      "Independent bilingual AI guide for Tamil Nadu public services, certificates, and welfare schemes.",
    images: ["/assets/icon-512x512.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/assets/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/assets/icon-192x192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/assets/favicon-32x32.png",
    apple: [
      { url: "/assets/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.webmanifest",
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "MAKKAL AI",
      alternateName: "மக்கள் AI",
      url: SITE_URL,
      description:
        "Independent public information platform assisting citizens in Tamil and English with Tamil Nadu public service procedures and welfare schemes.",
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/services?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      name: "SAISNOVA Technologies",
      url: SITE_URL,
      logo: `${SITE_URL}/assets/icon-512x512.png`,
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ta"
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col bg-[#FAFAFC] text-[#1E293B]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#07152D] focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
        >
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
        />
        {GA_MEASUREMENT_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`}
              strategy="afterInteractive"
            />
            <Script id="makkal-ai-ga4" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${GA_MEASUREMENT_ID}', { anonymize_ip: true });`}
            </Script>
          </>
        )}
        <LanguageProvider>
          <NavigationProgress />
          <SiteTelemetryTracker />
          {children}
          <MobileBottomNav />
        </LanguageProvider>
      </body>
    </html>
  );
}
