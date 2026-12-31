import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema, buildCscCentreSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { CscCentresDirectoryView } from "@/components/seo/LocalDistrictsAndCscView";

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
  params: Promise<{ district: string }>;
}): Promise<Metadata> {
  const { district } = await params;
  const displayDistrict = formatDistrictFromSlug(district);

  return buildSeoMetadata({
    path: `/csc-centres/${district.toLowerCase()}`,
    titleEn: `CSC & e-Sevai Service Centres in ${displayDistrict}, Tamil Nadu`,
    titleTa: `${displayDistrict} மாவட்ட அங்கீகரிக்கப்பட்ட CSC மையங்கள்`,
    descEn: `Find Admin-verified CSC centres in ${displayDistrict} with address, working hours, contact phone, and movie-style slot booking.`,
    descTa: `${displayDistrict} மாவட்டத்தில் உள்ள அங்கீகரிக்கப்பட்ட CSC மையங்களின் முகவரி, நேரம் மற்றும் முன்பதிவு விவரம்.`,
  });
}

export default async function DistrictCscCentresPage({
  params,
}: {
  params: Promise<{ district: string }>;
}) {
  const { district } = await params;
  const displayDistrict = formatDistrictFromSlug(district);
  const allApproved = await CscRepository.listPublicCenters();
  const availableDistricts = Array.from(new Set(allApproved.map((c) => c.district)));
  const centers = allApproved.filter(
    (c) => c.district.toLowerCase().replace(/\s+/g, "-") === district.toLowerCase()
  );

  // Never create thin/fake centre pages for districts with zero verified centers
  if (centers.length === 0) {
    notFound();
  }

  const url = `/csc-centres/${district.toLowerCase()}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "CSC Centres", url: "/csc-centres" },
          { name: displayDistrict, url },
        ])}
      />
      {centers.map((c) => (
        <JsonLdScript key={c.id} data={buildCscCentreSchema(c, url)} />
      ))}
      <CscCentresDirectoryView
        districtName={centers[0]!.district}
        centers={centers}
        availableDistricts={availableDistricts}
      />
    </>
  );
}
