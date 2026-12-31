import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { DistrictsDirectoryView } from "@/components/seo/LocalDistrictsAndCscView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  return buildSeoMetadata({
    path: "/districts",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Tamil Nadu District-Wise Government Services & CSC Centres",
    titleTa: "தமிழ்நாடு மாவட்ட வாரியான அரசு சேவைகள் & CSC மையங்கள்",
    descEn: "Verified public service guides across Tamil Nadu districts.",
    descTa: "திருவண்ணாமலை, சென்னை, கோவை, மதுரை, திருச்சி, சேலம் மாவட்ட அரசு சேவைகள்.",
  });
}

export default async function LocalizedDistrictsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  const districts = await SeoContentRepository.listDistricts(false);
  return <DistrictsDirectoryView districts={districts} forcedLocale={locale} prefixPath={`/${locale}`} />;
}
