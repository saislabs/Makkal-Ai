import React from "react";
import { Header } from "@/components/public/Header";
import { Hero, type HeroQuickChip } from "@/components/public/Hero";
import { DailyCitizenHub } from "@/components/public/DailyCitizenHub";
import { QuickAccessGrid } from "@/components/public/QuickAccessGrid";
import { PopularServicesGrid } from "@/components/public/PopularServicesGrid";
import { TrustSection } from "@/components/public/TrustSection";
import { Footer } from "@/components/public/Footer";
import {
  getPublicSchemesCatalog,
  getPublicServicesCatalog,
} from "@/lib/services/public-catalog";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { DailyUpdateRepository } from "@/lib/repositories/dailyUpdateRepository";
import type { DailyUpdateRecord } from "@/types/daily-update";
import type { ServiceCategory } from "@/types/service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialServices;
  let initialQuickChips: HeroQuickChip[] | undefined;
  let initialDailyUpdates: DailyUpdateRecord[] | undefined;
  let initialCategories: ServiceCategory[] = [];
  let initialSchemes: Awaited<ReturnType<typeof getPublicSchemesCatalog>> = [];
  try {
    const [servicesResult, schemes, dailyUpdates, categories] = await Promise.all([
      getPublicServicesCatalog({ page: 1, pageSize: 200, includeUpcoming: false }),
      getPublicSchemesCatalog(),
      DailyUpdateRepository.list({ onlyPublished: true }),
      CategoryRepository.list(),
    ]);
    initialSchemes = schemes;
    initialCategories = categories;
    initialServices = servicesResult.services;
    initialDailyUpdates = dailyUpdates;

    const publishedServices = servicesResult.services.filter((s) => s.status === "published");
    const prioritizedServices = [
      ...publishedServices.filter((s) => s.is_popular),
      ...publishedServices.filter((s) => !s.is_popular),
    ];
    const publishedSchemes = schemes.filter((s) => s.status === "published");

    const serviceChips: HeroQuickChip[] = prioritizedServices.slice(0, 4).map((s) => ({
      label_ta: s.title_ta,
      label_en: s.title_en,
      href: `/services/${s.slug}`,
      kind: "service",
    }));

    const remainingForSchemes = Math.max(1, 5 - serviceChips.length);
    const schemeChips: HeroQuickChip[] = publishedSchemes
      .slice(0, remainingForSchemes)
      .map((sch) => ({
        label_ta: sch.title_ta,
        label_en: sch.title_en,
        href: `/schemes/${sch.slug}`,
        kind: "scheme",
      }));

    const combined = [...serviceChips, ...schemeChips];
    if (combined.length < 5) {
      const usedHrefs = new Set(combined.map((c) => c.href));
      for (const s of prioritizedServices) {
        if (combined.length >= 5) break;
        const href = `/services/${s.slug}`;
        if (!usedHrefs.has(href)) {
          usedHrefs.add(href);
          combined.push({
            label_ta: s.title_ta,
            label_en: s.title_en,
            href,
            kind: "service",
          });
        }
      }
    }

    initialQuickChips = combined.slice(0, 5);
  } catch {
    initialServices = undefined;
    initialQuickChips = undefined;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main id="main-content" className="flex-1 min-w-0">
        <Hero initialQuickChips={initialQuickChips} />
        <QuickAccessGrid
          initialCategories={initialCategories}
          initialServices={initialServices}
          initialSchemes={initialSchemes}
        />
        <PopularServicesGrid
          initialServices={initialServices}
          initialCategories={initialCategories}
          initialSchemes={initialSchemes}
        />
        <DailyCitizenHub initialUpdates={initialDailyUpdates} />
        <TrustSection />
      </main>
      <Footer />
    </div>
  );
}
