import { NextRequest } from "next/server";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { parsePositiveInt } from "@/lib/security/admin-guard";
import { normalizeApplicationSteps } from "@/lib/services/step-utils";
import type { GovernmentService } from "@/types/service";

export const dynamic = "force-dynamic";

function toComingSoonTeaser(s: GovernmentService): GovernmentService {
  return {
    id: s.id,
    service_id: s.service_id,
    service_type: s.service_type,
    slug: s.slug,
    title_en: s.title_en,
    title_ta: s.title_ta,
    department_en: s.department_en,
    department_ta: s.department_ta || s.department_en,
    category_id: s.category_id,
    category_en: s.category_en,
    category_ta: s.category_ta,
    short_desc_en:
      "Official service details and application procedures are currently undergoing administrative verification. Coming soon.",
    short_desc_ta:
      "அதிகாரப்பூர்வ சேவை விவரங்கள் மற்றும் விண்ணப்பிக்கும் முறைகள் நிர்வாக சரிபார்ப்பில் உள்ளன. விரைவில் வெளியிடப்படும்.",
    detailed_desc_en: "",
    detailed_desc_ta: "",
    eligibility_en: [],
    eligibility_ta: [],
    required_documents: [],
    steps: [],
    fee_amount: 0,
    fee_en: "Coming Soon",
    fee_ta: "விரைவில்",
    processing_time_en: "Under Verification",
    processing_time_ta: "சரிபார்ப்பில்",
    official_url: "",
    portal_name_en: "",
    portal_name_ta: "",
    verification_date: "",
    verified_by: "Pending Verification",
    source_reference: "",
    status: s.status === "verified" ? "verified" : "pending_verification",
    is_popular: false,
    icon_name: s.icon_name || "FileText",
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parsePositiveInt(searchParams.get("page"), 1, 1000);
    const pageSize = parsePositiveInt(searchParams.get("pageSize"), 10, 100);
    const search = (searchParams.get("search") || searchParams.get("q") || "").trim() || undefined;
    const category = searchParams.get("category") || undefined;
    const department = searchParams.get("department") || undefined;
    const fee = (searchParams.get("fee") as "all" | "free" | "paid") || undefined;
    const includeUpcoming = searchParams.get("includeUpcoming") === "true";

    const result = await ServiceRepository.list({
      page,
      pageSize,
      search,
      category,
      department,
      fee,
      onlyPublished: true,
    });

    const publishedServices = result.services.map((srv) => ({
      ...srv,
      steps: normalizeApplicationSteps(srv.steps, srv.official_url),
    }));

    if (!includeUpcoming) {
      return apiSuccess(publishedServices, "Published services retrieved successfully", {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      });
    }

    const [pendingRes, verifiedRes] = await Promise.all([
      ServiceRepository.list({
        page: 1,
        pageSize: 100,
        search,
        category,
        department,
        status: "pending_verification",
        onlyPublished: false,
      }),
      ServiceRepository.list({
        page: 1,
        pageSize: 100,
        search,
        category,
        department,
        status: "verified",
        onlyPublished: false,
      }),
    ]);

    const upcomingTeasers = [...pendingRes.services, ...verifiedRes.services].map(toComingSoonTeaser);
    const combined = [...publishedServices, ...upcomingTeasers];

    return apiSuccess(combined, "Published and upcoming services retrieved successfully", {
      total: combined.length,
      page: result.page,
      pageSize: Math.max(pageSize, combined.length),
      totalPages: result.totalPages,
    });
  } catch (err: any) {
    return apiServerError("Failed to retrieve services", err?.message);
  }
}
