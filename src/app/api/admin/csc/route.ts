import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { authorizeAdmin, guardAdminMutation } from "@/lib/security/admin-guard";
import { CscRepository } from "@/lib/repositories/cscRepository";
import { adminBookingActionSchema, cscApprovalActionSchema, cscDeleteSchema } from "@/lib/validations/csc-schemas";
import { apiNotFound, apiServerError, apiSuccess } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authorizeAdmin("EDITOR");
  if (auth.error) return auth.error;

  try {
    const [centers, bookings, queueAnalytics] = await Promise.all([
      CscRepository.listAllCentersForAdmin(),
      CscRepository.listAllBookings(),
      CscRepository.getQueueAnalytics(),
    ]);

    return apiSuccess({
      centers,
      bookings: bookings.slice(0, 200),
      queueAnalytics,
    });
  } catch (err) {
    return apiServerError("Failed to fetch CSC admin governance data", err);
  }
}

export async function PATCH(req: NextRequest) {
  const guarded = await guardAdminMutation(req, "ADMIN", cscApprovalActionSchema);
  if (guarded.error) return guarded.error;

  try {
    const updated = await CscRepository.updateCenterApproval(
      guarded.data.centerId,
      guarded.data.status,
      guarded.admin.email,
      guarded.data.reason
    );

    if (!updated) {
      return apiNotFound("CSC center not found.");
    }

    revalidatePath("/");
    revalidatePath("/book");
    revalidatePath("/csc-centres");
    revalidatePath("/districts");
    return apiSuccess(updated, `CSC center status updated to ${updated.approvalStatus}.`);
  } catch (err) {
    return apiServerError("Failed to update CSC center approval status", err);
  }
}

export async function PUT(req: NextRequest) {
  const guarded = await guardAdminMutation(req, "ADMIN", adminBookingActionSchema);
  if (guarded.error) return guarded.error;

  try {
    const updated = await CscRepository.updateBookingStatus(
      guarded.data.bookingId,
      guarded.data.centerId,
      guarded.data.action,
      guarded.data.reason
    );
    if (!updated) {
      return apiNotFound("Booking not found for this CSC center.");
    }
    return apiSuccess(updated, `Booking ${updated.ticketCode} updated to ${updated.status}.`);
  } catch (err) {
    return apiServerError("Failed to manage booking dispute", err);
  }
}

export async function DELETE(req: NextRequest) {
  const guarded = await guardAdminMutation(req, "ADMIN", cscDeleteSchema);
  if (guarded.error) return guarded.error;

  try {
    if (guarded.data.bookingId) {
      const deletedBooking = await CscRepository.deleteBooking(
        guarded.data.bookingId,
        guarded.admin.email,
        guarded.data.reason
      );
      if (!deletedBooking) {
        return apiNotFound("Booking not found.");
      }
      revalidatePath("/book");
      revalidatePath("/csc/dashboard");
      revalidatePath("/track");
      return apiSuccess(
        deletedBooking,
        `Booking ${deletedBooking.ticketCode} deleted permanently.`
      );
    }

    const result = await CscRepository.deleteCenter(
      guarded.data.centerId!,
      guarded.admin.email,
      guarded.data.reason
    );

    if (!result) {
      return apiNotFound("CSC center not found.");
    }

    revalidatePath("/");
    revalidatePath("/book");
    revalidatePath("/csc-centres");
    revalidatePath("/districts");
    return apiSuccess(
      result,
      `CSC center "${result.deletedCenter.centerName}" and ${result.deletedBookingsCount} associated booking(s) deleted.`
    );
  } catch (err) {
    return apiServerError("Failed to delete CSC record", err);
  }
}
