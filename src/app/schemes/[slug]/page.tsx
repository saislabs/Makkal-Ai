import React from "react";
import { SchemeDetailClient } from "@/components/public/SchemeDetailClient";
import { getPublicSchemeBySlugOrId } from "@/lib/services/public-catalog";

export const dynamic = "force-dynamic";

interface SchemeDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function SchemeDetailPage({ params }: SchemeDetailPageProps) {
  const { slug } = await params;
  let initialScheme;
  try {
    initialScheme = await getPublicSchemeBySlugOrId(slug);
  } catch {
    initialScheme = undefined;
  }

  return <SchemeDetailClient slug={slug} initialScheme={initialScheme} />;
}
