import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { DocumentsDirectoryView } from "@/components/seo/DocumentsAndGuidesView";

export const revalidate = 60;

export const metadata: Metadata = buildSeoMetadata({
  path: "/documents",
  titleEn: "Required Documents Checklists for Tamil Nadu Certificates",
  titleTa: "தமிழ்நாடு அரசு சான்றிதழ்களுக்குத் தேவையான ஆவணங்கள் பட்டியல்",
  descEn: "Exact mandatory and supporting documents with e-Sevai scan size specifications for Income, Community, and Patta certificates.",
  descTa: "வருமானம், சாதி மற்றும் பட்டா சான்றிதழ்களுக்குத் தேவையான ஆவணங்கள் மற்றும் கோப்பு அளவு விவரங்கள்.",
});

export default async function DocumentsPage() {
  const docs = await SeoContentRepository.listDocumentGuides(false);
  return (
    <>
      <JsonLdScript
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Documents", url: "/documents" },
        ])}
      />
      <DocumentsDirectoryView docs={docs} />
    </>
  );
}
