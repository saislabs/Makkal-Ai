import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { categoryFormSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const categories = await CategoryRepository.list();
    return apiSuccess(categories, "Categories retrieved successfully");
  } catch (err: any) {
    return apiServerError("Failed to retrieve categories", err?.message);
  }
}

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, "ADMIN", categoryFormSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;

  try {
    const slug =
      data.slug ||
      data.name_en
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const created = await CategoryRepository.create({
      slug,
      name_en: sanitizeText(data.name_en),
      name_ta: sanitizeText(data.name_ta),
      description_en: sanitizeText(data.description_en),
      description_ta: sanitizeText(data.description_ta || data.description_en),
      icon_name: data.icon_name || "Layers",
      bg_color: data.bg_color || "bg-blue-50/80 border-blue-200/60 text-blue-900",
      badge_color: data.badge_color || "bg-blue-600 text-white",
      service_count: 0,
    });
    await AuditRepository.log({
      adminId: admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "CREATE",
      collectionName: "categories",
      documentId: created.id,
      details: `Created category: ${created.name_en}`,
      actionResult: "SUCCESS",
    });
    revalidatePath("/");
    revalidatePath("/services");
    return apiSuccess(created, "Category created successfully", undefined, 201);
  } catch (err: any) {
    return apiServerError("Failed to create category", err?.message);
  }
}
