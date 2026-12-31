import type { Metadata } from "next";
import type { SeoMetadataFields, SupportedLocale } from "@/types/seo";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://makkal-ai.vercel.app").replace(
  /\/+$/,
  ""
);

export const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/icon-512x512.png`;

export function normalizeSeoPath(path: string): string {
  if (!path || path === "/") return "";
  return path.startsWith("/") ? path : `/${path}`;
}

export interface BuildSeoMetadataInput {
  path: string; // unprefixed canonical path e.g. "/services/income-certificate" or "/"
  locale?: SupportedLocale;
  prefixedLocaleRoute?: boolean; // true when rendered under /ta/... or /en/...
  titleEn: string;
  titleTa: string;
  descEn: string;
  descTa: string;
  keywordsEn?: string[];
  keywordsTa?: string[];
  seo?: SeoMetadataFields;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
}

export function buildSeoMetadata(input: BuildSeoMetadataInput): Metadata {
  const locale: SupportedLocale = input.locale || "en";
  const normPath = normalizeSeoPath(input.path);

  const rawTitle =
    locale === "ta"
      ? input.seo?.seo_title_ta || input.titleTa
      : input.seo?.seo_title_en || input.titleEn;

  const rawDesc =
    locale === "ta"
      ? input.seo?.meta_description_ta || input.descTa
      : input.seo?.meta_description_en || input.descEn;

  const description = rawDesc.slice(0, 160);
  const keywords =
    locale === "ta"
      ? input.seo?.keywords_ta || input.keywordsTa
      : input.seo?.keywords_en || input.keywordsEn;

  const canonicalPath = input.prefixedLocaleRoute
    ? `/${locale}${normPath || ""}`
    : normPath || "/";

  const canonicalUrl = input.seo?.canonical_url?.trim() || `${SITE_URL}${canonicalPath}`;
  const ogImage = input.seo?.og_image?.trim() || DEFAULT_OG_IMAGE;
  const shouldNoIndex = Boolean(input.noindex || input.seo?.noindex);

  const taUrl = `${SITE_URL}/ta${normPath || ""}`;
  const enUrl = `${SITE_URL}/en${normPath || ""}`;
  const xDefaultUrl = `${SITE_URL}${normPath || "/"}`;

  return {
    title: rawTitle,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        "ta-IN": taUrl,
        "en-IN": enUrl,
        "x-default": xDefaultUrl,
      },
    },
    robots: shouldNoIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-snippet": -1,
            "max-image-preview": "large",
            "max-video-preview": -1,
          },
        },
    openGraph: {
      type: input.type || "website",
      locale: locale === "ta" ? "ta_IN" : "en_IN",
      alternateLocale: [locale === "ta" ? "en_IN" : "ta_IN"],
      siteName: "MAKKAL AI",
      title: `${rawTitle} | MAKKAL AI`,
      description,
      url: canonicalUrl,
      images: [{ url: ogImage, width: 512, height: 512, alt: rawTitle }],
      ...(input.type === "article" && input.publishedTime
        ? { publishedTime: input.publishedTime, modifiedTime: input.modifiedTime || input.publishedTime }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${rawTitle} | MAKKAL AI`,
      description,
      images: [ogImage],
    },
  };
}
