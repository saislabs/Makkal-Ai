import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildUrlSetXml, xmlResponse } from "@/lib/seo/sitemap-builder";

export const revalidate = 300;

export async function GET() {
  const jobs = await SeoContentRepository.listJobs(false);
  const items = [
    { path: "/jobs", changefreq: "daily" as const, priority: 0.9 },
    ...jobs
      .filter((j) => j.status === "active" && !j.seo?.noindex)
      .map((j) => ({
        path: `/jobs/${j.slug}`,
        lastmod: new Date(j.last_verified_date || j.published_at).toISOString(),
        changefreq: "daily" as const,
        priority: 0.8,
      })),
  ];
  return xmlResponse(buildUrlSetXml(items));
}
