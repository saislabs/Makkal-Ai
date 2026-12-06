import { NextRequest } from "next/server";
import { DocumentRepository } from "@/lib/repositories/documentRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { documentUpdateSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdminMutation(req, "ADMIN", documentUpdateSchema);
  if (guard.error) return guard.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid document ID format", "BAD_REQUEST", 400);

  try {
    const sanitized: Record<string, any> = { ...guard.data };
    for (const k of ["name_en", "name_ta", "type", "formats"]) {
      if (typeof sanitized[k] === "string") sanitized[k] = sanitizeText(sanitized[k]);
    }
    const updated = await DocumentRepository.update(id, sanitized);
    if (!updated) return apiNotFound("Document record not found");
    await AuditRepository.log({
      adminId: guard.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "UPDATE",
      collectionName: "documents",
      documentId: id,
      details: `Updated document: ${updated.name_en}`,
      actionResult: "SUCCESS",
    });
    return apiSuccess(updated, "Document updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update document", err?.message);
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
  if (!id) return apiError("Invalid document ID format", "BAD_REQUEST", 400);

  try {
    const existing = await DocumentRepository.getById(id);
    if (!existing) return apiNotFound("Document record not found");
    await DocumentRepository.delete(id);
    await AuditRepository.log({
      adminId: auth.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "DELETE",
      collectionName: "documents",
      documentId: id,
      details: `Deleted document: ${existing.name_en}`,
      actionResult: "SUCCESS",
    });
    return apiSuccess({ deletedId: id }, "Document deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete document", err?.message);
  }
}
