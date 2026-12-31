import React from "react";
import type { Metadata } from "next";
import { SchemeDetailClient } from "@/components/public/SchemeDetailClient";
import { getPublicSchemeBySlugOrId } from "@/lib/services/public-catalog";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { parseLocaleParam } from "@/lib/seo/locale";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const scheme = await SchemeRepository.getBySlug(slug, true);
  if (!scheme) {
    return buildSeoMetadata({
      path: `/schemes/${slug}`,
      locale,
      prefixedLocaleRoute: true,
      titleEn: "Welfare Scheme Not Found",
      titleTa: "நலத்திட்டம் கிடைக்கவில்லை",
      descEn: "Scheme not found.",
      descTa: "நலத்திட்டம் கிடைக்கவில்லை.",
      noindex: true,
    });
  }

  return buildSeoMetadata({
    path: `/schemes/${scheme.slug}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: `${scheme.title_en} – Eligibility, Benefits & Apply`,
    titleTa: `${scheme.title_ta} – தகுதி, பயன்கள் & விண்ணப்பம்`,
    descEn: scheme.benefit_en || scheme.short_desc_en,
    descTa: scheme.benefit_ta || scheme.short_desc_ta,
    seo: scheme.seo,
    type: "article",
  });
}

export default async function LocalizedSchemeDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);
  const initialScheme = await getPublicSchemeBySlugOrId(slug).catch(() => undefined);

  return (
    <>
      {initialScheme && (
        <>
          <JsonLdScript
            data={buildBreadcrumbSchema([
              { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
              { name: locale === "ta" ? "நலத்திட்டங்கள்" : "Schemes", url: `/${locale}/schemes` },
              {
                name: locale === "ta" ? initialScheme.title_ta : initialScheme.title_en,
                url: `/${locale}/schemes/${initialScheme.slug}`,
              },
            ])}
          />
          <JsonLdScript
            data={buildArticleSchema({
              title: locale === "ta" ? initialScheme.title_ta : initialScheme.title_en,
              description: locale === "ta" ? initialScheme.short_desc_ta : initialScheme.short_desc_en,
              url: `/${locale}/schemes/${initialScheme.slug}`,
              datePublished: initialScheme.verification_date || "2025-04-16",
              locale,
            })}
          />
          <JsonLdScript data={buildFaqSchema(initialScheme.faqs, locale)} />
        </>
      )}
      <SchemeDetailClient slug={slug} initialScheme={initialScheme} />
    </>
  );
}
