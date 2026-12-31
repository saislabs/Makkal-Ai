import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { DocumentsDirectoryView } from "@/components/seo/DocumentsAndGuidesView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  return buildSeoMetadata({
    path: "/documents",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Required Documents Checklists (Tamil Nadu e-Sevai)",
    titleTa: "அரசு சேவைகளுக்குத் தேவையான ஆவணங்கள் பட்டியல்",
    descEn: "Verified mandatory & optional document checklists with scan specs.",
    descTa: "வருமானம், சாதி & பட்டா சான்றிதழ்களுக்குத் தேவையான ஆவணங்கள்.",
  });
}

export default async function LocalizedDocumentsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  const docs = await SeoContentRepository.listDocumentGuides(false);
  return <DocumentsDirectoryView docs={docs} forcedLocale={locale} prefixPath={`/${locale}`} />;
}
