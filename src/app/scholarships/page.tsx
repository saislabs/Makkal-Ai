import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { ScholarshipsDirectoryView } from "@/components/seo/ScholarshipsView";

export const revalidate = 60;

export const metadata: Metadata = buildSeoMetadata({
  path: "/scholarships",
  titleEn: "Tamil Nadu Student Scholarships (Pudhumai Penn, Tamil Pudhalvan, BC/MBC)",
  titleTa: "தமிழ்நாடு மாணவர் கல்வி உதவித்தொகைகள்",
  descEn: "Verified eligibility, monthly allowances, required certificates, and official portals for Tamil Nadu school and college scholarships.",
  descTa: "புதுமைப் பெண், தமிழ்ப் புதல்வன் மற்றும் BC/MBC/DNC மாணவர் உதவித்தொகைத் திட்டங்களின் முழு வழிகாட்டி.",
});

export default async function ScholarshipsPage() {
  const scholarships = await SeoContentRepository.listScholarships(false);
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Scholarships", url: "/scholarships" },
        ])}
      />
      <ScholarshipsDirectoryView scholarships={scholarships} />
    </>
  );
}
