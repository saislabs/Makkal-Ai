import React from "react";
import type { Metadata } from "next";
import { Header } from "@/components/public/Header";
import { Hero, type HeroQuickChip } from "@/components/public/Hero";
import { QuickAccessGrid } from "@/components/public/QuickAccessGrid";
import { PopularServicesGrid } from "@/components/public/PopularServicesGrid";
import { TrustSection } from "@/components/public/TrustSection";
import { Footer } from "@/components/public/Footer";
import { getPublicSchemesCatalog, getPublicServicesCatalog } from "@/lib/services/public-catalog";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  return buildSeoMetadata({
    path: "/",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "MAKKAL AI – Tamil Nadu Public Service AI Assistant & CSC Guide",
    titleTa: "மக்கள் AI – தமிழ்நாடு அரசு சேவைகள், நலத்திட்டங்கள் & CSC வழிகாட்டி",
    descEn: "Discover verified Tamil Nadu government services, welfare schemes, TNPSC jobs, scholarships, document checklists, and nearby CSC centre slots.",
    descTa: "தமிழ்நாடு அரசு சேவைகள், நலத்திட்டங்கள், TNPSC வேலைவாய்ப்புகள், உதவித்தொகை மற்றும் CSC மைய முன்பதிவு வழிகாட்டி.",
  });
}

export default async function LocalizedHomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);

  let initialServices;
  let initialQuickChips: HeroQuickChip[] | undefined;
  try {
    const [servicesResult, schemes] = await Promise.all([
      getPublicServicesCatalog({ page: 1, pageSize: 50, includeUpcoming: false }),
      getPublicSchemesCatalog(),
    ]);
    initialServices = servicesResult.services;
    const prefix = `/${locale}`;
    initialQuickChips = [
      ...servicesResult.services.slice(0, 4).map((s) => ({
        label_ta: s.title_ta,
        label_en: s.title_en,
        href: `${prefix}/services/${s.slug}`,
        kind: "service" as const,
      })),
      ...schemes.slice(0, 1).map((sch) => ({
        label_ta: sch.title_ta,
        label_en: sch.title_en,
        href: `${prefix}/schemes/${sch.slug}`,
        kind: "scheme" as const,
      })),
    ];
  } catch {
    initialServices = undefined;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main-content" className="flex-1 min-w-0">
        <Hero initialQuickChips={initialQuickChips} />
        <QuickAccessGrid />
        <PopularServicesGrid initialServices={initialServices} />
        <TrustSection />
      </main>
      <Footer />
    </div>
  );
}
