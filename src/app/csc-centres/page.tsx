import React from "react";
import type { Metadata } from "next";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { CscCentresDirectoryView } from "@/components/seo/LocalDistrictsAndCscView";

export const revalidate = 60;

export const metadata: Metadata = buildSeoMetadata({
  path: "/csc-centres",
  titleEn: "Verified CSC & e-Sevai Service Centres Directory (Tamil Nadu)",
  titleTa: "தமிழ்நாடு அங்கீகரிக்கப்பட்ட CSC & இ-சேவை மையங்கள்",
  descEn: "Find Admin-verified CSC and e-Sevai centres across Chennai, Coimbatore, Madurai, Trichy, and Tamil Nadu districts with hours and slot booking.",
  descTa: "தமிழ்நாடு முழுவதும் உள்ள அங்கீகரிக்கப்பட்ட CSC மையங்களின் முகவரி, நேரங்கள் மற்றும் ஸ்லாட் முன்பதிவு.",
});

export default async function CscCentresPage() {
  const allApproved = await CscRepository.listPublicCenters();
  const availableDistricts = Array.from(new Set(allApproved.map((c) => c.district)));

  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "CSC Centres", url: "/csc-centres" },
        ])}
      />
      <CscCentresDirectoryView centers={allApproved} availableDistricts={availableDistricts} />
    </>
  );
}
