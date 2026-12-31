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

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = await SeoContentRepository.getJobBySlug(slug, false);
  if (!job) {
    return { title: "Job Notification Not Found", robots: { index: false, follow: false } };
  }

  return buildSeoMetadata({
    path: `/jobs/${job.slug}`,
    titleEn: `${job.title_en}${job.status !== "active" ? " (Closed)" : ""}`,
    titleTa: job.title_ta,
    descEn: job.summary_en,
    descTa: job.summary_ta,
    seo: job.seo,
    type: "article",
    publishedTime: job.published_at,
    modifiedTime: job.last_verified_date,
  });
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [job, allJobs] = await Promise.all([
    SeoContentRepository.getJobBySlug(slug, false),
    SeoContentRepository.listJobs(false),
  ]);

  if (!job) {
    notFound();
  }

  const relatedJobs = allJobs.filter((j) => j.id !== job.id).slice(0, 3);
  const url = `/jobs/${job.slug}`;
  const breadcrumb = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Government Jobs", url: "/jobs" },
    { name: job.title_en, url },
  ]);
  const jobPostingSchema = buildJobPostingSchema(job, "en", url);
  const articleSchema = buildArticleSchema({
    type: "NewsArticle",
    title: job.title_en,
    description: job.summary_en,
    url,
    datePublished: job.published_at,
    dateModified: job.last_verified_date,
    locale: "en",
  });
  const faqSchema = buildFaqSchema(job.faqs, "en");

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <JsonLdScript data={articleSchema} />
      <JsonLdScript data={jobPostingSchema} />
      <JsonLdScript data={faqSchema} />
      <JobDetailView job={job} relatedJobs={relatedJobs} />
    </>
  );
}
