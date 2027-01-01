import {
  getPublicSchemesCatalog,
  getPublicServicesCatalog,
} from "@/lib/services/public-catalog";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { DailyUpdateRepository } from "@/lib/repositories/dailyUpdateRepository";
import type { PublicCscCenter } from "@/types/csc";
import type { DailyUpdateRecord } from "@/types/daily-update";
import type { GovernmentScheme, GovernmentService, ServiceCategory } from "@/types/service";
import type { HeroPlatformMetrics, HeroQuickChip } from "@/components/public/Hero";

export interface LiveHomePayload {
  services: GovernmentService[];
  schemes: GovernmentScheme[];
  categories: ServiceCategory[];
  centers: PublicCscCenter[];
  dailyUpdates: DailyUpdateRecord[];
  quickChips: HeroQuickChip[];
  heroMetrics: HeroPlatformMetrics;
}

const HOME_PAYLOAD_TTL_MS = 15_000;
const globalForHomePayload = globalThis as unknown as {
  __makkalHomePayloadCache?: { data: LiveHomePayload; expiresAt: number };
  __makkalHomePayloadInflight?: Promise<LiveHomePayload> | null;
};

export function invalidateHomePayloadCache(): void {
  globalForHomePayload.__makkalHomePayloadCache = undefined;
  globalForHomePayload.__makkalHomePayloadInflight = null;
}

export async function getLiveHomePayload(): Promise<LiveHomePayload> {
  const cached = globalForHomePayload.__makkalHomePayloadCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }
  if (globalForHomePayload.__makkalHomePayloadInflight) {
    return globalForHomePayload.__makkalHomePayloadInflight;
  }

  globalForHomePayload.__makkalHomePayloadInflight = (async () => {
    const payload = await computeLiveHomePayload();
    globalForHomePayload.__makkalHomePayloadCache = {
      data: payload,
      expiresAt: Date.now() + HOME_PAYLOAD_TTL_MS,
    };
    return payload;
  })();

  try {
    return await globalForHomePayload.__makkalHomePayloadInflight;
  } finally {
    globalForHomePayload.__makkalHomePayloadInflight = null;
  }
}

async function computeLiveHomePayload(): Promise<LiveHomePayload> {
  const [servicesResult, schemes, dailyUpdates, categories, centers] = await Promise.all([
    getPublicServicesCatalog({ page: 1, pageSize: 500, includeUpcoming: false }),
    getPublicSchemesCatalog(),
    DailyUpdateRepository.list({ onlyPublished: true }),
    CategoryRepository.list(),
    CscRepository.listPublicCenters(),
  ]);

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

  const uniqueDistrictCount = Math.max(
    1,
    new Set(centers.map((c) => c.district.trim().toLowerCase())).size
  );

  return {
    services: servicesResult.services,
    schemes,
    categories,
    centers,
    dailyUpdates,
    quickChips: combined.slice(0, 5),
    heroMetrics: {
      servicesCount: publishedServices.length,
      schemesCount: publishedSchemes.length,
      centersCount: centers.length,
      districtsCount: uniqueDistrictCount,
      dailyUpdatesCount: dailyUpdates.length,
    },
  };
}
