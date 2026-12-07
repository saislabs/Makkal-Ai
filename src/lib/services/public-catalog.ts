import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { normalizeApplicationSteps } from "@/lib/services/step-utils";
import type { GovernmentScheme, GovernmentService } from "@/types/service";

export function toComingSoonTeaser(s: GovernmentService): GovernmentService {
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

export async function getPublicServicesCatalog(options: {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  department?: string;
  fee?: "all" | "free" | "paid";
  includeUpcoming?: boolean;
} = {}) {
  const result = await ServiceRepository.list({
    page: options.page ?? 1,
    pageSize: options.pageSize ?? 100,
    search: options.search,
    category: options.category,
    department: options.department,
    fee: options.fee,
    onlyPublished: true,
  });

  const publishedServices = result.services.map((srv) => ({
    ...srv,
    steps: normalizeApplicationSteps(srv.steps, srv.official_url),
  }));

  if (!options.includeUpcoming) {
    return {
      services: publishedServices,
      meta: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      },
    };
  }

  const [pendingRes, verifiedRes] = await Promise.all([
    ServiceRepository.list({
      page: 1,
      pageSize: 100,
      search: options.search,
      category: options.category,
      department: options.department,
      status: "pending_verification",
      onlyPublished: false,
    }),
    ServiceRepository.list({
      page: 1,
      pageSize: 100,
      search: options.search,
      category: options.category,
      department: options.department,
      status: "verified",
      onlyPublished: false,
    }),
  ]);

  const upcomingTeasers = [...pendingRes.services, ...verifiedRes.services].map(toComingSoonTeaser);
  const combined = [...publishedServices, ...upcomingTeasers];

  return {
    services: combined,
    meta: {
      total: combined.length,
      page: result.page,
      pageSize: Math.max(options.pageSize ?? 100, combined.length),
      totalPages: result.totalPages,
    },
  };
}

export type PublicServiceLookupResult =
  | { state: "published"; service: GovernmentService; related: GovernmentService[] }
  | {
      state: "pending";
      details: {
        status: string;
        title_en: string;
        title_ta: string;
        department_en: string;
        department_ta: string;
      };
    }
  | { state: "not_found" };

export async function getPublicServiceBySlugOrId(
  slug: string
): Promise<PublicServiceLookupResult> {
  let service = await ServiceRepository.getBySlug(slug);
  if (!service) {
    service = await ServiceRepository.getById(slug);
  }

  if (
    !service ||
    service.status === "draft" ||
    service.status === "rejected" ||
    service.status === "archived"
  ) {
    return { state: "not_found" };
  }

  if (service.status !== "published") {
    return {
      state: "pending",
      details: {
        status: service.status,
        title_en: service.title_en,
        title_ta: service.title_ta,
        department_en: service.department_en,
        department_ta: service.department_ta,
      },
    };
  }

  const relatedList = await ServiceRepository.list({
    category: service.category_id,
    onlyPublished: true,
    pageSize: 4,
  });
  const related = relatedList.services.filter((s) => s.id !== service!.id).slice(0, 3);

  return {
    state: "published",
    service: {
      ...service,
      steps: normalizeApplicationSteps(service.steps, service.official_url),
    },
    related,
  };
}

export async function getPublicSchemesCatalog(options: {
  search?: string;
  department?: string;
} = {}): Promise<GovernmentScheme[]> {
  return SchemeRepository.list(options.search, options.department, true);
}

export async function getPublicSchemeBySlugOrId(
  slug: string
): Promise<GovernmentScheme | null> {
  let scheme = await SchemeRepository.getBySlug(slug, true);
  if (!scheme) {
    const byId = await SchemeRepository.getById(slug);
    if (byId && byId.status === "published") {
      scheme = byId;
    }
  }
  return scheme;
}
