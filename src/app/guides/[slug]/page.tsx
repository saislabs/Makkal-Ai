import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { GuideDetailView } from "@/components/seo/DocumentsAndGuidesView";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = await SeoContentRepository.getGuideBySlug(slug);
  if (!guide) return { title: "Guide Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/guides/${guide.slug}`,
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

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = await SeoContentRepository.getGuideBySlug(slug);
  if (!guide) notFound();

  const url = `/guides/${guide.slug}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Guides", url: "/guides" },
          { name: guide.title_en, url },
        ])}
      />
      <JsonLdScript
        data={buildArticleSchema({
          type: guide.article_type,
          title: guide.title_en,
          description: guide.direct_answer_en,
          url,
          datePublished: guide.published_at,
          dateModified: guide.last_verified_date,
          locale: "en",
        })}
      />
      <JsonLdScript data={buildFaqSchema(guide.faqs, "en")} />
      <GuideDetailView guide={guide} />
    </>
  );
}
