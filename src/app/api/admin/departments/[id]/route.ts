import { NextRequest } from "next/server";
import { DepartmentRepository } from "@/lib/repositories/departmentRepository";
import { departmentUpdateSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdminMutation(req, "ADMIN", departmentUpdateSchema);
  if (guard.error) return guard.error;
  const { id } = await params;

  try {
    const sanitized: Record<string, any> = { ...guard.data };
    for (const k of ["name_en", "name_ta", "code"]) {
      if (typeof sanitized[k] === "string") sanitized[k] = sanitizeText(sanitized[k]);
    }
    if (sanitized.website_url === "") sanitized.website_url = "";
    const updated = await DepartmentRepository.update(id, sanitized);
    if (!updated) return apiNotFound("Department not found");
    return apiSuccess(updated, "Department updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update department", err?.message);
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
    const existing = await DepartmentRepository.getById(id);
    if (!existing) return apiNotFound("Department not found");
    await DepartmentRepository.delete(id);
    return apiSuccess({ deletedId: id }, "Department deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete department", err?.message);
  }
}
