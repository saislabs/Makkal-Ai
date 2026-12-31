import React from "react";
import { ServicesDirectoryClient } from "@/components/public/ServicesDirectoryClient";
import {
  getPublicSchemesCatalog,
  getPublicServicesCatalog,
} from "@/lib/services/public-catalog";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { schemeToGovernmentService } from "@/lib/services/scheme-adapter";
import type { ServiceCategory } from "@/types/service";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  let initialServices;
  let initialCategories: ServiceCategory[] = [];
  try {
    const [result, schemes, categories] = await Promise.all([
      getPublicServicesCatalog({
        page: 1,
        pageSize: 200,
        includeUpcoming: true,
      }),
      getPublicSchemesCatalog(),
      CategoryRepository.list(),
    ]);

    const schemeServices = schemes.map(schemeToGovernmentService);
    const seenSlugs = new Set(result.services.map((s) => s.slug.toLowerCase()));
    initialServices = [
      ...result.services,
      ...schemeServices.filter((s) => !seenSlugs.has(s.slug.toLowerCase())),
    ];
    initialCategories = categories;
  } catch {
    initialServices = undefined;
  }

  return (
    <ServicesDirectoryClient
      initialServices={initialServices}
      initialCategories={initialCategories}
    />
  );
}
