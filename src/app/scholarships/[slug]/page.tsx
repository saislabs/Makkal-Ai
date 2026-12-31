import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { ScholarshipDetailView } from "@/components/seo/ScholarshipsView";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const schol = await SeoContentRepository.getScholarshipBySlug(slug);
  if (!schol) return { title: "Scholarship Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/scholarships/${schol.slug}`,
    titleEn: schol.title_en,
    titleTa: schol.title_ta,
    descEn: schol.summary_en,
    descTa: schol.summary_ta,
    seo: schol.seo,
    type: "article",
  });
}

export default async function ScholarshipDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const schol = await SeoContentRepository.getScholarshipBySlug(slug);
  if (!schol) notFound();

  const url = `/scholarships/${schol.slug}`;
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Scholarships", url: "/scholarships" },
          { name: schol.title_en, url },
        ])}
      />
      <JsonLdScript
        data={buildArticleSchema({
          title: schol.title_en,
          description: schol.summary_en,
          url,
          datePublished: schol.last_verified_date,
          locale: "en",
        })}
      />
      <JsonLdScript data={buildFaqSchema(schol.faqs, "en")} />
      <ScholarshipDetailView scholarship={schol} />
    </>
  );
}
