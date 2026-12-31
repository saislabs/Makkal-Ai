import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { buildUrlSetXml, xmlResponse } from "@/lib/seo/sitemap-builder";

export const revalidate = 300;

export async function GET() {
  const res = await ServiceRepository.list({ onlyPublished: true, pageSize: 1000 });
  const items = [
    { path: "/services", changefreq: "daily" as const, priority: 0.9 },
    ...res.services
      .filter((s) => !s.seo?.noindex)
      .map((s) => ({
        path: `/services/${s.slug}`,
        changefreq: "weekly" as const,
        priority: 0.8,
      })),
  ];
  return xmlResponse(buildUrlSetXml(items));
}
