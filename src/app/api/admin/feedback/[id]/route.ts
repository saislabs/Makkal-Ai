import { NextRequest } from "next/server";
import { FeedbackRepository } from "@/lib/repositories/feedbackRepository";
import { AuditRepository } from "@/lib/repositories/auditRepository";
import { feedbackStatusSchema } from "@/lib/validations/schemas";
import {
  apiSuccess,
  apiError,
  apiNotFound,
  apiServerError,
} from "@/lib/api-response";
import { authorizeAdmin, guardAdminMutation, validateDocId } from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

interface Context {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(req: NextRequest, { params }: Context) {
  const guard = await guardAdminMutation(req, "EDITOR", feedbackStatusSchema);
  if (guard.error) return guard.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid feedback ID format", "BAD_REQUEST", 400);

  try {
    const updated = await FeedbackRepository.updateStatus(id, guard.data.status);
    if (!updated) return apiNotFound(`Feedback ${id} not found`);

    await AuditRepository.log({
      adminId: guard.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "UPDATE",
      collectionName: "feedback",
      documentId: id,
      details: `Marked feedback as ${guard.data.status}`,
      actionResult: "SUCCESS",
    });

    return apiSuccess(updated, `Feedback marked as ${guard.data.status}`);
  } catch (err: any) {
    return apiServerError("Failed to update feedback status", err?.message);
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const auth = await authorizeAdmin("ADMIN");
  if (auth.error) return auth.error;
  const { id: rawId } = await params;
  const id = validateDocId(rawId);
  if (!id) return apiError("Invalid feedback ID format", "BAD_REQUEST", 400);

  try {
    const success = await FeedbackRepository.delete(id);
    if (!success) return apiNotFound(`Feedback ${id} not found`);

    await AuditRepository.log({
      adminId: auth.admin.uid,
      adminEmail: "[REDACTED]",
      actionType: "DELETE",
      collectionName: "feedback",
      documentId: id,
      details: `Deleted feedback record ${id}`,
      actionResult: "SUCCESS",
    });

    return apiSuccess({ deletedId: id }, "Feedback deleted successfully");
  } catch (err: any) {
    return apiServerError("Failed to delete feedback", err?.message);
  }
}
