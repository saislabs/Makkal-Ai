import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAuthenticatedCscSession } from "@/lib/security/csc-auth";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { cscBookingActionSchema } from "@/lib/validations/csc-schemas";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { validateDocId } from "@/lib/security/admin-guard";
import { notifyBookingLifecycleEvent, BookingNotificationEvent } from "@/lib/notifications/dispatch";
import {
  apiError,
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiSuccess,
  apiUnauthorized,
  apiValidationError,
} from "@/lib/api-response";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return apiError("Cross-origin request rejected", "CSRF_FORBIDDEN", 403);
  }

  try {
    const session = await getAuthenticatedCscSession();
    if (!session) return apiUnauthorized("CSC Partner login required");

    const center = await CscRepository.getCenterById(session.centerId);
    if (!center || center.approvalStatus !== "approved") {
      return apiForbidden("CSC center account must be approved.");
    }

    const { id } = await context.params;
    const validId = validateDocId(id);
    if (!validId) {
      return apiError("Invalid booking ID", "INVALID_ID", 400);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError("Invalid JSON request body", "INVALID_JSON", 400);
    }

    const parsed = cscBookingActionSchema.safeParse(body);
    if (!parsed.success) {
      return apiValidationError(parsed.error.flatten(), parsed.error.issues[0]?.message);
    }

    const updated = await CscRepository.updateBookingStatus(
      validId,
      center.id,
      parsed.data.action,
      parsed.data.reason
    );

    if (!updated) {
      return apiNotFound("Booking not found for this CSC center.");
    }

    const actionToEvent: Partial<Record<string, BookingNotificationEvent>> = {
      approve: "booking_approved",
      reject: "booking_rejected",
      check_in: "booking_checked_in",
      start_service: "booking_in_progress",
      complete: "booking_completed",
    };
    const evt = actionToEvent[parsed.data.action];
    if (evt) {
      notifyBookingLifecycleEvent(evt, updated, { reason: parsed.data.reason });
    }

    revalidatePath("/book");
    revalidatePath("/csc/dashboard");

    return apiSuccess(updated, `Booking updated (${updated.status}).`);
  } catch (err) {
    return apiServerError("Failed to update booking status", err);
  }
}
