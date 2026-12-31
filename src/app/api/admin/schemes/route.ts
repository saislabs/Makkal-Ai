import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { SchemeRepository } from "@/lib/repositories/schemeRepository";
import { schemeFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET(req: NextRequest) {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const department = searchParams.get("department") || undefined;

    const schemes = await SchemeRepository.list(search, department, false);
    return apiSuccess(schemes, "Schemes retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve schemes", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "EDITOR", schemeFormSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const normalizedStatus =
      data.status === "published" ||
      data.status === "pending_verification" ||
      data.status === "archived" ||
      data.status === "draft"
        ? data.status
        : "pending_verification";

    const safeStatus =
      admin.role === "SUPER_ADMIN"
        ? normalizedStatus
        : data.status === "draft"
        ? "draft"
        : "pending_verification";

    const slug =
      data.title_en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Math.random().toString(36).substring(2, 6);

    const newScheme = await SchemeRepository.create(
      {
        title_en: sanitizeText(data.title_en),
        title_ta: sanitizeText(data.title_ta),
        department_en: sanitizeText(data.department_en),
        department_ta: sanitizeText(data.department_ta || data.department_en),
        benefit_en: sanitizeText(data.benefit_en),
        benefit_ta: sanitizeText(data.benefit_ta || data.benefit_en),
        target_audience_en: sanitizeText(data.target_audience_en || "Eligible citizens of Tamil Nadu"),
        target_audience_ta: sanitizeText(data.target_audience_ta || "தமிழ்நாட்டு குடிமக்கள்"),
        short_desc_en: sanitizeText(data.short_desc_en || data.title_en),
        short_desc_ta: sanitizeText(data.short_desc_ta || data.title_ta),
        eligibility_en: data.eligibility_en?.length
          ? data.eligibility_en.map((e) => sanitizeText(e)).filter(Boolean)
          : ["Resident of Tamil Nadu"],
        eligibility_ta: data.eligibility_ta?.length
          ? data.eligibility_ta.map((e) => sanitizeText(e)).filter(Boolean)
          : ["தமிழ்நாடு குடிமகன்"],
        required_documents: data.required_documents?.length
          ? data.required_documents
              .map((d) => sanitizeText(d))
              .filter(Boolean)
              .map((docName, idx) => ({
                id: `doc-${idx + 1}`,
                name_en: docName,
                name_ta: docName,
                mandatory: true,
                description_en: "",
                description_ta: "",
              }))
          : [],
        official_url: data.official_url,
        status: safeStatus,
        source_reference: sanitizeText(data.source_reference || "Official Gazette Notification"),
        slug,
        icon_name: "Award",
        verification_date: new Date().toISOString().split("T")[0],
        last_verified_date: new Date().toISOString().split("T")[0],
      },
      admin.email,
      admin.uid
    );

    revalidatePath("/");
    revalidatePath("/schemes");
    revalidatePath("/book");
    return apiSuccess(newScheme, "Scheme created successfully", undefined, 201);
  } catch (err: any) {
    return apiServerError("Failed to create scheme", err?.message);
  }
}
