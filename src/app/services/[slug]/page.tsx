import React from "react";
import { ServiceDetailClient } from "@/components/public/ServiceDetailClient";
import { getPublicServiceBySlugOrId } from "@/lib/services/public-catalog";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildGovernmentServiceSchema,
} from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";

export const revalidate = 60;

interface ServiceDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
  const { slug } = await params;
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
              { name: "Home", url: "/" },
              { name: "Government Services", url: "/services" },
              { name: initialService.title_en, url: `/services/${initialService.slug}` },
            ])}
          />
          <JsonLdScript
            data={buildGovernmentServiceSchema(
              initialService,
              "en",
              `/services/${initialService.slug}`
            )}
          />
          <JsonLdScript data={buildFaqSchema(initialService.faqs, "en")} />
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
