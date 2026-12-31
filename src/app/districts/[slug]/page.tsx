import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema, buildCscCentreSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { DistrictDetailView } from "@/components/seo/LocalDistrictsAndCscView";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const district = await SeoContentRepository.getDistrictBySlug(slug);
  if (!district) return { title: "District Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/districts/${district.slug}`,
    titleEn: `Government Services & CSC Centres in ${district.name_en}, Tamil Nadu`,
    titleTa: `${district.name_ta} மாவட்ட அரசு சேவைகள் & CSC மையங்கள்`,
    descEn: district.overview_en,
    descTa: district.overview_ta,
    seo: district.seo,
  });
}

export default async function DistrictDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const district = await SeoContentRepository.getDistrictBySlug(slug);
  if (!district) notFound();

  const centers = await CscRepository.listPublicCenters({ district: district.name_en });
  const url = `/districts/${district.slug}`;

  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Districts", url: "/districts" },
          { name: district.name_en, url },
        ])}
      />
      {centers.map((c) => (
        <JsonLdScript key={c.id} data={buildCscCentreSchema(c, `/csc-centres/${district.slug}`)} />
      ))}
      <JsonLdScript data={buildFaqSchema(district.faqs, "en")} />
      <DistrictDetailView district={district} centers={centers} />
    </>
  );
}
