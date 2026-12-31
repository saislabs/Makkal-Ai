import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { SeoContentRepository } from "@/lib/repositories/seoContentRepository";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { apiServerError, apiSuccess } from "@/lib/api-response";
import { GovernmentJob } from "@/types/seo";

export const dynamic = "force-dynamic";

const seoUpdateSchema = z.object({
  entityType: z.enum(["service", "scheme", "job", "scholarship", "document", "guide", "district"]),
  id: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .min(2)
    .max(120)
    .optional(),
  status: z.string().trim().min(2).max(40).optional(),
  sourceUrl: z.string().trim().url().optional().or(z.literal("")),
  lastVerifiedDate: z.string().trim().max(40).optional(),
  seo: z.object({
    seo_title_en: z.string().trim().max(120).optional(),
    seo_title_ta: z.string().trim().max(160).optional(),
    meta_description_en: z.string().trim().max(240).optional(),
    meta_description_ta: z.string().trim().max(280).optional(),
    canonical_url: z.string().trim().url().optional().or(z.literal("")),
    og_image: z.string().trim().max(300).optional(),
    keywords_en: z.array(z.string().trim().max(60)).max(20).optional(),
    keywords_ta: z.array(z.string().trim().max(80)).max(20).optional(),
    noindex: z.boolean().optional(),
    review_status: z.enum(["human_reviewed", "needs_review", "draft"]).optional(),
  }),
});

const jobCreateSchema = z.object({
  title_en: z.string().trim().min(5).max(180),
  title_ta: z.string().trim().min(3).max(200),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).min(3).max(120),
  hiring_org_en: z.string().trim().min(3).max(140),
  hiring_org_ta: z.string().trim().min(3).max(160),
  category: z.enum(["tnpsc", "tnusrb", "teachers", "banking", "central_govt", "state_govt"]),
  qualification: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(80),
  age_limit_en: z.string().trim().min(2).max(160),
  age_limit_ta: z.string().trim().min(2).max(180),
  vacancies_text: z.string().trim().min(2).max(160),
  start_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  summary_en: z.string().trim().min(10).max(500),
  summary_ta: z.string().trim().min(10).max(600),
  official_apply_url: z.string().trim().url(),
  source_url: z.string().trim().url(),
  status: z.enum(["active", "closed", "expired", "draft"]).default("active"),
});

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const [servicesRes, schemes, jobs, scholarships, documents, guides, districts, approvedCenters] =
      await Promise.all([
        ServiceRepository.list({ pageSize: 500 }),
        SchemeRepository.list(undefined, undefined, false),
        SeoContentRepository.listJobs(true),
        SeoContentRepository.listScholarships(true),
        SeoContentRepository.listDocumentGuides(true),
        SeoContentRepository.listGuides(true),
        SeoContentRepository.listDistricts(true),
        CscRepository.listPublicCenters(),
      ]);

    const publishedServices = servicesRes.services.filter((s) => s.status === "published");
    const publishedSchemes = schemes.filter((s) => s.status === "published");
    const activeJobs = jobs.filter((j) => j.status === "active");
    const publishedScholarships = scholarships.filter((s) => s.status === "published");
    const publishedDocs = documents.filter((d) => d.status === "published");
    const publishedGuides = guides.filter((g) => g.status === "published");
    const publishedDistricts = districts.filter((d) => d.status === "published");
    const cscDistrictPages = Array.from(new Set(approvedCenters.map((c) => c.district)));

    const totalBaseUrls =
      publishedServices.length +
      publishedSchemes.length +
      activeJobs.length +
      publishedScholarships.length +
      publishedDocs.length +
      publishedGuides.length +
      publishedDistricts.length +
      cscDistrictPages.length +
      10; // core directories

    const items = [
      ...servicesRes.services.map((s) => ({
        entityType: "service" as const,
        id: s.id,
        slug: s.slug,
        title_en: s.title_en,
        title_ta: s.title_ta,
        desc_en: s.short_desc_en,
        desc_ta: s.short_desc_ta,
        status: s.status,
        sourceUrl: s.official_url,
        lastVerifiedDate: s.verification_date,
        seo: s.seo || {},
      })),
      ...schemes.map((s) => ({
        entityType: "scheme" as const,
        id: s.id,
        slug: s.slug,
        title_en: s.title_en,
        title_ta: s.title_ta,
        desc_en: s.short_desc_en,
        desc_ta: s.short_desc_ta,
        status: s.status,
        sourceUrl: s.official_url,
        lastVerifiedDate: s.verification_date,
        seo: s.seo || {},
      })),
      ...jobs.map((j) => ({
        entityType: "job" as const,
        id: j.id,
        slug: j.slug,
        title_en: j.title_en,
        title_ta: j.title_ta,
        desc_en: j.summary_en,
        desc_ta: j.summary_ta,
        status: j.status,
        sourceUrl: j.source_url,
        lastVerifiedDate: j.last_verified_date,
        seo: j.seo || {},
      })),
      ...scholarships.map((s) => ({
        entityType: "scholarship" as const,
        id: s.id,
        slug: s.slug,
        title_en: s.title_en,
        title_ta: s.title_ta,
        desc_en: s.summary_en,
        desc_ta: s.summary_ta,
        status: s.status,
        sourceUrl: s.source_url,
        lastVerifiedDate: s.last_verified_date,
        seo: s.seo || {},
      })),
      ...documents.map((d) => ({
        entityType: "document" as const,
        id: d.id,
        slug: d.slug,
        title_en: d.title_en,
        title_ta: d.title_ta,
        desc_en: d.direct_answer_en,
        desc_ta: d.direct_answer_ta,
        status: d.status,
        sourceUrl: d.official_source_url,
        lastVerifiedDate: d.last_verified_date,
        seo: d.seo || {},
      })),
      ...guides.map((g) => ({
        entityType: "guide" as const,
        id: g.id,
        slug: g.slug,
        title_en: g.title_en,
        title_ta: g.title_ta,
        desc_en: g.direct_answer_en,
        desc_ta: g.direct_answer_ta,
        status: g.status,
        sourceUrl: g.official_source_url,
        lastVerifiedDate: g.last_verified_date,
        seo: g.seo || {},
      })),
      ...districts.map((d) => ({
        entityType: "district" as const,
        id: d.id,
        slug: d.slug,
        title_en: `${d.name_en} District`,
        title_ta: `${d.name_ta} மாவட்டம்`,
        desc_en: d.overview_en,
        desc_ta: d.overview_ta,
        status: d.status,
        sourceUrl: d.collectorate_portal,
        lastVerifiedDate: d.last_verified_date,
        seo: d.seo || {},
      })),
    ];

    return apiSuccess({
      items,
      summary: {
        totalIndexableCanonicalUrls: totalBaseUrls,
        totalMultilingualUrls: totalBaseUrls * 3, // default + /ta + /en
        countsByModule: {
          services: publishedServices.length,
          schemes: publishedSchemes.length,
          activeJobs: activeJobs.length,
          closedJobs: jobs.length - activeJobs.length,
          scholarships: publishedScholarships.length,
          documents: publishedDocs.length,
          guides: publishedGuides.length,
          districts: publishedDistricts.length,
          cscDistricts: cscDistrictPages.length,
        },
        integrations: {
          siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://makkal-ai.vercel.app",
          ga4Configured: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()),
          gscVerificationConfigured: Boolean(process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim()),
          bingVerificationConfigured: Boolean(process.env.NEXT_PUBLIC_BING_VERIFICATION?.trim()),
        },
        sitemaps: [
          "/sitemap.xml",
          "/sitemap-services.xml",
          "/sitemap-schemes.xml",
          "/sitemap-jobs.xml",
          "/sitemap-scholarships.xml",
          "/sitemap-guides.xml",
          "/sitemap-districts.xml",
        ],
      },
    });
  } catch (err) {
    return apiServerError("Failed to load SEO governance data", err);
  }
}

export async function PATCH(req: NextRequest) {
  const guarded = await guardAdminMutation(req, "ADMIN", seoUpdateSchema);
  if (guarded.error) return guarded.error;

  try {
    const res = await SeoContentRepository.updateSeoMetadata({
      entityType: guarded.data.entityType,
      id: guarded.data.id,
      slug: guarded.data.slug,
      status: guarded.data.status,
      sourceUrl: guarded.data.sourceUrl || undefined,
      lastVerifiedDate: guarded.data.lastVerifiedDate,
      seo: guarded.data.seo,
    });

    if (!res.updated) {
      return apiSuccess({ updated: false }, "Target SEO item not found.", undefined, 404);
    }

    await AuditRepository.log({
      adminId: guarded.admin.uid,
      adminEmail: guarded.admin.email,
      actionType: "UPDATE",
      collectionName: `seo:${guarded.data.entityType}`,
      documentId: guarded.data.id,
      details: `Updated SEO metadata/status for ${guarded.data.entityType} (${guarded.data.id})`,
      actionResult: "SUCCESS",
    });

    return apiSuccess({ updated: true }, "SEO metadata updated and sitemap revalidated.");
  } catch (err) {
    return apiServerError("Failed to update SEO metadata", err);
  }
}

export async function POST(req: NextRequest) {
  const guarded = await guardAdminMutation(req, "ADMIN", jobCreateSchema);
  if (guarded.error) return guarded.error;

  try {
    const today = new Date().toISOString().slice(0, 10);
    const job: GovernmentJob = {
      id: `job-${crypto.randomUUID().slice(0, 8)}`,
      slug: guarded.data.slug,
      title_en: guarded.data.title_en,
      title_ta: guarded.data.title_ta,
      hiring_org_en: guarded.data.hiring_org_en,
      hiring_org_ta: guarded.data.hiring_org_ta,
      category: guarded.data.category,
      employment_type: "FULL_TIME",
      qualification: guarded.data.qualification,
      district: guarded.data.district,
      age_limit_en: guarded.data.age_limit_en,
      age_limit_ta: guarded.data.age_limit_ta,
      vacancies_text: guarded.data.vacancies_text,
      start_date: guarded.data.start_date,
      end_date: guarded.data.end_date,
      selection_process_en: ["As per official recruitment notification"],
      selection_process_ta: ["அதிகாரப்பூர்வ அறிவிப்பின்படி தேர்வு முறை"],
      exam_info_en: "Refer official notification PDF for detailed exam pattern.",
      exam_info_ta: "விரிவான தேர்வு முறைக்கு அதிகாரப்பூர்வ அறிவிப்பைப் பார்க்கவும்.",
      required_documents_en: ["Educational Certificates", "Aadhaar Card", "Community Certificate (if applicable)"],
      required_documents_ta: ["கல்விச் சான்றிதழ்கள்", "ஆதார் அட்டை", "சாதிச் சான்றிதழ் (பொருந்தினால்)"],
      guidance_steps_en: ["Visit official recruitment portal", "Verify eligibility & apply before closing date"],
      guidance_steps_ta: ["அதிகாரப்பூர்வ போர்ட்டலுக்குச் சென்று கடைசி தேதிக்குள் விண்ணப்பிக்கவும்"],
      summary_en: guarded.data.summary_en,
      summary_ta: guarded.data.summary_ta,
      official_apply_url: guarded.data.official_apply_url,
      source_url: guarded.data.source_url,
      last_verified_date: today,
      published_at: today,
      status: guarded.data.status,
      seo: { review_status: "human_reviewed" },
    };

    const created = await SeoContentRepository.saveJob(job);
    return apiSuccess(created, "Government job guide created!", undefined, 201);
  } catch (err) {
    return apiServerError("Failed to create job entry", err);
  }
}
