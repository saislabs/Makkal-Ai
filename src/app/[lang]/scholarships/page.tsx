import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { ScholarshipsDirectoryView } from "@/components/seo/ScholarshipsView";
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
    path: "/scholarships",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Tamil Nadu Student Scholarships Directory",
    titleTa: "தமிழ்நாடு மாணவர் கல்வி உதவித்தொகைகள்",
    descEn: "Pudhumai Penn, Tamil Pudhalvan, and BC/MBC/DNC scholarship guides.",
    descTa: "புதுமைப் பெண், தமிழ்ப் புதல்வன் மற்றும் BC/MBC/DNC கல்வி உதவித்தொகை வழிகாட்டிகள்.",
  });
}

export default async function LocalizedScholarshipsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  const scholarships = await SeoContentRepository.listScholarships(false);
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "உதவித்தொகைகள்" : "Scholarships", url: `/${locale}/scholarships` },
        ])}
      />
      <ScholarshipsDirectoryView scholarships={scholarships} forcedLocale={locale} prefixPath={`/${locale}`} />
    </>
  );
}
