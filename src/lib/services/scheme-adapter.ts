import type { GovernmentScheme, GovernmentService } from "@/types/service";

/**
 * Converts a Welfare Scheme record into the unified GovernmentService shape
 * so booking flows, checklists, and modals work identically for services and schemes.
 */
export function schemeToGovernmentService(scheme: GovernmentScheme): GovernmentService {
  const benefitSummary = scheme.benefit_en || scheme.short_desc_en;
  return {
    id: scheme.id,
    service_type: "scheme",
    slug: scheme.slug,
    title_en: scheme.title_en,
    title_ta: scheme.title_ta,
    department_en: scheme.department_en,
    department_ta: scheme.department_ta,
    category_id: "schemes",
    category_en: "Welfare Schemes",
    category_ta: "நலத்திட்டங்கள்",
    short_desc_en: scheme.short_desc_en || benefitSummary,
    short_desc_ta: scheme.short_desc_ta || scheme.benefit_ta,
    detailed_desc_en: `${scheme.short_desc_en}${scheme.benefit_en ? ` Benefit: ${scheme.benefit_en}.` : ""}`,
    detailed_desc_ta: `${scheme.short_desc_ta}${scheme.benefit_ta ? ` பயன்: ${scheme.benefit_ta}.` : ""}`,
    eligibility_en: Array.isArray(scheme.eligibility_en) ? scheme.eligibility_en : [],
    eligibility_ta: Array.isArray(scheme.eligibility_ta) ? scheme.eligibility_ta : [],
    required_documents: Array.isArray(scheme.required_documents) ? scheme.required_documents : [],
    steps: [],
    fee_amount: 0,
    fee_en: "Free (Welfare Scheme)",
    fee_ta: "இலவசம் (நலத்திட்டம்)",
    processing_time_en: "As per department schedule",
    processing_time_ta: "துறை அட்டவணைப்படி",
    benefits: scheme.benefit_en,
    official_url: scheme.official_url,
    portal_name_en: scheme.department_en,
    portal_name_ta: scheme.department_ta,
    verification_date: scheme.verification_date,
    last_verified_date: scheme.last_verified_date,
    verified_by: "MAKKAL AI Editorial Verification",
    source_reference: scheme.source_reference,
    status: scheme.status,
    is_popular: true,
    icon_name: scheme.icon_name || "Gift",
    faqs: scheme.faqs,
    seo: scheme.seo,
  };
}
