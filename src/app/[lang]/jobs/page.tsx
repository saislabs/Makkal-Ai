import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { JobsDirectoryView } from "@/components/seo/JobsView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  return buildSeoMetadata({
    path: "/jobs",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Tamil Nadu & Central Government Jobs Guidance",
    titleTa: "தமிழ்நாடு & மத்திய அரசு வேலைவாய்ப்பு வழிகாட்டி",
    descEn: "TNPSC, TNUSRB, TRB, IBPS Banking & Central Govt job guidance in Tamil and English.",
    descTa: "TNPSC, TNUSRB, TRB, வங்கி மற்றும் மத்திய அரசு வேலைவாய்ப்பு அறிவிப்புகள் & தகுதிகள்.",
  });
}

export default async function LocalizedJobsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  const jobs = await SeoContentRepository.listJobs(false);

  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
          { name: locale === "ta" ? "அரசு வேலைகள்" : "Jobs", url: `/${locale}/jobs` },
        ])}
      />
      <JobsDirectoryView jobs={jobs} forcedLocale={locale} prefixPath={`/${locale}`} />
    </>
  );
}
