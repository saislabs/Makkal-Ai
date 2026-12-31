import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { DocumentDetailView } from "@/components/seo/DocumentsAndGuidesView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const doc = await SeoContentRepository.getDocumentGuideBySlug(slug);
  if (!doc) return { title: "Document Guide Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/documents/${doc.slug}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: doc.title_en,
    titleTa: doc.title_ta,
    descEn: doc.direct_answer_en,
    descTa: doc.direct_answer_ta,
    seo: doc.seo,
    type: "article",
  });
}

export default async function LocalizedDocumentDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const doc = await SeoContentRepository.getDocumentGuideBySlug(slug);
  if (!doc) notFound();

  const url = `/${locale}/documents/${doc.slug}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "ஆவணங்கள்" : "Documents", url: `/${locale}/documents` },
          { name: locale === "ta" ? doc.title_ta : doc.title_en, url },
        ])}
      />
      <JsonLdScript
        data={buildArticleSchema({
          title: locale === "ta" ? doc.title_ta : doc.title_en,
          description: locale === "ta" ? doc.direct_answer_ta : doc.direct_answer_en,
          url,
          datePublished: doc.last_verified_date,
          locale,
        })}
      />
      <JsonLdScript data={buildFaqSchema(doc.faqs, locale)} />
      <DocumentDetailView doc={doc} forcedLocale={locale} prefixPath={`/${locale}`} />
    </>
  );
}
