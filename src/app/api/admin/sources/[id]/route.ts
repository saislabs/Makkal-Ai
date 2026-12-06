import { NextRequest } from "next/server";
import { SourceRepository } from "@/lib/repositories/sourceRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { sourceUpdateSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdminMutation(req, "ADMIN", sourceUpdateSchema);
  if (guard.error) return guard.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid source ID format", "BAD_REQUEST", 400);

  try {
    const sanitized: Record<string, any> = { ...guard.data };
    for (const k of ["name", "department"]) {
      if (typeof sanitized[k] === "string") sanitized[k] = sanitizeText(sanitized[k]);
    }
    const updated = await SourceRepository.update(id, sanitized);
    if (!updated) return apiNotFound("Source record not found");
    await AuditRepository.log({
      adminId: guard.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "UPDATE",
      collectionName: "governmentSources",
      documentId: id,
      details: `Updated government source: ${updated.name}`,
      actionResult: "SUCCESS",
    });
    return apiSuccess(updated, "Source updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update source", err?.message);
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
  if (!id) return apiError("Invalid source ID format", "BAD_REQUEST", 400);

  try {
    const existing = await SourceRepository.getById(id);
    if (!existing) return apiNotFound("Source record not found");
    await SourceRepository.delete(id);
    await AuditRepository.log({
      adminId: auth.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "DELETE",
      collectionName: "governmentSources",
      documentId: id,
      details: `Deleted government source: ${existing.name}`,
      actionResult: "SUCCESS",
    });
    return apiSuccess({ deletedId: id }, "Source deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete source", err?.message);
  }
}
