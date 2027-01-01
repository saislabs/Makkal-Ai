import React from "react";
import { BookCscSlotClient } from "@/components/public/BookCscSlotClient";
import { CscRepository } from "@/lib/repositories/cscRepository";
import {
  getPublicSchemesCatalog,
  getPublicServicesCatalog,
} from "@/lib/services/public-catalog";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import type { PublicCscCenter } from "@/types/csc";
import type { GovernmentService } from "@/types/service";

export const dynamic = "force-dynamic";

interface BookCscSlotPageProps {
  searchParams?: Promise<{ service?: string; kind?: string; district?: string; centerId?: string }>;
}

export default async function BookCscSlotPage({ searchParams }: BookCscSlotPageProps) {
  let initialCenters: PublicCscCenter[] | undefined;
  let initialServices: GovernmentService[] | undefined;
  let initialSelectedService: GovernmentService | undefined;
  let initialDistrict: string | undefined;
  let initialCenterId: string | undefined;

  try {
    const resolvedSearchParams = searchParams ? await searchParams : {};
    const requestedSlug = (resolvedSearchParams.service || "").trim().toLowerCase();
    initialDistrict = (resolvedSearchParams.district || "").trim() || undefined;
    initialCenterId = (resolvedSearchParams.centerId || "").trim() || undefined;

    const [centers, servicesResult, schemes] = await Promise.all([
      CscRepository.listPublicCentersWithAvailability({ mode: "online" }),
      getPublicServicesCatalog({ page: 1, pageSize: 200, includeUpcoming: false }),
      getPublicSchemesCatalog(),
    ]);

    const schemeServices = schemes.map(schemeToGovernmentService);
    const seenSlugs = new Set(servicesResult.services.map((s) => s.slug.toLowerCase()));
    const combinedCatalog = [
      ...servicesResult.services,
      ...schemeServices.filter((s) => !seenSlugs.has(s.slug.toLowerCase())),
    ];

    initialCenters = centers;
    initialServices = combinedCatalog;

    if (requestedSlug) {
      initialSelectedService =
        combinedCatalog.find(
          (item) =>
            item.slug.toLowerCase() === requestedSlug ||
            item.id.toLowerCase() === requestedSlug
        ) || undefined;
    }
  } catch {
    initialCenters = undefined;
    initialServices = undefined;
    initialSelectedService = undefined;
  }

  return (
    <BookCscSlotClient
      initialCenters={initialCenters}
      initialServices={initialServices}
      initialSelectedService={initialSelectedService}
      initialDistrict={initialDistrict}
      initialCenterId={initialCenterId}
    />
  );
}
