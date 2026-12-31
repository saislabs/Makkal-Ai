import React from "react";
import { SchemeDetailClient } from "@/components/public/SchemeDetailClient";
import { getPublicSchemeBySlugOrId } from "@/lib/services/public-catalog";
import { buildArticleSchema, buildBreadcrumbSchema, buildFaqSchema } from "@/lib/seo/schema";
import { JsonLdScript } from "@/components/seo/JsonLdScript";

export const revalidate = 60;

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

  return (
    <>
      {initialScheme && (
        <>
          <JsonLdScript
            data={buildBreadcrumbSchema([
              { name: "Home", url: "/" },
              { name: "Government Schemes", url: "/schemes" },
              { name: initialScheme.title_en, url: `/schemes/${initialScheme.slug}` },
            ])}
          />
          <JsonLdScript
            data={buildArticleSchema({
              title: initialScheme.title_en,
              description: initialScheme.short_desc_en || initialScheme.benefit_en,
              url: `/schemes/${initialScheme.slug}`,
              datePublished: initialScheme.verification_date || "2025-04-16",
              locale: "en",
            })}
          />
          <JsonLdScript data={buildFaqSchema(initialScheme.faqs, "en")} />
        </>
      )}
      <SchemeDetailClient slug={slug} initialScheme={initialScheme} />
    </>
  );
}
