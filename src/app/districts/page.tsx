import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { DistrictsDirectoryView } from "@/components/seo/LocalDistrictsAndCscView";

export const revalidate = 60;

export const metadata: Metadata = buildSeoMetadata({
  path: "/districts",
  titleEn: "Tamil Nadu District-Wise Government Services & CSC Centres",
  titleTa: "தமிழ்நாடு மாவட்ட வாரியான அரசு சேவைகள் & CSC மையங்கள்",
  descEn: "Browse verified Tamil Nadu district service guides, collectorate portals, and approved CSC locations in Tiruvannamalai, Chennai, Coimbatore, Madurai, Trichy, and Salem.",
  descTa: "திருவண்ணாமலை, சென்னை, கோவை, மதுரை, திருச்சி, சேலம் மாவட்ட அரசு சேவைகள் மற்றும் CSC மையங்கள்.",
});

export default async function DistrictsPage() {
  const districts = await SeoContentRepository.listDistricts(false);
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Districts", url: "/districts" },
        ])}
      />
      <DistrictsDirectoryView districts={districts} />
    </>
  );
}
