import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { GuidesDirectoryView } from "@/components/seo/DocumentsAndGuidesView";

export const revalidate = 60;

export const metadata: Metadata = buildSeoMetadata({
  path: "/guides",
  titleEn: "Step-by-Step Public Service Application Guides (Tamil Nadu)",
  titleTa: "தமிழ்நாடு அரசு சேவை விண்ணப்ப வழிகாட்டிகள்",
  descEn: "Answer-first guides explaining how to apply for Community Certificate, Income Certificate, and Government Jobs after 12th.",
  descTa: "சாதிச் சான்றிதழ், வருமானச் சான்றிதழ் மற்றும் 12-ஆம் வகுப்பிற்குப் பின் அரசு வேலைகளுக்கு விண்ணப்பிப்பது எப்படி?",
});

export default async function GuidesPage() {
  const guides = await SeoContentRepository.listGuides(false);
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Application Guides", url: "/guides" },
        ])}
      />
      <GuidesDirectoryView guides={guides} />
    </>
  );
}
