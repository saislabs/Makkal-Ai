import React from "react";
import type { Metadata } from "next";
import { ServiceDetailClient } from "@/components/public/ServiceDetailClient";
import { getPublicServiceBySlugOrId } from "@/lib/services/public-catalog";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema, buildFaqSchema, buildGovernmentServiceSchema } from "@/lib/seo/schema";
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
  const service = await ServiceRepository.getBySlug(slug);

  if (!service || service.status !== "published") {
    return buildSeoMetadata({
      path: `/services/${slug}`,
      locale,
      prefixedLocaleRoute: true,
      titleEn: "Service Verification Pending",
      titleTa: "சேவை சரிபார்ப்பு நிலுவையில்",
      descEn: "This government service guide is under verification.",
      descTa: "இந்த சேவை சரிபார்ப்பில் உள்ளது.",
      noindex: true,
    });
  }

  return buildSeoMetadata({
    path: `/services/${service.slug}`,
    locale,
    prefixedLocaleRoute: true,
    titleEn: `${service.title_en} – Eligibility, Documents & Steps`,
    titleTa: `${service.title_ta} – தகுதி, ஆவணங்கள் & விண்ணப்ப முறை`,
    descEn: service.short_desc_en || service.detailed_desc_en,
    descTa: service.short_desc_ta || service.detailed_desc_ta,
    seo: service.seo,
    type: "article",
  });
}

export default async function LocalizedServiceDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const locale = parseLocaleParam(lang);

  let initialState: "published" | "pending" | "not_found" | undefined;
  let initialService;
  let initialRelated;
  let initialPendingError = null;

  try {
    const result = await getPublicServiceBySlugOrId(slug);
    initialState = result.state;
    if (result.state === "published") {
      initialService = result.service;
      initialRelated = result.related;
    } else if (result.state === "pending") {
      initialPendingError = result.details;
    }
  } catch {
    initialState = undefined;
  }

  return (
    <>
      {initialState === "published" && initialService && (
        <>
          <JsonLdScript
            data={buildBreadcrumbSchema([
              { name: locale === "ta" ? "முகப்பு" : "Home", url: `/${locale}` },
              { name: locale === "ta" ? "சேவைகள்" : "Services", url: `/${locale}/services` },
              {
                name: locale === "ta" ? initialService.title_ta : initialService.title_en,
                url: `/${locale}/services/${initialService.slug}`,
              },
            ])}
          />
          <JsonLdScript
            data={buildGovernmentServiceSchema(
              initialService,
              locale,
              `/${locale}/services/${initialService.slug}`
            )}
          />
          <JsonLdScript data={buildFaqSchema(initialService.faqs, locale)} />
        </>
      )}
      <ServiceDetailClient
        slug={slug}
        initialState={initialState}
        initialService={initialService}
        initialRelated={initialRelated}
        initialPendingError={initialPendingError}
      />
    </>
  );
}
