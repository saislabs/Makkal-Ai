import type { Metadata } from "next";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const scheme = await SchemeRepository.getBySlug(slug, true);
  if (!scheme) {
    return {
      title: "Welfare Scheme Guide",
      alternates: { canonical: `/schemes/${slug}` },
    };
  }

  return {
    title: `${scheme.title_en} (${scheme.title_ta})`,
    description: scheme.benefit_en || scheme.short_desc_en || scheme.department_en,
    alternates: { canonical: `/schemes/${scheme.slug}` },
    openGraph: {
      title: `${scheme.title_en} | MAKKAL AI`,
      description: scheme.benefit_en || scheme.short_desc_en || scheme.department_en,
      url: `/schemes/${scheme.slug}`,
    },
  };
}

export default function SchemeDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
