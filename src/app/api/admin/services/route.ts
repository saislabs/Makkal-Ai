import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { ServiceRepository } from "@/lib/repositories/serviceRepository";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { CORE_SERVICE_CATEGORIES } from "@/lib/services/category-taxonomy";
import { serviceFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import {
  authorizeAdmin,
  guardAdminMutation,
  parsePositiveInt,
} from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const page = parsePositiveInt(searchParams.get("page"), 1, 1000);
    const pageSize = parsePositiveInt(searchParams.get("pageSize"), 10, 200);
    const search = searchParams.get("search") || undefined;
    const category = searchParams.get("category") || undefined;
    const department = searchParams.get("department") || undefined;
    const fee = (searchParams.get("fee") as "all" | "free" | "paid") || undefined;
    const status = searchParams.get("status") || undefined;

    const result = await ServiceRepository.list({
      page,
      pageSize,
      search,
      category,
      department,
      fee,
      status,
      onlyPublished: false,
    });

    return apiSuccess(result.services, "Services retrieved successfully", {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    });
  } catch (err: any) {
    return apiServerError("Failed to retrieve services", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "EDITOR");
  if (guard.error) return guard.error;
  const { admin, data: rawBody } = guard;

  const validated = serviceFormSchema.safeParse(rawBody);
  if (!validated.success) {
    const { apiValidationError } = await import("@/lib/api-response");
    return apiValidationError(validated.error.flatten());
  }

  try {
    const payload = validated.data;
    const slug =
      payload.title_en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Math.random().toString(36).substring(2, 6);

    const safeStatus =
      admin.role === "SUPER_ADMIN"
        ? payload.status
        : payload.status === "draft"
        ? "draft"
        : "pending_verification";

    const matchedCategory = await CategoryRepository.getById(payload.category_id);
    const coreCategory = CORE_SERVICE_CATEGORIES.find((c) => c.id === payload.category_id);
    const categoryEn =
      matchedCategory?.name_en ||
      coreCategory?.title_en ||
      (payload.category_id === "schemes" ? "Welfare Schemes" : "Government Services");
    const categoryTa =
      matchedCategory?.name_ta ||
      coreCategory?.title_ta ||
      (payload.category_id === "schemes" ? "நலத்திட்டங்கள்" : "அரசு சேவைகள்");

    const newService = await ServiceRepository.create(
      {
        ...payload,
        title_en: sanitizeText(payload.title_en),
        title_ta: sanitizeText(payload.title_ta),
        department_en: sanitizeText(payload.department_en),
        department_ta: sanitizeText(payload.department_ta),
        short_desc_en: sanitizeText(payload.short_desc_en),
        short_desc_ta: sanitizeText(payload.short_desc_ta),
        detailed_desc_en: sanitizeText(payload.detailed_desc_en),
        detailed_desc_ta: sanitizeText(payload.detailed_desc_ta),
        fee_en: sanitizeText(payload.fee_en),
        fee_ta: sanitizeText(payload.fee_ta),
        processing_time_en: sanitizeText(payload.processing_time_en),
        processing_time_ta: sanitizeText(payload.processing_time_ta),
        source_reference: sanitizeText(payload.source_reference),
        status: safeStatus,
        slug,
        category_en: categoryEn,
        category_ta: categoryTa,
        eligibility_en: payload.eligibility_en?.length
          ? payload.eligibility_en.map((e) => sanitizeText(e)).filter(Boolean)
          : ["Permanent resident of Tamil Nadu"],
        eligibility_ta: payload.eligibility_ta?.length
          ? payload.eligibility_ta.map((e) => sanitizeText(e)).filter(Boolean)
          : ["தமிழ்நாட்டில் நிரந்தரமாக வசிப்பவராக இருத்தல்"],
        required_documents: payload.required_documents?.length
          ? payload.required_documents.map((doc) => ({
              ...doc,
              name_en: sanitizeText(doc.name_en),
              name_ta: sanitizeText(doc.name_ta),
              description_en: sanitizeText(doc.description_en || ""),
              description_ta: sanitizeText(doc.description_ta || ""),
            }))
          : [
              {
                id: "d-1",
                name_en: "Aadhaar Card",
                name_ta: "ஆதார் அட்டை",
                mandatory: true,
                description_en: "Identity proof",
                description_ta: "அடையாள சான்று",
              },
            ],
        steps: payload.steps?.length
          ? payload.steps.map((st, idx) => ({
              step: st.step || idx + 1,
              title_en: sanitizeText(st.title_en),
              title_ta: sanitizeText(st.title_ta),
              desc_en: sanitizeText(st.desc_en),
              desc_ta: sanitizeText(st.desc_ta),
              is_online: Boolean(st.is_online),
              ...(st.action_url ? { action_url: st.action_url } : {}),
            }))
          : [
              {
                step: 1,
                title_en: "Access Official Portal",
                title_ta: "அதிகாரப்பூர்வ போர்ட்டலை அணுகவும்",
                desc_en: "Navigate to the official portal and complete application.",
                desc_ta: "அதிகாரப்பூர்வ இணையதளத்தில் விண்ணப்பிக்கவும்.",
                is_online: true,
              },
            ],
        portal_name_en: sanitizeText(payload.portal_name_en || payload.department_en),
        portal_name_ta: sanitizeText(payload.portal_name_ta || payload.department_ta),
        verification_date: new Date().toISOString().split("T")[0],
        last_verified_date: new Date().toISOString().split("T")[0],
        verified_by: safeStatus === "published" ? admin.email : "Pending Verification",
        created_by: admin.email,
        is_popular: Boolean(payload.is_popular),
        icon_name: sanitizeText(payload.icon_name || "FileText") || "FileText",
      },
      admin.email,
      admin.uid
    );

    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
    return apiSuccess(newService, "Service created successfully", undefined, 201);
  } catch (err: any) {
    return apiServerError("Failed to create service", err?.message);
  }
}
