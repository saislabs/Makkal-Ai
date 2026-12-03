import type { MetadataRoute } from "next";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://makkal-ai.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "",
    "/services",
    "/schemes",
    "/assistant",
    "/about",
    "/help",
    "/privacy",
    "/terms",
    "/contact",
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  try {
    const [servicesRes, schemes] = await Promise.all([
      ServiceRepository.list({ onlyPublished: true, pageSize: 500 }),
      SchemeRepository.list(undefined, undefined, true),
    ]);

    const serviceUrls = servicesRes.services.map((srv) => ({
      url: `${SITE_URL}/services/${srv.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

    const schemeUrls = schemes.map((sch) => ({
      url: `${SITE_URL}/schemes/${sch.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

    return [...staticRoutes, ...serviceUrls, ...schemeUrls];
  } catch {
    return staticRoutes;
  }
}
