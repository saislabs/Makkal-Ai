import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { buildUrlSetXml, xmlResponse } from "@/lib/seo/sitemap-builder";

export const revalidate = 300;

export async function GET() {
  const schemes = await SchemeRepository.list(undefined, undefined, true);
  const items = [
    { path: "/schemes", changefreq: "daily" as const, priority: 0.9 },
    ...schemes
      .filter((s) => !s.seo?.noindex)
      .map((s) => ({
        path: `/schemes/${s.slug}`,
        changefreq: "weekly" as const,
        priority: 0.8,
      })),
  ];
  return xmlResponse(buildUrlSetXml(items));
}
