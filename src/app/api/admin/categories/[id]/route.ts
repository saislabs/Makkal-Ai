import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { CategoryRepository } from "@/lib/repositories/categoryRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { categoryUpdateSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdminMutation(req, "ADMIN", categoryUpdateSchema);
  if (guard.error) return guard.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid category ID format", "BAD_REQUEST", 400);

  try {
    const sanitized: Record<string, any> = { ...guard.data };
    for (const k of ["name_en", "name_ta", "description_en", "description_ta", "icon_name"]) {
      if (typeof sanitized[k] === "string") sanitized[k] = sanitizeText(sanitized[k]);
    }
    const updated = await CategoryRepository.update(id, sanitized);
    if (!updated) return apiNotFound("Category not found");
    await AuditRepository.log({
      adminId: guard.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "UPDATE",
      collectionName: "categories",
      documentId: id,
      details: `Updated category: ${updated.name_en}`,
      actionResult: "SUCCESS",
    });
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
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
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid category ID format", "BAD_REQUEST", 400);

  try {
    const existing = await CategoryRepository.getById(id);
    if (!existing) return apiNotFound("Category not found");
    await CategoryRepository.delete(id);
    await AuditRepository.log({
      adminId: auth.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "DELETE",
      collectionName: "categories",
      documentId: id,
      details: `Deleted category: ${existing.name_en}`,
      actionResult: "SUCCESS",
    });
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
    return apiSuccess({ deletedId: id }, "Category deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete category", err?.message);
  }
}
