import React from "react";
import { ServiceDetailClient } from "@/components/public/ServiceDetailClient";
import { getPublicServiceBySlugOrId } from "@/lib/services/public-catalog";

export const dynamic = "force-dynamic";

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
    <ServiceDetailClient
      slug={slug}
      initialState={initialState}
      initialService={initialService}
      initialRelated={initialRelated}
      initialPendingError={initialPendingError}
    />
  );
}
