import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { ScholarshipDetailView } from "@/components/seo/ScholarshipsView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const schol = await SeoContentRepository.getScholarshipBySlug(slug);
  if (!schol) return { title: "Scholarship Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/scholarships/${schol.slug}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: schol.title_en,
    titleTa: schol.title_ta,
    descEn: schol.summary_en,
    descTa: schol.summary_ta,
    seo: schol.seo,
    type: "article",
  });
}

export default async function LocalizedScholarshipDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const schol = await SeoContentRepository.getScholarshipBySlug(slug);
  if (!schol) notFound();

  const url = `/${locale}/scholarships/${schol.slug}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "உதவித்தொகைகள்" : "Scholarships", url: `/${locale}/scholarships` },
          { name: locale === "ta" ? schol.title_ta : schol.title_en, url },
        ])}
      />
      <JsonLdScript
        data={buildArticleSchema({
          title: locale === "ta" ? schol.title_ta : schol.title_en,
          description: locale === "ta" ? schol.summary_ta : schol.summary_en,
          url,
          datePublished: schol.last_verified_date,
          locale,
        })}
      />
      <JsonLdScript data={buildFaqSchema(schol.faqs, locale)} />
      <ScholarshipDetailView scholarship={schol} forcedLocale={locale} prefixPath={`/${locale}`} />
    </>
  );
}
