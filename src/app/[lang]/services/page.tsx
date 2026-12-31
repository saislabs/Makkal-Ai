import React from "react";
import type { Metadata } from "next";
import { ServicesDirectoryClient } from "@/components/public/ServicesDirectoryClient";
import { getPublicServicesCatalog } from "@/lib/services/public-catalog";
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
    path: "/services",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Tamil Nadu Government Services Directory",
    titleTa: "தமிழ்நாடு அரசு சேவைகள் பட்டியல்",
    descEn: "Browse verified Tamil Nadu e-Sevai certificates, revenue records, Aadhaar, PAN, and public service guides.",
    descTa: "வருமானச் சான்றிதழ், சாதிச் சான்றிதழ், பட்டா சிட்டா, ஆதார் & பான் கார்டு வழிகாட்டிகள்.",
  });
}

export default async function LocalizedServicesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  parseLocaleParam(lang);
  let initialServices;
  try {
    const res = await getPublicServicesCatalog({ page: 1, pageSize: 100, includeUpcoming: true });
    initialServices = res.services;
  } catch {
    initialServices = undefined;
  }
  return <ServicesDirectoryClient initialServices={initialServices} />;
}
