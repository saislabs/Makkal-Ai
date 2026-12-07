import React from "react";
import { ServicesDirectoryClient } from "@/components/public/ServicesDirectoryClient";
import { getPublicServicesCatalog } from "@/lib/services/public-catalog";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  let initialServices;
  try {
    const result = await getPublicServicesCatalog({
      page: 1,
      pageSize: 100,
      includeUpcoming: true,
    });
    initialServices = result.services;
  } catch {
    initialServices = undefined;
  }

  return <ServicesDirectoryClient initialServices={initialServices} />;
}
