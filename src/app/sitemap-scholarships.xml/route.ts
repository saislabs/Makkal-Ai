import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildUrlSetXml, xmlResponse } from "@/lib/seo/sitemap-builder";

export const revalidate = 300;

export async function GET() {
  const scholarships = await SeoContentRepository.listScholarships(false);
  const items = [
    { path: "/scholarships", changefreq: "weekly" as const, priority: 0.8 },
    ...scholarships
      .filter((s) => !s.seo?.noindex)
      .map((s) => ({
        path: `/scholarships/${s.slug}`,
        lastmod: new Date(s.last_verified_date).toISOString(),
        changefreq: "weekly" as const,
        priority: 0.7,
      })),
  ];
  return xmlResponse(buildUrlSetXml(items));
}
