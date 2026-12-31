import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { GuideDetailView } from "@/components/seo/DocumentsAndGuidesView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const guide = await SeoContentRepository.getGuideBySlug(slug);
  if (!guide) return { title: "Guide Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/guides/${guide.slug}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: guide.title_en,
    titleTa: guide.title_ta,
    descEn: guide.direct_answer_en,
    descTa: guide.direct_answer_ta,
    seo: guide.seo,
    type: "article",
    publishedTime: guide.published_at,
    modifiedTime: guide.last_verified_date,
  });
}

export default async function LocalizedGuideDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const guide = await SeoContentRepository.getGuideBySlug(slug);
  if (!guide) notFound();

  const url = `/${locale}/guides/${guide.slug}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "வழிகாட்டிகள்" : "Guides", url: `/${locale}/guides` },
          { name: locale === "ta" ? guide.title_ta : guide.title_en, url },
        ])}
      />
      <JsonLdScript
        data={buildArticleSchema({
          type: guide.article_type,
          title: locale === "ta" ? guide.title_ta : guide.title_en,
          description: locale === "ta" ? guide.direct_answer_ta : guide.direct_answer_en,
          url,
          datePublished: guide.published_at,
          dateModified: guide.last_verified_date,
          locale,
        })}
      />
      <JsonLdScript data={buildFaqSchema(guide.faqs, locale)} />
      <GuideDetailView guide={guide} forcedLocale={locale} prefixPath={`/${locale}`} />
    </>
  );
}
