import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { JobsDirectoryView } from "@/components/seo/JobsView";

export const revalidate = 60;

export const metadata: Metadata = buildSeoMetadata({
  path: "/jobs",
  titleEn: "Tamil Nadu & Central Government Jobs Guidance (TNPSC, TNUSRB, TRB, Banking)",
  titleTa: "தமிழ்நாடு & மத்திய அரசு வேலைவாய்ப்பு வழிகாட்டி",
  descEn: "Verified job notification guides for TNPSC, TNUSRB Police, TRB Teachers, IBPS Banking, and Central Government exams with qualification filters.",
  descTa: "TNPSC, TNUSRB, TRB, வங்கி மற்றும் மத்திய அரசு தேர்வுகளுக்கான தகுதி, வயது, ஆவணங்கள் மற்றும் விண்ணப்பிக்கும் முறை.",
  keywordsEn: ["TNPSC Group 4", "Tamil Nadu Govt Jobs", "TNUSRB Recruitment", "TRB Teachers", "Jobs after 12th"],
});

export default async function JobsPage() {
  const jobs = await SeoContentRepository.listJobs(false);
  const breadcrumb = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Government Jobs", url: "/jobs" },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <JobsDirectoryView jobs={jobs} />
    </>
  );
}
