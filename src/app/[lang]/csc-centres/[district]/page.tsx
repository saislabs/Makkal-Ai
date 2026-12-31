import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema, buildCscCentreSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { CscCentresDirectoryView } from "@/components/seo/LocalDistrictsAndCscView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

function formatDistrictFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; district: string }>;
}): Promise<Metadata> {
  const { lang, district } = await params;
  const locale = parseLocaleParam(lang);
  const displayDistrict = formatDistrictFromSlug(district);

  return buildSeoMetadata({
    path: `/csc-centres/${district.toLowerCase()}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: `CSC & e-Sevai Service Centres in ${displayDistrict}`,
    titleTa: `${displayDistrict} மாவட்ட அங்கீகரிக்கப்பட்ட CSC மையங்கள்`,
    descEn: `Verified CSC centres in ${displayDistrict}, Tamil Nadu.`,
    descTa: `${displayDistrict} மாவட்டத்தில் உள்ள அங்கீகரிக்கப்பட்ட CSC மையங்கள்.`,
  });
}

export default async function LocalizedDistrictCscCentresPage({
  params,
}: {
  params: Promise<{ lang: string; district: string }>;
}) {
  const { lang, district } = await params;
  const locale = parseLocaleParam(lang);
  const allApproved = await CscRepository.listPublicCenters();
  const availableDistricts = Array.from(new Set(allApproved.map((c) => c.district)));
  const centers = allApproved.filter(
    (c) => c.district.toLowerCase().replace(/\s+/g, "-") === district.toLowerCase()
  );

  if (centers.length === 0) notFound();

  const url = `/${locale}/csc-centres/${district.toLowerCase()}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "CSC மையங்கள்" : "CSC Centres", url: `/${locale}/csc-centres` },
          { name: centers[0]!.district, url },
        ])}
      />
      {centers.map((c) => (
        <JsonLdScript key={c.id} data={buildCscCentreSchema(c, url)} />
      ))}
      <CscCentresDirectoryView
        districtName={centers[0]!.district}
        centers={centers}
        availableDistricts={availableDistricts}
        forcedLocale={locale}
        prefixPath={`/${locale}`}
      />
    </>
  );
}
