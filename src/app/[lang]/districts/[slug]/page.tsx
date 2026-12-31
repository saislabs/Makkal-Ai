import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema, buildCscCentreSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { DistrictDetailView } from "@/components/seo/LocalDistrictsAndCscView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const district = await SeoContentRepository.getDistrictBySlug(slug);
  if (!district) return { title: "District Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/districts/${district.slug}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: `Government Services & CSC Centres in ${district.name_en}`,
    titleTa: `${district.name_ta} மாவட்ட அரசு சேவைகள் & CSC மையங்கள்`,
    descEn: district.overview_en,
    descTa: district.overview_ta,
    seo: district.seo,
  });
}

export default async function LocalizedDistrictDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const district = await SeoContentRepository.getDistrictBySlug(slug);
  if (!district) notFound();

  const centers = await CscRepository.listPublicCenters({ district: district.name_en });
  const url = `/${locale}/districts/${district.slug}`;

  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "மாவட்டங்கள்" : "Districts", url: `/${locale}/districts` },
          { name: locale === "ta" ? district.name_ta : district.name_en, url },
        ])}
      />
      {centers.map((c) => (
        <JsonLdScript key={c.id} data={buildCscCentreSchema(c, `/${locale}/csc-centres/${district.slug}`)} />
      ))}
      <JsonLdScript data={buildFaqSchema(district.faqs, locale)} />
      <DistrictDetailView district={district} centers={centers} forcedLocale={locale} prefixPath={`/${locale}`} />
    </>
  );
}
