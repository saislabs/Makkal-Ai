import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { buildUrlSetXml, xmlResponse } from "@/lib/seo/sitemap-builder";

export const revalidate = 300;

export async function GET() {
  const [districts, approvedCenters] = await Promise.all([
    SeoContentRepository.listDistricts(false),
    CscRepository.listPublicCenters(),
  ]);

  const cscDistrictSlugs = Array.from(
    new Set(approvedCenters.map((c) => c.district.toLowerCase().replace(/\s+/g, "-")))
  );

  const items = [
    { path: "/districts", changefreq: "weekly" as const, priority: 0.8 },
    { path: "/csc-centres", changefreq: "daily" as const, priority: 0.8 },
    ...districts
      .filter((d) => !d.seo?.noindex)
      .map((d) => ({
        path: `/districts/${d.slug}`,
        lastmod: new Date(d.last_verified_date).toISOString(),
        changefreq: "weekly" as const,
        priority: 0.7,
      })),
    ...cscDistrictSlugs.map((slug) => ({
      path: `/csc-centres/${slug}`,
      changefreq: "daily" as const,
      priority: 0.7,
    })),
  ];

  return xmlResponse(buildUrlSetXml(items));
}
