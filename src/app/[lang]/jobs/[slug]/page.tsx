import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildJobPostingSchema,
} from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { JobDetailView } from "@/components/seo/JobsView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const job = await SeoContentRepository.getJobBySlug(slug, false);
  if (!job) return { title: "Job Not Found", robots: { index: false, follow: false } };

  return buildSeoMetadata({
    path: `/jobs/${job.slug}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: job.title_en,
    titleTa: job.title_ta,
    descEn: job.summary_en,
    descTa: job.summary_ta,
    seo: job.seo,
    type: "article",
    publishedTime: job.published_at,
    modifiedTime: job.last_verified_date,
  });
}

export default async function LocalizedJobDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const [job, allJobs] = await Promise.all([
    SeoContentRepository.getJobBySlug(slug, false),
    SeoContentRepository.listJobs(false),
  ]);
  if (!job) notFound();

  const relatedJobs = allJobs.filter((j) => j.id !== job.id).slice(0, 3);
  const url = `/${locale}/jobs/${job.slug}`;

  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "வேலைகள்" : "Jobs", url: `/${locale}/jobs` },
          { name: locale === "ta" ? job.title_ta : job.title_en, url },
        ])}
      />
      <JsonLdScript
        data={buildArticleSchema({
          type: "NewsArticle",
          title: locale === "ta" ? job.title_ta : job.title_en,
          description: locale === "ta" ? job.summary_ta : job.summary_en,
          url,
          datePublished: job.published_at,
          dateModified: job.last_verified_date,
          locale,
        })}
      />
      <JsonLdScript data={buildJobPostingSchema(job, locale, url)} />
      <JsonLdScript data={buildFaqSchema(job.faqs, locale)} />
      <JobDetailView job={job} relatedJobs={relatedJobs} forcedLocale={locale} prefixPath={`/${locale}`} />
    </>
  );
}
