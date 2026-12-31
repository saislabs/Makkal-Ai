import React from "react";
import type { Metadata } from "next";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { CscCentresDirectoryView } from "@/components/seo/LocalDistrictsAndCscView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  return buildSeoMetadata({
    path: "/csc-centres",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Verified CSC & e-Sevai Service Centres Directory",
    titleTa: "தமிழ்நாடு அங்கீகரிக்கப்பட்ட CSC & இ-சேவை மையங்கள்",
    descEn: "Approved CSC centres across Tamil Nadu districts.",
    descTa: "தமிழ்நாட்டில் உள்ள அங்கீகரிக்கப்பட்ட CSC மையங்கள் மற்றும் நேரங்கள்.",
  });
}

export default async function LocalizedCscCentresPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  const allApproved = await CscRepository.listPublicCenters();
  const availableDistricts = Array.from(new Set(allApproved.map((c) => c.district)));
  return (
    <CscCentresDirectoryView
      centers={allApproved}
      availableDistricts={availableDistricts}
      forcedLocale={locale}
      prefixPath={`/${locale}`}
    />
  );
}
