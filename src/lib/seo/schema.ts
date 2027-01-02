import type { GovernmentService } from "@/types/service";
import type { FaqItem, GovernmentJob, SupportedLocale } from "@/types/seo";
import type { PublicCscCenter } from "@/types/csc";
import { SITE_URL } from "./metadata";

export function buildBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE_URL}${item.url}`,
    })),
  };
}

export function buildGovernmentServiceSchema(
  service: GovernmentService,
  locale: SupportedLocale,
  url: string
) {
  return {
    "@context": "https://schema.org",
    "@type": "GovernmentService",
    name: locale === "ta" ? service.title_ta : service.title_en,
    alternateName: locale === "ta" ? service.title_en : service.title_ta,
    description: locale === "ta" ? service.short_desc_ta : service.short_desc_en,
    serviceType: service.category_en,
    provider: {
      "@type": "GovernmentOrganization",
      name: locale === "ta" ? service.department_ta : service.department_en,
    },
    areaServed: {
      "@type": "State",
      name: "Tamil Nadu",
    },
    url: url.startsWith("http") ? url : `${SITE_URL}${url}`,
    ...(service.official_url ? { sameAs: service.official_url } : {}),
  };
}

export function buildArticleSchema(params: {
  type?: "Article" | "NewsArticle";
  title: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  locale: SupportedLocale;
}) {
  return {
    "@context": "https://schema.org",
    "@type": params.type || "Article",
    headline: params.title,
    description: params.description,
    inLanguage: params.locale === "ta" ? "ta-IN" : "en-IN",
    datePublished: params.datePublished,
    dateModified: params.dateModified || params.datePublished,
    mainEntityOfPage: params.url.startsWith("http") ? params.url : `${SITE_URL}${params.url}`,
    author: {
      "@type": "Organization",
      name: "MAKKAL AI Editorial Team (SAISNOVA Technologies)",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "SAISNOVA Technologies",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/assets/icon-512x512.png`,
      },
    },
  };
}

/**
 * Generates JobPosting JSON-LD strictly for genuine ACTIVE, non-expired vacancies.
 * Automatically returns null if status !== "active" or end_date has passed.
 */
export function buildJobPostingSchema(
  job: GovernmentJob,
  locale: SupportedLocale,
  url: string
) {
  if (job.status !== "active") return null;

  if (job.end_date) {
    const validUntil = new Date(`${job.end_date}T23:59:59Z`);
    if (Number.isFinite(validUntil.getTime()) && validUntil.getTime() < Date.now()) {
      return null;
    }
  }

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: locale === "ta" ? job.title_ta : job.title_en,
    description: locale === "ta" ? job.summary_ta : job.summary_en,
    hiringOrganization: {
      "@type": "GovernmentOrganization",
      name: locale === "ta" ? job.hiring_org_ta : job.hiring_org_en,
      sameAs: job.source_url,
    },
    employmentType: job.employment_type,
    datePosted: job.published_at,
    ...(job.end_date ? { validThrough: `${job.end_date}T23:59:59+05:30` } : {}),
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressRegion: "Tamil Nadu",
        addressLocality: job.district === "All Tamil Nadu" ? "Chennai" : job.district,
        addressCountry: "IN",
      },
    },
    url: url.startsWith("http") ? url : `${SITE_URL}${url}`,
    directApply: false,
    ...(job.salary_min_inr && job.salary_max_inr
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "INR",
            value: {
              "@type": "QuantitativeValue",
              minValue: job.salary_min_inr,
              maxValue: job.salary_max_inr,
              unitText: "MONTH",
            },
          },
        }
      : {}),
  };
}

export function buildFaqSchema(faqs: FaqItem[] | undefined, locale: SupportedLocale) {
  if (!Array.isArray(faqs) || faqs.length === 0) return null;
  const validFaqs = faqs.filter((f) =>
    locale === "ta" ? f.question_ta && f.answer_ta : f.question_en && f.answer_en
  );
  if (validFaqs.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: validFaqs.map((f) => ({
      "@type": "Question",
      name: locale === "ta" ? f.question_ta : f.question_en,
      acceptedAnswer: {
        "@type": "Answer",
        text: locale === "ta" ? f.answer_ta : f.answer_en,
      },
    })),
  };
}

export function buildCscCentreSchema(center: PublicCscCenter, url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: center.centerName,
    address: {
      "@type": "PostalAddress",
      streetAddress: center.address,
      addressLocality: center.district,
      addressRegion: "Tamil Nadu",
      postalCode: center.pincode,
      addressCountry: "IN",
    },
    telephone: center.phone,
    openingHours: `${center.openTime}-${center.closeTime}`,
    url: url.startsWith("http") ? url : `${SITE_URL}${url}`,
  };
}
