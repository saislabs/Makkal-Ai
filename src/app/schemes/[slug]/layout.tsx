import type { Metadata } from "next";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { buildSeoMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const scheme = await SchemeRepository.getBySlug(slug, true);
  if (!scheme) {
    return buildSeoMetadata({
      path: `/schemes/${slug}`,
      titleEn: "Welfare Scheme Guide",
      titleTa: "அரசு நலத்திட்ட வழிகாட்டி",
      descEn: "Tamil Nadu welfare scheme eligibility, benefits, and official portal guidance.",
      descTa: "தமிழ்நாடு அரசு நலத்திட்டங்களின் தகுதி, பயன்கள் மற்றும் விண்ணப்ப வழிகாட்டுதல்.",
      noindex: true,
    });
  }

  return buildSeoMetadata({
    path: `/schemes/${scheme.slug}`,
    titleEn: `${scheme.title_en} (${scheme.title_ta}) – Eligibility & Apply`,
    titleTa: `${scheme.title_ta} (${scheme.title_en}) – தகுதி & விண்ணப்பம்`,
    descEn: scheme.benefit_en || scheme.short_desc_en || scheme.department_en,
    descTa: scheme.benefit_ta || scheme.short_desc_ta || scheme.department_ta,
    seo: scheme.seo,
    type: "article",
  });
}

export default function SchemeDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
