import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { DocumentDetailView } from "@/components/seo/DocumentsAndGuidesView";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = await SeoContentRepository.getDocumentGuideBySlug(slug);
  if (!doc) return { title: "Document Guide Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/documents/${doc.slug}`,
    titleEn: doc.title_en,
    titleTa: doc.title_ta,
    descEn: doc.direct_answer_en,
    descTa: doc.direct_answer_ta,
    seo: doc.seo,
    type: "article",
  });
}

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = await SeoContentRepository.getDocumentGuideBySlug(slug);
  if (!doc) notFound();

  const url = `/documents/${doc.slug}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Documents", url: "/documents" },
          { name: doc.title_en, url },
        ])}
      />
      <JsonLdScript
        data={buildArticleSchema({
          title: doc.title_en,
          description: doc.direct_answer_en,
          url,
          datePublished: doc.last_verified_date,
          locale: "en",
        })}
      />
      <JsonLdScript data={buildFaqSchema(doc.faqs, "en")} />
      <DocumentDetailView doc={doc} />
    </>
  );
}
