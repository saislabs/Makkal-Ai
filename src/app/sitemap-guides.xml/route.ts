import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { buildUrlSetXml, xmlResponse } from "@/lib/seo/sitemap-builder";

export const revalidate = 300;

export async function GET() {
  const [guides, docs] = await Promise.all([
    SeoContentRepository.listGuides(false),
    SeoContentRepository.listDocumentGuides(false),
  ]);

  const items = [
    { path: "/", changefreq: "daily" as const, priority: 1.0, bilingual: true },
    { path: "/assistant", changefreq: "weekly" as const, priority: 0.8, bilingual: false },
    { path: "/about", changefreq: "monthly" as const, priority: 0.5, bilingual: false },
    { path: "/help", changefreq: "monthly" as const, priority: 0.5, bilingual: false },
    { path: "/contact", changefreq: "monthly" as const, priority: 0.5, bilingual: false },
    { path: "/privacy", changefreq: "monthly" as const, priority: 0.3, bilingual: false },
    { path: "/terms", changefreq: "monthly" as const, priority: 0.3, bilingual: false },
    { path: "/guides", changefreq: "weekly" as const, priority: 0.8, bilingual: true },
    { path: "/documents", changefreq: "weekly" as const, priority: 0.8, bilingual: true },
    ...guides
      .filter((g) => !g.seo?.noindex)
      .map((g) => ({
        path: `/guides/${g.slug}`,
        lastmod: new Date(g.last_verified_date).toISOString(),
        changefreq: "weekly" as const,
        priority: 0.8,
        bilingual: true,
      })),
    ...docs
      .filter((d) => !d.seo?.noindex)
      .map((d) => ({
        path: `/documents/${d.slug}`,
        lastmod: new Date(d.last_verified_date).toISOString(),
        changefreq: "weekly" as const,
        priority: 0.8,
        bilingual: true,
      })),
  ];

  return xmlResponse(buildUrlSetXml(items));
}
