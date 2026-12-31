import { buildSitemapIndexXml, xmlResponse } from "@/lib/seo/sitemap-builder";

export const revalidate = 300;

export async function GET() {
  const xml = buildSitemapIndexXml([
    "/sitemap-services.xml",
    "/sitemap-schemes.xml",
    "/sitemap-jobs.xml",
    "/sitemap-scholarships.xml",
    "/sitemap-guides.xml",
    "/sitemap-districts.xml",
  ]);
  return xmlResponse(xml);
}
