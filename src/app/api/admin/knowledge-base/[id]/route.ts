import { NextRequest } from "next/server";
import { KnowledgeRepository } from "@/lib/repositories/knowledgeRepository";
import { knowledgeUpdateSchema } from "@/lib/validations/schemas";
import { apiSuccess, apiError, apiNotFound, apiServerError } from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { sanitizeText } from "@/lib/security/sanitize";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardAdminMutation(req, "EDITOR", knowledgeUpdateSchema);
  if (guard.error) return guard.error;
  const { admin, data } = guard;
  const { id } = await params;

  try {
    const existing = await KnowledgeRepository.getById(id);
    if (!existing) return apiNotFound("Knowledge record not found");

    if (admin.role === "EDITOR" && existing.verification_status === "published") {
      return apiError(
        "Editors cannot modify already published AI knowledge records directly.",
        "FORBIDDEN",
        403
      );
    }

    if (
      admin.role !== "SUPER_ADMIN" &&
      data.verification_status &&
      ["published", "archived"].includes(data.verification_status)
    ) {
      return apiError(
        "Only authorized publishers can publish or archive AI knowledge records.",
        "FORBIDDEN",
        403
      );
    }

    const sanitized: Record<string, any> = { ...data };
    for (const k of ["query_pattern", "answer_ta", "answer_en", "related_service", "source_reference"]) {
      if (typeof sanitized[k] === "string") sanitized[k] = sanitizeText(sanitized[k]);
    }

    const updated = await KnowledgeRepository.update(id, {
      ...sanitized,
      last_updated: new Date().toISOString().split("T")[0],
    });
    if (!updated) return apiNotFound("Knowledge record not found");
    return apiSuccess(updated, "Knowledge record updated successfully");
  } catch (err: any) {
    return apiServerError("Failed to update knowledge record", err?.message);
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
    const deleted = await KnowledgeRepository.delete(id);
    if (!deleted) return apiNotFound("Knowledge record not found");
    return apiSuccess({ deletedId: id }, "Knowledge record deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete knowledge record", err?.message);
  }
}
