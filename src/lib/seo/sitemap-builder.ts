import { SITE_URL } from "./metadata";

export interface SitemapEntryItem {
  path: string; // unprefixed path e.g. "/services/income-certificate" or ""
  lastmod?: string;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: number;
  bilingual?: boolean;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildSitemapIndexXml(sitemapPaths: string[]): string {
  const now = new Date().toISOString();
  const entries = sitemapPaths
    .map(
      (p) => `  <sitemap>
    <loc>${escapeXml(`${SITE_URL}${p}`)}</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>
`;
}

export function buildUrlSetXml(items: SitemapEntryItem[]): string {
  const nowIso = new Date().toISOString();
  const urls: string[] = [];

  for (const item of items) {
    const norm = item.path === "/" ? "" : item.path.startsWith("/") ? item.path : `/${item.path}`;
    const lastmod = item.lastmod || nowIso;
    const changefreq = item.changefreq || "weekly";
    const priority = (item.priority ?? 0.7).toFixed(1);

    const taLoc = `${SITE_URL}/ta${norm}`;
    const enLoc = `${SITE_URL}/en${norm}`;
    const defaultLoc = `${SITE_URL}${norm || "/"}`;

    if (item.bilingual !== false) {
      for (const loc of [defaultLoc, taLoc, enLoc]) {
        urls.push(`  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
    <xhtml:link rel="alternate" hreflang="ta-IN" href="${escapeXml(taLoc)}" />
    <xhtml:link rel="alternate" hreflang="en-IN" href="${escapeXml(enLoc)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(defaultLoc)}" />
  </url>`);
      }
    } else {
      urls.push(`  <url>
    <loc>${escapeXml(defaultLoc)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
