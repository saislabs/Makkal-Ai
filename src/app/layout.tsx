import type { Metadata } from "next";
import { Inter, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import { NavigationProgress } from "@/components/shared/NavigationProgress";
import { safeJsonLd } from "@/lib/security/sanitize";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-noto-tamil",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://makkal-ai.vercel.app";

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
      className={`${inter.variable} ${notoTamil.variable}`}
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
        <LanguageProvider>
          <NavigationProgress />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
