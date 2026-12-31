import React from "react";
import type { Metadata } from "next";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { GuidesDirectoryView } from "@/components/seo/DocumentsAndGuidesView";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  return buildSeoMetadata({
    path: "/guides",
    locale,
    prefixedLocaleRoute: true,
    titleEn: "Step-by-Step Public Service Application Guides",
    titleTa: "அரசு சேவை விண்ணப்ப வழிகாட்டிகள்",
    descEn: "Step-by-step civic guides for certificates and government recruitment.",
    descTa: "சாதி, வருமானச் சான்றிதழ்கள் மற்றும் அரசு வேலைகளுக்கு விண்ணப்பிக்கும் வழிகாட்டிகள்.",
  });
}

export default async function LocalizedGuidesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale = parseLocaleParam(lang);
  const guides = await SeoContentRepository.listGuides(false);
  return <GuidesDirectoryView guides={guides} forcedLocale={locale} prefixPath={`/${locale}`} />;
}
