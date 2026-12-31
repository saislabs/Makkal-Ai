import { NextRequest } from "next/server";
import {
  authorizeAdmin,
  guardAdminMutation,
  validateDocId,
} from "@/lib/security/admin-guard";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { DailyUpdateRepository } from "@/lib/repositories/dailyUpdateRepository";
import { dailyUpdatePatchSchema } from "@/lib/validations/daily-update-schemas";
import { apiError, apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guarded = await guardAdminMutation(req, "EDITOR", dailyUpdatePatchSchema);
  if (guarded.error) return guarded.error;

  try {
    const { id: rawId } = await context.params;
    const id = validateDocId(rawId);
    if (!id) return apiError("Invalid update ID", "INVALID_ID", 400);

    const updated = await DailyUpdateRepository.update(
      id,
      guarded.data,
      guarded.admin.email,
      guarded.admin.uid
    );
    if (!updated) return apiNotFound("Daily update not found");

    return apiSuccess(updated, "Daily update saved cleanly.");
  } catch (err) {
    return apiServerError("Failed to update daily item", err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const { id: rawId } = await context.params;
    const id = validateDocId(rawId);
    if (!id) return apiError("Invalid update ID", "INVALID_ID", 400);

    const removed = await DailyUpdateRepository.delete(id, auth.admin.email, auth.admin.uid);
    if (!removed) return apiNotFound("Daily update not found");

    return apiSuccess({ deleted: true, id }, "Daily update deleted.");
  } catch (err) {
    return apiServerError("Failed to delete daily update", err);
  }
}
