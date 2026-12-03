import { NextRequest } from "next/server";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { categoryUpdateSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdminMutation(req, "ADMIN", categoryUpdateSchema);
  if (guard.error) return guard.error;
  const { id } = await params;

  try {
    const sanitized: Record<string, any> = { ...guard.data };
    for (const k of ["name_en", "name_ta", "description_en", "description_ta", "icon_name"]) {
      if (typeof sanitized[k] === "string") sanitized[k] = sanitizeText(sanitized[k]);
    }
    const updated = await CategoryRepository.update(id, sanitized);
    if (!updated) return apiNotFound("Category not found");
    return apiSuccess(updated, "Category updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update category", err?.message);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }
  const auth = await authorizeAdmin("ADMIN");
  if (auth.error) return auth.error;
  const { id } = await params;

  try {
    const existing = await CategoryRepository.getById(id);
    if (!existing) return apiNotFound("Category not found");
    await CategoryRepository.delete(id);
    return apiSuccess({ deletedId: id }, "Category deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete category", err?.message);
  }
}
