import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://makkal-ai.vercel.app").replace(
  /\/+$/,
  ""
);

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/ta",
          "/en",
          "/services",
          "/schemes",
          "/jobs",
          "/scholarships",
          "/documents",
          "/guides",
          "/districts",
          "/csc-centres",
          "/assistant",
          "/about",
          "/help",
          "/privacy",
          "/terms",
          "/contact",
        ],
        disallow: [
          "/admin",
          "/admin/*",
          "/csc",
          "/csc/*",
          "/api/*",
          "/book",
          "/track",
          "/services?*",
          "/jobs?*",
        ],
      },
    ],
    sitemap: [
      `${SITE_URL}/sitemap.xml`,
      `${SITE_URL}/sitemap-services.xml`,
      `${SITE_URL}/sitemap-schemes.xml`,
      `${SITE_URL}/sitemap-jobs.xml`,
      `${SITE_URL}/sitemap-scholarships.xml`,
      `${SITE_URL}/sitemap-guides.xml`,
      `${SITE_URL}/sitemap-districts.xml`,
    ],
  };
}
